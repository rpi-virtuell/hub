import { describe, expect, it } from 'vitest';
import {
  aktivitaeten,
  bekannteCommunities,
  bekannteInhalte,
  brauchbar,
  zeitRelativ
} from '../aktivitaeten.js';
import { HUB_KONTO, LABEL_NS } from '../art.js';

const co = 'cc'.repeat(32);
const pk = 'aa'.repeat(32);
const mid = '11'.repeat(32);
/** @param {Partial<import('nostr-tools').Event>} e */
const ev = (e) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: Math.random().toString(16),
    content: '',
    sig: '',
    tags: [],
    created_at: 100,
    ...e
  });

const material = ev({
  id: mid,
  kind: 30142,
  pubkey: pk,
  created_at: 50,
  tags: [
    ['d', 'm1'],
    ['name', 'Psalmen'],
    ['h', co]
  ]
});
const adr = `30142:${pk}:m1`;
const coms = new Set([co]);
const name = (/** @type {string} */ h) => (h === co ? 'relilab' : 'Anna');
/** @param {import('$lib/communities/aktivitaeten.js').Aktivitaet} a */
const satz = (a) => a.teile.map((t) => t.t).join('');

describe('aktivitaeten', () => {
  const events = [
    material,
    ev({
      kind: 1111,
      pubkey: pk,
      content: 'Schön!',
      tags: [
        ['A', adr],
        ['K', '30142']
      ]
    }),
    ev({ kind: 1111, pubkey: pk, content: 'ohne Ziel', tags: [['A', `30142:${pk}:fehlt`]] }),
    ev({ kind: 7, pubkey: pk, content: '+', tags: [['e', mid]] }),
    ev({
      kind: 30000,
      pubkey: pk,
      tags: [
        ['d', 'communities'],
        ['p', co]
      ]
    }),
    ev({ kind: 1, pubkey: pk, content: 'Hallo', tags: [['h', co]] }),
    ev({ kind: 1, pubkey: pk, content: 'irgendwo', tags: [] }),
    ev({
      kind: 16,
      pubkey: co,
      created_at: 200,
      tags: [
        ['a', adr],
        ['h', co]
      ]
    }),
    ev({
      kind: 31925,
      pubkey: pk,
      tags: [
        ['a', adr],
        ['status', 'accepted']
      ]
    }),
    ev({ kind: 1, pubkey: pk, content: 'Zukunft', created_at: 10 ** 9, tags: [['h', co]] })
  ];
  const liste = aktivitaeten(events, coms, name, 1000);

  it('Sätze je Art, neueste zuerst, Unbekanntes fällt heraus', () => {
    expect(liste.map(satz)).toEqual([
      'relilab hat Psalmen in relilab geteilt',
      'Anna hat zu Psalmen geschrieben:',
      'Anna hat Psalmen geliked',
      'Anna ist relilab beigetreten',
      'Anna schreibt in relilab:',
      'Anna hat Psalmen im Kalender gespeichert',
      'Anna hat Psalmen veröffentlicht'
    ]);
    expect(liste[1].zitat).toBe('Schön!');
  });
  it('Links nur auf Routen der App', () => {
    const hrefs = liste.flatMap((a) => a.teile.map((t) => t.href).filter(Boolean));
    for (const h of hrefs) expect(h).toMatch(/^\/(communities|personen|material|news|termine)\//);
  });
  it('Community-Bezug auch über das Ziel', () => {
    expect(liste.every((a) => a.communities.includes(co))).toBe(true);
  });
});

describe('brauchbar', () => {
  const bekannt = bekannteInhalte([material]);
  it('nimmt nur, was einen Eintrag ergeben kann', () => {
    expect(brauchbar(ev({ kind: 30142, pubkey: pk, tags: [['d', 'x']] }), bekannt, coms)).toBe(
      true
    );
    expect(brauchbar(ev({ kind: 30142, pubkey: pk }), bekannt, coms)).toBe(false);
    expect(
      brauchbar(ev({ kind: 1, pubkey: pk, content: 'x', tags: [['h', co]] }), bekannt, coms)
    ).toBe(true);
    expect(brauchbar(ev({ kind: 1, pubkey: pk, content: 'x' }), bekannt, coms)).toBe(false);
    expect(brauchbar(ev({ kind: 7, pubkey: pk, tags: [['e', mid]] }), bekannt, coms)).toBe(true);
    expect(
      brauchbar(ev({ kind: 7, pubkey: pk, tags: [['e', '22'.repeat(32)]] }), bekannt, coms)
    ).toBe(false);
    expect(brauchbar(ev({ kind: 1111, pubkey: pk, tags: [['A', adr]] }), bekannt, coms)).toBe(
      false
    );
    expect(brauchbar(ev({ kind: 16, pubkey: pk, tags: [['a', adr]] }), bekannt, coms)).toBe(true);
    expect(
      brauchbar(ev({ kind: 1, pubkey: 'x', content: 'x', tags: [['h', co]] }), bekannt, coms)
    ).toBe(false);
  });
});

describe('bekannteCommunities', () => {
  const test = 'dd'.repeat(32);
  const defs = [ev({ kind: 10222, pubkey: co }), ev({ kind: 10222, pubkey: test })];
  const label = [
    ev({
      kind: 1985,
      pubkey: HUB_KONTO,
      tags: [
        ['L', LABEL_NS],
        ['l', 'thema', LABEL_NS],
        ['p', co]
      ]
    })
  ];
  const hub = 'ee'.repeat(32);
  const coms = bekannteCommunities([hub], defs, label);
  it('Hub-Schlüssel und eingeordnete Communities, keine bloßen Definitionen', () => {
    expect(coms.has(co) && coms.has(hub)).toBe(true);
    expect(coms.has(test)).toBe(false);
  });
  it('Beitritt zu einer nicht eingeordneten Community ergibt nichts', () => {
    const beitritt = ev({
      kind: 30000,
      pubkey: pk,
      tags: [
        ['d', 'communities'],
        ['p', test]
      ]
    });
    expect(aktivitaeten([beitritt], coms, name, 1000)).toEqual([]);
  });
});

describe('zeitRelativ', () => {
  it('Stufen', () => {
    expect(zeitRelativ(1000, 1030)).toBe('gerade eben');
    expect(zeitRelativ(1000, 1000 + 300)).toBe('vor 5 Min.');
    expect(zeitRelativ(1000, 1000 + 7200)).toBe('vor 2 Std.');
    expect(zeitRelativ(1000, 1000 + 3 * 86400)).toBe('vor 3 Tg.');
  });
});
