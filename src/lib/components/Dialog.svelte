<script>
  // Ein Dialog-Muster auf <dialog>: modal, Escape schließt, der Fokus kehrt zurück. Balken oben in der Farbe des Dings.
  /**
   * @type {{
   *   offen?: boolean,
   *   titel: string,
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen',
   *   children: import('svelte').Snippet
   * }}
   */
  let { offen = $bindable(false), titel, ding = '', children } = $props();

  const id = $props.id();
  /** @type {HTMLDialogElement} */
  let dlg;
  /** @type {HTMLElement | null} */
  let zurueck = null;

  $effect(() => {
    if (offen && !dlg.open) {
      zurueck = /** @type {HTMLElement | null} */ (document.activeElement);
      dlg.showModal();
    } else if (!offen && dlg.open) dlg.close();
  });

  // Escape und close() enden beide hier
  function geschlossen() {
    offen = false;
    zurueck?.focus();
    zurueck = null;
  }
</script>

<dialog
  bind:this={dlg}
  onclose={geschlossen}
  aria-labelledby="{id}-titel"
  style:--d-c={ding ? `var(--n-${ding})` : 'var(--c-hub)'}
  style:--d-x={ding ? `var(--nx-${ding})` : 'var(--x-hub)'}
>
  <header>
    <h2 id="{id}-titel">{titel}</h2>
    <button class="zu" type="button" aria-label="Schließen" onclick={() => (offen = false)}
      >×</button
    >
  </header>
  <div class="inhalt">{@render children()}</div>
</dialog>

<style>
  dialog {
    width: min(640px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    padding: 0;
    border: 0;
    border-top: 6px solid var(--d-c);
    border-radius: 8px;
    background: var(--card);
    color: var(--ink);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.45);
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 22px 0;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    color: var(--d-x);
  }
  .zu {
    min-width: 44px;
    min-height: 44px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font-size: 26px;
    line-height: 1;
    cursor: pointer;
  }
  .zu:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .inhalt {
    padding: 12px 22px 22px;
  }
</style>
