<script>
  // Hashtags oder Links als Liste mit Hinzufügen und Entfernen (index.html: chips in openEvent, openBlog).
  import Knopf from '$lib/components/Knopf.svelte';

  /**
   * @type {{
   *   werte?: string[],
   *   label: string,
   *   platzhalter?: string,
   *   praefix?: string,
   *   leer: string,
   *   pruefen?: (v: string) => string,
   *   ding?: 'material'|'termine'|'news'
   * }}
   */
  let {
    werte = $bindable([]),
    label,
    platzhalter = '',
    praefix = '',
    leer,
    pruefen = (v) => v.replace(/^#/, '').trim().toLowerCase().replace(/\s+/g, '-'),
    ding
  } = $props();

  const id = $props.id();
  let eingabe = $state('');
  let fehler = $state('');

  function dazu() {
    const v = pruefen(eingabe.trim());
    if (!v) {
      fehler = eingabe.trim() ? 'Das passt hier nicht.' : '';
      return;
    }
    fehler = '';
    if (!werte.includes(v)) werte = [...werte, v];
    eingabe = '';
  }
</script>

<label class="feld" for={id}>{label}</label>
<div class="reihe">
  <input
    {id}
    placeholder={platzhalter}
    bind:value={eingabe}
    onkeydown={(e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dazu();
      }
    }}
  />
  <Knopf variante="rand" {ding} onclick={dazu}>Hinzufügen</Knopf>
</div>
{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
{#if werte.length}
  <ul class="chips">
    {#each werte as w (w)}
      <li>
        {praefix}{w}<button
          type="button"
          aria-label="{w} entfernen"
          onclick={() => (werte = werte.filter((x) => x !== w))}>✕</button
        >
      </li>
    {/each}
  </ul>
{:else}
  <p class="hinweis">{leer}</p>
{/if}
