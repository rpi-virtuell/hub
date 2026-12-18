<script>
  // Blume der vernetzten Suche (ADR-0012, ADR-0019, ADR-0020; index.html: ozBuehne, ozBlatt, ozKelch): fünf eiförmige
  // Blätter um den Kelch. Ein Blatt zeigt höchstens 60 Zeilen, „Alle ›“ die ganze Liste mit eigenem Filter.
  // Unter 760 px stehen Kelch und Blätter untereinander. Nur Props und Ereignisse, kein Router, kein Store.
  import Dialog from '$lib/components/Dialog.svelte';
  import { G, WINKEL, blattForm } from './form.js';

  /**
   * @typedef {'material'|'termine'|'news'|'communities'|'personen'} Ding
   * @typedef {{ id: string, name: string, note: string, bild?: string, tag?: number, monat?: string }} Zeile
   * @typedef {{ blatt: keyof typeof WINKEL, titel: string, ding: Ding, hinweis: string, leer: string, zeilen: Zeile[] }} BlattDaten
   * @typedef {{ ding: Ding | '', art?: string, name?: string, satz?: string, href?: string, anzahl?: number }} Kelch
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
      style:left="{G.cx - G.kelch}px"
      style:top="{G.cy - G.kelch}px"
      style:width="{2 * G.kelch}px"
      style:height="{2 * G.kelch}px"
    >
      {#if kelch.name}
        <span class="pill">{kelch.art}</span>
        <h2>{kelch.name}</h2>
        {#if kelch.satz}<span class="stat">{kelch.satz}</span>{/if}
        {#if kelch.href}<a class="mehr" href={kelch.href}>Ansehen ›</a>{/if}
        {@render aktion?.()}
      {:else}
        <span class="gross">{kelch.anzahl ?? 0}</span>
        <h2>Einträge im Netzwerk</h2>
        <p>Noch nichts gewählt. Tippe einen Eintrag an oder suche im Feld darüber.</p>
      {/if}
    </div>

    {#each blaetter as b (b.blatt)}
      {@const f = formen[b.blatt]}
      <section
        class="blatt"
        aria-label={b.titel}
        style:--c="var(--n-{b.ding})"
        style:--x="var(--nx-{b.ding})"
        style:--t="var(--nt-{b.ding})"
        style:left="{f.x}px"
        style:top="{f.y}px"
        style:width="{f.w}px"
        style:height="{f.h}px"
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
            <i></i>
            <h2>{b.titel}</h2>
            <span class="zahl">{b.zeilen.length}</span>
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
          <div class="liste">
            {#each b.zeilen.slice(0, MAX) as z (z.id)}
              {@render zeile(z, b.blatt)}
            {:else}
              <p class="leer">{b.leer}</p>
            {/each}
            {#if b.zeilen.length > MAX}
              <p class="leer">… und {b.zeilen.length - MAX} weitere unter „Alle ›“</p>
            {/if}
          </div>
        </div>
      </section>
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
      {@render zeile(z, alle?.blatt || 'material')}
    {:else}
      <p class="leer">Nichts gefunden.</p>
    {/each}
  </div>
</Dialog>

{#snippet zeile(/** @type {Zeile} */ z, /** @type {string} */ blatt)}
  <button
    type="button"
    class="zeile"
    onclick={() => {
      alleOffen = false;
      onwaehle(z.id);
    }}
  >
    <span class="av" class:termin={blatt === 'event'} aria-hidden="true">
      {#if z.tag}<span><b>{z.tag}</b>{z.monat}</span>{:else}{initialen(z.name)}{/if}
      {#if z.bild}<img
          src={z.bild}
          alt=""
          loading="lazy"
          onerror={(e) => /** @type {HTMLElement} */ (e.currentTarget).remove()}
        />{/if}
    </span>
    <span class="t"><b>{z.name}</b><small>{z.note}</small></span>
  </button>
{/snippet}

<style>
  .rahmen {
    position: relative;
    width: 100%;
    overflow: hidden;
  }
  .buehne {
    position: absolute;
    left: 50%;
    width: 1100px;
    margin-left: -550px;
    transform-origin: top center;
  }
  .blatt {
    position: absolute;
    background: var(--t);
  }
  .kante {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .kante path {
    fill: none;
    stroke: var(--c);
    stroke-width: 6;
  }
  .innen {
    position: absolute;
    display: flex;
    flex-direction: column;
  }
  .kopf {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .kopf i {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--c);
  }
  .kopf h2 {
    margin: 0;
    font-size: 20px;
    color: var(--x);
  }
  .zahl {
    font: 600 14px var(--font-schmal);
    color: var(--x);
  }
  .alle {
    margin-left: auto;
    border: 0;
    background: none;
    font: 600 14px var(--font-text);
    color: var(--x);
    cursor: pointer;
  }
  .note {
    margin: 2px 0 6px;
    font-size: 13px;
    color: var(--x);
  }
  .liste {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .leer {
    margin: 6px 0;
    font-size: 14px;
    color: var(--muted);
  }
  .zeile {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 4px 6px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .zeile:hover,
  .zeile:focus-visible {
    background: var(--card);
  }
  .zeile:focus-visible {
    outline: 2px solid var(--ink);
  }
  .av {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--card);
    color: var(--x);
    font: 700 13px var(--font-schmal);
    box-shadow: inset 0 0 0 2px var(--c);
  }
  .av.termin {
    border-radius: 6px;
    line-height: 1;
    font-size: 10px;
  }
  .av.termin span {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .av.termin b {
    font-size: 15px;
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
    overflow: hidden;
    font-weight: 600;
    font-size: 15px;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .t small {
    font-size: 12.5px;
    color: var(--muted);
  }
  .kelch {
    position: absolute;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 22px;
    border: 6px solid var(--k-c);
    border-radius: 50%;
    background: var(--card);
    text-align: center;
    box-shadow: 0 6px 24px rgba(20, 24, 40, 0.18);
  }
  .kelch h2 {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    font-size: 17px;
    color: var(--k-x);
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  .kelch p,
  .stat {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  .pill {
    font: 600 13px var(--font-schmal);
    color: var(--k-x);
  }
  .gross {
    font: 700 40px/1 var(--font-titel);
    color: var(--x-hub);
  }
  .mehr {
    font-weight: 600;
    color: var(--k-x);
  }
  .mehr:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  /* Schmale Schirme: Kelch zuerst, Blätter als Listen untereinander */
  .schmal .buehne {
    position: static;
    width: auto;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .schmal .blatt,
  .schmal .kelch,
  .schmal .innen {
    position: static;
    width: auto !important;
    height: auto !important;
  }
  .schmal .kelch {
    border-radius: 24px;
    min-height: 160px;
  }
  .schmal .blatt {
    padding: 14px;
    border-top: 6px solid var(--c);
    border-radius: 16px;
  }
  .schmal .kante {
    display: none;
  }
  .schmal .liste {
    max-height: 320px;
  }
  .filter {
    width: 100%;
    margin: 0 0 10px;
    padding: 8px 12px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    font: inherit;
  }
  .alle-liste {
    max-height: 60vh;
    overflow-y: auto;
  }
</style>
