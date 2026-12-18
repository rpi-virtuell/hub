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
  import { mitZuschnitt, zuschnittHex } from '$lib/zuschnitt/zuschnitt.svelte.js';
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

  import { wiederherstellen } from '$lib/stores/ich.svelte.js';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';

  let { children } = $props();
  // Nach dem Neuladen: Anmeldung aus der Sitzung (nur Hex und Art), die Erweiterung meldet sich wieder an
  wiederherstellen();

  // Der Zuschnitt (?c=) bleibt beim Wechsel über die Navigation erhalten.
  const z = (/** @type {string} */ href) => mitZuschnitt(href, zuschnittHex());

  // Zweiter Weg jedes Streifens braucht die Anmeldung (Phase 3): bis dahin ohne Ziel, also grau.
  const streifen = $derived(
    STREIFEN.map((ding) => {
      const d = /** @type {(typeof DINGE)[number]} */ (DINGE.find((x) => x.ding === ding));
      return {
        ding,
        name: d.name,
        href: z(resolve(d.pfad)),
        wege: [
          { wort: d.raus[0], label: d.raus[1], href: z(resolve(d.pfad)) },
          { wort: d.rein[0], label: d.rein[1] }
        ]
      };
    })
  );
  const orte = $derived(
    ORTE.map((o) => ({
      id: o.id,
      label: o.name,
      href: z(resolve(ortPfad(o))),
      hinweis: o.ohne ? 'noch ohne Inhalte im Datenraum' : undefined
    }))
  );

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
        href: z(resolve('/orte/[kennung]', { kennung: o.id }) + '?w=' + encodeURIComponent(w))
      });
    }
    return { name: o.name, href: z(resolve('/orte/[kennung]', { kennung: o.id })), wege };
  });
</script>

<Kopf />
<BlumeAmRand
  {streifen}
  {orte}
  start={page.url.pathname === resolve('/')
    ? null
    : { label: 'rpi-virtuell', href: z(resolve('/')) }}
  aktuell={dingVonPfad(page.url.pathname)}
  ortAktuell={ortId || (dingVonPfad(page.url.pathname) === 'material' ? 'materialpool' : '')}
  {ort}
  onanmelden={() => (anmeldeDialog.offen = true)}
/>
<main>
  {@render children()}
</main>
