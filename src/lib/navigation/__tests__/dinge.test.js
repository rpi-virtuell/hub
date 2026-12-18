import { describe, expect, it } from 'vitest';
import {
  DINGE,
  ORTE,
  STREIFEN,
  dingVonPfad,
  ortPfad,
  ortVon,
  ortZiel,
  wegLabel
} from '../dinge.js';

describe('Dinge', () => {
  it('fünf Blätter, Material oben, Streifen zeilenweise', () => {
    expect(DINGE.map((d) => d.ding)).toEqual([
      'material',
      'termine',
      'news',
      'communities',
      'personen'
    ]);
    expect([...STREIFEN].sort()).toEqual(DINGE.map((d) => d.ding).sort());
  });

  it('Standort aus dem Pfad', () => {
    expect(dingVonPfad('/material')).toBe('material');
    expect(dingVonPfad('/termine/naddr1x')).toBe('termine');
    expect(dingVonPfad('/newsletter')).toBe('');
    expect(dingVonPfad('/')).toBe('');
  });

  it('Wörter der Wege', () => {
    expect(wegLabel('termine.eintragen')).toBe('Termin eintragen');
    expect(wegLabel('news.lesen')).toBe('News lesen');
    expect(wegLabel('x.y')).toBe('x.y');
  });
});

describe('Orte', () => {
  it('nur echte Orte: keine Nachbauten, jeder mit Seite hier oder https-Webseite', () => {
    expect(ORTE.map((o) => o.id)).not.toContain('relidesk');
    for (const o of ORTE) {
      expect(o.app || o.web, o.id).toBeTruthy();
      if (o.web) expect(o.web).toMatch(/^https:\/\//);
      for (const w of Object.values(o.wege || {})) expect(w).toMatch(/^https:\/\//);
    }
    expect(ortPfad(/** @type {any} */ (ortVon('materialpool')))).toBe('/material');
    expect(ortPfad(/** @type {any} */ (ortVon('relilab')))).toBe('/orte/relilab');
  });

  it('der Rahmen lädt nur Adressen aus der Tabelle', () => {
    const rl = ortVon('relilab');
    expect(ortZiel(rl, 'termine.finden')).toBe('https://relilab.org/termine/');
    expect(ortZiel(rl, 'https://boese.example/')).toBe('https://relilab.org/');
    expect(ortZiel(rl, null)).toBe('https://relilab.org/');
    expect(ortZiel(ortVon('narrt'), null)).toBe('');
    expect(ortZiel(ortVon('materialpool'), null)).toBe('');
    expect(ortZiel(ortVon('gibtsnicht'), null)).toBe('');
  });
});
