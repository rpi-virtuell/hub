// Art der Communities als Label (docs/daten.md, „Art der Communities als Label (NIP-32)“; index.html: labelArten, cyLabelLesen, cyArtVon).
// Die Handliste des Prototyps (CY, CY_ART) entfällt: die Label stehen auf den Relays, nur echte Inhalte.
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { istHex64, tagWert } from '$lib/helpers/tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

export const LABEL_NS = 'net.rpi-virtuell.hub.community-art';
/** Das Konto, dessen Label über die Aufnahme entscheiden. */
export const HUB_KONTO = 'f29dc7cca4af755ae51db158d36bc13153638feae0a56042a24fbe9eda6df4f4';
export const ARTEN = /** @type {const} */ (['thema', 'institution', 'projekt']);
/** @type {Record<string, string>} */
export const ART_NAME = {
  thema: 'thematisch',
  institution: 'institutionell',
  projekt: 'projektbezogen'
};

/** Filter der Label des Kontos (Rücknahmen per kind 5 holt der eventStore mit und lässt sie herausfallen). */
export const labelFilter = () => [
  { kinds: [1985], authors: [HUB_KONTO], '#L': [LABEL_NS], limit: 300 },
  { kinds: [5], authors: [HUB_KONTO], '#k': ['1985'], limit: 300 }
];

/** Arten aus den l-Tags im Namensraum, nur bekannte, jede einmal. @param {NostrEvent} ev @returns {string[]} */
export const labelArten = (ev) => [
  ...new Set(
    ev.tags
      .filter((t) => t[0] === 'l' && t[2] === LABEL_NS && ARTEN.includes(/** @type {any} */ (t[1])))
      .map((t) => t[1])
  )
];

/**
 * Label des Kontos: je Community (p-Tag) zählt das neueste Event; „verborgen“ ergibt []. Fremde Absender nie.
 * @param {NostrEvent[]} events
 * @returns {Map<string, string[]>}
 */
export function labelLesen(events) {
  /** @type {Map<string, string[]>} */
  const je = new Map();
  /** @type {Map<string, number>} */
  const zeit = new Map();
  for (const ev of events) {
    if (ev.kind !== 1985 || ev.pubkey !== HUB_KONTO) continue;
    const verborgen = ev.tags.some(
      (t) => t[0] === 'l' && t[1] === 'verborgen' && t[2] === LABEL_NS
    );
    const arten = verborgen ? [] : labelArten(ev);
    for (const t of ev.tags)
      if (t[0] === 'p' && istHex64(t[1]) && !((zeit.get(t[1]) ?? -1) > ev.created_at)) {
        zeit.set(t[1], ev.created_at);
        je.set(t[1], arten);
      }
  }
  return je;
}

/**
 * Art einer Community: das Eigenlabel an ihrer Definition hat Vorrang, sonst das Label des Kontos.
 * @param {string} hex
 * @param {NostrEvent | undefined} def
 * @param {Map<string, string[]>} label
 */
export function artVon(hex, def, label) {
  const eigen = def ? labelArten(def) : [];
  return eigen.length ? eigen : label.get(hex) || [];
}

/**
 * Die Communities der Übersicht: Autoren einer Definition (kind 10222), die das Konto eingeordnet hat
 * (ein Eigenlabel allein nimmt niemanden auf), dazu die festen Hub-Communities. rpi-virtuell selbst
 * steht nicht in der eigenen Liste (ADR-0022).
 * @param {NostrEvent[]} defs
 * @param {Map<string, string[]>} label
 * @returns {{ hex: string, arten: string[], def?: NostrEvent }[]}
 */
export function communityListe(defs, label) {
  /** @type {Map<string, NostrEvent>} */
  const def = new Map();
  for (const ev of defs)
    if (
      ev.kind === 10222 &&
      istHex64(ev.pubkey) &&
      (def.get(ev.pubkey)?.created_at ?? -1) < ev.created_at
    )
      def.set(ev.pubkey, ev);
  const rv = CO_SCHLUESSEL.find((c) => c.id === 'rpi-virtuell')?.hex;
  const fest = CO_SCHLUESSEL.map((c) => c.hex);
  const hexe = new Set([...[...def.keys()].filter((h) => label.get(h)?.length), ...fest]);
  hexe.delete(/** @type {string} */ (rv));
  return [...hexe].map((hex) => ({
    hex,
    arten: artVon(hex, def.get(hex), label),
    def: def.get(hex)
  }));
}

/**
 * Mitgliederzahl je Community aus den Mitgliedslisten (kind 30000, d=communities): je Absender die neueste Liste.
 * @param {NostrEvent[]} listen
 * @returns {Map<string, number>}
 */
export function mitgliederZahl(listen) {
  /** @type {Map<string, NostrEvent>} */
  const neu = new Map();
  for (const ev of listen)
    if (ev.kind === 30000 && tagWert(ev, 'd') === 'communities' && istHex64(ev.pubkey))
      if ((neu.get(ev.pubkey)?.created_at ?? -1) < ev.created_at) neu.set(ev.pubkey, ev);
  /** @type {Map<string, number>} */
  const zahl = new Map();
  for (const ev of neu.values())
    for (const h of new Set(ev.tags.filter((t) => t[0] === 'p' && istHex64(t[1])).map((t) => t[1])))
      zahl.set(h, (zahl.get(h) || 0) + 1);
  return zahl;
}
