<script>
  // Eine Sammlung (kind 30003; docs/daten.md „Verbraucher: Sammlungen“). Erst die Liste mit dem Profil
  // ihres Besitzers, dann alle Einträge in einer gebündelten Abfrage.
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfile, useTimeline } from '$lib/stores/timeline.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { naddrLesen } from '$lib/material/naddr.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { tagWert } from '$lib/helpers/tags.js';
  import { aufloesen, kurzHash } from '$lib/communities/katalog.js';
  import { zielFilter } from '$lib/loaders/community.js';
  import { SAMMLUNG_KIND, listenEintraege, sammlungKurz } from '$lib/sammlungen/logik.js';
  import { ausSammlung } from '$lib/aktionen/sammeln.js';
  import Seite from '$lib/components/Seite.svelte';
  import Inhalt from '$lib/components/Inhalt.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import MaterialKarte from '$lib/components/MaterialKarte.svelte';

  const adr = $derived(naddrLesen(page.params.naddr, SAMMLUNG_KIND));
  const listenFilter = $derived(
    adr ? [{ kinds: [SAMMLUNG_KIND], authors: [adr.pk], '#d': [adr.d], limit: 2 }] : null
  );
  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    ansicht = null;
    if (!adr || !listenFilter) return;
    const a = ladeAnsicht(`sammlung-liste:${adr.pk}:${adr.d}`, [
      ...listenFilter,
      { kinds: [0], authors: [adr.pk], limit: 1 }
    ]);
    ansicht = a;
    a.start();
  });
  const liste = useTimeline(() => listenFilter);
  const ev = $derived(liste()[0]);
  const s = $derived(ev ? sammlungKurz(ev) : null);
  const besitzer = useProfile(() => adr?.pk);

  const roh = $derived(ev ? listenEintraege(ev) : { eintraege: [], unaufloesbar: 0 });
  const zf = $derived(zielFilter(roh.eintraege));
  const zielAnsicht = $derived(
    adr && zf.length
      ? ladeAnsicht(
          `sammlung-eintraege:${adr.pk}:${adr.d}:${kurzHash(roh.eintraege.map((e) => e.adr))}`,
          zf
        )
      : null
  );
  $effect(() => {
    if (ansicht && ansicht.stand.art !== 'laedt') zielAnsicht?.start();
  });
  const zielEvents = useTimeline(() => (zf.length ? zf : null));
  const eintraege = $derived(aufloesen(roh.eintraege, zielEvents()));
  const sucht = $derived(!!zielAnsicht && zielAnsicht.stand.art === 'laedt');

  const meine = $derived(!!ev && !!ich()?.kannSignieren && ich()?.hex === ev.pubkey);
  let laeuft = $state('');
  let meldung = $state('');
  /** @param {string} a */
  async function entfernen(a) {
    laeuft = a;
    meldung = '';
    try {
      meldung = (await ausSammlung(/** @type {string} */ (s?.d), a)).join(' ');
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = '';
    }
  }
  const laedt = $derived(!ev && !!adr && (!ansicht || ansicht.stand.art === 'laedt'));
</script>

<Seite
  titel={s ? s.titel : laedt ? 'Sammlung' : 'Sammlung nicht gefunden'}
  ding="material"
  stand={ansicht?.stand}
  erneut={ansicht?.start}
  zahl={s ? `${s.zahl} ${s.zahl === 1 ? 'Eintrag' : 'Einträge'}` : ''}
>
  {#if ev && s && adr}
    <p class="von">
      Sammlung von
      <a href={resolve('/personen/[npub]', { npub: npubFuer(adr.pk) })}
        >{besitzer()?.name || npubFuer(adr.pk).slice(0, 14) + '…'}</a
      >
    </p>
    {#if tagWert(ev, 'description')}<p class="beschr">
        <Inhalt text={tagWert(ev, 'description')} />
      </p>{/if}
    <p class="meldung" role="status">{meldung}</p>
    {#if eintraege.length}
      <div class="raster">
        {#each eintraege as e (e.adr)}
          <div class="eintrag">
            {#if e.ev?.kind === 30142}
              <MaterialKarte ev={e.ev} />
            {:else}
              <p class="fehlt">
                {sucht ? 'wird gesucht …' : e.ev ? 'kein Material' : 'nicht gefunden'}
              </p>
            {/if}
            {#if meine}
              <Knopf
                variante="leise"
                ding="material"
                disabled={!!laeuft}
                onclick={() => entfernen(e.adr)}
                >{laeuft === e.adr ? 'Einen Moment …' : 'Entfernen'}</Knopf
              >
            {/if}
          </div>
        {/each}
      </div>
    {:else}
      <p class="leer">Diese Sammlung ist leer.</p>
    {/if}
    {#if roh.unaufloesbar}<p class="leer">
        {roh.unaufloesbar} Einträge haben keine gültige Adresse.
      </p>{/if}
  {:else if laedt}
    <p class="leer">Lade Sammlung …</p>
  {:else}
    <p class="leer">
      {!adr
        ? 'Diese Adresse führt zu keiner Sammlung.'
        : ansicht?.stand.art === 'live'
          ? 'Diese Sammlung gibt es auf keinem Relay.'
          : 'Gerade keine Verbindung zu den Relays oder Sammlung nicht vorhanden.'}
    </p>
  {/if}
</Seite>

<style>
  .von {
    margin: 0 0 12px;
    color: var(--muted);
  }
  .von a {
    color: var(--nx-personen);
    font-weight: 600;
  }
  .beschr {
    max-width: 68ch;
    margin: 0 0 18px;
    font-size: 18px;
    line-height: 1.55;
  }
  .meldung {
    min-height: 1.5em;
    margin: 0 0 8px;
    color: var(--nx-material);
    font-weight: 600;
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: 18px;
  }
  .eintrag {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* jede Karte so hoch wie die höchste ihrer Reihe */
  .eintrag > :global(.karte),
  .fehlt {
    flex: 1;
  }
  .fehlt {
    margin: 0;
    padding: 16px 18px;
    border: 1px dashed var(--line);
    border-radius: 12px;
    color: var(--muted);
  }
  .leer {
    color: var(--muted);
  }
</style>
