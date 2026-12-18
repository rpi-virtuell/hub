// Aus edufeed-app src/lib/stores/event-cache.svelte.js (Stand 07fac479e), gekürzt für rpi-virtuell.
// Ohne den Filter für Kanal-Termine: hier werden Termine nie ausgefiltert (Übergabe, Regel 4),
// und Termine aus Gruppen-Kanälen werden gar nicht gelesen.
import { NostrIDB, getEventUID } from 'nostr-idb';
import { isAddressPointer, isEventPointer, persistEventsToCache } from 'applesauce-core/helpers';
import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';

/** Kinds kept in IndexedDB across reloads. */
const CACHEABLE_KINDS = new Set([
  0, // profiles
  3, // contact lists
  5, // NIP-09 deletions (required for correctness)
  1985, // labels (NIP-32)
  10222, // communities
  30000, // follow sets (d=communities)
  30003, // Sammlungen (bookmark sets)
  30004, // Kataloge, Filterlisten
  30023, // articles
  30142, // AMB learning resources
  31922, // date-based calendar events
  31923, // time-based calendar events
  31925 // RSVPs
]);

/** @param {{kind: number}} event */
export const isCacheableEvent = (event) => CACHEABLE_KINDS.has(event.kind);

/**
 * Singleton, `undefined` without IndexedDB (private window, tests): every
 * function then degrades to network-only.
 * @type {NostrIDB<import('nostr-tools').Event> | undefined}
 */
export const nostrIDB =
  typeof indexedDB !== 'undefined'
    ? new NostrIDB(undefined, {
        cacheIndexes: 1000,
        batchWrite: 100,
        writeInterval: 200,
        maxEvents: 20_000
      })
    : undefined;

/** Resolves when the cache is ready; resolves anyway if IDB fails to open. */
export const dbReady = (async () => {
  if (!nostrIDB) return;
  const idb = nostrIDB;
  try {
    await idb.start();
    persistEventsToCache(
      eventStore,
      async (events) => {
        // `hasEvent` re-checks at flush time: an event that left the store in the
        // meantime (superseded replaceable, deletion) must not overwrite its address.
        const cacheable = events.filter((e) => isCacheableEvent(e) && eventStore.hasEvent(e.id));
        if (cacheable.length === 0) return;
        await Promise.allSettled(cacheable.map((e) => idb.add(e)));
      },
      { batchTime: 1_000 }
    );
    // Kind 5 never reaches `insert$`; mirror deletions so deleted content does
    // not come back from the cache after a reload.
    eventStore.deleteManager?.deleted$.subscribe((notification) => {
      syncDeletionToCache(notification);
    });
  } catch (err) {
    console.warn('[event-cache] IDB open failed; running network-only', err);
  }
})();

/**
 * Remove the target of a deletion from IDB, with the same guards as the store.
 * @param {import('applesauce-core/event-store').DeleteEventNotification} notification
 */
async function syncDeletionToCache({ pointer, until }) {
  if (!nostrIDB) return;
  try {
    await /** @type {any} */ (nostrIDB).writeQueue?.flush?.();
    if (isAddressPointer(pointer)) {
      const stored = await nostrIDB.replaceable(pointer.kind, pointer.pubkey, pointer.identifier);
      if (!stored || stored.created_at > until) return;
      await nostrIDB.deleteReplaceable(pointer.pubkey, pointer.kind, pointer.identifier);
    } else if (isEventPointer(pointer)) {
      // The `id` index, not an ids filter: replaceables are keyed by address.
      const stored = (await nostrIDB.db?.getFromIndex('events', 'id', pointer.id))?.event;
      if (!stored || stored.created_at > until) return;
      if (pointer.author && stored.pubkey !== pointer.author) return;
      await nostrIDB.deleteEvent(getEventUID(stored));
    }
  } catch (err) {
    console.warn('[event-cache] deletion sync failed', err);
  }
}

/** A cache read longer than this is dropped; the relays answer instead. */
export const CACHE_READ_TIMEOUT_MS = 1_500;

/**
 * Events matching the filters from IDB; [] on any failure or timeout.
 * @param {import('nostr-tools').Filter[]} filters
 * @returns {Promise<import('nostr-tools').Event[]>}
 */
export async function cacheRequest(filters) {
  if (!nostrIDB) return [];
  const idb = nostrIDB;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), CACHE_READ_TIMEOUT_MS);
  });
  try {
    const read = (async () => {
      await dbReady;
      return idb.query(filters);
    })();
    const events = await Promise.race([read, timeout]);
    return events ?? [];
  } catch (err) {
    console.warn('[event-cache] cacheRequest failed', err);
    return [];
  } finally {
    clearTimeout(timer);
  }
}
