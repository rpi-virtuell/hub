<script>
  // Kachel der Übersicht wie im Prototyp (index.html: cyCards, cyAv): vorn Zeichen, Name, Kurztext, Art und
  // Bezug zum Ort; die Rückseite dreht sich bei Maus und Fokus herein (Antippen auf Touch) und trägt Text,
  // Mitgliederzahl, den Weg in den Raum und „Beitreten“. Die Kachel selbst führt nirgends hin.
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { resolve } from '$app/paths';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { ART_NAME } from './art.js';

  /**
   * @type {{ hex: string, name: string, about?: string, bild?: string, arten: string[], mitglieder: number,
   *   ort?: { id: string, name: string } | null, katalog?: boolean }}
   */
  let {
    hex,
    name,
    about = '',
    bild = '',
    arten,
    mitglieder,
    ort = null,
    katalog = false
  } = $props();

  const npub = $derived(npubFuer(hex));
  const kuerzel = $derived(
    (name.match(/[\p{L}\p{N}]+/gu) || [])
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || hex.slice(0, 2)
  );
  const kurz = $derived(about.length > 90 ? about.slice(0, 90).trimEnd() + '…' : about);
  let bildFehlt = $state(false);
  let gedreht = $state(false);

  /** @param {MouseEvent} e */
  function tippen(e) {
    // Mit der Maus dreht schon das Darüberfahren; Knöpfe und Links auf der Kachel behalten ihren Klick.
    if (!matchMedia('(hover: none)').matches) return;
    if (/** @type {HTMLElement} */ (e.target).closest('a, button')) return;
    gedreht = !gedreht;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Tastatur dreht über :focus-within) -->
<div class="kachel" class:gedreht onclick={tippen}>
  <div class="innen">
    <div class="seite vorn">
      <div class="av">
        <!-- Kürzel nur ohne Bild, sonst ragen seine Ecken hinter dem runden Bild hervor -->
        {#if bild && !bildFehlt}
          <img src={bild} alt="" loading="lazy" onerror={() => (bildFehlt = true)} />
        {:else}
          <span class="av-kuerzel">{kuerzel}</span>
        {/if}
      </div>
      <h3>{name}</h3>
      <p class="bio">
        {#if kurz}<Inhalt text={kurz} ohneLinks />{:else}Keine Beschreibung{/if}
      </p>
      {#if arten.length}
        <p class="arten">
          {#each arten as a (a)}<span>{ART_NAME[a]}</span>{/each}
        </p>
      {/if}
      <!-- vorn nur Text: ein Link hier drehte die Kachel beim Fokus weg -->
      {#if ort}<span class="rel">↔ Instanz: {ort.name}</span>{/if}
    </div>
    <div class="seite hinten">
      <div class="kopf">
        <small>Über die Community</small>
        {#if katalog}
          <a href="{resolve('/communities/[npub]', { npub })}?zu=katalog">Katalog ›</a>
        {/if}
      </div>
      <h3>{name}</h3>
      <p class="text">
        {#if about}<Inhalt text={about} ohneLinks />{:else}Keine Beschreibung{/if}
      </p>
      {#if mitglieder}<p class="meta">
          {mitglieder}
          {mitglieder === 1 ? 'Mitglied' : 'Mitglieder'}
        </p>{/if}
      {#if ort}
        <a class="rel" href={resolve('/orte/[kennung]', { kennung: ort.id })}
          >↔ Instanz: {ort.name} ›</a
        >
      {/if}
      <span class="platz"></span>
      <a class="raum" href={resolve('/communities/[npub]', { npub })}>Community-Raum öffnen ›</a>
      <div class="bei"><AktionKnopf was="beitreten" ziel={hex} {name} ding="communities" /></div>
    </div>
  </div>
</div>

<style>
  .kachel {
    position: relative;
    height: 370px;
    perspective: 1100px;
  }
  .innen {
    position: absolute;
    inset: 0;
    transition: transform 0.6s cubic-bezier(0.3, 0.9, 0.4, 1);
    transform-style: preserve-3d;
  }
  @media (hover: hover) {
    .kachel:hover .innen {
      transform: rotateY(180deg);
    }
  }
  .kachel:focus-within .innen,
  .kachel.gedreht .innen {
    transform: rotateY(180deg);
  }
  .seite {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px 20px 18px;
    border: 1px solid var(--line);
    background: var(--card);
    text-align: center;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    overflow: hidden;
  }
  .vorn {
    transform: rotateY(0deg);
  }
  .hinten {
    transform: rotateY(180deg);
    align-items: stretch;
    border-color: transparent;
    background: var(--nt-communities);
    text-align: left;
    color: var(--nx-communities);
  }
  /* Zeichen: zwei blasse Kreise, davor das Kürzel; ein Bild legt sich rund darüber */
  .av {
    position: relative;
    flex: 0 0 auto;
    width: 104px;
    height: 86px;
    margin: 2px 0 10px;
  }
  .av::before,
  .av::after {
    content: '';
    position: absolute;
    top: 4px;
    width: 58px;
    height: 58px;
    border-radius: 50%;
    background: var(--nx-communities);
    opacity: 0.2;
  }
  .av::before {
    left: 0;
  }
  .av::after {
    right: 0;
  }
  .av span,
  .av img {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 70px;
    height: 70px;
    transform: translate(-50%, -50%);
  }
  .av span {
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--nx-communities);
    color: var(--card);
    font: 600 25px var(--font-schmal);
  }
  .av img {
    box-sizing: border-box;
    border: 3px solid var(--card);
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--line);
    object-fit: cover;
    background: var(--card);
  }
  h3 {
    margin: 0 0 8px;
    font: 600 23px/1.1 var(--font-schmal);
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .bio {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    font-size: 15px;
    line-height: 1.45;
    color: var(--muted);
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  .arten {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 5px;
    margin: 10px 0 0;
  }
  .arten span {
    padding: 2px 9px;
    font-size: 12.5px;
    font-weight: 600;
    background: var(--nt-communities);
    color: var(--nx-communities);
  }
  .rel {
    align-self: center;
    margin-top: 10px;
    padding: 2px 10px;
    border: 1px solid var(--nt-communities);
    background: var(--card);
    font-size: 13px;
    font-weight: 600;
    color: var(--nx-communities);
    text-decoration: none;
  }
  .hinten .rel {
    align-self: flex-start;
  }
  .kopf {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .kopf small {
    font: 600 14px var(--font-schmal);
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }
  .kopf a {
    font-size: 14px;
    font-weight: 600;
    color: var(--nx-communities);
    white-space: nowrap;
  }
  .hinten h3 {
    margin: 2px 0 8px;
  }
  .text {
    display: -webkit-box;
    margin: 0 0 6px;
    overflow: hidden;
    font-size: 15px;
    line-height: 1.45;
    color: var(--ink);
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
  }
  .meta {
    margin: 0;
    font-size: 13.5px;
  }
  .platz {
    flex: 1;
  }
  .raum {
    margin-top: 8px;
    padding: 9px 24px;
    background: var(--c-hub);
    color: var(--card);
    font-size: 15px;
    font-weight: 600;
    text-align: center;
    text-decoration: none;
  }
  .bei {
    display: flex;
    justify-content: center;
    margin-top: 14px;
  }
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .innen {
      transition: none;
    }
  }
</style>
