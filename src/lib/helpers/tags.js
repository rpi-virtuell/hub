/** @typedef {{ tags?: string[][] }} MitTags */

/** Erster Wert des Tags `name` oder ''. @param {MitTags} ev @param {string} name */
export function tagWert(ev, name) {
  const t = (ev.tags || []).find((x) => x[0] === name);
  return t && t[1] != null ? String(t[1]) : '';
}

/** Alle Werte des Tags `name`. @param {MitTags} ev @param {string} name @returns {string[]} */
export function tagWerte(ev, name) {
  return (ev.tags || []).filter((x) => x[0] === name && x[1] != null).map((x) => String(x[1]));
}

/**
 * Sekunden aus einem Tag, nur im darstellbaren Bereich (sonst 0): ein fremdes Event mit
 * `start=9999999999999` brächte Intl.DateTimeFormat und toISOString zum Werfen.
 * @param {unknown} s
 */
export const zeitWert = (s) => {
  const n = Number(s);
  return n > 0 && n < 8.64e12 ? n : 0;
};

/** 64 Hex-Zeichen klein: nur so darf ein Schlüssel aus dem Relay in Adressen und Filter. */
export const istHex64 = (/** @type {unknown} */ x) =>
  typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
