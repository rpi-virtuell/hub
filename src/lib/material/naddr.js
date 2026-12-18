// Adresse einer Detailroute (`/material/<naddr>`, `/news/<naddr>`) lesen.
import { nip19 } from 'nostr-tools';
import { istHex64 } from '$lib/helpers/tags.js';

/**
 * naddr der erwarteten Art als `{ kind, pk, d }`; alles andere (kaputt, andere Art, fremder Schlüssel) ist null.
 * @param {unknown} naddr
 * @param {number} kind
 * @returns {{ kind: number, pk: string, d: string } | null}
 */
export function naddrLesen(naddr, kind) {
  try {
    const r = nip19.decode(/** @type {string} */ (naddr));
    if (r.type !== 'naddr' || r.data.kind !== kind || !istHex64(r.data.pubkey)) return null;
    return { kind, pk: r.data.pubkey, d: r.data.identifier };
  } catch {
    return null;
  }
}
