// Zuschnitt auf eine Community (docs/daten.md, „Zuschnitt“; index.html: zuschnittAus). Reine Funktionen.
import { hexAusNpub, npubFuer } from '$lib/helpers/adresse.js';
import { istHex64 } from '$lib/helpers/tags.js';

/**
 * Hex-Schlüssel aus dem Wert von `?c=`: npub mit gültiger Prüfsumme oder 64 Hex-Zeichen, sonst null.
 * @param {string | null | undefined} wert
 * @returns {string | null}
 */
export function zuschnittAus(wert) {
  const c = (wert || '').trim();
  if (istHex64(c)) return c;
  return /^npub1[0-9a-z]{58}$/.test(c) ? hexAusNpub(c) : null;
}

/**
 * Pfad dieser App mit dem Zuschnitt als `?c=<npub>`; ohne Zuschnitt unverändert.
 * @param {string} pfad
 * @param {string | null | undefined} hex
 */
export function mitZuschnitt(pfad, hex) {
  if (!istHex64(hex)) return pfad;
  const [weg, raute = ''] = pfad.split('#');
  const [p, q = ''] = weg.split('?');
  const such = new URLSearchParams(q);
  such.set('c', npubFuer(hex));
  return `${p}?${such}${raute ? '#' + raute : ''}`;
}
