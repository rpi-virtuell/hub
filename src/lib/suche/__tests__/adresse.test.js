import { describe, expect, it } from 'vitest';
import { sucheLesen, sucheSuchteil, suchwort } from '../adresse.js';

describe('Adresse der Suche', () => {
  it('Suchwort ist reiner Text ohne Raute, höchstens 200 Zeichen', () => {
    expect(suchwort('  #Advent ')).toBe('Advent');
    expect(suchwort('x'.repeat(300))).toHaveLength(200);
    expect(suchwort(null)).toBe('');
  });

  it('liest q und wahl', () => {
    expect(sucheLesen(new URLSearchParams('q=Advent&wahl=c%3Aab'))).toEqual({
      q: 'Advent',
      wahl: 'c:ab'
    });
    expect(sucheLesen(new URLSearchParams(''))).toEqual({ q: '', wahl: '' });
  });

  it('schreibt die Auswahl vor dem Suchwort, das Suchwort erst ab zwei Zeichen', () => {
    expect(sucheSuchteil({ q: 'Advent', wahl: 'p:ab' })).toBe('?wahl=p%3Aab');
    expect(sucheSuchteil({ q: 'Advent Frieden' })).toBe('?q=Advent%20Frieden');
    expect(sucheSuchteil({ q: 'A' })).toBe('');
    expect(sucheSuchteil({})).toBe('');
  });
});
