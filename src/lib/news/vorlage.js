// Beitrag (NIP-23, kind 30023; index.html: openBlog). Nach edufeed-app create/article (Stand 07fac479e),
// gekürzt für rpi-virtuell. Rein.
import { sichereUrl } from '$lib/helpers/sichere-url.js';

/** @typedef {{ titel: string, zusammenfassung: string, bild: string, text: string, tags: string[] }} BeitragFelder */

/** @returns {BeitragFelder} */
export const leererBeitrag = () => ({
  titel: '',
  zusammenfassung: '',
  bild: '',
  text: '',
  tags: []
});

/** @param {BeitragFelder} f @returns {Partial<Record<'titel'|'bild', string>>} */
export function beitragPruefen(f) {
  /** @type {Partial<Record<'titel'|'bild', string>>} */
  const e = {};
  if (!f.titel.trim()) e.titel = 'Gib dem Artikel einen Titel.';
  if (f.bild.trim() && !sichereUrl(f.bild.trim()))
    e.bild = 'Das Bild braucht eine http(s)-Adresse.';
  return e;
}

/** `d` aus dem Titel: klein, Umlaute ausgeschrieben, nur a-z, 0-9 und Bindestrich. @param {string} titel */
export function slugAus(titel) {
  const s = titel
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return s || 'beitrag';
}

/**
 * Der `d` ist je Autor eindeutig: Gibt es ihn schon, kommt ein kurzer Zusatz dran (sonst würde der
 * alte Beitrag ersetzt).
 * @param {string} slug
 * @param {string[]} vorhanden eigene `d` der Art 30023
 * @param {() => string} [zusatz]
 */
export function eindeutigerSlug(
  slug,
  vorhanden,
  zusatz = () => Math.random().toString(36).slice(2, 6)
) {
  let d = slug;
  while (vorhanden.includes(d)) d = `${slug}-${zusatz()}`;
  return d;
}

/**
 * @param {BeitragFelder} f
 * @param {{ d: string, jetzt: number, raum?: string }} o
 * @returns {import('$lib/stores/senden.js').Vorlage}
 */
export function beitragVorlage(f, { d, jetzt, raum }) {
  /** @type {string[][]} */
  const tags = [
    ['d', d],
    ['title', f.titel.trim()]
  ];
  if (f.zusammenfassung.trim()) tags.push(['summary', f.zusammenfassung.trim()]);
  const bild = sichereUrl(f.bild.trim());
  if (bild) tags.push(['image', bild]);
  tags.push(['published_at', String(jetzt)]);
  for (const t of new Set(f.tags)) tags.push(['t', t]);
  if (raum) tags.push(['h', raum]);
  return { kind: 30023, tags, content: f.text };
}
