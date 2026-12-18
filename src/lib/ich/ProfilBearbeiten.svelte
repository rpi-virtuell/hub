<script>
  // Profil bearbeiten (docs/daten.md; index.html: pbAuf, pbSpeichern). Formular nach edufeed-app
  // src/lib/components/EditProfileModal.svelte (Stand 07fac479e) als Vorbild, Felder wie im Prototyp.
  // Beim Öffnen frisch von allen Relays; ohne Antwort keine Felder, damit kein Profil blind überschrieben wird.
  import { untrack } from 'svelte';
  import Dialog from '$lib/components/Dialog.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { frischHolen, senden } from '$lib/stores/senden.js';
  import {
    PB_BEREICHE,
    PB_BEREICH_NS,
    PB_BILD,
    PB_FACH_NS,
    PB_FAECHER,
    PB_WEB,
    ohneDoppelte,
    pbInhalt,
    pbInteressen,
    pbKontext,
    pbLabel,
    pbListe
  } from './profil.js';

  /** @type {{ offen?: boolean, hex: string }} */
  let { offen = $bindable(false), hex } = $props();

  /** @typedef {import('./profil.js').Begriff} Begriff */
  /** @typedef {import('./profil.js').Ort} Ort */

  /** Was die Relays geliefert haben; null solange geladen wird. */
  let basis = $state.raw(/** @type {{ alt: any, k0: any, liste: any } | null} */ (null));
  let fehler = $state('');
  let laeuft = $state(false);
  let name = $state('');
  let nameAlt = '';
  let about = $state('');
  let picture = $state('');
  let banner = $state('');
  let website = $state('');
  let bereiche = $state(/** @type {string[]} */ ([]));
  /** Begriffe, die die Seite nicht kennt, bleiben erhalten. */
  let fremdeBereiche = /** @type {Begriff[]} */ ([]);
  let faecher = $state.raw(/** @type {Begriff[]} */ ([]));
  let interessen = $state.raw(/** @type {string[]} */ ([]));
  let orte = $state.raw(/** @type {Ort[]} */ ([]));
  let neuesInteresse = $state('');
  let neuerOrt = $state('');

  const mitFach = $derived(bereiche.includes('schule') || bereiche.includes('extra'));

  $effect(() => {
    if (offen) untrack(laden);
  });

  async function laden() {
    basis = null;
    fehler = '';
    try {
      await frischHolen({ kinds: [0, 10015], authors: [hex] });
    } catch {
      fehler =
        'Die Relays antworten gerade nicht. Bearbeiten geht erst, wenn dein bisheriges Profil gelesen werden kann.';
      return;
    }
    const k0 = eventStore.getReplaceable(0, hex);
    const liste = eventStore.getReplaceable(10015, hex);
    let alt = null;
    try {
      alt = k0 ? JSON.parse(k0.content) : null;
    } catch {
      alt = null;
    }
    if (!alt || typeof alt !== 'object' || Array.isArray(alt)) alt = null;
    const text = (/** @type {unknown} */ x, /** @type {number} */ n) =>
      typeof x === 'string' ? x.trim().slice(0, n) : '';
    const k = pbKontext(alt);
    name = nameAlt = alt ? text(alt.display_name, 80) || text(alt.name, 80) : '';
    about = text(alt?.about, 4000);
    picture = text(alt?.picture, 500);
    banner = text(alt?.banner, 500);
    website = text(alt?.website, 500);
    bereiche = PB_BEREICHE.filter((b) =>
      k.educationalLevels.some((c) => c.id === PB_BEREICH_NS + b[0])
    ).map((b) => b[0]);
    fremdeBereiche = k.educationalLevels.filter(
      (c) => !PB_BEREICHE.some((b) => PB_BEREICH_NS + b[0] === c.id)
    );
    faecher = k.subjects;
    orte = k.locations;
    interessen = liste ? pbInteressen(liste) : k.interests;
    basis = { alt, k0, liste };
  }

  /** @param {Event} e */
  function fachWaehlen(e) {
    const sel = /** @type {HTMLSelectElement} */ (e.target);
    const fach = PB_FAECHER.find((x) => x[0] === sel.value);
    const id = PB_FACH_NS + sel.value;
    if (fach && !faecher.some((c) => c.id === id))
      faecher = [...faecher, { id, prefLabel: { de: fach[1] }, vocab: 'schulfaecher' }];
    sel.value = '';
  }
  function interesseDazu() {
    interessen = ohneDoppelte([...interessen, neuesInteresse]);
    neuesInteresse = '';
  }
  function ortDazu() {
    const w = neuerOrt.trim();
    if (w && !orte.some((o) => o.name.toLowerCase() === w.toLowerCase()))
      orte = [...orte, { name: w }];
    neuerOrt = '';
  }
  /** Eingabetaste fügt hinzu, statt zu speichern. @param {KeyboardEvent} e @param {() => void} dazu */
  function enter(e, dazu) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    dazu();
  }

  /** @param {SubmitEvent} e */
  async function speichern(e) {
    e.preventDefault();
    if (!basis || laeuft) return;
    if (ich()?.hex !== hex || !ich()?.kannSignieren) {
      fehler = 'Du bist nicht mehr mit diesem Schlüssel angemeldet; nichts gespeichert.';
      return;
    }
    interesseDazu();
    ortDazu(); // was noch im Feld steht, gilt mit
    const f = {
      name: name.trim().slice(0, 80),
      nameAlt,
      about: about.trim().slice(0, 4000),
      picture: picture.trim(),
      banner: banner.trim(),
      website: website.trim(),
      educationalLevels: [
        ...PB_BEREICHE.filter((b) => bereiche.includes(b[0])).map((b) => ({
          id: PB_BEREICH_NS + b[0],
          prefLabel: { de: b[1], en: b[2] }
        })),
        ...fremdeBereiche
      ],
      subjects: faecher,
      locations: orte
    };
    fehler = !f.name
      ? 'Bitte gib einen Namen an.'
      : f.picture && !PB_BILD.test(f.picture)
        ? 'Die Adresse des Profilbilds muss mit https:// beginnen.'
        : f.banner && !PB_BILD.test(f.banner)
          ? 'Die Adresse des Bannerbilds muss mit https:// beginnen.'
          : f.website && !PB_WEB.test(f.website)
            ? 'Die Adresse der Website muss mit https:// oder http:// beginnen.'
            : '';
    if (fehler) return;
    laeuft = true;
    try {
      const { k0, liste } = basis;
      const r = await senden({
        kind: 0,
        tags: k0?.tags ?? [],
        content: JSON.stringify(pbInhalt(basis.alt, f)),
        created_at: (k0?.created_at ?? 0) + 1
      });
      if (!r.ok) throw new Error('Kein Relay hat das Profil angenommen; nichts gespeichert.');
      const vorlage = pbListe(liste, interessen);
      if (vorlage) {
        const r2 = await senden({ ...vorlage, created_at: (liste?.created_at ?? 0) + 1 });
        if (!r2.ok)
          throw new Error(
            'Das Profil ist gespeichert, die Interessen noch nicht. Bitte speichere noch einmal.'
          );
      }
      offen = false;
    } catch (x) {
      fehler = x instanceof Error ? x.message : String(x);
    } finally {
      laeuft = false;
    }
  }
</script>

<Dialog
  bind:offen
  titel={basis && !basis.k0 ? 'Profil anlegen' : 'Profil bearbeiten'}
  ding="personen"
>
  {#if fehler}<p class="meldung" role="alert">{fehler}</p>{/if}
  {#if !basis}
    {#if !fehler}<p>Dein Profil wird geladen …</p>{/if}
  {:else}
    <form onsubmit={speichern} novalidate>
      <h3>Wer bist du?</h3>
      <label for="pb-bild">Adresse deines Profilbilds</label>
      <input
        id="pb-bild"
        type="url"
        inputmode="url"
        placeholder="https://…"
        maxlength="500"
        bind:value={picture}
      />
      <p class="klein">Nimm nur ein Bild, das du zeigen darfst. Hochladen geht hier nicht.</p>
      <label for="pb-banner">Adresse eines Bannerbilds</label>
      <input
        id="pb-banner"
        type="url"
        inputmode="url"
        placeholder="https://…"
        maxlength="500"
        bind:value={banner}
      />
      <label for="pb-name">Name *</label>
      <input
        id="pb-name"
        type="text"
        required
        maxlength="80"
        autocomplete="nickname"
        bind:value={name}
      />

      <h3>Beschreibung</h3>
      <label for="pb-ueber">Über mich</label>
      <textarea id="pb-ueber" maxlength="4000" rows="4" bind:value={about}></textarea>

      <h3>Dein pädagogischer Kontext</h3>
      <fieldset>
        <legend>In welchem Bildungsbereich arbeitest du?</legend>
        {#each PB_BEREICHE as [k, de] (k)}
          <label class="wahl"><input type="checkbox" value={k} bind:group={bereiche} />{de}</label>
        {/each}
      </fieldset>

      <label for="pb-fach">Fächer</label>
      {@render chips(faecher.map(pbLabel), (i) => (faecher = faecher.filter((_, j) => j !== i)))}
      {#if mitFach}
        <select id="pb-fach" onchange={fachWaehlen}>
          <option value="">Fach wählen …</option>
          {#each PB_FAECHER as [id, fach] (id)}
            <option value={id} disabled={faecher.some((c) => c.id === PB_FACH_NS + id)}
              >{fach}</option
            >
          {/each}
        </select>
      {:else}
        <p class="klein">
          Fächer kannst du wählen, wenn du „Schule“ oder „Non-formale und informelle Bildung“
          angekreuzt hast.
        </p>
      {/if}

      <label for="pb-interesse">Interessen</label>
      {@render chips(interessen, (i) => (interessen = interessen.filter((_, j) => j !== i)))}
      <div class="zeile">
        <input
          id="pb-interesse"
          type="text"
          maxlength="60"
          placeholder="z. B. Friedensbildung"
          bind:value={neuesInteresse}
          onkeydown={(e) => enter(e, interesseDazu)}
        />
        <Knopf variante="rand" onclick={interesseDazu}>Hinzufügen</Knopf>
      </div>

      <label for="pb-ort">Orte, mit denen du dich verbunden fühlst</label>
      {@render chips(
        orte.map((o) => o.name),
        (i) => (orte = orte.filter((_, j) => j !== i))
      )}
      <div class="zeile">
        <input
          id="pb-ort"
          type="text"
          maxlength="80"
          placeholder="z. B. Münster"
          bind:value={neuerOrt}
          onkeydown={(e) => enter(e, ortDazu)}
        />
        <Knopf variante="rand" onclick={ortDazu}>Hinzufügen</Knopf>
      </div>

      <h3>Website</h3>
      <label for="pb-web">Adresse deiner Website</label>
      <input
        id="pb-web"
        type="url"
        inputmode="url"
        placeholder="https://…"
        maxlength="500"
        bind:value={website}
      />

      <p class="klein">
        Dein Profil ist öffentlich. Angaben aus anderen Anwendungen bleiben beim Speichern erhalten.
      </p>
      <div class="leiste">
        <Knopf variante="rand" onclick={() => (offen = false)}>Abbrechen</Knopf>
        <Knopf type="submit" ding="personen" disabled={laeuft}
          >{laeuft ? 'Speichert …' : 'Profil speichern'}</Knopf
        >
      </div>
    </form>
  {/if}
</Dialog>

{#snippet chips(/** @type {string[]} */ namen, /** @type {(i: number) => void} */ weg)}
  {#if namen.length}
    <ul class="chips">
      {#each namen as n, i (i)}
        <li>
          {n}<button type="button" aria-label="{n} entfernen" onclick={() => weg(i)}>×</button>
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<style>
  form {
    display: grid;
    gap: 6px;
  }
  h3 {
    margin: 16px 0 4px;
    font-size: 17px;
    color: var(--nx-personen);
  }
  label {
    font-size: 14px;
    color: var(--muted);
  }
  input:not([type='checkbox']),
  textarea,
  select {
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border: 1.5px solid var(--line);
    border-radius: 6px;
    font: inherit;
  }
  fieldset {
    border: 0;
    padding: 0;
    margin: 0;
  }
  legend {
    font-size: 14px;
    color: var(--muted);
  }
  .wahl {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
    color: var(--ink);
  }
  .zeile {
    display: flex;
    gap: 8px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .chips li {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 4px 2px 12px;
    border-radius: 999px;
    background: var(--nt-personen);
    color: var(--nx-personen);
    font-size: 14px;
    font-weight: 600;
  }
  .chips button {
    min-width: 32px;
    min-height: 32px;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 18px;
    cursor: pointer;
  }
  .klein {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .leiste {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 14px;
  }
  .meldung {
    margin: 0 0 12px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--nt-news);
    color: var(--nx-news);
  }
</style>
