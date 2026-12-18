<script>
  // Aktivitäten (index.html: pkLaden, pkAnstossen, pkRender; docs/daten.md, „Subscription für das Protokoll“).
  // Hier liegt die einzige dauerhafte Subscription der App: nur lesend, offen solange die Seite zu sehen ist.
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { combineLatest, timer } from 'rxjs';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { tagWerte } from '$lib/helpers/tags.js';
  import Seite from '$lib/components/Seite.svelte';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { eventStore, pool } from '$lib/stores/nostr-infrastructure.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import {
    PK_KINDS,
    PK_RELAYS,
    aktivitaeten,
    aktivitaetFilter,
    bekannteCommunities,
    bekannteInhalte,
    brauchbar,
    zeitRelativ
  } from '$lib/communities/aktivitaeten.js';
  import { mitZuschnitt, zuschnittAus } from '$lib/zuschnitt/zuschnitt.js';
  import { labelFilter } from '$lib/communities/art.js';

  const HUB = CO_SCHLUESSEL.map((c) => c.hex);
  const ansicht = ladeAnsicht('aktivitaeten', aktivitaetFilter(HUB), { relays: PK_RELAYS });
  $effect(() => ansicht.start());

  // Aus dem eventStore: alles, was diese oder andere Ansichten schon geholt haben.
  const events = useTimeline(() => [{ kinds: [...PK_KINDS, 6] }]);
  const defs = useTimeline(() => [{ kinds: [10222] }]);
  const label = useTimeline(() => [labelFilter()[0]]);
  const communities = $derived(bekannteCommunities(HUB, defs(), label()));
  /** @type {Map<string, import('nostr-tools').Event>} */
  const jeId = $derived(new Map(events().map((ev) => [ev.id, ev])));

  // Angemeldet: die eigene Folgeliste (kind 3) aus dem eventStore
  const kontakte = useTimeline(() =>
    ich() ? [{ kinds: [3], authors: [ich()?.hex ?? ''] }] : null
  );
  const folge = $derived(ich() ? new Set(kontakte().flatMap((ev) => tagWerte(ev, 'p'))) : null);
  let nurFolge = $state(false);

  const autoren = $derived([...new Set(events().map((ev) => ev.pubkey))].slice(0, 150));
  const profile = useProfileMap(() => [...communities, ...autoren]);
  /** @param {string} hex */
  const name = (hex) =>
    profile().get(hex)?.name ||
    CO_SCHLUESSEL.find((c) => c.hex === hex)?.name ||
    npubFuer(hex).slice(0, 12) + '…';

  const c = $derived(zuschnittAus(page.url.searchParams.get('c')));
  let leise = $state(false);
  const alle = $derived(aktivitaeten(events(), communities, name));
  const passend = $derived(
    alle.filter(
      (a) => (!c || a.communities.includes(c)) && (!nurFolge || !folge || folge.has(a.pk))
    )
  );
  const zahlLeise = $derived(passend.filter((a) => a.kind === 7 || a.kind === 31925).length);
  const liste = $derived(leise ? passend : passend.filter((a) => a.kind !== 7 && a.kind !== 31925));
  const kommentare = $derived(liste.filter((a) => a.kind === 1111));
  // Gespräche als Feed über der Liste (index.html pkRender, ADR-0017): Kommentare je Ziel, dann kurze Beiträge
  const gruppen = $derived([...Map.groupBy(kommentare, (a) => a.bezug?.href ?? '').entries()]);
  const beitraege = $derived(liste.filter((a) => a.kind === 1));
  const rest = $derived(liste.filter((a) => a.kind !== 1111 && a.kind !== 1).slice(0, 80));
  /** @param {string} id @param {number} n */
  const voll = (id, n) =>
    String(jeId.get(id)?.content || '')
      .trim()
      .slice(0, n);

  function folgeWaehlen() {
    if (!ich()) {
      anmeldeDialog.offen = true;
      return;
    }
    nurFolge = true;
  }

  const optionen = $derived(
    [...communities]
      .map((h) => ({ h, n: name(h) }))
      .filter((o) => HUB.includes(o.h) || profile().has(o.h))
      .toSorted((a, b) => a.n.localeCompare(b.n, 'de'))
  );

  /** @param {Event & { currentTarget: HTMLSelectElement }} e */
  function waehle(e) {
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Suchteil
    goto(mitZuschnitt(resolve('/aktivitaeten'), e.currentTarget.value), {
      replaceState: true,
      keepFocus: true,
      noScroll: true
    });
  }

  // Die Subscription: nur neue Events (since = Öffnen der Seite), höchstens fünf Wiederverbindungen
  // mit wachsender Pause; was keinen Eintrag ergeben kann, kommt nicht in den eventStore.
  const start = Math.floor(Date.now() / 1000);
  let verbunden = $state(0);
  /** @type {Map<string, import('nostr-tools').Event>} bekannt, für den Rückruf ohne Reaktivität */
  let bekannt = new Map();
  $effect(() => {
    bekannt = bekannteInhalte(events());
  });
  $effect(() => {
    // shortcut: keine Kappung der Live-Events (PK_MAX im Prototyp); die Subscription endet mit der Seite.
    const sub = pool
      .subscription(PK_RELAYS, [{ kinds: PK_KINDS, since: start }], {
        reconnect: { count: 5, delay: (_, n) => timer(4000 * n) }
      })
      .subscribe((ev) => {
        if (brauchbar(ev, bekannt, communities)) eventStore.add(ev);
      });
    const status = combineLatest(PK_RELAYS.map((u) => pool.relay(u).connected$)).subscribe(
      (an) => (verbunden = an.filter(Boolean).length)
    );
    return () => {
      sub.unsubscribe();
      status.unsubscribe();
    };
  });
</script>

<svelte:head><title>Aktivitäten · rpi-virtuell</title></svelte:head>

<Seite
  titel="Aktivitäten"
  ding="communities"
  tun
  stand={ansicht.stand}
  erneut={ansicht.start}
  zahl="{liste.length} Einträge · {kommentare.length} Kommentare · {verbunden
    ? `verbunden mit ${verbunden} von ${PK_RELAYS.length} Relays`
    : 'keine Live-Verbindung'}"
  leit="Was gerade geteilt und besprochen wird: Material, Termine, Beiträge und Kommentare aus den Communities. Lesen geht ohne Anmeldung."
>
  <label class="wahl">
    Community
    <select value={c || ''} onchange={waehle}>
      <option value="">Alle</option>
      {#if c && !optionen.some((o) => o.h === c)}<option value={c}>{name(c)}</option>{/if}
      {#each optionen as o (o.h)}<option value={o.h}>{o.n}</option>{/each}
    </select>
  </label>
  <div class="filter" role="group" aria-label="Aktivitäten eingrenzen">
    <button type="button" aria-pressed={!nurFolge} onclick={() => (nurFolge = false)}>Alle</button>
    <button type="button" class:grau={!ich()} aria-pressed={nurFolge} onclick={folgeWaehlen}>
      Von Menschen, denen ich folge{#if !ich()}&nbsp;<small>· anmelden</small>{/if}
    </button>
    <button type="button" aria-pressed={leise} onclick={() => (leise = !leise)}>
      {leise
        ? 'Zusagen und Reaktionen ausblenden'
        : `Auch Zusagen und Reaktionen zeigen${zahlLeise ? ` (${zahlLeise})` : ''}`}
    </button>
  </div>

  <section class="eins" aria-label="Aktivitäten">
    {#each gruppen as [href, es] (href)}
      <div class="gruppe">
        {#if es[0].bezug?.href}<a class="ziel" href={resolve(es[0].bezug.href)}>{es[0].bezug.t}</a
          >{/if}
        <ul>
          {#each es as a (a.id)}
            <li class="kommentar">
              <a class="wer" href={resolve(/** @type {'/'} */ (a.teile[0].href ?? '/'))}
                >{a.teile[0].t}</a
              >
              <span class="zeit">{zeitRelativ(a.zeit)}</span>
              <p>{voll(a.id, 1000)}</p>
            </li>
          {/each}
        </ul>
      </div>
    {/each}
    {#if beitraege.length}
      <div class="gruppe">
        <ul>
          {#each beitraege as a (a.id)}
            <li class="kommentar">
              {#if a.bezug}<span class="in">{a.bezug.t}</span>{/if}
              <a class="wer" href={resolve(/** @type {'/'} */ (a.teile[0].href ?? '/'))}
                >{a.teile[0].t}</a
              >
              <span class="zeit">{zeitRelativ(a.zeit)}</span>
              <p>{voll(a.id, 600)}</p>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
    {#if rest.length}
      <ul class="liste">
        {#each rest as a (a.id)}
          <li class:neu={a.zeit >= start}>
            <span class="zeit">{zeitRelativ(a.zeit)}</span>
            <span class="satz">
              {#each a.teile as t, i (i)}
                {#if t.href}<a href={resolve(t.href)}>{t.t}</a>{:else}{t.t}{/if}
              {/each}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if !liste.length}
      <p class="leer">
        {ansicht.stand.art === 'laedt'
          ? 'Die Aktivitäten werden geladen …'
          : ansicht.stand.art === 'leer'
            ? 'Die Relays antworten gerade nicht.'
            : nurFolge
              ? 'Noch keine Aktivität von Menschen, denen du folgst.'
              : 'Noch keine Aktivität zu dieser Auswahl.'}
      </p>
    {/if}
  </section>
</Seite>

<style>
  .wahl {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 18px;
    font-size: 15px;
    font-weight: 600;
    color: var(--x-hub);
  }
  select {
    padding: 6px 14px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
  }
  .filter {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 18px;
  }
  .filter button {
    min-height: 38px;
    padding: 6px 14px;
    border: 1.5px solid var(--n-communities);
    border-radius: 999px;
    background: var(--card);
    color: var(--nx-communities);
    font: inherit;
    font-size: 14.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .filter button[aria-pressed='true'] {
    background: var(--n-communities);
    color: var(--ink);
  }
  .filter button.grau {
    border-color: var(--line);
    background: var(--line);
    color: var(--ink);
  }
  select:focus-visible,
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .eins {
    max-width: 820px;
  }
  .gruppe {
    margin: 0 0 20px;
  }
  .gruppe ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  .ziel {
    font: 600 19px var(--font-schmal);
    color: var(--x-hub);
  }
  .kommentar {
    padding: 8px 0 8px 12px;
    border-left: 3px solid var(--t-hub);
  }
  .kommentar p {
    margin: 4px 0 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .wer,
  .satz a {
    color: var(--x-hub);
    font-weight: 600;
  }
  .in {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--t-hub);
    color: var(--x-hub);
    font-size: 12.5px;
    font-weight: 600;
  }
  .liste {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .liste li {
    display: flex;
    gap: 12px;
    align-items: baseline;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .liste li.neu {
    border-radius: 10px;
    background: var(--t-hub);
  }
  .zeit {
    flex: 0 0 auto;
    min-width: 6.5em;
    color: var(--muted);
    font-size: 13px;
  }
  .leer {
    margin: 0;
    padding: 12px 0;
    color: var(--muted);
    font-size: 15px;
  }
  @media (max-width: 760px) {
    .liste li {
      flex-direction: column;
      gap: 2px;
    }
  }
</style>
