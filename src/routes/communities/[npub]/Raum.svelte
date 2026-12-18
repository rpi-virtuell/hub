<script>
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { GRUPPEN_RELAY } from '$lib/config/relays.js';
  import BeitragKarte from '$lib/components/BeitragKarte.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import MaterialKarte from '$lib/components/MaterialKarte.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import TerminKarte from '$lib/components/TerminKarte.svelte';
  import { naddrFuer, npubFuer } from '$lib/helpers/adresse.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { profilAus } from '$lib/helpers/profil.js';
  import { evToTermin } from '$lib/helpers/termin.js';
  import { coEintraege, communityFilter, zielFilter } from '$lib/loaders/community.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import { ART_NAME, HUB_KONTO, LABEL_NS, artVon, labelLesen } from '$lib/communities/art.js';
  import { aufloesen, eigeneEintraege, katalogListen, kurzHash } from '$lib/communities/katalog.js';
  import {
    definition,
    gruppeLesen,
    gruppenFilter,
    moderation,
    nurBerechtigte,
    pruefer
  } from '$lib/communities/rollen.js';

  /** @typedef {import('$lib/loaders/community.js').Eintrag} Eintrag */

  /** @type {{ hex: string }} */
  let { hex } = $props();

  const co = $derived(CO_SCHLUESSEL.find((c) => c.hex === hex));
  const npub = $derived(npubFuer(hex));
  const filters = $derived.by(() => {
    const art = { kinds: [1985], authors: [HUB_KONTO], '#L': [LABEL_NS], '#p': [hex], limit: 10 };
    const def = { kinds: [10222], authors: [hex], limit: 1 };
    if (co?.eigene)
      return [
        { kinds: [30142, 30023, 31923], authors: [hex], limit: 150 },
        { kinds: [30004], authors: [hex], limit: 20 },
        { kinds: [0], authors: [hex], limit: 1 },
        art
      ];
    if (co) return [...communityFilter(hex), def, { kinds: [30223], '#d': [hex], limit: 20 }, art];
    return [def, { kinds: [0], authors: [hex], limit: 1 }, art];
  });
  const ansicht = $derived(ladeAnsicht('community:' + hex, filters));
  $effect(() => ansicht.start());
  const events = useTimeline(() => filters);

  const profil = $derived(
    profilAus(events().find((ev) => ev.kind === 0) ?? { pubkey: '', content: '' })
  );
  const name = $derived(profil?.name || co?.name || npub.slice(0, 14) + '…');
  const def = $derived(definition(events(), hex));
  const arten = $derived(artVon(hex, def, labelLesen(events())));

  // Rollenprüfung: nur bei moderierten Communities, einmal beim Gruppen-Relay, nur lesend.
  const mod = $derived(moderation(def));
  const gruppenF = $derived(mod?.lesbar ? gruppenFilter(mod.gruppe) : null);
  const gruppeAnsicht = $derived(
    gruppenF ? ladeAnsicht('mitglieder:' + hex, gruppenF, { relays: [GRUPPEN_RELAY] }) : null
  );
  $effect(() => gruppeAnsicht?.start());
  const gruppeEvents = useTimeline(() => gruppenF);
  const gruppe = $derived(mod ? gruppeLesen(gruppeEvents(), mod.gruppe) : null);
  const pruefung = $derived(!mod ? 'offen' : def && gruppe?.da ? 'geprueft' : 'ohne-liste');
  const geprueft = $derived(
    pruefung === 'geprueft' && def && gruppe
      ? nurBerechtigte(
          events(),
          hex,
          pruefer(
            hex,
            def,
            gruppe,
            events().filter((ev) => ev.kind === 30223)
          )
        )
      : { events: events(), verborgen: 0 }
  );

  // Katalog: Grundschicht (in der Community geteilt) und Kuratierung (Listen des Schlüssels).
  const grund = $derived(
    co?.eigene ? eigeneEintraege(events(), hex) : co ? coEintraege(geprueft.events, hex) : []
  );
  const listen = $derived(co ? katalogListen(events(), hex) : []);

  // Ziele ohne Event in einer Abfrage; der Name hängt an der Adressliste vor der Rollenprüfung,
  // damit deren Antwort keine zweite Abfrage auslöst.
  const offen = $derived(
    co && !co.eigene
      ? [...coEintraege(events(), hex), ...listen.flatMap((l) => l.eintraege)].filter((e) => !e.ev)
      : listen.flatMap((l) => l.eintraege)
  );
  const zf = $derived(zielFilter(offen));
  const zielAnsicht = $derived(
    zf.length
      ? ladeAnsicht(`community-ziele:${hex}:${kurzHash(offen.map((e) => e.adr))}`, zf)
      : null
  );
  $effect(() => {
    if (ansicht.stand.art !== 'laedt') zielAnsicht?.start();
  });
  const zielEvents = useTimeline(() => (zf.length ? zf : null));
  const gefunden = $derived([...events(), ...zielEvents()]);
  const eintraege = $derived(aufloesen(grund, gefunden));
  const kuratiert = $derived(
    listen.map((l) => ({ ...l, eintraege: aufloesen(l.eintraege, gefunden) }))
  );

  const jetzt = Date.now() / 1000;
  /** @param {Eintrag} e */
  const ende = (e) => (e.ev ? evToTermin(e.ev).ende || evToTermin(e.ev).start : 0);
  const termine = $derived(eintraege.filter((e) => e.kind === 31923));
  const kommend = $derived(
    termine
      .filter((e) => !e.ev || ende(e) >= jetzt)
      .toSorted((a, b) => (a.ev ? evToTermin(a.ev).start : 0) - (b.ev ? evToTermin(b.ev).start : 0))
  );
  const gruppen = $derived([
    { titel: 'Material', es: eintraege.filter((e) => e.kind === 30142), extra: '' },
    { titel: 'Beiträge', es: eintraege.filter((e) => e.kind === 30023), extra: '' },
    {
      titel: 'Termine',
      es: kommend,
      extra:
        termine.length > kommend.length ? `und ${termine.length - kommend.length} vergangene` : ''
    }
  ]);
  /** @type {Record<string, boolean>} */
  let mehr = $state({});

  const pruefText = $derived(
    pruefung === 'geprueft'
      ? 'nur von Mitgliedern'
      : pruefung === 'offen'
        ? 'offene Community'
        : 'ohne Rollenprüfung'
  );

  // Mitglieder nur bei moderierten, nicht privaten Gruppen; Profile ohne Namen und Bots bleiben draußen.
  const mitglieder = $derived(gruppe && !gruppe.privat ? [...gruppe.mitglieder] : []);
  const mitProfil = useProfileMap(() => mitglieder.slice(0, 100));
  const gezeigt = $derived(
    mitglieder
      .map((pk) => mitProfil().get(pk))
      .filter((p) => p && !p.bot)
      .map((p) => /** @type {import('$lib/helpers/profil.js').Profil} */ (p))
      .toSorted((a, b) => a.name.localeCompare(b.name, 'de'))
  );

  const geteiltVon = (/** @type {string} */ pk) =>
    CO_SCHLUESSEL.find((c) => c.hex === pk)?.name || npubFuer(pk).slice(0, 14) + '…';

  let meldung = $state('');
  /** @param {string} text @param {string} ok */
  async function kopiere(text, ok) {
    try {
      await navigator.clipboard.writeText(text);
      meldung = ok;
    } catch {
      meldung = 'Kopieren ging nicht; bitte von Hand markieren.';
    }
  }
  const shortcode = $derived(`[amb_nostr_search community="${npub}" limit="12" button="Suchen"]`);
</script>

<svelte:head><title>{name} · rpi-virtuell</title></svelte:head>

<Seite titel={name} ding="communities" stand={ansicht.stand} erneut={ansicht.start}>
  <div class="kopf">
    {#if profil?.bild}<img class="av" src={profil.bild} alt="" />{/if}
    <div>
      {#if profil?.about}<p class="about">{profil.about}</p>{/if}
      {#if arten.length}
        <p class="arten">
          {#each arten as a (a)}<span>{ART_NAME[a]}</span>{/each}
        </p>
      {/if}
      <Knopf href="/communities" ding="communities" variante="leise">‹ Alle Communities</Knopf>
    </div>
  </div>

  {#if mitglieder.length}
    <section>
      <h2>Mitglieder</h2>
      <p class="meta">{mitglieder.length} {mitglieder.length === 1 ? 'Mitglied' : 'Mitglieder'}</p>
      {#if gezeigt.length}
        <ul class="mitglieder">
          {#each gezeigt as p (p.pk)}
            <!-- Pfad dieser App; resolve() kennt die Routen der Phase 2 noch nicht -->
            <li>
              <Knopf href="/personen/{p.npub}" ding="personen" variante="rand">{p.name}</Knopf>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  <section>
    <h2>Katalog</h2>
    <p class="sub">Was diese Community aus dem gemeinsamen Datenraum teilt und zusammenstellt.</p>
    {#if !co}
      <p class="leer">
        Einen Katalog gibt es bisher für die Communities des Netzwerks:
        {CO_SCHLUESSEL.map((c) => c.name).join(', ')}.
      </p>
    {:else}
      <div class="aktion">
        <Knopf
          variante="rand"
          ding="communities"
          onclick={() => kopiere(location.href, 'Link zum Katalog kopiert.')}>Teilen</Knopf
        >
        {#if !co.eigene}
          <details>
            <summary>Einbetten</summary>
            <p>Der Shortcode zeigt dieselben geteilten Materialien auf einer WordPress-Seite.</p>
            <code>{shortcode}</code>
            <Knopf
              variante="leise"
              ding="communities"
              onclick={() => kopiere(shortcode, 'Shortcode kopiert.')}>Shortcode kopieren</Knopf
            >
          </details>
        {/if}
        <span class="meldung" role="status">{meldung}</span>
      </div>

      <h3>In der Community geteilt</h3>
      {#if eintraege.length}
        <p class="meta">zuletzt geteilt am {datumKurz(eintraege[0].zeit)} · {pruefText}</p>
        {#each gruppen as g (g.titel)}
          {#if g.es.length || g.extra}
            <h4>{g.titel}</h4>
            <div class="raster">
              {#each mehr[g.titel] ? g.es : g.es.slice(0, 12) as e (e.adr)}
                {@render karte(e)}
              {/each}
            </div>
            {#if g.es.length > 12 && !mehr[g.titel]}
              <Knopf variante="leise" ding="communities" onclick={() => (mehr[g.titel] = true)}
                >mehr ({g.es.length - 12})</Knopf
              >
            {/if}
            {#if g.extra}<p class="meta">{g.extra}</p>{/if}
          {/if}
        {/each}
      {:else if ansicht.stand.art !== 'laedt'}
        <p class="leer">
          In dieser Community wurde noch nichts geteilt. Material, Beiträge oder Termine, die im
          Datenraum mit ihr geteilt werden, erscheinen hier ohne Umweg.
        </p>
      {/if}

      {#if kuratiert.length}
        <h3>Vom Redaktionskreis zusammengestellt</h3>
        {#each kuratiert as l (l.d)}
          {@const da = l.eintraege.filter((e) => e.ev).length}
          {@const u = l.unaufloesbar + l.eintraege.length - da}
          <section class="liste">
            {#if l.bild}<img class="listbild" src={l.bild} alt="" loading="lazy" />{/if}
            <h4>{l.titel}</h4>
            {#if l.beschreibung}<p>{l.beschreibung}</p>{/if}
            <p class="meta">
              Stand vom {datumKurz(l.stand)} · {da} Einträge{u > 0 ? ` · ${u} nicht auflösbar` : ''}
            </p>
            <div class="raster">
              {#each l.eintraege as e (e.adr)}{@render karte(e)}{/each}
            </div>
            <Knopf
              variante="leise"
              ding="communities"
              onclick={() => kopiere('nostr:' + naddrFuer(l.ev), 'Adresse der Liste kopiert.')}
              >Liste teilen</Knopf
            >
          </section>
        {/each}
      {/if}

      {#if co.pool}
        <section class="pool">
          <h3>Der Materialpool als Katalog</h3>
          <p>Der Materialpool von rpi-virtuell ist der offene Katalog dieser Community.</p>
          <Knopf href="/material" ding="material" variante="rand">Zum Material</Knopf>
        </section>
      {/if}

      <p class="hinweis">
        {#if pruefung === 'geprueft'}
          Diese Community ist moderiert: Gezeigt wird, was ihre Mitglieder veröffentlicht oder
          geteilt haben{geprueft.verborgen
            ? `; ${geprueft.verborgen} ${geprueft.verborgen === 1 ? 'Eintrag von anderen bleibt' : 'Einträge von anderen bleiben'} verborgen`
            : ''}. Weggelassen ist außerdem, was die Community selbst entfernt hat.
        {:else if pruefung === 'offen'}
          Diese Community ist offen: Gezeigt wird alles, was mit ihr geteilt wurde; weggelassen ist
          nur, was die Community selbst entfernt hat.
        {:else}
          Gezeigt wird, was mit dieser Community geteilt wurde, ohne Prüfung der Mitgliederrollen;
          weggelassen ist nur, was die Community selbst entfernt hat.
        {/if}
      </p>
    {/if}
  </section>
</Seite>

{#snippet karte(/** @type {Eintrag} */ e)}
  <div class="eintrag">
    {#if !e.ev}
      <p class="unaufl">nicht auflösbar</p>
    {:else if e.ev.kind === 30142}
      <MaterialKarte ev={e.ev} />
    {:else if e.ev.kind === 30023}
      <BeitragKarte ev={e.ev} />
    {:else if e.ev.kind === 31923}
      <TerminKarte ev={e.ev} />
    {:else}
      <p class="unaufl">nicht darstellbar</p>
    {/if}
    {#if e.geteilt}<p class="von">geteilt von {geteiltVon(e.geteilt)}</p>{/if}
  </div>
{/snippet}

<style>
  .kopf {
    display: flex;
    gap: 20px;
    align-items: flex-start;
    margin-bottom: 18px;
  }
  .av {
    flex: 0 0 96px;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--nt-communities);
  }
  .about {
    margin: 0 0 10px;
    max-width: 68ch;
  }
  .arten,
  .mitglieder {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 0;
    list-style: none;
  }
  .arten span {
    border-radius: 999px;
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-communities);
    color: var(--nx-communities);
  }
  h2 {
    margin: 32px 0 4px;
    color: var(--nx-communities);
  }
  h3 {
    margin: 26px 0 8px;
  }
  h4 {
    margin: 18px 0 10px;
    font-family: var(--font-titel);
  }
  .sub,
  .meta,
  .leer,
  .hinweis,
  .von {
    color: var(--muted);
  }
  .meta,
  .von {
    margin: 4px 0;
    font-size: 14px;
  }
  .hinweis {
    margin-top: 28px;
    max-width: 68ch;
  }
  .aktion {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }
  details code {
    display: block;
    margin: 6px 0;
    padding: 8px 10px;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 8px;
    overflow-wrap: anywhere;
  }
  summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--nx-communities);
  }
  .meldung {
    color: var(--muted);
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: 18px;
  }
  .eintrag {
    display: flex;
    flex-direction: column;
  }
  .unaufl {
    margin: 0;
    padding: 16px 18px;
    border: 1px dashed var(--line);
    border-radius: 12px;
    color: var(--muted);
  }
  .liste {
    margin: 18px 0;
  }
  .listbild {
    max-width: 320px;
    border-radius: 8px;
  }
  .pool {
    margin-top: 28px;
    padding: 16px 18px;
    border-left: 5px solid var(--n-material);
    background: var(--card);
  }
</style>
