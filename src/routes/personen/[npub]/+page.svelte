<script>
  import { page } from '$app/state';
  import PersonProfil from '$lib/personen/PersonProfil.svelte';
</script>

<PersonProfil npub={page.params.npub ?? ''} />
