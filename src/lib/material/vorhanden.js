// Material trägt seine Adresse als `d`: Ein zweites Veröffentlichen derselben Adresse ersetzt das erste.
import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
import { frischHolen } from '$lib/stores/senden.js';

/**
 * Die schon veröffentlichte Fassung dieses Materials der Person, oder null. Fragt frisch bei den Relays;
 * antworten nicht alle, zählt, was die Sitzung schon kennt (die Warnung ist ein Hinweis, keine Sperre).
 * @param {string} hex
 * @param {string} d
 * @returns {Promise<import('nostr-tools').NostrEvent | null>}
 */
export async function vorhandenesMaterial(hex, d) {
  await frischHolen({ kinds: [30142], authors: [hex], '#d': [d] }).catch(() => {});
  return eventStore.getReplaceable(30142, hex, d) ?? null;
}
