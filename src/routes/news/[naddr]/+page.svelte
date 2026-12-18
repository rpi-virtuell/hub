<script>
  // Ein Beitrag als Lesefassung (index.html: nwRender mit ?b=). Store zuerst, sonst eine gezielte Abfrage.
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfile, useTimeline, useVerweise } from '$lib/stores/timeline.svelte.js';
  import { naddrLesen } from '$lib/material/naddr.js';
  import { absenderName, newsZeit } from '$lib/news/news.js';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { datumLang } from '$lib/helpers/datum.js';
  import { mdSeite } from '$lib/helpers/markdown.js';
  import { verweiseAus, zerlege } from '$lib/helpers/inhalt.js';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import { tagWert } from '$lib/helpers/tags.js';
  import Seite from '$lib/components/Seite.svelte';

  const adr = $derived(naddrLesen(page.params.naddr, 30023));
  const filter = $derived(adr ? [{ kinds: [30023], authors: [adr.pk], '#d': [adr.d] }] : null);
  const treffer = useTimeline(() => filter);
  const ev = $derived(treffer()[0]);
  const finde = useVerweise(() => verweiseAus(zerlege(ev?.content)));

  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    ansicht = null;
    if (!adr || eventStore.hasReplaceable(30023, adr.pk, adr.d)) return;
    const a = ladeAnsicht(`beitrag:30023:${adr.pk}:${adr.d}`, [
      { kinds: [30023], authors: [adr.pk], '#d': [adr.d], limit: 2 },
      { kinds: [0], authors: [adr.pk], limit: 1 }
    ]);
    ansicht = a;
    a.start();
  });

  const profil = useProfile(() => adr?.pk);
  const name = $derived(adr ? absenderName(adr.pk, profil()) : '');
  // Ein Community-Schlüssel führt zur Community, jeder andere zur Person
  const absenderCommunity = $derived(!!adr && CO_SCHLUESSEL.some((c) => c.hex === adr.pk));
  const absenderNpub = $derived(adr ? npubFuer(adr.pk) : '');
  const bild = $derived(ev ? sichereUrl(tagWert(ev, 'image')) : '');
  const laedt = $derived(!ev && !!adr && (!ansicht || ansicht.stand.art === 'laedt'));
</script>

<div class="lesen">
  <Seite
    titel={ev
      ? tagWert(ev, 'title') || tagWert(ev, 'd')
      : laedt
        ? 'Beitrag'
        : 'Beitrag nicht gefunden'}
    ding="news"
    tun
    zahl={ev ? 'Beitrag' : ''}
    stand={ansicht?.stand}
    erneut={ansicht?.start}
  >
    {#snippet vor()}
      <!-- wie im Prototyp (nw-lesen): Rückweg und Absender über dem Titel -->
      <p class="zurueck"><a href={resolve('/news')}>‹ Alle News</a></p>
      {#if ev}
        <p class="meta">
          <a
            href={absenderCommunity
              ? resolve('/communities/[npub]', { npub: absenderNpub })
              : resolve('/personen/[npub]', { npub: absenderNpub })}>{name || 'Zur Person'}</a
          >
          · {datumLang(newsZeit(ev))}
        </p>
      {/if}
    {/snippet}
    {#if ev}
      <article>
        {#if bild}<img class="kopfbild" src={bild} alt="" />{/if}
        <!-- mdSeite maskiert zuerst und lässt nur http(s)-Adressen durch -->
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html mdSeite(ev.content, finde)}
      </article>
    {:else if laedt}
      <p class="leer">Der Beitrag wird geladen …</p>
    {:else}
      <p class="leer">
        {adr
          ? 'Diesen Beitrag gibt es nicht, oder die Relays antworten gerade nicht.'
          : 'Diese Adresse führt zu keinem Beitrag.'}
      </p>
    {/if}
  </Seite>
</div>

<style>
  /* nw-lesen: Titel und Text in einer Spalte von 760px */
  .lesen :global(h1) {
    max-width: 760px;
    line-height: 1.08;
  }
  .zurueck {
    margin: 0 0 12px;
    padding-top: 6px;
  }
  .zurueck a {
    color: var(--nx-news);
    font-weight: 600;
  }
  .zurueck a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  article {
    max-width: 760px;
    font-size: 17.5px;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }
  .meta {
    margin: 16px 0 20px;
    font-size: 14px;
    font-weight: 600;
    color: var(--nx-news);
  }
  .meta a {
    color: var(--nx-news);
  }
  article :global(a) {
    color: var(--nx-news);
  }
  .meta a:focus-visible,
  article :global(a:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .kopfbild {
    display: block;
    width: 100%;
    max-height: 420px;
    object-fit: cover;
    margin: 0 0 18px;
    border-radius: 14px;
  }
  article :global(img) {
    max-width: 100%;
    height: auto;
    border-radius: 14px;
  }
  .leer {
    color: var(--muted);
  }
</style>
