<script>
  import { materialAus } from '$lib/helpers/amb.js';
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import Karte from './Karte.svelte';
  import Lizenzpille from './Lizenzpille.svelte';

  /** @type {{ ev: import('nostr-tools').Event }} */
  let { ev } = $props();
  const m = $derived(materialAus(ev));
  const zeile = $derived(
    [m.arten.map((a) => a.label).join(', '), m.quelle, m.stufen.map((s) => s.label).join(', ')]
      .filter(Boolean)
      .join(' · ')
  );
</script>

<Karte href="/material/{naddrFuer(ev)}" ding="material" bild={m.bild}>
  <b>{m.titel}</b>
  {#if zeile}<p>{zeile}</p>{/if}
  <span><Lizenzpille url={m.lizenz} /></span>
</Karte>
