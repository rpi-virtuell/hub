// Adresse der vernetzten Suche (index.html: ozOpen, ozAdresse): `?wahl=<Kennung>` oder `?q=<Wort>`.

/** Suchwort aus fremder Eingabe: reiner Text ohne Raute, höchstens 200 Zeichen. @param {unknown} q */
export const suchwort = (q) =>
  String(q ?? '')
    .replace(/#/g, '')
    .trim()
    .slice(0, 200);

/** @param {URLSearchParams} p @returns {{ q: string, wahl: string }} */
export const sucheLesen = (p) => ({ q: suchwort(p.get('q')), wahl: p.get('wahl') || '' });

/**
 * Suchteil der Adresse: die Auswahl, sonst das Suchwort ab zwei Zeichen, sonst nichts.
 * @param {{ q?: string, wahl?: string }} s
 */
export function sucheSuchteil({ q = '', wahl = '' }) {
  if (wahl) return '?wahl=' + encodeURIComponent(wahl);
  const w = suchwort(q);
  return w.length >= 2 ? '?q=' + encodeURIComponent(w) : '';
}
