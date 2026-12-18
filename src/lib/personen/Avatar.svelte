<script>
  // Rundes Profilbild mit Initialen darunter (index.html: peAv).
  /** @type {{ profil: import('$lib/helpers/profil.js').Profil, gross?: boolean, klein?: boolean }} */
  let { profil, gross = false, klein = false } = $props();
  const kuerzel = $derived(
    profil.name
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
  let bildFehlt = $state(false);
</script>

<span class="av" class:gross class:klein aria-hidden="true">
  {kuerzel}
  {#if profil.bild && !bildFehlt}
    <img src={profil.bild} alt="" loading="lazy" onerror={() => (bildFehlt = true)} />
  {/if}
</span>

<style>
  .av {
    position: relative;
    flex: 0 0 64px;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    overflow: hidden;
    display: grid;
    place-items: center;
    background: var(--nt-personen);
    color: var(--nx-personen);
    font-weight: 700;
    font-size: 20px;
  }
  .gross {
    flex-basis: 96px;
    width: 96px;
    height: 96px;
    font-size: 30px;
  }
  .klein {
    flex-basis: 40px;
    width: 40px;
    height: 40px;
    font-size: 15px;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
