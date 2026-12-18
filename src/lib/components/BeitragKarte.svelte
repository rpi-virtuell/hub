<script>
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import { tagWert, zeitWert } from '$lib/helpers/tags.js';
  import Karte from './Karte.svelte';

  /** @type {{ ev: import('nostr-tools').Event }} */
  let { ev } = $props();
  const titel = $derived(tagWert(ev, 'title') || tagWert(ev, 'd'));
  const datum = $derived(datumKurz(zeitWert(tagWert(ev, 'published_at')) || ev.created_at));
  const kurz = $derived(tagWert(ev, 'summary'));
</script>

<Karte href="/news/{naddrFuer(ev)}" ding="news" bild={sichereUrl(tagWert(ev, 'image'))}>
  <p>{datum}</p>
  <b>{titel}</b>
  {#if kurz}<p class="text">{kurz}</p>{/if}
</Karte>
