<script>
  // Freier Text aus einem Event mit kurzen Links statt roher Adressen und Nostr-Codes (helpers/inhalt.js).
  // Nur über Vorlagen, kein {@html}. `ohneLinks` für Text in Karten, die selbst ein Link sind:
  // dann nur Bezeichnungen und keine Nachfrage bei den Relays.
  import { resolve } from '$app/paths';
  import { darstellung, verweiseAus, zerlege } from '$lib/helpers/inhalt.js';
  import { useVerweise } from '$lib/stores/timeline.svelte.js';

  /** @type {{ text: unknown, ohneLinks?: boolean }} */
  let { text, ohneLinks = false } = $props();
  const teile = $derived(zerlege(text));
  const finde = useVerweise(() => (ohneLinks ? [] : verweiseAus(teile)));
</script>

{#each teile as t, i (i)}{#if t.art === 'text'}{t.text}{:else}{@const d = darstellung(
      t,
      t.art === 'nostr' ? finde(t) : undefined
    )}{#if ohneLinks || !d.href}<span class="verweis {d.ding ? 'v-' + d.ding : ''}">{d.text}</span
      >{:else if d.extern}<a
        class="verweis"
        href={d.href}
        title={d.titel}
        target="_blank"
        rel="external noopener noreferrer nofollow">{d.text}</a
      >{:else}<a
        class="verweis {d.ding ? 'v-' + d.ding : ''}"
        href={resolve(/** @type {'/'} */ (d.href))}>{d.text}</a
      >{/if}{/if}{/each}
