<script>
  // Material: die Seite des Materialpools im Rahmen über der ganzen Seite (index.html: mtOpen, #mtRahmen,
  // .ort-zeile); Blume und Wege am Rand bleiben darüber. Eine eigene Materialliste ist ein eigenes
  // Vorhaben nach dem Umbau (Entwurf, Abschnitt 7).
  import { MT_POOL } from '$lib/config/quellen.js';
  import ZurQuelle from '$lib/components/ZurQuelle.svelte';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
</script>

<h1 class="unsichtbar">Material</h1>
<iframe
  src={MT_POOL}
  title="Materialpool"
  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
  referrerpolicy="no-referrer"
></iframe>
<p class="ort-zeile" role="status">
  <span>Du bist im <b>Materialpool</b></span><Beitragen
    was="material"
    zeile="Material teilen"
  /><ZurQuelle href={MT_POOL} />
</p>

<style>
  iframe {
    position: fixed;
    inset: 0;
    z-index: 20;
    width: 100%;
    height: 100%;
    border: 0;
    background: var(--card);
  }
  .ort-zeile {
    position: fixed;
    z-index: 60;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 4px 16px;
    max-width: calc(100vw - 190px);
    margin: 0;
    padding: 8px 18px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--card);
    font-size: 15px;
    box-shadow: 0 6px 22px color-mix(in srgb, var(--ink) 35%, transparent);
  }
  .ort-zeile :global(.quelle) {
    color: var(--card);
  }
  .ort-zeile :global(.quelle:focus-visible) {
    outline-color: var(--card);
  }
  .unsichtbar {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* Die Leiste ist dunkel; unter dem Abdunkeln eines Dialogs fiele das kaum auf, darum blasst sie dann aus. */
  :global(body:has(dialog[open])) .ort-zeile {
    opacity: 0.35;
    transition: opacity 0.15s;
  }
</style>
