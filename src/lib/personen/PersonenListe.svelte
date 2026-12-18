<script>
  // Alle Personen aus dem Beziehungsgefüge (index.html: peRender, peFiltern): Suchfeld, Auswahl „Community“, Karten.
  import PersonKarte from '$lib/components/PersonKarte.svelte';
  import { communityWahl, name, personenAus } from '$lib/suche/gefuege.js';

  /**
   * @type {{
   *   k: import('$lib/suche/gefuege.js').Kontext,
   *   laedt: boolean,
   *   kontakt?: boolean,
   *   an?: string | null
   * }}
   */
  let { k, laedt, kontakt = false, an = null } = $props();

  const alle = $derived(personenAus(k));
  const cListe = $derived(communityWahl(k, alle));
  let wort = $state('');
  let wahl = $state('');
  const q = $derived(wort.trim().toLowerCase());
  const gezeigt = $derived(
    alle.filter(
      (x) =>
        (!q || x.p.name.toLowerCase().includes(q)) && (!wahl || x.comms.some((c) => c.id === wahl))
    )
  );
</script>

{#if alle.length}
  <p class="suche">
    <label for="peFilter">Person suchen</label>
    <input type="search" id="peFilter" autocomplete="off" placeholder="Name" bind:value={wort} />
    {#if cListe.length}
      <label class="c-filter"
        >Community
        <select bind:value={wahl}>
          <option value="">Alle Communities</option>
          {#each cListe as [id, n, z] (id)}<option value={id}>{n} ({z})</option>{/each}
        </select>
      </label>
    {/if}
  </p>
  <div class="liste" class:kontakt>
    {#each gezeigt as { p, comms } (p.pk)}
      <PersonKarte
        profil={p}
        communities={comms.map((c) => name(k, c))}
        {kontakt}
        gewaehlt={kontakt && p.pk === an}
      />
    {/each}
  </div>
  {#if !gezeigt.length}<p class="satz">Niemand passt zu dieser Auswahl.</p>{/if}
{:else if laedt}
  <p class="satz">Die Personen werden geladen …</p>
{:else}
  <p class="satz">Noch keine Personen mit Profil und Verbindung.</p>
{/if}

<style>
  .suche {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0 0 16px;
  }
  label {
    font-weight: 600;
  }
  .c-filter {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    max-width: 100%;
    margin-left: auto;
  }
  input,
  select {
    font: inherit;
    font-weight: 400;
    color: var(--ink);
    background: var(--card);
    border: 1.5px solid var(--line);
    border-radius: 999px;
    padding: 9px 14px;
    min-height: 44px;
  }
  input {
    min-width: min(100%, 280px);
  }
  select {
    min-width: 0;
    max-width: min(100%, 320px);
  }
  input:focus-visible,
  select:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .liste {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
    margin: 0 0 12px;
  }
  .liste.kontakt {
    grid-template-columns: 1fr;
    max-height: 70vh;
    overflow: auto;
    padding: 3px 6px 3px 3px;
    gap: 8px;
  }
  .satz {
    margin: 0 0 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
</style>
