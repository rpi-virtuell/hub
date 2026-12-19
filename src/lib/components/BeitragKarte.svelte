<script>
  // Kachel eines Beitrags wie index.html nwKarte: Absender · Datum, Titel, Auszug, Schlagworte, „Weiterlesen ›“.
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import { datumLang } from '$lib/helpers/datum.js';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import { tagWert, tagWerte } from '$lib/helpers/tags.js';
  import { absenderName, auszug, newsZeit } from '$lib/news/news.js';
  import { useProfile } from '$lib/stores/timeline.svelte.js';
  import Karte from './Karte.svelte';

  /** @type {{ ev: import('nostr-tools').Event }} */
  let { ev } = $props();
  const profil = useProfile(() => ev.pubkey);
  const titel = $derived(tagWert(ev, 'title') || tagWert(ev, 'd'));
  const wer = $derived(absenderName(ev.pubkey, profil()) || 'Aus dem Netz');
  // Werte aus Tags sind fremd: entdoppeln, höchstens vier
  const schlagworte = $derived([...new Set(tagWerte(ev, 't'))].slice(0, 4));
</script>

<Karte href="/news/{naddrFuer(ev)}" ding="news" bild={sichereUrl(tagWert(ev, 'image'))}>
  <span class="meta">{wer} · {datumLang(newsZeit(ev))}</span>
  <h2>{titel}</h2>
  <span class="auszug">{auszug(ev)}</span>
  {#if schlagworte.length}
    <span class="tags"
      >{#each schlagworte as t (t)}<span>{t}</span>{/each}</span
    >
  {/if}
  <span class="mehr">Weiterlesen ›</span>
</Karte>

<style>
  .meta {
    font-size: 13px;
    font-weight: 600;
    color: var(--nx-news);
  }
  h2 {
    margin: 0;
    font: 600 25px/1.12 var(--font-schmal);
    color: var(--ink);
  }
  .auszug {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 15.5px;
    line-height: 1.45;
    color: var(--muted);
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 6px;
  }
  .tags span {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--nt-news);
    color: var(--nx-news);
    font-size: 12.5px;
    font-weight: 600;
  }
  .mehr {
    font-weight: 600;
    color: var(--nx-news);
  }
</style>
