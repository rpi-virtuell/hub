<script>
  // Kopfleiste wie in der Fassung rpi-virtuell des Prototyps (ADR-0023): blaue Leiste, weiße Schrift,
  // vielfarbige Blume (die Wahl des Zeichens ist noch offen, Übergabe Abschnitt 11).
  import { resolve } from '$app/paths';
  import blume from '$lib/assets/rpi-virtuell-blume.svg';
  import { mitZuschnitt, zuschnittHex } from '$lib/zuschnitt/zuschnitt.svelte.js';
</script>

<header class="kopf">
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus Zuschnitt (?c=) -->
  <a class="marke" href={mitZuschnitt(resolve('/'), zuschnittHex())}>
    <img src={blume} alt="" width="40" height="40" />
    <span class="wort"><b>rpi-virtuell</b><span>Netzwerk</span></span>
  </a>
  <!-- „Mein Profil“ und „Anmelden“ kommen mit /ich in Phase 3 -->
</header>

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
  a:focus-visible {
    outline: 3px solid #ffd54a;
    outline-offset: 2px;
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
