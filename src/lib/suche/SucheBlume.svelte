<script>
  // Blume der vernetzten Suche (ADR-0012, ADR-0019, ADR-0020; index.html: ozBuehne, ozBlatt, ozKelch): fünf eiförmige
  // Blätter um den Kelch. Ein Blatt zeigt höchstens 60 Zeilen, „Alle ›“ die ganze Liste mit eigenem Filter.
  // Unter 760 px stehen Kelch und Blätter untereinander. Nur Props und Ereignisse, kein Router, kein Store.
  import Dialog from '$lib/components/Dialog.svelte';
  import { G, WINKEL, blattForm } from './form.js';

  /**
   * @typedef {'material'|'termine'|'news'|'communities'|'personen'} Ding
   * @typedef {{ typ: 'person'|'community'|'material'|'event', name: string, bild?: string, tag?: number, monat?: string }} Marke
   * @typedef {Marke & { id: string, note: string }} Zeile
   * @typedef {{ k: string, wort: string, wert: string, werte: [string, number][] }} Feld
   * @typedef {{ felder: Feld[], aktiv: boolean, alle: number, setze: (k: string, wert: string) => void }} BlattFilter
   * @typedef {{ blatt: keyof typeof WINKEL, titel: string, ding: Ding, hinweis: string, leer: string, zeilen: Zeile[], filter?: BlattFilter }} BlattDaten
   * @typedef {{ ding: Ding | '', art?: string, name?: string, marke?: Marke, satz?: string, href?: string, anzahl?: number }} Kelch
   */

  /**
   * `aktion`: was man mit dem Gewählten tun kann; kommt von der Seite, damit die Blume ohne Store bleibt.
   * @type {{ blaetter: BlattDaten[], kelch: Kelch, onwaehle: (id: string) => void, aktion?: import('svelte').Snippet }}
   */
  let { blaetter, kelch, onwaehle, aktion } = $props();

  const MAX = 60;
  const formen = Object.fromEntries(Object.entries(WINKEL).map(([k, w]) => [k, blattForm(w)]));
  const hoehe = Math.ceil(Math.max(...Object.values(formen).map((f) => f.y + f.h)) + 14);

  let breite = $state(0);
  const schmal = $derived(breite > 0 && breite < 760);
  const mass = $derived(Math.min(1, breite / G.breite));

  let alle = $state(/** @type {BlattDaten | null} */ (null));
  let alleOffen = $state(false);
  let filter = $state('');
  const alleZeilen = $derived(
    alle
      ? alle.zeilen.filter((z) => !filter || z.name.toLowerCase().includes(filter.toLowerCase()))
      : []
  );

  /** @param {string} n */
  const initialen = (n) =>
    n
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '·';
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Ziele kommen fertig aufgelöst als Props (Baustein ohne Router) -->
<div
  class="rahmen"
  class:schmal
  bind:clientWidth={breite}
  style:height={schmal ? 'auto' : `${hoehe * mass}px`}
>
  <div
    class="buehne"
    style:height={schmal ? 'auto' : `${hoehe}px`}
    style:transform={schmal ? 'none' : `scale(${mass})`}
  >
    <div
      class="kelch"
      role="group"
      aria-label="Gewählter Eintrag"
      style:--k-c={kelch.ding ? `var(--n-${kelch.ding})` : 'var(--c-hub)'}
      style:--k-x={kelch.ding ? `var(--nx-${kelch.ding})` : 'var(--x-hub)'}
      style:--k-t={kelch.ding ? `var(--nt-${kelch.ding})` : 'var(--t-hub)'}
      style:left="{G.cx - G.kelch}px"
      style:top="{G.cy - G.kelch}px"
      style:width="{2 * G.kelch}px"
      style:height="{2 * G.kelch}px"
    >
      <div class="cc">
        {#if kelch.name}
          {#if kelch.marke}{@render marke(kelch.marke)}{/if}
          <span class="pill">{kelch.art}</span>
          <h2>{kelch.name}</h2>
          {#if kelch.satz}<span class="stat">{kelch.satz}</span>{/if}
          {@render aktion?.()}
          {#if kelch.href}<a class="mehr" href={kelch.href}>Ansehen ›</a>{/if}
        {:else}
          <span class="gross">{kelch.anzahl ?? 0}</span>
          <h2>Einträge im Netzwerk</h2>
          <p>Noch nichts gewählt. Tippe einen Eintrag an oder suche im Feld darüber.</p>
        {/if}
      </div>
    </div>

    {#each blaetter as b (b.blatt)}
      {@const f = formen[b.blatt]}
      <div
        class="pw"
        style:--c="var(--n-{b.ding})"
        style:--x="var(--nx-{b.ding})"
        style:--t="var(--nt-{b.ding})"
        style:left="{f.x}px"
        style:top="{f.y}px"
        style:width="{f.w}px"
        style:height="{f.h}px"
      >
        <section
          class="blatt"
          aria-label={b.titel}
          style:clip-path={schmal ? 'none' : `path('${f.d}')`}
        >
          <svg class="kante" width={f.w} height={f.h} viewBox="0 0 {f.w} {f.h}" aria-hidden="true">
            <path d={f.d} />
          </svg>
          <div
            class="innen"
            style:left="{f.sx}px"
            style:top="{f.sy}px"
            style:width="{G.w}px"
            style:height="{G.h}px"
          >
            <div class="kopf">
              <div class="row">
                <i></i>
                <h2>{b.titel}</h2>
                <span class="zahl"
                  >{b.filter?.aktiv
                    ? `${b.zeilen.length} von ${b.filter.alle}`
                    : b.zeilen.length}</span
                >
                {#if b.zeilen.length > 5}
                  <button
                    type="button"
                    class="alle"
                    aria-label="Alle {b.titel} anzeigen"
                    onclick={() => {
                      alle = b;
                      filter = '';
                      alleOffen = true;
                    }}>Alle ›</button
                  >
                {/if}
              </div>
              <p class="note">{b.hinweis}</p>
              {#if b.filter}
                {@const bf = b.filter}
                <div class="wahl">
                  {#each bf.felder as fd (fd.k)}
                    <select
                      aria-label="Materialien nach {fd.wort} filtern"
                      value={fd.wert}
                      onchange={(e) => bf.setze(fd.k, e.currentTarget.value)}
                    >
                      <option value="">{fd.wort}: alle</option>
                      {#each fd.werte as [w, n] (w)}<option value={w}>{w} ({n})</option>{/each}
                    </select>
                  {/each}
                </div>
              {/if}
            </div>
            <div class="liste">
              {#each b.zeilen.slice(0, MAX) as z (z.id)}
                {@render zeile(z)}
              {:else}
                <p class="leer">{b.leer}</p>
              {/each}
              {#if b.zeilen.length > MAX}
                <p class="leer rest">… und {b.zeilen.length - MAX} weitere unter „Alle ›“</p>
              {/if}
            </div>
          </div>
        </section>
      </div>
    {/each}
  </div>
</div>

<Dialog bind:offen={alleOffen} titel={alle?.titel || ''} ding={alle?.ding}>
  <input
    class="filter"
    type="search"
    placeholder="in dieser Liste filtern"
    aria-label="Liste filtern"
    bind:value={filter}
  />
  <div class="alle-liste">
    {#each alleZeilen as z (z.id)}
      {@render zeile(z)}
    {:else}
      <p class="leer">Nichts gefunden.</p>
    {/each}
  </div>
</Dialog>

{#snippet marke(/** @type {Marke} */ m)}
  <span class="av" data-typ={m.typ} aria-hidden="true">
    {#if m.tag}<span><b>{m.tag}</b>{m.monat}</span>{:else}{initialen(m.name)}{/if}
    {#if m.bild}<img
        src={m.bild}
        alt=""
        loading="lazy"
        onerror={(e) => /** @type {HTMLElement} */ (e.currentTarget).remove()}
      />{/if}
  </span>
{/snippet}

{#snippet zeile(/** @type {Zeile} */ z)}
  <button
    type="button"
    class="zeile"
    onclick={() => {
      alleOffen = false;
      onwaehle(z.id);
    }}
  >
    {@render marke(z)}
    <span class="t"><b>{z.name}</b><small>{z.note}</small></span>
  </button>
{/snippet}

<style>
  /* Maße und Schrift wie im Prototyp (.bl-*); Farben aus tokens.css */
  .rahmen {
    position: relative;
    width: 100%;
    margin: 0 0 26px;
  }
  .buehne {
    position: absolute;
    left: 50%;
    width: 1100px;
    margin-left: -550px;
    transform-origin: top center;
  }
  .pw {
    position: absolute;
    filter: drop-shadow(0 6px 9px rgba(29, 29, 27, 0.16));
  }
  .blatt {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: var(--t);
  }
  .kante {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
  }
  .kante path {
    fill: none;
    stroke: var(--c);
    stroke-width: 8;
    stroke-linejoin: round;
  }
  .innen {
    position: absolute;
    display: flex;
    flex-direction: column;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .row i {
    flex: 0 0 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--c);
  }
  .row h2 {
    margin: 0;
    font: 600 24px/1 var(--font-schmal);
    color: var(--x);
  }
  .zahl {
    padding: 1px 9px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.75);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--x);
    white-space: nowrap;
  }
  .alle {
    flex: none;
    margin-left: auto;
    padding: 2px;
    border: 0;
    background: none;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    color: var(--x);
    white-space: nowrap;
    cursor: pointer;
  }
  .alle:hover {
    text-decoration: underline;
  }
  .note {
    margin: 3px 0 0;
    overflow: hidden;
    font-size: 12px;
    line-height: 1.25;
    color: var(--muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wahl {
    display: flex;
    gap: 6px;
    margin: 5px 0 0;
  }
  .wahl select {
    flex: 1 1 0;
    min-width: 0;
    min-height: 30px;
    padding: 4px 8px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 12.5px;
  }
  .liste {
    flex: 1;
    min-height: 0;
    margin-top: 6px;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: none;
    overscroll-behavior: contain;
  }
  .leer {
    margin: 4px 0;
    padding: 12px;
    border: 1.5px dashed rgba(29, 29, 27, 0.18);
    border-radius: 14px;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
  .leer.rest {
    border: 0;
  }
  .zeile {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    margin: 0;
    padding: 5px 6px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .zeile:hover {
    background: rgba(255, 255, 255, 0.8);
  }
  .zeile:focus-visible,
  .alle:focus-visible,
  .mehr:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: -2px;
  }
  .av {
    position: relative;
    flex: 0 0 36px;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    overflow: hidden;
    border-radius: 6px;
    background: var(--card);
    color: var(--x);
    font: 600 15px var(--font-schmal);
  }
  .av[data-typ='person'] {
    border-radius: 50%;
  }
  .av[data-typ='community'] {
    border-radius: 0;
    clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  }
  .av[data-typ='event'] {
    background: rgba(255, 255, 255, 0.8);
    font-size: 11px;
    line-height: 1;
    text-align: center;
  }
  .av[data-typ='event'] b {
    display: block;
    font: 600 16px var(--font-schmal);
  }
  .av img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .t {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .t b {
    display: -webkit-box;
    overflow: hidden;
    font: 600 17px/1.1 var(--font-schmal);
    overflow-wrap: anywhere;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .t small {
    overflow: hidden;
    font-size: 12px;
    line-height: 1.25;
    color: var(--muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .kelch {
    position: absolute;
    z-index: 10;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--card);
    text-align: center;
    box-shadow:
      0 0 0 9px var(--paper),
      0 8px 22px rgba(29, 29, 27, 0.25);
  }
  .kelch::before {
    content: '';
    position: absolute;
    inset: 0;
    border: 6px solid var(--k-c);
    border-radius: 50%;
    pointer-events: none;
  }
  .cc {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 76%;
  }
  .cc .av {
    flex-basis: 46px;
    width: 46px;
    height: 46px;
    background: var(--k-t);
    color: var(--k-x);
    font-size: 19px;
  }
  .cc h2 {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    font: 600 22px/1.06 var(--font-schmal);
    color: var(--k-x);
    overflow-wrap: anywhere;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .cc p {
    margin: 0;
    font-size: 13px;
    line-height: 1.3;
    color: var(--muted);
  }
  .stat {
    display: -webkit-box;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--muted);
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .pill {
    max-width: 100%;
    overflow: hidden;
    padding: 1px 10px;
    border-radius: 999px;
    background: var(--k-t);
    font-size: 12px;
    font-weight: 600;
    color: var(--k-x);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Knöpfe im Kelch kleiner, wie .bl-cc .an-knopf im Prototyp */
  .cc :global(.aktion button:not(.an)) {
    min-height: 34px;
    padding: 4px 14px;
    font-size: 13.5px;
  }
  .cc :global(.aktion small) {
    font-size: 11px;
    line-height: 1.15;
  }
  .cc :global(.aktion + .aktion small) {
    display: none;
  }
  .gross {
    font: 600 44px/1 var(--font-schmal);
    color: var(--x-hub);
  }
  .mehr {
    font-size: 14px;
    font-weight: 600;
    color: var(--k-x);
  }
  /* Schmale Schirme: Kelch zuerst, Blätter als Listen untereinander */
  .schmal .buehne {
    position: static;
    width: auto;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .schmal .pw,
  .schmal .blatt,
  .schmal .kelch,
  .schmal .innen {
    position: static;
    width: auto !important;
    height: auto !important;
    filter: none;
  }
  .schmal .kelch {
    order: -1;
    padding: 14px 10px;
    border-radius: 20px;
    box-shadow: 0 2px 10px rgba(29, 29, 27, 0.14);
  }
  .schmal .kelch::before {
    border-width: 0 0 0 7px;
    border-radius: 20px;
  }
  .schmal .cc {
    width: 100%;
  }
  .schmal .blatt {
    padding: 6px 6px 8px;
    border-left: 7px solid var(--c);
    border-radius: 20px;
  }
  .schmal .kopf {
    padding: 8px 8px 4px;
  }
  .schmal .kante {
    display: none;
  }
  .schmal .liste {
    max-height: 300px;
  }
  .filter {
    width: 100%;
    margin: 0 0 10px;
    padding: 8px 16px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    font: inherit;
    font-size: 15px;
  }
  .alle-liste {
    max-height: 60vh;
    overflow-y: auto;
  }
</style>
