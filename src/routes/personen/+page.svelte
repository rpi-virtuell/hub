<script>
  // Personen (ADR-0017 „Alle Personen“; index.html: peRender): alle Menschen des Beziehungsgefüges mit Profil und
  // mindestens einer Verbindung, ohne automatische Konten und ohne die Ausschlussliste. Abfrage wie die Suche.
  import { resolve } from '$app/paths';
  import Seite from '$lib/components/Seite.svelte';
  import { FO_NPUB } from '$lib/config/quellen.js';
  import Gespraech from '$lib/personen/Gespraech.svelte';
  import PersonenListe from '$lib/personen/PersonenListe.svelte';
  import { personenAus } from '$lib/suche/gefuege.js';
  import { useGefuege } from '$lib/suche/gefuege.svelte.js';

  const gef = useGefuege();
  const zahl = $derived(personenAus(gef.k).length);
</script>

<svelte:head><title>Personen · rpi-virtuell</title></svelte:head>

<Seite
  titel="Personen"
  ding="personen"
  zahl={zahl ? `${zahl} Personen` : ''}
  stand={gef.ansicht.stand}
  erneut={gef.ansicht.start}
  leit="Alle Menschen, die im Netzwerk sichtbar sind: Lehrkräfte, Fortbildende, Forschende, Teams der Institute."
>
  <Gespraech />
  <PersonenListe k={gef.k} laedt={gef.ansicht.stand.art === 'laedt'} />
  <p class="hinweis">
    Nicht gezeigt werden automatische Konten und einzelne Konten, die das Team ausnimmt, weil sie
    nicht zu religionsbezogener Bildung gehören. Das Projektteam von FOERBICO steht im
    <a href={resolve('/communities/[npub]', { npub: FO_NPUB })}>Schaufenster der OER-Community</a>.
  </p>
</Seite>

<style>
  .hinweis {
    margin: 18px 0 8px;
    max-width: 68ch;
    font-size: 14px;
    color: var(--muted);
  }
  .hinweis a {
    color: var(--nx-personen);
  }
</style>
