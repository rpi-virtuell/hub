<script>
  // Ein Knopf zum Mitmachen (index.html: akKnopf, aktion). Was schon vorliegt, steht statt des Knopfes da;
  // ohne Schlüssel bleibt er sichtbar, gesperrt und mit dem Weg zur Anmeldung. Gesendet wird nur auf Klick.
  import Knopf from '$lib/components/Knopf.svelte';
  import Dialog from '$lib/components/Dialog.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { aktionZustand } from './zustand.js';
  import { useEigene } from './eigene.svelte.js';
  import { folgen } from './folgen.js';
  import { beitreten } from './beitreten.js';
  import { zusagen } from './zusagen.js';
  import { gefaellt } from './gefaellt.js';
  import { sammlungSpeichern } from './sammlung-speichern.js';
  import { tagWert } from '$lib/helpers/tags.js';

  /**
   * @typedef {import('nostr-tools').Event} NostrEvent
   * @typedef {import('$lib/material/sammlung.js').Filter} Filter
   */

  const LABEL = {
    folgen: 'Folgen',
    beitreten: 'Beitreten',
    zusagen: 'Zusagen',
    vielleicht: 'Vielleicht',
    gefaellt: 'Gefällt mir',
    sammlung: 'Als Nostr-Liste speichern'
  };

  /**
   * `ziel`: Schlüssel (folgen, beitreten), Event (zusagen, vielleicht, gefaellt) oder Filter und Adressen (sammlung).
   * @type {{
   *   was: keyof typeof LABEL,
   *   ziel: string | NostrEvent | { f: Filter, adressen: string[] },
   *   name?: string,
   *   ding?: ''|'material'|'termine'|'news'|'communities'|'personen'
   * }}
   */
  let { was, ziel, name = '', ding = '' } = $props();

  const eigene = useEigene();
  const zielText = $derived.by(() => {
    if (typeof ziel === 'string') return ziel;
    if ('kind' in ziel) return `${ziel.kind}:${ziel.pubkey}:${tagWert(ziel, 'd')}`;
    return '';
  });
  const zustand = $derived(aktionZustand(was, zielText, ich()?.hex, eigene()));
  const kann = $derived(!!ich()?.kannSignieren);

  let laeuft = $state(false);
  let meldung = $state('');
  let frage = $state('');
  let fragOffen = $state(false);
  /** @type {((ja: boolean) => void) | null} */
  let antwort = null;

  /** @param {string} text @returns {Promise<boolean>} */
  function fragen(text) {
    frage = text;
    fragOffen = true;
    return new Promise((r) => (antwort = r));
  }
  /** @param {boolean} ja */
  function beantworten(ja) {
    const r = antwort;
    antwort = null;
    fragOffen = false;
    r?.(ja);
  }
  // Escape oder × schließen den Dialog: gilt als Nein
  $effect(() => {
    if (!fragOffen) beantworten(false);
  });

  function ausfuehren() {
    if (typeof ziel === 'string')
      return (was === 'folgen' ? folgen : beitreten)(ziel, name, fragen);
    if ('kind' in ziel) {
      if (was === 'gefaellt') return gefaellt(ziel);
      return zusagen(ziel, was === 'zusagen' ? 'accepted' : 'tentative');
    }
    return sammlungSpeichern(ziel.f, ziel.adressen, fragen);
  }

  async function tun() {
    laeuft = true;
    meldung = '';
    try {
      meldung = await ausfuehren();
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<span class="aktion">
  {#if zustand}
    <span class="zustand">{zustand}</span>
  {:else if kann}
    <Knopf variante="rand" {ding} disabled={laeuft} onclick={tun}
      >{laeuft ? 'Einen Moment …' : LABEL[was]}</Knopf
    >
  {:else}
    <Knopf variante="rand" {ding} disabled>{LABEL[was]}</Knopf>
    <small
      >geht nach der <button type="button" class="an" onclick={() => (anmeldeDialog.offen = true)}
        >Anmeldung</button
      ></small
    >
  {/if}
  {#if meldung}<small class="meldung" role="status">{meldung}</small>{/if}
</span>

<!-- erst ab der ersten Rückfrage: eine Liste mit vielen Knöpfen trägt sonst ebenso viele Dialoge -->
{#if frage}
  <Dialog bind:offen={fragOffen} titel={LABEL[was]} {ding}>
    <p>{frage}</p>
    <p class="knoepfe">
      <Knopf {ding} onclick={() => beantworten(true)}>Fortfahren</Knopf>
      <Knopf variante="leise" {ding} onclick={() => beantworten(false)}>Abbrechen</Knopf>
    </p>
  </Dialog>
{/if}

<style>
  /* Wie .an-knopf im Prototyp: der Hinweis steht unter dem Knopf, der Knopf ist so breit wie er */
  .aktion {
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }
  .aktion :global(button.knopf:disabled) {
    opacity: 1;
    background: var(--paper);
    color: var(--muted);
  }
  .zustand {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 4px;
    font-weight: 600;
    color: var(--muted);
  }
  small {
    font-size: 12px;
    color: var(--muted);
  }
  .meldung {
    color: var(--ink);
  }
  .an {
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
  .knoepfe {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
</style>
