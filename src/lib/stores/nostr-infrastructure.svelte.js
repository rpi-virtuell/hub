// Aus edufeed-app src/lib/stores/nostr-infrastructure.svelte.js (Stand 07fac479e), gekürzt für rpi-virtuell.
// Ohne Relay-Liveness: hier gibt es nur drei feste Relays.
import { EventStore } from 'applesauce-core';
import { RelayPool } from 'applesauce-relay';
import { LatestDeleteManager } from '$lib/helpers/latest-delete-manager.js';
// Side-effect: registers models and casts on EventStore
import 'applesauce-common';

// The DeleteManager is exposed on the store so the persistent event cache can
// mirror NIP-09 deletions into IDB (kind 5 never appears on `insert$`).
const deleteManager = new LatestDeleteManager();
export const eventStore = Object.assign(new EventStore({ deleteManager }), { deleteManager });

// The store checks the signature BEFORE it looks for a duplicate, so one event
// arriving from several relays was verified several times. An id the store
// holds was verified when it went in.
/** @type {(event: any) => boolean} */
let verifySignature = eventStore.verifyEvent ?? (() => true);
eventStore.verifyEvent = (/** @type {any} */ event) =>
  eventStore.hasEvent(event.id) || verifySignature(event);

/** Swap in the WebAssembly secp256k1 verifier (5x faster); the JS one checks until then. */
export async function loadWasmVerifier() {
  const [{ setNostrWasm, verifyEvent }, { initNostrWasm }] = await Promise.all([
    import('nostr-tools/wasm'),
    import('nostr-wasm/gzipped')
  ]);
  setNostrWasm(await initNostrWasm());
  verifySignature = verifyEvent;
}
if (typeof window !== 'undefined' && !import.meta.env?.VITEST) {
  loadWasmVerifier().catch((err) => console.warn('[nostr] wasm verifier unavailable:', err));
}

// Svelte 5 deep-proxies plain objects in `$state` and the proxy rejects the
// symbol properties applesauce memoizes onto events. Giving every stored event
// its own prototype makes Svelte leave it alone. Events that never pass the
// store still need `$state.raw`.
export const NOSTR_EVENT_PROTOTYPE = Object.freeze(Object.create(Object.prototype));
eventStore.insert$.subscribe((event) => {
  if (Object.getPrototypeOf(event) === Object.prototype)
    Object.setPrototypeOf(event, NOSTR_EVENT_PROTOTYPE);
});

export const pool = new RelayPool();
