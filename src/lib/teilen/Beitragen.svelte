<script>
  // Einstieg in die drei Formulare (index.html: data-open, crClick „blog“, „learn“, „event“).
  // Nur mit Schlüssel offen; sonst gesperrt mit dem Weg zur Anmeldung wie AktionKnopf.
  import Knopf from '$lib/components/Knopf.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';

  /** @type {{ was: 'termin'|'material'|'beitrag', raum?: string, raumName?: string, variante?: 'voll'|'rand' }} */
  let { was, raum, raumName, variante = 'rand' } = $props();

  const ART = /** @type {const} */ ({
    termin: { label: 'Termin anlegen', ding: 'termine' },
    material: { label: 'Material teilen', ding: 'material' },
    beitrag: { label: 'Artikel schreiben', ding: 'news' }
  });
  // Erst beim Öffnen geladen: das Material-Formular bringt den AMB-Umwandler mit
  const FORM = {
    termin: () => import('$lib/termine/TerminFormular.svelte'),
    material: () => import('$lib/material/MaterialFormular.svelte'),
    beitrag: () => import('$lib/news/BeitragFormular.svelte')
  };

  let offen = $state(false);
</script>

<span class="beitragen">
  {#if ich()?.kannSignieren}
    <Knopf {variante} ding={ART[was].ding} onclick={() => (offen = true)}>{ART[was].label}</Knopf>
  {:else}
    <Knopf {variante} ding={ART[was].ding} disabled>{ART[was].label}</Knopf>
    <small
      >geht nach der <button type="button" class="an" onclick={() => (anmeldeDialog.offen = true)}
        >Anmeldung</button
      ></small
    >
  {/if}
</span>

{#if offen}
  {#await FORM[was]() then m}
    <m.default bind:offen {raum} {raumName} />
  {/await}
{/if}

<style>
  .beitragen {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }
  small {
    color: var(--muted);
  }
  .an {
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
