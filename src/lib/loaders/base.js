// Aus edufeed-app src/lib/loaders/base.js (Stand 07fac479e), gekürzt für rpi-virtuell.
// Nur die beiden Abfrage-Grundformen; weitere Loader kommen mit der ersten Ansicht, die sie braucht.
import { EMPTY, defer, from, merge, mergeAll } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { mapEventsToStore } from 'applesauce-core/observable';
import { pool, eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
import { cacheRequest } from '$lib/stores/event-cache.svelte.js';

/**
 * @typedef {import('nostr-tools').Filter} Filter
 * @typedef {import('nostr-tools').Event} NostrEvent
 */

/**
 * Pool wrapper for one-shot requests. v7's default completion
 * (completeAfterIdle) covers healthy relays; the explicit timeout caps the
 * all-relays-dead case, and catchError turns a timeout or RelayGroupError into
 * clean completion. `onError` tells a caller that "done" was not "answered".
 *
 * @param {string[]} relays
 * @param {Filter[]} filters
 * @param {{ onError?: (error: unknown) => void }} [options]
 * @returns {import('rxjs').Observable<any>}
 */
export const timedPool = (relays, filters, { onError } = {}) =>
  defer(() =>
    pool.request(relays, filters, { timeout: 10_000 }).pipe(
      catchError((error) => {
        onError?.(error);
        return EMPTY;
      })
    )
  );

/** @param {Filter | Filter[]} filters */
const asList = (filters) => (Array.isArray(filters) ? filters : [filters]);

/**
 * One request to all relays (all filters in one REQ), optionally seeded from
 * the IDB cache; events go into the EventStore, the observable completes.
 *
 * @param {string[]} relays
 * @param {Filter | Filter[]} filters
 * @param {{ cache?: boolean, onError?: (error: unknown) => void }} [opts]
 * @returns {import('rxjs').Observable<NostrEvent>}
 */
export function fetchEvents(relays, filters, { cache = false, onError } = {}) {
  const list = asList(filters);
  const cache$ = cache ? defer(() => from(cacheRequest(list))).pipe(mergeAll()) : EMPTY;
  return merge(cache$, timedPool(relays, list, { onError })).pipe(
    mapEventsToStore(eventStore, true)
  );
}
