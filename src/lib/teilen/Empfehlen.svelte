<script>
  // „In Communities empfehlen“ (ADR-0003): ein Repost des Events mit einem `h` je gewählter Community.
  // Empfehlen ist keine Nachnutzung und geht bei jeder Lizenz. Gesendet wird nur auf „Empfehlen“.
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from './FormDialog.svelte';
  import Teilen from './Teilen.svelte';
  import { empfehlen } from './teilen.js';

  /**
   * `onmeldung`: Ergebnis für die Statuszeile der Seite.
   * @type {{ offen: boolean, ev: import('nostr-tools').Event, onmeldung: (text: string) => void }}
   */
  let { offen = $bindable(), ev, onmeldung } = $props();

  /** @type {string[]} */
  let auswahl = $state([]);
  let laeuft = $state(false);
  let fehler = $state('');

  /** @param {() => void} zu */
  async function los(zu) {
    laeuft = true;
    fehler = '';
    try {
      const r = await empfehlen(ev, auswahl);
      const n = auswahl.length;
      if (!r.ok) {
        fehler = 'Kein Relay hat die Empfehlung angenommen.';
        return;
      }
      onmeldung(
        `Empfohlen in ${n} ${n === 1 ? 'Community' : 'Communities'}: angenommen von ${r.ok} von ${r.von} Relays.`
      );
      auswahl = [];
      zu();
    } catch (e) {
      fehler = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<FormDialog
  bind:offen
  titel="In Communities empfehlen"
  ding="material"
  geaendert={auswahl.length > 0}
  {laeuft}
>
  {#snippet children(/** @type {() => void} */ zu)}
    <Teilen
      bind:auswahl
      legende="Communities"
      hinweis="Eine Empfehlung für alle gewählten Communities; das Material bleibt, wie es ist."
    />
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <p class="fuss">
      <Knopf variante="leise" ding="material" disabled={laeuft} onclick={zu}>Abbrechen</Knopf>
      <Knopf ding="material" disabled={laeuft || !auswahl.length} onclick={() => los(zu)}
        >{laeuft ? 'Einen Moment …' : 'Empfehlen'}</Knopf
      >
    </p>
  {/snippet}
</FormDialog>
