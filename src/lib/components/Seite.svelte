<script>
  // Rahmen einer Ansicht wie im Prototyp: Leiste „Was du hier tun kannst“ (tunZeile), Datenstand klein links darunter
  // (datenstand), dann die Spalte mit Titel und Leitsatz. Stehen die Streifen der Blume am Rand offen da (breiter Schirm
  // mit Maus, Seite eines Dings: streifenStehen), rückt die Spalte daneben.
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Datenstand from './Datenstand.svelte';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
  import { streifenStehen } from '$lib/navigation/dinge.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';

  /**
   * @type {{
   *   titel: string,
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen',
   *   titelart?: 'schmal'|'farbig'|'schlicht',
   *   stand?: import('$lib/stores/datenstand.svelte.js').Stand,
   *   erneut?: () => void,
   *   zahl?: string,
   *   tun?: boolean,
   *   leit?: string,
   *   vor?: import('svelte').Snippet,
   *   children: import('svelte').Snippet
   * }}
   */
  let {
    titel,
    ding = '',
    titelart,
    stand,
    erneut,
    zahl = '',
    tun = false,
    leit = '',
    vor,
    children
  } = $props();

  // Titel wie im Prototyp je Ansicht: Termine und Personen (ka-in, pe-in, sa-in) in Space Grotesk und der Farbe des
  // Dings; die übrigen (mt-, nw-, cy-, pk-, oz-wrap) schmal in Barlow Condensed; die eigene Instanz als schlichtes h1.
  const art = $derived(
    titelart || (ding === 'termine' || ding === 'personen' ? 'farbig' : 'schmal')
  );

  // index.html TUN: was man auf der Seite des Dings tun kann; „communities“ trägt nur die Aktivitäten (mitmachen).
  // Material „erstellen“ führt im Prototyp zum Schreibtisch (relidesk, nicht übernommen): hier ins selbe Formular.
  const TUN = /** @type {const} */ ({
    material: ['Material', 'material', ['veröffentlichen', 'erstellen']],
    termine: ['Termine', 'termin', ['veröffentlichen']],
    news: ['News', 'beitrag', ['Beitrag schreiben']],
    communities: ['Aktivitäten', 'beitrag', ['Beitrag schreiben']]
  });
  const t = $derived(tun && ding && ding !== 'personen' ? TUN[ding] : null);
</script>

<section
  class="seite"
  class:neben={streifenStehen(page.url.pathname)}
  style:--s-c={ding ? `var(--n-${ding})` : 'var(--c-hub)'}
  style:--s-x={ding ? `var(--nx-${ding})` : 'var(--x-hub)'}
  style:--s-t={ding ? `var(--nt-${ding})` : 'var(--t-hub)'}
>
  {#if t}
    <div class="tun" role="group" aria-label="Was du hier tun kannst">
      <b>{t[0]}:</b>
      {#each t[2] as zeile (zeile)}<Beitragen was={t[1]} {zeile} />{/each}
      {#if ding === 'material'}
        {#if ich()}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Sprungmarke -->
          <a class="sammeln" href={resolve('/ich') + '#sammlungen'}>Meine Sammlungen</a>
        {:else}
          <span class="erst"
            >Sammeln geht nach der <button
              type="button"
              class="an"
              onclick={() => (anmeldeDialog.offen = true)}>Anmeldung</button
            ></span
          >
        {/if}
      {/if}
    </div>
  {/if}
  {#if stand}<div class="stand"><Datenstand {stand} {erneut} {zahl} /></div>{/if}
  <div class="spalte" class:farbig-spalte={art === 'farbig'}>
    <header class="{art} {ding}">
      {@render vor?.()}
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
    max-width: 1180px;
    margin: 0 auto;
    padding: 0 clamp(16px, 4vw, 40px);
  }
  /* Termine, Personen, Sammlung (ka-in, pe-in, sa-in) sind schmaler als die übrigen Seiten (mt-, nw-, pk-, oz-, ei-wrap) */
  .farbig-spalte {
    max-width: 1100px;
  }
  /* Wie body.sb-steht im Prototyp: Die Streifen der Blume am Rand stehen links, der Inhalt rückt daneben */
  @media (hover: hover) and (min-width: 1200px) and (max-width: 1860px) {
    .neben .spalte {
      margin-left: 360px;
      margin-right: 24px;
    }
  }
  .sammeln {
    display: inline-flex;
    align-items: center;
    min-height: 38px;
    padding: 6px 16px;
    border-radius: 999px;
    background: var(--s-x);
    color: #fff;
    font-weight: 600;
    text-decoration: none;
  }
  .erst {
    color: var(--muted);
  }
  .an {
    padding: 0;
    border: 0;
    background: none;
    color: var(--s-x);
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }
  .sammeln:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  /* Abstände wie im Prototyp, von der Datenstandzeile an gemessen */
  header {
    margin: 28px 0 14px;
  }
  h1 {
    margin: 0 0 8px;
    font-family: var(--font-schmal);
    font-size: 46px;
    font-weight: 600;
    line-height: 1;
    /* schmal steht in Schwarz; nur das Material (mp-detail) trägt die Farbe */
    color: var(--ink);
  }
  .leit {
    margin: 0;
    max-width: 62ch;
    color: var(--muted);
  }
  .material h1 {
    color: var(--s-x);
  }
  .farbig {
    margin: 18px 0 20px;
  }
  .farbig h1 {
    font-family: var(--font-titel);
    font-size: clamp(30px, 4.5vw, 44px);
    line-height: 1.1;
    color: var(--s-x);
  }
  .farbig .leit {
    max-width: 68ch;
    color: var(--leise);
  }
  .schlicht {
    margin-top: 41px;
  }
  .schlicht h1 {
    font-family: var(--font-text);
    font-size: 34px;
    font-weight: 700;
    line-height: 1.5;
    margin-bottom: 23px;
  }
  @media (max-width: 640px) {
    .schmal h1 {
      font-size: 38px;
    }
  }
</style>
