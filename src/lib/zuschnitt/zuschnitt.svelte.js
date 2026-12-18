// Der aktuelle Zuschnitt aus der Adresse (`?c=<npub>` auf jeder Seite). Öffnet keine eigene Abfrage:
// der Name kommt aus den festen Hub-Communities, sonst aus dem Profil (useProfile fragt höchstens einmal nach).
import { page } from '$app/state';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { npubFuer } from '$lib/helpers/adresse.js';
import { useProfile } from '$lib/stores/timeline.svelte.js';
import { zuschnittAus } from './zuschnitt.js';

export { mitZuschnitt, zuschnittAus } from './zuschnitt.js';

/** Hex-Schlüssel des Zuschnitts aus der aktuellen Adresse oder null; reaktiv über `page`. */
export const zuschnittHex = () => zuschnittAus(page.url.searchParams.get('c'));

/**
 * Für Komponenten (nur bei der Initialisierung aufrufen): der Zuschnitt mit Namen oder null.
 * Name aus CO_SCHLUESSEL, sonst Profilname, sonst gekürzter npub.
 * @returns {() => { hex: string, npub: string, name: string } | null}
 */
export function useZuschnitt() {
  const hex = $derived(zuschnittHex());
  const profil = useProfile(() => hex);
  return () => {
    if (!hex) return null;
    const npub = npubFuer(hex);
    const name =
      CO_SCHLUESSEL.find((c) => c.hex === hex)?.name || profil()?.name || npub.slice(0, 14) + '…';
    return { hex, npub, name };
  };
}
