<script>
  // Einstieg in die drei Formulare (index.html: data-open, crClick „blog“, „learn“, „event“).
  // Nur mit Schlüssel offen; sonst gesperrt mit dem Weg zur Anmeldung wie AktionKnopf.
  import Knopf from '$lib/components/Knopf.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';

  // `zeile`: Knopf in der Leiste unter dem Kopf (index.html tunZeile) mit diesem Wort; ohne Schlüssel grau, führt zur Anmeldung.
  // `knopf`: Randknopf in Blau mit diesem Wort (Startseite, „Worum es hier geht“); ohne Schlüssel öffnet er die Anmeldung.
  /** @type {{ was: 'termin'|'material'|'beitrag', raum?: string, raumName?: string, variante?: 'voll'|'rand', zeile?: string, knopf?: string }} */
  let { was, raum, raumName, variante = 'rand', zeile = '', knopf = '' } = $props();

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

{#if knopf}
  <Knopf
    variante="rand"
    onclick={() => (ich()?.kannSignieren ? (offen = true) : (anmeldeDialog.offen = true))}
    >{knopf}</Knopf
  >
{:else if zeile}
  {#if ich()?.kannSignieren}
    <button
      type="button"
      class="zeile"
      style:--z="var(--nx-{ART[was].ding})"
      onclick={() => (offen = true)}>{zeile}</button
    >
  {:else}
    <button type="button" class="zeile grau" onclick={() => (anmeldeDialog.offen = true)}
      >{zeile} <small>· anmelden</small></button
    >
  {/if}
{:else}<span class="beitragen">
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
  </span>{/if}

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
  .zeile {
    min-height: 38px;
    padding: 6px 16px;
    border: 0;
    border-radius: 999px;
    background: var(--z);
    color: #fff;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .zeile.grau {
    background: var(--line);
    color: var(--ink);
  }
  .zeile small {
    font-size: inherit;
    font-weight: 500;
    color: inherit;
  }
  .zeile:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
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
