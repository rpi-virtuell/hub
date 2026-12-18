<script>
  import Beitragen from '$lib/teilen/Beitragen.svelte';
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
  // Nur Communities, die unter den Beiträgen vorkommen
  const communities = $derived([
    ...new Map(beitraege.flatMap(communitiesVon).map((c) => [c.id, c])).values()
  ]);
  let wahl = $state('');
  const zeigt = $derived(
    wahl ? beitraege.filter((ev) => communitiesVon(ev).some((c) => c.id === wahl)) : beitraege
  );
</script>

<Seite
  titel="News"
  ding="news"
  stand={ansicht.stand}
  erneut={ansicht.start}
  leit="Längere Beiträge aus den Instituten und Communities: Berichte, Einblicke und Hintergründe."
>
  <p><Beitragen was="beitrag" /></p>
  {#if communities.length > 1}
    <label class="wahl"
      >Community
      <select bind:value={wahl}>
        <option value="">Alle Communities</option>
        {#each communities as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
      </select>
    </label>
  {/if}
  {#if zeigt.length}
    <div class="raster">
      {#each zeigt as ev (ev.id)}<BeitragKarte {ev} />{/each}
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
    flex-direction: column;
    gap: 4px;
    margin: 0 0 20px;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  select {
    min-height: 44px;
    padding: 9px 10px;
    border: 1px solid var(--line);
    border-radius: 8px;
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
