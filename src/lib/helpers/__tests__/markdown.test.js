// Fälle aus tests/inhalte.test.ts des Prototyps, dazu Angriffe auf Attribute.
import { describe, expect, it } from 'vitest';
import { mdSeite } from '../markdown.js';

describe('mdSeite', () => {
  const out = mdSeite(
    '# Titel\n\n<script>alert(1)</script> **fett**\n\n- a\n- b\n\n1. eins\n\n> Zitat\n\n[ok](https://oer.community/x) [böse](javascript:alert(1)) ![Bild](bild.jpg) ![Foto](https://blossom.edufeed.org/a.jpg)'
  );

  it('Überschrift eine Stufe tiefer', () => expect(out.startsWith('<h2>Titel</h2>')).toBe(true));
  it('HTML maskiert', () => {
    expect(out).not.toMatch(/<script/);
    expect(out).toMatch(/&lt;script&gt;/);
  });
  it('Auszeichnung', () => {
    expect(out).toMatch(/<b>fett<\/b>/);
    expect(out).toMatch(/<ul><li>a<\/li><li>b<\/li><\/ul>/);
    expect(out).toMatch(/<ol><li>eins<\/li><\/ol>/);
    expect(out).toMatch(/<blockquote>Zitat<\/blockquote>/);
  });
  it('sicherer Link, unsicherer wird Text', () => {
    expect(out).toMatch(
      /<a href="https:\/\/oer\.community\/x"[^>]*rel="noopener noreferrer nofollow"/
    );
    expect(out).not.toMatch(/javascript:/);
    expect(out).toMatch(/böse/);
  });
  it('Bilder nur mit http(s)', () => {
    expect(out).toMatch(/img-fehlt">Bild: Bild</);
    expect(out).toMatch(/<img[^>]*src="https:\/\/blossom\.edufeed\.org\/a\.jpg"/);
  });
  it('leer bleibt leer', () => expect(mdSeite('')).toBe(''));
  it('kein Ausbruch aus Attributen', () => {
    const x = mdSeite(
      '[a](https://x.org/"onmouseover="alert(1)) ![b" onerror="x](https://x.org/b.png)'
    );
    expect(x).not.toMatch(/"onmouseover=|" onerror=/);
    expect(x).toContain('href="https://x.org/%22onmouseover=%22alert(1"');
    expect(x).not.toMatch(/" onmouseover|"onmouseover/);
  });
  it('& in Adressen bleibt eine Adresse', () =>
    expect(mdSeite('[q](https://x.org/?a=1&b=2)')).toContain('href="https://x.org/?a=1&amp;b=2"'));
});
