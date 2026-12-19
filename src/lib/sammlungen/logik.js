// Sammlungen: eigene Auswahl von Materialien als NIP-51-Lesezeichenliste kind 30003, wie edufeed-app
// (stores/personal-bookmarks: d, title, description, ein a-Tag je Material). docs/daten.md „Verbraucher: Sammlungen“.
import { aTagLesen } from '$lib/helpers/adresse.js';
import { tagWert, tagWerte } from '$lib/helpers/tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

/** kind der Sammlungen (NIP-51 bookmark set), wie edufeed-app. */
export const SAMMLUNG_KIND = 30003;

/** Wie oft eine Sammlung auf einer Seite höchstens gezählt wird. */
export const SAMMLUNGEN_MAX = 50;

/** Öffentliche Sammlungen, in denen das Material steht. @param {string} adr `30142:<pubkey>:<d>` */
export const sammlungenMitFilter = (adr) => ({
  kinds: [SAMMLUNG_KIND],
  '#a': [adr],
  limit: SAMMLUNGEN_MAX
});

/**
 * Kennung `d` einer neuen Sammlung: Titel als Wortkette, dahinter sechs Zufallszeichen. Stößt nie auf
 * die Listen aus dem Filter (`sammlung-<8 Hex>`, `sammlung-speichern.js`) oder `d=sammlung`.
 * @param {string} titel
 * @param {() => number} [zufall]
 */
export function neueKennung(titel, zufall = Math.random) {
  const wort = titel
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  let rest = '';
  for (let i = 0; i < 6; i++)
    rest += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(zufall() * 36)];
  return (wort || 'sammlung') + '-' + rest;
}

/**
 * Einträge einer Liste: gültige a-Tags in Reihenfolge ohne Doppelte; ungültige nur gezählt.
 * @param {NostrEvent} ev
 */
export function listenEintraege(ev) {
  /** @type {import('$lib/loaders/community.js').Eintrag[]} */
  const eintraege = [];
  let unaufloesbar = 0;
  for (const w of new Set(tagWerte(ev, 'a'))) {
    const a = aTagLesen(w);
    if (!a) unaufloesbar++;
    else
      eintraege.push({ adr: w, kind: a.kind, pk: a.pk, d: a.d, ev: null, geteilt: null, zeit: 0 });
  }
  return { eintraege, unaufloesbar };
}

/** Kurzform einer Sammlung für Listen und den Dialog. @param {NostrEvent} ev */
export const sammlungKurz = (ev) => ({
  ev,
  d: tagWert(ev, 'd'),
  titel: tagWert(ev, 'title') || tagWert(ev, 'd') || 'Ohne Titel',
  zahl: new Set(tagWerte(ev, 'a')).size
});
