import { describe, expect, it } from 'vitest';
import { pbInhalt, pbKontext, pbListe } from '$lib/ich/profil.js';

const f = {
  name: 'Ann',
  nameAlt: 'Ann',
  about: '',
  picture: 'https://b/x.png',
  banner: '',
  website: '',
  educationalLevels: [],
  subjects: [],
  locations: [{ name: 'Münster' }]
};

describe('Profil bearbeiten', () => {
  it('Fremdes bleibt, Name nur bei Änderung, edufeed ersetzt', () => {
    const alt = {
      name: 'ann',
      display_name: 'Ann',
      nip05: 'a@b',
      lud16: 'x',
      edufeed: { interests: ['alt'] }
    };
    expect(pbInhalt(alt, f)).toEqual({
      name: 'ann',
      display_name: 'Ann',
      nip05: 'a@b',
      lud16: 'x',
      about: '',
      picture: 'https://b/x.png',
      banner: '',
      website: '',
      edufeed: { educationalLevels: [], subjects: [], locations: [{ name: 'Münster' }] }
    });
    expect(pbInhalt(alt, { ...f, name: 'Anna' })).toMatchObject({
      name: 'Anna',
      display_name: 'Anna'
    });
    expect(pbInhalt(null, f)).toMatchObject({ name: 'Ann', display_name: 'Ann' });
  });

  it('Kontext nachsichtig: Begriffe mit Kennung, Orte mit Namen', () => {
    const k = pbKontext({
      edufeed: {
        subjects: [{ id: 'a' }, { id: 'a' }, 'x'],
        locations: [{ name: ' ' }, { name: 'M', lat: 1, lng: 2 }]
      }
    });
    expect(k.subjects).toEqual([{ id: 'a' }]);
    expect(k.locations).toEqual([{ name: 'M', lat: 1, lng: 2 }]);
  });

  it('Interessen: nur bei Änderung, andere Tags und Inhalt bleiben', () => {
    const alt = {
      tags: [
        ['t', 'a'],
        ['x', '1']
      ],
      content: 'c'
    };
    expect(pbListe(alt, ['a'])).toBeNull();
    expect(pbListe(alt, ['a', 'b'])).toEqual({
      kind: 10015,
      content: 'c',
      tags: [
        ['x', '1'],
        ['t', 'a'],
        ['t', 'b']
      ]
    });
    expect(pbListe(null, ['a'])).toEqual({ kind: 10015, content: '', tags: [['t', 'a']] });
  });
});
