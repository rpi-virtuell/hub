<script>
  import { page } from '$app/state';
  import TerminAnsicht from '$lib/termine/TerminAnsicht.svelte';
</script>

<!-- neu aufbauen, wenn nur der naddr wechselt: jede Adresse hat ihre eigene Abfrage -->
{#key page.params.naddr}
  <TerminAnsicht naddr={page.params.naddr ?? ''} />
{/key}
