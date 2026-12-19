// Wortsuche beim Material-Relay (NIP-50): nur lesend, nur dieses Relay, verzögert, einmal je Wort.
// Die Treffer landen im eventStore und damit im Gefüge; `fund` sagt, welche Materialien zum Wort gehören.
/* eslint-disable svelte/prefer-svelte-reactivity -- Merkliste und Sets werden nie verändert, nur ersetzt */
import { fetchEvents } from '$lib/loaders/base.js';
import { RETRY_MS } from '$lib/config/relays.js';
import { SUCH_LIMIT, SUCH_MS, SUCH_RELAY, fragenswert, fundIds, wortFilter } from './wortsuche.js';

/** @typedef {import('./wortsuche.js').Fund} Fund */

// shortcut: eigene Sperre je Wort statt ladeAnsicht, weil ladeAnsicht die Events einer Abfrage nicht herausgibt
// und die Suche die Kennungen der Treffer braucht. Gilt nur für die Sitzung, nicht über das Neuladen hinweg;
// auf ladeAnsicht umstellen, sobald es die Antwort liefert (z. B. eine Option onEvent).
/** @type {Map<string, number>} Wort mit Teil („only:advent“) → Zeit der letzten Anfrage */
const gefragt = new Map();
/** @type {Map<string, Fund>} Wort → letzter Fund, damit ein früheres Wort nicht erneut fragt */
const funde = new Map();

/** @param {string} schluessel */
function darf(schluessel) {
  const t = gefragt.get(schluessel);
  if (t !== undefined && Date.now() - t < RETRY_MS) return false;
  gefragt.set(schluessel, Date.now());
  return true;
}

/**
 * @param {string} w @param {'only'|'rest'} teil
 * @returns {Promise<import('nostr-tools').Event[] | null>} null, wenn das Relay nicht geantwortet hat
 */
function frage(w, teil) {
  return new Promise((fertig) => {
    /** @type {import('nostr-tools').Event[]} */
    const evs = [];
    let fehler = false;
    fetchEvents([SUCH_RELAY], wortFilter(w, teil), { onError: () => (fehler = true) }).subscribe({
      next: (ev) => evs.push(ev),
      complete: () => fertig(fehler ? null : evs)
    });
  });
}

/**
 * Nur bei der Initialisierung einer Komponente aufrufen.
 * @param {() => string} getWort Suchwort nach suchWort
 */
export function useWortsuche(getWort) {
  /** @type {Fund | null} */
  let fund = $state.raw(null);

  $effect(() => {
    const w = getWort();
    const alt = funde.get(w);
    if (alt) {
      fund = alt;
      return;
    }
    if (!fragenswert(w)) return;
    const zeit = setTimeout(async () => {
      if (!darf('only:' + w)) return;
      const evs = await frage(w, 'only');
      if (!evs) return;
      const neu = {
        q: w,
        ids: fundIds(evs),
        voll: evs.length >= SUCH_LIMIT,
        rest: null,
        restLauf: false
      };
      funde.set(w, neu);
      if (getWort() === w) fund = neu; // inzwischen steht vielleicht ein anderes Wort im Feld
    }, SUCH_MS);
    return () => clearTimeout(zeit);
  });

  /** Weniger passende Materialien zum selben Wort nachholen, nur auf Klick. */
  async function rest() {
    const f = fund;
    if (!f || f.rest || f.restLauf || !darf('rest:' + f.q)) return;
    const setze = (/** @type {Fund} */ n) => {
      funde.set(n.q, n);
      if (fund?.q === n.q) fund = n;
    };
    setze({ ...f, restLauf: true });
    const evs = await frage(f.q, 'rest');
    if (!evs) {
      setze({ ...f, restLauf: false });
      return;
    }
    const restIds = new Set([...fundIds(evs)].filter((id) => !f.ids.has(id)));
    setze({ ...f, ids: new Set([...f.ids, ...restIds]), rest: restIds, restLauf: false });
  }

  return {
    get fund() {
      return fund;
    },
    rest
  };
}
