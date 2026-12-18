// Material in eigene Sammlungen (kind 30003, SAMMLUNG_KIND) aufnehmen oder herausnehmen; nach der Listen-Regel
// (frisch holen, nacheinander schreiben). Gesendet wird nur auf „Speichern“ im Dialog.
import { listeSchreiben } from './liste.js';
import { SAMMLUNG_KIND, neueKennung } from '$lib/sammlungen/logik.js';

const weiter = async () => true;

/**
 * @param {string} adr Adresse des Materials
 * @param {{ hinzu: string[], weg: string[], neu: string }} wahl Kennungen `d` der Sammlungen; `neu` = Titel einer neuen
 * @returns {Promise<string[]>} eine Meldung je Sammlung
 */
export async function sammlungenSpeichern(adr, { hinzu, weg, neu }) {
  const a = ['a', adr];
  /** @param {string} d @param {{ tags?: string[][], ohne?: string[][], titel?: string }} x */
  const schreibe = (d, { tags = [], ohne = [], titel }) =>
    listeSchreiben({
      kind: SAMMLUNG_KIND,
      d,
      tags,
      ohne,
      basis: {
        kind: SAMMLUNG_KIND,
        content: '',
        tags: [['d', d], ...(titel ? [['title', titel]] : [])]
      },
      frage: () => '',
      schon: 'Schon so gespeichert.',
      erfolg: titel ? `Sammlung „${titel}“ angelegt.` : 'Sammlung gespeichert.',
      fragen: weiter
    });
  const meldungen = [];
  for (const d of hinzu) meldungen.push(await schreibe(d, { tags: [a] }));
  for (const d of weg) meldungen.push(await schreibe(d, { ohne: [a] }));
  const titel = neu.trim();
  if (titel) meldungen.push(await schreibe(neueKennung(titel), { tags: [a], titel }));
  return meldungen;
}

/** Ein Material aus einer eigenen Sammlung nehmen. @param {string} d @param {string} adr */
export const ausSammlung = (d, adr) => sammlungenSpeichern(adr, { hinzu: [], weg: [d], neu: '' });
