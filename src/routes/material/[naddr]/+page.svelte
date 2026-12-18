<script>
  // Ein Material (docs/daten.md „Verbraucher: Material-Detail“; index.html: mpDetail). Store zuerst,
  // sonst eine gezielte Abfrage; keine Subscription je Eintrag.
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { nip19 } from 'nostr-tools';
  import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { untrack } from 'svelte';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import { naddrFuer, npubFuer } from '$lib/helpers/adresse.js';
  import { sammlungenMitFilter, sammlungKurz } from '$lib/sammlungen/logik.js';
  import ZurSammlung from '$lib/sammlungen/ZurSammlung.svelte';
  import { FO_HEX } from '$lib/config/quellen.js';
  import { naddrLesen } from '$lib/material/naddr.js';
  import { NUR_OFFEN, lizenzAktionen, lizenzSatz } from '$lib/material/aktionen.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import Empfehlen from '$lib/teilen/Empfehlen.svelte';
  import { ambJsonLd, ambWerte, materialAus } from '$lib/helpers/amb.js';
  import { lizenzLabel } from '$lib/helpers/lizenz.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { tagWert, tagWerte } from '$lib/helpers/tags.js';
  import Seite from '$lib/components/Seite.svelte';
  import Inhalt from '$lib/components/Inhalt.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import Lizenzpille from '$lib/components/Lizenzpille.svelte';
  import ZurQuelle from '$lib/components/ZurQuelle.svelte';

  const adr = $derived(naddrLesen(page.params.naddr, 30142));
  const filter = $derived(adr ? [{ kinds: [30142], authors: [adr.pk], '#d': [adr.d] }] : null);
  const treffer = useTimeline(() => filter);
  const ev = $derived(treffer()[0]);

  const adresse = $derived(adr ? `30142:${adr.pk}:${adr.d}` : '');

  // Die eine Abfrage: das Material (falls der Store es nicht hat) und die Sammlungen, in denen es steht
  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    ansicht = null;
    if (!adr) return;
    const a = ladeAnsicht(`material:${adr.pk}:${adr.d}`, [
      ...(untrack(() => eventStore.hasReplaceable(30142, adr.pk, adr.d))
        ? []
        : [{ kinds: [30142], '#d': [adr.d], authors: [adr.pk], limit: 2 }]),
      sammlungenMitFilter(adresse)
    ]);
    ansicht = a;
    a.start();
  });
  const inSammlungen = useTimeline(() => (adresse ? [sammlungenMitFilter(adresse)] : null));
  // nur Listen, die das Material wirklich nennen; je Besitzer und d einmal
  const sammlungen = $derived(
    inSammlungen()
      .filter((ev) => tagWerte(ev, 'a').includes(adresse))
      .map((ev) => ({ ...sammlungKurz(ev), naddr: naddrFuer(ev) }))
      .filter((s, i, alle) => s.naddr && alle.findIndex((x) => x.naddr === s.naddr) === i)
  );
  const besitzer = useProfileMap(() => sammlungen.map((s) => s.ev.pubkey));
  const laedt = $derived(!ev && !!adr && (!ansicht || ansicht.stand.art === 'laedt'));

  const m = $derived(ev ? materialAus(ev) : null);
  // erst, was man mit dem Material tut; darunter Gefällt mir und Link kopieren
  const reihen = $derived.by(() => {
    if (!m) return [];
    const alle = lizenzAktionen(m.lizenzStand, !!ich()?.kannSignieren);
    const unten = (/** @type {{ id: string }} */ a) => a.id === 'gefaellt' || a.id === 'kopieren';
    return [alle.filter((a) => !unten(a)), alle.filter(unten)].filter((r) => r.length);
  });
  // Fach und Stufe führen zu „Material nach Fach und Stufe“ mit diesem Filter, die übrigen Felder sind nur Text
  const felder = $derived(
    ev
      ? /** @type {const} */ ([
          ['Fach', 'about', 'fach'],
          ['Bildungsstufe', 'educationalLevel', 'stufe'],
          ['Art', 'learningResourceType', ''],
          ['Zielgruppe', 'audience', '']
        ])
          .map(([titel, feld, param]) => ({ titel, param, werte: ambWerte(ev, feld) }))
          .filter((f) => f.werte.length)
      : []
  );
  const quelle = $derived(
    ev ? [...tagWerte(ev, 'publisher:name'), ...tagWerte(ev, 'creator:name')].join(', ') : ''
  );
  const nennung = $derived(
    m && m.lizenzLabel && !/^(CC0|Public Domain)/.test(m.lizenzLabel)
      ? m.urheber.join(', ') || m.quelle
      : ''
  );
  const bildnachweis = $derived(
    ev
      ? [tagWert(ev, 'image:creator:name'), lizenzLabel(tagWert(ev, 'image:license:id'))]
          .filter(Boolean)
          .join(' · ')
      : ''
  );
  const roh = $derived(ev ? JSON.stringify(ambJsonLd(ev), null, 2) : '');
  const kriterien = resolve('/news/[naddr]', {
    naddr: nip19.naddrEncode({
      kind: 30023,
      pubkey: FO_HEX,
      // der Beitrag mit den religionspädagogischen Qualitätskriterien; der im Prototyp geplante
      // „spielregeln-qualitaetskriterien“ ist nie erschienen. `d` steht so (prozentkodiert) im Event.
      identifier: 'offenheit-ist-kein-gegensatz-zu-qualit%C3%A4t'
    })
  });

  let meldung = $state('');
  let empfehlenOffen = $state(false);
  let weiterOffen = $state(false);
  /** @param {string} text @param {string} ok */
  function kopiere(text, ok) {
    navigator.clipboard.writeText(text).then(
      () => (meldung = ok),
      () => (meldung = 'Kopieren ging nicht.')
    );
  }
  /** @param {string} param @param {string} wert */
  const sammlungHref = (param, wert) =>
    resolve('/ich/sammlung') + '?' + new URLSearchParams([[param, wert]]);
</script>

<Seite
  titel={m ? m.titel : laedt ? 'Material' : 'Material nicht gefunden'}
  ding="material"
  tun
  stand={ansicht?.stand}
  erneut={ansicht?.start}
>
  {#snippet vor()}
    <p class="zurueck"><a href={resolve('/material')}>‹ Alles Material</a></p>
  {/snippet}
  {#if ev && m}
    <div class="detail">
      {#if m.bild}<img class="bild" src={m.bild} alt="" loading="lazy" />{/if}
      {#if m.beschreibung}<p class="beschr"><Inhalt text={m.beschreibung} /></p>{/if}
      <dl>
        {#each felder as f (f.titel)}
          <dt>{f.titel}</dt>
          <dd>
            {#each f.werte as w (w.id)}
              {#if f.param}
                <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Suchteil -->
                <a class="chip" href={sammlungHref(f.param, w.label)}>{w.label}</a>
              {:else}
                <span class="chip">{w.label}</span>
              {/if}
            {/each}
          </dd>
        {/each}
        {#if quelle}<dt>Quelle</dt>
          <dd>{quelle}</dd>{/if}
        <dt>Datum</dt>
        <dd>{datumKurz(m.datum)}</dd>
      </dl>
      {#if m.url}<p class="links"><ZurQuelle href={m.url} /></p>{/if}
      <p>
        <Lizenzpille url={m.lizenz} gross />{#if nennung}<span class="urh"> · {nennung}</span>{/if}
      </p>
      {#if bildnachweis}<p class="klein">Bildnachweis: {bildnachweis}</p>{/if}
      <p class="satz">{lizenzSatz(m.lizenzStand, m.lizenz)}</p>
      {#snippet knopf(/** @type {ReturnType<typeof lizenzAktionen>[number]} */ a)}
        {#if a.grund}
          <span class="aktion" title={a.grund}
            ><Knopf variante="rand" ding="material" disabled>{a.label}</Knopf>
            {#if a.grund === NUR_OFFEN}<small>{a.grund}</small>{:else}<small
                >geht nach der <button
                  type="button"
                  class="an"
                  onclick={() => (anmeldeDialog.offen = true)}>Anmeldung</button
                ></small
              >{/if}</span
          >
        {:else if a.id === 'empfehlen'}
          <Knopf variante="rand" ding="material" onclick={() => (empfehlenOffen = true)}
            >{a.label}</Knopf
          >
        {:else if a.id === 'weiter'}
          <Knopf variante="rand" ding="material" onclick={() => (weiterOffen = true)}
            >{a.label}</Knopf
          >
        {:else if a.id === 'sammlung'}
          <ZurSammlung adr={adresse} label={a.label} />
        {:else if a.id === 'gefaellt'}
          <AktionKnopf was="gefaellt" ziel={ev} ding="material" />
        {:else if a.id === 'kopieren'}
          <Knopf
            variante="rand"
            ding="material"
            onclick={() => kopiere(location.href, 'Link kopiert.')}>{a.label}</Knopf
          >
        {/if}
      {/snippet}
      {#each reihen as reihe, i (i)}
        <div class="aktionen">
          {#each reihe as a (a.id)}{@render knopf(a)}{/each}
        </div>
      {/each}
      {#if empfehlenOffen}
        <Empfehlen bind:offen={empfehlenOffen} {ev} onmeldung={(t) => (meldung = t)} />
      {/if}
      {#if weiterOffen}
        <!-- erst beim Öffnen geladen: das Formular bringt den AMB-Umwandler mit -->
        {#await import('$lib/material/MaterialFormular.svelte') then f}
          <f.default bind:offen={weiterOffen} basis={ev} />
        {/await}
      {/if}
      <p class="meldung" role="status">{meldung}</p>
      {#if sammlungen.length}
        <section class="sammlungen" aria-labelledby="in-sammlungen">
          <h2 id="in-sammlungen">In diesen Sammlungen</h2>
          <ul>
            {#each sammlungen as s (s.naddr)}
              {@const name = besitzer().get(s.ev.pubkey)?.name}
              <li>
                <a href={resolve('/sammlungen/[naddr]', { naddr: s.naddr })}>{s.titel}</a>
                <small
                  >von {#if name}<a
                      href={resolve('/personen/[npub]', { npub: npubFuer(s.ev.pubkey) })}>{name}</a
                    >{:else}{npubFuer(s.ev.pubkey).slice(0, 12)}…{/if} · {s.zahl}
                  {s.zahl === 1 ? 'Eintrag' : 'Einträge'}</small
                >
              </li>
            {/each}
          </ul>
        </section>
      {/if}
      <p class="pruef">
        {#if tagWerte(ev, 'l').includes('geprueft')}
          Nach den Qualitätskriterien geprüft.
        {:else}
          Noch nicht nach den Qualitätskriterien geprüft.
          <a href={kriterien}>Zu den Kriterien ›</a>
        {/if}
      </p>
      <details class="roh">
        <summary>Rohdaten (JSON-LD)</summary>
        <p class="klein">aus dem Event gebildet (AMB-Kontext)</p>
        <pre>{roh}</pre>
        <Knopf ding="material" onclick={() => kopiere(roh, 'Rohdaten kopiert.')}>Kopieren</Knopf>
      </details>
    </div>
  {:else if laedt}
    <p class="leer">Lade Material …</p>
  {:else}
    <p class="leer">
      {!adr
        ? 'Diese Adresse führt zu keinem Material.'
        : ansicht?.stand.art === 'live'
          ? 'Dieses Material gibt es auf keinem Relay.'
          : 'Gerade keine Verbindung zu den Relays oder Material nicht vorhanden.'}
    </p>
  {/if}
</Seite>

<style>
  /* wie .mp-zurueck über dem Titel im Prototyp */
  .zurueck {
    margin: 0 0 24px;
    padding-top: 12px;
  }
  .zurueck a {
    color: var(--nx-material);
    font-weight: 600;
    text-decoration: none;
  }
  .links {
    margin: 0 0 22px;
  }
  .detail {
    max-width: 900px;
    overflow-wrap: anywhere;
  }
  .bild {
    display: block;
    max-width: 100%;
    max-height: 360px;
    margin: 0 0 16px;
    border-top: 5px solid var(--n-material);
    border-radius: 12px;
    background: var(--nt-material);
  }
  .beschr {
    margin: 0 0 18px;
    font-size: 18px;
    line-height: 1.55;
  }
  dl {
    display: grid;
    grid-template-columns: minmax(0, 170px) minmax(0, 1fr);
    gap: 10px 18px;
    margin: 0 0 20px;
  }
  dt {
    font-weight: 700;
    color: var(--nx-material);
  }
  dd {
    margin: 0;
  }
  .chip {
    display: inline-block;
    margin: 0 6px 6px 0;
    padding: 3px 12px;
    border: 1px solid var(--n-material);
    border-radius: 999px;
    background: var(--nt-material);
    color: var(--nx-material);
    font-size: 15px;
    font-weight: 500;
    text-decoration: none;
  }
  a.chip:hover {
    background: var(--card);
  }
  a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .urh {
    font-weight: 500;
  }
  .klein {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .satz {
    margin: 14px 0 10px;
    font-size: 16px;
    line-height: 1.5;
  }
  /* eine Reihe, Knöpfe oben bündig; Hinweise hängen darunter */
  .aktionen {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 14px;
  }
  .aktionen > :global(*) {
    flex: 0 0 auto;
  }
  /* .mp-aktionen button im Prototyp: eckig mit dunklem Rand; was nicht geht, gestrichelt auf grauer Fläche */
  .aktionen :global(.knopf) {
    min-height: 44px;
    padding: 9px 16px;
    border: 2px solid var(--nx-material);
    border-radius: 10px;
    background: var(--card);
    color: var(--nx-material);
  }
  .aktionen :global(.knopf:disabled) {
    border-style: dashed;
    border-color: var(--muted);
    background: var(--lic-geschuetzt);
    color: var(--lic-geschuetzt-x);
    opacity: 0.9;
  }
  .aktion {
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }
  .aktion small {
    font-size: 12.5px;
    color: var(--muted);
    text-align: center;
  }
  .an {
    padding: 0;
    border: 0;
    background: none;
    color: var(--x-hub);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
  .meldung {
    min-height: 1.5em;
    margin: 8px 0;
    color: var(--nx-material);
    font-weight: 600;
  }
  .sammlungen h2 {
    margin: 4px 0 8px;
    font-size: 19px;
    color: var(--nx-material);
  }
  .sammlungen ul {
    margin: 0 0 18px;
    padding-left: 20px;
  }
  .sammlungen li {
    margin: 0 0 4px;
  }
  .sammlungen a {
    color: var(--nx-material);
    font-weight: 600;
  }
  .sammlungen small {
    color: var(--muted);
    font-size: 14px;
  }
  .sammlungen small a {
    font-weight: 500;
  }
  .pruef {
    margin: 0 0 20px;
    font-size: 15px;
  }
  .pruef a {
    color: var(--nx-material);
    font-weight: 600;
  }
  .roh {
    padding: 10px 14px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--card);
  }
  .roh summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--nx-material);
  }
  .roh summary:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .roh pre {
    overflow: auto;
    max-height: 340px;
    padding: 12px;
    border-radius: 8px;
    background: var(--paper);
    font-size: 13px;
    line-height: 1.45;
  }
  .leer {
    color: var(--muted);
  }
</style>
