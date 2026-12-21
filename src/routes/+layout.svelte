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
  import '@fontsource/inter/400.css';
  import '@fontsource/inter/500.css';
  import '@fontsource/inter/600.css';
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
    streifenStehen,
    ortPfad,
    ortVon,
    wegLabel
  } from '$lib/navigation/dinge.js';

  import blume from '$lib/assets/rpi-virtuell-blume.svg';
  import { ich, wiederherstellen } from '$lib/stores/ich.svelte.js';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import Rueckmeldung from '$lib/rueckmeldung/Rueckmeldung.svelte';
  import { rueckmeldung, rueckmeldungOeffnen } from '$lib/rueckmeldung/dialog.svelte.js';

  let { children } = $props();
  // Nach dem Neuladen: Anmeldung aus der Sitzung (nur Hex und Art), die Erweiterung meldet sich wieder an
  wiederherstellen();

  // Der Zuschnitt (?c=) bleibt beim Wechsel über die Navigation erhalten.
  const z = (/** @type {string} */ href) => mitZuschnitt(href, zuschnittHex());

  // Zweiter Weg jedes Streifens braucht die Anmeldung: bis dahin ohne Ziel, also grau (öffnet die Anmeldung).
  // Angemeldet öffnet er das Formular (Material, Termine, News) oder führt zur Seite, auf der es weitergeht
  // (Personen: wen kontaktieren; Communities: eigene und gründen), wie STREIFEN im Prototyp.
  const FORMULAR = /** @type {const} */ ({
    material: 'material',
    termine: 'termin',
    news: 'beitrag'
  });
  const FORM = {
    termin: () => import('$lib/termine/TerminFormular.svelte'),
    material: () => import('$lib/material/MaterialFormular.svelte'),
    beitrag: () => import('$lib/news/BeitragFormular.svelte')
  };
  let formular = $state(/** @type {'termin'|'material'|'beitrag'|null} */ (null));
  let formularOffen = $state(false);
  const streifen = $derived(
    STREIFEN.map((ding) => {
      const d = /** @type {(typeof DINGE)[number]} */ (DINGE.find((x) => x.ding === ding));
      const f = FORMULAR[/** @type {keyof typeof FORMULAR} */ (ding)];
      const rein = !ich()?.kannSignieren
        ? {}
        : f
          ? { tun: () => ((formular = f), (formularOffen = true)) }
          : { href: z(resolve(d.pfad)) };
      return {
        ding,
        name: d.name,
        href: z(resolve(d.pfad)),
        wege: [
          { wort: d.raus[0], label: d.raus[1], href: z(resolve(d.pfad)) },
          { wort: d.rein[0], label: d.rein[1], ...rein }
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

  // Unterseiten eines Dings sind eckig (Prototyp MK_UNTER, auch die Sammlung)
  const eckig = $derived(
    !!dingVonPfad(page.url.pathname) || page.url.pathname.startsWith(resolve('/ich/sammlung'))
  );

  // Termine, Personen, Profil und Sammlung stehen im Prototyp in Inter auf Weiß (#v-fortbildungen, #v-personen, #v-person, #v-sammlung)
  const kuehl = $derived(/^\/(termine|personen|ich)(\/|$)/.test(page.url.pathname));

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
  stehen={streifenStehen(page.url.pathname)}
  ortAktuell={ortId || (dingVonPfad(page.url.pathname) === 'material' ? 'materialpool' : '')}
  {ort}
  ich={ich() ? { label: 'Mein rpi-virtuell', href: z(resolve('/ich')) } : { label: 'Anmelden' }}
  onanmelden={() => (anmeldeDialog.offen = true)}
/>
{#if formular && formularOffen}
  {#await FORM[formular]() then m}
    <m.default bind:offen={formularOffen} />
  {/await}
{/if}
{#if rueckmeldung.offen}
  <Rueckmeldung bind:offen={rueckmeldung.offen} />
{/if}
<main class:eckig class:kuehl>
  {@render children()}
</main>
<footer class="fuss">
  <!-- die drei Relays aus $lib/config/relays.js -->
  <span>Quelle: offener Datenraum, drei Relays</span>
  <button type="button" class="rm" onclick={() => rueckmeldungOeffnen()}>Rückmeldung geben</button>
  <span class="marke"
    ><img src={blume} alt="" width="22" height="22" /> ein Vorhaben von FOERBICO</span
  >
</footer>

<style>
  .kuehl {
    background: var(--card);
    color: var(--ink-kuehl);
    font-family: var(--font-kuehl);
    font-size: 16px;
  }
  .fuss {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    justify-content: space-between;
    align-items: center;
    margin-top: 46px;
    padding: 22px max(clamp(16px, 4vw, 40px), calc((100% - 1100px) / 2)) 30px;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 14px;
  }
  .rm {
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .rm:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .marke {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
</style>
