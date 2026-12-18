// Als Nostr-Liste speichern: kind 30004 aus dem Filter der Sammlung (index.html: sammlungListe, aktion).
import { tagWert } from '$lib/helpers/tags.js';
import { listeSchreiben } from './liste.js';

/** @typedef {import('$lib/material/sammlung.js').Filter} Filter */

/** FNV-1a als 8 Hex-Zeichen, wie im Prototyp (gleicher Filter, gleiche Liste). @param {string} text */
export function kurzHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Die Sammlung als Vorlage: `d` aus dem Filter (stabil), Titel und Beschreibung aus dem Filter,
 * `a`-Tags der ersten 100 gültigen Adressen.
 * @param {Filter} f
 * @param {string[]} adressen
 */
export function sammlungListe(f, adressen) {
  const lizenz =
    { offen: 'offen lizenziert', geschuetzt: 'geschützt', unbekannt: 'Lizenz unbekannt' }[
      /** @type {'offen'|'geschuetzt'|'unbekannt'} */ (f.lizenz)
    ] || '';
  const kurz =
    [...f.fach, ...f.stufe, lizenz, ...f.q].filter(Boolean).join(' · ') || 'alle Materialien';
  const titel = 'Sammlung: ' + (kurz.length > 80 ? kurz.slice(0, 79).trimEnd() + '…' : kurz);
  const satz = [
    f.c ? 'Community ' + f.c : '',
    f.fach.length ? 'Fach ' + f.fach.join(', ') : '',
    f.stufe.length ? 'Stufe ' + f.stufe.join(', ') : '',
    lizenz ? 'Lizenz ' + lizenz : '',
    f.q.length ? 'Begriffe ' + f.q.join(' ') : ''
  ]
    .filter(Boolean)
    .join('; ');
  const a = adressen.filter((x) => /^\d+:[0-9a-f]{64}:.+$/.test(x)).slice(0, 100);
  return {
    kind: 30004,
    content: '',
    tags: [
      ['d', 'sammlung-' + kurzHash(JSON.stringify(f))],
      ['title', titel],
      ['description', 'Aus dem Materialpool zusammengestellt' + (satz ? ': ' + satz : '') + '.'],
      ...a.map((x) => ['a', x])
    ]
  };
}

/**
 * Speichert die Sammlung als eigene Liste; eine schon gespeicherte wird ergänzt.
 * @param {Filter} f
 * @param {string[]} adressen
 * @param {(text: string) => Promise<boolean>} fragen
 */
export async function sammlungSpeichern(f, adressen, fragen) {
  const vorlage = sammlungListe(f, adressen);
  const neueA = vorlage.tags.filter((t) => t[0] === 'a');
  if (!neueA.length) return 'Die Sammlung ist leer; nichts gespeichert.';
  return listeSchreiben({
    kind: 30004,
    d: tagWert(vorlage, 'd'),
    tags: neueA,
    basis: { ...vorlage, tags: vorlage.tags.filter((t) => t[0] !== 'a') },
    frage: (alt) =>
      alt
        ? ''
        : 'Diese Sammlung liegt noch nicht auf den Relays. Als neue öffentliche Liste unter deinem Schlüssel veröffentlichen?',
    schon: 'Diese Sammlung ist schon gespeichert.',
    erfolg: 'Sammlung gespeichert; du findest sie unter „Mein Profil“.',
    fragen
  });
}
