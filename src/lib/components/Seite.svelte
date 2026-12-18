<script>
  // Rahmen einer Ansicht: Balken in der Farbe des Dings, Titel in dessen dunkler Fassung, Datenstand, Leitsatz.
  import Datenstand from './Datenstand.svelte';

  /**
   * @type {{
   *   titel: string,
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen',
   *   stand?: import('$lib/stores/datenstand.svelte.js').Stand,
   *   erneut?: () => void,
   *   leit?: string,
   *   children: import('svelte').Snippet
   * }}
   */
  let { titel, ding = '', stand, erneut, leit = '', children } = $props();
</script>

<section
  class="seite"
  style:--s-c={ding ? `var(--n-${ding})` : 'var(--c-hub)'}
  style:--s-x={ding ? `var(--nx-${ding})` : 'var(--x-hub)'}
>
  <header>
    <h1>{titel}</h1>
    {#if stand}<Datenstand {stand} {erneut} />{/if}
    {#if leit}<p class="leit">{leit}</p>{/if}
  </header>
  {@render children()}
</section>

<style>
  .seite {
    max-width: 1180px;
    margin: 0 auto;
    padding: 0 clamp(16px, 4vw, 40px) 60px;
    border-top: 6px solid var(--s-c);
  }
  header {
    margin: 18px 0 22px;
  }
  h1 {
    margin: 0 0 6px;
    font-size: clamp(30px, 4.5vw, 44px);
    font-weight: 600;
    line-height: 1.1;
    color: var(--s-x);
  }
  .leit {
    margin: 10px 0 0;
    max-width: 68ch;
    color: var(--muted);
  }
</style>
