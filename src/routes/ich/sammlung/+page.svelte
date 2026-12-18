<script>
  // Material nach Fach und Stufe (früher „Sammlung“): Filter über die Materialien, drei Ausgänge (docs/daten.md „Verbraucher: Sammlung“;
  // index.html: saOpen, saRender). Nur lesen; speichern kommt mit der Anmeldung.
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import { communityFilter, coEintraege, zielFilter } from '$lib/loaders/community.js';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { ambWerte, materialAus } from '$lib/helpers/amb.js';
  import {
    abfrageAus,
    kontextprofilAus,
    materialAdresse,
    sammlungFilter,
    sammlungPasst,
    sammlungQuery,
    shortcodeAus
  } from '$lib/material/sammlung.js';
  import Seite from '$lib/components/Seite.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import MaterialKarte from '$lib/components/MaterialKarte.svelte';

  /** @typedef {import('$lib/material/sammlung.js').Filter} Filter */
  const POOL = { kinds: [30142], limit: 500 };
  const SCHRITT = 60;

  const f = $derived(sammlungFilter(page.url.searchParams));
  /** @param {Partial<Filter>} neu */
  function setze(neu) {
    const qs = sammlungQuery({ ...f, ...neu });
    zahl = SCHRITT;
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- der Pfad kommt aus resolve(), nur der Filter hängt dran
    goto(resolve('/ich/sammlung') + (qs ? '?' + qs : ''), {
      replaceState: true,
      keepFocus: true,
      noScroll: true
    });
  }
  // Das Suchfeld hält seinen eigenen Text, sonst fielen beim Tippen die Leerzeichen weg
  let suche = $state(page.url.searchParams.get('q') || '');

  // Als eigene Werte, damit Tippen in der Suche die Abfragen nicht neu anstößt
  const c = $derived(f.c);
  const hex = $derived(CO_SCHLUESSEL.find((k) => k.id === c)?.hex ?? null);

  // Die eine Abfrage: Materialien und, bei gewählter Community, ihre Filter
  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    const a = hex
      ? ladeAnsicht(`sammlung:${c}`, [POOL, ...communityFilter(hex)])
      : ladeAnsicht('sammlung', [POOL]);
    ansicht = a;
    a.start();
  });

  const materialien = useTimeline(() => [{ kinds: [30142] }]);
  const coEvents = useTimeline(() => (hex ? communityFilter(hex) : null));
  const geteilt = $derived(hex ? coEintraege(coEvents(), hex).filter((e) => e.kind === 30142) : []);
  const geteiltSet = $derived(hex ? new Set(geteilt.map((e) => e.adr)) : null);
  const fehlend = $derived.by(() => {
    if (!geteilt.length) return [];
    const da = new Set(materialien().flatMap((ev) => [materialAdresse(ev), 'e:' + ev.id]));
    return geteilt.filter((e) => !da.has(e.adr));
  });

  // Geteilte Materialien außerhalb der Pool-Liste einmal je Community nachladen, eine gebündelte Abfrage
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- Merkliste, nichts zeigt sie an
  const aufgeloest = new Set();
  let nachladen = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    if (!hex || !ansicht || ansicht.stand.art === 'laedt') return;
    if (aufgeloest.has(c) || !fehlend.length) return;
    aufgeloest.add(c);
    const a = ladeAnsicht(`sammlung:aufloesen:${c}`, zielFilter(fehlend));
    nachladen = a;
    a.start();
  });
  const nichtAuffindbar = $derived(
    hex && nachladen && nachladen.stand.art !== 'laedt' ? fehlend.length : 0
  );

  const alle = $derived(
    materialien()
      .map((ev) => ({ ev, datum: materialAus(ev).datum }))
      .toSorted((a, b) => b.datum - a.datum)
  );
  const treffer = $derived(alle.filter((x) => sammlungPasst(x.ev, f, geteiltSet)));
  let zahl = $state(SCHRITT);

  /** Bezeichnungen eines Felds aus allen Materialien, alphabetisch; Gewähltes bleibt sichtbar. */
  function begriffe(/** @type {string} */ feld, /** @type {string[]} */ gewaehlt) {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- wird nur neu gebildet
    const m = new Map();
    for (const { ev } of alle)
      for (const w of ambWerte(ev, feld))
        if (!m.has(w.label.toLowerCase())) m.set(w.label.toLowerCase(), w);
    for (const g of gewaehlt)
      if (!m.has(g.toLowerCase())) m.set(g.toLowerCase(), { id: '', label: g });
    return [...m.values()].sort((a, b) => a.label.localeCompare(b.label, 'de'));
  }
  const faecher = $derived(begriffe('about', f.fach));
  const stufen = $derived(begriffe('educationalLevel', f.stufe));
  const kennung = (/** @type {typeof faecher} */ liste, /** @type {string|undefined} */ name) =>
    (name && liste.find((w) => w.label.toLowerCase() === name.toLowerCase())?.id) || '';

  const shortcode = $derived(
    shortcodeAus({
      ...f,
      fachId: kennung(faecher, f.fach[0]),
      stufeId: kennung(stufen, f.stufe[0])
    })
  );
  const kontextprofil = $derived(kontextprofilAus(f));
  const abfrage = $derived(abfrageAus(f));

  const LIZENZ = /** @type {const} */ ([
    ['', 'alle', 'Alle'],
    ['offen', 'offen', 'Offen'],
    ['geschuetzt', 'geschuetzt', 'Geschützt'],
    ['unbekannt', 'unbekannt', 'Unbekannt']
  ]);

  let einbetten = $state(false);
  let abonnieren = $state(false);
  let meldung = $state('');
  /** @param {string} text @param {string} ok */
  function kopiere(text, ok) {
    navigator.clipboard.writeText(text).then(
      () => (meldung = ok),
      () => (meldung = 'Kopieren ging nicht.')
    );
  }
</script>

<Seite
  titel="Material nach Fach und Stufe"
  ding="material"
  titelart="farbig"
  stand={ansicht?.stand}
  erneut={ansicht?.start}
  zahl={alle.length
    ? `${treffer.length} von ${alle.length} Materialien${nichtAuffindbar ? ` · ${nichtAuffindbar} geteilt, aber nicht auffindbar` : ''}`
    : ''}
  leit="Stelle dir aus den Materialien der Communities eine Auswahl zusammen und nimm sie mit auf deine Seite."
>
  <form class="filter" aria-label="Filter" onsubmit={(e) => e.preventDefault()}>
    <label
      >Community
      <select value={f.c} onchange={(e) => setze({ c: e.currentTarget.value })}>
        <option value="">Alle Communities</option>
        {#each CO_SCHLUESSEL as k (k.id)}<option value={k.id}>{k.name}</option>{/each}
      </select>
    </label>
    <label
      >Fach
      <select
        value={f.fach[0] ?? ''}
        onchange={(e) => setze({ fach: e.currentTarget.value ? [e.currentTarget.value] : [] })}
      >
        <option value="">Alle Fächer</option>
        {#each faecher as w (w.label)}<option value={w.label}>{w.label}</option>{/each}
      </select>
    </label>
    <label
      >Stufe
      <select
        value={f.stufe[0] ?? ''}
        onchange={(e) => setze({ stufe: e.currentTarget.value ? [e.currentTarget.value] : [] })}
      >
        <option value="">Alle Stufen</option>
        {#each stufen as w (w.label)}<option value={w.label}>{w.label}</option>{/each}
      </select>
    </label>
    <label
      >Suche
      <input
        type="search"
        placeholder="z.B. Frieden"
        bind:value={suche}
        oninput={() => setze({ q: suche.split(/\s+/).filter(Boolean) })}
      />
    </label>
  </form>
  <fieldset class="lizenz">
    <legend>Lizenz</legend>
    {#each LIZENZ as [wert, klasse, text] (klasse)}
      <button
        type="button"
        class={klasse}
        aria-pressed={f.lizenz === wert}
        onclick={() => setze({ lizenz: wert })}>{text}</button
      >
    {/each}
  </fieldset>

  <div class="aus">
    <Knopf ding="material" onclick={() => kopiere(location.href, 'Adresse kopiert.')}>Teilen</Knopf>
    <Knopf ding="material" onclick={() => (einbetten = true)}>Einbetten</Knopf>
    <Knopf ding="material" onclick={() => (abonnieren = true)}>Abonnieren</Knopf>
  </div>
  <p class="meldung" role="status">{meldung}</p>
  <details class="box" bind:open={einbetten}>
    <summary>Einbetten</summary>
    <p>WordPress (Plugin amb_nostr):</p>
    <pre>{shortcode}</pre>
    <Knopf ding="material" onclick={() => kopiere(shortcode, 'Schnipsel kopiert.')}
      >Schnipsel kopieren</Knopf
    >
    <p>Kontextprofil (JSON) für die Steuerkonsole:</p>
    <pre>{kontextprofil}</pre>
    <Knopf ding="material" onclick={() => kopiere(kontextprofil, 'Kontextprofil kopiert.')}
      >Kontextprofil kopieren</Knopf
    >
  </details>
  <details class="box" bind:open={abonnieren}>
    <summary>Abonnieren</summary>
    <p>
      Der Nostr-Filter, in jeder Nostr-App als Abfrage nutzbar. Fach, Stufe und Lizenz prüft diese
      Seite selbst; im Filter stehen Community und Suchbegriffe.
    </p>
    <pre>{abfrage}</pre>
    <Knopf ding="material" onclick={() => kopiere(abfrage, 'Filter kopiert.')}
      >Filter kopieren</Knopf
    >
    <p>
      <AktionKnopf
        was="sammlung"
        ziel={{ f, adressen: treffer.map((x) => materialAdresse(x.ev)) }}
        ding="material"
      />
    </p>
    <p>Ein Feed zu einem beliebigen Filter braucht einen Server; hier gibt es keinen.</p>
  </details>

  {#if treffer.length}
    <div class="liste">
      {#each treffer.slice(0, zahl) as x (x.ev.id)}<MaterialKarte ev={x.ev} schlicht />{/each}
    </div>
    {#if treffer.length > zahl}
      <p>
        <Knopf variante="rand" ding="material" onclick={() => (zahl += SCHRITT)}
          >Mehr zeigen ({treffer.length - zahl} weitere)</Knopf
        >
      </p>
    {/if}
  {:else if !alle.length && (!ansicht || ansicht.stand.art === 'laedt')}
    <p class="leer">Materialien werden geladen …</p>
  {:else if !alle.length}
    <p class="leer">Gerade keine Verbindung zu den Relays.</p>
  {:else}
    <p class="leer">Nichts gefunden; Filter lockern.</p>
  {/if}
</Seite>

<style>
  .filter {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 14px;
    margin: 0 0 20px;
  }
  label,
  legend {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  select,
  input {
    min-height: 44px;
    padding: 9px 10px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-weight: 400;
  }
  select:focus-visible,
  input:focus-visible,
  .lizenz button:focus-visible,
  summary:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .lizenz {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 0 0 20px;
    padding: 0;
    border: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 6px;
  }
  .lizenz button {
    min-height: 36px;
    padding: 6px 14px;
    border: 2px solid transparent;
    border-radius: 999px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .offen {
    background: var(--lic-offen);
    color: var(--lic-offen-x);
  }
  .geschuetzt {
    background: var(--lic-geschuetzt);
    color: var(--lic-geschuetzt-x);
  }
  .unbekannt {
    background: var(--lic-unbekannt);
    color: var(--lic-unbekannt-x);
  }
  .alle {
    background: var(--card);
    color: var(--ink);
    border-color: var(--line) !important;
  }
  .lizenz button[aria-pressed='true'] {
    border-color: var(--n-material) !important;
    box-shadow: 0 0 0 2px var(--n-material);
  }
  .aus {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .meldung {
    min-height: 1.5em;
    margin: 6px 0;
    color: var(--nx-material);
    font-weight: 600;
  }
  .box {
    margin: 0 0 14px;
    padding: 14px 18px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
  }
  summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--nx-material);
  }
  .box pre {
    margin: 8px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--paper);
    font-size: 13px;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .box p {
    margin: 8px 0;
    font-size: 14px;
    color: var(--muted);
  }
  .leer {
    color: var(--muted);
  }
  .liste {
    display: grid;
    /* 300 statt 320 wie im Prototyp: neben der Blume ist die Spalte schmaler, so bleiben es drei Karten */
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
</style>
