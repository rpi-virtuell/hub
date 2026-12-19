<script>
  // Ein Termin (Prototyp: Dialog #termin?a=, terminZeigen): aus der Liste als Kasten (`imDialog`),
  // direkt aufgerufen als eigene Seite. Store zuerst, sonst eine Abfrage.
  import { resolve } from '$app/paths';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfile, useTimeline, useVerweise } from '$lib/stores/timeline.svelte.js';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { mdSeite } from '$lib/helpers/markdown.js';
  import { verweiseAus, zerlege } from '$lib/helpers/inhalt.js';
  import Inhalt from '$lib/components/Inhalt.svelte';
  import { evToTermin } from '$lib/helpers/termin.js';
  import Seite from '$lib/components/Seite.svelte';
  import Dialog from '$lib/components/Dialog.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import ZurQuelle from '$lib/components/ZurQuelle.svelte';
  import { icsLaden, terminAdresse } from './kalender.js';

  /** @type {{ naddr: string, imDialog?: boolean, onzu?: () => void }} */
  let { naddr, imDialog = false, onzu } = $props();
  let offen = $state(true);
  $effect(() => {
    if (!offen) onzu?.();
  });

  // Die Komponente wird je naddr neu gebaut ({#key} in der Route), der Startwert genügt.
  // svelte-ignore state_referenced_locally
  const adr = terminAdresse(naddr);
  const filters = adr ? [{ kinds: [adr.kind], authors: [adr.pk], '#d': [adr.d], limit: 2 }] : null;
  const ansicht = filters ? ladeAnsicht(`termin:${adr?.kind}:${adr?.pk}:${adr?.d}`, filters) : null;
  const events = useTimeline(() => filters);
  const ev = $derived(events()[0]);
  let gefragt = $state(false);
  $effect(() => {
    if (ev || !ansicht || gefragt) return;
    gefragt = true;
    ansicht.start();
  });

  const t = $derived(ev ? evToTermin(ev) : null);
  const profil = useProfile(() => ev?.pubkey);
  // nur mit Namen aus dem Profil, wie im Prototyp; den Absender nennt schon die Liste
  const wer = $derived(ev ? profil()?.name || '' : '');

  const fTag = new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const fZeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
  const zeit = $derived(
    t?.start && t.ganztags
      ? fTag.format(t.start * 1000) + (t.ende > t.start ? ' bis ' + fTag.format(t.ende * 1000) : '')
      : t?.start
        ? `${fTag.format(t.start * 1000)}, ${fZeit.format(t.start * 1000)}${t.ende ? '–' + fZeit.format(t.ende * 1000) : ''} Uhr`
        : ''
  );
  // manche Quellen liefern den Text schon mit Zeichenkürzeln; sonst stünde „&amp;“ im Text
  /** @param {string} x */
  const klar = (x) =>
    x.replace(
      /&(amp|quot|lt|gt|#39|nbsp);/g,
      (_m, w) =>
        /** @type {Record<string, string>} */ ({
          amp: '&',
          quot: '"',
          lt: '<',
          gt: '>',
          '#39': "'",
          nbsp: ' '
        })[w]
    );
  const finde = useVerweise(() => verweiseAus(zerlege(ev?.content)));
  const text = $derived(ev?.content.trim() ? mdSeite(klar(ev.content), finde) : '');
  const nichtDa = $derived(!adr || (!ev && gefragt && ansicht?.stand.art !== 'laedt'));
</script>

{#snippet inhalt()}
  {#if t && ev}
    <div class="termin">
      {#if zeit}<p class="zeit">{zeit}</p>{/if}
      {#if t.ort}<p class="leise">{t.ort}</p>{/if}
      {#if wer}
        <p class="leise">
          Eingetragen von
          <a href={resolve('/personen/[npub]', { npub: npubFuer(ev.pubkey) })}>{wer}</a>
        </p>
      {/if}
      {#if t.bild}<img src={t.bild} alt="" loading="lazy" />{/if}
      {#if text}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- mdSeite maskiert fremden Text -->
        <div class="text">{@html text}</div>
      {:else if t.kurz}
        <p class="text"><Inhalt text={klar(t.kurz)} /></p>
      {/if}
      {#if t.mit.length}<p><b>Mit:</b> {t.mit.join(', ')}</p>{/if}
      {#if t.schlagworte.length}
        <p class="tags">
          {#each t.schlagworte as s (s)}<span>{s}</span>{/each}
        </p>
      {/if}
      <div class="akt">
        <AktionKnopf was="zusagen" ziel={ev} ding="termine" />
        <AktionKnopf was="vielleicht" ziel={ev} ding="termine" />
        {#if !imDialog}
          <Knopf variante="rand" ding="termine" onclick={() => icsLaden([t], 'termin.ics')}
            >Als Kalenderdatei (.ics)</Knopf
          >
        {/if}
        <ZurQuelle href={t.quelle} />
      </div>
      {#if !imDialog}
        <p><Knopf variante="leise" ding="termine" href="/termine">‹ Alle Termine</Knopf></p>
      {/if}
    </div>
  {:else if nichtDa}
    <p>
      {adr
        ? 'Dieser Termin ist auf den Relays gerade nicht zu finden. Vielleicht wurde er gelöscht.'
        : 'Diese Adresse führt zu keinem Termin.'}
    </p>
    {#if !imDialog}<Knopf ding="termine" href="/termine">Zu allen Terminen</Knopf>{/if}
  {:else}
    <p class="leise">Termin wird geladen …</p>
  {/if}
{/snippet}

{#if imDialog}
  <Dialog bind:offen titel={t?.titel || 'Termin'}>{@render inhalt()}</Dialog>
{:else}
  <Seite
    titel={t?.titel || (nichtDa ? 'Termin nicht gefunden' : 'Termin')}
    ding="termine"
    stand={ev && !gefragt ? undefined : ansicht?.stand}
    erneut={ansicht?.start}>{@render inhalt()}</Seite
  >
{/if}

<style>
  .termin {
    max-width: 72ch;
  }
  p {
    margin: 0 0 8px;
  }
  .zeit {
    font-size: 18px;
    font-weight: 600;
  }
  .leise {
    color: var(--muted);
  }
  a {
    color: var(--nx-termine);
  }
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  img {
    display: block;
    width: 100%;
    max-height: 320px;
    margin: 10px 0;
    border-radius: 8px;
    object-fit: cover;
  }
  .text {
    margin: 12px 0;
    overflow-wrap: anywhere;
  }
  .text :global(img) {
    max-width: 100%;
    height: auto;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tags span {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--paper);
    font-size: 13px;
  }
  .akt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 14px 0;
  }
  .akt :global(.aktion .an) {
    color: inherit;
  }
</style>
