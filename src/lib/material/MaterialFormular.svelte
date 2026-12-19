<script>
  // „Bildungsressource teilen“ in sieben Schritten (index.html: openChooser, openResource), kind 30142.
  // Nach edufeed-app src/lib/components/educational/ResourceFormWizard.svelte (Stand 07fac479e),
  // gekürzt für rpi-virtuell. Gesendet wird nur auf Klick auf „Veröffentlichen“.
  import { resolve } from '$app/paths';
  import { untrack } from 'svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from '$lib/teilen/FormDialog.svelte';
  import Chips from '$lib/teilen/Chips.svelte';
  import Teilen from '$lib/teilen/Teilen.svelte';
  import { useRaum } from '$lib/teilen/raum.svelte.js';
  import { ergebnisText, veroeffentlichen } from '$lib/teilen/teilen.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { tagWert } from '$lib/helpers/tags.js';
  import { vorhandenesMaterial } from './vorhanden.js';
  import {
    ARBEITSFELDER,
    ARTEN,
    BEREICHE,
    BEREICHE_OFFEN,
    FAECHER,
    LIZENZEN,
    lizenzenFuerBearbeitung,
    SCHRITTE,
    STUFEN,
    leeresMaterial,
    materialFelderAus,
    materialPruefen,
    materialVorlage
  } from './vorlage.js';

  // `basis`: Weiterbearbeiten eines Materials; vorausgefüllt, eigenes neues d, isBasedOn auf das Original
  /** @type {{ offen: boolean, raum?: string, raumName?: string, basis?: import('nostr-tools').Event }} */
  let { offen = $bindable(), raum, raumName, basis } = $props();

  const raumH = useRaum(
    () => raum,
    () => raumName
  );
  // Das Formular wird je Öffnen neu gebaut; die Basis wechselt darin nicht
  const start = untrack(() => (basis ? materialFelderAus(basis) : leeresMaterial()));
  const leer = JSON.stringify(start);
  const neuD = untrack(() => (basis ? crypto.randomUUID() : undefined));
  const basisTitel = untrack(() => (basis ? tagWert(basis, 'name') : ''));
  // Weiterbearbeiten: nur Lizenzen, die zur Lizenz des Originals passen (ShareAlike bleibt SA)
  const lizenzen = untrack(() =>
    basis
      ? lizenzenFuerBearbeitung(tagWert(basis, 'license:id') || tagWert(basis, 'license'))
      : LIZENZEN
  );

  let f = $state(start);
  let schritt = $state(1);
  /** @type {string[]} */
  let auswahl = $state([]);
  let fehler = $state('');
  let hinweis = $state('');
  let laeuft = $state(false);
  let meldung = $state('');
  let href = $state('');
  /** d, dessen Ersetzen die Person mit einem zweiten Klick bestätigt hat */
  let ersetzenOk = '';
  const fertig = $derived(!!href);
  const schule = $derived(f.bereich === 'Schule');

  /** @param {string} b */
  function bereichWaehlen(b) {
    if (!BEREICHE_OFFEN.includes(b)) {
      hinweis = `Für ${b} gibt es hier noch keinen Editor.`;
      return;
    }
    hinweis = '';
    if (f.bereich !== b) {
      f.bereich = b;
      f.stufe = b === 'Schule' ? STUFEN[1][0] : ARBEITSFELDER[0];
      if (b === 'Konfi-Arbeit' && !f.tags.includes('konfi')) f.tags = [...f.tags, 'konfi'];
    }
    schritt = 2;
  }

  function weiter() {
    fehler = materialPruefen(f, schritt, lizenzen);
    if (!fehler) schritt += 1;
  }

  async function los() {
    fehler = materialPruefen(f, 7, lizenzen);
    const hex = ich()?.hex;
    if (fehler || !hex) return;
    laeuft = true;
    meldung = '';
    try {
      const vorlage = materialVorlage($state.snapshot(f), {
        pubkey: hex,
        raum: raumH()?.h || undefined,
        d: neuD,
        basis
      });
      const d = tagWert(vorlage, 'd');
      // ein frisches d ersetzt nichts
      const alt = neuD || ersetzenOk === d ? null : await vorhandenesMaterial(hex, d);
      if (alt) {
        ersetzenOk = d;
        meldung = `Du hast diese Adresse am ${datumKurz(alt.created_at)} schon veröffentlicht. Noch einmal auf „Veröffentlichen“ klicken ersetzt den bisherigen Eintrag.`;
        return;
      }
      const r = await veroeffentlichen(vorlage, auswahl);
      meldung = ergebnisText(r, auswahl.length);
      if (r.ok) href = '/material/' + naddrFuer(r.ev);
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }

  /** @param {string[][]} liste @param {string} id */
  const name = (liste, id) => liste.find((x) => x[0] === id)?.[1] ?? id;
</script>

<FormDialog
  bind:offen
  titel="Bildungsressource teilen"
  ding="material"
  geaendert={!fertig && (JSON.stringify(f) !== leer || auswahl.length > 0)}
  {laeuft}
>
  {#snippet children(/** @type {() => void} */ zu)}
    {#if basis}
      <p class="hinweis">Bearbeitung von „{basisTitel}“</p>
    {/if}
    {#if raumH()}
      <p class="hinweis">
        {raumH()?.h
          ? `Erscheint in ${raumH()?.name}.`
          : `Nur Mitglieder veröffentlichen in ${raumH()?.name}; dein Material erscheint ohne die Community.`}
      </p>
    {/if}
    <p class="schritt"><b>Schritt {schritt} von 7: {SCHRITTE[schritt - 1]}</b></p>
    <ol class="leiste" aria-hidden="true">
      {#each SCHRITTE as s, i (s)}
        <li class:fertig={i + 1 < schritt} class:jetzt={i + 1 === schritt}>
          {i + 1 < schritt ? '✓' : i + 1}
        </li>
      {/each}
    </ol>

    {#if schritt === 1}
      <p class="hinweis">Für welchen Bildungsbereich ist dein Lerninhalt?</p>
      <div class="kacheln">
        {#each BEREICHE as b (b)}
          <button
            type="button"
            class="kachel"
            class:ok={BEREICHE_OFFEN.includes(b)}
            onclick={() => bereichWaehlen(b)}
          >
            {b}<small>{BEREICHE_OFFEN.includes(b) ? 'Editor verfügbar' : 'Editor folgt'}</small>
          </button>
        {/each}
      </div>
      {#if hinweis}<p class="hinweis" role="status">{hinweis}</p>{/if}
    {:else if schritt === 2}
      <label class="feld" for="mf-url">Adresse des Materials *</label>
      <input id="mf-url" type="url" placeholder="https://example.org/lesson" bind:value={f.url} />
      <p class="hinweis">
        Das Material selbst liegt an dieser Adresse; hier entstehen die Angaben dazu.
      </p>
    {:else if schritt === 3}
      <label class="feld" for="mf-titel">Titel *</label>
      <input
        id="mf-titel"
        placeholder="z. B. Schöpfung erzählen – Stationen für Klasse 5/6"
        bind:value={f.titel}
      />
      <label class="feld" for="mf-text">Kurzbeschreibung</label>
      <textarea
        id="mf-text"
        placeholder="Worum geht es, wofür eignet sich das Material?"
        bind:value={f.beschreibung}
      ></textarea>
      {#if basis}
        <label class="feld" for="mf-bild">Vorschaubild (Adresse)</label>
        <input id="mf-bild" type="url" placeholder="https://…" bind:value={f.bild} />
      {/if}
    {:else if schritt === 4}
      <p class="hinweis">Bildungsbereich: <b>{f.bereich}</b></p>
      <label class="feld" for="mf-stufe">{schule ? 'Bildungsstufe' : 'Arbeitsfeld'}</label>
      <select id="mf-stufe" bind:value={f.stufe}>
        {#if schule}
          {#each STUFEN as [id, label] (id)}<option value={id}>{label}</option>{/each}
        {:else}
          {#each ARBEITSFELDER as a (a)}<option value={a}>{a}</option>{/each}
        {/if}
      </select>
      <label class="feld" for="mf-fach">Fach / Bezug</label>
      <select id="mf-fach" bind:value={f.fach}>
        {#each FAECHER as [id, label] (id)}<option value={id}>{label}</option>{/each}
      </select>
      <label class="feld" for="mf-art">Materialart</label>
      <select id="mf-art" bind:value={f.art}>
        {#each ARTEN as [id, label] (id)}<option value={id}>{label}</option>{/each}
      </select>
    {:else if schritt === 5}
      <fieldset class="lizenz">
        <legend class="hinweis"
          >Offene Lizenzen machen dein Material im ganzen Netzwerk nutzbar.</legend
        >
        {#if basis && lizenzen.length < LIZENZEN.length}
          <p class="hinweis">
            Das Original steht unter einer Lizenz, die für Bearbeitungen {lizenzen.length === 1
              ? 'dieselbe Lizenz'
              : 'Namensnennung'} verlangt.
          </p>
        {/if}
        {#each lizenzen as l (l.id)}
          <label><input type="radio" bind:group={f.lizenz} value={l.id} /> {l.label}</label>
        {/each}
      </fieldset>
    {:else if schritt === 6}
      <Chips
        bind:werte={f.tags}
        label="Schlagworte"
        platzhalter="z. B. schöpfung"
        praefix="#"
        leer="Noch keine Schlagworte hinzugefügt"
        ding="material"
      />
    {:else}
      <dl class="summe">
        <dt>Bildungsbereich</dt>
        <dd>{f.bereich}</dd>
        <dt>Quelle</dt>
        <dd>{f.url}</dd>
        <dt>Titel</dt>
        <dd>{f.titel}</dd>
        <dt>{schule ? 'Bildungsstufe' : 'Arbeitsfeld'}</dt>
        <dd>{schule ? name(STUFEN, f.stufe) : f.stufe}</dd>
        <dt>Fach / Materialart</dt>
        <dd>{name(FAECHER, f.fach)} · {name(ARTEN, f.art)}</dd>
        <dt>Lizenz</dt>
        <dd>{lizenzen.find((l) => l.id === f.lizenz)?.label}</dd>
        {#if f.bild}<dt>Vorschaubild</dt>
          <dd>{f.bild}</dd>{/if}
        <dt>Schlagworte</dt>
        <dd>{f.tags.map((t) => '#' + t).join(' ') || '–'}</dd>
      </dl>
      <Teilen bind:auswahl ohne={raum} />
    {/if}

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if meldung}
      <p class="ergebnis" role="status">
        {meldung}
        {#if href}<a href={resolve(/** @type {'/'} */ (href))}>Zum Material</a>{/if}
      </p>
    {/if}
    <p class="fuss">
      {#if fertig}
        <Knopf ding="material" onclick={zu}>Schließen</Knopf>
      {:else}
        {#if schritt > 1}
          <Knopf
            variante="leise"
            ding="material"
            disabled={laeuft}
            onclick={() => ((fehler = ''), (schritt -= 1))}>‹ Zurück</Knopf
          >
        {:else}
          <Knopf variante="leise" ding="material" onclick={zu}>Abbrechen</Knopf>
        {/if}
        {#if schritt === 7}
          <Knopf ding="material" disabled={laeuft} onclick={los}
            >{laeuft ? 'Einen Moment …' : 'Veröffentlichen'}</Knopf
          >
        {:else if schritt > 1}
          <Knopf ding="material" onclick={weiter}>Weiter ›</Knopf>
        {/if}
      {/if}
    </p>
  {/snippet}
</FormDialog>

<style>
  .schritt {
    margin: 4px 0;
  }
  .leiste {
    display: flex;
    gap: 6px;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }
  .leiste li {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    border: 1.5px solid var(--n-material);
    color: var(--nx-material);
    font-size: 14px;
  }
  .leiste .fertig,
  .leiste .jetzt {
    background: var(--nx-material);
    border-color: var(--nx-material);
    color: var(--card);
  }
  .kacheln {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 8px;
  }
  .kachel {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 64px;
    padding: 10px 12px;
    border: 1.5px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    color: var(--muted);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .kachel.ok {
    border-color: var(--n-material);
    color: var(--ink);
    font-weight: 600;
  }
  .kachel small {
    font-weight: 400;
    color: var(--muted);
  }
  .lizenz {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .lizenz label {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
  }
  .summe {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 14px;
  }
  .summe dt {
    font-weight: 600;
  }
  .summe dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
