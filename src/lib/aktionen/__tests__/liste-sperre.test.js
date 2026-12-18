// Zwei Klicks kurz nacheinander dürfen sich nicht gegenseitig einen Eintrag der Liste überschreiben.
import { describe, expect, it, vi } from 'vitest';

/** @type {any} */
let relayListe = null;
let konto = 'a'.repeat(64);
vi.mock('$lib/stores/ich.svelte.js', () => ({ ich: () => ({ hex: konto }) }));
vi.mock('$lib/stores/senden.js', async (orig) => {
  const echt = /** @type {any} */ (await orig());
  return {
    ...echt,
    listeFrischHolen: vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 5)); // Relays antworten nicht sofort
      return relayListe;
    }),
    senden: vi.fn(async (/** @type {any} */ ev) => {
      await new Promise((r) => setTimeout(r, 5)); // Senden dauert auch
      relayListe = { ...ev, created_at: ev.created_at ?? 1 };
      return { ok: 3, von: 3 };
    })
  };
});

const { listeSchreiben } = await import('../liste.js');

/** @param {string} hex @param {(t: string) => Promise<boolean>} [fragen] */
const folgen = (hex, fragen = async () => true) =>
  listeSchreiben({
    kind: 3,
    tags: [['p', hex]],
    basis: { kind: 3, tags: [], content: '' },
    frage: () => 'Wirklich?',
    schon: 'schon',
    erfolg: 'ok',
    fragen
  });

describe('Listen-Regel unter gleichzeitigen Klicks', () => {
  it('zwei gleichzeitige Ergänzungen derselben Liste behalten beide Einträge', async () => {
    relayListe = null;
    await Promise.all([folgen('a'.repeat(64)), folgen('b'.repeat(64))]);
    const p = relayListe.tags
      .filter((/** @type {string[]} */ t) => t[0] === 'p')
      .map((/** @type {string[]} */ t) => t[1]);
    expect(p).toEqual(['a'.repeat(64), 'b'.repeat(64)]);
  });
  it('wechselt das Konto während der Rückfrage, wird nichts gesendet', async () => {
    relayListe = null;
    const wechsel = async () => {
      konto = 'c'.repeat(64);
      return true;
    };
    await expect(folgen('d'.repeat(64), wechsel)).rejects.toThrow('Konto hat gewechselt');
    expect(relayListe).toBeNull();
    konto = 'a'.repeat(64);
  });
});
