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

/** 64 Hex-Zeichen klein: nur so darf ein Schlüssel aus dem Relay in Adressen und Filter. */
export const istHex64 = (/** @type {unknown} */ x) =>
  typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
