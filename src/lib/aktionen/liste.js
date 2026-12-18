// Gemeinsames der Aktionen (docs/daten.md „Anmeldung und Schreiben“; index.html: listeSchreiben, aktion).
import { istHex64, tagWert } from '$lib/helpers/tags.js';
import { ich } from '$lib/stores/ich.svelte.js';
import { listeErgaenzen, listeFrischHolen, listeOhne, senden } from '$lib/stores/senden.js';

/** @typedef {import('$lib/stores/senden.js').Vorlage} Vorlage */

export const OHNE_KENNUNG = 'Zu diesem Eintrag fehlt die Event-Kennung; hier geht das nicht.';

/** Antwort der Relays als Satz für die Zeile neben dem Knopf. @param {string} erfolg @param {{ ok: number, von: number }} r */
export const meldung = (erfolg, { ok, von }) =>
  ok
    ? `${erfolg} (angenommen von ${ok} von ${von} Relays)`
    : 'Kein Relay hat das Ereignis angenommen.';

/**
 * Adresse `kind:pubkey:d` eines Eintrags, an den Reaktion oder Zusage gehen. Wirft ohne 64-stellige
 * Event-Kennung (NIP-25 und NIP-52 brauchen das `e`-Tag) und ohne gültige Adresse.
 * @param {{ id?: string, kind: number, pubkey: string, tags: string[][] }} ev
 */
export function zielAdresse(ev) {
  const d = tagWert(ev, 'd');
  if (!istHex64(ev?.id) || !istHex64(ev.pubkey) || !d) throw new Error(OHNE_KENNUNG);
  return `${ev.kind}:${ev.pubkey}:${d}`;
}

/**
 * Listen-Regel: Liste frisch holen (wirft, wenn nicht jedes Relay geantwortet hat), Tags anhängen
 * (`tags`) oder herausnehmen (`ohne`), bei Bedarf fragen, senden. Ändert sich nichts, wird nichts gesendet.
 * @param {{
 *   kind: number, d?: string, tags: string[][], ohne?: string[][], basis: Vorlage,
 *   frage: (alt: import('nostr-tools').Event | null) => string,
 *   schon: string, erfolg: string, fragen: (text: string) => Promise<boolean>
 * }} a
 * @returns {Promise<string>} Meldung; '' wenn die Rückfrage verneint wurde
 */
export function listeSchreiben(a) {
  // Nacheinander: zwei Klicks kurz hintereinander läsen sonst dieselbe alte Liste, und der
  // zweite Schreibvorgang überschriebe den Eintrag des ersten.
  const lauf = reihe.then(() => listeSchreibenJetzt(a));
  reihe = lauf.catch(() => {});
  return lauf;
}

/** @type {Promise<unknown>} */
let reihe = Promise.resolve();

/** @param {Parameters<typeof listeSchreiben>[0]} a */
async function listeSchreibenJetzt(a) {
  const wer = ich()?.hex;
  const alt = await listeFrischHolen(a.kind, a.d);
  const start = alt ?? a.basis;
  let neu = start;
  for (const t of a.tags) neu = listeErgaenzen(neu, t);
  for (const t of a.ohne ?? []) neu = listeOhne(neu, t);
  if (neu === start) return a.schon;
  // eine Sekunde hinter der alten Fassung, auch wenn mehrere Tags dazukommen
  neu = { ...neu, created_at: (alt?.created_at ?? 0) + 1 };
  const text = a.frage(alt);
  if (text && !(await a.fragen(text))) return '';
  // Wer zwischendurch das Konto gewechselt hat, schriebe sonst die Liste des anderen über die eigene.
  if (ich()?.hex !== wer) throw new Error('Das Konto hat gewechselt; bitte noch einmal.');
  return meldung(a.erfolg, await senden(neu));
}
