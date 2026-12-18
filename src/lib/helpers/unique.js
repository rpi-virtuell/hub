// Aus edufeed-app src/lib/helpers/unique.js (Stand 07fac479e), gekürzt für rpi-virtuell.
// Werte aus Tags sind fremde Eingaben: ein doppelter Schlüssel in einem {#each} lässt die Seite abstürzen.

/**
 * Doppelte Werte entfernen, erste Reihenfolge bleibt; immer ein neues Array.
 * @template T
 * @param {T[] | null | undefined} items
 * @returns {T[]}
 */
export function unique(items) {
  return items ? [...new Set(items)] : [];
}

/**
 * Einträge mit schon gesehenem Schlüssel entfernen, erste Reihenfolge bleibt.
 * @template T
 * @param {T[] | null | undefined} items
 * @param {(item: T) => unknown} keyFn
 * @returns {T[]}
 */
export function uniqueBy(items, keyFn) {
  if (!items) return [];
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = keyFn(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
