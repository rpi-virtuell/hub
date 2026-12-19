<script>
  // Voransicht „Kontakt aufnehmen“ (index.html: peSchreib). Sendet nichts, speichert nichts.
  import { page } from '$app/state';
  import Seite from '$lib/components/Seite.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import { hexAusNpub, npubFuer } from '$lib/helpers/adresse.js';
  import Avatar from '$lib/personen/Avatar.svelte';
  import Ungueltig from '$lib/personen/Ungueltig.svelte';
  import { usePerson } from '$lib/personen/person.svelte.js';
  import PersonenListe from '$lib/personen/PersonenListe.svelte';
  import { useGefuege } from '$lib/suche/gefuege.svelte.js';

  const npub = $derived(page.params.npub ?? '');
  const hex = $derived.by(() => {
    const h = hexAusNpub(npub);
    return h && npubFuer(h) === npub ? h : null;
  });
  const person = usePerson(() => hex);
  const p = $derived(person.profil);
  const gef = useGefuege();
</script>

<svelte:head><title>Kontakt aufnehmen · rpi-virtuell</title></svelte:head>

<Seite
  titel="Kontakt aufnehmen"
  ding="personen"
  stand={person.stand}
  erneut={person.erneut}
  leit="Wähle eine Person und schreib ihr. Das ist eine Voransicht: Sie zeigt, wie es gedacht ist."
>
  <div class="zwei">
    <div>
      <PersonenListe k={gef.k} laedt={gef.ansicht.stand.art === 'laedt'} kontakt an={hex} />
    </div>
    <div>
      {#if !hex}
        <Ungueltig satz="Kein gültiges Profil in der Adresse." />
      {:else if p && !p.bot}
        <section class="schreib" aria-labelledby="psTitel">
          <h2 id="psTitel">Nachricht</h2>
          <p class="an">
            <span>An</span>
            <Avatar profil={p} klein />
            <b>{p.name}</b>
            <Knopf href="/personen/{npub}" ding="personen" variante="leise">Profil ansehen ›</Knopf>
          </p>
          <div class="verlauf">Hier steht später euer Gespräch.</div>
          <label for="psText">Nachricht</label>
          <textarea id="psText" rows="4" maxlength="2000" placeholder="Nachricht an {p.name}"
          ></textarea>
          <p class="fuss">
            <Knopf ding="personen" disabled>Senden</Knopf>
            <small
              >Voransicht: Nachrichten lassen sich hier noch nicht senden. Geplant sind private
              Nachrichten, die nur ihr beide lesen könnt.</small
            >
          </p>
        </section>
      {:else if p}
        <Ungueltig
          satz="Dieses Konto ist ein automatisches Konto und nimmt keine Nachrichten an."
        />
      {:else if !person.stand || person.stand.art === 'laedt'}
        <p class="satz">Profil wird geladen …</p>
      {:else if !person.antwort}
        <Ungueltig satz="Die Relays antworten gerade nicht." />
      {:else}
        <Ungueltig satz="Zu diesem Schlüssel liegt kein Profil vor." />
      {/if}
    </div>
  </div>
</Seite>

<style>
  .zwei {
    display: grid;
    grid-template-columns: minmax(260px, 360px) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }
  @media (max-width: 760px) {
    .zwei {
      grid-template-columns: 1fr;
    }
  }
  .schreib {
    position: sticky;
    top: 12px;
    padding: 4px 18px 16px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
  }
  h2 {
    margin: 12px 0 8px;
    font: 600 20px/1.3 var(--font-titel);
    color: var(--nx-personen);
  }
  .an {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0;
  }
  .an > span,
  small {
    font-size: 14px;
    color: var(--muted);
  }
  .verlauf {
    display: grid;
    place-items: center;
    min-height: 180px;
    margin: 12px 0;
    padding: 12px;
    border: 1px dashed var(--line);
    border-radius: 10px;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
  label {
    display: block;
    margin: 0 0 4px;
    font-weight: 600;
  }
  textarea {
    box-sizing: border-box;
    width: 100%;
    padding: 10px 12px;
    border: 1.5px solid var(--line);
    border-radius: 10px;
    font: inherit;
    color: var(--ink);
    background: var(--card);
  }
  textarea:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .fuss {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin: 10px 0 0;
  }
  .fuss small {
    flex: 1 1 240px;
    line-height: 1.4;
  }
  .satz {
    margin: 0 0 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
</style>
