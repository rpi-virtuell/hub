import { describe, expect, it } from 'vitest';
import { aufloesen, eigeneEintraege, feedEintraege, katalogListen, kurzHash } from '../katalog.js';

const co = 'cc'.repeat(32);
const pk = 'aa'.repeat(32);
/** @param {Partial<import('nostr-tools').Event>} e */
const ev = (e) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: '',
    content: '',
    sig: '',
    tags: [],
    created_at: 1,
    ...e
  });

describe('katalogListen', () => {
  it('nur katalog und katalog-<thema> des Schlüssels, katalog zuerst, Ungültiges gezählt', () => {
    const l = katalogListen(
      [
        ev({
          kind: 30004,
          pubkey: co,
          created_at: 9,
          tags: [
            ['d', 'katalog-psalmen'],
            ['title', 'Psalmen']
          ]
        }),
        ev({
          kind: 30004,
          pubkey: co,
          created_at: 1,
          tags: [
            ['d', 'katalog'],
            ['a', `30142:${pk}:x`],
            ['a', `30142:${pk}:x`],
            ['a', 'kaputt']
          ]
        }),
        ev({ kind: 30004, pubkey: co, tags: [['d', 'favoriten']] }),
        ev({ kind: 30004, pubkey: pk, tags: [['d', 'katalog']] })
      ],
      co
    );
    expect(l.map((x) => x.titel)).toEqual(['katalog', 'Psalmen']);
    expect(l[0].eintraege).toHaveLength(1);
    expect(l[0].unaufloesbar).toBe(1);
  });
});

describe('aufloesen', () => {
  it('exakt nach Adresse oder Kennung, neueste Fassung', () => {
    const alt = ev({ kind: 30142, pubkey: pk, created_at: 1, tags: [['d', 'x']] });
    const neu = ev({ kind: 30142, pubkey: pk, created_at: 2, tags: [['d', 'x']] });
    const byId = ev({ id: '11'.repeat(32), kind: 30023, pubkey: pk, tags: [['d', 'y']] });
    const leer = { kind: 30142, pk, d: 'x', ev: null, geteilt: null, zeit: 0 };
    const r = aufloesen(
      [
        { ...leer, adr: `30142:${pk}:x` },
        { ...leer, adr: 'e:' + '11'.repeat(32) },
        { ...leer, adr: `30142:${pk}:z` }
      ],
      [neu, alt, byId]
    );
    expect(r.map((e) => e.ev)).toEqual([neu, byId, null]);
  });
});

describe('eigeneEintraege und kurzHash', () => {
  it('eigene Inhalte des Schlüssels, neueste zuerst', () => {
    const e = eigeneEintraege(
      [
        ev({ kind: 30023, pubkey: co, created_at: 1, tags: [['d', 'a']] }),
        ev({ kind: 31923, pubkey: co, created_at: 3, tags: [['d', 'b']] }),
        ev({ kind: 30023, pubkey: pk, tags: [['d', 'c']] })
      ],
      co
    );
    expect(e.map((x) => x.d)).toEqual(['b', 'a']);
  });
  it('Hash hängt nicht an der Reihenfolge', () => {
    expect(kurzHash(['a', 'b'])).toBe(kurzHash(['b', 'a']));
    expect(kurzHash(['a', 'b'])).not.toBe(kurzHash(['a', 'c']));
  });
});

describe('feedEintraege', () => {
  it('geteilt und eigen je Adresse einmal, Teiler bleibt, Event ergänzt, neueste zuerst', () => {
    const eigen = ev({ kind: 30023, pubkey: co, created_at: 5, tags: [['d', 'x']] });
    const neu = ev({ kind: 30142, pubkey: co, created_at: 8, tags: [['d', 'm']] });
    const geteilt = [
      { adr: `30023:${co}:x`, kind: 30023, pk: co, d: 'x', ev: null, geteilt: pk, zeit: 7 }
    ];
    const f = feedEintraege(geteilt, eigeneEintraege([eigen, neu], co));
    expect(f.map((e) => e.adr)).toEqual([`30142:${co}:m`, `30023:${co}:x`]);
    expect(f[1]).toMatchObject({ geteilt: pk, ev: eigen, zeit: 7 });
  });
});
