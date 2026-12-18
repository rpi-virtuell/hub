<script>
  import { unique } from '$lib/helpers/unique.js';
  import Karte from './Karte.svelte';

  /**
   * @type {{
   *   profil: import('$lib/helpers/profil.js').Profil,
   *   communities?: string[]
   * }}
   */
  let { profil, communities = [] } = $props();
  const kuerzel = $derived(
    profil.name
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
  let bildFehlt = $state(false);
</script>

<Karte href="/personen/{profil.npub}" ding="personen">
  <div class="kopf">
    <span class="av" aria-hidden="true">
      {kuerzel}
      {#if profil.bild && !bildFehlt}
        <img src={profil.bild} alt="" loading="lazy" onerror={() => (bildFehlt = true)} />
      {/if}
    </span>
    <b>{profil.name}</b>
  </div>
  {#if profil.about}<p class="text">{profil.about}</p>{/if}
  {#if communities.length}
    <p class="chips">
      {#each unique(communities) as c (c)}<span>{c}</span>{/each}
    </p>
  {/if}
</Karte>

<style>
  .kopf {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .av {
    position: relative;
    flex: 0 0 56px;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    overflow: hidden;
    display: grid;
    place-items: center;
    background: var(--nt-personen);
    color: var(--nx-personen);
    font-weight: 700;
    font-size: 19px;
  }
  .av img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chips span {
    border-radius: 999px;
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-personen);
    color: var(--nx-personen);
  }
</style>
