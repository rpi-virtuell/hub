<script>
  // „Zur Sammlung hinzufügen“: eigene Sammlungen (kind 30003) als Häkchen, dazu eine neue. Beim Öffnen
  // werden die eigenen Listen frisch gelesen; gesendet wird erst auf „Speichern“.
  import { untrack } from 'svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from '$lib/teilen/FormDialog.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { frischHolen } from '$lib/stores/senden.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import { sammlungenSpeichern } from '$lib/aktionen/sammeln.js';
  import { SAMMLUNG_KIND, sammlungKurz } from './logik.js';
  import { tagWert, tagWerte } from '$lib/helpers/tags.js';
  import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';

  /** @type {{ adr: string, label?: string }} adr: `30142:<pubkey>:<d>` des Materials */
  let { adr, label = 'Zur Sammlung hinzufügen' } = $props();

  const hex = $derived(ich()?.kannSignieren ? ich()?.hex : undefined);
  const listen = useTimeline(() => (hex ? [{ kinds: [SAMMLUNG_KIND], authors: [hex] }] : null));
  // je d einmal: die Timeline liefert neueste zuerst; d ist fremde Eingabe (Schlüssel im each)
  const sammlungen = $derived(
    listen()
      .map(sammlungKurz)
      .filter((s, i, alle) => s.d && alle.findIndex((x) => x.d === s.d) === i)
  );

  let offen = $state(false);
  let geladen = $state(false);
  let laeuft = $state(false);
  let fehler = $state('');
  let meldung = $state('');
  /** Kennungen d, die das Material vor dem Öffnen enthielten */
  let drin = $state.raw(/** @type {string[]} */ ([]));
  let gewaehlt = $state(/** @type {string[]} */ ([]));
  let neu = $state('');

  const geaendert = $derived(
    !!neu.trim() || gewaehlt.length !== drin.length || gewaehlt.some((d) => !drin.includes(d))
  );

  $effect(() => {
    if (offen) untrack(laden);
  });

  async function laden() {
    geladen = false;
    fehler = '';
    meldung = '';
    neu = '';
    try {
      await frischHolen({ kinds: [SAMMLUNG_KIND], authors: [/** @type {string} */ (hex)] });
    } catch {
      fehler = 'Die Relays antworten gerade nicht; deine Sammlungen lassen sich nicht lesen.';
      return;
    }
    // Häkchen aus den frisch gelesenen Listen, direkt aus dem Store (die Timeline folgt erst nach)
    drin = [
      ...new Set(
        [
          ...eventStore.getByFilters({
            kinds: [SAMMLUNG_KIND],
            authors: [/** @type {string} */ (hex)]
          })
        ]
          .filter((ev) => tagWerte(ev, 'a').includes(adr))
          .map((ev) => tagWert(ev, 'd'))
      )
    ];
    gewaehlt = [...drin];
    geladen = true;
  }

  /** @param {() => void} zu */
  async function speichern(zu) {
    laeuft = true;
    fehler = '';
    try {
      const m = await sammlungenSpeichern(adr, {
        hinzu: gewaehlt.filter((d) => !drin.includes(d)),
        weg: drin.filter((d) => !gewaehlt.includes(d)),
        neu
      });
      meldung = m.filter(Boolean).join(' ');
      drin = [...gewaehlt];
      neu = '';
      zu();
    } catch (e) {
      fehler = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<span class="aktion">
  {#if hex}
    <Knopf variante="rand" ding="material" onclick={() => (offen = true)}>{label}</Knopf>
  {:else}
    <Knopf variante="rand" ding="material" disabled>{label}</Knopf>
    <small
      >geht nach der <button type="button" class="an" onclick={() => (anmeldeDialog.offen = true)}
        >Anmeldung</button
      ></small
    >
  {/if}
  {#if meldung && !offen}<small class="meldung" role="status">{meldung}</small>{/if}
</span>

{#if offen}
  <FormDialog bind:offen titel="Zur Sammlung hinzufügen" ding="material" {geaendert} {laeuft}>
    {#snippet children(/** @type {() => void} */ zu)}
      {#if !geladen && !fehler}
        <p class="hinweis">Lade deine Sammlungen …</p>
      {:else if geladen}
        {#if sammlungen.length}
          <fieldset>
            <legend class="feld">Deine Sammlungen</legend>
            <ul class="wahl">
              {#each sammlungen as s (s.d)}
                <li>
                  <label
                    ><input type="checkbox" value={s.d} bind:group={gewaehlt} />
                    {s.titel} <small>· {s.zahl} Einträge</small></label
                  >
                </li>
              {/each}
            </ul>
          </fieldset>
        {:else}
          <p class="hinweis">Du hast noch keine Sammlung.</p>
        {/if}
        <label class="feld" for="neue-sammlung">Neue Sammlung …</label>
        <input
          id="neue-sammlung"
          placeholder="Titel der Sammlung"
          maxlength="120"
          bind:value={neu}
        />
        <p class="hinweis">Sammlungen sind öffentlich und stehen unter deinem Schlüssel.</p>
      {/if}
      {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
      <p class="fuss">
        <Knopf variante="leise" ding="material" onclick={zu}>Abbrechen</Knopf>
        <Knopf
          ding="material"
          disabled={!geladen || !geaendert || laeuft}
          onclick={() => speichern(zu)}>{laeuft ? 'Einen Moment …' : 'Speichern'}</Knopf
        >
      </p>
    {/snippet}
  </FormDialog>
{/if}

<style>
  .aktion {
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }
  small {
    font-size: 12.5px;
    color: var(--muted);
  }
  .meldung {
    max-width: 32ch;
    color: var(--ink);
  }
  .an {
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .wahl {
    max-height: 260px;
    overflow: auto;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .wahl label {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
  }
  .wahl input {
    width: 20px;
    height: 20px;
  }
</style>
