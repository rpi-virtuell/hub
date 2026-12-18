<script>
  // Ein Knopf statt der sechs Klassen des Prototyps. Farbe des Dings (--n-/--nx-/--nt-<ding>), sonst Blau.
  // Mit href ein Link auf eine Seite dieser App; Links nach außen gehen nur über ZurQuelle.
  import { resolve } from '$app/paths';

  /**
   * @type {{
   *   variante?: 'voll'|'rand'|'leise',
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen',
   *   href?: string,
   *   disabled?: boolean,
   *   type?: 'button'|'submit',
   *   onclick?: (e: MouseEvent) => void,
   *   children: import('svelte').Snippet
   * }}
   */
  let {
    variante = 'voll',
    ding = '',
    href = '',
    disabled = false,
    type = 'button',
    onclick,
    children
  } = $props();

  const farben = $derived(
    ding
      ? `--k-c: var(--n-${ding}); --k-x: var(--nx-${ding}); --k-t: var(--nt-${ding})`
      : '--k-c: var(--c-hub); --k-x: var(--x-hub); --k-t: var(--t-hub)'
  );
</script>

{#if href && !disabled}
  <!-- href ist ein Pfad dieser App; die Routen der Phase 2 kennt resolve() noch nicht -->
  <a class="knopf {variante}" style={farben} href={resolve(/** @type {'/'} */ (href))} {onclick}
    >{@render children()}</a
  >
{:else}
  <button class="knopf {variante}" style={farben} {type} {disabled} {onclick}
    >{@render children()}</button
  >
{/if}

<style>
  .knopf {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 18px;
    border: 1.5px solid transparent;
    border-radius: 999px;
    font: 600 15px/1.2 var(--font-text);
    text-decoration: none;
    cursor: pointer;
  }
  .voll {
    background: var(--k-x);
    color: #fff;
  }
  .rand {
    background: var(--card);
    border-color: var(--k-c);
    color: var(--k-x);
  }
  .leise {
    background: transparent;
    color: var(--k-x);
  }
  .rand:hover,
  .leise:hover {
    background: var(--k-t);
  }
  .knopf:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .knopf:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
