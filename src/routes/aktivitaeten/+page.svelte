<script>
  // Aktivitäten (index.html: pkLaden, pkAnstossen, pkRender; docs/daten.md, „Subscription für das Protokoll“).
  // Hier liegt die einzige dauerhafte Subscription der App: nur lesend, offen solange die Seite zu sehen ist.
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { combineLatest, timer } from 'rxjs';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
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
    bekannteInhalte,
    brauchbar,
    zeitRelativ
  } from '$lib/communities/aktivitaeten.js';
  import { mitZuschnitt, zuschnittAus } from '$lib/zuschnitt/zuschnitt.js';

  const HUB = CO_SCHLUESSEL.map((c) => c.hex);
  const ansicht = ladeAnsicht('aktivitaeten', aktivitaetFilter(HUB), { relays: PK_RELAYS });
  $effect(() => ansicht.start());

  // Aus dem eventStore: alles, was diese oder andere Ansichten schon geholt haben.
  const events = useTimeline(() => [{ kinds: [...PK_KINDS, 6] }]);
  const defs = useTimeline(() => [{ kinds: [10222] }]);
  const communities = $derived(new Set([...HUB, ...defs().map((ev) => ev.pubkey)]));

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
  const passend = $derived(alle.filter((a) => !c || a.communities.includes(c)));
  const zahlLeise = $derived(passend.filter((a) => a.kind === 7 || a.kind === 31925).length);
  const liste = $derived(
    (leise ? passend : passend.filter((a) => a.kind !== 7 && a.kind !== 31925)).slice(0, 80)
  );
  const kommentare = $derived(liste.filter((a) => a.kind === 1111).length);

  const optionen = $derived(
    [...communities]
      .map((h) => ({ h, n: name(h) }))
      .filter((o) => HUB.includes(o.h) || profile().has(o.h))
      .toSorted((a, b) => a.n.localeCompare(b.n, 'de'))
  );

  /** @param {Event & { currentTarget: HTMLSelectElement }} e */
  function waehle(e) {
    const ziel = mitZuschnitt('/aktivitaeten', e.currentTarget.value);
    goto(resolve(/** @type {'/'} */ (ziel)), {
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
  stand={ansicht.stand}
  erneut={ansicht.start}
  leit="Was gerade geteilt und besprochen wird: Material, Termine, Beiträge und Kommentare aus den Communities. Lesen geht ohne Anmeldung."
>
  <p class="verbindung" role="status">
    {liste.length} Einträge · {kommentare} Kommentare ·
    {verbunden
      ? `verbunden mit ${verbunden} von ${PK_RELAYS.length} Relays`
      : 'keine Live-Verbindung'}
  </p>
  <div class="filter">
    <label>
      Community
      <select value={c || ''} onchange={waehle}>
        <option value="">Alle</option>
        {#if c && !optionen.some((o) => o.h === c)}<option value={c}>{name(c)}</option>{/if}
        {#each optionen as o (o.h)}<option value={o.h}>{o.n}</option>{/each}
      </select>
    </label>
    <button type="button" aria-pressed={leise} onclick={() => (leise = !leise)}>
      {leise
        ? 'Zusagen und Reaktionen ausblenden'
        : `Auch Zusagen und Reaktionen zeigen${zahlLeise ? ` (${zahlLeise})` : ''}`}
    </button>
  </div>

  {#if liste.length}
    <ul class="liste">
      {#each liste as a (a.id)}
        <li class:neu={a.zeit >= start}>
          <span class="zeit">{zeitRelativ(a.zeit)}</span>
          <span class="satz">
            {#each a.teile as t, i (i)}
              <!-- Pfade dieser App; resolve() kennt die Routen der Phase 2 noch nicht, daher der Typ '/' -->
              {#if t.href}<a href={resolve(/** @type {'/'} */ (t.href))}>{t.t}</a>{:else}{t.t}{/if}
            {/each}
            {#if a.zitat}<q>{a.zitat}</q>{/if}
          </span>
        </li>
      {/each}
    </ul>
  {:else if ansicht.stand.art !== 'laedt'}
    <p class="leer">
      {ansicht.stand.art === 'leer'
        ? 'Die Relays antworten gerade nicht.'
        : 'Noch keine Aktivität zu dieser Auswahl.'}
    </p>
  {/if}
</Seite>

<style>
  .verbindung {
    margin: -12px 0 18px;
    font: 500 14px/1.4 var(--font-schmal);
    color: var(--muted);
  }
  .filter {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-bottom: 20px;
  }
  select,
  .filter button {
    min-height: 44px;
    margin-left: 6px;
    padding: 6px 14px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
  }
  .filter button {
    cursor: pointer;
  }
  .filter button[aria-pressed='true'] {
    border-color: var(--nx-communities);
    color: var(--nx-communities);
  }
  select:focus-visible,
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .liste {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .liste li {
    display: grid;
    grid-template-columns: 110px 1fr;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .liste li.neu {
    background: var(--nt-communities);
  }
  .zeit {
    color: var(--muted);
    font-size: 14px;
  }
  .satz a {
    color: var(--nx-communities);
    font-weight: 600;
  }
  q {
    display: block;
    margin-top: 4px;
    white-space: pre-line;
  }
  .leer {
    color: var(--muted);
  }
</style>
