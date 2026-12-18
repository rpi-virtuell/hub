import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const HEX_ICH = 'a'.repeat(64);
const HEX_B = 'b'.repeat(64);

/** @type {any} */
let zustand = null;
/** @type {any[]} */
let eigene = [];
vi.mock('$lib/stores/ich.svelte.js', () => ({ ich: () => zustand, signer: () => null }));
vi.mock('../eigene.svelte.js', () => ({ useEigene: () => () => eigene }));
const folgen = vi.fn(async () => 'Du folgst jetzt Bea. (angenommen von 3 von 3 Relays)');
vi.mock('../folgen.js', () => ({ folgen }));

const { default: AktionKnopf } = await import('../AktionKnopf.svelte');
const { anmeldeDialog } = await import('$lib/anmeldung/dialog.svelte.js');

/** @type {Record<string, any>[]} */
let offen = [];
afterEach(() => {
  offen.forEach((c) => unmount(c));
  offen = [];
  document.body.innerHTML = '';
  zustand = null;
  eigene = [];
});
const zeige = () => {
  offen.push(
    mount(AktionKnopf, {
      target: document.body,
      props: { was: 'folgen', ziel: HEX_B, name: 'Bea' }
    })
  );
  flushSync();
  return /** @type {HTMLButtonElement} */ (document.body.querySelector('.knopf'));
};

describe('AktionKnopf', () => {
  it('abgemeldet: gesperrt, der Hinweis öffnet die Anmeldung', () => {
    const k = zeige();
    expect(k.disabled).toBe(true);
    /** @type {HTMLButtonElement} */ (document.body.querySelector('.an')).click();
    expect(anmeldeDialog.offen).toBe(true);
    anmeldeDialog.offen = false;
  });
  it('nur ansehen: gesperrt mit Hinweis', () => {
    zustand = { hex: HEX_ICH, kannSignieren: false, art: 'ansehen' };
    expect(zeige().disabled).toBe(true);
    expect(document.body.textContent).toContain('geht nach der Anmeldung');
  });
  it('mit Schlüssel: der Klick führt die Aktion aus und meldet', async () => {
    zustand = { hex: HEX_ICH, kannSignieren: true, art: 'schluessel' };
    const k = zeige();
    expect(k.disabled).toBe(false);
    expect(k.textContent).toBe('Folgen');
    expect(folgen).not.toHaveBeenCalled();
    k.click();
    await vi.waitFor(() =>
      expect(document.body.querySelector('[role=status]')?.textContent).toContain('3 von 3')
    );
    expect(folgen).toHaveBeenCalledWith(HEX_B, 'Bea', expect.any(Function));
  });
  it('schon erledigt: Zustand statt Knopf', () => {
    zustand = { hex: HEX_ICH, kannSignieren: true, art: 'schluessel' };
    eigene = [{ kind: 3, pubkey: HEX_ICH, created_at: 1, content: '', tags: [['p', HEX_B]] }];
    expect(zeige()).toBeNull();
    expect(document.body.textContent).toContain('Folgst du');
  });
});
