<script>
  // Raum einer Community wie im Prototyp (index.html: crRender, crMain, crHinweis, katRender): Kopf mit Zeichen,
  // Mitgliederzahl, Ort und „Beitreten“; der Feed (geteilt und selbst veröffentlicht) als Übersicht und in den
  // Reitern Lernen, Artikel, Kalender (`?tab=`); der Katalog unter `?zu=katalog`.
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import { GRUPPEN_RELAY } from '$lib/config/relays.js';
  import BeitragKarte from '$lib/components/BeitragKarte.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import Beitragen from '$lib/teilen/Beitragen.svelte';
  import MaterialKarte from '$lib/components/MaterialKarte.svelte';
  import Seite from '$lib/components/Seite.svelte';
  import Inhalt from '$lib/components/Inhalt.svelte';
  import TerminKarte from '$lib/components/TerminKarte.svelte';
  import { naddrFuer, npubFuer } from '$lib/helpers/adresse.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { profilAus } from '$lib/helpers/profil.js';
  import { evToTermin } from '$lib/helpers/termin.js';
  import { coEintraege, communityFilter, zielFilter } from '$lib/loaders/community.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useTimeline } from '$lib/stores/timeline.svelte.js';
  import {
    ART_NAME,
    HUB_KONTO,
    LABEL_NS,
    artVon,
    labelLesen,
    mitgliederZahl
  } from '$lib/communities/art.js';
  import {
    aufloesen,
    eigeneEintraege,
    feedEintraege,
    katalogListen,
    kurzHash
  } from '$lib/communities/katalog.js';
  import { ORTE } from '$lib/navigation/dinge.js';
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
    // was der Schlüssel selbst veröffentlicht hat, und die Mitgliedslisten, die ihn nennen (nur gezählt)
    const eigen = { kinds: [30142, 30023, 31923], authors: [hex], limit: 150 };
    const listen = { kinds: [30000], '#d': ['communities'], '#p': [hex], limit: 300 };
    if (co?.eigene)
      return [
        eigen,
        { kinds: [30004], authors: [hex], limit: 20 },
        { kinds: [0], authors: [hex], limit: 1 },
        art,
        listen
      ];
    return [
      ...communityFilter(hex),
      def,
      { kinds: [30223], '#d': [hex], limit: 20 },
      art,
      eigen,
      listen
    ];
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
    co?.eigene
      ? listen.flatMap((l) => l.eintraege)
      : [...coEintraege(events(), hex), ...listen.flatMap((l) => l.eintraege)].filter((e) => !e.ev)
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

  // Feed: geteilt (nach der Rollenprüfung) und selbst veröffentlicht, für jede Community mit Schlüssel
  const feed = $derived(
    aufloesen(
      feedEintraege(
        co?.eigene ? [] : coEintraege(geprueft.events, hex),
        eigeneEintraege(events(), hex)
      ),
      gefunden
    ).filter((e) => e.ev)
  );
  const reiter = $derived(
    page.url.searchParams.get('zu') === 'katalog'
      ? 'katalog'
      : ['lern', 'art', 'kal'].includes(page.url.searchParams.get('tab') || '')
        ? /** @type {string} */ (page.url.searchParams.get('tab'))
        : 'home'
  );
  const REITER = [
    ['home', 'Übersicht'],
    ['lern', 'Lernen'],
    ['art', 'Artikel'],
    ['kal', 'Kalender'],
    ['katalog', 'Katalog']
  ];
  /** @param {string} r */
  const frage = (r) => (r === 'home' ? '' : r === 'katalog' ? '?zu=katalog' : '?tab=' + r);
  /** @param {string} r */
  const reiterHref = (r) => resolve('/communities/[npub]', { npub }) + frage(r);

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
  const fMaterial = $derived(feed.filter((e) => e.kind === 30142));
  const fBeitraege = $derived(feed.filter((e) => e.kind === 30023));
  const fTermine = $derived(feed.filter((e) => e.kind === 31923));
  const fKommend = $derived(
    fTermine
      .filter((e) => ende(e) >= jetzt)
      .toSorted((a, b) => (a.ev ? evToTermin(a.ev).start : 0) - (b.ev ? evToTermin(b.ev).start : 0))
  );
  const fZeit = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const ort = $derived(ORTE.find((o) => o.npub === npub));
  const kuerzel = $derived(
    (name.match(/[\p{L}\p{N}]+/gu) || [])
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
  );

  /** @type {Record<string, boolean>} */
  let mehr = $state({});

  const pruefText = $derived(
    pruefung === 'geprueft'
      ? 'nur von Mitgliedern'
      : pruefung === 'offen'
        ? 'offene Community'
        : 'ohne Rollenprüfung'
  );

  // Nur die Zahl: niemand wird allein wegen einer Mitgliedschaft namentlich gezeigt (ADR-0008).
  const mitglieder = $derived(gruppe && !gruppe.privat ? [...gruppe.mitglieder] : []);
  const zahl = $derived(mitgliederZahl(events()).get(hex) || mitglieder.length); // wie auf der Kachel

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

<div class="raum">
  <Seite titel={name} ding="communities" stand={ansicht.stand} erneut={ansicht.start}>
    <div class="top">
      <div class="id">
        <!-- cr-name im Prototyp: Zeichen und Titel nebeneinander in der Karte -->
        <div class="name">
          <span class="av">
            {#if profil?.bild}<img src={profil.bild} alt="" />{:else}{kuerzel}{/if}
          </span>
          <h1>{name}</h1>
        </div>
        {#if profil?.about}<p class="about"><Inhalt text={profil.about} /></p>{/if}
        <p class="zeile">
          {#if zahl}<span class="meta">{zahl} {zahl === 1 ? 'Mitglied' : 'Mitglieder'}</span>{/if}
          {#each arten as a (a)}<span class="art">{ART_NAME[a]}</span>{/each}
          {#if ort}
            <a class="rel" href={resolve('/orte/[kennung]', { kennung: ort.id })}
              >↔ Instanz: {ort.name} ›</a
            >
          {/if}
        </p>
      </div>
      <div class="act"><AktionKnopf was="beitreten" ziel={hex} {name} ding="communities" /></div>
    </div>

    <p class="feed">
      <b>Feed von {name}</b>
      <span
        >Hier läuft zusammen, was {name} im Netz teilt: Material, Beiträge und Termine, ungefiltert und
        nach Zeit.{ort?.web
          ? ` Redaktionell betreut, eingeordnet, im eigenen Design und mit Ansprechpersonen findest du ${name} auf der eigenen Webseite.`
          : ''}</span
      >
      {#if ort?.web}
        <Knopf href={resolve('/orte/[kennung]', { kennung: ort.id })} ding="communities"
          >Zur Webseite ›</Knopf
        >
      {/if}
    </p>

    <nav class="reiter" aria-label="Bereiche der Community">
      {#each REITER as [r, label] (r)}
        <a
          href="{resolve('/communities/[npub]', { npub })}{frage(r)}"
          aria-current={reiter === r ? 'page' : undefined}>{label}</a
        >
      {/each}
      <a class="zurueck" href={resolve('/communities')}>‹ Alle Communities</a>
    </nav>

    {#if reiter === 'home'}
      <section>
        <h2>Materialien</h2>
        {@render materialien(6)}
      </section>
      <div class="spalten">
        <section>
          <h2>Beiträge</h2>
          {@render beitraege(4)}
        </section>
        <section>
          <h2>Kommende Termine</h2>
          {@render terminListe(5)}
        </section>
      </div>
    {:else if reiter === 'lern'}
      <section>
        <h2 class="mit">Lernen <Beitragen was="material" raum={hex} raumName={name} /></h2>
        {@render materialien(60)}
      </section>
    {:else if reiter === 'art'}
      <section>
        <h2 class="mit">Artikel <Beitragen was="beitrag" raum={hex} raumName={name} /></h2>
        {@render beitraege(90)}
      </section>
    {:else if reiter === 'kal'}
      <section>
        <h2 class="mit">Kalender <Beitragen was="termin" raum={hex} raumName={name} /></h2>
        {@render terminListe(200)}
        {#if fTermine.length > fKommend.length}
          <p class="leer">und {fTermine.length - fKommend.length} vergangene</p>
        {/if}
      </section>
    {:else}
      <section>
        <h2>Katalog von {name}</h2>
        <p class="sub">
          Was diese Community aus dem gemeinsamen Datenraum teilt und zusammenstellt.
        </p>
        {#if !co}
          <p class="leer">
            Einen Katalog gibt es bisher für die Communities des Netzwerks:
            {CO_SCHLUESSEL.map((c) => c.name).join(', ')}.
            <a href={resolve('/communities')}>Zu den Communities ›</a>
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
                <p>
                  Der Shortcode zeigt dieselben geteilten Materialien auf einer WordPress-Seite.
                </p>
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
                {#if l.beschreibung}<p><Inhalt text={l.beschreibung} /></p>{/if}
                <p class="meta">
                  Stand vom {datumKurz(l.stand)} · {da} Einträge{u > 0
                    ? ` · ${u} nicht auflösbar`
                    : ''}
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
              Diese Community ist offen: Gezeigt wird alles, was mit ihr geteilt wurde; weggelassen
              ist nur, was die Community selbst entfernt hat.
            {:else}
              Gezeigt wird, was mit dieser Community geteilt wurde, ohne Prüfung der
              Mitgliederrollen; weggelassen ist nur, was die Community selbst entfernt hat.
            {/if}
          </p>
        {/if}
      </section>
    {/if}
  </Seite>
</div>

{#snippet leer(/** @type {string} */ text)}
  <p class="leer">{ansicht.stand.art === 'laedt' && !feed.length ? 'Wird geladen …' : text}</p>
{/snippet}

{#snippet materialien(/** @type {number} */ n)}
  {#if fMaterial.length}
    <div class="raster">
      {#each fMaterial.slice(0, n) as e (e.adr)}{@render karte(e)}{/each}
    </div>
    {#if reiter === 'home' && fMaterial.length > n}
      <p class="alle">
        <Knopf href={reiterHref('lern')} ding="communities" variante="rand"
          >Alle {fMaterial.length} Materialien ›</Knopf
        >
      </p>
    {/if}
  {:else}
    {@render leer('Noch kein Material von dieser Community im Netz.')}
  {/if}
{/snippet}

{#snippet beitraege(/** @type {number} */ n)}
  {#if fBeitraege.length}
    <div class="raster">
      {#each fBeitraege.slice(0, n) as e (e.adr)}{@render karte(e)}{/each}
    </div>
    {#if reiter === 'home' && fBeitraege.length > n}
      <p class="alle">
        <Knopf href={reiterHref('art')} ding="communities" variante="rand"
          >Alle {fBeitraege.length} Beiträge ›</Knopf
        >
      </p>
    {/if}
  {:else}
    {@render leer('Noch keine Beiträge von dieser Community im Netz.')}
  {/if}
{/snippet}

{#snippet terminListe(/** @type {number} */ n)}
  {#if fKommend.length}
    <ul class="termine">
      {#each fKommend.slice(0, n) as e (e.adr)}
        {@const t = evToTermin(/** @type {import('nostr-tools').Event} */ (e.ev))}
        <li>
          <a href={resolve('/termine/[naddr]', { naddr: t.naddr })}>
            <small>{t.start ? fZeit.format(t.start * 1000) : ''}</small>
            <b>{t.titel || 'Termin ohne Titel'}</b>
          </a>
        </li>
      {/each}
    </ul>
    {#if reiter === 'home' && fKommend.length > n}
      <p class="alle">
        <Knopf href={reiterHref('kal')} ding="communities" variante="rand"
          >Alle {fKommend.length} Termine ›</Knopf
        >
      </p>
    {/if}
  {:else}
    {@render leer('Keine bevorstehenden Termine von dieser Community im Netz.')}
  {/if}
{/snippet}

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
    {#if e.geteilt && reiter === 'katalog'}<p class="von">
        geteilt von {geteiltVon(e.geteilt)}
      </p>{/if}
  </div>
{/snippet}

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 14px 24px;
    margin: 18px 0 22px;
    border: 1px solid var(--line);
    background: var(--card);
  }
  /* Der Titel steht in der Karte (cr-top), nicht über ihr */
  .raum :global(.spalte > header) {
    display: none;
  }
  .id {
    display: flex;
    flex: 1 1 360px;
    flex-direction: column;
    gap: 10px;
    padding: 20px 24px;
  }
  .name {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }
  h1 {
    margin: 0;
    font: 600 40px/1 var(--font-schmal);
    color: var(--ink);
  }
  @media (max-width: 700px) {
    h1 {
      font-size: 30px;
    }
  }
  .av {
    display: grid;
    flex: 0 0 64px;
    place-items: center;
    width: 64px;
    height: 64px;
    overflow: hidden;
    border-radius: 50%;
    background: var(--nx-communities);
    color: var(--card);
    font: 600 23px var(--font-schmal);
  }
  .av img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    background: var(--card);
  }
  .about {
    margin: 0;
    max-width: 68ch;
  }
  .zeile {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: center;
    margin: 0;
  }
  .art {
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-communities);
    color: var(--nx-communities);
  }
  .rel {
    padding: 2px 10px;
    border: 1px solid var(--nt-communities);
    font-size: 13px;
    font-weight: 600;
    color: var(--nx-communities);
    text-decoration: none;
  }
  .act {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px 28px;
    background: var(--nt-communities);
  }
  .feed {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    align-items: center;
    margin: 0 0 14px;
    padding: 12px 16px;
    border-left: 6px solid var(--n-material);
    background: var(--nt-material);
    font-size: 15.5px;
  }
  .feed b {
    font: 600 20px var(--font-schmal);
    color: var(--nx-material);
  }
  .feed :global(.knopf) {
    margin-left: auto;
  }
  .reiter {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
    margin: 0 0 6px;
    border-bottom: 1px solid var(--line);
  }
  .reiter a {
    padding: 8px 0;
    border-bottom: 3px solid transparent;
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
  }
  .reiter a[aria-current='page'] {
    border-bottom-color: var(--n-communities);
    color: var(--nx-communities);
  }
  .reiter .zurueck {
    margin-left: auto;
    color: var(--muted);
  }
  .spalten {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 22px;
  }
  @media (max-width: 860px) {
    .spalten {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .mit {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .alle {
    margin: 14px 0 0;
  }
  .termine {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .termine a {
    display: flex;
    flex-direction: column;
    margin-bottom: 10px;
    padding: 12px 14px 12px 34px;
    border: 1px solid var(--line);
    background: var(--card)
      radial-gradient(circle at 17px 50%, var(--n-termine) 6px, transparent 6.5px);
    color: var(--ink);
    text-decoration: none;
  }
  .termine small {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--nx-termine);
  }
  .termine b {
    font-weight: 600;
    line-height: 1.3;
  }
  .termine a:focus-visible,
  .reiter a:focus-visible,
  .rel:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  h2 {
    margin: 26px 0 12px;
    font: 600 26px var(--font-schmal);
    color: var(--ink);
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
  /* jede Karte so hoch wie die höchste ihrer Reihe */
  .eintrag > :global(.karte) {
    flex: 1;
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
