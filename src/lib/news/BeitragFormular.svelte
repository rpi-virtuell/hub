<script>
  // „Blog-Artikel schreiben“ (index.html: openBlog), kind 30023. Gesendet wird nur auf Klick auf
  // „Artikel veröffentlichen“; vorher wird geprüft, ob es den `d` beim Autor schon gibt.
  import { lastValueFrom, toArray } from 'rxjs';
  import { resolve } from '$app/paths';
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from '$lib/teilen/FormDialog.svelte';
  import Chips from '$lib/teilen/Chips.svelte';
  import Teilen from '$lib/teilen/Teilen.svelte';
  import { useRaum } from '$lib/teilen/raum.svelte.js';
  import { ergebnisText, veroeffentlichen } from '$lib/teilen/teilen.js';
  import { RELAYS } from '$lib/config/relays.js';
  import { fetchEvents } from '$lib/loaders/base.js';
  import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { naddrFuer } from '$lib/helpers/adresse.js';
  import { mdSeite } from '$lib/helpers/markdown.js';
  import { tagWert } from '$lib/helpers/tags.js';
  import {
    beitragPruefen,
    beitragVorlage,
    eindeutigerSlug,
    leererBeitrag,
    slugAus
  } from './vorlage.js';

  /** @type {{ offen: boolean, raum?: string, raumName?: string }} */
  let { offen = $bindable(), raum, raumName } = $props();

  const raumH = useRaum(
    () => raum,
    () => raumName
  );
  const leer = JSON.stringify(leererBeitrag());

  let f = $state(leererBeitrag());
  /** @type {string[]} */
  let auswahl = $state([]);
  /** @type {ReturnType<typeof beitragPruefen>} */
  let fehler = $state({});
  let vorschau = $state(false);
  let laeuft = $state(false);
  let meldung = $state('');
  let href = $state('');
  const fertig = $derived(!!href);

  /** Eigene `d`, die mit dem Slug beginnen: frisch gefragt und aus dem eventStore. @param {string} hex @param {string} slug */
  async function vorhandeneD(hex, slug) {
    // shortcut: fragt nur den genauen Slug; ein schweigendes Relay zählt als „gibt es nicht“.
    await lastValueFrom(
      fetchEvents(RELAYS, [{ kinds: [30023], authors: [hex], '#d': [slug] }]).pipe(toArray())
    );
    return eventStore
      .getByFilters({ kinds: [30023], authors: [hex] })
      .map((ev) => tagWert(ev, 'd'));
  }

  async function los() {
    fehler = beitragPruefen(f);
    if (Object.keys(fehler).length) return;
    const hex = ich()?.hex;
    if (!hex) return;
    laeuft = true;
    meldung = '';
    try {
      const slug = slugAus(f.titel);
      const d = eindeutigerSlug(slug, await vorhandeneD(hex, slug));
      const vorlage = beitragVorlage($state.snapshot(f), {
        d,
        jetzt: Math.floor(Date.now() / 1000),
        raum: raumH()?.h || undefined
      });
      const r = await veroeffentlichen(vorlage, auswahl);
      meldung = ergebnisText(r, auswahl.length);
      if (r.ok) href = '/news/' + naddrFuer(r.ev);
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<FormDialog
  bind:offen
  titel="Blog-Artikel schreiben"
  ding="news"
  geaendert={!fertig && (JSON.stringify(f) !== leer || auswahl.length > 0)}
  {laeuft}
>
  {#snippet children(/** @type {() => void} */ zu)}
    {#if raumH()}
      <p class="hinweis">
        {raumH()?.h
          ? `Erscheint in ${raumH()?.name}.`
          : `Nur Mitglieder veröffentlichen in ${raumH()?.name}; dein Artikel erscheint ohne die Community.`}
      </p>
    {/if}
    <label class="feld" for="bf-titel">Artikeltitel *</label>
    <input id="bf-titel" bind:value={f.titel} aria-invalid={!!fehler.titel} />
    {#if fehler.titel}<p class="fehler" role="alert">{fehler.titel}</p>{/if}

    <label class="feld" for="bf-bild">Titelbild</label>
    <input id="bf-bild" placeholder="https://…" bind:value={f.bild} />
    {#if fehler.bild}<p class="fehler" role="alert">{fehler.bild}</p>{/if}

    <label class="feld" for="bf-sum">Kurze Zusammenfassung (optional)</label>
    <textarea id="bf-sum" bind:value={f.zusammenfassung}></textarea>

    <div class="reihe modus" role="group" aria-label="Ansicht">
      <Knopf variante={vorschau ? 'leise' : 'rand'} ding="news" onclick={() => (vorschau = false)}
        >Schreiben</Knopf
      >
      <Knopf variante={vorschau ? 'rand' : 'leise'} ding="news" onclick={() => (vorschau = true)}
        >Vorschau</Knopf
      >
    </div>
    {#if vorschau}
      <div class="vorschau">
        {#if f.text.trim()}
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- mdSeite maskiert alles -->
          {@html mdSeite(f.text)}
        {:else}
          <p class="hinweis">Noch nichts geschrieben.</p>
        {/if}
      </div>
    {:else}
      <textarea
        class="text"
        aria-label="Artikeltext in Markdown"
        placeholder="Schreibe deinen Artikel in Markdown…"
        bind:value={f.text}
      ></textarea>
    {/if}

    <Chips
      bind:werte={f.tags}
      label="Hashtags"
      platzhalter="Hashtag hinzufügen"
      praefix="#"
      leer="Noch keine Hashtags hinzugefügt"
      ding="news"
    />

    <Teilen bind:auswahl ohne={raum} />

    {#if meldung}
      <p class="ergebnis" role="status">
        {meldung}
        {#if href}<a href={resolve(/** @type {'/'} */ (href))}>Zum Artikel</a>{/if}
      </p>
    {/if}
    <p class="fuss">
      {#if fertig}
        <Knopf ding="news" onclick={zu}>Schließen</Knopf>
      {:else}
        <Knopf variante="leise" ding="news" onclick={zu}>Abbrechen</Knopf>
        <Knopf ding="news" disabled={laeuft} onclick={los}
          >{laeuft ? 'Einen Moment …' : 'Artikel veröffentlichen'}</Knopf
        >
      {/if}
    </p>
  {/snippet}
</FormDialog>

<style>
  .modus {
    margin-top: 16px;
  }
  .text {
    min-height: 220px;
    margin-top: 8px;
  }
  .vorschau {
    min-height: 220px;
    margin-top: 8px;
    padding: 4px 12px;
    border: 1.5px solid var(--line);
    border-radius: 6px;
  }
</style>
