<script>
  // Fehlerseite (unbekannte Adresse, Ladefehler): mit „Fehler melden“ als Rückmeldung.
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import Knopf from '$lib/components/Knopf.svelte';
  import { rueckmeldungOeffnen } from '$lib/rueckmeldung/dialog.svelte.js';

  const fehler = $derived([page.status, page.error?.message].filter(Boolean).join(' '));
</script>

<section class="fehlerseite">
  <h1>{page.status === 404 ? 'Diese Seite gibt es nicht' : 'Hier ist etwas schiefgegangen'}</h1>
  {#if page.error?.message}<p>{page.error.message}</p>{/if}
  <p class="reihe">
    <Knopf href={resolve('/')}>Zur Startseite</Knopf>
    <Knopf variante="rand" onclick={() => rueckmeldungOeffnen(fehler)}>Fehler melden</Knopf>
  </p>
</section>

<style>
  .fehlerseite {
    padding: 40px max(clamp(16px, 4vw, 40px), calc((100% - 1100px) / 2));
  }
  .reihe {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
</style>
