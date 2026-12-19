<script>
  // „Mit Communities teilen (optional)“ (ADR-0003; index.html: communityPicker). Nach edufeed-app
  // src/lib/components/shared/CommunityShare.svelte (Stand 07fac479e), gekürzt für rpi-virtuell.
  // Angeboten: nur die Communities, in denen die Person mitmacht (eigene und Mitgliedsliste).
  import { resolve } from '$app/paths';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { useEigene } from '$lib/aktionen/eigene.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { unique } from '$lib/helpers/unique.js';
  import { engagiert, mitgliedIn, suchform } from './teilen.js';

  /** @type {{ auswahl?: string[], ohne?: string, legende?: string, hinweis?: string }} */
  let {
    auswahl = $bindable([]),
    ohne = '',
    legende = 'Mit Communities teilen (optional)',
    hinweis = 'Geteilt wird einmal für alle gewählten Communities, nachdem dein Eintrag angenommen ist.'
  } = $props();

  const eigene = useEigene();
  const mitglied = $derived(mitgliedIn(eigene(), ich()?.hex));
  // Definitionen (kind 10222): die Relays der Communities braucht das Senden, die eigene macht zur Community
  const gesucht = $derived(unique([ich()?.hex ?? '', ...mitglied]).filter(Boolean));
  const defs = useTimeline(() => (gesucht.length ? [{ kinds: [10222], authors: gesucht }] : null));
  $effect(() => {
    if (gesucht.length)
      ladeAnsicht('teilen:' + gesucht.join(','), [
        { kinds: [10222], authors: gesucht, limit: gesucht.length }
      ]).start();
  });
  const hexe = $derived(engagiert(eigene(), ich()?.hex, defs()).filter((h) => h !== ohne));
  const profile = useProfileMap(() => hexe);

  /** @param {string} hex */
  const name = (hex) =>
    CO_SCHLUESSEL.find((c) => c.hex === hex)?.name ||
    profile().get(hex)?.name ||
    npubFuer(hex).slice(0, 14) + '…';

  let suche = $state('');
  const sichtbar = $derived(
    suche.trim() ? hexe.filter((h) => suchform(name(h)).includes(suchform(suche))) : hexe
  );
  const gewaehlt = $derived(unique(auswahl).filter((h) => hexe.includes(h)));
  const id = $props.id();
</script>

<fieldset class="teilen">
  <legend>{legende}</legend>
  {#if !hexe.length}
    <p class="hinweis">
      Du bist noch in keiner Community. <a href={resolve('/communities')}>Communities finden ›</a>
    </p>
  {:else}
    <p class="hinweis">{hinweis}</p>
    {#if gewaehlt.length}
      <ul class="chips" aria-label="Gewählt">
        {#each gewaehlt as hex (hex)}
          <li>
            {name(hex)}<button
              type="button"
              aria-label="{name(hex)} abwählen"
              onclick={() => (auswahl = auswahl.filter((x) => x !== hex))}>✕</button
            >
          </li>
        {/each}
      </ul>
    {/if}
    {#if hexe.length > 6}
      <label class="feld" for="{id}-suche">Communities durchsuchen</label>
      <input id="{id}-suche" type="search" placeholder="Name …" bind:value={suche} />
    {/if}
    <ul class="liste">
      {#each sichtbar as hex (hex)}
        {@const bild = profile().get(hex)?.bild}
        <li>
          <label>
            <input type="checkbox" value={hex} bind:group={auswahl} />
            <span class="av" aria-hidden="true"
              >{name(hex).slice(0, 1).toUpperCase()}{#if bild}<img
                  src={bild}
                  alt=""
                  loading="lazy"
                  onerror={(e) => /** @type {HTMLImageElement} */ (e.currentTarget).remove()}
                />{/if}</span
            >
            <span class="name">{name(hex)}</span>
          </label>
        </li>
      {:else}
        <li class="hinweis">Keine Community passt zu „{suche}“.</li>
      {/each}
    </ul>
  {/if}
</fieldset>

<style>
  .teilen {
    margin: 18px 0 0;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 8px;
  }
  legend {
    font-weight: 600;
  }
  .hinweis a {
    color: var(--nx-communities);
    font-weight: 600;
  }
  .liste {
    max-height: 240px;
    overflow: auto;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .liste li + li {
    border-top: 1px solid var(--line);
  }
  .liste .hinweis {
    padding: 8px 10px;
  }
  .liste label {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
    padding: 0 10px;
    cursor: pointer;
  }
  input[type='checkbox'] {
    width: 18px;
    height: 18px;
    margin: 0;
  }
  .av {
    position: relative;
    flex: 0 0 24px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    overflow: hidden;
    display: grid;
    place-items: center;
    background: var(--nt-communities);
    color: var(--nx-communities);
    font-size: 12px;
    font-weight: 700;
  }
  .av img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
