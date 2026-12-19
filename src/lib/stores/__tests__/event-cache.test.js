import { describe, expect, it, vi } from 'vitest';
import { finalizeEvent, generateSecretKey } from 'nostr-tools/pure';

describe('event-cache', () => {
  it('cacheRequest ohne IndexedDB liefert []', async () => {
    expect(globalThis.indexedDB).toBeUndefined();
    vi.resetModules();
    const { cacheRequest } = await import('$lib/stores/event-cache.svelte.js');
    expect(await cacheRequest([{ kinds: [31923] }])).toEqual([]);
  });

  it('Termine werden nicht ausgefiltert', async () => {
    await import('fake-indexeddb/auto');
    vi.resetModules();
    const { cacheRequest, dbReady } = await import('$lib/stores/event-cache.svelte.js');
    const { eventStore } = await import('$lib/stores/nostr-infrastructure.svelte.js');
    await dbReady;
    // ein Termin mit h-Tag (in edufeed-app als Kanal-Termin ausgefiltert)
    const termin = finalizeEvent(
      {
        kind: 31923,
        created_at: Math.floor(Date.now() / 1000),
        tags: [
          ['d', 'adventstreffen'],
          ['h', 'kanal-1'],
          ['start', '1798000000']
        ],
        content: ''
      },
      generateSecretKey()
    );
    eventStore.add(termin);
    await new Promise((r) => setTimeout(r, 1_500)); // Schreibfenster 1 s
    const gelesen = await cacheRequest([{ kinds: [31923] }]);
    expect(gelesen.map((e) => e.id)).toContain(termin.id);
  });
});
