import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const ICH = 'a'.repeat(64);
vi.mock('$lib/stores/ich.svelte.js', () => ({
  ich: () => ({ hex: ICH, npub: '', kannSignieren: true, art: 'schluessel' }),
  signer: () => ({})
}));
vi.mock('$lib/aktionen/eigene.svelte.js', () => ({ useEigene: () => () => [] }));
// keine Abfragen an echte Relays
const ladeAnsicht = vi.fn(() => ({ stand: { art: 'live' }, start: () => {} }));
vi.mock('$lib/stores/datenstand.svelte.js', () => ({ ladeAnsicht }));
vi.mock('$lib/stores/timeline.svelte.js', () => ({
  useProfileMap: () => () => new Map(),
  useTimeline: () => () => []
}));
const veroeffentlichen = vi.fn(async (/** @type {any} */ v) => ({
  ok: 2,
  von: 3,
  ev: { ...v, id: 'e'.repeat(64), pubkey: ICH, created_at: 1, sig: '' },
  geteilt: null
}));
vi.mock('$lib/teilen/teilen.js', async (orig) => ({
  .../** @type {any} */ (await orig()),
  veroeffentlichen
}));

const { default: TerminFormular } = await import('$lib/termine/TerminFormular.svelte');

beforeAll(() => {
  // jsdom kennt showModal nicht
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

/** @type {any} */
let c;
afterEach(() => {
  unmount(c);
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

/** @param {string} text */
const knopf = (text) =>
  /** @type {HTMLButtonElement} */ (
    [...document.body.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
  );
/** @param {string} sel @param {string} wert */
const tippe = (sel, wert) => {
  const el = /** @type {HTMLInputElement} */ (document.body.querySelector(sel));
  el.value = wert;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('TerminFormular', () => {
  it('ohne Datum als Vorgabe; prüft vor dem Senden, sendet dann einmal und verlinkt', async () => {
    const props = $state({ offen: true });
    c = mount(TerminFormular, { target: document.body, props });
    flushSync();
    const datum = /** @type {HTMLInputElement} */ (document.body.querySelector('input[type=date]'));
    expect(datum.value).toBe('');
    knopf('Veranstaltung veröffentlichen').click();
    flushSync();
    expect(document.body.textContent).toContain('Gib einen Titel');
    expect(veroeffentlichen).not.toHaveBeenCalled();

    tippe('#tf-titel', 'Bibliolog');
    tippe('input[aria-label=Startdatum]', '2027-03-01');
    tippe('input[aria-label=Startzeit]', '16:00');
    flushSync();
    knopf('Veranstaltung veröffentlichen').click();
    await vi.waitFor(() =>
      expect(document.body.querySelector('[role=status]')?.textContent).toContain('2 von 3')
    );
    expect(veroeffentlichen).toHaveBeenCalledTimes(1);
    expect(veroeffentlichen.mock.calls[0][0].kind).toBe(31923);
    expect(document.body.querySelector('a[href^="/termine/naddr1"]')).toBeTruthy();
  });

  it('Schließen mit Eingaben fragt nach; Nein lässt das Formular offen', () => {
    const props = $state({ offen: true });
    c = mount(TerminFormular, { target: document.body, props });
    flushSync();
    tippe('#tf-titel', 'halb');
    flushSync();
    const frage = vi.spyOn(window, 'confirm').mockReturnValue(false);
    knopf('Abbrechen').click();
    flushSync();
    expect(frage).toHaveBeenCalledTimes(1);
    expect(props.offen).toBe(true);
    frage.mockReturnValue(true);
    knopf('Abbrechen').click();
    flushSync();
    expect(props.offen).toBe(false);
  });
});
