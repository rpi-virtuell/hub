import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools';

const SK = generateSecretKey();
const HEX = getPublicKey(SK);
const M = `30142:${'b'.repeat(64)}:m1`;

/** @type {any} */
let zustand = null;
vi.mock('$lib/stores/ich.svelte.js', () => ({ ich: () => zustand, signer: () => null }));
const { eventStore } = await import('$lib/stores/nostr-infrastructure.svelte.js');
const frischHolen = vi.fn(async () => {
  // was die Relays liefern: zwei eigene Sammlungen, eine enthält das Material schon
  for (const [d, a] of /** @type {[string, string[][]][]} */ ([
    ['reli', [['a', M]]],
    ['advent', []]
  ]))
    eventStore.add(
      finalizeEvent(
        { kind: 30004, created_at: 10, content: '', tags: [['d', d], ['title', 'T ' + d], ...a] },
        SK
      )
    );
});
vi.mock('$lib/stores/senden.js', () => ({ frischHolen }));
const sammlungenSpeichern = vi.fn(async () => ['Sammlung gespeichert.']);
vi.mock('$lib/aktionen/sammeln.js', () => ({ sammlungenSpeichern }));

const { default: ZurSammlung } = await import('../ZurSammlung.svelte');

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

/** @type {Record<string, any>[]} */
let offen = [];
afterEach(() => {
  offen.forEach((c) => unmount(c));
  offen = [];
  document.body.innerHTML = '';
  zustand = null;
});
const zeige = () => {
  offen.push(mount(ZurSammlung, { target: document.body, props: { adr: M } }));
  flushSync();
};
/** @param {string} t */
const knopf = (t) =>
  /** @type {HTMLButtonElement} */ (
    [...document.body.querySelectorAll('button')].find((b) => b.textContent?.trim() === t)
  );

describe('ZurSammlung', () => {
  it('abgemeldet: gesperrt mit Weg zur Anmeldung, kein Lesen', () => {
    zeige();
    expect(knopf('Zur Sammlung hinzufügen').disabled).toBe(true);
    expect(document.body.textContent).toContain('geht nach der');
    expect(frischHolen).not.toHaveBeenCalled();
  });
  it('angemeldet: Häkchen nach dem frischen Lesen, gesendet erst auf „Speichern“', async () => {
    zustand = { hex: HEX, kannSignieren: true, art: 'schluessel' };
    zeige();
    knopf('Zur Sammlung hinzufügen').click();
    await vi.waitFor(() => expect(document.body.textContent).toContain('T advent'));
    const boxen = /** @type {HTMLInputElement[]} */ ([
      ...document.body.querySelectorAll('input[type=checkbox]')
    ]);
    const box = (/** @type {string} */ d) =>
      /** @type {HTMLInputElement} */ (boxen.find((b) => b.value === d));
    expect(box('reli').checked).toBe(true);
    expect(box('advent').checked).toBe(false);
    expect(knopf('Speichern').disabled).toBe(true);

    box('advent').click();
    box('reli').click();
    const neu = /** @type {HTMLInputElement} */ (document.body.querySelector('#neue-sammlung'));
    neu.value = 'Ostern';
    neu.dispatchEvent(new Event('input'));
    flushSync();
    expect(sammlungenSpeichern).not.toHaveBeenCalled();
    knopf('Speichern').click();
    await vi.waitFor(() =>
      expect(sammlungenSpeichern).toHaveBeenCalledWith(M, {
        hinzu: ['advent'],
        weg: ['reli'],
        neu: 'Ostern'
      })
    );
    await vi.waitFor(() => expect(document.body.textContent).toContain('Sammlung gespeichert.'));
  });
});
