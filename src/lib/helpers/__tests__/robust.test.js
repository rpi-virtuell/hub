// Fremde Events mit unsinnigen Werten dürfen keine Seite zum Absturz bringen (Durchsicht Phase 2).
import { describe, expect, it } from 'vitest';
import { datumKurz } from '../datum.js';
import { evToTermin, terminZeit } from '../termin.js';
import { mdSeite } from '../markdown.js';
import { zeitWert } from '../tags.js';
import { newsZeit } from '$lib/news/news.js';

/** @param {string[][]} tags @returns {import('nostr-tools').NostrEvent} */
const ev = (tags) => ({
  id: '0'.repeat(64),
  sig: '0'.repeat(128),
  kind: 31923,
  pubkey: 'a'.repeat(64),
  created_at: 1,
  tags,
  content: ''
});

describe('Zeiten außerhalb des darstellbaren Bereichs', () => {
  it('zeitWert lässt nur sinnvolle Sekunden durch', () => {
    expect(zeitWert('1798000000')).toBe(1798000000);
    expect(zeitWert('9999999999999')).toBe(0);
    expect(zeitWert('-5')).toBe(0);
    expect(zeitWert('abc')).toBe(0);
  });
  it('datumKurz wirft nicht bei riesigen Werten', () => {
    expect(datumKurz(9999999999999)).toBe('');
  });
  it('ein Termin mit start=9999999999999 wird ohne Zeit gelesen und lässt sich anzeigen', () => {
    const t = evToTermin(
      ev([
        ['d', 'x'],
        ['title', 'X'],
        ['start', '9999999999999'],
        ['end', '9999999999999']
      ])
    );
    expect(t.start).toBe(0);
    expect(t.ende).toBe(0);
    expect(() => terminZeit(t)).not.toThrow();
  });
  it('newsZeit fällt bei unsinnigem published_at auf created_at zurück', () => {
    expect(
      newsZeit({ ...ev([['published_at', '9999999999999']]), kind: 30023, created_at: 5 })
    ).toBe(5);
  });
});

describe('mdSeite mit feindlichen Eingaben', () => {
  it('lange Zeilen aus [ und ![ bleiben schnell', () => {
    const t0 = performance.now();
    mdSeite('['.repeat(60000));
    mdSeite('!['.repeat(30000));
    expect(performance.now() - t0).toBeLessThan(300);
  });
  it('Auszeichnung greift nicht in die Link-Adresse', () => {
    const h = mdSeite('[y](https://e.com/**b) **c**');
    expect(h).toContain('href="https://e.com/**b"');
    expect(h).toContain('<b>c</b>');
  });
  it('Anführungszeichen in Adressen werden einmal maskiert', () => {
    expect(mdSeite("[y](https://e.com/a'b)")).toContain('href="https://e.com/a&#39;b"');
  });
  it('Platzhalterzeichen im Text werden nicht zu undefined', () => {
    expect(mdSeite('a 0 b')).not.toContain('undefined');
  });
  it('Links geben die Seite nicht weiter', () => {
    expect(mdSeite('[y](https://e.com)')).toContain('rel="noopener noreferrer nofollow"');
  });
});
