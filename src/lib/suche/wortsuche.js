// Wortsuche beim Material-Relay (NIP-50, index.html: ozSuchLaden, ozSuchRest, ozRestZeigen): reine Teile.
import { istHex64, tagWert } from '$lib/helpers/tags.js';
import { suchwort } from './adresse.js';

/** Das einzige Relay, das die Wortsuche fragt (OZ_SUCH_RELAY). */
export const SUCH_RELAY = 'wss://amb-relay.edufeed.org';
/** Wartezeit nach dem letzten Tastendruck, wie im Prototyp. */
export const SUCH_MS = 450;
export const SUCH_LIMIT = 100;

/**
 * @typedef {{ q: string, ids: Set<string>, voll: boolean, rest: Set<string> | null, restLauf: boolean }} Fund
 * ids: Kennungen der Materialien (`m:30142:…`), die das Relay zum Wort gefunden hat; rest: die nachgeholten weniger passenden.
 */

/** Suchwort für Vergleich und Filter: wie die Adresse (ohne Raute, höchstens 200 Zeichen), klein, Leerraum einfach. @param {unknown} eingabe */
export const suchWort = (eingabe) => suchwort(eingabe).toLowerCase().replace(/\s+/g, ' ');

/** Erst ab drei Zeichen fragt das Relay. @param {string} w */
export const fragenswert = (w) => w.length >= 3;

/** Die eine Abfrage je Wort: was passt (only), auf Wunsch das Übrige (rest). @param {string} w @param {'only'|'rest'} teil */
export const wortFilter = (w, teil) => [
  { kinds: [30142], search: `${w} fit:${teil}`, limit: SUCH_LIMIT }
];

/** Kennungen der gültigen Materialien einer Antwort, wie bzBauen sie bildet. @param {import('nostr-tools').Event[]} evs */
export function fundIds(evs) {
  /** @type {Set<string>} */
  const ids = new Set();
  for (const ev of evs) {
    const d = tagWert(ev, 'd');
    if (ev.kind === 30142 && istHex64(ev.pubkey) && d) ids.add(`m:30142:${ev.pubkey}:${d}`);
  }
  return ids;
}

/**
 * Knopf „Weniger passende Materialien zeigen“: nur, wenn das Relay zum Wort im Feld geantwortet hat,
 * der Rest noch nicht geholt ist und nichts gewählt ist.
 * @param {string} w @param {Fund | null} fund @param {boolean} wahl
 */
export function restKnopf(w, fund, wahl) {
  return {
    zeigen: fragenswert(w) && fund?.q === w && !fund.rest && !wahl,
    laeuft: !!fund?.restLauf,
    text: fund?.restLauf
      ? 'Weniger passende Materialien werden geholt …'
      : 'Weniger passende Materialien zeigen ›'
  };
}

/** Zusatz zur Trefferzeile, sobald der Rest geholt ist. @param {string} w @param {Fund | null} fund */
export function restSatz(w, fund) {
  const rest = fund?.q === w ? fund.rest : null;
  if (!rest) return '';
  return rest.size
    ? ` Darunter ${rest.size} weniger passende Materialien.`
    : ' Weniger passende Materialien gibt es dazu nicht.';
}
