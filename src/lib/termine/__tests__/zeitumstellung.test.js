// Termine rund um die Zeitumstellung (Europe/Berlin: 29.03.2026 springt 02:00 auf 03:00).
process.env.TZ = 'Europe/Berlin';
import { describe, expect, it } from 'vitest';
import { evToTermin } from '$lib/helpers/termin.js';
import { leererTermin, terminPruefen } from '../vorlage.js';

const tag = (/** @type {number} */ sek) => new Date(sek * 1000).toLocaleDateString('de-DE');

describe('ganztägige Termine über die Zeitumstellung', () => {
  it('27. bis 29. März (end 2026-03-30, exklusiv) endet am 29. März', () => {
    const t = evToTermin(
      /** @type {any} */ ({
        kind: 31922,
        pubkey: 'a'.repeat(64),
        created_at: 1,
        content: '',
        tags: [
          ['d', 'x'],
          ['title', 'X'],
          ['start', '2026-03-27'],
          ['end', '2026-03-30']
        ]
      })
    );
    expect(tag(t.start)).toBe('27.3.2026');
    expect(tag(t.ende)).toBe('29.3.2026');
  });
});

describe('Startzeit, die es am Tag der Umstellung nicht gibt', () => {
  it('02:30 am 29. März wird gemeldet statt still verschoben', () => {
    const f = { ...leererTermin(), titel: 'X', startDatum: '2026-03-29', startZeit: '02:30' };
    expect(terminPruefen(f).start).toMatch(/Zeitumstellung/);
  });
  it('eine Endzeit in der Lücke wird ebenso gemeldet', () => {
    const f = {
      ...leererTermin(),
      titel: 'X',
      startDatum: '2026-03-29',
      startZeit: '01:00',
      endZeit: '02:15'
    };
    expect(terminPruefen(f).ende).toMatch(/Zeitumstellung/);
  });
  it('gewöhnliche Zeiten bleiben gültig', () => {
    const f = { ...leererTermin(), titel: 'X', startDatum: '2026-03-29', startZeit: '03:30' };
    expect(terminPruefen(f)).toEqual({});
  });
});
