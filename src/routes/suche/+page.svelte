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
  import { profilAus } from '$lib/helpers/profil.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import SucheBlume from '$lib/suche/SucheBlume.svelte';
  import { sucheLesen, sucheSuchteil, suchwort } from '$lib/suche/adresse.js';
  import * as gf from '$lib/suche/gefuege.js';

  /** @typedef {import('$lib/suche/gefuege.js').Ent} Ent */

  const ansicht = ladeAnsicht('suche', gf.sucheFilter());
  $effect(() => ansicht.start());

  const events = useTimeline(() => gf.sucheLeseFilter());
  const profilEvents = useTimeline(() => [{ kinds: [0] }]);
  const profile = $derived(
    new Map(
      profilEvents()
        .map((ev) => /** @type {const} */ ([ev.pubkey, profilAus(ev)]))
        .filter((x) => x[1] !== null)
        .map((x) => /** @type {[string, import('$lib/helpers/profil.js').Profil]} */ (x))
    )
  );
  const quellen = $derived(gf.quellenAus(events()));
  const g = $derived(gf.bzBauen(quellen));
  /** @type {import('$lib/suche/gefuege.js').Kontext} */
  const k = $derived({
    g,
    profile,
    personenListe: new Set(quellen.personenListe),
    jetzt: Math.floor(Date.now() / 1000)
  });

  // Eine abhängige Profilabfrage nach der ersten Antwort (bzLaden).
  let profilGefragt = false;
  $effect(() => {
    if (profilGefragt || ansicht.stand.art === 'laedt' || !events().length) return;
    profilGefragt = true;
    const fehlt = untrack(() => gf.profilFehlend(quellen, new Set(profile.keys())));
    if (fehlt.length)
      ladeAnsicht('suche:profile', [{ kinds: [0], authors: fehlt, limit: 150 }]).start();
  });

  // Adresse: die Auswahl, sonst das Suchwort. Das Feld folgt der Adresse nur, wenn sie ein anderes Wort nennt.
  const adresse = $derived(sucheLesen(page.url.searchParams));
  let eingabe = $state(suchwort(page.url.searchParams.get('q')));
  $effect(() => {
    const q = adresse.q;
    if (page.url.searchParams.has('q') && untrack(() => suchwort(eingabe)) !== q) eingabe = q;
  });
  const q = $derived(suchwort(eingabe).toLowerCase());
  const wahl = $derived(adresse.wahl ? g.ents.get(adresse.wahl) || null : null);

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

  const trefferListe = $derived(wahl ? [] : gf.treffer(k, q));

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
      name: gf.name(k, e),
      note: note || gf.kurzangabe(k, e),
      bild: bild(e),
      tag: d?.getDate(),
      monat: d ? MONATE[d.getMonth()] : undefined
    };
  }

  const blaetter = $derived(
    gf.BLAETTER.map((blatt) => {
      const l = gf.blattListe(k, blatt, { wahl, q });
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
        leer:
          l.art === 'treffer'
            ? 'Hier kein Treffer.'
            : !wahl
              ? ansicht.stand.art === 'laedt'
                ? 'Wird geladen …'
                : 'Keine Einträge.'
              : l.art === 'aehnlich'
                ? `Keine ähnlich Verbundenen in ${titel}.`
                : `Keine Verbindung zu „${nm}“.`,
        zeilen: l.zeilen.map((z) => zeile(z.e, z.note))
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

<Seite titel="Vernetzte Suche" stand={ansicht.stand} erneut={ansicht.start}>
  <p class="sub">
    Im Kelch liegt, was du gewählt hast. Die Blätter ringsum zeigen, womit es verbunden ist. Tippe
    einen Eintrag an, um ihn in den Kelch zu holen, oder suche im Feld über der Blume.
  </p>
  {#if ansicht.stand.art !== 'laedt' && g.ents.size}
    <p class="zahlen">{sichtbare} Einträge · {kanten} Kanten · ohne Rollenprüfung</p>
  {/if}

  {#if weg.length}
    <nav class="weg" aria-label="Bisheriger Weg">
      <span class="lbl">Weg:</span>
      {#each weg as id, i (i)}
        {@const e = g.ents.get(id)}
        {#if e}
          {#if i}<span aria-hidden="true">›</span>{/if}
          <button
            type="button"
            class="chip"
            style:--c="var(--n-{gf.BLATT_DING[gf.blattVon(e)]})"
            aria-current={i === weg.length - 1 && id === adresse.wahl ? 'true' : undefined}
            onclick={() => {
              if (i === weg.length - 1 && id === adresse.wahl) return;
              weg = weg.slice(0, i);
              geheZu({ q: eingabe, wahl: id }, false);
            }}><i></i>{gf.name(k, e)}</button
          >
        {/if}
      {/each}
    </nav>
  {/if}
  <p class="sr" role="status">{meldung}</p>

  <div class="such">
    <label class="sr" for="suche-feld">Im ganzen Netzwerk suchen</label>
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
    <span class="treffer" role="status">
      {#if !wahl && q.length >= 2}
        {trefferListe.length
          ? `${trefferListe.length} Treffer in den Blättern. Die Eingabetaste wählt den ersten.`
          : 'Kein Treffer. Versuch ein anderes Wort.'}
      {/if}
    </span>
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

<style>
  .sub {
    max-width: 72ch;
    margin: 0 0 8px;
    color: var(--muted);
  }
  .zahlen {
    margin: 0 0 12px;
    font: 500 14px var(--font-schmal);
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
    margin: 0 0 12px;
    font-size: 14px;
    color: var(--muted);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 220px;
    padding: 3px 10px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .chip i {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--c);
  }
  .chip[aria-current] {
    border-color: var(--c);
    font-weight: 600;
  }
  .such {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    margin: 0 0 18px;
  }
  .such input {
    flex: 1 1 320px;
    max-width: 560px;
    padding: 12px 18px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 17px;
  }
  .such input:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: 2px;
  }
  .treffer {
    font-size: 14px;
    color: var(--muted);
  }
  .aufheben {
    border: 0;
    background: none;
    font: 600 15px var(--font-text);
    color: var(--x-hub);
    cursor: pointer;
  }
</style>
