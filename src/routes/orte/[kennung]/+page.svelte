<script>
  // Seite eines Orts (ADR-0018; index.html: ortOpen, ORT_INFO): die eigene Seite des Orts im Rahmen, `?w=` wählt einen
  // ihrer Navigationspunkte. Geladen werden nur Adressen aus der Tabelle der Orte, nie eine aus der Adresszeile.
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Knopf from '$lib/components/Knopf.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import ZurQuelle from '$lib/components/ZurQuelle.svelte';
  import { DINGE, ortVon, ortZiel, wegLabel } from '$lib/navigation/dinge.js';

  const ort = $derived(ortVon(page.params.kennung || ''));
  const weg = $derived(page.url.searchParams.get('w'));
  const ziel = $derived(ortZiel(ort, weg));
  const bringt = $derived(
    (ort?.bringt || []).map((d) => DINGE.find((x) => x.ding === d)?.name).filter(Boolean)
  );
  // Die Seiten der Communities entstehen in anderen Teilen der Phase 2; resolve() kennt sie hier noch nicht.
  const pfad = (/** @type {string} */ p) => resolve(/** @type {'/'} */ (p));
</script>

<svelte:head><title>{ort?.name || 'Ort'} · rpi-virtuell</title></svelte:head>

{#if !ort}
  <Seite titel="Diesen Ort gibt es hier nicht">
    <p>Unter dieser Adresse steht kein Ort des Netzwerks.</p>
    <Knopf href={resolve('/')} variante="rand">Zur Startseite</Knopf>
  </Seite>
{:else}
  <Seite
    titel={ort.name}
    leit="{ort.art.join(' · ')}{bringt.length ? ` · trägt bei: ${bringt.join(', ')}` : ''}"
  >
    <div class="zeile">
      {#if ort.app}
        <Knopf href={pfad(ort.app)}>Zu {ort.name}</Knopf>
      {/if}
      {#if ort.npub}
        <Knopf href={pfad(`/communities/${ort.npub}`)} variante="rand">Im Netzwerk ansehen</Knopf>
      {/if}
      {#if ort.web}<ZurQuelle href={ziel || ort.web} />{/if}
    </div>

    {#if ort.ohne}
      <p class="hinweis">
        {ort.name} hat noch keine Inhalte im Datenraum. Hier gibt es deshalb nichts zu zeigen, nur den
        Weg zur eigenen Seite.
      </p>
    {/if}

    {#if ort.wege && Object.keys(ort.wege).length}
      <nav class="wege" aria-label="Wege bei {ort.name}">
        {#each Object.keys(ort.wege) as w (w)}
          <a
            href="{resolve('/orte/[kennung]', { kennung: ort.id })}?w={encodeURIComponent(w)}"
            aria-current={w === weg ? 'page' : undefined}
            style:--c="var(--n-{w.split('.')[0]})">{wegLabel(w)}</a
          >
        {/each}
      </nav>
    {/if}

    {#if ziel}
      <p class="ort-zeile" role="status">Du bist bei <b>{ort.name}</b></p>
      <iframe
        title="Seite von {ort.name}"
        src={ziel}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerpolicy="no-referrer"
      ></iframe>
    {:else if ort.web}
      <p class="hinweis">
        Die Seite von {ort.name} lässt sich hier nicht einbetten. Sie öffnet sich über „Zur Quelle“ in
        einem neuen Tab.
      </p>
    {:else if !ort.app}
      <p class="hinweis">{ort.name} hat noch keine eigene Seite.</p>
    {:else}
      <p class="hinweis">Die Inhalte von {ort.name} stehen auf ihrer Seite in diesem Netzwerk.</p>
    {/if}
  </Seite>
{/if}

<style>
  .zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 18px;
    margin: 0 0 16px;
  }
  .hinweis {
    max-width: 68ch;
    padding: 12px 16px;
    border-left: 6px solid var(--c-hub);
    border-radius: 4px 12px 12px 4px;
    background: var(--card);
  }
  .wege {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0 0 16px;
  }
  .wege a {
    padding: 6px 14px;
    border: 1.5px solid var(--c);
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
  }
  .wege a[aria-current] {
    border-width: 3px;
  }
  .wege a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .ort-zeile {
    margin: 0 0 8px;
    color: var(--muted);
  }
  iframe {
    display: block;
    width: 100%;
    height: 75vh;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
  }
</style>
