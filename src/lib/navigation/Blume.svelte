<script>
  // Die große Blume der Startseite (ADR-0020): fünf Blätter ohne Knospen, jedes führt direkt zu seinem Ding,
  // in der Mitte der Name. Wie das Zeichen: fünf Kreise (r 100) im Abstand 98 um die Mitte (Steuerkonsole im Prototyp).
  // Kein Router, kein Store: Ziele kommen fertig als Props, gezeigte Blätter meldet `onzeige` (später als Web Component).

  /**
   * @type {{
   *   blaetter: { ding: 'material'|'termine'|'news'|'communities'|'personen', label: string, href: string }[],
   *   mitte?: string,
   *   mitteHref?: string,
   *   mitteUnter?: string,
   *   size?: number,
   *   onzeige?: (ding: string) => void
   * }}
   */
  let {
    blaetter,
    mitte = 'rpi-virtuell',
    mitteHref = '',
    mitteUnter = '',
    size = 400,
    onzeige
  } = $props();

  const R = 100;
  const D = 98;
  const VB = R + D + 22;
  const lage = $derived(
    blaetter.map((b, i) => {
      const a = ((-90 + (360 / blaetter.length) * i) * Math.PI) / 180;
      return { ...b, ux: Math.cos(a), uy: Math.sin(a) };
    })
  );
  const mBreit = $derived(Math.max(110, mitte.length * 13 + 36));
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Ziele kommen fertig aufgelöst als Props (Baustein ohne Router) -->
<svg
  class="blume"
  viewBox="{-VB} {-VB} {2 * VB} {2 * VB}"
  width={size}
  height={size}
  role="group"
  aria-label="Blume: fünf Wege ins Netzwerk"
>
  {#each lage as b (b.ding)}
    <a
      href={b.href}
      class="blatt"
      style:--c="var(--n-{b.ding})"
      style:--x="var(--nx-{b.ding})"
      style:--dx="{16 * b.ux}px"
      style:--dy="{16 * b.uy}px"
      onmouseenter={() => onzeige?.(b.ding)}
      onfocus={() => onzeige?.(b.ding)}
    >
      <circle cx={D * b.ux} cy={D * b.uy} r={R} />
      <g transform="translate({(D + 40) * b.ux} {(D + 40) * b.uy})">
        <rect
          x={-(b.label.length * 7.5 + 18)}
          y="-17"
          width={b.label.length * 15 + 36}
          height="34"
          rx="17"
        />
        <text y="1">{b.label}</text>
      </g>
    </a>
  {/each}
  {#snippet mitteBild()}
    <rect x={-mBreit / 2} y="-24" width={mBreit} height="48" rx="8" />
    <text y="1">{mitte}</text>
    {#if mitteUnter}<text class="unter" y="44">{mitteUnter}</text>{/if}
  {/snippet}
  {#if mitteHref}
    <!-- Die Mitte ist „ich“: unter dem Namen steht klein, wohin der Klick führt -->
    <a class="mitte link" href={mitteHref} aria-label={mitteUnter || mitte}>{@render mitteBild()}</a
    >
  {:else}
    <g class="mitte" aria-hidden="true">{@render mitteBild()}</g>
  {/if}
</svg>

<style>
  .blume {
    display: block;
    max-width: 100%;
    height: auto;
    overflow: visible;
  }
  .blatt circle {
    fill: var(--c);
    fill-opacity: 0.66;
    transition: fill-opacity 0.2s;
  }
  .blatt {
    transform-box: fill-box;
    transition: transform 0.25s cubic-bezier(0.2, 1.35, 0.4, 1);
  }
  .blatt:hover,
  .blatt:focus-visible {
    transform: translate(var(--dx), var(--dy)) scale(1.05);
  }
  .blatt:hover circle,
  .blatt:focus-visible circle {
    fill-opacity: 0.92;
  }
  .blatt:focus-visible {
    outline: none;
  }
  .blatt:focus-visible rect {
    stroke: var(--ink);
    stroke-width: 3;
  }
  .blatt rect {
    fill: var(--card);
  }
  text {
    font: 600 22px var(--font-titel);
    text-anchor: middle;
    dominant-baseline: middle;
    pointer-events: none;
  }
  .blatt text {
    fill: var(--x);
  }
  .mitte:not(.link) {
    pointer-events: none;
  }
  .mitte.link:focus-visible {
    outline: none;
  }
  .mitte.link:focus-visible rect {
    stroke: var(--ink);
    stroke-width: 3;
  }
  .mitte .unter {
    fill: var(--x-hub);
    font: 600 17px var(--font-text);
    paint-order: stroke;
    stroke: var(--card);
    stroke-width: 5px;
  }
  .mitte rect {
    fill: var(--c-hub);
  }
  .mitte text {
    fill: #fff;
    font-family: var(--font-schmal);
    font-size: 24px;
  }
  @media (prefers-reduced-motion: reduce) {
    .blatt {
      transition: none;
    }
  }
</style>
