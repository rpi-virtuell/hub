import { describe, expect, it } from 'vitest';
import { listenEintraege, neueKennung, sammlungenMitFilter, sammlungKurz } from '../logik.js';
import { kurzHash } from '$lib/aktionen/sammlung-speichern.js';

const PK = 'a'.repeat(64);
const M1 = `30142:${PK}:https://x.de/m1`;
const M2 = `30142:${PK}:m2`;
/** @param {string[][]} tags */
const liste = (tags) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: 'f'.repeat(64),
    kind: 30003,
    pubkey: PK,
    created_at: 1,
    content: '',
    sig: '',
    tags
  });

describe('neueKennung', () => {
  it('Titel als Wortkette mit Umlauten, dahinter sechs Zufallszeichen', () => {
    expect(neueKennung('Frieden & Gerechtigkeit für Grundschüler', () => 0)).toBe(
      'frieden-gerechtigkeit-fuer-grundschueler-aaaaaa'
    );
    expect(neueKennung('  !!  ', () => 0.999)).toBe('sammlung-999999');
  });
  it('stößt nicht auf die Listen aus dem Filter (sammlung-<8 Hex>) oder d=sammlung', () => {
    const d = neueKennung('Sammlung');
    expect(d).toMatch(/^sammlung-[a-z0-9]{6}$/);
    expect(d).not.toBe('sammlung');
    expect(d).not.toMatch(/^sammlung-[0-9a-f]{8}$/);
    expect(kurzHash('x')).toMatch(/^[0-9a-f]{8}$/);
  });
  it('kürzt lange Titel ohne Strich am Ende', () => {
    const d = neueKennung('a'.repeat(39) + ' bcd', () => 0);
    expect(d).toBe('a'.repeat(39) + '-aaaaaa');
  });
});

describe('listenEintraege', () => {
  it('gültige a-Tags in Reihenfolge ohne Doppelte, ungültige gezählt', () => {
    const r = listenEintraege(
      liste([
        ['d', 'x'],
        ['a', M2],
        ['a', 'kaputt'],
        ['a', M1],
        ['a', M2]
      ])
    );
    expect(r.eintraege.map((e) => e.adr)).toEqual([M2, M1]);
    expect(r.eintraege[1]).toMatchObject({ kind: 30142, pk: PK, d: 'https://x.de/m1', ev: null });
    expect(r.unaufloesbar).toBe(1);
  });
});

describe('sammlungKurz', () => {
  it('Titel, sonst d; Zahl ohne Doppelte', () => {
    const s = sammlungKurz(
      liste([
        ['d', 'reli'],
        ['a', M1],
        ['a', M1]
      ])
    );
    expect(s).toMatchObject({ d: 'reli', titel: 'reli', zahl: 1 });
    expect(
      sammlungKurz(
        liste([
          ['d', 'x'],
          ['title', 'Advent']
        ])
      ).titel
    ).toBe('Advent');
  });
});

describe('sammlungenMitFilter', () => {
  it('kind 30003 mit #a des Materials', () => {
    expect(sammlungenMitFilter(M1)).toEqual({ kinds: [30003], '#a': [M1], limit: 50 });
  });
});
