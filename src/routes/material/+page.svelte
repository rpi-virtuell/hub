<script>
  // Material: die Seite des Materialpools im Rahmen (index.html: mtOpen, #mtRahmen). Eine eigene
  // Materialliste ist ein eigenes Vorhaben nach dem Umbau (Entwurf, Abschnitt 7).
  import { MT_POOL } from '$lib/config/quellen.js';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
</script>

<h1 class="unsichtbar">Material</h1>
<p class="leiste"><Beitragen was="material" /></p>
<iframe
  src={MT_POOL}
  title="Materialpool"
  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
  referrerpolicy="no-referrer"
></iframe>

<style>
  iframe {
    display: block;
    width: 100%;
    /* Höhe der Kopfleiste: 46px Blume plus 2 × 14px Abstand, dazu die Leiste mit 64px */
    height: calc(100dvh - 138px);
    border: 0;
    background: var(--card);
  }
  .leiste {
    display: flex;
    justify-content: flex-end;
    min-height: 44px;
    margin: 0;
    padding: 10px 16px;
  }
  .unsichtbar {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
