<script>
  // Raum einer Community: Profil, Art, Katalog in zwei Schichten, bei moderierten Communities die Mitglieder
  // (index.html: crRender, katRender, coPruefen; docs/daten.md, „Verbraucher: Katalog je Community“).
  import { page } from '$app/state';
  import Knopf from '$lib/components/Knopf.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import { hexAusNpub } from '$lib/helpers/adresse.js';
  import Raum from './Raum.svelte';

  const hex = $derived(hexAusNpub(page.params.npub));
</script>

<svelte:head
  >{#if !hex}<title>Community nicht gefunden · rpi-virtuell</title>{/if}</svelte:head
>

{#if hex}
  {#key hex}<Raum {hex} />{/key}
{:else}
  <Seite titel="Community nicht gefunden" ding="communities">
    <p>Diese Adresse nennt keine Community. Vielleicht ist der Link unvollständig.</p>
    <Knopf href="/communities" ding="communities" variante="rand">Zu allen Communities</Knopf>
  </Seite>
{/if}
