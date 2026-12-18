// Fälle aus tests/sammlung.test.ts des Prototyps (coEintraege, entferntAus), auf Events umgestellt.
import { describe, expect, it } from 'vitest';
import { coEintraege, communityFilter, zielFilter } from '../community.js';

const co = 'ee'.repeat(32);
const pk = 'ab'.repeat(32);
const id = 'cd'.repeat(32);
/** @param {Partial<import('nostr-tools').Event>} e */
const ev = (e) =>
  /** @type {import('nostr-tools').Event} */ ({ id: '', content: '', sig: '', tags: [], ...e });

describe('communityFilter', () => {
  it('fünf Filter, Gesundheitsblick zuletzt', () => {
    const f = communityFilter(co);
    expect(f).toHaveLength(5);
    expect(f[0]).toEqual({ kinds: [30142, 30023, 31923], '#h': [co], limit: 150 });
    expect(f[3]).toMatchObject({ kinds: [1985], authors: [co], '#L': ['communikey.moderation'] });
    expect(f[4]).toEqual({ kinds: [0], authors: [co], limit: 1 });
  });
});

describe('coEintraege', () => {
  const remove = /** @type {string[]} */ (['l', 'remove', 'communikey.moderation']);
  const events = [
    ev({
      kind: 1985,
      pubkey: co,
      created_at: 1,
      tags: [remove, ['h', co], ['e', id], ['a', `30142:${pk}:weg`]]
    }),
    ev({
      kind: 1985,
      pubkey: pk,
      created_at: 1,
      tags: [remove, ['h', co], ['a', `30142:${pk}:bleibt`]]
    }),
    ev({
      id: 'x1',
      kind: 31923,
      pubkey: pk,
      created_at: 10,
      tags: [
        ['d', 't1'],
        ['h', co]
      ]
    }),
    ev({
      id: 'x2',
      kind: 30142,
      pubkey: pk,
      created_at: 11,
      tags: [
        ['d', 'weg'],
        ['h', co]
      ]
    }),
    ev({
      id: 'x3',
      kind: 30142,
      pubkey: pk,
      created_at: 12,
      tags: [
        ['d', 'bleibt'],
        ['h', 'ff'.repeat(32)]
      ]
    }),
    ev({ id: 'x4', kind: 0, pubkey: co, created_at: 13, tags: [] }),
    ev({
      kind: 16,
      pubkey: co,
      created_at: 20,
      tags: [
        ['a', `30142:${pk}:m1`],
        ['k', '30142'],
        ['h', co]
      ]
    }),
    ev({
      kind: 16,
      pubkey: co,
      created_at: 21,
      tags: [
        ['a', `30142:${pk}:m1`],
        ['h', co]
      ]
    }),
    ev({
      kind: 16,
      pubkey: co,
      created_at: 22,
      tags: [
        ['e', id],
        ['k', '30023'],
        ['h', co]
      ]
    })
  ];
  const e = coEintraege(events, co);

  it('entfernt weg, Duplikat einmal, fremde Community und Profil nicht, neueste zuerst', () =>
    expect(e.map((x) => x.adr)).toEqual([`30142:${pk}:m1`, `31923:${pk}:t1`]));
  it('Repost-Ziel ohne Event, geteilt vom Community-Schlüssel', () => {
    expect(e[0]).toMatchObject({ geteilt: co, zeit: 21, ev: null });
    expect(e[1].geteilt).toBeNull();
  });
  it('zielFilter fragt nur die fehlenden Ziele', () =>
    expect(zielFilter(e)).toEqual([
      { kinds: [30142, 30023, 31923], authors: [pk], '#d': ['m1'], limit: 11 }
    ]));
});
