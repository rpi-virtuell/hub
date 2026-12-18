import { describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import { CO_SCHLUESSEL, KAL_QUELLEN } from '$lib/config/quellen.js';
import {
  bevorstehend,
  filterAus,
  filterSuche,
  icsAus,
  kalenderFilter,
  merkmalWoerter,
  passt,
  terminAdresse
} from '../kalender.js';

const labor = KAL_QUELLEN.filter((q) => q.logik === 'labor');
const institut = /** @type {(typeof KAL_QUELLEN)[number]} */ (
  KAL_QUELLEN.find((q) => q.name === 'rpi-virtuell')
);
const fremd = 'ab'.repeat(32);
const ev = (/** @type {string} */ pubkey, /** @type {string[][]} */ tags) =>
  /** @type {any} */ ({ kind: 31923, pubkey, created_at: 1, content: '', tags, id: '', sig: '' });
const leer = { logik: '', merkmal: [], q: '', community: [] };

describe('kalenderFilter', () => {
  const f = kalenderFilter(1_000_000_000);
  it('vier Filter wie in daten.md', () => {
    expect(f.map((x) => x.limit)).toEqual([500, 500, 50, 200]);
    expect(f[0].authors).toEqual(labor.map((q) => q.hex));
    expect(f[0].since).toBe(1_000_000_000 - 120 * 86400);
    expect(f[1].since).toBe(1_000_000_000 - 365 * 86400);
    expect(f[3]['#h']).toEqual(CO_SCHLUESSEL.map((c) => c.hex));
  });
  it('jede Quelle in genau einem Filter', () => {
    const alle = [...(f[0].authors || []), ...(f[1].authors || []), ...(f[2].authors || [])];
    expect(alle.toSorted()).toEqual(KAL_QUELLEN.map((q) => q.hex).toSorted());
  });
});

describe('filterAus / filterSuche', () => {
  it('liest gültige Werte und lässt unbekannte weg', () => {
    const p = new URLSearchParams(
      `logik=labor&merkmal=online&merkmal=quatsch&merkmal=kostenfrei&q=%20Bibliolog%20&quelle=${institut.npub}`
    );
    expect(filterAus(p)).toEqual({
      logik: 'labor',
      merkmal: ['online', 'kostenfrei'],
      q: 'Bibliolog',
      community: [institut.npub]
    });
    expect(filterAus(new URLSearchParams('logik=x&quelle=npub1quatsch'))).toEqual(leer);
    expect(filterAus(new URLSearchParams('quelle=weitere')).community).toEqual(['weitere']);
  });
  it('mehrere Communities, unbekannte und doppelte fallen weg', () =>
    expect(
      filterAus(
        new URLSearchParams(
          `community=weitere&community=npub1quatsch&community=${labor[0].npub}&community=weitere`
        )
      ).community
    ).toEqual([labor[0].npub, 'weitere']));
  it('hin und zurück', () => {
    const f = {
      logik: 'institut',
      merkmal: ['praesenz', 'anmeldung'],
      q: 'a b',
      community: [institut.npub, 'weitere']
    };
    expect(filterAus(new URLSearchParams(filterSuche(/** @type {any} */ (f))))).toEqual(f);
    expect(filterSuche(/** @type {any} */ ({ ...leer, community: ['weitere'] }))).toBe(
      'community=weitere'
    );
    expect(filterSuche(/** @type {any} */ (leer))).toBe('');
  });
});

describe('bevorstehend', () => {
  const jetzt = 1_000_000;
  const t = (/** @type {number} */ s, /** @type {number} */ e = 0, d = String(s)) =>
    ev(institut.hex, [['d', d], ['start', String(s)], ...(e ? [['end', String(e)]] : [])]);
  it('nur Bevorstehendes, nach Start sortiert', () => {
    const r = bevorstehend(
      [t(jetzt + 500), t(jetzt - 10, jetzt + 100), t(jetzt - 10), t(jetzt + 50), ev(fremd, [])],
      jetzt
    );
    expect(r.map((x) => x.t.start)).toEqual([jetzt - 10, jetzt + 50, jetzt + 500]);
  });
  it('lange Reihen gelten nur bis zum Start', () =>
    expect(bevorstehend([t(jetzt - 10, jetzt + 10 * 86400)], jetzt)).toEqual([]));
  it('nichts wird entdoppelt', () =>
    expect(bevorstehend([t(jetzt + 1, 0, 'x'), t(jetzt + 1, 0, 'x')], jetzt)).toHaveLength(2));
});

describe('passt', () => {
  const jetzt = 0;
  const [online, ohne, weitere] = bevorstehend(
    [
      ev(labor[0].hex, [
        ['start', '1'],
        ['title', 'Bibliolog'],
        ['location', 'Zoom'],
        ['price', '0']
      ]),
      ev(institut.hex, [
        ['start', '2'],
        ['title', 'Tagung']
      ]),
      ev(fremd, [
        ['start', '3'],
        ['location', 'Haus am See']
      ])
    ],
    jetzt
  );
  const f = (/** @type {any} */ x) => ({ ...leer, ...x });
  it('ohne Filter fällt nichts heraus', () =>
    expect([online, ohne, weitere].every((e) => passt(e, f({})))).toBe(true));
  it('Logik', () => {
    expect(passt(online, f({ logik: 'labor' }))).toBe(true);
    expect(passt(ohne, f({ logik: 'labor' }))).toBe(false);
  });
  it('Merkmale lassen nur Termine mit der Angabe durch', () => {
    expect(passt(online, f({ merkmal: ['online', 'kostenfrei'] }))).toBe(true);
    expect(passt(ohne, f({ merkmal: ['online'] }))).toBe(false);
    expect(passt(ohne, f({ merkmal: ['praesenz'] }))).toBe(false);
    expect(passt(weitere, f({ merkmal: ['praesenz'] }))).toBe(true);
  });
  it('Communities und weitere', () => {
    expect(passt(ohne, f({ community: [institut.npub] }))).toBe(true);
    expect(passt(online, f({ community: [institut.npub] }))).toBe(false);
    expect(passt(weitere, f({ community: ['weitere'] }))).toBe(true);
    expect(passt(ohne, f({ community: ['weitere'] }))).toBe(false);
  });
  it('mehrere Communities: oder, mit den anderen Filtern: und', () => {
    const zwei = f({ community: [institut.npub, 'weitere'] });
    expect([online, ohne, weitere].map((e) => passt(e, zwei))).toEqual([false, true, true]);
    expect(passt(weitere, { ...zwei, merkmal: ['online'] })).toBe(false);
  });
  it('Suche ohne Groß-/Kleinschreibung', () => {
    expect(passt(online, f({ q: 'bibLIOlog' }))).toBe(true);
    expect(passt(ohne, f({ q: 'bibliolog' }))).toBe(false);
  });
});

describe('merkmalWoerter', () => {
  it('keine Angabe', () =>
    expect(merkmalWoerter({ online: null, anmeldung: null, kostenfrei: null })).toEqual([
      'keine Angabe'
    ]));
  it('Wörter', () =>
    expect(merkmalWoerter({ online: false, anmeldung: true, kostenfrei: false })).toEqual([
      'Präsenz',
      'mit Anmeldung',
      'kostenpflichtig'
    ]));
});

describe('terminAdresse', () => {
  it('naddr eines Termins', () => {
    const n = nip19.naddrEncode({ kind: 31923, pubkey: fremd, identifier: 'x' });
    expect(terminAdresse(n)).toEqual({ kind: 31923, pk: fremd, d: 'x' });
  });
  it('anderes kind, npub oder Unsinn ergibt null', () => {
    expect(terminAdresse(nip19.naddrEncode({ kind: 30023, pubkey: fremd, identifier: 'x' }))).toBe(
      null
    );
    expect(terminAdresse(institut.npub)).toBe(null);
    expect(terminAdresse('quatsch')).toBe(null);
  });
});

describe('icsAus', () => {
  it('maskiert Text und nennt die Quelle', () => {
    const ics = icsAus(
      [
        /** @type {any} */ ({
          naddr: 'naddr1x',
          start: 0,
          ende: 3600,
          titel: 'A, B; C',
          kurz: 'Text',
          ort: 'Online',
          quelle: 'https://example.org/t'
        })
      ],
      0
    );
    expect(ics).toContain('SUMMARY:A\\, B\\; C');
    expect(ics).toContain('DTSTART:19700101T000000Z');
    expect(ics).toContain('DTEND:19700101T010000Z');
    expect(ics).toContain('URL:https://example.org/t');
    expect(ics.split('\r\n').at(-1)).toBe('END:VCALENDAR');
  });
});
