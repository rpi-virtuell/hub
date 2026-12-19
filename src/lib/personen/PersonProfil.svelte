<script>
  // Person (docs/daten.md, „Verbraucher: Person“; index.html: prOpen, prRender, eintragKarte).
  import { resolve } from '$app/paths';
  import Seite from '$lib/components/Seite.svelte';
  import Inhalt from '$lib/components/Inhalt.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import AktionKnopf from '$lib/aktionen/AktionKnopf.svelte';
  import Lizenzpille from '$lib/components/Lizenzpille.svelte';
  import { hexAusNpub, naddrFuer, npubFuer } from '$lib/helpers/adresse.js';
  import { materialAus } from '$lib/helpers/amb.js';
  import { datumKurz } from '$lib/helpers/datum.js';
  import { tagWert, zeitWert } from '$lib/helpers/tags.js';
  import Avatar from '$lib/personen/Avatar.svelte';
  import Ungueltig from '$lib/personen/Ungueltig.svelte';
  import { usePerson } from '$lib/personen/person.svelte.js';
  import { PUBS_MAX } from '$lib/personen/logik.js';
  import { SAMMLUNG_KIND, sammlungKurz } from '$lib/sammlungen/logik.js';

  /** @type {{ npub: string }} */
  let { npub } = $props();
  // Rückprobe: nur ein npub, der genau so wieder entsteht, gilt.
  const hex = $derived.by(() => {
    const h = hexAusNpub(npub);
    return h && npubFuer(h) === npub ? h : null;
  });
  const person = usePerson(() => hex);
  const p = $derived(person.profil);
  const u = $derived(person.ueber);
  const titel = $derived(p ? p.name : 'Profil');
  const abschnitte = $derived([
    { titel: 'Materialien', evs: person.materialien },
    { titel: 'Beiträge', evs: person.beitraege },
    { titel: 'Termine', evs: person.termine },
    // Sammlungen nur, wenn es welche gibt
    ...(person.sammlungen.length
      ? [{ titel: 'Sammlungen', evs: person.sammlungen.map((s) => s.ev) }]
      : [])
  ]);
  const ERSTE = 10;
  /** @param {unknown[]} evs */
  const zahl = (evs) => (evs.length >= PUBS_MAX ? `${PUBS_MAX}+` : String(evs.length));
  // Aufgeklappte Abschnitte (Titel); keine Liste zeigt alle Einträge einer Person, darum klappt das Profil auf.
  let offen = $state(/** @type {string[]} */ ([]));
  /** @param {string} t */
  const umschalten = (t) =>
    (offen = offen.includes(t) ? offen.filter((x) => x !== t) : [...offen, t]);

  /** Einfache Karte wie eintragKarte: Titel (sonst die Kennung d), darunter Art und Datum. @param {import('nostr-tools').Event} ev */
  function eintrag(ev) {
    const naddr = naddrFuer(ev);
    if (ev.kind === 30142) {
      const m = materialAus(ev);
      const zeile = [
        m.arten.map((a) => a.label).join(', '),
        m.quelle,
        m.stufen.map((x) => x.label).join(', ')
      ];
      return {
        href: resolve('/material/[naddr]', { naddr }),
        titel: m.titel,
        zeile: zeile.filter(Boolean).join(' · '),
        lizenz: m.lizenz ?? ''
      };
    }
    if (ev.kind === SAMMLUNG_KIND) {
      const s = sammlungKurz(ev);
      return {
        href: resolve('/sammlungen/[naddr]', { naddr }),
        titel: s.titel,
        zeile: `${s.zahl} ${s.zahl === 1 ? 'Eintrag' : 'Einträge'}`,
        lizenz: null
      };
    }
    const termin = ev.kind === 31923;
    return {
      href: resolve(termin ? '/termine/[naddr]' : '/news/[naddr]', { naddr }),
      titel: tagWert(ev, 'title') || tagWert(ev, 'd'),
      zeile: datumKurz(
        termin
          ? zeitWert(tagWert(ev, 'start'))
          : zeitWert(tagWert(ev, 'published_at')) || ev.created_at
      ),
      lizenz: null
    };
  }
</script>

<svelte:head><title>{titel} · rpi-virtuell</title></svelte:head>

{#snippet zeile(
  /** @type {string} */ name,
  /** @type {string[]} */ liste,
  /** @type {string} */ ding
)}
  {#if liste.length}
    <p class="zeile" style:--c="var(--nt-{ding})" style:--t="var(--nx-{ding})">
      <span>{name}</span>
      {#each liste as x (x)}<i>{x}</i>{/each}
    </p>
  {/if}
{/snippet}

<!-- pe-kopf im Prototyp: mit Profil steht der Name neben dem Bild, nicht darüber -->
<div class:mit-kopf={!!p}>
  <Seite
    {titel}
    ding="personen"
    stand={person.stand}
    erneut={person.erneut}
    zahl={person.k0 ? `Profil vom ${datumKurz(person.k0.created_at)}` : ''}
  >
    {#if !hex}
      <Ungueltig satz="Kein gültiges Profil in der Adresse." />
    {:else if p}
      <div class="kopf">
        <Avatar profil={p} gross />
        <div>
          <h1>{p.name}</h1>
          {#if p.bot}<p class="chips"><span>automatisches Konto</span></p>{/if}
          {#if !u.about && p.about}<p class="about"><Inhalt text={p.about} /></p>{/if}
          {#if p.nip05}<p><small>{p.nip05}</small></p>{/if}
          {#if p.web}<p><small>{p.web.replace(/^https?:\/\//i, '')}</small></p>{/if}
          {#if hex}
            <p class="aktion">
              <AktionKnopf was="folgen" ziel={hex} name={p.name} ding="personen" />
              {#if !p.bot}<Knopf href="/personen/{npub}/kontakt" ding="personen"
                  >Nachricht schreiben ›</Knopf
                >{/if}
            </p>
          {/if}
        </div>
      </div>

      {#if u.about || u.bereiche.length || u.faecher.length || u.interessen.length || u.orte.length}
        <section>
          <h2>Über</h2>
          {#if u.about}<p class="about lang"><Inhalt text={u.about} /></p>{/if}
          {@render zeile('Bildungsbereich', u.bereiche, 'material')}
          {@render zeile('Fächer', u.faecher, 'personen')}
          {@render zeile('Interessen', u.interessen, 'communities')}
          {@render zeile('Orte', u.orte, 'termine')}
        </section>
      {/if}

      {#if person.comms.length || person.weitere}
        <section>
          <h2>Communities</h2>
          <p class="zeile" style:--c="var(--nt-personen)" style:--t="var(--nx-personen)">
            {#each person.comms as c (c.hex)}
              <a href={resolve('/communities/[npub]', { npub: c.npub })}>{c.name}</a>
            {/each}
            {#if person.weitere}<i>und {person.weitere} weitere</i>{/if}
          </p>
        </section>
      {/if}

      {#each abschnitte as a (a.titel)}
        {@const alle = offen.includes(a.titel)}
        {@const mehr = a.evs.length > ERSTE}
        <section>
          <h2>
            {#if mehr}
              <button
                type="button"
                class="art"
                aria-expanded={alle}
                onclick={() => umschalten(a.titel)}>{a.titel} <span>· {zahl(a.evs)}</span></button
              >
            {:else}
              {a.titel}{#if a.evs.length}&nbsp;<span>· {zahl(a.evs)}</span>{/if}
            {/if}
          </h2>
          {#if a.evs.length}
            <div class="pubs">
              {#each alle ? a.evs : a.evs.slice(0, ERSTE) as ev (ev.id)}
                {@const x = eintrag(ev)}
                <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt schon aus resolve() -->
                <a class="eintrag" href={x.href}>
                  <b>{x.titel}</b>
                  {#if x.zeile}<span>{x.zeile}</span>{/if}
                  {#if x.lizenz !== null}<span><Lizenzpille url={x.lizenz} /></span>{/if}
                </a>
              {/each}
            </div>
            {#if mehr}
              <p class="mehr">
                <Knopf variante="leise" ding="personen" onclick={() => umschalten(a.titel)}
                  >{alle ? 'Weniger zeigen' : `Alle zeigen (${zahl(a.evs)})`}</Knopf
                >
              </p>
            {/if}
          {:else}
            <p class="leer">noch nichts veröffentlicht</p>
          {/if}
        </section>
      {/each}
      <p class="zurueck">
        <Knopf href="/personen" ding="personen">Zu den Personen ›</Knopf>
      </p>
    {:else if !person.stand || person.stand.art === 'laedt'}
      <p class="satz">Profil wird geladen …</p>
    {:else if !person.antwort}
      <Ungueltig satz="Die Relays antworten gerade nicht." />
    {:else}
      <Ungueltig satz="Zu diesem Schlüssel liegt kein Profil vor." />
    {/if}
  </Seite>
</div>

<style>
  .mit-kopf :global(.spalte > header) {
    display: none;
  }
  .kopf {
    display: flex;
    gap: 20px;
    align-items: flex-start;
    margin: 18px 0 8px;
  }
  .kopf p {
    margin: 0 0 6px;
  }
  /* wie der farbige Titel in Seite (pe-in h1) */
  h1 {
    margin: 0 0 8px;
    font: 600 clamp(30px, 4.5vw, 44px) / 1.1 var(--font-titel);
    color: var(--nx-personen);
  }
  small {
    font-size: 14px;
    color: var(--muted);
  }
  .about {
    max-width: 68ch;
    color: var(--ink);
  }
  .lang {
    font-size: 17px;
    white-space: pre-line;
  }
  /* oben ausgerichtet: der Hinweis unter „Folgen“ hängt darunter und schiebt nichts */
  .aktion {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: flex-start;
    margin-top: 10px;
  }
  .chips {
    display: flex;
    gap: 6px;
  }
  .chips span {
    border-radius: 999px;
    padding: 1px 10px;
    font-size: 13px;
    font-weight: 600;
    background: var(--nt-personen);
    color: var(--nx-personen);
  }
  h2 {
    margin: 26px 0 10px;
    font: 600 20px/1.3 var(--font-titel);
    color: var(--nx-personen);
  }
  .zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 8px 0;
  }
  .zeile span {
    margin-right: 4px;
    font-size: 14px;
    color: var(--muted);
  }
  .zeile i,
  .zeile a {
    font-style: normal;
    font-size: 14px;
    font-weight: 600;
    border-radius: 999px;
    padding: 3px 12px;
    background: var(--c);
    color: var(--t);
    text-decoration: none;
  }
  .zeile a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  h2 span {
    color: var(--muted);
    font-weight: 400;
  }
  .art {
    all: unset;
    cursor: pointer;
  }
  .art:hover {
    text-decoration: underline;
  }
  .art:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .mehr {
    margin: 12px 0 0;
  }
  .pubs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  .eintrag {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 18px 20px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card);
    color: var(--ink);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .eintrag:hover {
    border-color: var(--n-personen);
  }
  .eintrag:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .eintrag b {
    font: 600 16px/1.3 var(--font-titel);
  }
  .eintrag span {
    font-size: 14px;
    color: var(--muted);
  }
  .leer {
    margin: 0;
    color: var(--muted);
  }
  .zurueck {
    margin-top: 26px;
  }
  .satz {
    margin: 0 0 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    max-width: 68ch;
  }
</style>
