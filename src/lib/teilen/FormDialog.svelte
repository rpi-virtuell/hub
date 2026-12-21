<script>
  // Die drei Formulare im einen Dialog-Muster. Schließen mit Eingaben fragt nach; nach dem Verwerfen
  // baut der Aufrufer das Formular ab ({#if offen}), es bleibt nichts halb Getipptes.
  import Dialog from '$lib/components/Dialog.svelte';

  /**
   * @type {{
   *   offen: boolean,
   *   titel: string,
   *   ding: ''|'material'|'termine'|'news',
   *   geaendert: boolean,
   *   laeuft?: boolean,
   *   children: import('svelte').Snippet<[() => void]>
   * }}
   */
  let { offen = $bindable(), titel, ding, geaendert, laeuft = false, children } = $props();

  let innen = $state(true);
  $effect(() => {
    if (innen || !offen) return;
    // Während des Sendens bleibt der Dialog offen, sonst ginge das Ergebnis verloren.
    if (laeuft) innen = true;
    else if (geaendert && !confirm('Deine Eingaben gehen verloren. Verwerfen?')) innen = true;
    else offen = false;
  });
</script>

<Dialog bind:offen={innen} {titel} {ding}>
  <!-- children bekommt „zu“: Schließen wie mit × (mit Rückfrage bei Eingaben) -->
  <div class="formular">{@render children(() => (innen = false))}</div>
</Dialog>

<style>
  .formular :global(label.feld),
  .formular :global(.feld) {
    display: block;
    margin: 14px 0 4px;
    font-weight: 600;
  }
  .formular :global(input:not([type='checkbox']):not([type='radio'])),
  .formular :global(textarea),
  .formular :global(select) {
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border: 1.5px solid var(--line);
    border-radius: 6px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
  }
  .formular :global(textarea) {
    min-height: 90px;
  }
  .formular :global(.reihe) {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .formular :global(.reihe > input) {
    flex: 1 1 140px;
    width: auto;
  }
  .formular :global(.fehler) {
    margin: 4px 0 0;
    color: var(--nx-news);
    font-weight: 600;
  }
  .formular :global(.hinweis) {
    margin: 4px 0;
    color: var(--muted);
  }
  .formular :global(.chips) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }
  .formular :global(.chips li) {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 4px 2px 10px;
    border-radius: 999px;
    background: var(--paper);
    border: 1px solid var(--line);
  }
  .formular :global(.chips button) {
    min-width: 32px;
    min-height: 32px;
    border: 0;
    background: none;
    color: var(--ink);
    cursor: pointer;
  }
  .formular :global(.fuss) {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 22px;
  }
  .formular :global(.ergebnis) {
    margin-top: 16px;
    padding: 10px 12px;
    border-radius: 6px;
    background: var(--paper);
  }
</style>
