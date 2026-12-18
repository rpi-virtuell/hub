<script>
  // Schriften und Gewichte wie im Prototyp geladen (Google Fonts), jetzt lokal
  import '@fontsource/barlow/400.css';
  import '@fontsource/barlow/500.css';
  import '@fontsource/barlow/600.css';
  import '@fontsource/barlow-condensed/500.css';
  import '@fontsource/barlow-condensed/600.css';
  import '@fontsource/space-grotesk/500.css';
  import '@fontsource/space-grotesk/600.css';
  import '@fontsource/space-grotesk/700.css';
  import '$lib/styles/tokens.css';
  import '$lib/styles/basis.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Kopf from '$lib/components/Kopf.svelte';
  import BlumeAmRand from '$lib/navigation/BlumeAmRand.svelte';
  import {
    DINGE,
    ORTE,
    STREIFEN,
    dingVonPfad,
    ortPfad,
    ortVon,
    wegLabel
  } from '$lib/navigation/dinge.js';

  let { children } = $props();

  // Die Seiten der Dinge entstehen in anderen Teilen der Phase 2; resolve() kennt sie hier noch nicht.
  const pfad = (/** @type {string} */ p) => resolve(/** @type {'/'} */ (p));

  // Zweiter Weg jedes Streifens braucht die Anmeldung (Phase 3): bis dahin ohne Ziel, also grau.
  const streifen = STREIFEN.map((ding) => {
    const d = /** @type {(typeof DINGE)[number]} */ (DINGE.find((x) => x.ding === ding));
    return {
      ding,
      name: d.name,
      href: pfad(d.pfad),
      wege: [
        { wort: d.raus[0], label: d.raus[1], href: pfad(d.pfad) },
        { wort: d.rein[0], label: d.rein[1] }
      ]
    };
  });
  const orte = ORTE.map((o) => ({
    id: o.id,
    label: o.name,
    href: pfad(ortPfad(o)),
    hinweis: o.ohne ? 'noch ohne Inhalte im Datenraum' : undefined
  }));

  const ortId = $derived(page.route.id === '/orte/[kennung]' ? page.params.kennung || '' : '');
  const ort = $derived.by(() => {
    const o = ortVon(ortId);
    if (!o) return null;
    /** @type {Record<string, { wort: string, label: string, href: string }[]>} */
    const wege = {};
    for (const w of Object.keys(o.wege || {})) {
      const [ding, wort] = w.split('.');
      (wege[ding] ||= []).push({
        wort,
        label: wegLabel(w) + ' bei ' + o.name,
        href: resolve('/orte/[kennung]', { kennung: o.id }) + '?w=' + encodeURIComponent(w)
      });
    }
    return { name: o.name, href: resolve('/orte/[kennung]', { kennung: o.id }), wege };
  });
</script>

<Kopf />
<BlumeAmRand
  {streifen}
  {orte}
  start={page.url.pathname === resolve('/') ? null : { label: 'rpi-virtuell', href: resolve('/') }}
  aktuell={dingVonPfad(page.url.pathname)}
  ortAktuell={ortId || (dingVonPfad(page.url.pathname) === 'material' ? 'materialpool' : '')}
  {ort}
/>
<main>
  {@render children()}
</main>
