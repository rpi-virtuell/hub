// Das Beziehungsgefüge für Ansichten (vernetzte Suche, Personen): die eine Abfrage `suche` plus genau eine
// abhängige Profilabfrage (bzLaden). Beide Ansichten teilen den Namen und damit die Sperre gegen schnelle Wiederholung.
/* eslint-disable svelte/prefer-svelte-reactivity -- Map und Set entstehen je Ableitung neu und werden nie verändert */
import { untrack } from 'svelte';
import { profilAus } from '$lib/helpers/profil.js';
import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
import { useTimeline } from '$lib/stores/timeline.svelte.js';
import * as gf from './gefuege.js';

/** Nur bei der Initialisierung einer Komponente aufrufen. */
export function useGefuege() {
  const ansicht = ladeAnsicht('suche', gf.sucheFilter());
  $effect(() => ansicht.start());

  const events = useTimeline(() => gf.sucheLeseFilter());
  const profilEvents = useTimeline(() => [{ kinds: [0] }]);
  const profile = $derived(
    new Map(
      profilEvents()
        .map((ev) => /** @type {const} */ ([ev.pubkey, profilAus(ev)]))
        .filter((x) => x[1] !== null)
        .map((x) => /** @type {[string, import('$lib/helpers/profil.js').Profil]} */ (x))
    )
  );
  const quellen = $derived(gf.quellenAus(events()));
  const g = $derived(gf.bzBauen(quellen));
  /** @type {import('./gefuege.js').Kontext} */
  const k = $derived({
    g,
    profile,
    personenListe: new Set(quellen.personenListe),
    jetzt: Math.floor(Date.now() / 1000)
  });

  let profilGefragt = false;
  $effect(() => {
    if (profilGefragt || ansicht.stand.art === 'laedt' || !events().length) return;
    profilGefragt = true;
    const fehlt = untrack(() => gf.profilFehlend(quellen, new Set(profile.keys())));
    if (fehlt.length)
      ladeAnsicht('suche:profile', [{ kinds: [0], authors: fehlt, limit: 150 }]).start();
  });

  return {
    ansicht,
    get profile() {
      return profile;
    },
    get g() {
      return g;
    },
    get k() {
      return k;
    }
  };
}
