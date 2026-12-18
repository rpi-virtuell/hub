<script>
  // „Mit Communities teilen (optional)“ (ADR-0003; index.html: communityPicker). Nach edufeed-app
  // src/lib/components/shared/CommunityShare.svelte (Stand 07fac479e), gekürzt für rpi-virtuell.
  // Angeboten: die Hub-Communities und die eigenen; teilen dürfen nur Mitglieder.
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { useEigene } from '$lib/aktionen/eigene.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap } from '$lib/stores/timeline.svelte.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { unique } from '$lib/helpers/unique.js';
  import { mitgliedIn } from './teilen.js';

  /** @type {{ auswahl?: string[], ohne?: string}} */
  let { auswahl = $bindable([]), ohne = '' } = $props();

  const eigene = useEigene();
  const mitglied = $derived(mitgliedIn(eigene(), ich()?.hex));
  const hexe = $derived(
    unique([...CO_SCHLUESSEL.filter((c) => !c.eigene).map((c) => c.hex), ...mitglied]).filter(
      (h) => h !== ohne
    )
  );
  const profile = useProfileMap(() => hexe);
  // Die Relays der Communities (r-Tags ihres kind 10222) braucht das Senden
  $effect(() => {
    if (hexe.length)
      ladeAnsicht('teilen:' + hexe.join(','), [
        { kinds: [10222], authors: hexe, limit: hexe.length }
      ]).start();
  });

  /** @param {string} hex */
  const name = (hex) =>
    CO_SCHLUESSEL.find((c) => c.hex === hex)?.name ||
    profile().get(hex)?.name ||
    npubFuer(hex).slice(0, 14) + '…';

  /** @param {boolean} alle */
  const alle = (alle) => (auswahl = alle ? hexe.filter((h) => mitglied.includes(h)) : []);
</script>

<fieldset class="teilen">
  <legend>Mit Communities teilen (optional)</legend>
  <p class="hinweis">
    Geteilt wird einmal für alle gewählten Communities, nachdem dein Eintrag angenommen ist.
  </p>
  <p class="werkzeug">
    <button type="button" onclick={() => alle(true)}>Alle auswählen</button>
    <button type="button" onclick={() => alle(false)}>Alle abwählen</button>
  </p>
  <ul>
    {#each hexe as hex (hex)}
      {@const darf = mitglied.includes(hex)}
      <li class:aus={!darf}>
        <label>
          <input type="checkbox" value={hex} disabled={!darf} bind:group={auswahl} />
          <span>{name(hex)}</span>
          <small>{darf ? (auswahl.includes(hex) ? '(wird geteilt)' : '') : 'Nur Mitglieder'}</small>
        </label>
      </li>
    {/each}
  </ul>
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
  .hinweis,
  small {
    color: var(--muted);
  }
  .werkzeug {
    display: flex;
    gap: 10px;
  }
  .werkzeug button {
    min-height: 36px;
    padding: 0 10px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }
  ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  label {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
  }
  .aus {
    opacity: 0.6;
  }
</style>
