<script>
  // Vernetzte Suche (ADR-0012, ADR-0019, ADR-0020; docs/daten.md „Verbraucher: Ökosystem“): Suchfeld, Weg und die
  // Blume mit Kelch über dem Beziehungsgefüge. Eine gebündelte Abfrage plus eine abhängige Profilabfrage; was andere
  // Ansichten schon in den eventStore gebracht haben, zählt mit. `?wahl=` und `?q=` stehen in der Adresse.
  import { untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Seite from '$lib/components/Seite.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import { istHex64 } from '$lib/helpers/tags.js';
  import SucheBlume from '$lib/suche/SucheBlume.svelte';
  import { sucheLesen, sucheSuchteil, suchwort } from '$lib/suche/adresse.js';
  import * as gf from '$lib/suche/gefuege.js';
  import { useGefuege } from '$lib/suche/gefuege.svelte.js';
  import { restKnopf, restSatz, suchWort } from '$lib/suche/wortsuche.js';
  import { useWortsuche } from '$lib/suche/wortsuche.svelte.js';

  /** @typedef {import('$lib/suche/gefuege.js').Ent} Ent */

  const gef = useGefuege();
  const ansicht = gef.ansicht;
  const profile = $derived(gef.profile);
  const g = $derived(gef.g);
  const k = $derived(gef.k);

  // Adresse: die Auswahl, sonst das Suchwort. Das Feld folgt der Adresse nur, wenn sie ein anderes Wort nennt.
  const adresse = $derived(sucheLesen(page.url.searchParams));
  let eingabe = $state(suchwort(page.url.searchParams.get('q')));
  $effect(() => {
    const q = adresse.q;
    if (page.url.searchParams.has('q') && untrack(() => suchwort(eingabe)) !== q) eingabe = q;
  });
  const q = $derived(suchWort(eingabe));
  const wahl = $derived(adresse.wahl ? g.ents.get(adresse.wahl) || null : null);

  // Wortsuche beim Material-Relay: ihre Treffer passen immer (gf.passt), der Knopf holt die weniger passenden.
  const wortsuche = useWortsuche(() => q);
  const kq = $derived({ ...k, fund: wortsuche.fund });
  const knopf = $derived(restKnopf(q, wortsuche.fund, !!wahl));

  /** @param {{ q?: string, wahl?: string }} s @param {boolean} ersetzen */
  const geheZu = (s, ersetzen) =>
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- aufgelöster Pfad plus Suchteil
    goto(resolve('/suche') + sucheSuchteil(s), {
      replaceState: ersetzen,
      keepFocus: true,
      noScroll: true
    });

  /** Wer tippt, sucht neu: die Auswahl weicht den Treffern; sonst schreibt die Adresse das Wort mit, ohne Verlauf. */
  function tippen() {
    if (adresse.wahl && q.length >= 2) geheZu({ q: eingabe }, false);
    else geheZu({ q: eingabe, wahl: adresse.wahl }, true);
  }
  /** Den gewählten noch einmal wählen hebt auf. @param {string} id */
  const waehle = (id) => geheZu({ q: eingabe, wahl: id === adresse.wahl ? '' : id }, false);

  // Weg: die letzten sieben Stationen, nur in dieser Sitzung der Seite.
  /** @type {string[]} */
  let weg = $state([]);
  $effect(() => {
    const id = adresse.wahl;
    untrack(() => {
      if (id && weg[weg.length - 1] !== id) weg = [...weg, id].slice(-7);
    });
  });

  const trefferListe = $derived(wahl ? [] : gf.treffer(kq, q));

  const MONATE = [
    'JAN',
    'FEB',
    'MÄR',
    'APR',
    'MAI',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OKT',
    'NOV',
    'DEZ'
  ];
  /** @param {Ent} e */
  function bild(e) {
    if (e.typ === 'person' || e.typ === 'community') return profile.get(e.pk)?.bild || '';
    const b = e.ev?.tags.find((t) => t[0] === 'image')?.[1];
    return typeof b === 'string' && /^https?:\/\//i.test(b) ? b : '';
  }
  /** @param {Ent} e @param {string} [note] */
  function zeile(e, note) {
    const d = e.typ === 'event' && e.start ? new Date(e.start * 1000) : null;
    return {
      id: e.id,
      typ: e.typ,
      name: gf.name(k, e),
      note: note || gf.kurzangabe(k, e),
      bild: bild(e),
      tag: d?.getDate(),
      monat: d ? MONATE[d.getMonth()] : undefined
    };
  }

  // Filter im Materialblatt: gilt für die Sitzung der Seite, nicht in der Adresse (wie im Prototyp).
  let matF = $state({ stufen: '', arten: '' });

  const blaetter = $derived(
    gf.BLAETTER.map((blatt) => {
      const roh = gf.blattListe(kq, blatt, { wahl, q });
      const mf = blatt === 'material' ? gf.matFiltern(roh.zeilen, matF) : null;
      const l = mf ? { ...roh, zeilen: mf.zeilen } : roh;
      const aktiv = !!(mf && (mf.gilt.stufen || mf.gilt.arten));
      const titel = gf.BLATT_NAME[blatt];
      const nm = wahl ? gf.name(k, wahl) : '';
      return {
        blatt,
        titel,
        ding: gf.BLATT_DING[blatt],
        hinweis:
          l.art === 'treffer'
            ? `Treffer zu „${suchwort(eingabe)}“`
            : !wahl
              ? blatt === 'person' || blatt === 'community'
                ? 'Am stärksten vernetzt zuerst'
                : blatt === 'event'
                  ? 'Nächste Termine zuerst'
                  : 'Neueste zuerst'
              : l.art === 'aehnlich'
                ? `Direkt oder über Gemeinsames verbunden mit „${nm}“`
                : `Verbunden mit „${nm}“`,
        leer: aktiv
          ? 'Kein Material mit diesem Filter.'
          : l.art === 'treffer'
            ? 'Hier kein Treffer.'
            : !wahl
              ? ansicht.stand.art === 'laedt'
                ? 'Wird geladen …'
                : 'Keine Einträge.'
              : l.art === 'aehnlich'
                ? `Keine ähnlich Verbundenen in ${titel}.`
                : `Keine Verbindung zu „${nm}“.`,
        zeilen: l.zeilen.map((z) => zeile(z.e, z.note)),
        filter:
          mf && (mf.alle > 8 || aktiv)
            ? {
                aktiv,
                alle: mf.alle,
                felder: /** @type {const} */ ([
                  ['stufen', 'Stufe'],
                  ['arten', 'Art']
                ])
                  .filter(([f]) => mf.wahl[f].length >= 2 || mf.gilt[f])
                  .map(([f, wort]) => ({ k: f, wort, wert: mf.gilt[f], werte: mf.wahl[f] })),
                /** @param {string} f @param {string} wert */
                setze: (f, wert) => (matF = { ...matF, [f]: wert })
              }
            : undefined
      };
    })
  );

  const sichtbare = $derived([...g.ents.values()].filter((e) => gf.sichtbar(k, e)).length);
  const kelch = $derived.by(() => {
    if (!wahl) return { ding: /** @type {''} */ (''), anzahl: sichtbare };
    const pfad = gf.appPfad(wahl);
    return {
      ding: gf.BLATT_DING[gf.blattVon(wahl)],
      art: `${gf.BLATT_NAME[gf.blattVon(wahl)]} · ${gf.kurzangabe(k, wahl)}`,
      name: gf.name(k, wahl),
      marke: wahl.typ === 'event' ? undefined : zeile(wahl),
      satz: gf.satz(k, wahl) || gf.zahlen(k, wahl).join(' · ') || 'Noch keine Verbindungen',
      href: pfad ? resolve(pfad) : ''
    };
  });
  const kanten = $derived([...g.kanten.values()].reduce((a, s) => a + s.size, 0) / 2);
  const meldung = $derived(
    wahl
      ? `Gewählt: ${gf.BLATT_NAME[gf.blattVon(wahl)]} „${gf.name(k, wahl)}“. Verbunden: ${gf.zahlen(k, wahl, true).join(', ')}.`
      : ''
  );
</script>

<svelte:head><title>Vernetzte Suche · rpi-virtuell</title></svelte:head>

<svelte:window
  onkeydown={(e) => {
    if (e.key !== 'Escape' || !adresse.wahl || document.querySelector('dialog[open]')) return;
    const t = /** @type {HTMLElement} */ (e.target);
    if (t instanceof HTMLInputElement && t.value) return;
    waehle(adresse.wahl);
  }}
/>

<div class="oz">
  <Seite
    titel="Vernetzte Suche"
    stand={ansicht.stand}
    erneut={ansicht.start}
    zahl={g.ents.size ? `${sichtbare} Einträge · ${kanten} Kanten · ohne Rollenprüfung` : ''}
  >
    <p class="sub">
      Im Kelch liegt, was du gewählt hast. Die Blätter ringsum zeigen, womit es verbunden ist. Tippe
      einen Eintrag an, um ihn in den Kelch zu holen, oder suche im Feld über der Blume.
    </p>

    <!-- Platz für den Weg, auch solange er leer ist (wie .bl-trail) -->
    <nav class="weg" aria-label="Bisheriger Weg">
      {#if weg.length}
        <span class="lbl">Weg:</span>
        {#each weg as id, i (i)}
          {@const e = g.ents.get(id)}
          {#if e}
            {#if i}<span class="sep" aria-hidden="true">›</span>{/if}
            <button
              type="button"
              class="chip"
              title={gf.name(k, e)}
              style:--c="var(--n-{gf.BLATT_DING[gf.blattVon(e)]})"
              style:--x="var(--nx-{gf.BLATT_DING[gf.blattVon(e)]})"
              style:--t="var(--nt-{gf.BLATT_DING[gf.blattVon(e)]})"
              aria-current={i === weg.length - 1 && id === adresse.wahl ? 'true' : undefined}
              onclick={() => {
                if (i === weg.length - 1 && id === adresse.wahl) return;
                weg = weg.slice(0, i);
                geheZu({ q: eingabe, wahl: id }, false);
              }}><i></i><span>{gf.name(k, e)}</span></button
            >
          {/if}
        {/each}
      {/if}
    </nav>
    <p class="meldung" role="status">{meldung}</p>

    <div class="such">
      <div class="feld">
        <label class="sr" for="suche-feld">Im ganzen Netzwerk suchen</label>
        <svg viewBox="0 0 24 24" aria-hidden="true"
          ><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg
        >
        <input
          id="suche-feld"
          type="search"
          autocomplete="off"
          maxlength="200"
          placeholder="Name, Titel oder Thema …"
          bind:value={eingabe}
          oninput={tippen}
          onkeydown={(e) => {
            if (e.key === 'Enter' && q.length >= 2 && trefferListe.length) {
              e.preventDefault();
              const id = trefferListe[0].id;
              eingabe = '';
              geheZu({ wahl: id }, false);
            }
          }}
        />
      </div>
      <span class="treffer" role="status">
        {#if !wahl && q.length >= 2}
          {trefferListe.length
            ? `${trefferListe.length} Treffer in den Blättern. Die Eingabetaste wählt den ersten.`
            : 'Kein Treffer. Versuch ein anderes Wort.'}{restSatz(q, wortsuche.fund)}
        {/if}
      </span>
      {#if knopf.zeigen}
        <button type="button" class="rest" disabled={knopf.laeuft} onclick={wortsuche.rest}
          >{knopf.text}</button
        >
      {/if}
      {#if wahl}
        <button type="button" class="aufheben" onclick={() => waehle(adresse.wahl)}
          >Auswahl aufheben ✕</button
        >
      {/if}
    </div>

    <SucheBlume {blaetter} {kelch} onwaehle={waehle}>
      {#snippet aktion()}
        {#if wahl}
          {#key wahl.id}
            {@const ding = gf.BLATT_DING[gf.blattVon(wahl)]}
            {#if wahl.typ === 'person' && istHex64(wahl.pk)}
              <AktionKnopf was="folgen" ziel={wahl.pk} name={gf.name(k, wahl)} {ding} />
            {:else if wahl.typ === 'community' && istHex64(wahl.pk)}
              <AktionKnopf was="beitreten" ziel={wahl.pk} name={gf.name(k, wahl)} {ding} />
            {:else if wahl.typ === 'event' && wahl.ev}
              <AktionKnopf was="zusagen" ziel={wahl.ev} {ding} />
              <AktionKnopf was="vielleicht" ziel={wahl.ev} {ding} />
            {:else if wahl.typ === 'material' && wahl.ev}
              <AktionKnopf was="gefaellt" ziel={wahl.ev} {ding} />
            {/if}
          {/key}
        {/if}
      {/snippet}
    </SucheBlume>
  </Seite>
</div>

<style>
  /* Wie .oz-wrap im Prototyp: breitere Spalte, Titel schmal und dunkel (nur diese Ansicht) */
  .oz :global(.spalte) {
    max-width: 1180px;
  }
  .oz :global(.spalte > header h1) {
    margin: 10px 0 8px;
    font: 600 46px/1 var(--font-schmal);
    color: var(--ink);
  }
  @media (max-width: 640px) {
    .oz :global(.spalte > header h1) {
      font-size: 38px;
    }
  }
  .oz :global(.spalte > header) {
    margin-bottom: 0;
  }
  .sub {
    max-width: 62ch;
    margin: 0 0 14px;
    color: var(--muted);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .weg {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    margin: 0 0 4px;
  }
  .meldung {
    margin: 0 0 12px;
    font-size: 14px;
    color: var(--x-hub);
  }
  .meldung:empty {
    display: none;
  }
  .lbl {
    margin-right: 2px;
    font-size: 13px;
    color: var(--muted);
  }
  .sep {
    font-weight: 700;
    color: var(--muted);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 230px;
    padding: 3px 11px 3px 9px;
    border: 1.5px solid transparent;
    border-radius: 999px;
    background: var(--t);
    color: var(--x);
    font: inherit;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .chip span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip i {
    flex: 0 0 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--c);
  }
  .chip[aria-current] {
    border-color: var(--c);
    cursor: default;
  }
  .chip:focus-visible,
  .aufheben:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: -2px;
  }
  .such {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    margin: 0 0 12px;
  }
  .feld {
    position: relative;
    flex: 1 1 260px;
    max-width: 420px;
  }
  .feld svg {
    position: absolute;
    top: 50%;
    left: 12px;
    width: 18px;
    height: 18px;
    transform: translateY(-50%);
    fill: none;
    stroke: var(--x-hub);
    stroke-width: 2.2;
    stroke-linecap: round;
    pointer-events: none;
  }
  .feld input {
    width: 100%;
    padding: 8px 14px 8px 38px;
    border: 2px solid color-mix(in srgb, var(--x-hub) 35%, transparent);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 15.5px;
  }
  .feld input:focus {
    border-color: var(--c-hub);
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-hub) 18%, transparent);
  }
  .treffer {
    font-size: 14px;
    color: var(--muted);
  }
  .rest {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 14px;
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }
  .rest:disabled {
    color: var(--muted);
    text-decoration: none;
    cursor: default;
  }
  .rest:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: 2px;
  }
  .aufheben {
    margin-left: auto;
    padding: 2px 11px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
  }
  .aufheben:hover {
    border-color: var(--c-hub);
  }
</style>
