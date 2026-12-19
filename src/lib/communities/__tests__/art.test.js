import { describe, expect, it } from 'vitest';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { HUB_KONTO, LABEL_NS, artVon, communityListe, labelLesen, mitgliederZahl } from '../art.js';

const a = 'aa'.repeat(32);
const b = 'bb'.repeat(32);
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
/** @param {string} art */
const l = (art) => ['l', art, LABEL_NS];
const label = (
  /** @type {string} */ p,
  /** @type {number} */ t,
  /** @type {string[]} */ ...arten
) =>
  ev({
    kind: 1985,
    pubkey: HUB_KONTO,
    created_at: t,
    tags: [['L', LABEL_NS], ...arten.map(l), ['p', p]]
  });

describe('labelLesen', () => {
  it('neuestes Label je Community, nur bekannte Arten, fremde Absender nie', () => {
    const m = labelLesen([
      label(a, 1, 'thema'),
      label(a, 2, 'institution', 'quatsch'),
      { ...label(b, 5, 'projekt'), pubkey: fremd }
    ]);
    expect(m.get(a)).toEqual(['institution']);
    expect(m.has(b)).toBe(false);
  });
  it('„verborgen“ ergibt keine Art', () => {
    expect(labelLesen([label(a, 1, 'thema'), label(a, 2, 'thema', 'verborgen')]).get(a)).toEqual(
      []
    );
  });
});

describe('artVon und communityListe', () => {
  const def = ev({ kind: 10222, pubkey: a, tags: [l('projekt')] });
  it('Eigenlabel hat Vorrang', () => {
    expect(artVon(a, def, new Map([[a, ['thema']]]))).toEqual(['projekt']);
    expect(artVon(a, undefined, new Map([[a, ['thema']]]))).toEqual(['thema']);
  });
  it('aufgenommen wird nur, wen das Konto eingeordnet hat; feste Communities ohne rpi-virtuell', () => {
    const liste = communityListe(
      [def, ev({ kind: 10222, pubkey: b, tags: [l('thema')] })],
      new Map([[a, ['thema']]])
    );
    const hexe = liste.map((c) => c.hex);
    expect(hexe).toContain(a);
    expect(hexe).not.toContain(b);
    expect(liste.find((c) => c.hex === a)?.arten).toEqual(['projekt']);
    expect(hexe).toContain(CO_SCHLUESSEL.find((c) => c.id === 'relilab')?.hex);
    expect(hexe).not.toContain(CO_SCHLUESSEL.find((c) => c.id === 'rpi-virtuell')?.hex);
  });
  it('rpi-virtuell bleibt draußen, auch mit Definition und Label', () => {
    const rv = /** @type {string} */ (CO_SCHLUESSEL.find((c) => c.id === 'rpi-virtuell')?.hex);
    const liste = communityListe(
      [ev({ kind: 10222, pubkey: rv })],
      new Map([[rv, ['institution']]])
    );
    expect(liste.map((c) => c.hex)).not.toContain(rv);
  });
});

describe('mitgliederZahl', () => {
  it('je Absender die neueste Liste, doppelte p-Tags einmal', () => {
    const z = mitgliederZahl([
      ev({
        kind: 30000,
        pubkey: fremd,
        created_at: 1,
        tags: [
          ['d', 'communities'],
          ['p', a],
          ['p', b]
        ]
      }),
      ev({
        kind: 30000,
        pubkey: fremd,
        created_at: 2,
        tags: [
          ['d', 'communities'],
          ['p', a],
          ['p', a]
        ]
      }),
      ev({
        kind: 30000,
        pubkey: b,
        tags: [
          ['d', 'communities'],
          ['p', a]
        ]
      }),
      ev({
        kind: 30000,
        pubkey: a,
        tags: [
          ['d', 'freunde'],
          ['p', b]
        ]
      })
    ]);
    expect(z.get(a)).toBe(2);
    expect(z.has(b)).toBe(false);
  });
});
