import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const ICH = 'a'.repeat(64);
const NAMEN = ['Ökumene Nord', 'relilab', 'Bibel', 'Kunst', 'Musik', 'Schule', 'Kita'];
const HEXE = NAMEN.map((_, i) => String(i + 1).repeat(64));
vi.mock('$lib/stores/ich.svelte.js', () => ({
  ich: () => ({ hex: ICH, npub: '', kannSignieren: true, art: 'schluessel' })
}));
const liste = {
  kind: 30000,
  pubkey: ICH,
  created_at: 1,
  tags: [['d', 'communities'], ...HEXE.map((h) => ['p', h])]
};
vi.mock('$lib/aktionen/eigene.svelte.js', () => ({ useEigene: () => () => [liste] }));
vi.mock('$lib/stores/datenstand.svelte.js', () => ({
  ladeAnsicht: () => ({ stand: { art: 'live' }, start: () => {} })
}));
vi.mock('$lib/stores/timeline.svelte.js', () => ({
  useProfileMap: () => () => new Map(HEXE.map((h, i) => [h, { name: NAMEN[i] }])),
  useTimeline: () => () => []
}));

const { default: Teilen } = await import('../Teilen.svelte');

/** @type {any} */
let c;
afterEach(() => {
  unmount(c);
  document.body.innerHTML = '';
});

const zeilen = () => [...document.body.querySelectorAll('.liste .name')].map((l) => l.textContent);

describe('Teilen', () => {
  it('nur Mitgliedschaften, Suche ohne Akzente, Gewähltes als Chip', () => {
    const props = $state({ auswahl: /** @type {string[]} */ ([]) });
    c = mount(Teilen, { target: document.body, props });
    flushSync();
    expect(document.body.textContent).not.toContain('Alle auswählen');
    expect(zeilen()).toHaveLength(7);
    const suche = /** @type {HTMLInputElement} */ (
      document.body.querySelector('input[type=search]')
    );
    suche.value = 'okum';
    suche.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    expect(zeilen()).toEqual(['Ökumene Nord']);
    /** @type {HTMLInputElement} */ (document.body.querySelector('.liste input')).click();
    flushSync();
    expect(props.auswahl).toEqual([HEXE[0]]);
    const chip = /** @type {HTMLButtonElement} */ (
      document.body.querySelector('[aria-label="Ökumene Nord abwählen"]')
    );
    chip.click();
    flushSync();
    expect(props.auswahl).toEqual([]);
  });
});
