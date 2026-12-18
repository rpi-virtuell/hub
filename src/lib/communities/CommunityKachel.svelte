<script>
  // Kachel der Übersicht: wie CommunityKarte, dazu Art und Mitgliederzahl aus dem Datenraum.
  import Karte from '$lib/components/Karte.svelte';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { ART_NAME } from './art.js';

  /**
   * @type {{ hex: string, name: string, about?: string, bild?: string, arten: string[], mitglieder: number }}
   */
  let { hex, name, about = '', bild = '', arten, mitglieder } = $props();
</script>

<Karte href="/communities/{npubFuer(hex)}" ding="communities" {bild}>
  <b>{name}</b>
  {#if about}<p class="text">{about}</p>{/if}
  {#if arten.length}
    <p class="arten">
      {#each arten as a (a)}<span>{ART_NAME[a]}</span>{/each}
    </p>
  {/if}
  {#if mitglieder}<p>{mitglieder} {mitglieder === 1 ? 'Mitglied' : 'Mitglieder'}</p>{/if}
</Karte>

<style>
  .arten {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .arten span {
    border-radius: 999px;
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-communities);
    color: var(--nx-communities);
  }
</style>
