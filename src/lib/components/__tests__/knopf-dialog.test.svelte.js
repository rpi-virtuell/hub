import { afterEach, describe, expect, it } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import Knopf from '../Knopf.svelte';
import Dialog from '../Dialog.svelte';

const text = (/** @type {string} */ t) =>
  createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));
/** @type {Record<string, any>[]} */
let offen = [];
afterEach(() => {
  offen.forEach((c) => unmount(c));
  offen = [];
  document.body.innerHTML = '';
});

describe('Knopf', () => {
  it('ohne href ein button, mit href ein Link, gesperrt nie ein Link', () => {
    offen.push(mount(Knopf, { target: document.body, props: { children: text('A') } }));
    offen.push(
      mount(Knopf, {
        target: document.body,
        props: { href: '/termine', ding: 'termine', children: text('B') }
      })
    );
    offen.push(
      mount(Knopf, {
        target: document.body,
        props: { href: '/x', disabled: true, children: text('C') }
      })
    );
    const [a, b, c] = document.body.querySelectorAll('.knopf');
    expect(a.tagName).toBe('BUTTON');
    expect(b.tagName).toBe('A');
    expect(b.getAttribute('href')).toBe('/termine');
    expect(b.getAttribute('style')).toContain('--nx-termine');
    expect(c.tagName).toBe('BUTTON');
    expect(/** @type {HTMLButtonElement} */ (c).disabled).toBe(true);
  });
});

describe('Dialog', () => {
  it('öffnet modal und gibt den Fokus zurück', () => {
    // jsdom kennt showModal nicht
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    const vorher = document.createElement('button');
    document.body.append(vorher);
    vorher.focus();
    const props = $state({ offen: false, titel: 'Hallo', children: text('Inhalt') });
    offen.push(mount(Dialog, { target: document.body, props }));
    const dlg = /** @type {HTMLDialogElement} */ (document.querySelector('dialog'));
    expect(dlg.open).toBe(false);
    props.offen = true;
    flushSync();
    expect(dlg.open).toBe(true);
    expect(dlg.getAttribute('aria-labelledby')).toBe(dlg.querySelector('h2')?.id);
    /** @type {HTMLButtonElement} */ (dlg.querySelector('.zu')).focus();
    dlg.close(); // wie Escape
    flushSync();
    expect(document.activeElement).toBe(vorher);
  });
});
