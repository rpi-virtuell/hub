<script>
  // Übersicht der Communities (index.html: cyLaden, cyRender; docs/daten.md, „Verbraucher: Communities (live)“).
  import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
  import Seite from '$lib/components/Seite.svelte';
  import { npubFuer } from '$lib/helpers/adresse.js';
  import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
  import { useProfileMap, useTimeline } from '$lib/stores/timeline.svelte.js';
  import {
    ART_NAME,
    communityListe,
    labelFilter,
    labelLesen,
    mitgliederZahl
  } from '$lib/communities/art.js';
  import CommunityKachel from '$lib/communities/CommunityKachel.svelte';
  import Dialog from '$lib/components/Dialog.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import blume from '$lib/assets/rpi-virtuell-blume.svg';
  import { aktionZustand } from '$lib/aktionen/zustand.js';
  import { useEigene } from '$lib/aktionen/eigene.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { ORTE } from '$lib/navigation/dinge.js';

  const filters = [
    { kinds: [10222], limit: 100 },
    ...labelFilter(),
    { kinds: [30000], '#d': ['communities'], limit: 300 },
    { kinds: [0], authors: CO_SCHLUESSEL.map((c) => c.hex) }
  ];
  const ansicht = ladeAnsicht('communities', filters);
  $effect(() => ansicht.start());

  const defs = useTimeline(() => [{ kinds: [10222] }]);
  const label = useTimeline(() => [filters[1]]);
  const listen = useTimeline(() => [filters[3]]);

  const roh = $derived(communityListe(defs(), labelLesen(label())));
  const profile = useProfileMap(() => roh.map((c) => c.hex));
  const zahl = $derived(mitgliederZahl(listen()));

  // „Meine“: nur die eigene Mitgliedsliste (kind 30000, d=communities), wie der Knopf „Beitreten“ sie liest
  const eigene = useEigene();
  const ARTEN = ['alle', 'meine', ...Object.keys(ART_NAME)];
  /** @type {Record<string, string>} */
  const ARTEN_NAME = { alle: 'Alle', meine: 'Meine', ...ART_NAME };
  let art = $state('alle');
  let suche = $state('');
  let erklaerung = $state(false);
  /** @param {string} hex */
  const meine = (hex) => !!aktionZustand('beitreten', hex, ich()?.hex, eigene());
  /** Ort mit eigener Seite, den diese Community trägt. @param {string} hex */
  const ortVon = (hex) => {
    const o = ORTE.find((x) => x.npub === npubFuer(hex));
    return o ? { id: o.id, name: o.name } : null;
  };

  const liste = $derived(
    roh
      .map((c) => ({
        ...c,
        name:
          profile().get(c.hex)?.name ||
          CO_SCHLUESSEL.find((k) => k.hex === c.hex)?.name ||
          npubFuer(c.hex).slice(0, 14) + '…',
        mitglieder: zahl.get(c.hex) || 0
      }))
      .toSorted((a, b) => b.mitglieder - a.mitglieder || a.name.localeCompare(b.name, 'de'))
  );
  const gezeigt = $derived(
    liste.filter(
      (c) =>
        (art === 'alle' || (art === 'meine' ? meine(c.hex) : c.arten.includes(art))) &&
        c.name.toLowerCase().includes(suche.trim().toLowerCase())
    )
  );
</script>

<svelte:head><title>Communities · rpi-virtuell</title></svelte:head>

<Seite
  titel="Communities"
  ding="communities"
  zahl="{roh.length} Communities"
  stand={ansicht.stand}
  erneut={ansicht.start}
>
  <div class="kopf">
    <p>
      Verschaffe dir einen Überblick über religionspädagogische Communities. Suche Verbündete,
      arbeite mit – oder gründe deine eigene Community und suche Mitstreiter_innen.
    </p>
    <Knopf ding="communities" onclick={() => (erklaerung = true)}>+ Community gründen</Knopf>
  </div>

  <div class="info">
    <img src={blume} alt="" width="42" height="42" />
    <div>
      <b>Instanzen und Communities</b>
      <p>
        Instanzen sind Orte im Netzwerk – Seiten wie relilab oder der Materialpool von rpi-virtuell.
        Communities sind Menschen, die sich zusammentun. Beides ist zu unterscheiden und doch oft
        eng verbunden: Die relilab-Community steuert und entwickelt die Instanz relilab gemeinsam
        weiter. Wo es diesen Bezug gibt, zeigt die Kachel ihn an.
      </p>
    </div>
  </div>

  <div class="leiste" role="group" aria-label="Communities filtern">
    {#each ARTEN as a (a)}
      <button type="button" aria-pressed={art === a} onclick={() => (art = a)}>
        {ARTEN_NAME[a]}
      </button>
    {/each}
    <input
      type="search"
      bind:value={suche}
      placeholder="Community suchen"
      aria-label="Community suchen"
    />
  </div>

  {#if gezeigt.length}
    <div class="raster">
      {#each gezeigt as c (c.hex)}
        <CommunityKachel
          hex={c.hex}
          name={c.name}
          about={profile().get(c.hex)?.about}
          bild={profile().get(c.hex)?.bild}
          arten={c.arten}
          mitglieder={c.mitglieder}
          ort={ortVon(c.hex)}
          katalog={CO_SCHLUESSEL.some((k) => k.hex === c.hex)}
        />
      {/each}
    </div>
  {:else if art === 'meine' && !ich()}
    <p class="leer">Melde dich an, dann stehen hier die Communities, denen du beigetreten bist.</p>
  {:else if ansicht.stand.art !== 'laedt'}
    <p class="leer">Keine Community gefunden.</p>
  {/if}
  <p class="hinweis">
    Hier stehen Communities mit eigenem Schlüssel im Datenraum, die das Team als thematisch,
    institutionell oder projektbezogen eingeordnet hat. Weitere erscheinen, sobald ihr Konto
    angelegt und eingeordnet ist.
    <button type="button" class="link" onclick={() => (erklaerung = true)}
      >So entsteht die Liste ›</button
    >
  </p>
</Seite>

<Dialog bind:offen={erklaerung} titel="Eine Community gründen" ding="communities">
  <p>
    Im offenen Datenraum kann jede und jeder eine Community anlegen: mit einem eigenen Konto und
    einer Beschreibung der Community. Eine Community ist da, wo Menschen zusammenkommen und
    gemeinsam an religiöser Bildung arbeiten – thematisch, im Rahmen einer Einrichtung oder in einem
    Vorhaben auf Zeit.
  </p>
  <p>
    rpi-virtuell zeigt davon die Communities, die zum Feld der religiösen Bildung passen. Das
    Projektteam ordnet sie dafür als thematisch, institutionell oder projektbezogen ein. Erst dann
    erscheint eine Community hier. Als was sie erscheint, kann sie selbst an ihre Beschreibung
    hängen.
  </p>
  <p>
    Eine Community anlegen lässt sich hier noch nicht; das kommt in einem der nächsten Schritte.
  </p>
</Dialog>

<style>
  .kopf {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 24px;
    align-items: flex-end;
    justify-content: space-between;
    margin: -12px 0 18px;
  }
  .kopf p {
    max-width: 60ch;
    margin: 0;
    color: var(--muted);
  }
  .info {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    margin: 0 0 20px;
    padding: 18px 22px;
    border: 1px solid var(--line);
    background: var(--card);
  }
  .info img {
    flex: 0 0 auto;
  }
  .info b {
    display: block;
    margin-bottom: 2px;
    font: 600 22px var(--font-schmal);
  }
  .info p {
    margin: 0;
    font-size: 15.5px;
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--nx-communities);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
  .leiste {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 0 0 22px;
  }
  .leiste button {
    min-height: 44px;
    padding: 6px 14px;
    border: 1.5px solid var(--line);
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 15px;
    cursor: pointer;
  }
  .leiste button[aria-pressed='true'] {
    background: var(--nx-communities);
    border-color: var(--nx-communities);
    color: var(--card);
  }
  .leiste input {
    margin-left: auto;
    min-width: 220px;
    min-height: 44px;
    padding: 7px 16px;
    border: 1.5px solid var(--line);
    background: var(--card);
    font: inherit;
    font-size: 15px;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: 18px;
  }
  .leer,
  .hinweis {
    color: var(--muted);
  }
  .hinweis {
    margin-top: 28px;
    font-size: 15px;
  }
</style>
