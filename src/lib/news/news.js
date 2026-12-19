// News: längere Beiträge (kind 30023) der Redaktion, des Schaufensters und der Hub-Communities
// (docs/daten.md „Zweiter Verbraucher“, „Inhalte aus Events“; index.html: nwListe, nwCs).
import { CO_SCHLUESSEL, FO_HEX, RV_NEWS_HEX, RV_NEWS_NAME } from '$lib/config/quellen.js';
import { RELAYS } from '$lib/config/relays.js';
import { tagWert, tagWerte, zeitWert } from '$lib/helpers/tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

/** Beiträge liegen nicht auf dem AMB-Relay. */
export const NEWS_RELAYS = RELAYS.filter((r) => !r.includes('amb-relay'));

/** Die eine Abfrage der News-Ansicht. */
export const NEWS_FILTER = [
  { kinds: [30023], authors: [RV_NEWS_HEX], limit: 20 },
  { kinds: [30023], authors: [FO_HEX], limit: 40 },
  { kinds: [30023], '#h': CO_SCHLUESSEL.map((c) => c.hex), limit: 100 }
];

/** Ein Beitrag hat Titel und `d`; Seiten des Schaufensters (`l=seite`) sind keine News. @param {NostrEvent} ev */
export const istNews = (ev) =>
  ev.kind === 30023 &&
  !!tagWert(ev, 'title') &&
  !!tagWert(ev, 'd') &&
  !tagWerte(ev, 'l').includes('seite');

/** Zeitpunkt eines Beitrags: `published_at`, sonst `created_at`. @param {NostrEvent} ev */
export const newsZeit = (ev) => zeitWert(tagWert(ev, 'published_at')) || ev.created_at;

/**
 * Hub-Communities eines Beitrags: die er in `h`-Tags nennt und die, unter deren Schlüssel er erschien.
 * @param {NostrEvent} ev
 */
export const communitiesVon = (ev) => {
  const h = tagWerte(ev, 'h');
  return CO_SCHLUESSEL.filter((c) => c.hex === ev.pubkey || h.includes(c.hex));
};

/**
 * Name des Absenders: das Schaufenster heißt OER-Community (index.html: nwKarte), sonst Profil, sonst der feste
 * Name der Redaktion oder einer Hub-Community, sonst ''.
 * @param {string} pk
 * @param {{ name: string } | undefined} profil
 */
export const absenderName = (pk, profil) =>
  (pk === FO_HEX ? 'OER-Community' : '') ||
  profil?.name ||
  (pk === RV_NEWS_HEX ? RV_NEWS_NAME : CO_SCHLUESSEL.find((c) => c.hex === pk)?.name || '');

/** Auszug für die Kachel: `summary`, sonst der Text ohne Markdown-Zeichen, höchstens 240 Zeichen. @param {NostrEvent} ev */
export function auszug(ev) {
  const t =
    tagWert(ev, 'summary') ||
    String(ev.content || '')
      .replace(/[#>*_`[\]()!]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  return t.length > 240 ? t.slice(0, 240).trimEnd() + ' …' : t;
}
