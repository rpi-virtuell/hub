<script>
  // Band „Gerade im Gespräch“ (index.html: grLaden, peGespraech): laufende Anrufe und die neuesten
  // Beiträge aus den offenen Kanälen. Eine Abfrage an das Gruppen-Relay, nur lesend.
  import { resolve } from '$app/paths';
  import { GRUPPEN_RELAY } from '$lib/config/relays.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import Avatar from './Avatar.svelte';
  import { GESPRAECH_FILTER, gespraechLesen, zeitRelativ } from './logik.js';
  import Inhalt from '$lib/components/Inhalt.svelte';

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
        {@const p = profile().get(c.pk)}
        <li>
          <span class="bild">
            {#if p}<Avatar profil={p} klein />{:else}<span class="leer" aria-hidden="true"
              ></span>{/if}
          </span>
          <div class="inhalt">
            <p class="kopf">
              <span class="name">{@render wer(c.pk)}</span>
              <span class="kanal">#{c.gruppe}</span>
              {#if c.thema}<span class="marke">neues Thema</span>{/if}
              <time class="zeit">{zeitRelativ(c.zeit)}</time>
            </p>
            {#if c.text.trim()}<p class="text"><Inhalt text={c.text} /></p>{/if}
          </div>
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
    align-items: flex-start;
    padding: 10px 4px;
    border-bottom: 1px solid var(--line);
  }
  .liste li:last-child {
    border-bottom: 0;
  }
  .bild {
    flex: none;
    width: 32px;
  }
  .leer {
    display: block;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--nt-personen);
  }
  .inhalt {
    min-width: 0;
    flex: 1;
  }
  .kopf {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    align-items: baseline;
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  .name {
    font-size: 14px;
  }
  .name :global(a) {
    text-decoration: none;
  }
  .name :global(a:hover) {
    text-decoration: underline;
  }
  .kanal {
    overflow-wrap: anywhere;
  }
  .marke {
    padding: 0 6px;
    border-radius: 4px;
    background: var(--nt-personen);
    color: var(--nx-personen);
  }
  .zeit {
    margin-left: auto;
  }
  .text {
    margin: 2px 0 0;
    font-size: 15px;
    line-height: 1.45;
    color: var(--ink);
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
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
