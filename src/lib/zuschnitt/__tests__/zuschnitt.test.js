import { describe, expect, it } from 'vitest';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { mitZuschnitt, zuschnittAus } from '../zuschnitt.js';

const { npub, hex } = CO_SCHLUESSEL[1];

describe('zuschnittAus', () => {
  it('npub mit gültiger Prüfsumme und Hex werden zum Hex-Schlüssel', () => {
    expect(zuschnittAus(npub)).toBe(hex);
    expect(zuschnittAus(hex)).toBe(hex);
    expect(zuschnittAus(` ${npub} `)).toBe(hex);
  });
  it('alles andere ist kein Zuschnitt', () => {
    expect(zuschnittAus(null)).toBeNull();
    expect(zuschnittAus('')).toBeNull();
    expect(zuschnittAus('relilab')).toBeNull();
    expect(zuschnittAus(hex.toUpperCase())).toBeNull();
    expect(zuschnittAus(npub.slice(0, -1) + (npub.endsWith('q') ? 'p' : 'q'))).toBeNull();
  });
});

describe('mitZuschnitt', () => {
  it('hängt ?c=<npub> an und behält andere Parameter', () => {
    expect(mitZuschnitt('/', hex)).toBe('/?c=' + npub);
    expect(mitZuschnitt('/aktivitaeten?x=1', hex)).toBe(`/aktivitaeten?x=1&c=${npub}`);
  });
  it('ohne gültigen Schlüssel bleibt der Pfad', () => {
    expect(mitZuschnitt('/termine', '')).toBe('/termine');
  });
});
