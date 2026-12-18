<script>
  // Mein Profil (docs/daten.md „Anmeldung und Schreiben“; index.html: ichOpen, ichRender).
  // Eine Abfrage: die der Profilseite einer Person, dazu die eigenen Sammlungen (kind 30004).
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { resolve } from '$app/paths';
  import Seite from '$lib/components/Seite.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
  import MaterialKarte from '$lib/components/MaterialKarte.svelte';
  import BeitragKarte from '$lib/components/BeitragKarte.svelte';
  import TerminKarte from '$lib/components/TerminKarte.svelte';
  import Avatar from '$lib/personen/Avatar.svelte';
  import PersonProfil from '$lib/personen/PersonProfil.svelte';
  import { usePerson } from '$lib/personen/person.svelte.js';
  import ProfilBearbeiten from '$lib/ich/ProfilBearbeiten.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { abmelden, ich } from '$lib/stores/ich.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import { tagWert, tagWerte } from '$lib/helpers/tags.js';

  const hex = $derived(ich()?.hex);
  const person = usePerson(() => hex, {
    name: 'ich',
    mehr: (h) => [{ kinds: [30004], authors: [h], limit: 30 }]
  });
  const listen = useTimeline(() => (hex ? [{ kinds: [30004], authors: [hex] }] : null));
  const sammlungen = $derived(listen().filter((e) => tagWert(e, 'd').startsWith('sammlung')));
  const p = $derived(person.profil);
  const u = $derived(person.ueber);
  const pubs = $derived(
    [
      ...person.materialien.map((ev) => ({ ev, Karte: MaterialKarte })),
      ...person.beitraege.map((ev) => ({ ev, Karte: BeitragKarte })),
      ...person.termine.map((ev) => ({ ev, Karte: TerminKarte }))
    ]
      .toSorted((a, b) => b.ev.created_at - a.ev.created_at)
      .slice(0, 12)
  );
  const kontext = $derived(
    /** @type {[string, string[]][]} */ ([
      ['Bildungsbereich', u.bereiche],
      ['Fächer', u.faecher],
      ['Interessen', u.interessen],
      ['Orte', u.orte]
    ]).filter(([, l]) => l.length)
  );
  let bearbeiten = $state(false);

  // Beispielprofil (ADR-0017): ohne Anmeldung ein echtes Profil aus dem Projektteam, mit Einwilligung der Person.
  // Im Code steht nur ihr öffentlicher Schlüssel; Name, Bild und Veröffentlichungen kommen live aus ihrem Profil.
  const BEISPIEL_NPUB = 'npub17z3g7c3ef38mfpl3h3v0m5fu3n40j63vs7yj9ndne64eznzaqazq6n8ywp';
</script>

<svelte:head>
  {#if ich()}<title>Mein Profil · rpi-virtuell</title>{/if}
</svelte:head>

{#if !ich()}
  <section class="bsp" aria-label="Beispielprofil">
    <b>Beispielprofil</b>
    <span
      >So sieht ein Profil bei rpi-virtuell aus. Dieses Profil ist echt und wird mit Einwilligung
      der Person gezeigt. Dein eigenes siehst du nach der Anmeldung.</span
    >
    <span class="bsp-k">
      <Knopf onclick={() => (anmeldeDialog.offen = true)}>Anmelden</Knopf>
      <Knopf variante="rand" onclick={() => (anmeldeDialog.offen = true)}>Konto anlegen ›</Knopf>
    </span>
  </section>
  <PersonProfil npub={BEISPIEL_NPUB} />
{:else}
  <Seite
    titel="Mein Profil"
    ding="personen"
    stand={ich() ? person.stand : undefined}
    erneut={person.erneut}
  >
    {#if ich()}
      <div class="kopf">
        {#if p}<Avatar profil={p} gross />{/if}
        <div>
          <p class="du">Das bist du{ich()?.kannSignieren ? '' : ' · nur ansehen'}</p>
          <h2 class="name">{p ? p.name : ich()?.npub.slice(0, 14) + '…'}</h2>
          {#if u.about}<p class="about"><Inhalt text={u.about} /></p>{/if}
          {#if kontext.length}
            <p class="kontext">
              {#each kontext as [titel, l] (titel)}<span><b>{titel}:</b> {l.join(', ')}</span
                >{/each}
            </p>
          {/if}
          {#if p?.nip05 || p?.web}
            <p>
              <small
                >{[p.nip05, p.web.replace(/^https?:\/\//i, '')].filter(Boolean).join(' · ')}</small
              >
            </p>
          {/if}
          {#if !p}
            <p class="satz">
              {person.antwort
                ? 'Zu deinem Schlüssel liegt noch kein Profil vor.'
                : 'Die Relays antworten gerade nicht.'}
            </p>
          {/if}
          <p class="aktion">
            {#if ich()?.kannSignieren && person.antwort}
              <Knopf ding="personen" onclick={() => (bearbeiten = true)}
                >{p ? 'Profil bearbeiten' : 'Profil anlegen'}</Knopf
              >
            {/if}
            <Knopf href="/personen/{ich()?.npub}" ding="personen" variante="rand"
              >So sehen dich andere ›</Knopf
            >
            <Knopf variante="leise" onclick={abmelden}>Abmelden</Knopf>
          </p>
        </div>
      </div>

      <section>
        <h2>Meine Communities</h2>
        {#if person.comms.length}
          <p class="zeile">
            {#each person.comms as c (c.hex)}
              <a href={resolve('/communities/[npub]', { npub: c.npub })}>{c.name}</a>
            {/each}
            {#if person.weitere}<i>und {person.weitere} weitere</i>{/if}
          </p>
        {:else}
          <p class="leer">
            Du bist noch in keiner Community; beitreten kannst du in einem Community-Raum.
          </p>
        {/if}
      </section>

      <section>
        <h2>Meine Veröffentlichungen</h2>
        <p class="beitragen">
          <Beitragen was="beitrag" />
          <Beitragen was="material" />
          <Beitragen was="termin" />
        </p>
        {#if pubs.length}
          <div class="pubs">
            {#each pubs as x (x.ev.id)}<x.Karte ev={x.ev} />{/each}
          </div>
        {:else}
          <p class="leer">noch nichts veröffentlicht</p>
        {/if}
      </section>

      <section>
        <h2>Meine Sammlungen</h2>
        {#if sammlungen.length}
          <ul class="liste">
            {#each sammlungen as s (s.id)}
              <li>
                <b>{tagWert(s, 'title') || tagWert(s, 'd')}</b>
                <small>{tagWerte(s, 'a').length} Einträge</small>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="leer">noch keine Sammlung gespeichert</p>
        {/if}
        <p><Knopf href="/ich/sammlung" ding="material" variante="rand">Zur Sammlung ›</Knopf></p>
      </section>

      {#if hex && ich()?.kannSignieren}<ProfilBearbeiten bind:offen={bearbeiten} {hex} />{/if}
    {/if}
  </Seite>
{/if}

<style>
  .bsp {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin: 10px clamp(16px, 4vw, 40px) 0;
    padding: 14px 18px;
    background: var(--t-hub);
    border-left: 6px solid var(--c-hub);
    font-size: 15.5px;
  }
  .bsp b {
    font: 600 21px/1.2 var(--font-schmal);
    color: var(--x-hub);
  }
  .bsp > span:first-of-type {
    flex: 1 1 320px;
  }
  .bsp-k {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  /* .an-btn in der Fassung rpi-virtuell: eckig */
  .bsp-k :global(.knopf) {
    border-radius: 0;
  }
  .beitragen {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
  }
  .kopf {
    display: flex;
    gap: 20px;
    align-items: flex-start;
  }
  .kopf p {
    margin: 0 0 6px;
  }
  .du {
    font-size: 14px;
    font-weight: 600;
    color: var(--nx-personen);
  }
  .name {
    margin: 0 0 8px;
    font-size: 26px;
  }
  .about {
    max-width: 68ch;
    white-space: pre-line;
  }
  .kontext {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    font-size: 15px;
  }
  small {
    font-size: 14px;
    color: var(--muted);
  }
  .aktion {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 12px !important;
  }
  h2 {
    margin: 26px 0 10px;
    font: 600 20px/1.3 var(--font-titel);
    color: var(--nx-personen);
  }
  .zeile {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .zeile a,
  .zeile i {
    font-style: normal;
    font-size: 14px;
    font-weight: 600;
    border-radius: 999px;
    padding: 3px 12px;
    background: var(--nt-communities);
    color: var(--nx-communities);
    text-decoration: none;
  }
  .zeile a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .pubs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  .liste {
    margin: 0 0 10px;
    padding-left: 20px;
  }
  .leer {
    margin: 0 0 10px;
    color: var(--muted);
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
