<script>
  // Leiste der Orte als Ranken am Rand (docs/leiste.md, ADR-0014, ADR-0018 „ein einziger Griff“): In Ruhe schauen
  // nur Stummel heraus, bedienbar ist allein der Griff „Orte“. Sein Klick lässt die Ranken mit Namen wachsen.
  // Daten nur über Props, Wahl über `onwahl` (wie `relihub-leiste-select`); ohne Abbruch folgt der Link.

  /**
   * @type {{
   *   orte: { id: string, label: string, href: string, hinweis?: string }[],
   *   aktuell?: string,
   *   label?: string,
   *   onwahl?: (detail: { id: string, href: string }, e: MouseEvent) => void
   * }}
   */
  let { orte, aktuell = '', label = 'Orte', onwahl } = $props();

  let auf = $state(false);
  const id = $props.id();
  const breiten = [18, 26, 20, 34, 40, 30, 36, 22, 28, 16];
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Ziele kommen fertig aufgelöst als Props (Baustein ohne Router) -->
<div
  class="leiste"
  class:auf
  role="presentation"
  onkeydown={(e) => {
    if (e.key === 'Escape' && auf) {
      auf = false;
      /** @type {HTMLElement} */ (e.currentTarget.querySelector('.griff'))?.focus();
    }
  }}
>
  <button
    type="button"
    class="ranke griff"
    aria-expanded={auf}
    aria-controls="{id}-orte"
    onclick={() => (auf = !auf)}
  >
    <i></i>{label}<span class="pfeil" aria-hidden="true">›</span>
  </button>
  <nav id="{id}-orte" aria-label={label} inert={!auf} aria-hidden={!auf}>
    {#each orte as o, i (o.id)}
      <a
        class="ranke"
        href={o.href}
        title={o.hinweis || undefined}
        aria-current={o.id === aktuell ? 'page' : undefined}
        style:--stummel="{breiten[i % breiten.length]}px"
        style:--v={(i * 0.05).toFixed(2)}
        onclick={(e) => {
          onwahl?.({ id: o.id, href: o.href }, e);
          auf = false;
        }}><i></i>{o.label}</a
      >
    {/each}
  </nav>
</div>

<style>
  .leiste,
  nav {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
  }
  .ranke {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 24px;
    padding: 0 14px 0 12px;
    border: 0;
    border-radius: 0 999px 999px 0;
    background: var(--ranke);
    color: transparent;
    font: 600 15px var(--font-text);
    white-space: nowrap;
    text-decoration: none;
    box-shadow: 0 2px 8px rgba(20, 24, 40, 0.25);
    transform: translateX(calc(-100% + var(--stummel, 40px)));
    transition:
      transform 0.35s cubic-bezier(0.4, 0, 0.6, 1),
      height 0.25s,
      color 0.2s;
    cursor: pointer;
  }
  .ranke i {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--n-personen);
    box-shadow: 0 0 0 2px var(--card);
  }
  /* In Ruhe treten die Stummel zurück; der Griff selbst ist ein Stummel, aus dem nur sein Pfeil schaut */
  .leiste:not(.auf) nav .ranke {
    opacity: 0.4;
    box-shadow: none;
  }
  .griff {
    --stummel: 40px;
    padding-right: 15px;
  }
  .griff i {
    background: var(--card);
  }
  .griff .pfeil {
    color: #fff;
    font-size: 18px;
    line-height: 1;
  }
  .leiste:not(.auf) .griff:hover,
  .leiste:not(.auf) .griff:focus-visible {
    transform: translateX(calc(-100% + var(--stummel) + 10px));
  }
  .auf .ranke {
    color: #fff;
    transform: none;
    height: 36px;
    transition:
      transform 0.5s cubic-bezier(0.2, 1.35, 0.4, 1) calc(var(--v, 0) * 1s),
      height 0.25s,
      color 0.2s;
  }
  .griff .pfeil {
    transition: transform 0.2s;
  }
  .auf .griff .pfeil {
    transform: rotate(90deg);
  }
  .ranke[aria-current] {
    background: var(--ink);
  }
  .auf .ranke:hover,
  .ranke:focus-visible {
    background: var(--ink);
  }
  .ranke:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .ranke,
    .auf .ranke {
      transition: none;
    }
  }
</style>
