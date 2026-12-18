// Der eigene `h`-Tag eines Formulars aus einem Community-Raum: nur für Mitglieder (ADR-0003, Punkt 1 und 2).
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { useEigene } from '$lib/aktionen/eigene.svelte.js';
import { ich } from '$lib/stores/ich.svelte.js';
import { mitgliedIn } from './teilen.js';

/**
 * Nur bei der Initialisierung einer Komponente aufrufen.
 * @param {() => string | undefined} getRaum Schlüssel der Community
 * @param {() => string | undefined} [getName]
 * @returns {() => { h: string, name: string } | null} null: nicht aus einem Raum; `h` leer: kein Mitglied
 */
export function useRaum(getRaum, getName = () => undefined) {
  const eigene = useEigene();
  return () => {
    const raum = getRaum();
    if (!raum) return null;
    const name = getName() || CO_SCHLUESSEL.find((c) => c.hex === raum)?.name || 'dieser Community';
    return { h: mitgliedIn(eigene(), ich()?.hex).includes(raum) ? raum : '', name };
  };
}
