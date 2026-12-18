// Beitreten: kind 30000 d=communities ergänzt um `p` der Community (docs/daten.md „Anmeldung und Schreiben“).
import { istHex64 } from '$lib/helpers/tags.js';
import { listeSchreiben } from './liste.js';

/**
 * @param {string} hex Schlüssel der Community
 * @param {string} name
 * @param {(text: string) => Promise<boolean>} fragen
 */
export function beitreten(hex, name, fragen) {
  if (!istHex64(hex)) throw new Error('Hier geht Beitreten nicht.');
  return listeSchreiben({
    kind: 30000,
    d: 'communities',
    tags: [['p', hex]],
    basis: { kind: 30000, tags: [['d', 'communities']], content: '' },
    frage: (alt) =>
      alt
        ? ''
        : 'Zu deinem Schlüssel gibt es noch keine Liste deiner Communities. Eine neue anlegen?',
    schon: `Du bist schon Mitglied in ${name}.`,
    erfolg: `${name} beigetreten.`,
    fragen
  });
}
