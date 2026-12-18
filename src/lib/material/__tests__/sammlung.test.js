import { describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import {
  abfrageAus,
  kontextprofilAus,
  materialPasst,
  sammlungFilter,
  sammlungPasst,
  sammlungQuery,
  shortcodeAus
} from '../sammlung.js';
import { naddrLesen } from '../naddr.js';
import { lizenzAktionen } from '../aktionen.js';

const PK = 'a'.repeat(64);
const relilab = /** @type {(typeof CO_SCHLUESSEL)[number]} */ (
  CO_SCHLUESSEL.find((c) => c.id === 'relilab')
);
/** @param {string[][]} tags @param {string} [pubkey] */
const ev = (tags, pubkey = PK) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: 'f'.repeat(64),
    kind: 30142,
    pubkey,
    created_at: 1,
    content: '',
    sig: '',
    tags: [['d', 'https://x.de/m1'], ...tags]
  });
const M = ev([
  ['name', 'Frieden lernen'],
  ['about:id', 'https://w3id.org/kim/schulfaecher/s1020'],
  ['about:prefLabel:de', 'Religion'],
  ['educationalLevel:id', 'https://w3id.org/kim/educationalLevel/level_1'],
  ['educationalLevel:prefLabel:de', 'Primarstufe'],
  ['license:id', 'https://creativecommons.org/licenses/by/4.0/'],
  ['keywords', 'Bibel']
]);
const leer = sammlungFilter(new URLSearchParams());

describe('sammlungFilter und sammlungQuery', () => {
  it('liest c, fach, stufe, lizenz und q und schreibt sie zurück', () => {
    const p = new URLSearchParams('c=relilab&fach=Religion&stufe=A&stufe=B&lizenz=offen&q=a  b');
    const f = sammlungFilter(p);
    expect(f).toEqual({
      c: 'relilab',
      fach: ['Religion'],
      stufe: ['A', 'B'],
      lizenz: 'offen',
      q: ['a', 'b']
    });
    expect(sammlungFilter(new URLSearchParams(sammlungQuery(f)))).toEqual(f);
  });
  it('unbekannte Lizenz fällt weg', () => {
    expect(sammlungFilter(new URLSearchParams('lizenz=frei')).lizenz).toBe('');
  });
});

describe('sammlungPasst', () => {
  it('Fach, Stufe ohne Groß-/Kleinschreibung, Lizenz, Begriffe', () => {
    expect(sammlungPasst(M, leer, null)).toBe(true);
    expect(sammlungPasst(M, { ...leer, fach: ['religion'] }, null)).toBe(true);
    expect(sammlungPasst(M, { ...leer, fach: ['Ethik'] }, null)).toBe(false);
    expect(sammlungPasst(M, { ...leer, stufe: ['primarstufe'] }, null)).toBe(true);
    expect(sammlungPasst(M, { ...leer, lizenz: 'offen' }, null)).toBe(true);
    expect(sammlungPasst(M, { ...leer, lizenz: 'geschuetzt' }, null)).toBe(false);
    expect(sammlungPasst(M, { ...leer, q: ['bibel', 'FRIEDEN'] }, null)).toBe(true);
    expect(materialPasst(M, ['Koran'])).toBe(false);
  });
  it('Community: eigener Schlüssel oder geteilt, unbekannte Community trifft nie', () => {
    const f = { ...leer, c: 'relilab' };
    expect(sammlungPasst(M, f, null)).toBe(false);
    expect(sammlungPasst(M, f, new Set([`30142:${PK}:https://x.de/m1`]))).toBe(true);
    expect(sammlungPasst(M, f, new Set(['e:' + 'f'.repeat(64)]))).toBe(true);
    expect(sammlungPasst(ev([], relilab.hex), f, null)).toBe(true);
    expect(sammlungPasst(M, { ...leer, c: 'gibtsnicht' }, null)).toBe(false);
  });
});

describe('Ausgänge', () => {
  it('ohne Filter der einfache Schnipsel', () => {
    expect(shortcodeAus(leer)).toBe('[amb_nostr limit="12"]');
  });
  it('mit Community, Suche, Kennungen und Lizenz als Kommentar; Anführungszeichen fallen weg', () => {
    const s = shortcodeAus({
      ...leer,
      c: 'relilab',
      q: ['a"b'],
      lizenz: 'offen',
      fach: ['Religion'],
      fachId: 'https://f',
      stufeId: 'https://s'
    });
    expect(s).toBe(
      `[amb_nostr_search community="${relilab.npub}" search="ab" fixed_level="https://s" fixed_subject="https://f" limit="12" button="Suchen"]` +
        '\n<!-- Lizenzfilter: offen; das Plugin zeigt die Lizenz je Treffer -->'
    );
  });
  it('Kontextprofil und REQ', () => {
    const f = { ...leer, c: 'relilab', q: ['x'] };
    const kp = JSON.parse(kontextprofilAus(f));
    expect(kp.c).toBe(relilab.npub);
    expect(kp.actions['material.finden'].params).toEqual({
      thema: ['x'],
      stufe: [],
      c: relilab.npub
    });
    expect(kp.sammlung.relays).toHaveLength(3);
    expect(JSON.parse(abfrageAus(f))).toEqual([
      'REQ',
      'sammlung',
      { kinds: [30142], limit: 200, '#h': [relilab.hex], search: 'x' }
    ]);
    expect(JSON.parse(abfrageAus(leer))[2]).toEqual({ kinds: [30142], limit: 200 });
  });
});

describe('naddrLesen', () => {
  it('nur die erwartete Art mit Hex-Schlüssel', () => {
    const n = nip19.naddrEncode({ kind: 30142, pubkey: PK, identifier: 'x' });
    expect(naddrLesen(n, 30142)).toEqual({ kind: 30142, pk: PK, d: 'x' });
    expect(naddrLesen(n, 30023)).toBeNull();
    expect(naddrLesen('quatsch', 30142)).toBeNull();
    expect(naddrLesen(nip19.npubEncode(PK), 30142)).toBeNull();
  });
});

describe('lizenzAktionen', () => {
  const geht = (/** @type {'offen'|'geschuetzt'|'unbekannt'} */ s, /** @type {boolean} */ an) =>
    lizenzAktionen(s, an)
      .filter((a) => !a.grund)
      .map((a) => a.id);
  it('eine Reihe ohne Schreibtisch: empfehlen, weiter, sammlung, gefaellt, kopieren', () => {
    expect(lizenzAktionen('offen').map((a) => a.id)).toEqual([
      'empfehlen',
      'weiter',
      'sammlung',
      'gefaellt',
      'kopieren'
    ]);
  });
  it('angemeldet: offen geht alles; geschützt kein Weiterbearbeiten und Sammeln', () => {
    expect(geht('offen', true)).toEqual([
      'empfehlen',
      'weiter',
      'sammlung',
      'gefaellt',
      'kopieren'
    ]);
    expect(geht('geschuetzt', true)).toEqual(['empfehlen', 'gefaellt', 'kopieren']);
    expect(geht('unbekannt', true)).toEqual(['empfehlen', 'gefaellt', 'kopieren']);
  });
  it('abgemeldet: nur Link kopieren; die Lizenz geht als Grund vor der Anmeldung', () => {
    expect(geht('offen', false)).toEqual(['kopieren']);
    const grund = (/** @type {'offen'|'geschuetzt'} */ s) =>
      Object.fromEntries(lizenzAktionen(s).map((a) => [a.id, a.grund]));
    expect(grund('offen').weiter).toBe('geht nach der Anmeldung');
    expect(grund('geschuetzt').weiter).toBe('nur mit offener Lizenz');
    expect(grund('geschuetzt').empfehlen).toBe('geht nach der Anmeldung');
  });
});
