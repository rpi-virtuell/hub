<script>
  // Blume am Rand (ADR-0018, ADR-0020): eine kleine Blume schaut halb herein, ihr Klick rollt je Ding einen Streifen
  // mit zwei Wegen heraus; darunter die Orte als Ranken (Leiste). Wege ohne Ziel brauchen die Anmeldung und sind grau.
  // Auf der Seite eines Dings stehen die Streifen auf breiten Schirmen mit Maus offen da (Prototyp sbLugSetz „steht“),
  // der eigene ragt weiter heraus, die Blume dreht ihr Blatt zu ihm; `stehen` (false) hält sie eingerollt. Darüber „‹ rpi-virtuell“ und `ich` (Anmelden).
  // An einem Ort (`ort`) kommt rechts je Streifen ein Feld mit den Wegen dieses Orts dazu.
  // Daten nur über Props, Wünsche über Ereignisse: kein Router, kein Store (später als Web Component).
  import { MediaQuery } from 'svelte/reactivity';
  import Leiste from './Leiste.svelte';

  /**
   * @typedef {'material'|'termine'|'news'|'communities'|'personen'} Ding
   * @typedef {{ wort: string, label: string, href?: string, tun?: () => void }} Weg
   */

  /**
   * @type {{
   *   streifen: { ding: Ding, name: string, href: string, wege: Weg[] }[],
   *   start?: { label: string, href: string } | null,
   *   orte?: { id: string, label: string, href: string, hinweis?: string }[],
   *   ortAktuell?: string,
   *   aktuell?: Ding | '',
   *   stehen?: boolean,
   *   ort?: { name: string, href: string, wege: Partial<Record<Ding, Weg[]>> } | null,
   *   ich?: { label: string, href?: string } | null,
   *   onanmelden?: (weg: Weg) => void
   * }}
   */
  let {
    streifen,
    start = null,
    orte = [],
    ortAktuell = '',
    aktuell = '',
    stehen = true,
    ort = null,
    ich = null,
    onanmelden
  } = $props();

  let auf = $state(false);
  let wort = $state('');
  const breit = new MediaQuery('(hover: hover) and (min-width: 1200px)');
  const steht = $derived(!auf && !!aktuell && stehen && breit.current);
  // Platz des Blatts in der Blume (Material oben, im Uhrzeigersinn): das Blatt zeigt nach rechts zu seinem Streifen
  const PLATZ = { material: 0, termine: 1, news: 2, communities: 3, personen: 4 };
  const dreh = $derived(aktuell ? 90 - 72 * PLATZ[aktuell] : 0);
  const id = $props.id();
  /** @type {HTMLElement} */
  let el;

  const zu = () => {
    auf = false;
    wort = '';
  };
  /** @param {Event} e */
  const zeig = (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest?.('[data-wort]');
    wort = t ? /** @type {string} */ (t.getAttribute('data-wort')) : '';
  };
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Ziele kommen fertig aufgelöst als Props (Baustein ohne Router) -->
<svelte:document
  onclick={(e) => {
    if (auf && !el.contains(/** @type {Node} */ (e.target))) zu();
  }}
  onkeydown={(e) => {
    if (e.key === 'Escape' && auf) {
      zu();
      /** @type {HTMLElement} */ (el.querySelector('.griff'))?.focus();
    }
  }}
/>

<nav
  class="rand"
  class:auf
  class:steht
  bind:this={el}
  aria-label="Navigation"
  style:--dreh="{dreh}deg"
>
  <button
    type="button"
    class="griff"
    aria-expanded={auf}
    aria-controls="{id}-wege"
    aria-label={auf ? 'Navigation schließen' : 'Navigation öffnen'}
    onclick={() => (auf ? zu() : (auf = true))}
  >
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <circle cx="0" cy="-22" r="22" style:fill="var(--n-material)" />
      <circle cx="21" cy="-7" r="22" style:fill="var(--n-termine)" />
      <circle cx="13" cy="18" r="22" style:fill="var(--n-news)" />
      <circle cx="-13" cy="18" r="22" style:fill="var(--n-communities)" />
      <circle cx="-21" cy="-7" r="22" style:fill="var(--n-personen)" />
      <circle r="11" class="kern" />
    </svg>
  </button>
  {#if wort}<div class="wort" aria-hidden="true">{wort}</div>{/if}

  <div class="spalte">
    <div
      class="wege"
      id="{id}-wege"
      inert={!auf && !steht}
      role="presentation"
      onmouseover={zeig}
      onfocusin={zeig}
      onmouseleave={() => (wort = '')}
      onclick={(e) => {
        if (/** @type {HTMLElement} */ (e.target).closest('a')) zu();
      }}
    >
      <div class="innen">
        {#if start || ort}
          <div class="weg ein" style:--c="var(--c-hub)" style:--t="var(--t-hub)">
            {#if start}
              <a href={start.href} data-wort="Das ganze Netzwerk"
                ><span aria-hidden="true">‹</span>{start.label}</a
              >
            {/if}
            {#if ort}
              <a class="ort-name" href={ort.href} data-wort="Seite von {ort.name}">{ort.name}</a>
            {/if}
          </div>
        {/if}
        {#if ich}
          <div class="weg ein" style:--c="var(--c-hub)" style:--t="var(--t-hub)">
            {#if ich.href}
              <a href={ich.href}>{ich.label}</a>
            {:else}
              <button
                type="button"
                onclick={() => onanmelden?.({ wort: ich.label, label: ich.label })}
                >{ich.label}</button
              >
            {/if}
          </div>
        {/if}
        {#each streifen as s, i (s.ding)}
          <div
            class="weg"
            class:hier={s.ding === aktuell}
            style:--c="var(--n-{s.ding})"
            style:--x="var(--nx-{s.ding})"
            style:--t="var(--nt-{s.ding})"
            style:--v={(0.22 + i * 0.06).toFixed(2)}
          >
            <a class="ding" href={s.href} data-wort="{s.name} im ganzen Netzwerk">{s.name}</a>
            <span class="teil">
              {#each s.wege as w (w.wort)}
                {@render weg(w)}
              {/each}
            </span>
            {#if ort}
              <span class="teil ort" role="group" aria-label="{s.name} bei {ort.name}">
                {#each ort.wege[s.ding] || [] as w (w.wort)}
                  {@render weg(w)}
                {:else}
                  <i class="leer"></i>
                {/each}
              </span>
            {/if}
          </div>
        {/each}
      </div>
    </div>
    {#if orte.length}<Leiste {orte} aktuell={ortAktuell} />{/if}
  </div>
</nav>

{#snippet weg(/** @type {Weg} */ w)}
  {#if w.href}
    <a href={w.href} data-wort={w.label}>{w.wort}</a>
  {:else if w.tun}
    <button type="button" data-wort={w.label} aria-label={w.label} onclick={w.tun}>{w.wort}</button>
  {:else}
    <button
      type="button"
      class="grau"
      data-wort="{w.label} · nach Anmeldung"
      aria-label="{w.label} · nach Anmeldung"
      onclick={() => onanmelden?.(w)}>{w.wort}</button
    >
  {/if}
{/snippet}

<style>
  .rand {
    position: fixed;
    left: 0;
    top: clamp(96px, 19vh, 180px);
    z-index: 50;
    width: 0;
    height: 0;
    font-size: 16px;
  }
  .griff {
    position: absolute;
    left: 0;
    top: 0;
    width: 92px;
    height: 92px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
    transform: translateX(-52%);
    transition: transform 0.7s cubic-bezier(0.3, 0.8, 0.3, 1);
    z-index: 3;
  }
  .griff:hover {
    transform: translateX(-44%);
  }
  .auf .griff,
  .steht .griff {
    transform: translateX(8px);
  }
  .griff svg {
    display: block;
    width: 92px;
    height: 92px;
    filter: drop-shadow(0 4px 10px rgba(20, 24, 40, 0.3));
    transition: transform 1s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .griff circle {
    fill-opacity: 0.85;
  }
  .griff .kern {
    fill: var(--c-hub);
    fill-opacity: 1;
    stroke: var(--card);
    stroke-width: 2.5;
  }
  .auf .griff svg {
    transform: rotate(216deg);
  }
  .griff:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: 2px;
  }
  .wort {
    position: absolute;
    left: 112px;
    top: 28px;
    width: max-content;
    max-width: min(300px, calc(100vw - 128px));
    padding: 7px 12px;
    border-radius: 12px;
    background: var(--ink);
    color: #fff;
    font-weight: 600;
    z-index: 4;
  }
  .spalte {
    position: absolute;
    left: 0;
    top: 104px;
    width: max-content;
    max-width: 100vw;
    max-height: calc(100vh - clamp(96px, 19vh, 180px) - 120px);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
    overflow: hidden auto;
    padding: 2px 14px 12px 0;
    scrollbar-width: none;
  }
  /* Die Spalte ist so breit wie der längste Streifen, auch eingefahren: Klicks nehmen nur Streifen und Leiste an */
  .spalte,
  .wege {
    pointer-events: none;
  }
  .weg,
  .spalte > :global(:not(.wege)) {
    pointer-events: auto;
  }
  .wege {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.35s;
  }
  .auf .wege,
  .steht .wege {
    grid-template-rows: 1fr;
  }
  /* Eine Zeile im Raster, damit 0fr die ganze Spalte zuklappt und die Ranken gleich unter der Blume stehen */
  .innen {
    padding-right: 14px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
    min-height: 0;
    overflow: hidden;
  }
  .auf .innen,
  .steht .innen {
    padding-bottom: 7px;
  }
  .weg {
    display: flex;
    align-items: stretch;
    height: 44px;
    border-radius: 0 999px 999px 0;
    background: var(--c);
    white-space: nowrap;
    overflow: hidden;
    box-shadow: 0 3px 10px rgba(20, 24, 40, 0.25);
    transform: translateX(-108%);
    opacity: 0;
    transition:
      transform 0.25s,
      opacity 0.2s;
  }
  .auf .weg {
    transform: none;
    opacity: 1;
    transition:
      transform 0.5s cubic-bezier(0.2, 1.35, 0.4, 1) calc(var(--v, 0) * 1s),
      opacity 0.2s calc(var(--v, 0) * 1s);
  }
  .weg.ein {
    height: 36px;
    font-size: 15px;
  }
  .weg a,
  .weg button {
    display: flex;
    align-items: center;
    margin: 3px 0;
    padding: 0 14px;
    border: 0;
    border-left: 2px solid var(--c);
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
  }
  /* Das Ding links führt in den ganzen rpi-virtuell: Fläche in der dunklen Fassung, damit die weiße Schrift trägt */
  .weg .ding {
    min-width: 128px;
    margin: 0;
    padding: 0 12px 0 14px;
    border: 0;
    background: var(--x);
    color: #fff;
    font-weight: 600;
    font-size: 17px;
  }
  .weg.ein span {
    margin-right: 6px;
  }
  .weg > :last-child,
  .teil > :last-child {
    margin-right: 3px;
    padding-right: 16px;
    border-radius: 0 999px 999px 0;
  }
  .teil {
    display: contents;
  }
  .teil.ort {
    display: flex;
    margin-left: 10px;
    padding-left: 6px;
    border-left: 3px solid var(--card);
  }
  .teil.ort > :first-child {
    border-left: 0;
  }
  .ort-name {
    font-weight: 700;
  }
  .leer {
    min-width: 34px;
  }
  .weg a:hover,
  .weg a:focus-visible,
  .weg button:hover,
  .weg button:focus-visible {
    background: var(--t);
  }
  .weg .ding:hover,
  .weg .ding:focus-visible {
    background: var(--x);
    text-decoration: underline;
  }
  .weg :focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: -3px;
  }
  /* Erst nach Anmeldung: graue Fläche, graue Schrift (ADR-0018, Barrierefreiheit) */
  .weg button.grau {
    background: var(--line);
    color: var(--muted);
  }
  /* Standort auf der Seite eines Dings: alle Streifen stehen da, der eigene ragt weiter heraus */
  .steht .weg {
    transform: none;
    opacity: 1;
  }
  .steht .weg.hier {
    padding-left: 14px;
  }
  .steht .griff svg {
    transform: rotate(var(--dreh, 0deg));
  }
  @media (prefers-reduced-motion: reduce) {
    .griff,
    .griff svg,
    .weg,
    .auf .weg,
    .wege {
      transition: none;
    }
  }
</style>
