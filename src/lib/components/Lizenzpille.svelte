<script>
  // Lizenz als Pille: offen, geschützt oder unbekannt (lizenzStand); ohne Angabe „Lizenz nicht angegeben“.
  import { lizenzLabel, lizenzStand } from '$lib/helpers/lizenz.js';

  /** @type {{ url: string }} */
  let { url } = $props();
  const stand = $derived(lizenzStand(url));
</script>

<span class="pille {stand}">{lizenzLabel(url) || 'Lizenz nicht angegeben'}</span>

<style>
  .pille {
    display: inline-block;
    max-width: 100%;
    border-radius: 999px;
    padding: 2px 10px;
    font-size: 13px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .offen {
    background: var(--lic-offen);
    color: var(--lic-offen-x);
  }
  .geschuetzt {
    background: var(--lic-geschuetzt);
    color: var(--lic-geschuetzt-x);
  }
  .unbekannt {
    background: var(--lic-unbekannt);
    color: var(--lic-unbekannt-x);
  }
</style>
