// Fälle aus tests/kalender-personen.test.ts des Prototyps (ohne esc: Svelte maskiert beim Ausgeben).
import { describe, expect, it } from 'vitest';
import { profilAus } from '../profil.js';

const ev = (/** @type {unknown} */ c, pubkey = 'ab'.repeat(32)) => ({
  pubkey,
  content: typeof c === 'string' ? c : JSON.stringify(c)
});

describe('profilAus', () => {
  it('gekürzt, sichere Adressen, Bot erkannt', () => {
    const p = profilAus(
      ev({
        name: '<b>Ada</b>',
        about: 'x '.repeat(200),
        picture: 'data:image/png;base64,AAA',
        website: 'https://ada.example',
        nip05: 'ada@example.org',
        bot: true
      })
    );
    expect(p).toMatchObject({
      name: '<b>Ada</b>',
      bild: '',
      web: 'https://ada.example',
      nip05: 'ada@example.org',
      bot: true
    });
    expect(p?.about.length).toBeLessThanOrEqual(161);
    expect(p?.about.endsWith('…')).toBe(true);
    expect(p?.npub).toMatch(/^npub1/);
  });
  it('display_name vor name', () =>
    expect(profilAus(ev({ name: 'a', display_name: 'B' }))?.name).toBe('B'));
  it('kein JSON, kein Name, fremder Schlüssel: null', () => {
    expect(profilAus(ev('{kaputt'))).toBeNull();
    expect(profilAus(ev({ about: 'ohne Namen' }))).toBeNull();
    expect(profilAus(ev({ name: 'A' }, 'AB'.repeat(32)))).toBeNull();
  });
  it('nip05 nur als name@domain', () =>
    expect(profilAus(ev({ name: 'A', nip05: 'kein mail' }))?.nip05).toBe(''));
});
