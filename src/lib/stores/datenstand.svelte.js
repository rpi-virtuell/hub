// Datenstand je Ansicht (ADR-0006): „live“, „Stand vom …“ aus dem Zwischenspeicher, oder leer.
// Zugleich der Schutz vor der Relay-Sperre: dieselbe Ansicht fragt binnen RETRY_MS nicht erneut.
import { fetchEvents } from '$lib/loaders/base.js';
import { RELAYS, RETRY_MS } from '$lib/config/relays.js';

/**
 * @typedef {{ art: 'laedt'|'live'|'zwischenspeicher'|'leer', seit?: number, wiederAb?: number }} Stand
 * @typedef {{ stand: Stand, laeuft: boolean, ende?: number }} Eintrag
 */

/** @type {Map<string, Eintrag>} je Ansicht, über Wechsel der Ansicht hinweg */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- reaktiv ist nur stand, nicht die Tabelle
const eintraege = new Map();

/** @param {string} name */
const schluessel = (name) => `relihub:stand:${name}`;

/** @param {string} name */
function gemerkt(name) {
  try {
    const t = Number(localStorage.getItem(schluessel(name)));
    return t > 0 ? t : undefined;
  } catch {
    return undefined; // Speicher gesperrt
  }
}

/**
 * Die eine Abfrage einer Ansicht. Die Events liest die Ansicht über ein Modell
 * aus dem eventStore; hier steht nur, wie echt das Gezeigte ist.
 *
 * @param {string} name
 * @param {import('nostr-tools').Filter[]} filters
 * @param {{ relays?: string[] }} [opts]
 * @returns {{ stand: Stand, start: () => void }}
 */
export function ladeAnsicht(name, filters, { relays = RELAYS } = {}) {
  let eintrag = eintraege.get(name);
  if (!eintrag) {
    /** @type {Stand} */
    const stand = $state({ art: 'laedt' });
    eintrag = { stand, laeuft: false };
    eintraege.set(name, eintrag);
  }
  const e = eintrag;

  function start() {
    if (e.laeuft || (e.ende && Date.now() - e.ende < RETRY_MS)) return;
    e.laeuft = true;
    e.stand.art = 'laedt';
    let fehler = false;
    let events = 0;
    // shortcut: Events aus dem Zwischenspeicher und Teilantworten einzelner Relays sind hier
    // nicht getrennt; scheitert die Abfrage, gilt alles Empfangene als Zwischenspeicher.
    // Genauer erst, wenn eine Ansicht Teilantworten anders zeigen soll.
    // Kein Abbruch beim Verlassen der Ansicht: die Abfrage ist nach höchstens 10 s zu Ende
    // und füllt den eventStore für die Rückkehr.
    fetchEvents(relays, filters, { cache: true, onError: () => (fehler = true) }).subscribe({
      next: () => events++,
      complete: () => {
        e.laeuft = false;
        e.ende = Date.now();
        if (!fehler) {
          try {
            localStorage.setItem(schluessel(name), String(e.ende));
          } catch {
            // Speicher gesperrt: der Stand gilt nur für diesen Besuch
          }
          Object.assign(e.stand, { art: 'live', seit: e.ende, wiederAb: undefined });
        } else {
          Object.assign(e.stand, {
            art: events > 0 ? 'zwischenspeicher' : 'leer',
            seit: gemerkt(name),
            wiederAb: e.ende + RETRY_MS
          });
        }
      }
    });
  }

  return { stand: e.stand, start };
}
