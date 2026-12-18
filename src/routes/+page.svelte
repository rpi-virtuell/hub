<script>
  // Startseite (ADR-0017, ADR-0020): Suchschlitz oben, große Blume mit einem Satz je Blatt, darunter vier Antworten.
  // Die Mitte ist „ich“: sie führt zum eigenen Profil, ohne Anmeldung zur Einladung dort.
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Knopf from '$lib/components/Knopf.svelte';
  import Blume from '$lib/navigation/Blume.svelte';
  import { DINGE } from '$lib/navigation/dinge.js';
  import { sucheSuchteil } from '$lib/suche/adresse.js';
  import { mitZuschnitt, zuschnittHex } from '$lib/zuschnitt/zuschnitt.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';

  const blaetter = $derived(
    DINGE.map((d) => ({
      ding: d.ding,
      label: d.name,
      href: mitZuschnitt(resolve(d.pfad), zuschnittHex())
    }))
  );

  let wort = $state('');
  let gezeigt = $state('');
  const blatt = $derived(DINGE.find((d) => d.ding === gezeigt));

  /** @param {SubmitEvent} e */
  function suchen(e) {
    e.preventDefault();
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- aufgelöster Pfad plus Suchteil
    goto(resolve('/suche') + sucheSuchteil({ q: wort }));
  }
</script>

<svelte:head><title>rpi-virtuell · Netzwerk</title></svelte:head>

<div class="stage">
  <!-- Große blasse Kreise an den Ecken wie auf der Startseite des Prototyps (.deco) -->
  <span
    class="deko"
    style="width:520px;height:520px;background:var(--n-material);right:-220px;top:-120px"
  ></span>
  <span
    class="deko"
    style="width:420px;height:420px;background:var(--n-communities);left:-200px;top:260px"
  ></span>
  <span
    class="deko"
    style="width:300px;height:300px;background:var(--n-termine);right:-60px;bottom:-140px"
  ></span>
  <section class="buehne">
    <h1 class="sr">rpi-virtuell</h1>
    <p class="leit">Keine weitere Plattform: rpi-virtuell verbindet, was es gibt.</p>
    <form class="suche" role="search" aria-label="Suche bei rpi-virtuell" onsubmit={suchen}>
      <label class="sr" for="start-suche">Wonach suchst du?</label>
      <input
        id="start-suche"
        type="search"
        autocomplete="off"
        maxlength="200"
        placeholder="Advent, Frieden, relilab"
        bind:value={wort}
      />
      <Knopf type="submit" variante="rand">Suchen</Knopf>
    </form>

    <div class="blume">
      <Blume
        {blaetter}
        mitteHref={mitZuschnitt(resolve('/ich'), zuschnittHex())}
        mitteUnter={ich() ? 'mein Profil' : 'anmelden'}
        onzeige={(d) => (gezeigt = d)}
      />
      <p
        class="satz"
        aria-live="polite"
        style:--hc={blatt ? `var(--n-${blatt.ding})` : 'var(--c-hub)'}
      >
        {blatt
          ? blatt.satz
          : 'Jedes Blatt führt zu einem Ding. Finden und lesen kannst du alles auch ohne Anmeldung.'}
      </p>
    </div>

    <ul class="antworten">
      <li>
        <b>Was du hier findest</b>Material, Termine und Artikel aus den religionspädagogischen
        Instituten und Communities, an einem Ort.
      </li>
      <li>
        <b>Was du hier tun kannst</b>Suchen, Eigenes teilen, Termine eintragen und Menschen finden,
        die an deinen Themen arbeiten.
      </li>
      <li>
        <b>Warum offen</b>Offenes Material darfst du an deine Lerngruppe anpassen und auf dich
        abstimmen. Was du teilst, erscheint überall dort, wo es gebraucht wird.
      </li>
      <li>
        <b>Was wir dir bieten</b>Kostenlose Beteiligung, technischen Support, Qualitätskriterien als
        Hilfe und gemeinsames Arbeiten.
      </li>
    </ul>
  </section>
</div>

<style>
  .stage {
    position: relative;
    overflow: hidden;
  }
  .deko {
    position: absolute;
    border-radius: 50%;
    opacity: 0.1;
    pointer-events: none;
  }
  .buehne {
    position: relative;
    max-width: 1180px;
    margin: 0 auto;
    padding: 18px clamp(16px, 4vw, 40px) 60px;
    text-align: center;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .leit {
    margin: 0 auto 10px;
    font: 600 clamp(15px, 3.7vw, 26px) / 1.2 var(--font-schmal);
    color: var(--ink);
  }
  .suche {
    display: flex;
    gap: 8px;
    max-width: 640px;
    margin: 6px auto 0;
  }
  .suche input {
    flex: 1;
    min-width: 0;
    padding: 15px 20px;
    border: 1.5px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 19px;
  }
  .suche input:focus-visible {
    outline: 3px solid var(--c-hub);
    outline-offset: 2px;
  }
  .blume {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60px 0 30px;
  }
  .satz {
    max-width: 560px;
    min-height: 3.2em;
    margin: 40px auto 0;
    padding: 12px 18px;
    border-left: 6px solid var(--hc);
    border-radius: 4px 14px 14px 4px;
    background: var(--card);
    font-size: 19px;
    line-height: 1.45;
    text-align: left;
  }
  @media (min-width: 1240px) {
    .satz {
      position: absolute;
      left: calc(50% + 260px);
      top: 50%;
      width: 280px;
      margin: 0;
      transform: translateY(-50%);
    }
  }
  .antworten {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    max-width: 1040px;
    margin: 26px auto 0;
    padding: 0;
    list-style: none;
    text-align: left;
  }
  .antworten li {
    padding: 18px 22px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--card);
    font-size: 19px;
    line-height: 1.5;
  }
  .antworten b {
    display: block;
    margin: 0 0 6px;
    font-size: 14px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--x-hub);
  }
  @media (max-width: 700px) {
    .antworten {
      grid-template-columns: 1fr;
    }
  }
</style>
