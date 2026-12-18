// Kurztext im Band „Gerade im Gespräch“: lange Adressen und Nostr-Verweise stören den Lesefluss.
import { describe, expect, it } from 'vitest';
import { gespraechText } from '../logik.js';

describe('gespraechText', () => {
  it('Nostr-Verweise werden zu „(Verweis)“', () => {
    expect(gespraechText('Neuer Termin: nostr:naddr1qvzqqqrukvpzq8zl7092ekzzcqwu4reh…')).toBe(
      'Neuer Termin: (Verweis)'
    );
  });
  it('Bildadressen werden zu „(Bild)“, andere Adressen zum Hostnamen', () => {
    expect(
      gespraechText(
        'https://lifehacker.com/tech/bluesky-is-down https://blossom.edufeed.org/6ed1d8.png'
      )
    ).toBe('lifehacker.com (Bild)');
  });
  it('www. fällt weg, gewöhnlicher Text bleibt', () => {
    expect(gespraechText('Schau: https://www.nope.edufeed.org/ – gut')).toBe(
      'Schau: nope.edufeed.org – gut'
    );
    expect(gespraechText('heute noch?')).toBe('heute noch?');
  });
  it('Leerraum wird zusammengezogen', () => {
    expect(gespraechText('  a \n\n b  ')).toBe('a b');
  });
});
