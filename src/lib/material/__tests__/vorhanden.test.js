// Ein zweites Material mit derselben Adresse ersetzt das erste (gleiches d): vorher nachsehen.
import { describe, expect, it, vi } from 'vitest';

const HEX = 'a'.repeat(64);
/** @type {any} */
let imStore = null;
let antwortet = true;
const frischHolen = vi.fn(async () => {
  if (!antwortet) throw new Error('Nicht alle Relays haben geantwortet; nichts gesendet.');
});
vi.mock('$lib/stores/senden.js', () => ({ frischHolen }));
vi.mock('$lib/stores/nostr-infrastructure.svelte.js', () => ({
  eventStore: { getReplaceable: () => imStore }
}));

const { vorhandenesMaterial } = await import('../vorhanden.js');

describe('vorhandenesMaterial', () => {
  it('fragt frisch nach genau diesem d und liefert die vorhandene Fassung', async () => {
    imStore = { kind: 30142, created_at: 5, tags: [['d', 'https://x.org/a']] };
    expect(await vorhandenesMaterial(HEX, 'https://x.org/a')).toBe(imStore);
    expect(frischHolen).toHaveBeenCalledWith({
      kinds: [30142],
      authors: [HEX],
      '#d': ['https://x.org/a']
    });
  });
  it('nichts da: null', async () => {
    imStore = null;
    expect(await vorhandenesMaterial(HEX, 'https://x.org/b')).toBeNull();
  });
  it('antworten nicht alle Relays, zählt, was die Sitzung kennt', async () => {
    antwortet = false;
    imStore = { kind: 30142, created_at: 5, tags: [['d', 'https://x.org/a']] };
    expect(await vorhandenesMaterial(HEX, 'https://x.org/a')).toBe(imStore);
    antwortet = true;
  });
});
