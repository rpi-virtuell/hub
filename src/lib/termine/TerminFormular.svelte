<script>
  // „Neue Veranstaltung erstellen“ (index.html: openEvent). Nach edufeed-app
  // src/lib/components/calendar/CalendarEventModal.svelte (Stand 07fac479e), gekürzt für rpi-virtuell.
  // Kein Datum als Vorgabe; gesendet wird nur auf Klick auf „Veranstaltung veröffentlichen“.
  import { resolve } from '$app/paths';
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from '$lib/teilen/FormDialog.svelte';
  import Chips from '$lib/teilen/Chips.svelte';
  import Teilen from '$lib/teilen/Teilen.svelte';
  import { useRaum } from '$lib/teilen/raum.svelte.js';
  import { ergebnisText, veroeffentlichen } from '$lib/teilen/teilen.js';
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import { leererTermin, terminPruefen, terminVorlage } from './vorlage.js';

  /** @type {{ offen: boolean, raum?: string, raumName?: string }} */
  let { offen = $bindable(), raum, raumName } = $props();

  const raumH = useRaum(
    () => raum,
    () => raumName
  );
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const leer = JSON.stringify(leererTermin());

  let f = $state(leererTermin());
  /** @type {string[]} */
  let auswahl = $state([]);
  /** @type {ReturnType<typeof terminPruefen>} */
  let fehler = $state({});
  let laeuft = $state(false);
  let meldung = $state('');
  let href = $state('');
  const fertig = $derived(!!href);

  async function los() {
    fehler = terminPruefen(f);
    if (Object.keys(fehler).length) return;
    laeuft = true;
    meldung = '';
    try {
      const vorlage = terminVorlage($state.snapshot(f), {
        d: crypto.randomUUID(),
        tz,
        raum: raumH()?.h || undefined
      });
      const r = await veroeffentlichen(vorlage, auswahl);
      meldung = ergebnisText(r, auswahl.length);
      if (r.ok) href = '/termine/' + naddrFuer(r.ev);
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<FormDialog
  bind:offen
  titel="Neue Veranstaltung erstellen"
  ding="termine"
  geaendert={!fertig && (JSON.stringify(f) !== leer || auswahl.length > 0)}
  {laeuft}
>
  {#snippet children(/** @type {() => void} */ zu)}
    {#if raumH()}
      <p class="hinweis">
        {raumH()?.h
          ? `Erscheint in ${raumH()?.name}.`
          : `Nur Mitglieder veröffentlichen in ${raumH()?.name}; dein Termin erscheint ohne die Community.`}
      </p>
    {/if}
    <fieldset class="art" disabled={fertig}>
      <legend class="feld">Veranstaltungstyp</legend>
      <label
        ><input type="radio" bind:group={f.ganztags} value={true} /> Ganztägige Veranstaltung</label
      >
      <label
        ><input type="radio" bind:group={f.ganztags} value={false} /> Zeitgebundene Veranstaltung</label
      >
    </fieldset>

    <label class="feld" for="tf-titel">Veranstaltungstitel *</label>
    <input
      id="tf-titel"
      placeholder="Veranstaltungstitel eingeben"
      bind:value={f.titel}
      aria-invalid={!!fehler.titel}
    />
    {#if fehler.titel}<p class="fehler" role="alert">{fehler.titel}</p>{/if}

    <label class="feld" for="tf-text">Beschreibung</label>
    <textarea
      id="tf-text"
      placeholder="Veranstaltungsbeschreibung eingeben"
      bind:value={f.beschreibung}
    ></textarea>

    <span class="feld">Beginn *</span>
    <div class="reihe">
      <input type="date" aria-label="Startdatum" bind:value={f.startDatum} />
      {#if !f.ganztags}<input type="time" aria-label="Startzeit" bind:value={f.startZeit} />{/if}
    </div>
    {#if fehler.start}<p class="fehler" role="alert">{fehler.start}</p>{/if}

    <span class="feld">Ende</span>
    <div class="reihe">
      <input type="date" aria-label="Enddatum" bind:value={f.endDatum} />
      {#if !f.ganztags}<input type="time" aria-label="Endzeit" bind:value={f.endZeit} />{/if}
    </div>
    {#if fehler.ende}<p class="fehler" role="alert">{fehler.ende}</p>{/if}
    {#if !f.ganztags}<p class="hinweis">Zeitzone: {tz}</p>{/if}

    <label class="feld" for="tf-ort">Ort oder Online-Link</label>
    <input id="tf-ort" placeholder="z. B. Berlin, Deutschland oder https://…" bind:value={f.ort} />

    <label class="feld" for="tf-bild">Veranstaltungsbild-URL</label>
    <input id="tf-bild" placeholder="https://…" bind:value={f.bild} />
    {#if fehler.bild}<p class="fehler" role="alert">{fehler.bild}</p>{/if}

    <Chips
      bind:werte={f.links}
      label="Referenz-Links (optional)"
      platzhalter="https://example.com/event-info"
      leer="Noch keine Links hinzugefügt"
      pruefen={sichereUrl}
      ding="termine"
    />
    <p class="hinweis">Der erste Link wird als Veranstaltungsseite hervorgehoben.</p>
    <Chips
      bind:werte={f.tags}
      label="Hashtags (optional)"
      platzhalter="z. B. fortbildung"
      praefix="#"
      leer="Noch keine Hashtags hinzugefügt"
      ding="termine"
    />

    <Teilen bind:auswahl ohne={raum} />

    {#if meldung}
      <p class="ergebnis" role="status">
        {meldung}
        {#if href}<a href={resolve(/** @type {'/'} */ (href))}>Zum Termin</a>{/if}
      </p>
    {/if}
    <p class="fuss">
      {#if fertig}
        <Knopf ding="termine" onclick={zu}>Schließen</Knopf>
      {:else}
        <Knopf variante="leise" ding="termine" onclick={zu}>Abbrechen</Knopf>
        <Knopf ding="termine" disabled={laeuft} onclick={los}
          >{laeuft ? 'Einen Moment …' : 'Veranstaltung veröffentlichen'}</Knopf
        >
      {/if}
    </p>
  {/snippet}
</FormDialog>

<style>
  .art {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .art label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    margin-right: 16px;
  }
</style>
