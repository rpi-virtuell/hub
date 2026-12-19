// Fälle aus tests/kalender-personen.test.ts des Prototyps, mit den echten Quellen.
import { describe, expect, it } from 'vitest';
import { KAL_QUELLEN, RL_HEX } from '$lib/config/quellen.js';
import { evToTermin, terminLogik, terminMerkmale, terminZeit } from '../termin.js';

const labor = /** @type {string} */ (KAL_QUELLEN.find((q) => q.logik === 'labor')?.hex);
const institut = /** @type {string} */ (KAL_QUELLEN.find((q) => q.logik === 'institut')?.hex);
const ev = (/** @type {string} */ pubkey, /** @type {string[][]} */ tags, content = '') =>
  /** @type {any} */ ({ kind: 31923, pubkey, created_at: 1, content, tags, id: '', sig: '' });

describe('terminLogik', () => {
  it('Labor-Quelle', () => expect(terminLogik(ev(labor, []))).toBe('labor'));
  it('t=relilab ohne Groß-/Kleinschreibung', () =>
    expect(terminLogik(ev(institut, [['t', 'Relilab']]))).toBe('labor'));
  it('h=relilab', () => expect(terminLogik(ev(institut, [['h', RL_HEX]]))).toBe('labor'));
  it('sonst Institut, auch unbekannt', () => {
    expect(terminLogik(ev(institut, []))).toBe('institut');
    expect(terminLogik(ev('00'.repeat(32), []))).toBe('institut');
  });
});

describe('terminMerkmale', () => {
  it('fehlende Angabe ist null', () =>
    expect(terminMerkmale(ev('', []))).toEqual({
      online: null,
      anmeldung: null,
      kostenfrei: null
    }));
  it('online, Anmeldung, kostenfrei', () =>
    expect(
      terminMerkmale(
        ev('', [
          ['location', 'Zoom: https://relilab.org/live'],
          ['registrationUrl', 'https://x.org/a'],
          ['price', '0', 'EUR']
        ])
      )
    ).toEqual({ online: true, anmeldung: true, kostenfrei: true }));
  it('Präsenz, Preis, unsichere Anmeldung', () =>
    expect(
      terminMerkmale(
        ev('', [
          ['location', 'Evangelische Akademie Frankfurt'],
          ['price', '25', 'EUR'],
          ['registrationUrl', 'javascript:x']
        ])
      )
    ).toEqual({ online: false, anmeldung: null, kostenfrei: false }));
});

describe('evToTermin', () => {
  it('Felder, sichere Adressen, Absender', () => {
    const t = evToTermin(
      ev(labor, [
        ['d', 'a1'],
        ['title', 'Treffen'],
        ['start', '1798000000'],
        ['location', 'https://zoom.us/j/1'],
        ['t', 'relilab'],
        ['t', 'KI'],
        ['t', 'KI'],
        ['contributor:name', 'B'],
        ['performer:name', 'A'],
        ['image', 'javascript:x'],
        ['r', 'https://relilab.org/t']
      ])
    );
    expect(t).toMatchObject({ d: 'a1', titel: 'Treffen', start: 1798000000, ende: 0 });
    expect(t.ort).toBe('Online (Zoom)');
    expect(t.schlagworte).toEqual(['KI']);
    expect(t.mit).toEqual(['A', 'B']);
    expect(t.bild).toBe('');
    expect(t.quelle).toBe('https://relilab.org/t');
    expect(t.absender).toBe('relilab.org');
    expect(t.naddr).toMatch(/^naddr1/);
  });
  it('Kurztext am Wort gekürzt', () => {
    const t = evToTermin(ev(institut, [], 'wort '.repeat(100)));
    expect(t.kurz.length).toBeLessThanOrEqual(302);
    expect(t.kurz.endsWith(' …')).toBe(true);
  });
});

describe('terminZeit', () => {
  it('ohne Start leer', () => expect(terminZeit({ start: 0, ende: 0 })).toBe(''));
  it('Beginn und Ende am selben Tag', () => {
    const s = new Date(2026, 11, 22, 18, 0).getTime() / 1000;
    expect(terminZeit({ start: s, ende: s + 5400 })).toBe('Di., 22.12.2026 · 18:00–19:30 Uhr');
  });
  it('über mehrere Tage mit Enddatum', () => {
    const s = new Date(2026, 11, 22, 18, 0).getTime() / 1000;
    expect(terminZeit({ start: s, ende: s + 86400 })).toContain('Mi., 23.12.2026');
  });
});
