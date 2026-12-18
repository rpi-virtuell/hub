<script>
  // Rahmen einer Ansicht wie im Prototyp: Leiste „Was du hier tun kannst“ (tunZeile), Datenstand klein links darunter
  // (datenstand), dann die Spalte mit Titel in der dunklen Fassung des Dings und Leitsatz. Steht die Blume am Rand
  // offen da (breiter Schirm mit Maus), rückt die Spalte daneben.
  import Datenstand from './Datenstand.svelte';
  import Beitragen from '$lib/teilen/Beitragen.svelte';

  /**
   * @type {{
   *   titel: string,
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen',
   *   stand?: import('$lib/stores/datenstand.svelte.js').Stand,
   *   erneut?: () => void,
   *   zahl?: string,
   *   tun?: boolean,
   *   leit?: string,
   *   children: import('svelte').Snippet
   * }}
   */
  let { titel, ding = '', stand, erneut, zahl = '', tun = false, leit = '', children } = $props();

  // index.html TUN: was man auf der Seite des Dings tun kann; „communities“ trägt nur die Aktivitäten (mitmachen)
  const TUN = /** @type {const} */ ({
    termine: ['Termine', 'termin', 'veröffentlichen'],
    news: ['News', 'beitrag', 'Beitrag schreiben'],
    communities: ['Aktivitäten', 'beitrag', 'Beitrag schreiben']
  });
  const t = $derived(
    tun && (ding === 'termine' || ding === 'news' || ding === 'communities') ? TUN[ding] : null
  );
</script>

<section
  class="seite"
  class:neben={!!ding}
  style:--s-c={ding ? `var(--n-${ding})` : 'var(--c-hub)'}
  style:--s-x={ding ? `var(--nx-${ding})` : 'var(--x-hub)'}
  style:--s-t={ding ? `var(--nt-${ding})` : 'var(--t-hub)'}
>
  {#if t}
    <div class="tun" role="group" aria-label="Was du hier tun kannst">
      <b>{t[0]}:</b>
      <Beitragen was={t[1]} zeile={t[2]} />
    </div>
  {/if}
  {#if stand}<div class="stand"><Datenstand {stand} {erneut} {zahl} /></div>{/if}
  <div class="spalte">
    <header>
      <h1>{titel}</h1>
      {#if leit}<p class="leit">{leit}</p>{/if}
    </header>
    {@render children()}
  </div>
</section>

<style>
  .seite {
    padding-bottom: 60px;
  }
  .tun {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 8px clamp(34px, 4vw, 40px);
    border-bottom: 3px solid var(--s-c);
    background: var(--s-t);
    font-size: 15px;
  }
  .stand {
    padding: 0 clamp(16px, 4vw, 40px);
  }
  .spalte {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 clamp(16px, 4vw, 40px);
  }
  /* Wie body.sb-steht im Prototyp: Die Streifen der Blume am Rand stehen links, der Inhalt rückt daneben */
  @media (hover: hover) and (min-width: 1200px) and (max-width: 1860px) {
    .neben .spalte {
      margin-left: 360px;
      margin-right: 24px;
    }
  }
  header {
    margin: 18px 0 20px;
  }
  h1 {
    margin: 0 0 8px;
    font-size: clamp(30px, 4.5vw, 44px);
    font-weight: 600;
    line-height: 1.1;
    color: var(--s-x);
  }
  .leit {
    margin: 0;
    max-width: 68ch;
    color: var(--muted);
  }
</style>
