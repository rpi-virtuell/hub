<script>
  // News: längere Beiträge der Redaktion, des Schaufensters und der Hub-Communities (index.html: nwOpen).
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import { NEWS_FILTER, NEWS_RELAYS, communitiesVon, istNews, newsZeit } from '$lib/news/news.js';
  import Seite from '$lib/components/Seite.svelte';
  import BeitragKarte from '$lib/components/BeitragKarte.svelte';

  const ansicht = ladeAnsicht('news', NEWS_FILTER, { relays: NEWS_RELAYS });
  $effect(() => ansicht.start());
  const events = useTimeline(() => NEWS_FILTER);

  const beitraege = $derived(
    events()
      .filter(istNews)
      .toSorted((a, b) => newsZeit(b) - newsZeit(a))
  );
  // Nur Communities, die unter den Beiträgen vorkommen, mit der Zahl ihrer Beiträge (index.html: cFilterListe)
  const communities = $derived(
    [...Map.groupBy(beitraege.flatMap(communitiesVon), (c) => c.id).values()].map((cs) => ({
      ...cs[0],
      n: cs.length
    }))
  );
  let wahl = $state('');
  const zeigt = $derived(
    wahl ? beitraege.filter((ev) => communitiesVon(ev).some((c) => c.id === wahl)) : beitraege
  );
</script>

<Seite
  titel="News"
  ding="news"
  tun
  zahl="{beitraege.length} Beiträge"
  stand={ansicht.stand}
  erneut={ansicht.start}
  leit="Längere Beiträge aus den Instituten und Communities: Berichte, Einblicke und Hintergründe."
>
  {#if communities.length > 1}
    <label class="wahl"
      >Community
      <select bind:value={wahl}>
        <option value="">Alle Communities</option>
        {#each communities as c (c.id)}<option value={c.id}>{c.name} ({c.n})</option>{/each}
      </select>
    </label>
  {/if}
  {#if zeigt.length}
    <div class="raster">
      <!-- wie im Prototyp: die neuesten 30 -->
      {#each zeigt.slice(0, 30) as ev (ev.id)}<BeitragKarte {ev} />{/each}
    </div>
  {:else if ansicht.stand.art === 'laedt'}
    <p class="leer">Die Beiträge werden geladen …</p>
  {:else}
    <p class="leer">Noch keine Beiträge.</p>
  {/if}
</Seite>

<style>
  .wahl {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 16px;
    font-weight: 600;
  }
  select {
    max-width: min(100%, 320px);
    min-height: 44px;
    padding: 9px 14px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-weight: 400;
  }
  select:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
    gap: 20px;
  }
  .leer {
    color: var(--muted);
  }
</style>
