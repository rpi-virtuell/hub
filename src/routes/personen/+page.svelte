<script>
  // Personen (docs/daten.md, „Verbraucher: Personen“): nur wer in der Personen-Liste steht.
  // Zwei Schritte: die Liste, dann Profile und Mitgliedschaften der Genannten.
  import { untrack } from 'svelte';
  import Seite from '$lib/components/Seite.svelte';
  import PersonKarte from '$lib/components/PersonKarte.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import { profilAus } from '$lib/helpers/profil.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import Gespraech from '$lib/personen/Gespraech.svelte';
  import {
    LISTE_FILTER,
    kurzHash,
    listeSchluessel,
    listeWaehlen,
    mitgliedschaften,
    neuesteJeAutor,
    profilFilter
  } from '$lib/personen/logik.js';

  const eins = ladeAnsicht('personen', LISTE_FILTER);
  $effect(() => eins.start());
  const listenEvents = useTimeline(() => LISTE_FILTER);
  const liste = $derived(listeWaehlen(listenEvents()));
  // Gesundheitsblick: ein Profil der Community-Schlüssel heißt, die Relays haben geantwortet.
  const antwort = $derived(listenEvents().some((e) => e.kind === 0));
  const pks = $derived(liste ? listeSchluessel(liste) : []);
  const filter2 = $derived(pks.length ? profilFilter(pks) : null);

  let zwei = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    if (!filter2) return;
    const f = filter2;
    untrack(() => {
      zwei = ladeAnsicht('personen:profile:' + kurzHash(pks), f);
      zwei.start();
    });
  });
  const zweiEvents = useTimeline(() => filter2);

  const personen = $derived.by(() => {
    const evs = zweiEvents();
    const profile = neuesteJeAutor(evs.filter((e) => e.kind === 0));
    const mitglied = neuesteJeAutor(evs.filter((e) => e.kind === 30000));
    return pks
      .map((pk) => {
        const k0 = profile.get(pk);
        const p = k0 && profilAus(k0);
        return p && !p.bot
          ? { p, comms: mitgliedschaften(mitglied.get(pk)).map((c) => c.name) }
          : null;
      })
      .filter((x) => x !== null);
  });

  const stand = $derived(zwei ? zwei.stand : eins.stand);
  const erneut = $derived(zwei ? zwei.start : eins.start);
</script>

<svelte:head><title>Personen · rpi-virtuell</title></svelte:head>

<Seite
  titel="Personen"
  ding="personen"
  zahl={liste ? `${personen.length} Personen` : ''}
  {stand}
  {erneut}
  leit="Menschen, die im Netzwerk sichtbar sein möchten: Lehrkräfte, Fortbildende, Forschende, Teams der Institute."
>
  <Gespraech />

  {#if liste}
    <p class="zahl">
      {personen.length}
      {personen.length === 1 ? 'Person' : 'Personen'} · Liste vom {datumKurz(liste.created_at)}
    </p>
    {#if personen.length}
      <div class="liste">
        {#each personen as { p, comms } (p.pk)}
          <div class="person">
            <PersonKarte profil={p} communities={comms} />
            <AktionKnopf was="folgen" ziel={p.pk} name={p.name} ding="personen" />
          </div>
        {/each}
      </div>
    {:else if stand.art === 'laedt'}
      <p class="satz">Die Profile werden geladen …</p>
    {:else}
      <p class="satz">Zu den Personen der Liste liegen noch keine Profile vor.</p>
    {/if}
  {:else if eins.stand.art === 'laedt'}
    <p class="satz">Die Personen werden geladen …</p>
  {:else if !antwort}
    <p class="satz">Die Relays antworten gerade nicht. Versuch es gleich noch einmal.</p>
  {:else}
    <p class="satz">
      Die Personen-Liste ist noch nicht angelegt. Hier erscheint nur, wer in dieser Liste steht.
    </p>
  {/if}

  <p class="hinweis">
    Hier stehen nur Menschen, die das Team mit ihrem Einverständnis in die Personen-Liste
    aufgenommen hat. Automatische Konten werden nicht gezeigt.
  </p>
</Seite>

<style>
  .zahl {
    margin: 0 0 12px;
    font-size: 14px;
    color: var(--muted);
  }
  .person {
    display: grid;
    grid-template-rows: 1fr auto;
    gap: 6px;
  }
  .liste {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
    margin: 0 0 12px;
  }
  .satz {
    margin: 0 0 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
  .hinweis {
    margin: 18px 0 8px;
    max-width: 68ch;
    font-size: 14px;
    color: var(--muted);
  }
</style>
