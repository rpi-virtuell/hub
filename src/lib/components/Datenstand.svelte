<script>
  // Wie echt das Gezeigte ist (ADR-0006): Stand aus ladeAnsicht().
  import { datumKurz } from '$lib/helpers/datum.js';
  import Knopf from './Knopf.svelte';

  /**
   * @type {{
   *   stand: import('$lib/stores/datenstand.svelte.js').Stand,
   *   erneut?: () => void,
   *   zahl?: string
   * }}
   */
  let { stand, erneut, zahl = '' } = $props();

  let jetzt = $state(Date.now());
  $effect(() => {
    const bis = stand.wiederAb;
    jetzt = Date.now();
    if (!bis || bis <= Date.now()) return;
    const uhr = setInterval(() => {
      jetzt = Date.now();
      if (jetzt >= bis) clearInterval(uhr);
    }, 1000);
    return () => clearInterval(uhr);
  });
  const rest = $derived(stand.wiederAb ? Math.ceil((stand.wiederAb - jetzt) / 1000) : 0);
  const seit = $derived(stand.seit ? datumKurz(stand.seit / 1000) : '');
</script>

<p class="stand" role="status">
  {#if stand.art === 'laedt'}
    lädt …
  {:else if stand.art === 'live'}
    live
  {:else if stand.art === 'zwischenspeicher'}
    {seit ? `Stand vom ${seit}` : 'Stand aus dem Zwischenspeicher'}
  {:else}
    Keine Daten erreichbar
  {/if}
  {#if zahl && stand.art !== 'laedt' && stand.art !== 'leer'}· {zahl}{/if}
  {#if stand.art === 'leer' || stand.art === 'zwischenspeicher'}
    {#if rest > 0}
      · Erneut versuchen in {rest} s
    {:else if erneut}
      · <Knopf variante="leise" onclick={erneut}>Erneut versuchen</Knopf>
    {/if}
  {/if}
</p>

<style>
  .stand {
    margin: 0;
    font: 13px/1.5 var(--font-text);
    color: var(--muted);
  }
</style>
