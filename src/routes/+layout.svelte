<script>
  // Schriften und Gewichte wie im Prototyp geladen (Google Fonts), jetzt lokal
  import '@fontsource/barlow/400.css';
  import '@fontsource/barlow/500.css';
  import '@fontsource/barlow/600.css';
  import '@fontsource/barlow-condensed/500.css';
  import '@fontsource/barlow-condensed/600.css';
  import '@fontsource/space-grotesk/500.css';
  import '@fontsource/space-grotesk/600.css';
  import '@fontsource/space-grotesk/700.css';
  import '$lib/styles/tokens.css';
  import '$lib/styles/basis.css';
  import Kopf from '$lib/components/Kopf.svelte';

  let { children } = $props();
</script>

<Kopf />
<main>
  {@render children()}
</main>
