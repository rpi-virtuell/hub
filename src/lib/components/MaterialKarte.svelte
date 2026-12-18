<script>
  import { materialAus } from '$lib/helpers/amb.js';
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import Karte from './Karte.svelte';
  import Lizenzpille from './Lizenzpille.svelte';

  /** `schlicht`: ohne Bild und Balken, wie die Karten der Sammlung im Prototyp (.mp-card) */
  /** @type {{ ev: import('nostr-tools').Event, schlicht?: boolean }} */
  let { ev, schlicht = false } = $props();
  const m = $derived(materialAus(ev));
  const zeile = $derived(
    [m.arten.map((a) => a.label).join(', '), m.quelle, m.stufen.map((s) => s.label).join(', ')]
      .filter(Boolean)
      .join(' · ')
  );
</script>

<Karte
  href="/material/{naddrFuer(ev)}"
  ding="material"
  bild={schlicht ? '' : m.bild}
  balken={!schlicht}
>
  <b>{m.titel}</b>
  {#if zeile}<p>{zeile}</p>{/if}
  <span><Lizenzpille url={m.lizenz} /></span>
</Karte>
