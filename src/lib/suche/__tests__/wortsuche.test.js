import { describe, expect, it } from 'vitest';
import { fundIds, restKnopf, restSatz, suchWort, wortFilter } from '../wortsuche.js';

const PK = 'a'.repeat(64);
/** @param {Partial<import('nostr-tools').Event>} e */
const ev = (e) =>
  /** @type {import('nostr-tools').Event} */ ({ kind: 30142, pubkey: PK, tags: [], ...e });

/** @param {Partial<import('../wortsuche.js').Fund>} f */
const fund = (f) => ({
  q: 'advent',
  ids: new Set(),
  voll: false,
  rest: null,
  restLauf: false,
  ...f
});

describe('Wortsuche beim Material-Relay', () => {
  it('normalisiert das Wort: ohne Raute, klein, Leerraum einfach, höchstens 200 Zeichen', () => {
    expect(suchWort('  #Advent   und\tWeihnachten ')).toBe('advent und weihnachten');
    expect(suchWort('x'.repeat(300))).toHaveLength(200);
    expect(suchWort(undefined)).toBe('');
  });

  it('fragt nur 30142 mit fit:only oder fit:rest, höchstens 100', () => {
    expect(wortFilter('advent', 'only')).toEqual([
      { kinds: [30142], search: 'advent fit:only', limit: 100 }
    ]);
    expect(wortFilter('advent', 'rest')[0].search).toBe('advent fit:rest');
  });

  it('nimmt nur gültige Materialien als Kennungen wie im Gefüge', () => {
    const ids = fundIds([
      ev({ tags: [['d', 'x']] }),
      ev({ tags: [] }),
      ev({ pubkey: 'zz', tags: [['d', 'y']] }),
      ev({ kind: 1, tags: [['d', 'z']] })
    ]);
    expect([...ids]).toEqual([`m:30142:${PK}:x`]);
  });

  it('zeigt den Knopf nur nach Antwort zum Wort im Feld, ohne Rest und ohne Auswahl', () => {
    expect(restKnopf('advent', null, false).zeigen).toBe(false);
    expect(restKnopf('advent', fund({}), false)).toEqual({
      zeigen: true,
      laeuft: false,
      text: 'Weniger passende Materialien zeigen ›'
    });
    expect(restKnopf('adventskranz', fund({}), false).zeigen).toBe(false);
    expect(restKnopf('advent', fund({}), true).zeigen).toBe(false);
    expect(restKnopf('advent', fund({ rest: new Set() }), false).zeigen).toBe(false);
    expect(restKnopf('ad', fund({ q: 'ad' }), false).zeigen).toBe(false);
    const l = restKnopf('advent', fund({ restLauf: true }), false);
    expect(l.laeuft).toBe(true);
    expect(l.text).toBe('Weniger passende Materialien werden geholt …');
  });

  it('nennt die Zahl der weniger passenden erst nach dem Nachholen', () => {
    expect(restSatz('advent', fund({}))).toBe('');
    expect(restSatz('advent', fund({ rest: new Set(['a', 'b']) }))).toBe(
      ' Darunter 2 weniger passende Materialien.'
    );
    expect(restSatz('advent', fund({ rest: new Set() }))).toBe(
      ' Weniger passende Materialien gibt es dazu nicht.'
    );
  });
});
