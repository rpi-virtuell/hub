// Fälle aus tests/inhalte.test.ts des Prototyps.
import { describe, expect, it } from 'vitest';
import { lizenzAmpel, lizenzLabel, lizenzStand } from '../lizenz.js';

describe('lizenzLabel', () => {
  it.each([
    ['http://creativecommons.org/licenses/by-sa/4.0/legalcode.de', 'CC BY-SA 4.0'],
    ['https://creativecommons.org/licenses/by/4.0/deed.de', 'CC BY 4.0'],
    ['https://creativecommons.org/licenses/by/3.0/de/', 'CC BY 3.0 DE'],
    ['https://creativecommons.org/publicdomain/zero/1.0/', 'CC0 (Public Domain)'],
    ['https://de.wikipedia.org/wiki/Urheberrecht_(Deutschland)', 'Urheberrechtlich geschützt'],
    ['https://example.org/eigene', 'https://example.org/eigene'],
    ['', '']
  ])('%s → %s', (url, label) => expect(lizenzLabel(url)).toBe(label));
});

describe('lizenzStand', () => {
  it.each([
    ['https://creativecommons.org/licenses/by/4.0/', 'offen'],
    ['https://creativecommons.org/publicdomain/zero/1.0/', 'offen'],
    ['https://creativecommons.org/licenses/by-nc-sa/4.0/', 'geschuetzt'],
    ['https://creativecommons.org/licenses/by-nd/4.0/', 'geschuetzt'],
    ['https://de.wikipedia.org/wiki/Urheberrecht_(Deutschland)', 'geschuetzt'],
    ['', 'unbekannt'],
    ['https://example.org/eigene', 'unbekannt']
  ])('%s → %s', (url, stand) => expect(lizenzStand(url)).toBe(stand));
});

describe('lizenzAmpel', () => {
  it.each([
    ['https://creativecommons.org/publicdomain/zero/1.0/', 'gruen'],
    ['https://creativecommons.org/licenses/by-sa/4.0/', 'gruen'],
    ['https://creativecommons.org/licenses/by-nc/4.0/', 'orange'],
    ['https://de.wikipedia.org/wiki/Urheberrecht', 'rot'],
    ['https://example.org/lizenz', ''],
    ['', '']
  ])('%s → %s', (url, ampel) => expect(lizenzAmpel(url)).toBe(ampel));
});
