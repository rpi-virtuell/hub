import { beforeEach, describe, expect, it, vi } from 'vitest';

const HEX_ICH = 'a'.repeat(64);
const M = `30142:${'b'.repeat(64)}:m1`;
const M2 = `30142:${'b'.repeat(64)}:m2`;

/** @type {Record<string, any>} je d die Liste auf den Relays */
let relays = {};
const senden = vi.fn(async (/** @type {any} */ _v) => ({ ok: 3, von: 3 }));
const listeFrischHolen = vi.fn(
  async (/** @type {number} */ _k, /** @type {string} */ d) => relays[d] ?? null
);
vi.mock('$lib/stores/senden.js', async (orig) => {
  const echt = /** @type {any} */ (await orig());
  return { ...echt, senden, listeFrischHolen };
});
vi.mock('$lib/stores/ich.svelte.js', () => ({
  ich: () => ({ hex: HEX_ICH, npub: '', kannSignieren: true, art: 'schluessel' }),
  signer: () => ({})
}));

const { sammlungenSpeichern, ausSammlung } = await import('../sammeln.js');

/** @param {string} d @param {string[][]} tags */
const liste = (d, tags) => ({
  kind: 30004,
  pubkey: HEX_ICH,
  created_at: 100,
  content: '',
  tags: [['d', d], ['title', 'T ' + d], ...tags]
});

beforeEach(() => {
  relays = {};
  senden.mockClear();
  listeFrischHolen.mockClear();
});

describe('sammlungenSpeichern', () => {
  it('hängt das Material an, alles Übrige bleibt, created_at hinter der alten Fassung', async () => {
    relays.reli = liste('reli', [['a', M2]]);
    const m = await sammlungenSpeichern(M, { hinzu: ['reli'], weg: [], neu: '' });
    expect(listeFrischHolen).toHaveBeenCalledWith(30004, 'reli');
    expect(senden).toHaveBeenCalledTimes(1);
    expect(senden.mock.calls[0][0]).toEqual({
      kind: 30004,
      content: '',
      created_at: 101,
      tags: [
        ['d', 'reli'],
        ['title', 'T reli'],
        ['a', M2],
        ['a', M]
      ]
    });
    expect(m[0]).toContain('3 von 3');
  });
  it('schon enthalten: nichts gesendet (kein doppelter a-Tag)', async () => {
    relays.reli = liste('reli', [['a', M]]);
    const m = await sammlungenSpeichern(M, { hinzu: ['reli'], weg: [], neu: '' });
    expect(senden).not.toHaveBeenCalled();
    expect(m).toEqual(['Schon so gespeichert.']);
  });
  it('nimmt das Material heraus, ohne andere Einträge anzufassen', async () => {
    relays.alt = liste('alt', [
      ['a', M],
      ['a', M2]
    ]);
    await ausSammlung('alt', M);
    expect(senden.mock.calls[0][0].tags).toEqual([
      ['d', 'alt'],
      ['title', 'T alt'],
      ['a', M2]
    ]);
  });
  it('legt eine neue Sammlung mit Titel an', async () => {
    await sammlungenSpeichern(M, { hinzu: [], weg: [], neu: '  Advent  ' });
    const v = senden.mock.calls[0][0];
    expect(v.kind).toBe(30004);
    expect(v.tags[0][0]).toBe('d');
    expect(v.tags[0][1]).toMatch(/^advent-[a-z0-9]{6}$/);
    expect(v.tags.slice(1)).toEqual([
      ['title', 'Advent'],
      ['a', M]
    ]);
  });
  it('schreibt mehrere Sammlungen nacheinander, jede frisch geholt', async () => {
    relays.a = liste('a', []);
    relays.b = liste('b', [['a', M]]);
    await sammlungenSpeichern(M, { hinzu: ['a'], weg: ['b'], neu: '' });
    expect(listeFrischHolen.mock.calls.map((c) => c[1])).toEqual(['a', 'b']);
    expect(senden).toHaveBeenCalledTimes(2);
  });
  it('wirft, wenn die Relays nicht antworten, und sendet nichts', async () => {
    listeFrischHolen.mockRejectedValueOnce(
      new Error('Nicht alle Relays haben geantwortet; nichts gesendet.')
    );
    await expect(sammlungenSpeichern(M, { hinzu: ['x'], weg: [], neu: '' })).rejects.toThrow(
      /Relays/
    );
    expect(senden).not.toHaveBeenCalled();
  });
});
