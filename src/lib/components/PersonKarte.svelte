<script>
  // Karte einer Person (index.html: peRender, karte): Bild, Name, Kurztext, Adresse, Communities, Knöpfe.
  // `kontakt`: schmale Karte der Voransicht „kontaktieren“ mit „Anschreiben“ statt „Folgen“.
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { unique } from '$lib/helpers/unique.js';
  import Knopf from './Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import Avatar from '$lib/personen/Avatar.svelte';

  /**
   * @type {{
   *   profil: import('$lib/helpers/profil.js').Profil,
   *   communities?: string[],
   *   kontakt?: boolean,
   *   gewaehlt?: boolean
   * }}
   */
  let { profil, communities = [], kontakt = false, gewaehlt = false } = $props();
</script>

<article class="karte" class:kontakt class:gewaehlt>
  <Avatar {profil} />
  <div class="koerper">
    <b>{profil.name}</b>
    {#if !kontakt}
      {#if profil.about}<p><Inhalt text={profil.about} ohneLinks /></p>{/if}
      {#if profil.nip05}<small>{profil.nip05}</small>{/if}
      {#if communities.length}
        <p class="chips">
          {#each unique(communities).slice(0, 4) as c (c)}<span>{c}</span>{/each}
        </p>
      {/if}
    {/if}
    <div class="act">
      {#if kontakt}
        <Knopf href="/personen/{profil.npub}/kontakt" ding="personen" variante="rand"
          >Anschreiben</Knopf
        >
      {/if}
      <Knopf href="/personen/{profil.npub}" ding="personen">Profil ansehen ›</Knopf>
      {#if !kontakt}<AktionKnopf
          was="folgen"
          ziel={profil.pk}
          name={profil.name}
          ding="personen"
        />{/if}
    </div>
  </div>
</article>

<style>
  .karte {
    display: flex;
    gap: 14px;
    align-items: stretch;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 16px 18px;
    background: var(--card);
    overflow-wrap: anywhere;
  }
  /* Knöpfe unten in jeder Karte, damit sie in einer Reihe auf gleicher Höhe stehen */
  .koerper {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .kontakt {
    padding: 10px 12px;
    gap: 10px;
  }
  .gewaehlt {
    outline: 3px solid var(--nx-personen);
  }
  b {
    display: block;
    margin-bottom: 4px;
    font: 600 17px/1.3 var(--font-titel);
  }
  p {
    margin: 0 0 6px;
    font-size: 14.5px;
    color: var(--ink);
  }
  small {
    display: block;
    font-size: 14px;
    color: var(--muted);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 6px 0;
  }
  .chips span {
    border-radius: 999px;
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-personen);
    color: var(--nx-personen);
  }
  /* die Knöpfe untereinander, gleich breit; der Hinweis zu „Folgen“ steht darunter */
  .act {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    max-width: 220px;
    margin-top: auto;
    padding-top: 10px;
  }
  @media (max-width: 560px) {
    .karte {
      flex-direction: column;
    }
  }
</style>
