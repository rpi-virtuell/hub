<script>
  // Lizenz als Pille: Ampel (lizenzAmpel) in voller Fläche, sonst offen, geschützt oder unbekannt
  // (lizenzStand); ohne Angabe „Lizenz nicht angegeben“. `gross` für die Detailseite.
  import { lizenzAmpel, lizenzLabel, lizenzStand } from '$lib/helpers/lizenz.js';

  /** @type {{ url: string, gross?: boolean }} */
  let { url, gross = false } = $props();
  const stand = $derived(lizenzStand(url));
  const ampel = $derived(lizenzAmpel(url));
</script>

<span class="pille {stand} {ampel}" class:gross>{lizenzLabel(url) || 'Lizenz nicht angegeben'}</span
>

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
  .gross {
    padding: 5px 16px;
    font-size: 16px;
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
  .gruen {
    background: var(--amp-gruen);
    color: var(--card);
  }
  .orange {
    background: var(--amp-orange);
    color: var(--amp-orange-x);
  }
  .rot {
    background: var(--amp-rot);
    color: var(--card);
  }
</style>
