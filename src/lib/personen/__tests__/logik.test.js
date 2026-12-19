import { describe, expect, it } from 'vitest';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { communitiesAus, gespraechLesen, personFilter, ueberAus } from '../logik.js';

const A = 'a'.repeat(64);
const fremd = 'f'.repeat(64);

/** @param {Partial<import('../logik.js').Ev>} x */
const ev = (x) => ({ pubkey: A, kind: 1, created_at: 100, content: '', tags: [], ...x });

describe('Mitgliedschaften', () => {
  it('Hub-Communities und benannte fremde, ohne Namen nur gezählt', () => {
    const [eins, zwei] = CO_SCHLUESSEL;
    const liste = ev({
      kind: 30000,
      tags: [
        ['d', 'communities'],
        ['p', eins.hex],
        ['p', eins.hex],
        ['p', fremd],
        ['p', A],
        ['p', zwei.hex]
      ]
    });
    expect(communitiesAus(liste, new Map()).comms.map((c) => c.name)).toEqual([
      eins.name,
      zwei.name
    ]);
    expect(communitiesAus(liste, new Map()).weitere).toBe(1); // eigener Schlüssel A zählt nicht
    // fremde Community mit Profilname erscheint mit Namen
    expect(
      communitiesAus(liste, new Map([[fremd, 'Open Theology Hub']])).comms.map((c) => c.name)
    ).toEqual([eins.name, 'Open Theology Hub', zwei.name]);
    expect(communitiesAus(null, new Map())).toEqual({ comms: [], weitere: 0 });
  });
});

describe('ueberAus', () => {
  it('liest edufeed-Feld und Interessen, verträgt Unsinn', () => {
    const k0 = ev({
      kind: 0,
      content: JSON.stringify({
        about: ' lang ',
        edufeed: {
          subjects: [{ prefLabel: { de: 'Religion' } }, { prefLabel: { de: 'Religion' } }, null],
          locations: [{ name: 'Köln' }]
        }
      })
    });
    const t = ev({ kind: 10015, tags: [['t', 'Ethik']] });
    expect(ueberAus(k0, t)).toEqual({
      about: 'lang',
      bereiche: [],
      faecher: ['Religion'],
      orte: ['Köln'],
      interessen: ['Ethik']
    });
    expect(ueberAus(ev({ content: '{kaputt' }), undefined).about).toBe('');
  });
});

describe('gespraechLesen', () => {
  const jetzt = 10_000_000;
  const kanal = (/** @type {string} */ d, /** @type {string[][]} */ mehr = []) =>
    ev({ kind: 39000, created_at: jetzt - 10, tags: [['d', d], ['name', 'Kanal ' + d], ...mehr] });

  it('private, versteckte und gelöschte Kanäle bleiben draußen', () => {
    const events = [
      kanal('offen'),
      kanal('privat', [['private']]),
      kanal('versteckt', [['hidden']]),
      ev({
        kind: 39000,
        tags: [
          ['d', 'weg'],
          ['name', '[deleted]']
        ]
      }),
      ev({ kind: 9, created_at: jetzt - 5, content: 'Hallo  Welt', tags: [['h', 'offen']] }),
      ev({ kind: 9, created_at: jetzt - 4, content: 'geheim', tags: [['h', 'privat']] }),
      ev({ kind: 9, created_at: jetzt - 4, content: 'geheim', tags: [['h', 'versteckt']] }),
      ev({ kind: 9, created_at: jetzt - 4, content: 'weg', tags: [['h', 'weg']] }),
      ev({ kind: 9, created_at: jetzt - 4, content: 'ohne', tags: [['h', 'unbekannt']] }),
      ev({
        kind: 11,
        created_at: jetzt - 3,
        content: 'x',
        tags: [
          ['h', 'offen'],
          ['title', 'T']
        ]
      })
    ];
    const { chats } = gespraechLesen(events, jetzt);
    expect(chats.map((c) => [c.gruppe, c.text, c.thema])).toEqual([
      ['Kanal offen', 'T', true],
      ['Kanal offen', 'Hallo Welt', false]
    ]);
  });

  it('ein Kanal wird privat: die neueste Fassung zählt', () => {
    const alt = kanal('k');
    const neu = { ...kanal('k', [['private']]), created_at: jetzt };
    const chat = ev({ kind: 9, created_at: jetzt - 1, content: 'x', tags: [['h', 'k']] });
    expect(gespraechLesen([alt, neu, chat], jetzt).chats).toEqual([]);
  });

  it('laufende Anrufe: nur offene Kanäle, höchstens zwölf Stunden alt, mit Teilnehmenden', () => {
    const anruf = (/** @type {string} */ d, /** @type {number} */ alter, wer = [A, A, 'x']) =>
      ev({
        kind: 39004,
        created_at: jetzt - alter,
        tags: [['d', d], ...wer.map((w) => ['participant', w])]
      });
    const events = [
      kanal('offen'),
      kanal('zu', [['private']]),
      kanal('alt'),
      kanal('leer'),
      anruf('offen', 60),
      anruf('zu', 60),
      anruf('alt', 50_000),
      anruf('leer', 60, [])
    ];
    expect(gespraechLesen(events, jetzt).anrufe).toEqual([
      { id: '39004:offen', gruppe: 'Kanal offen', zeit: jetzt - 60, wer: [A] }
    ]);
  });
});

describe('personFilter', () => {
  it('fragt Materialien, Beiträge und Termine je mit eigenem limit', () => {
    const pubs = personFilter(A).filter((f) => [30142, 30023, 31923].includes(f.kinds[0]));
    expect(pubs.map((f) => [f.kinds, f.authors, f.limit])).toEqual([
      [[30142], [A], 100],
      [[30023], [A], 100],
      [[31923], [A], 100]
    ]);
  });
});
