<script>
  // Übersicht der Communities (index.html: cyLaden, cyRender; docs/daten.md, „Verbraucher: Communities (live)“).
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import Seite from '$lib/components/Seite.svelte';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import {
    ART_NAME,
    communityListe,
    labelFilter,
    labelLesen,
    mitgliederZahl
  } from '$lib/communities/art.js';
  import CommunityKachel from '$lib/communities/CommunityKachel.svelte';

  const filters = [
    { kinds: [10222], limit: 100 },
    ...labelFilter(),
    { kinds: [30000], '#d': ['communities'], limit: 300 },
    { kinds: [0], authors: CO_SCHLUESSEL.map((c) => c.hex) }
  ];
  const ansicht = ladeAnsicht('communities', filters);
  $effect(() => ansicht.start());

  const defs = useTimeline(() => [{ kinds: [10222] }]);
  const label = useTimeline(() => [filters[1]]);
  const listen = useTimeline(() => [filters[3]]);

  const roh = $derived(communityListe(defs(), labelLesen(label())));
  const profile = useProfileMap(() => roh.map((c) => c.hex));
  const zahl = $derived(mitgliederZahl(listen()));

  const ARTEN = ['alle', ...Object.keys(ART_NAME)];
  let art = $state('alle');
  let suche = $state('');

  const liste = $derived(
    roh
      .map((c) => ({
        ...c,
        name:
          profile().get(c.hex)?.name ||
          CO_SCHLUESSEL.find((k) => k.hex === c.hex)?.name ||
          npubFuer(c.hex).slice(0, 14) + '…',
        mitglieder: zahl.get(c.hex) || 0
      }))
      .toSorted((a, b) => b.mitglieder - a.mitglieder || a.name.localeCompare(b.name, 'de'))
  );
  const gezeigt = $derived(
    liste.filter(
      (c) =>
        (art === 'alle' || c.arten.includes(art)) &&
        c.name.toLowerCase().includes(suche.trim().toLowerCase())
    )
  );
</script>

<svelte:head><title>Communities · rpi-virtuell</title></svelte:head>

<Seite
  titel="Communities"
  ding="communities"
  zahl="{roh.length} Communities"
  stand={ansicht.stand}
  erneut={ansicht.start}
  leit="Verschaffe dir einen Überblick über religionspädagogische Communities. Suche Verbündete und arbeite mit."
>
  <div class="leiste" role="group" aria-label="Communities filtern">
    {#each ARTEN as a (a)}
      <button type="button" aria-pressed={art === a} onclick={() => (art = a)}>
        {a === 'alle' ? 'Alle' : ART_NAME[a]}
      </button>
    {/each}
    <input
      type="search"
      bind:value={suche}
      placeholder="Community suchen"
      aria-label="Community suchen"
    />
  </div>

  {#if gezeigt.length}
    <div class="raster">
      {#each gezeigt as c (c.hex)}
        <CommunityKachel
          hex={c.hex}
          name={c.name}
          about={profile().get(c.hex)?.about}
          bild={profile().get(c.hex)?.bild}
          arten={c.arten}
          mitglieder={c.mitglieder}
        />
      {/each}
    </div>
  {:else if ansicht.stand.art !== 'laedt'}
    <p class="leer">Keine Community gefunden.</p>
  {/if}
  <p class="hinweis">
    Hier stehen Communities, die das Team als thematisch, institutionell oder projektbezogen
    eingeordnet hat. Weitere erscheinen, sobald sie eingeordnet sind.
  </p>
</Seite>

<style>
  .leiste {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 0 0 22px;
  }
  .leiste button {
    min-height: 44px;
    padding: 6px 16px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 15px;
    cursor: pointer;
  }
  .leiste button[aria-pressed='true'] {
    background: var(--nx-communities);
    border-color: var(--nx-communities);
    color: var(--card);
  }
  .leiste input {
    margin-left: auto;
    min-width: 220px;
    min-height: 44px;
    padding: 7px 16px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    font: inherit;
    font-size: 15px;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: 18px;
  }
  .leer,
  .hinweis {
    color: var(--muted);
  }
  .hinweis {
    margin-top: 28px;
    max-width: 68ch;
  }
</style>
