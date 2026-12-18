<script>
  import { evToTermin, terminZeit } from '$lib/helpers/termin.js';
  import Karte from './Karte.svelte';

  /** @type {{ ev: import('nostr-tools').Event }} */
  let { ev } = $props();
  const t = $derived(evToTermin(ev));
</script>

<Karte href="/termine/{t.naddr}" ding="termine">
  {#if t.start}<p class="zeit">{terminZeit(t)}</p>{/if}
  <b>{t.titel || 'Termin'}</b>
  <p>{[t.ort, t.absender].filter(Boolean).join(' · ')}</p>
</Karte>

<style>
  .zeit {
    font-weight: 600;
  }
</style>
