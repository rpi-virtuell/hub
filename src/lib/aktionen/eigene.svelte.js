// Die eigenen Listen, Zusagen und Reaktionen für den Zustand der Aktionsknöpfe.
import { untrack } from 'svelte';
import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
import { useTimeline } from '$lib/stores/timeline.svelte.js';
import { ich } from '$lib/stores/ich.svelte.js';
import { eigeneFilter } from './zustand.js';

/** Schlüssel, deren Abfrage in dieser Sitzung schon lief; Gesendetes kommt über senden in den eventStore. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Merkliste, nichts zeigt sie an
const gefragt = new Set();

/** Nur bei der Initialisierung einer Komponente aufrufen. */
export function useEigene() {
  $effect(() => {
    const hex = ich()?.hex;
    if (!hex || gefragt.has(hex)) return;
    gefragt.add(hex);
    // shortcut: eine Abfrage je Sitzung; was eine andere App danach sendet, zeigt erst das Neuladen.
    untrack(() => ladeAnsicht('ich:aktionen:' + hex, eigeneFilter(hex)).start());
  });
  return useTimeline(() => {
    const hex = ich()?.hex;
    return hex ? eigeneFilter(hex).map(({ limit: _l, ...f }) => f) : null;
  });
}
