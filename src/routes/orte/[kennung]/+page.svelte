<script>
  // Seite eines Orts (ADR-0018; index.html: ortOpen, #v-ort): die eigene Seite des Orts füllt das Fenster unter der
  // Blume am Rand, unten die Zeile „Du bist bei …“. `?w=` wählt einen ihrer Navigationspunkte, `?p=` eine Unterseite. Geladen werden nur
  // Adressen aus der Tabelle der Orte, nie eine aus der Adresszeile. Ohne einbettbare Seite: eine Seite mit Auskunft.
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Knopf from '$lib/components/Knopf.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import ZurQuelle from '$lib/components/ZurQuelle.svelte';
  import { DINGE, ortVon, ortZiel } from '$lib/navigation/dinge.js';

  const ort = $derived(ortVon(page.params.kennung || ''));
  const weg = $derived(page.url.searchParams.get('w'));
  // `?p=`: eine Unterseite der eigenen Seite, nur Kleinbuchstaben, Ziffern und Bindestrich (wie ortOpen)
  const unter = $derived(page.url.searchParams.get('p') || '');
  const ziel = $derived(
    ortZiel(ort, weg) && /^[a-z0-9-]{1,80}$/.test(unter) && !weg
      ? ort?.web + unter + '/'
      : ortZiel(ort, weg)
  );
  const bringt = $derived(
    (ort?.bringt || []).map((d) => DINGE.find((x) => x.ding === d)?.name).filter(Boolean)
  );
</script>

<svelte:head><title>{ort?.name || 'Ort'} · rpi-virtuell</title></svelte:head>

{#if ort && ziel}
  <iframe
    class="ort-rahmen"
    title="Seite von {ort.name}"
    src={ziel}
    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
    referrerpolicy="no-referrer"
  ></iframe>
  <p class="ort-zeile" role="status">
    <span>Du bist bei <b>{ort.name}</b></span>
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- dieselbe Seite wie im Rahmen, nach außen -->
    <a href={sichereUrl(ziel)} target="_blank" rel="noopener noreferrer">in neuem Tab öffnen</a>
  </p>
{:else if !ort}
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
        <Knopf href={resolve(ort.app)}>Zu {ort.name}</Knopf>
      {/if}
      {#if ort.npub}
        <Knopf href={resolve('/communities/[npub]', { npub: ort.npub })} variante="rand"
          >Im Netzwerk ansehen</Knopf
        >
      {/if}
      {#if ort.web}<ZurQuelle href={ort.web} />{/if}
    </div>

    {#if ort.ohne}
      <p class="hinweis">
        {ort.name} hat noch keine Inhalte im Datenraum. Hier gibt es deshalb nichts zu zeigen, nur den
        Weg zur eigenen Seite.
      </p>
    {/if}

    {#if ort.web}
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
  /* Wie #v-ort im Prototyp: die Seite füllt das Fenster; nur die Blume am Rand bleibt darüber. Kopf und Fuß
     dahinter sind unsichtbar und damit auch nicht per Tastatur erreichbar. */
  .ort-rahmen {
    position: fixed;
    inset: 0;
    z-index: 20;
    width: 100%;
    height: 100%;
    border: 0;
    background: var(--card);
  }
  :global(body:has(.ort-rahmen) .kopf),
  :global(body:has(.ort-rahmen) .fuss) {
    visibility: hidden;
  }
  .ort-zeile {
    position: fixed;
    z-index: 60;
    left: 50%;
    bottom: 14px;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 4px 16px;
    max-width: calc(100vw - 190px);
    margin: 0;
    padding: 8px 18px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--card);
    font-size: 15px;
    box-shadow: 0 6px 22px rgba(20, 24, 40, 0.35);
    transform: translateX(-50%);
  }
  .ort-zeile a {
    font-weight: 600;
    color: var(--card);
  }
  .ort-zeile a:focus-visible {
    outline: 3px solid var(--card);
    outline-offset: 2px;
  }
  @media (max-width: 820px) {
    .ort-zeile {
      left: 12px;
      right: 92px;
      max-width: none;
      justify-content: flex-start;
      padding: 8px 14px;
      border-radius: 16px;
      font-size: 14px;
      transform: none;
    }
  }
</style>
