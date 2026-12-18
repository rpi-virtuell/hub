<script>
  // Band „Gerade im Gespräch“ (index.html: grLaden, peGespraech): laufende Anrufe und die neuesten
  // Beiträge aus den offenen Kanälen. Eine Abfrage an das Gruppen-Relay, nur lesend.
  import { resolve } from '$app/paths';
  import { GRUPPEN_RELAY } from '$lib/config/relays.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import { GESPRAECH_FILTER, gespraechLesen, zeitRelativ } from './logik.js';

  const ansicht = ladeAnsicht('gespraech', GESPRAECH_FILTER, { relays: [GRUPPEN_RELAY] });
  $effect(() => ansicht.start());
  const events = useTimeline(() => GESPRAECH_FILTER);
  const gr = $derived(gespraechLesen(events(), Date.now() / 1000));
  const zeilen = $derived(gr.chats.slice(0, 8));
  const profile = useProfileMap(() => [
    ...zeilen.map((c) => c.pk),
    ...gr.anrufe.flatMap((a) => a.wer.slice(0, 6))
  ]);
</script>

{#snippet wer(/** @type {string} */ pk)}
  {@const p = profile().get(pk)}
  {#if p}<a href={resolve('/personen/[npub]', { npub: p.npub })}>{p.name}</a>{:else}Jemand{/if}
{/snippet}

<section class="band" aria-labelledby="pgTitel">
  <h2 id="pgTitel">Gerade im Gespräch</h2>
  <p class="sub">Kurze Beiträge und Themen aus den offenen Kanälen des Netzwerks.</p>
  {#if gr.anrufe.length}
    <ul class="anrufe">
      {#each gr.anrufe as a (a.id)}
        {@const da = a.wer.filter((h) => profile().has(h)).slice(0, 6)}
        <li>
          <span class="punkt" aria-hidden="true"></span>
          <span>
            <b>Anruf im Kanal „{a.gruppe}“</b> · {a.wer.length === 1
              ? 'eine Person'
              : `${a.wer.length} Personen`}{#if da.length}, dabei
              {#each da as h, i (h)}{i ? ', ' : ''}{@render wer(h)}{/each}{/if} · {zeitRelativ(
              a.zeit
            )}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if zeilen.length}
    <ul class="liste">
      {#each zeilen as c (c.id)}
        <li>
          <span class="zeit">{zeitRelativ(c.zeit)}</span>
          <span
            >{@render wer(c.pk)}
            {c.thema ? 'eröffnet' : 'schreibt'} im Kanal „{c.gruppe}“{c.thema
              ? ' ein Thema'
              : ''}{c.text ? `: „${c.text}“` : ''}</span
          >
        </li>
      {/each}
    </ul>
    <p class="mehr"><a href={resolve('/aktivitaeten')}>Alle Aktivitäten ansehen ›</a></p>
  {:else if !gr.anrufe.length}
    <p class="satz">
      {#if ansicht.stand.art === 'laedt'}
        Wird geladen …
      {:else if ansicht.stand.art === 'leer'}
        Die Kanäle antworten gerade nicht.
      {:else}
        Gerade ist es still.
      {/if}
    </p>
  {/if}
</section>

<style>
  /* #peGespraech im Prototyp: ein Kasten mit Rand */
  .band {
    margin: 0 0 22px;
    padding: 4px 18px 12px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
  }
  h2 {
    margin: 12px 0 4px;
    font: 600 20px/1.3 var(--font-titel);
    color: var(--nx-personen);
  }
  .sub {
    margin: 0 0 8px;
    max-width: 70ch;
    font-size: 14px;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .anrufe li {
    display: flex;
    gap: 10px;
    align-items: baseline;
    margin: 0 0 6px;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--lic-offen);
    color: var(--lic-offen-x);
    font-size: 15px;
    overflow-wrap: anywhere;
  }
  .punkt {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--lic-offen-x);
  }
  .liste li {
    display: flex;
    gap: 12px;
    align-items: baseline;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .zeit {
    flex: 0 0 auto;
    min-width: 6.5em;
    font-size: 13px;
    color: var(--muted);
  }
  a {
    font-weight: 600;
    color: inherit;
  }
  .mehr {
    margin: 18px 0 0;
    font-size: 17px;
  }
  .mehr a {
    color: var(--x-hub);
  }
  .liste a {
    color: var(--nx-personen);
  }
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .satz {
    margin: 0;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
</style>
