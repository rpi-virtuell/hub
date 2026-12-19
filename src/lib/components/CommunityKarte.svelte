<script>
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import Karte from './Karte.svelte';

  /**
   * Profil des Community-Schlüssels, wenn da; sonst Name aus CO_SCHLUESSEL oder gekürzter npub.
   * @type {{ hex: string, profil?: import('$lib/helpers/profil.js').Profil }}
   */
  let { hex, profil } = $props();
  const npub = $derived(npubFuer(hex));
  const name = $derived(
    profil?.name || CO_SCHLUESSEL.find((c) => c.hex === hex)?.name || npub.slice(0, 14) + '…'
  );
</script>

<Karte href="/communities/{npub}" ding="communities" bild={profil?.bild}>
  <b>{name}</b>
  {#if profil?.about}<p class="text"><Inhalt text={profil.about} ohneLinks /></p>{/if}
</Karte>
