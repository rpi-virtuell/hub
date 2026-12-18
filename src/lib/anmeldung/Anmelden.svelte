<script>
  // Anmeldedialog (docs/daten.md „Anmeldung und Schreiben“, ADR-0021). Formulare nach edufeed-app
  // src/lib/components/LoginWithPrivateKey.svelte, LoginWithBunker.svelte, LoginWithNpub.svelte
  // (Stand 07fac479e), gekürzt für rpi-virtuell: ohne paraglide, modalStore und runtimeConfig.
  // Konto anlegen läuft wie im Prototyp im Rahmen static/anmeldung.html (keine Verbindung nach außen).
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Dialog from '$lib/components/Dialog.svelte';
  import Knopf from '$lib/components/Knopf.svelte';
  import { istHex64 } from '$lib/helpers/tags.js';
  import { sichereUrl } from '$lib/helpers/sichere-url.js';
  import {
    anmeldenMitBunker,
    anmeldenMitErweiterung,
    anmeldenMitSchluessel,
    ich,
    nurAnsehen
  } from '$lib/stores/ich.svelte.js';
  import { senden } from '$lib/stores/senden.js';
  import { anmeldeDialog } from './dialog.svelte.js';

  let fehler = $state('');
  let laeuft = $state(false);
  let schluessel = $state('');
  let passwort = $state('');
  let nutzer = $state('');
  let bunker = $state('');
  let freigabe = $state('');
  let npub = $state('');
  // Der Rahmen bleibt beim Schließen stehen, damit ein neuer, noch nicht gesicherter Schlüssel nicht verloren geht.
  let weg = $state(false);
  /** @type {HTMLIFrameElement | undefined} */
  let rahmen = $state();
  /** Erweiterungen hängen sich spät ein: beim Öffnen neu nachsehen. */
  const erweiterung = $derived(
    anmeldeDialog.offen && typeof window !== 'undefined' && !!(/** @type {any} */ (window).nostr)
  );
  // Geschlossen: Eingetipptes vergessen, auch nach einem gescheiterten Versuch.
  $effect(() => {
    if (!anmeldeDialog.offen) schluessel = passwort = bunker = '';
  });
  const geschuetzt = $derived(schluessel.trim().startsWith('ncryptsec1'));

  /** Ein Anmeldeweg: Fehler zeigen, sonst Dialog zu, Rahmen weg, Eingaben vergessen. @param {() => unknown} tun */
  async function versuche(tun) {
    fehler = '';
    laeuft = true;
    try {
      await tun();
      anmeldeDialog.offen = false;
      weg = false;
      schluessel = passwort = bunker = freigabe = npub = '';
      return true;
    } catch (e) {
      fehler = e instanceof Error ? e.message : String(e);
      return false;
    } finally {
      laeuft = false;
    }
  }

  /** @param {SubmitEvent} e */
  function mitSchluessel(e) {
    e.preventDefault();
    versuche(async () => {
      await anmeldenMitSchluessel(schluessel, passwort);
      nutzer = ich()?.npub ?? '';
    });
  }
  /** @param {SubmitEvent} e */
  function mitBunker(e) {
    e.preventDefault();
    versuche(() => anmeldenMitBunker(bunker, { onAuth: (u) => (freigabe = sichereUrl(u)) }));
  }
  /** @param {SubmitEvent} e */
  function ansehen(e) {
    e.preventDefault();
    versuche(() => nurAnsehen(npub));
  }

  /**
   * Das Profil aus dem Anmeldeweg (kind 0): Name, Text und als Bild eine der freien Blüten oder eine
   * https-Adresse. Nur beim neuen Konto und nur, wenn die Person nicht anonym bleibt.
   * @param {any} p
   */
  async function profilAusWeg(p) {
    const text = (/** @type {unknown} */ x, /** @type {number} */ n) =>
      typeof x === 'string' ? x.trim().slice(0, n) : '';
    const name = text(p?.name, 80);
    if (!name) return;
    /** @type {Record<string, string>} */
    const inhalt = { name, display_name: name };
    const ueber = text(p.ueber, 400);
    if (ueber) inhalt.about = ueber;
    const adresse = text(p.adresse, 500);
    if (istHex64(p.bild)) inhalt.picture = 'https://blossom.edufeed.org/' + p.bild + '.png';
    else if (/^https:\/\/[^\s"<>]+$/.test(adresse)) inhalt.picture = adresse;
    const { ok } = await senden({ kind: 0, content: JSON.stringify(inhalt) });
    if (!ok) fehler = 'Angemeldet, aber kein Relay hat dein Profil angenommen.';
  }

  /** Nachrichten aus dem Rahmen: nur von ihm selbst und von derselben Herkunft. @param {MessageEvent} e */
  function nachricht(e) {
    const d = e.data;
    if (!rahmen || e.source !== rahmen.contentWindow || e.origin !== location.origin) return;
    if (!d || d.relihub !== 'anmeldung' || laeuft) return;
    if (d.was === 'fertig')
      versuche(() => anmeldenMitSchluessel(d.eingabe)).then(async (ok) => {
        if (!ok) return;
        await profilAusWeg(d.profil).catch((/** @type {Error} */ x) => (fehler = x.message));
        goto(resolve('/ich'));
      });
    else if (d.was === 'schluessel') versuche(() => anmeldenMitSchluessel(d.eingabe, d.passwort));
    else if (d.was === 'erweiterung') versuche(anmeldenMitErweiterung);
    else if (d.was === 'ansehen') versuche(() => nurAnsehen(d.npub));
    else if (d.was === 'beispiel') anmeldeDialog.offen = false; // ein Beispielprofil gibt es nur im Prototyp
  }
</script>

<svelte:window onmessage={nachricht} />

<Dialog bind:offen={anmeldeDialog.offen} titel={weg ? 'Konto anlegen' : 'Anmelden'}>
  {#if fehler || freigabe}
    <div class="meldung" role="alert">
      {fehler}
      {#if freigabe}
        <p>Dein Bunker möchte die Anmeldung bestätigen lassen.</p>
        <Knopf variante="rand" onclick={() => window.open(freigabe, '_blank', 'noopener')}
          >Freigabe öffnen</Knopf
        >
      {/if}
    </div>
  {/if}

  {#if weg}
    <!-- Konto anlegen: der eigenständige Anmeldeweg mit seinen Sperren -->
    <iframe
      bind:this={rahmen}
      src="{resolve('/')}anmeldung.html?v={Date.now()}"
      title="Willkommen bei rpi-virtuell: Konto anlegen oder anmelden"
    ></iframe>
    <p><Knopf variante="leise" onclick={() => (weg = false)}>‹ Zurück zur Anmeldung</Knopf></p>
  {:else if ich()}
    <p>Du bist angemeldet{ich()?.kannSignieren ? '' : ' (nur ansehen)'}.</p>
  {:else}
    {#if erweiterung}
      <section>
        <h3>Mit der Erweiterung im Browser <small>empfohlen</small></h3>
        <p>Die Erweiterung verwahrt deinen Schlüssel. Die Seite sieht ihn dabei nie.</p>
        <Knopf disabled={laeuft} onclick={() => versuche(anmeldenMitErweiterung)}
          >Mit der Erweiterung anmelden</Knopf
        >
      </section>
    {/if}

    <details open={!erweiterung}>
      <summary>Mit deinem Schlüssel</summary>
      {#if !erweiterung}
        <p class="klein">
          Sicherer ist eine Erweiterung im Browser, die deinen Schlüssel verwahrt. Ohne sie bleibt
          der Schlüssel nur in diesem Tab, bis du ihn schließt oder neu lädst.
        </p>
      {/if}
      <form onsubmit={mitSchluessel}>
        <!-- Für den Passwortspeicher: Anhänger und Schlüssel als Anmeldung (ADR-0021, Punkt 5) -->
        <!-- Benutzername wie beim Konto-Anlegen: der npub. Sichtbar versteckt, nicht type=hidden,
             damit der Passwortspeicher ihn füllt und keinen zweiten Eintrag anlegt. -->
        <input
          class="neben"
          type="text"
          name="username"
          autocomplete="username"
          tabindex="-1"
          aria-hidden="true"
          bind:value={nutzer}
        />
        <label for="an-schluessel">Schlüssel (nsec1… oder ncryptsec1…)</label>
        <input
          id="an-schluessel"
          name="password"
          type="password"
          autocomplete="current-password"
          bind:value={schluessel}
          required
        />
        {#if geschuetzt}
          <label for="an-passwort">Passwort der geschützten Fassung</label>
          <input id="an-passwort" type="password" autocomplete="off" bind:value={passwort} />
        {/if}
        <Knopf type="submit" disabled={laeuft}>Anmelden</Knopf>
      </form>
    </details>

    <details>
      <summary>Mit einem Bunker</summary>
      <form onsubmit={mitBunker}>
        <label for="an-bunker">Adresse aus deiner Schlüssel-App (bunker://…)</label>
        <input id="an-bunker" type="text" autocomplete="off" bind:value={bunker} required />
        <Knopf type="submit" disabled={laeuft}>{laeuft ? 'Verbindet …' : 'Verbinden'}</Knopf>
      </form>
    </details>

    <details>
      <summary>Nur ansehen</summary>
      <form onsubmit={ansehen}>
        <label for="an-npub">Öffentlicher Schlüssel (npub1…)</label>
        <input id="an-npub" type="text" autocomplete="off" bind:value={npub} required />
        <p class="klein">Du siehst dein Profil; mitmachen geht so nicht.</p>
        <Knopf type="submit" variante="rand" disabled={laeuft}>Ansehen</Knopf>
      </form>
    </details>

    <p class="neu">
      Noch keinen Schlüssel?
      <Knopf variante="rand" onclick={() => (weg = true)}>Konto anlegen</Knopf>
    </p>
  {/if}
</Dialog>

<style>
  section,
  details {
    margin: 0 0 14px;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: 8px;
  }
  h3 {
    margin: 0 0 6px;
    font-size: 17px;
  }
  h3 small {
    margin-left: 6px;
    padding: 1px 8px;
    border-radius: 999px;
    background: var(--t-hub);
    color: var(--x-hub);
    font: 600 13px/1.4 var(--font-text);
  }
  summary {
    font-weight: 600;
    cursor: pointer;
  }
  form {
    display: grid;
    gap: 6px;
    justify-items: start;
    margin-top: 10px;
  }
  label {
    font-size: 14px;
    color: var(--muted);
  }
  input {
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border: 1.5px solid var(--line);
    border-radius: 6px;
    font: inherit;
  }
  .klein {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .neu {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0;
  }
  .meldung {
    margin: 0 0 12px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--nt-news);
    color: var(--nx-news);
  }
  iframe {
    display: block;
    width: 100%;
    height: min(70vh, 640px);
    border: 0;
  }
  .neben {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
</style>
