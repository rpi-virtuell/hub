import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '$lib/helpers/kontrast.js';

const css = readFileSync('src/lib/styles/tokens.css', 'utf8');
/** @param {string} name */
const wert = (name) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`--${name} fehlt`);
  return m[1].toUpperCase();
};
const DINGE = ['material', 'termine', 'news', 'communities', 'personen'];

describe('tokens.css', () => {
  it('Blau der Marke', () => {
    expect(wert('c-hub')).toBe('#0073AA');
    expect(wert('x-hub')).toBe('#005A87');
    expect(wert('t-hub')).toBe('#E3F1F8');
  });

  it('fünf Dinge mit den Werten des Prototyps, neu benannt', () => {
    expect(wert('n-material')).toBe('#85992C');
    expect(wert('n-termine')).toBe('#DAB000');
    expect(wert('n-personen')).toBe('#AF4112');
    expect(wert('n-communities')).toBe('#B549F0');
    expect(wert('n-news')).toBe('#F1693E');
    expect(wert('nx-personen')).toBe('#8F330B');
    expect(wert('nx-communities')).toBe('#7A1FB5');
    expect(wert('nt-communities')).toBe('#F1E0FC');
  });

  it('Schrift in dunkler Fassung hält 4,5:1 auf paper, card und eigener Fläche', () => {
    for (const d of DINGE)
      for (const grund of ['paper', 'card', `nt-${d}`])
        expect(contrast(wert(`nx-${d}`), wert(grund)), `${d} auf ${grund}`).toBeGreaterThanOrEqual(
          4.5
        );
    for (const grund of ['paper', 'card', 't-hub'])
      expect(contrast(wert('x-hub'), wert(grund)), `hub auf ${grund}`).toBeGreaterThanOrEqual(4.5);
    for (const grund of ['paper', 'card'])
      for (const s of ['ink', 'muted'])
        expect(contrast(wert(s), wert(grund)), `${s} auf ${grund}`).toBeGreaterThanOrEqual(4.5);
  });

  it('keine alten Namen', () => {
    for (const alt of [
      'gespraeche',
      'menschen',
      'finden',
      'erstellen',
      'kooperieren',
      'veroeffentlichen'
    ])
      expect(css).not.toContain(alt);
  });
});
