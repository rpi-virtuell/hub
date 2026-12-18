// Fälle aus tests/inhalte.test.ts des Prototyps (ambWerte, ambJsonLd, mpMaterial).
import { describe, expect, it } from 'vitest';
import { ambJsonLd, ambWerte, materialAus } from '../amb.js';

const ev = {
  kind: 30142,
  pubkey: 'ab'.repeat(32),
  created_at: 1,
  content: '',
  tags: [
    ['d', 'https://x.org/r'],
    ['type', 'LearningResource'],
    ['name', 'N'],
    ['license:id', 'https://creativecommons.org/licenses/by/4.0/'],
    ['about:id', 'https://w3id.org/kim/hochschulfaechersystematik/n0'],
    ['about:prefLabel:de', 'Fachübergreifend'],
    ['about:id', 'https://w3id.org/kim/x/n1'],
    ['audience:id', 'http://purl.org/dcx/lrmi-vocabs/educationalAudienceRole/teacher'],
    ['audience:prefLabel:de', 'Lehrperson'],
    ['isAccessibleForFree', 'true']
  ]
};

describe('ambWerte', () => {
  it('Kennung mit Bezeichnung, sonst letzter Pfadteil', () =>
    expect(ambWerte(ev, 'about')).toEqual([
      { id: 'https://w3id.org/kim/hochschulfaechersystematik/n0', label: 'Fachübergreifend' },
      { id: 'https://w3id.org/kim/x/n1', label: 'n1' }
    ]));
  it('doppelte Kennung nur einmal (Schlüssel im {#each})', () =>
    expect(
      ambWerte({ tags: [...ev.tags, ['about:id', 'https://w3id.org/kim/x/n1']] }, 'about')
    ).toHaveLength(2));
  it('ältere Events: Feld ohne :id', () =>
    expect(
      ambWerte(
        {
          tags: [
            ['about', 'https://x.org/a'],
            ['about', 'kein Link']
          ]
        },
        'about'
      )
    ).toEqual([{ id: 'https://x.org/a', label: 'a' }]));
});

describe('ambJsonLd', () => {
  const j = ambJsonLd(ev);
  it('aus Tags gebildet', () => {
    expect(j['@context']).toEqual(['https://w3id.org/kim/amb/context.jsonld']);
    expect(j.id).toBe('https://x.org/r');
    expect(j.license).toEqual({ id: 'https://creativecommons.org/licenses/by/4.0/' });
    expect(j.isAccessibleForFree).toBe(true);
    expect(j.about[0]).toEqual({
      id: 'https://w3id.org/kim/hochschulfaechersystematik/n0',
      prefLabel: { de: 'Fachübergreifend' }
    });
    expect(j.audience[0].prefLabel).toEqual({ de: 'Lehrperson' });
  });
  it('nichts erfunden', () => {
    expect('description' in j).toBe(false);
    expect('educationalLevel' in j).toBe(false);
    expect(
      ambJsonLd({
        tags: [
          ['about:id', 'https://x.org/a'],
          ['about:prefLabel', 'X']
        ]
      }).about[0].prefLabel
    ).toBe('X');
  });
});

describe('materialAus', () => {
  it('Felder und Lizenz', () => {
    const m = materialAus(ev);
    expect(m.titel).toBe('N');
    expect(m.lizenzLabel).toBe('CC BY 4.0');
    expect(m.lizenzStand).toBe('offen');
    expect(m.faecher).toHaveLength(2);
    expect(m.url).toBe('https://x.org/r');
    expect(m.datum).toBe(1);
  });
  it('feindlicher Text: Adressen verworfen', () => {
    const m = materialAus({
      tags: [
        ['r', 'javascript:alert(1)'],
        ['image', 'data:image/png;base64,AAA'],
        ['datePublished', '2026-01-02']
      ]
    });
    expect(m.url).toBe('');
    expect(m.bild).toBe('');
    expect(m.titel).toBe('ohne Titel');
    expect(m.datum).toBe(Date.parse('2026-01-02') / 1000);
  });
});
