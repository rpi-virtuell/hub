// Was schon vorliegt, als Text statt des Knopfes (index.html: akZustand). Rein.
import { tagWert, tagWerte } from '$lib/helpers/tags.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {'folgen'|'beitreten'|'zusagen'|'vielleicht'|'gefaellt'|'sammlung'} Was
 */

/** Die eigenen Events, aus denen der Zustand kommt (eine Abfrage je Sitzung). @param {string} hex */
export const eigeneFilter = (hex) => [
  { kinds: [3], authors: [hex], limit: 1 },
  { kinds: [30000], authors: [hex], '#d': ['communities'], limit: 1 },
  { kinds: [31925], authors: [hex], limit: 200 },
  { kinds: [7], authors: [hex], limit: 200 }
];

/**
 * @param {Was} was
 * @param {string} ziel Schlüssel (folgen, beitreten) oder Adresse `kind:pubkey:d` (zusagen, vielleicht, gefaellt)
 * @param {string | undefined} ich
 * @param {NostrEvent[]} eigene
 * @returns {string} '' = noch nicht
 */
export function aktionZustand(was, ziel, ich, eigene) {
  if (!ich || !ziel) return '';
  /** @param {number} kind @param {(e: NostrEvent) => boolean} [passt] */
  const neuestes = (kind, passt = () => true) =>
    eigene
      .filter((e) => e.pubkey === ich && e.kind === kind && passt(e))
      .toSorted((a, b) => b.created_at - a.created_at)[0];
  /** @param {NostrEvent | undefined} e */
  const p = (e) => (e ? tagWerte(e, 'p') : []);
  if (was === 'folgen')
    return ziel === ich ? 'Das bist du' : p(neuestes(3)).includes(ziel) ? 'Folgst du' : '';
  if (was === 'beitreten')
    return p(neuestes(30000, (e) => tagWert(e, 'd') === 'communities')).includes(ziel)
      ? 'Mitglied'
      : '';
  if (was === 'gefaellt')
    return eigene.some(
      (e) =>
        e.pubkey === ich && e.kind === 7 && e.content !== '-' && tagWerte(e, 'a').includes(ziel)
    )
      ? 'Gefällt dir'
      : '';
  if (was === 'zusagen' || was === 'vielleicht') {
    const z = neuestes(
      31925,
      (e) => tagWert(e, 'd') === 'rsvp-' + ziel || tagWerte(e, 'a').includes(ziel)
    );
    const st = z ? tagWert(z, 'status') : '';
    if (was === 'zusagen' && st === 'accepted') return 'Zugesagt';
    if (was === 'vielleicht' && st === 'tentative') return 'Vielleicht zugesagt';
  }
  return '';
}
