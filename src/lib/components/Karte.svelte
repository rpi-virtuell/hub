<script>
  // Grundform der fünf Karten: ganze Karte ist ein Link auf eine Seite dieser App, Balken oben in der Farbe des Dings.
  import { resolve } from '$app/paths';

  /**
   * @type {{
   *   href: string,
   *   ding: 'material'|'termine'|'news'|'communities'|'personen',
   *   bild?: string,
   *   balken?: boolean,
   *   children: import('svelte').Snippet
   * }}
   */
  let { href, ding, bild = '', balken = true, children } = $props();
  let bildFehlt = $state(false);
</script>

<!-- href kommt als Prop: ein Pfad dieser App, der Typ '/' nur für resolve() -->
<a
  class="karte"
  class:balken
  href={resolve(/** @type {'/'} */ (href))}
  style:--k-c="var(--n-{ding})"
  style:--k-x="var(--nx-{ding})"
>
  {#if bild && !bildFehlt}
    <img src={bild} alt="" loading="lazy" onerror={() => (bildFehlt = true)} />
  {/if}
  <div class="innen">{@render children()}</div>
</a>

<style>
  .karte {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
    color: var(--ink);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .balken {
    border-top: 5px solid var(--k-c);
  }
  .karte:hover {
    border-color: var(--k-c);
  }
  .karte:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    background: var(--line);
  }
  .innen {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 16px 18px;
  }
  /* das Letzte (Lizenz, Datum) steht unten, damit Karten einer Reihe gleich ausgerichtet sind */
  .innen > :global(:last-child:not(:first-child)) {
    margin-top: auto;
  }
  .innen :global(b) {
    font: 600 18px/1.3 var(--font-titel);
    color: var(--k-x);
  }
  .innen :global(p) {
    margin: 0;
    font-size: 14.5px;
    color: var(--muted);
  }
  .innen :global(.text) {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    color: var(--ink);
  }
</style>
