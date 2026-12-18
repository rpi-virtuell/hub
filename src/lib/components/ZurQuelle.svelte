<script>
  // Der einzige Link nach außen (Übergabe, Regel 2): nur wenn der Inhalt selbst eine http(s)-Herkunft nennt.
  import { sichereUrl } from '$lib/helpers/sichere-url.js';

  /** @type {{ href: string }} */
  let { href } = $props();
  const ziel = $derived(sichereUrl(href));
</script>

{#if ziel}
  <a class="quelle" href={ziel} target="_blank" rel="external noopener noreferrer">Zur Quelle ›</a>
{/if}

<style>
  .quelle {
    font-weight: 600;
    color: var(--x-hub);
  }
  .quelle:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
</style>
