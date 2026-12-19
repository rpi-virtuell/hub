<script>
  // Falscher npub in der Adresse oder keine Relay-Antwort: Satz und Rückweg zu den Personen.
  import Knopf from '$lib/components/Knopf.svelte';
  /** @type {{ satz: string }} */
  let { satz } = $props();
</script>

<p class="satz">{satz}</p>
<p><Knopf href="/personen" ding="personen">Zu den Personen ›</Knopf></p>

<style>
  .satz {
    margin: 0 0 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
</style>
