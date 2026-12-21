<script>
  // Rückmeldung als öffentliches Issue im Repo der Seite, signiert mit dem eigenen Konto (nach edufeed-app ReportIssueModal).
  import { page } from '$app/state';
  import { version } from '$app/environment';
  import Knopf from '$lib/components/Knopf.svelte';
  import FormDialog from '$lib/teilen/FormDialog.svelte';
  import { senden } from '$lib/stores/senden.js';
  import { REPO, issueLink, issueVorlage, kontextAus } from './issue.js';
  import { rueckmeldung } from './dialog.svelte.js';

  /** @type {{ offen: boolean }} */
  let { offen = $bindable() } = $props();

  // Festgehalten beim Öffnen: die Seite, auf der die Rückmeldung entstand
  const kontext = kontextAus({
    pfad: page.url.pathname,
    version,
    userAgent: navigator.userAgent,
    fehler: rueckmeldung.fehler
  });

  let art = $state(/** @type {'fehler'|'idee'} */ (rueckmeldung.fehler ? 'fehler' : 'idee'));
  let betreff = $state('');
  let text = $state('');
  let laeuft = $state(false);
  let meldung = $state('');
  let href = $state('');
  const fertig = $derived(!!href);
  const bereit = $derived(!!betreff.trim() && !!text.trim() && !laeuft);

  async function los() {
    if (!bereit) return;
    laeuft = true;
    meldung = '';
    try {
      const r = await senden(issueVorlage({ betreff, text, art, kontext }), [...REPO.relays]);
      if (r.ok > 0) {
        meldung = 'Danke! Deine Rückmeldung ist angekommen.';
        href = issueLink(r.ev);
      } else meldung = 'Keines der Relays hat die Rückmeldung angenommen.';
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
</script>

<FormDialog
  bind:offen
  titel="Rückmeldung geben"
  ding=""
  geaendert={!fertig && !!(betreff.trim() || text.trim())}
  {laeuft}
>
  {#snippet children(/** @type {() => void} */ zu)}
    <p class="reihe">
      <label><input type="radio" bind:group={art} value="fehler" /> Fehler</label>
      <label><input type="radio" bind:group={art} value="idee" /> Idee</label>
    </p>
    <label class="feld" for="rm-betreff">Betreff *</label>
    <input id="rm-betreff" bind:value={betreff} />
    <label class="feld" for="rm-text">Was ist passiert, was wünschst du dir? *</label>
    <textarea id="rm-text" bind:value={text}></textarea>
    <p class="hinweis">
      Die Rückmeldung ist öffentlich und mit deinem Konto unterschrieben. Angehängt wird:
    </p>
    <pre class="kontext">{kontext}</pre>

    {#if meldung}
      <p class="ergebnis" role="status">
        {meldung}
        {#if href}<a {href} target="_blank" rel="external noopener noreferrer"
            >Deine Rückmeldung ansehen ›</a
          >{/if}
      </p>
    {/if}
    <p class="fuss">
      {#if fertig}
        <Knopf onclick={zu}>Schließen</Knopf>
      {:else}
        <Knopf variante="leise" onclick={zu}>Abbrechen</Knopf>
        <Knopf disabled={!bereit} onclick={los}
          >{laeuft ? 'Einen Moment …' : 'Rückmeldung senden'}</Knopf
        >
      {/if}
    </p>
  {/snippet}
</FormDialog>

<style>
  .kontext {
    margin: 4px 0 0;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--paper);
    color: var(--muted);
    font-size: 13px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
