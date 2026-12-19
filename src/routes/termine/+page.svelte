<script>
  // Termine über alle Quellen (Prototyp: v-fortbildungen, kaOpen, kaRender). Filter stehen in der Adresse.
  import { goto, pushState } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import Seite from '$lib/components/Seite.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import TerminAnsicht from '$lib/termine/TerminAnsicht.svelte';
  import {
    COMMUNITIES,
    KAL_RELAYS,
    MERKMALE,
    bevorstehend,
    filterAus,
    filterSuche,
    icsLaden,
    kalenderFilter,
    merkmalWoerter,
    passt
  } from '$lib/termine/kalender.js';

  const jetzt = Math.floor(Date.now() / 1000);
  const filters = kalenderFilter(jetzt);
  const ansicht = ladeAnsicht('termine', filters, { relays: KAL_RELAYS });
  $effect(() => ansicht.start());
  // Aus dem eventStore ohne limit: der Zwischenspeicher kann mehr tragen als eine Antwort.
  const events = useTimeline(() => filters.map(({ limit: _l, ...f }) => f));

  const f = $derived(filterAus(page.url.searchParams));
  let eingabe = $state(page.url.searchParams.get('q') || '');

  const alle = $derived(bevorstehend(events(), jetzt));
  const liste = $derived(alle.filter((e) => passt(e, f)));
  // wie kalStand im Prototyp: Absender aller geladenen Termine, auch der vergangenen
  const quellen = $derived(new Set(events().map((ev) => ev.pubkey)).size);

  const fMonat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
  const fTag = new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  });
  const fZeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
  /** Termine nach Monat. */
  const monate = $derived(
    liste.reduce((acc, e) => {
      const m = fMonat.format(e.t.start * 1000);
      if (acc.at(-1)?.m !== m) acc.push({ m, termine: [e] });
      else acc.at(-1)?.termine.push(e);
      return acc;
    }, /** @type {{ m: string, termine: typeof liste }[]} */ ([]))
  );

  /** @param {Partial<import('$lib/termine/kalender.js').KalFilter>} neu */
  function setze(neu) {
    const qs = filterSuche({ ...f, ...neu });
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Suchteil
    goto(resolve('/termine') + (qs ? '?' + qs : ''), {
      replaceState: true,
      keepFocus: true,
      noScroll: true
    });
  }
  // Ein Termin öffnet sich wie im Prototyp (terminZeigen) als Kasten über der Liste; die Adresse zeigt
  // auf seine eigene Seite, damit Neuladen und Teilen gehen.
  const offenerTermin = $derived(/** @type {{ termin?: string }} */ (page.state).termin);
  /** @param {MouseEvent} e @param {string} naddr */
  function zeige(e, naddr) {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    pushState(resolve('/termine/[naddr]', { naddr }), { termin: naddr });
  }

  let meldung = $state('');
  function teilen() {
    navigator.clipboard.writeText(location.href).then(
      () => (meldung = 'Link mit aktuellem Filter kopiert.'),
      () => (meldung = 'Kopieren ging nicht.')
    );
  }

  /** @param {string[]} liste @param {string} x */
  const mitOhne = (liste, x) => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);
  /** @param {string} m */
  const umschalten = (m) => setze({ merkmal: mitOhne(f.merkmal, m) });
  const communityText = $derived(
    !f.community.length
      ? 'Alle'
      : f.community.length === 1
        ? COMMUNITIES.find((c) => c[0] === f.community[0])?.[1]
        : f.community.length + ' gewählt'
  );
</script>

<Seite
  titel="Termine"
  ding="termine"
  tun
  zahl="{alle.length} Termine · {quellen} {quellen === 1 ? 'Quelle' : 'Quellen'}"
  stand={ansicht.stand}
  erneut={ansicht.start}
  leit="Alle Termine aus dem Netzwerk nebeneinander: die Angebote der Institute mit Anmeldung und Bescheinigung und die offenen Formate der Communities, kostenfrei und online."
>
  <fieldset class="chips">
    <legend>Art</legend>
    {#each [['', 'Alle'], ['institut', 'Institute und Communities'], ['labor', 'Labor']] as [wert, text] (wert)}
      <button
        type="button"
        aria-pressed={f.logik === wert}
        onclick={() => setze({ logik: /** @type {''|'labor'|'institut'} */ (wert) })}>{text}</button
      >
    {/each}
  </fieldset>
  <fieldset class="chips">
    <legend>Merkmale</legend>
    {#each MERKMALE as [wert, text] (wert)}
      <button type="button" aria-pressed={f.merkmal.includes(wert)} onclick={() => umschalten(wert)}
        >{text}</button
      >
    {/each}
  </fieldset>
  <form class="filter" aria-label="Filter" onsubmit={(e) => e.preventDefault()}>
    <!-- 15 Möglichkeiten: als Liste zum Aufklappen statt als Chips -->
    <div class="wahl">
      <span id="communities-titel">Communities</span>
      <details>
        <summary aria-describedby="communities-titel">{communityText}</summary>
        <fieldset aria-labelledby="communities-titel">
          <label class="kreuz"
            ><input
              type="checkbox"
              checked={!f.community.length}
              disabled={!f.community.length}
              onchange={() => setze({ community: [] })}
            />Alle</label
          >
          {#each COMMUNITIES as [wert, text] (wert)}
            <label class="kreuz"
              ><input
                type="checkbox"
                checked={f.community.includes(wert)}
                onchange={() => setze({ community: mitOhne(f.community, wert) })}
              />{text}</label
            >
          {/each}
        </fieldset>
      </details>
    </div>
    <label
      >Suche
      <input
        type="search"
        placeholder="z. B. Bibliolog"
        bind:value={eingabe}
        oninput={() => setze({ q: eingabe.trim() })}
      />
    </label>
  </form>
  <div class="werkzeug">
    <button
      type="button"
      disabled={!liste.length}
      onclick={() =>
        icsLaden(
          liste.map((e) => e.t),
          'termine.ics'
        )}>Alle als .ics</button
    >
    <button type="button" onclick={teilen}>Link teilen</button>
    <span class="meldung" role="status">{meldung}</span>
  </div>

  {#each monate as { m, termine } (m)}
    <h2 class="monat">{m}</h2>
    {#each termine as { ev, t, logik, m: merk } (ev.id)}
      <article>
        <time datetime={new Date(t.start * 1000).toISOString()}
          >{fTag.format(t.start * 1000)}<br />{fZeit.format(t.start * 1000)}{t.ende
            ? '–' + fZeit.format(t.ende * 1000)
            : ''} Uhr</time
        >
        <div>
          <h3>
            <a
              href={resolve('/termine/[naddr]', { naddr: t.naddr })}
              onclick={(e) => zeige(e, t.naddr)}>{t.titel || 'ohne Titel'}</a
            >
          </h3>
          <p class="meta">
            {t.absender}<span class="pille {logik}">{logik === 'labor' ? 'Labor' : 'Institut'}</span
            >
          </p>
          <p class="merk">
            {#each merkmalWoerter(merk) as w (w)}<span>{w}</span>{/each}
          </p>
          <p class="akt">
            <AktionKnopf was="zusagen" ziel={ev} ding="termine" />
            <AktionKnopf was="vielleicht" ziel={ev} ding="termine" />
            <Knopf variante="rand" ding="termine" onclick={() => icsLaden([t], 'termin.ics')}
              >.ics<span class="weg">: {t.titel}</span></Knopf
            >
          </p>
        </div>
      </article>
    {/each}
  {:else}
    {#if ansicht.stand.art !== 'laedt' || alle.length}
      <p>
        {alle.length ? 'Nichts gefunden; Filter lockern.' : 'Gerade keine bevorstehenden Termine.'}
      </p>
    {/if}
  {/each}
</Seite>

{#if offenerTermin}
  {#key offenerTermin}
    <TerminAnsicht naddr={offenerTermin} imDialog onzu={() => history.back()} />
  {/key}
{/if}

<style>
  /* Wie .ka-act im Prototyp: Zusagen und Vielleicht breit mit dem Hinweis darunter, .ics so hoch wie beide */
  .akt {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 8px 0 0;
  }
  .akt :global(.aktion .an) {
    color: inherit;
  }
  .akt :global(.knopf) {
    font-size: 14px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 0 0 14px;
    padding: 0;
    border: 0;
  }
  legend {
    margin-bottom: 6px;
    padding: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  .chips button {
    min-height: 44px;
    padding: 6px 14px;
    border: 2px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    cursor: pointer;
  }
  .chips button[aria-pressed='true'] {
    border-color: var(--n-termine);
    box-shadow: 0 0 0 2px var(--n-termine);
    background: var(--nt-termine);
  }
  .chips button:focus-visible,
  summary:focus-visible,
  .kreuz input:focus-visible,
  input:focus-visible,
  h3 a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .filter {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 14px;
    margin: 0 0 18px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  .wahl {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  details {
    position: relative;
  }
  summary,
  input {
    min-height: 44px;
    padding: 9px 10px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    font: inherit;
    font-weight: 400;
    color: var(--ink);
  }
  summary {
    box-sizing: border-box;
    cursor: pointer;
  }
  details fieldset {
    position: absolute;
    z-index: 5;
    left: 0;
    right: 0;
    max-height: 60vh;
    overflow-y: auto;
    margin: 4px 0 0;
    padding: 6px 10px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
  }
  .kreuz {
    flex-direction: row;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    font-weight: 400;
    color: var(--ink);
  }
  .kreuz input {
    min-height: 0;
    width: 20px;
    height: 20px;
    margin: 0;
    padding: 0;
    accent-color: var(--nx-termine);
  }
  .werkzeug {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 0 0 8px;
  }
  .werkzeug button {
    min-height: 44px;
    padding: 8px 14px;
    border: 0;
    border-radius: 8px;
    background: var(--n-termine);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    cursor: pointer;
  }
  .werkzeug button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
  .werkzeug button:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .meldung {
    font-size: 14px;
    font-weight: 600;
    color: var(--nx-termine);
  }
  .monat {
    margin: 26px 0 6px;
    padding-bottom: 4px;
    border-bottom: 2px solid var(--nt-termine);
    font-size: 20px;
    color: var(--nx-termine);
  }
  article {
    display: grid;
    grid-template-columns: 130px minmax(0, 1fr);
    gap: 4px 16px;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
  }
  time {
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }
  h3 {
    margin: 0 0 4px;
    font-family: var(--font-text);
    font-size: 17px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  h3 a {
    color: var(--nx-termine);
  }
  .meta {
    margin: 0 0 4px;
    font-size: 14px;
    color: var(--muted);
  }
  .pille {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 10px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
  }
  .labor {
    background: var(--pille-labor);
    color: var(--pille-labor-x);
  }
  .institut {
    background: var(--pille-institut);
    color: var(--pille-institut-x);
  }
  .merk {
    margin: 0 0 8px;
    font-size: 13px;
    color: var(--muted);
  }
  .merk span + span::before {
    content: ' · ';
  }
  .weg {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (max-width: 560px) {
    article {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
