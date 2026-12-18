<script>
  // Kopfleiste wie in der Fassung rpi-virtuell des Prototyps (ADR-0023): blaue Leiste, weiße Schrift,
  // vielfarbige Blume (die Wahl des Zeichens ist noch offen, Übergabe Abschnitt 11).
  import { resolve } from '$app/paths';
  import blume from '$lib/assets/rpi-virtuell-blume.svg';
  import { mitZuschnitt, zuschnittHex } from '$lib/zuschnitt/zuschnitt.svelte.js';
  import Anmelden from '$lib/anmeldung/Anmelden.svelte';
  import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';
  import { ich } from '$lib/stores/ich.svelte.js';
  import { useProfile } from '$lib/stores/timeline.svelte.js';

  const profil = useProfile(() => ich()?.hex);
  const ichPfad = $derived(mitZuschnitt(resolve('/ich'), zuschnittHex()));
</script>

<header class="kopf">
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Zuschnitt (?c=) -->
  <a class="marke" href={mitZuschnitt(resolve('/'), zuschnittHex())}>
    <img src={blume} alt="" width="40" height="40" />
    <span class="wort"><b>rpi-virtuell</b><span>Netzwerk</span></span>
  </a>
  <nav>
    {#if ich()}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Zuschnitt (?c=) -->
      <a class="knopf" href={ichPfad} title="Mein Profil"
        >{profil()?.name ?? ich()?.npub.slice(0, 12) + '…'}</a
      >
    {:else}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Zuschnitt (?c=) -->
      <a href={ichPfad}>Mein Profil</a>
      <button class="knopf" type="button" onclick={() => (anmeldeDialog.offen = true)}
        >Anmelden</button
      >
    {/if}
  </nav>
</header>
<Anmelden />

<style>
  .kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 14px clamp(16px, 4vw, 40px);
    background: var(--c-hub);
    color: #fff;
  }
  a {
    color: #fff;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid #ffd54a;
    outline-offset: 2px;
  }
  nav {
    display: flex;
    align-items: center;
    gap: 18px;
    font-weight: 500;
  }
  /* Weißer Knopf auf der blauen Leiste wie in der Fassung rpi-virtuell des Prototyps */
  .knopf {
    display: inline-flex;
    align-items: center;
    max-width: 16em;
    min-height: 44px;
    padding: 10px 20px;
    border: 0;
    border-radius: 999px;
    background: #fff;
    color: var(--x-hub);
    font: 600 16px/1.2 var(--font-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .knopf:hover {
    text-decoration: none;
  }
  .marke {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .marke img {
    width: 46px;
    height: 46px;
    filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.4));
  }
  .wort {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .wort b {
    font: 600 28px/1 var(--font-schmal);
    letter-spacing: 0.2px;
  }
  .wort span {
    font: 500 15px/1 var(--font-text);
  }
  @media (max-width: 640px) {
    nav a:not(.knopf) {
      display: none;
    }
    .marke img {
      width: 34px;
      height: 34px;
    }
    .wort b {
      font-size: 24px;
    }
    .wort span {
      font-size: 13px;
    }
  }
</style>
