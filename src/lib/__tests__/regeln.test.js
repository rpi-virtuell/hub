// Zusagen der Übergabe (docs/uebergabe-umbau.md, Abschnitt 2), als Text über alle Dateien unter src/ geprüft.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** @param {string} dir @returns {string[]} */
const dateien = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? dateien(join(dir, e.name))
      : /\.(js|svelte|css|html)$/.test(e.name)
        ? [join(dir, e.name)]
        : []
  );
const quellen = dateien('src')
  .filter((f) => !f.includes('__tests__'))
  .map((f) => ({ f, text: readFileSync(f, 'utf8') }));

describe('Regeln der Übergabe', () => {
  it('der frühere Name steht in keiner Datei', () => {
    for (const { f, text } of quellen) expect(text, f).not.toContain('ReliHub');
  });

  it('kein SimplePool aus nostr-tools', () => {
    for (const { f, text } of quellen) expect(text, f).not.toMatch(/SimplePool/);
  });

  // ich.svelte.js hält in sessionStorage nur den öffentlichen Schlüssel und die Art der Anmeldung (ADR-0021).
  it('Browserspeicher nur für den Datenstand und den öffentlichen Schlüssel', () => {
    for (const { f, text } of quellen)
      if (!f.endsWith('datenstand.svelte.js') && !f.endsWith('ich.svelte.js'))
        expect(text, f).not.toMatch(/localStorage|sessionStorage/);
  });

  it('Links nach außen nur als „Zur Quelle“', () => {
    for (const { f, text } of quellen)
      for (const m of text.matchAll(/<a\b[^>]*href="https?:[^>]*>([\s\S]*?)<\/a>/g))
        expect(m[1], f).toContain('Zur Quelle');
  });
});
