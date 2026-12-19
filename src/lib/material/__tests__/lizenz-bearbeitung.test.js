// Weiterbearbeiten: die Lizenz der Bearbeitung muss zur Lizenz des Originals passen (ShareAlike bleibt SA).
import { describe, expect, it } from 'vitest';
import { lizenzenFuerBearbeitung } from '../vorlage.js';

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const BY = 'https://creativecommons.org/licenses/by/4.0/';
const SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

describe('lizenzenFuerBearbeitung', () => {
  it('ohne Original alle offenen Lizenzen', () => {
    expect(lizenzenFuerBearbeitung('').map((l) => l.id)).toEqual([CC0, BY, SA]);
  });
  it('BY-SA (auch ältere Fassung, DE) bleibt BY-SA', () => {
    expect(lizenzenFuerBearbeitung(SA).map((l) => l.id)).toEqual([SA]);
    expect(
      lizenzenFuerBearbeitung('https://creativecommons.org/licenses/by-sa/3.0/de/').map((l) => l.id)
    ).toEqual([SA]);
  });
  it('BY verlangt Namensnennung: BY oder BY-SA, nicht CC0', () => {
    expect(
      lizenzenFuerBearbeitung('http://creativecommons.org/licenses/by/3.0/de/').map((l) => l.id)
    ).toEqual([BY, SA]);
  });
  it('CC0 und Public Domain erlauben alles', () => {
    expect(lizenzenFuerBearbeitung(CC0).map((l) => l.id)).toEqual([CC0, BY, SA]);
    expect(
      lizenzenFuerBearbeitung('https://creativecommons.org/publicdomain/mark/1.0/').map((l) => l.id)
    ).toEqual([CC0, BY, SA]);
  });
  it('unbekannte Lizenz: keine Auswahl (Bearbeitung geht nicht)', () => {
    expect(lizenzenFuerBearbeitung('https://example.org/eigene')).toEqual([]);
  });
});
