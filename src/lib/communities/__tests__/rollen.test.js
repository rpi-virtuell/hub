// Fälle der Rollenprüfung (index.html: coAbschnitte, coPruefer, coPruefen).
import { describe, expect, it } from 'vitest';
import { GRUPPEN_RELAY } from '$lib/config/relays.js';
import { abschnitte, gruppeLesen, moderation, nurBerechtigte, pruefer } from '../rollen.js';

const co = 'cc'.repeat(32);
const mod = 'dd'.repeat(32);
const mit = 'ee'.repeat(32);
const fremd = 'ff'.repeat(32);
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

const def = ev({
  kind: 10222,
  pubkey: co,
  created_at: 10,
  tags: [
    ['membership', 'g1', GRUPPEN_RELAY],
    ['content', 'Learning'],
    ['k', '30142'],
    ['access', 'members'],
    ['content', 'Articles'],
    ['k', '30023'],
    ['access', 'role', 'redaktion'],
    ['content', 'Calendar'],
    ['k', '31923']
  ]
});
const gruppe = gruppeLesen(
  [
    ev({
      kind: 39001,
      tags: [
        ['d', 'g1'],
        ['p', mod, 'moderator', 'redaktion']
      ]
    }),
    ev({
      kind: 39002,
      tags: [
        ['d', 'g1'],
        ['p', mit]
      ]
    }),
    ev({
      kind: 39002,
      tags: [
        ['d', 'anders'],
        ['p', fremd]
      ]
    })
  ],
  'g1'
);

describe('moderation', () => {
  it('membership-Zeiger macht eine Community moderiert; concord bleibt draußen', () => {
    expect(moderation(def)).toEqual({ gruppe: 'g1', lesbar: true });
    expect(moderation(ev({ tags: [['membership', 'g', 'wss://anders']] }))).toEqual({
      gruppe: 'g',
      lesbar: false
    });
    expect(
      moderation(
        ev({
          tags: [
            ['membership', 'g1', GRUPPEN_RELAY],
            ['concord', 'x']
          ]
        })
      )
    ).toBeNull();
    expect(moderation(undefined)).toBeNull();
  });
});

describe('abschnitte und pruefer', () => {
  it('Regel je Inhaltsart; ohne access offen', () => {
    const je = abschnitte(def.tags);
    expect(je.get(30142)).toEqual({ rolle: '' });
    expect(je.get(30023)).toEqual({ rolle: 'redaktion' });
    expect(je.get(31923)).toBeNull();
  });
  it('Mitglieder, Rollen, Community-Schlüssel', () => {
    const darf = pruefer(co, def, gruppe, []);
    expect(darf(30142, mit)).toBe(true);
    expect(darf(30142, mod)).toBe(true);
    expect(darf(30142, fremd)).toBe(false);
    expect(darf(30023, mit)).toBe(false);
    expect(darf(30023, mod)).toBe(true);
    expect(darf(30023, co)).toBe(true);
    expect(darf(31923, fremd)).toBe(true);
  });
  it('Override einer Moderatorin ersetzt die Abschnitte, wenn neuer', () => {
    const ov = ev({
      kind: 30223,
      pubkey: mod,
      created_at: 20,
      tags: [
        ['d', co],
        ['content', 'L'],
        ['k', '30142']
      ]
    });
    expect(pruefer(co, def, gruppe, [ov])(30142, fremd)).toBe(true);
    expect(pruefer(co, def, gruppe, [{ ...ov, pubkey: mit }])(30142, fremd)).toBe(false);
    expect(pruefer(co, def, gruppe, [{ ...ov, created_at: 5 }])(30142, fremd)).toBe(false);
  });
  it('private Gruppen zeigen ihre Mitglieder nicht', () => {
    const g = gruppeLesen([ev({ kind: 39000, tags: [['d', 'g1'], ['private']] })], 'g1');
    expect(g.privat).toBe(true);
    expect(g.da).toBe(false);
  });
});

describe('nurBerechtigte', () => {
  it('filtert Inhalte und Reposts nach Absender, zählt Verborgenes', () => {
    const darf = pruefer(co, def, gruppe, []);
    const ziel = `30142:${fremd}:x`;
    const { events, verborgen } = nurBerechtigte(
      [
        ev({ kind: 30142, pubkey: mit, tags: [['h', co]] }),
        ev({ kind: 30142, pubkey: fremd, tags: [['h', co]] }),
        ev({
          kind: 16,
          pubkey: fremd,
          tags: [
            ['h', co],
            ['a', ziel]
          ]
        }),
        ev({
          kind: 16,
          pubkey: mit,
          tags: [
            ['h', co],
            ['a', ziel]
          ]
        }),
        ev({ kind: 0, pubkey: fremd })
      ],
      co,
      darf
    );
    expect(events.map((e) => `${e.kind}:${e.pubkey}`)).toEqual([
      `30142:${mit}`,
      `16:${mit}`,
      `0:${fremd}`
    ]);
    expect(verborgen).toBe(2);
  });
});
