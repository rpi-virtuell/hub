// Fälle aus tests/sammlung.test.ts des Prototyps (aTagLesen, repostZiel), dazu npub mit Prüfsumme.
import { describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import { FO_HEX, FO_NPUB } from '$lib/config/quellen.js';
import { aTagLesen, hexAusNpub, naddrFuer, npubFuer, repostZiel } from '../adresse.js';

const pk = 'ab'.repeat(32);
const id = 'cd'.repeat(32);

describe('aTagLesen', () => {
  it('gültig', () =>
    expect(aTagLesen(`30142:${pk}:https://x.org/r`)).toEqual({
      kind: 30142,
      pk,
      d: 'https://x.org/r'
    }));
  it('ungültig', () => {
    for (const w of ['30023:abc:x', `30023:${pk}:`, `kind:${pk}:x`, undefined])
      expect(aTagLesen(w)).toBeNull();
  });
});

describe('repostZiel', () => {
  it('a vor e', () =>
    expect(
      repostZiel({
        tags: [
          ['e', id],
          ['a', `30142:${pk}:m1`],
          ['k', '30142']
        ]
      })
    ).toEqual({
      adr: `30142:${pk}:m1`,
      kind: 30142,
      pk,
      d: 'm1'
    }));
  it('sonst e mit 64 Hex', () =>
    expect(
      repostZiel({
        tags: [
          ['e', id],
          ['k', '31923']
        ]
      })
    ).toEqual({ adr: `e:${id}`, id, kind: 31923 }));
  it('sonst null', () => expect(repostZiel({ tags: [['e', 'kaputt']] })).toBeNull());
});

describe('Schlüssel und Adressen', () => {
  it('npub hin und zurück', () => {
    expect(hexAusNpub(FO_NPUB)).toBe(FO_HEX);
    expect(npubFuer(FO_HEX)).toBe(FO_NPUB);
  });
  it('falsche Prüfsumme, anderer Typ, Unsinn: null', () => {
    expect(hexAusNpub(FO_NPUB.slice(0, -1) + (FO_NPUB.endsWith('e') ? 'f' : 'e'))).toBeNull();
    expect(hexAusNpub(nip19.noteEncode(id))).toBeNull();
    expect(hexAusNpub('npub1xyz')).toBeNull();
    expect(npubFuer('AB'.repeat(32))).toBe('');
  });
  it('naddr mit d, kind und Schlüssel', () => {
    const n = naddrFuer({ kind: 30142, pubkey: pk, tags: [['d', 'm1']] });
    expect(nip19.decode(n)).toEqual({
      type: 'naddr',
      data: { kind: 30142, pubkey: pk, identifier: 'm1', relays: [] }
    });
    expect(naddrFuer({ kind: 30142, pubkey: 'x', tags: [] })).toBe('');
  });
});
