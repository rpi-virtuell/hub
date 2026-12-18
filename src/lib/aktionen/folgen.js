// Folgen: kind 3 ergänzt um `p`, immer mit Rückfrage (docs/daten.md „Grenze der Folgeliste“).
import { datumKurz } from '$lib/helpers/datum.js';
import { istHex64, tagWerte } from '$lib/helpers/tags.js';
import { ich } from '$lib/stores/ich.svelte.js';
import { listeSchreiben } from './liste.js';

/**
 * @param {string} hex wem gefolgt wird
 * @param {string} name für Rückfrage und Meldung
 * @param {(text: string) => Promise<boolean>} fragen
 */
export function folgen(hex, name, fragen) {
  if (!istHex64(hex) || hex === ich()?.hex) throw new Error('Hier geht Folgen nicht.');
  return listeSchreiben({
    kind: 3,
    tags: [['p', hex]],
    basis: { kind: 3, tags: [], content: '' },
    frage: (alt) =>
      alt
        ? `Gefunden: Folgeliste vom ${datumKurz(alt.created_at)} mit ${tagWerte(alt, 'p').length} Einträgen. Sie wird um ${name} ergänzt und neu veröffentlicht. Folgst du anderswo mehr Personen, gehen diese Einträge verloren. Fortfahren?`
        : 'Auf den Relays liegt noch keine Folgeliste zu deinem Schlüssel. Eine neue anlegen? Folgst du schon Menschen in einer anderen Nostr-App, deren Liste hier fehlt, würde sie durch die neue ersetzt.',
    schon: `Du folgst ${name} schon.`,
    erfolg: `Du folgst jetzt ${name}.`,
    fragen
  });
}
