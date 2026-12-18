import { describe, expect, it } from 'vitest';
import { aktivitaeten } from '../aktivitaeten.js';
import { pulsBand } from '../puls.js';

const co = 'cc'.repeat(32);
const pk = 'aa'.repeat(32);
let n = 0;
/** @param {Partial<import('nostr-tools').Event>} e */
const ev = (e) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: (++n).toString(16).padStart(64, '0'),
    pubkey: pk,
    content: '',
    sig: '',
    tags: [],
    created_at: 100,
    ...e
  });

const jetzt = 1_000_000;
const material = ev({
  kind: 30142,
  created_at: 50,
  tags: [
    ['d', 'm1'],
    ['name', 'Psalmen'],
    ['h', co]
  ]
});
const termin = (/** @type {number} */ start, /** @type {string} */ titel) =>
  ev({
    kind: 31923,
    tags: [
      ['d', titel],
      ['title', titel],
      ['start', String(start)]
    ]
  });
const kommentar = ev({
  kind: 1111,
  created_at: 200,
  content: 'Schön',
  tags: [['A', `30142:${pk}:m1`]]
});
const events = [
  material,
  termin(jetzt + 7200, 'Später'),
  termin(jetzt + 3600, 'Bald'),
  termin(jetzt - 3 * 86400, 'Vorbei'),
  kommentar
];
const coms = new Set([co]);
const name = (/** @type {string} */ h) => (h === co ? 'relilab' : 'Anna');
const liste = aktivitaeten(events, coms, name, jetzt);
/** @param {string} h */
const wer = (h) => (h === co ? { name: 'relilab', bild: '' } : null);

describe('pulsBand', () => {
  const band = pulsBand(events, liste, coms, wer, jetzt);

  it('mischt reihum: erst je Ding die erste Karte', () => {
    expect(band.map((b) => b.ding)).toEqual([
      'material',
      'termine',
      'communities',
      'material',
      'termine'
    ]);
  });

  it('zeigt kommende Termine nach Beginn, vergangene nicht', () => {
    const t = band.filter((b) => b.ding === 'termine' && b.art === 'karte');
    expect(t.map((b) => b.art === 'karte' && b.titel)).toEqual(['Bald', 'Später']);
  });

  it('Kommentare erscheinen als Sprechblase beim Ding ihres Ziels', () => {
    const b = band.find((x) => x.art === 'blase');
    expect(b?.ding).toBe('material');
    expect(b?.kopf).toBe('Kommentar');
  });

  it('Personen ohne bekanntes Profil fehlen', () => {
    expect(band.some((b) => b.ding === 'personen')).toBe(false);
  });

  it('leer ohne Events', () => {
    expect(pulsBand([], [], coms, wer, jetzt)).toEqual([]);
  });
});
