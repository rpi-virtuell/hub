<script>
  // Startseite (ADR-0017, ADR-0020; index.html #v-start in der Fassung rpi-virtuell: MK_CLAIM, MK_FUEHR, startSatz):
  // Suchschlitz oben, große Blume mit einem Satz je Blatt, vier Antworten, „Worum es hier geht“, „Was gerade passiert“
  // und das Ökosystem. Die Mitte der Blume ist „ich“: ohne Anmeldung öffnet sie die Anmeldung, danach das Profil.
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Knopf from '$lib/components/Knopf.svelte';
  import Blume from '$lib/navigation/Blume.svelte';
  import { DINGE, ORTE, ortPfad } from '$lib/navigation/dinge.js';
  import { sucheSuchteil } from '$lib/suche/adresse.js';
  import { mitZuschnitt, zuschnittHex } from '$lib/zuschnitt/zuschnitt.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import { profilAus } from '$lib/helpers/profil.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import {
    PK_KINDS,
    PK_RELAYS,
    aktivitaeten,
    aktivitaetFilter,
    zeitRelativ
  } from '$lib/communities/aktivitaeten.js';
  import { PULS, initialen, pulsBand } from '$lib/communities/puls.js';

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
  const startSatz = $derived(
    ich()
      ? 'Die Mitte bist du: Dort kommst du zu deinem Profil. Du kannst jetzt auch veröffentlichen, erstellen, sammeln und mitreden.'
      : 'Die Mitte bist du: Dort meldest du dich an, um zu veröffentlichen, zu sammeln und mitzureden. Finden und lesen kannst du alles auch ohne Anmeldung.'
  );

  /** @param {SubmitEvent} e */
  function suchen(e) {
    e.preventDefault();
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- aufgelöster Pfad plus Suchteil
    goto(resolve('/suche') + sucheSuchteil({ q: wort }));
  }

  /** @type {HTMLElement | undefined} */
  let antworten = $state();
  function runter() {
    if (!antworten) return;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: antworten.getBoundingClientRect().top + window.scrollY - 12,
      behavior: ruhig ? 'auto' : 'smooth'
    });
  }

  // Was gerade passiert: dieselbe eine Abfrage wie die Aktivitäten (gleicher Name, also nicht doppelt binnen 60 s),
  // gestartet erst, wenn der Abschnitt in Sicht kommt.
  const HUB = CO_SCHLUESSEL.map((c) => c.hex);
  const ansicht = ladeAnsicht('aktivitaeten', aktivitaetFilter(HUB), { relays: PK_RELAYS });
  /** @type {HTMLElement | undefined} */
  let puls = $state();
  $effect(() => {
    if (!puls) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((x) => x.isIntersecting)) {
          io.disconnect();
          ansicht.start();
        }
      },
      { rootMargin: '300px' }
    );
    io.observe(puls);
    return () => io.disconnect();
  });
  const events = useTimeline(() => [{ kinds: [...PK_KINDS, 6] }]);
  const defs = useTimeline(() => [{ kinds: [10222] }]);
  const communities = $derived(new Set([...HUB, ...defs().map((ev) => ev.pubkey)]));
  // Nur Profile, die schon im eventStore liegen: keine zweite Abfrage für die Startseite
  const autoren = $derived([...new Set([...communities, ...events().map((ev) => ev.pubkey)])]);
  const profilEvents = useTimeline(() => [{ kinds: [0], authors: autoren }]);
  const profile = $derived(
    new Map(
      profilEvents()
        .map((ev) => profilAus(ev))
        .filter((p) => p !== null)
        .map((p) => [p.pk, p])
    )
  );
  /** @param {string} hex */
  const wer = (hex) => {
    const p = profile.get(hex);
    const co = CO_SCHLUESSEL.find((c) => c.hex === hex);
    return p ? { name: p.name, bild: p.bild } : co ? { name: co.name, bild: '' } : null;
  };
  /** @param {string} hex */
  const name = (hex) => wer(hex)?.name || npubFuer(hex).slice(0, 12) + '…';
  const band = $derived(
    pulsBand(events(), aktivitaeten(events(), communities, name), communities, wer)
  );
  const NAME = Object.fromEntries(PULS.map((p) => [p.ding, p.name]));

  /** @type {HTMLElement | undefined} */
  let raster = $state();
  /** @param {number} r */
  function blaettern(r) {
    if (!raster) return;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    raster.scrollBy({
      left: r * Math.max(250, raster.clientWidth * 0.8),
      behavior: ruhig ? 'auto' : 'smooth'
    });
  }

  const DING_WORT = {
    material: 'Material',
    termine: 'Termine',
    news: 'News',
    personen: 'Menschen',
    communities: 'Communities'
  };
</script>

<svelte:head><title>rpi-virtuell · Netzwerk</title></svelte:head>

{#snippet satz(
  /** @type {import('$lib/communities/aktivitaeten.js').Aktivitaet} */ a,
  ohneWer = false
)}
  {#each ohneWer ? a.teile.slice(2) : a.teile as t, i (i)}
    {#if t.href}<a href={resolve(t.href)}>{t.t}</a>{:else}{t.t}{/if}
  {/each}
  {#if a.zitat}<q>{a.zitat}</q>{/if}
{/snippet}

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
    <h1 class="leit">Dein Netzwerk für religionsbezogene Bildung</h1>
    <p class="fuehr">
      Die Blume führt dich zu Material, Terminen, News, Communities und Personen aus vielen
      Instituten und Netzwerken. <button type="button" class="runter" onclick={runter}
        >Mehr dazu weiter unten</button
      >
    </p>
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
        mitte={ich() ? 'Mein rpi-virtuell' : 'anmelden'}
        mitteHref={mitZuschnitt(resolve('/ich'), zuschnittHex())}
        onmitte={ich() ? undefined : () => (anmeldeDialog.offen = true)}
        onzeige={(d) => (gezeigt = d)}
      />
      <p
        class="satz"
        aria-live="polite"
        style:--hc={blatt ? `var(--n-${blatt.ding})` : 'var(--c-hub)'}
      >
        {blatt ? blatt.satz : startSatz}
      </p>
    </div>

    <ul class="antworten" bind:this={antworten}>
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

<section class="narrativ">
  <h2>Worum es hier geht</h2>
  <p>
    Hinter diesem Ort stehen Institute und Communities, die Fortbildung, Material und Austausch
    verantworten. Und er ist eine Einladung: Wer Religion unterrichtet oder vermittelt, kann hier
    mitmachen, nicht nur abholen.
  </p>
  <p>
    Offene Praktiken sind hier nicht ein Thema unter vielen, sondern das, was alles ordnet: Material
    wird weitergegeben, weiterbearbeitet und zurückgespielt. Was offen lizenziert ist, lässt sich
    übernehmen und in der Community weiterentwickeln; geschütztes Material darf dazu, bleibt aber
    beim Ansehen. Die offene Lizenz ist der Weg, nicht die Eintrittskarte.
  </p>
  <p>
    Zeig dich mit deinem Profil. Teile, was du hast: ein Material, einen Beitrag, einen Termin. Lade
    andere ein, daran weiterzuarbeiten.
  </p>
  <p class="einladung">
    {#if ich()}
      <Knopf variante="rand" href="/ich">Profil anlegen</Knopf>
    {:else}
      <Knopf variante="rand" onclick={() => (anmeldeDialog.offen = true)}>Profil anlegen</Knopf>
    {/if}
    <Beitragen was="material" knopf="Etwas teilen" />
    <Beitragen was="termin" knopf="Zu einem Termin einladen" />
  </p>
</section>

<section class="puls" aria-labelledby="puls-titel" bind:this={puls}>
  <h2 id="puls-titel">Was gerade passiert</h2>
  <p class="puls-leit">
    rpi-virtuell lebt von dem, was Menschen und Communities teilen, eintragen, kommentieren und
    besprechen. Das ist der Stand von eben.
  </p>
  <div class="puls-band">
    <button
      type="button"
      class="pfeil zurueck"
      aria-label="Zurück blättern"
      onclick={() => blaettern(-1)}>‹</button
    >
    <div class="raster" role="group" aria-labelledby="puls-titel" bind:this={raster}>
      {#each band as k (k.id)}
        {#if k.art === 'blase'}
          <div class="pc blase" style:--hc="var(--n-{k.ding})">
            <span class="pc-text">
              <small class="pc-art"><b>{NAME[k.ding]}</b> {k.kopf}</small>
              <span class="pc-kurz">{@render satz(k.akt)}</span>
              <time datetime={new Date(k.akt.zeit * 1000).toISOString()}
                >{zeitRelativ(k.akt.zeit)}</time
              >
            </span>
          </div>
        {:else}
          <div class="pc" style:--hc="var(--n-{k.ding})">
            <a
              class="pc-bild"
              href={resolve(/** @type {'/'} */ (k.href))}
              tabindex="-1"
              aria-hidden="true"
            >
              {#if k.rund}
                <span class="ring"
                  >{initialen(k.titel)}{#if k.bild}<img
                      src={k.bild}
                      alt=""
                      loading="lazy"
                      onerror={(e) => e.currentTarget.remove()}
                    />{/if}</span
                >
              {:else}
                {k.marke || initialen(k.titel)}{#if k.bild && !k.marke}<img
                    src={k.bild}
                    alt=""
                    loading="lazy"
                    onerror={(e) => e.currentTarget.remove()}
                  />{/if}
              {/if}
            </a>
            <span class="pc-text">
              <small class="pc-art"><b>{NAME[k.ding]}</b> {k.kopf}</small>
              <a class="pc-titel" href={resolve(/** @type {'/'} */ (k.href))}>{k.titel}</a>
              {#if k.akt}
                <span class="pc-kurz">{@render satz(k.akt, true)}</span>
                <time datetime={new Date(k.akt.zeit * 1000).toISOString()}
                  >{zeitRelativ(k.akt.zeit)}</time
                >
              {:else if k.kurz}<span class="pc-kurz"><Inhalt text={k.kurz} ohneLinks /></span>{/if}
            </span>
          </div>
        {/if}
      {:else}
        <p class="still">
          {ansicht.stand.art === 'laedt'
            ? 'Die Einträge werden geladen …'
            : ansicht.stand.art === 'leer'
              ? 'Die Relays antworten gerade nicht. Versuch es gleich noch einmal.'
              : 'Gerade ist es still.'}
        </p>
      {/each}
    </div>
    <button
      type="button"
      class="pfeil weiter"
      aria-label="Weiter blättern"
      onclick={() => blaettern(1)}>›</button
    >
  </div>
  <p class="mehr"><a href={resolve('/aktivitaeten')}>Alle Aktivitäten ansehen ›</a></p>
</section>

<section class="partner">
  <h2>Das Ökosystem von rpi-virtuell</h2>
  <p class="partner-leit">
    rpi-virtuell ist keine weitere Plattform. Er verbindet bestehende Angebote: Wer die
    rpi-virtuell-Steuerkonsole auf der eigenen Seite einbindet, wird Teil des Ökosystems. Auf jeder
    Seite hast du damit Tools und Abläufe, die du kennst. Von jeder Seite aus erreichst du alle
    anderen – und dein Profil nimmst du überall mit hin.
  </p>
  <h3>Wer zum Ökosystem von rpi-virtuell dazugehört</h3>
  <ul class="pgrid">
    {#each ORTE as o (o.id)}
      <li>
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- aufgelöster Pfad plus Zuschnitt -->
        <a class="pcard" href={mitZuschnitt(resolve(ortPfad(o)), zuschnittHex())}>
          <span class="cc" aria-hidden="true">{o.kurz}</span>
          <span>
            <span class="art">{o.art.join(' · ')}</span>
            <b>{o.name}</b>
            {#if o.unter}<small>{o.unter}</small>{/if}
            {#if o.bringt.length}
              <span
                class="bringt"
                title="Trägt bei: {o.bringt.map((d) => DING_WORT[d]).join(', ')}"
              >
                {#each o.bringt as d (d)}<i style:--c="var(--n-{d})"></i>{/each}
              </span>
            {/if}
            {#if !o.npub && !o.app}<span class="tag">Partner</span>{/if}
          </span>
        </a>
      </li>
    {/each}
  </ul>
  <p class="mehr"><a href={resolve('/suche')}>Zur vernetzten Suche ›</a></p>
</section>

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
    margin: 0 auto 4px;
    font: 600 clamp(19px, 4.6vw, 26px) / 1.2 var(--font-schmal);
    color: var(--ink);
  }
  .fuehr {
    max-width: 60ch;
    margin: 0 auto 12px;
    padding: 0 12px;
    font-size: 16px;
    line-height: 1.4;
  }
  .runter {
    min-height: 24px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }
  .runter:focus-visible,
  a:focus-visible,
  .pfeil:focus-visible,
  .raster:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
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
    padding: 84px 0 30px;
  }
  .satz {
    max-width: 560px;
    min-height: 3.2em;
    margin: 84px auto 0;
    padding: 12px 18px;
    border-left: 6px solid var(--hc);
    border-radius: 4px 14px 14px 4px;
    background: var(--card);
    font-size: 19px;
    line-height: 1.45;
    text-align: left;
  }
  @media (min-width: 1240px) {
    .blume {
      padding-bottom: 104px;
    }
    .satz {
      position: absolute;
      left: calc(50% + 318px);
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
  h2 {
    margin: 0 0 6px;
    font: 600 36px/1.15 var(--font-schmal);
  }
  .narrativ {
    max-width: 760px;
    margin: 0 auto;
    padding: 32px 24px;
  }
  .narrativ h2 {
    margin-bottom: 12px;
    font-size: 28px;
  }
  .narrativ p {
    margin: 0 0 14px;
    font-size: 19px;
    line-height: 1.6;
  }
  .narrativ .einladung {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 18px;
  }
  .puls,
  .partner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 28px clamp(16px, 4vw, 40px) 8px;
  }
  .partner {
    padding-top: 56px;
    padding-bottom: 64px;
  }
  .puls-leit {
    max-width: 760px;
    margin: 0 0 20px;
    font-size: 19px;
    line-height: 1.6;
  }
  .puls-band {
    position: relative;
  }
  .raster {
    display: flex;
    gap: 14px;
    padding: 4px 4px 14px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: thin;
  }
  .pc {
    display: flex;
    flex: 0 0 236px;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    border-top: 7px solid var(--hc);
    border-radius: 18px;
    background: color-mix(in srgb, var(--hc) 10%, var(--card));
    scroll-snap-align: start;
  }
  .pc-bild {
    position: relative;
    display: grid;
    place-items: center;
    height: 132px;
    overflow: hidden;
    background: color-mix(in srgb, var(--hc) 24%, var(--card));
    color: var(--ink);
    font: 600 44px/1 var(--font-schmal);
    text-decoration: none;
  }
  .pc-bild img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .ring {
    position: relative;
    display: grid;
    place-items: center;
    width: 86px;
    height: 86px;
    overflow: hidden;
    border: 5px solid var(--card);
    border-radius: 50%;
    background: color-mix(in srgb, var(--hc) 40%, var(--card));
    font-size: 28px;
  }
  .pc-text {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding: 10px 12px 14px;
  }
  .pc-art {
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }
  .pc-art b {
    color: var(--ink);
  }
  .pc-titel {
    display: -webkit-box;
    overflow: hidden;
    color: var(--ink);
    font: 600 21px/1.15 var(--font-schmal);
    text-decoration: none;
    overflow-wrap: anywhere;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  .pc-kurz {
    display: -webkit-box;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.4;
    overflow-wrap: anywhere;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  .blase .pc-kurz {
    margin: 2px 0 0;
    padding: 10px 12px;
    border: 1.5px solid color-mix(in srgb, var(--hc) 55%, var(--card));
    border-radius: 16px 16px 16px 4px;
    background: var(--card);
    font-size: 15px;
    -webkit-line-clamp: 8;
    line-clamp: 8;
  }
  .pc-kurz a {
    color: var(--ink);
    font-weight: 600;
  }
  .pc-kurz q {
    display: block;
    margin-top: 4px;
  }
  .pc time {
    color: var(--muted);
    font-size: 13px;
  }
  .pfeil {
    position: absolute;
    top: calc(50% - 30px);
    z-index: 2;
    width: 44px;
    height: 44px;
    border: 1.5px solid var(--line);
    border-radius: 50%;
    background: var(--card);
    box-shadow: 0 2px 10px color-mix(in srgb, var(--ink) 18%, transparent);
    color: var(--ink);
    font: 600 26px/1 var(--font-schmal);
    cursor: pointer;
  }
  .zurueck {
    left: -14px;
  }
  .weiter {
    right: -14px;
  }
  .still {
    margin: 12px 40px 0;
    color: var(--muted);
    font-size: 14px;
  }
  .mehr {
    margin: 18px 0 0;
    font-size: 17px;
  }
  .mehr a {
    color: var(--x-hub);
    font-weight: 600;
  }
  .partner-leit {
    max-width: 62ch;
    margin: 0 0 26px;
    color: var(--muted);
  }
  h3 {
    margin: 34px 0 14px;
    font: 600 24px/1.2 var(--font-schmal);
  }
  .pgrid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .pcard {
    display: flex;
    gap: 14px;
    align-items: center;
    height: 158px;
    padding: 16px;
    border: 1px solid var(--line);
    border-radius: 18px;
    background: var(--card);
    color: inherit;
    text-decoration: none;
  }
  .pcard:hover {
    border-color: var(--c-hub);
  }
  .cc {
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--muted) 12%, var(--card));
    box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--muted) 30%, var(--card));
    color: var(--ink);
    font: 600 18px var(--font-schmal);
  }
  .pcard .art {
    display: block;
    margin-top: 3px;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }
  .pcard b {
    display: block;
    font-size: 17px;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .pcard small {
    display: block;
    margin-top: 2px;
    color: var(--muted);
    font-size: 14px;
  }
  .bringt {
    display: flex;
    gap: 5px;
    margin-top: 7px;
  }
  .bringt i {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--c);
  }
  .tag {
    display: inline-block;
    margin-top: 6px;
    padding: 1px 8px;
    border-radius: 999px;
    background: var(--nt-material);
    color: var(--nx-material);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.3px;
  }
  @media (max-width: 700px) {
    .pfeil {
      display: none;
    }
    .pc {
      flex-basis: 78%;
    }
  }
</style>
