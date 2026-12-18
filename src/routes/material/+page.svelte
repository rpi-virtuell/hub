<script>
  // Material: die Seite des Materialpools im Rahmen (index.html: mtOpen, #mtRahmen). Eine eigene
  // Materialliste ist ein eigenes Vorhaben nach dem Umbau (Entwurf, Abschnitt 7).
  import { MT_POOL } from '$lib/config/quellen.js';
</script>

<h1 class="unsichtbar">Material</h1>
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
    /* Höhe der Kopfleiste: 46px Blume plus 2 × 14px Abstand */
    height: calc(100dvh - 74px);
    border: 0;
    background: var(--card);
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
