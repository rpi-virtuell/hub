// Zusagen und Vielleicht: kind 31925 (NIP-52), nur an Termine mit 64-stelliger Event-Kennung.
import { tagWert } from '$lib/helpers/tags.js';
import { senden } from '$lib/stores/senden.js';
import { meldung, zielAdresse } from './liste.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

/** @param {NostrEvent} ev @param {'accepted'|'tentative'} status */
export function zusageVorlage(ev, status) {
  const adr = zielAdresse(ev);
  return {
    kind: 31925,
    tags: [
      ['d', 'rsvp-' + adr],
      ['a', adr],
      ['e', ev.id],
      ['p', ev.pubkey],
      ['status', status]
    ]
  };
}

/** @param {NostrEvent} ev @param {'accepted'|'tentative'} status */
export async function zusagen(ev, status) {
  const vorlage = zusageVorlage(ev, status);
  const titel = tagWert(ev, 'title') || 'ohne Titel';
  return meldung(
    status === 'accepted' ? `Zugesagt: ${titel}.` : `Vielleicht: ${titel}.`,
    await senden(vorlage)
  );
}
