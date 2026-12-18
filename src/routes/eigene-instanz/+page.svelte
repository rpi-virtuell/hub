<script>
  // Eigene Instanz: Zuschnitt wählen und die Schnipsel mitnehmen (index.html: eiRender, kontextprofilAus,
  // shortcodeAus; docs/daten.md, „Zuschnitt“). Zeigt keine Relay-Daten außer den Namen der Communities.
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { RELAYS } from '$lib/config/relays.js';
  import Knopf from '$lib/components/Knopf.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import { useZuschnitt } from '$lib/zuschnitt/zuschnitt.svelte.js';
  import { mitZuschnitt, zuschnittAus } from '$lib/zuschnitt/zuschnitt.js';

  const zuschnitt = useZuschnitt();
  const z = $derived(zuschnitt());

  /** @param {string} pfad aus mitZuschnitt(resolve(…)) */
  const gehe = (pfad) =>
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Suchteil
    goto(pfad, { keepFocus: true, noScroll: true });

  let eingabe = $state('');
  let fehler = $state('');
  /** @param {SubmitEvent} e */
  function uebernehmen(e) {
    e.preventDefault();
    const hex = zuschnittAus(eingabe);
    fehler = hex ? '' : 'Das ist kein gültiger npub oder Schlüssel.';
    if (hex) gehe(mitZuschnitt(resolve('/eigene-instanz'), hex));
  }

  const schnipsel = $derived.by(() => {
    if (!z) return [];
    const kp = JSON.stringify(
      {
        name: 'Sammlung',
        version: 1,
        c: z.npub,
        actions: { 'material.finden': { params: { thema: [], stufe: [], c: z.npub } } },
        sammlung: { community: z.npub, fach: [], stufe: [], lizenz: '', q: [], relays: RELAYS }
      },
      null,
      2
    );
    return [
      {
        titel: 'Link',
        text: 'Diese Seite auf deine Community zugeschnitten; weitergeben genügt.',
        wert: page.url.origin + mitZuschnitt('/', z.hex)
      },
      {
        titel: 'Kontextprofil',
        text: 'Für die Steuerkonsole als eigenständiges Skript (config-src).',
        wert: kp
      },
      {
        titel: 'WordPress-Shortcode',
        text: 'Für deine WordPress-Seite; sie braucht die Plugins amb-nostr, longform-nostr und nostr-calendar.',
        wert: `[amb_nostr_search community="${z.npub}" limit="12" button="Suchen"]`
      },
      {
        titel: 'Eigene App',
        text: 'Ein eigener Auftritt im Look deiner Community läuft als White-Label-Betrieb der App des Datenraums; die Einstellungen beschreibt deren Dokumentation.',
        wert: 'https://git.edufeed.org/edufeed/edufeed-app'
      }
    ];
  });

  // Seiten des Schaufensters, im Rahmen des Orts OER-Community (Prototyp: #oercommunity/<seite>)
  const VEREINBARUNG = [
    {
      p: 'kooperationsvereinbarung',
      titel: 'Kooperationsvereinbarung',
      text: 'Was Community und Datenraum einander zusichern.',
      link: 'Zur Vereinbarung'
    },
    {
      p: 'bedarfe-technik',
      titel: 'Technische Bedarfe',
      text: 'Was deine Community technisch braucht und was der Datenraum bietet.',
      link: 'Zu den Bedarfen'
    }
  ];

  let meldung = $state('');
  /** @param {string} wert */
  async function kopiere(wert) {
    try {
      await navigator.clipboard.writeText(wert);
      meldung = 'Schnipsel kopiert.';
    } catch {
      meldung = 'Kopieren ging nicht; bitte von Hand markieren.';
    }
  }
</script>

<svelte:head><title>Eigene Instanz · rpi-virtuell</title></svelte:head>

<Seite
  titel="Eigene Instanz"
  titelart="schlicht"
  leit="Schneide diese Seite auf deine Community zu, prüfe die Vorschau und nimm den Schnipsel mit auf deine Seite."
>
  <form class="wahl" onsubmit={uebernehmen}>
    <label>
      Community
      <select
        value={z?.hex || ''}
        onchange={(e) => gehe(mitZuschnitt(resolve('/eigene-instanz'), e.currentTarget.value))}
      >
        <option value="">Bitte wählen</option>
        {#if z && !CO_SCHLUESSEL.some((c) => c.hex === z.hex)}
          <option value={z.hex}>{z.name}</option>
        {/if}
        {#each CO_SCHLUESSEL as c (c.hex)}<option value={c.hex}>{c.name}</option>{/each}
      </select>
    </label>
    <label>
      oder npub
      <input bind:value={eingabe} autocomplete="off" spellcheck="false" placeholder="npub1…" />
    </label>
    <Knopf type="submit" variante="rand">Übernehmen</Knopf>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  </form>

  {#if !z}
    <p class="sub">
      Wähle eine Community oder füge einen npub ein; dann erscheinen Vorschau und Schnipsel.
    </p>
  {:else}
    <p class="sub gewaehlt">
      Gewählt: <b>{z.name}</b>. Diese Seite ist darauf zugeschnitten.
      <Knopf href="/eigene-instanz" variante="rand">Zuschnitt aufheben</Knopf>
    </p>
    <h2>Vorschau</h2>
    <div class="vorschau">
      <Knopf href={mitZuschnitt('/', z.hex)}>Startseite im Zuschnitt ansehen ›</Knopf>
    </div>
    <h2>Schnipsel</h2>
    <span class="meldung" role="status">{meldung}</span>
    {#each schnipsel as s, i (s.titel)}
      <section class="schnipsel">
        <h3>{i + 1} · {s.titel}</h3>
        <p>{s.text}</p>
        <pre>{s.wert}</pre>
        <Knopf onclick={() => kopiere(s.wert)}>Kopieren</Knopf>
      </section>
    {/each}
    <h2>Vereinbarung</h2>
    <div class="kacheln">
      {#each VEREINBARUNG as v (v.p)}
        <section class="schnipsel">
          <h3>{v.titel}</h3>
          <p>{v.text}</p>
          <a href="{resolve('/orte/[kennung]', { kennung: 'oer-community' })}?p={v.p}">{v.link} ›</a
          >
        </section>
      {/each}
    </div>
  {/if}
</Seite>

<style>
  /* Wie .ei-wrap im Prototyp: Wahl in einer Zeile, Felder als Pillen, Schnipsel als Karten */
  .wahl {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 18px;
    align-items: center;
    margin: 0 0 20px;
  }
  label {
    display: flex;
    align-items: center;
    gap: 8px;
    width: min(100%, 32em);
    font-size: 15px;
    font-weight: 600;
    color: var(--x-hub);
  }
  select,
  input {
    flex: 1;
    width: 0;
    min-width: 0;
    min-height: 40px;
    padding: 7px 14px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-weight: 400;
  }
  select:focus-visible,
  input:focus-visible,
  .schnipsel a:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: 2px;
  }
  .fehler {
    flex-basis: 100%;
    margin: 0;
    color: var(--nx-news);
  }
  .sub {
    max-width: 62ch;
    margin: 0 0 14px;
    color: var(--muted);
  }
  .gewaehlt {
    max-width: none;
    color: var(--ink);
  }
  .meldung {
    color: var(--muted);
  }
  h2 {
    margin: 26px 0 8px;
    font-size: 22px;
  }
  .vorschau {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 120px;
    padding: 22px 18px;
    border: 1.5px dashed var(--line);
    border-radius: 22px;
    background: var(--t-hub);
  }
  .schnipsel {
    margin: 0 0 14px;
    padding: 14px 18px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--card);
  }
  .schnipsel h3 {
    margin: 0 0 4px;
    font-size: 17px;
  }
  .schnipsel p {
    max-width: 70ch;
    margin: 0 0 8px;
  }
  .schnipsel a {
    font-weight: 600;
    color: var(--x-hub);
  }
  pre {
    margin: 0 0 10px;
    padding: 10px 12px;
    overflow: auto;
    border-radius: 10px;
    background: var(--t-hub);
    color: var(--x-hub);
    font-size: 14px;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .kacheln {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
</style>
