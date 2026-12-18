import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { finalizeEvent, generateSecretKey } from 'nostr-tools';
import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
import { useProfileMap, useTimeline } from '../timeline.svelte.js';

const sk = generateSecretKey();
/** @param {number} kind @param {string[][]} tags @param {string} [content] */
const signiert = (kind, tags, content = '') =>
  finalizeEvent({ kind, tags, content, created_at: Math.floor(Date.now() / 1000) }, sk);

const warte = () => new Promise((r) => setTimeout(r, 40));

describe('useTimeline', () => {
  it('liest aus dem Store, folgt den Filtern, Löschungen fallen heraus', async () => {
    const a = signiert(30023, [['d', 'a']]);
    const b = signiert(31923, [['d', 'b']]);
    eventStore.add(a);
    eventStore.add(b);
    let kind = $state(30023);
    /** @type {() => import('nostr-tools').Event[]} */
    let liste = () => [];
    const ende = $effect.root(() => {
      liste = useTimeline(() => [{ kinds: [kind], authors: [a.pubkey] }]);
    });
    flushSync();
    await warte();
    expect(liste().map((e) => e.id)).toEqual([a.id]);
    kind = 31923;
    flushSync();
    await warte();
    expect(liste().map((e) => e.id)).toEqual([b.id]);
    eventStore.add(
      signiert(5, [
        ['e', b.id],
        ['a', `31923:${b.pubkey}:b`],
        ['k', '31923']
      ])
    );
    await warte();
    expect(liste()).toEqual([]);
    ende();
  });
});

describe('useProfileMap', () => {
  it('Profile aus dem Store, ohne Namen fehlt der Eintrag', async () => {
    const p = signiert(0, [], JSON.stringify({ name: 'Ada', bot: true }));
    eventStore.add(p);
    /** @type {() => Map<string, any>} */
    let profile = () => new Map();
    const ende = $effect.root(() => {
      profile = useProfileMap(() => [p.pubkey, p.pubkey, 'kaputt']);
    });
    flushSync();
    await warte();
    expect([...profile().keys()]).toEqual([p.pubkey]);
    expect(profile().get(p.pubkey)).toMatchObject({ name: 'Ada', bot: true });
    ende();
  });
});
