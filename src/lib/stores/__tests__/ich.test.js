import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import * as nip49 from 'nostr-tools/nip49';

import {
  abmelden,
  anmeldenMitErweiterung,
  anmeldenMitSchluessel,
  ich,
  nurAnsehen,
  signer,
  wiederherstellen
} from '$lib/stores/ich.svelte.js';

const sk = generateSecretKey();
const hex = getPublicKey(sk);
const nsec = nip19.nsecEncode(sk);
const npub = nip19.npubEncode(hex);
const vorlage = { kind: 1, tags: [], content: 'x', created_at: 1 };
/** @type {any} */
const win = window;

/** Alles, was in der Sitzung steht, als ein Text. */
const sitzung = () =>
  Object.keys(sessionStorage)
    .map((k) => k + '=' + sessionStorage.getItem(k))
    .join('\n');

beforeEach(() => {
  abmelden();
  sessionStorage.clear();
  delete win.nostr;
});
afterEach(() => delete win.nostr);

describe('ich', () => {
  it('nur ansehen: angemeldet, signiert nie', () => {
    nurAnsehen(npub);
    expect(ich()).toEqual({ hex, npub, kannSignieren: false, art: 'ansehen' });
    expect(signer()).toBeNull();
    expect(JSON.parse(sessionStorage.getItem('relihub-ich') ?? '')).toEqual({
      hex,
      art: 'ansehen'
    });
  });

  it('ungültiger npub: Fehler, Zustand bleibt', () => {
    expect(() => nurAnsehen(npub.slice(0, -1) + 'q')).toThrow('kein gültiger npub');
    expect(ich()).toBeNull();
  });

  it('Schlüssel: signiert, die Sitzung kennt nur den öffentlichen Schlüssel', async () => {
    await anmeldenMitSchluessel(nsec);
    expect(ich()).toMatchObject({ hex, kannSignieren: true, art: 'schluessel' });
    const ev = await signer()?.signEvent(vorlage);
    expect(ev?.pubkey).toBe(hex);
    const s = sitzung();
    expect(s).toContain(hex);
    expect(s).not.toContain('nsec');
    expect(s).not.toContain('ncryptsec');
    expect(s).not.toContain(Buffer.from(sk).toString('hex'));
  });

  it('geschützter Schlüssel mit Passwort; falsches Passwort meldet sich', async () => {
    const ncryptsec = nip49.encrypt(sk, 'geheim', 1);
    await expect(anmeldenMitSchluessel(ncryptsec, 'falsch')).rejects.toThrow(
      'Passwort passt nicht'
    );
    expect(ich()).toBeNull();
    await anmeldenMitSchluessel(ncryptsec, 'geheim');
    expect(ich()?.hex).toBe(hex);
    expect(sitzung()).not.toContain('ncryptsec');
    expect(sitzung()).not.toContain(Buffer.from(sk).toString('hex'));
  });

  it('Wechsel und Abmelden werfen den Schlüssel weg', async () => {
    await anmeldenMitSchluessel(nsec);
    expect(signer()).not.toBeNull();
    nurAnsehen(npub);
    expect(signer()).toBeNull();
    await anmeldenMitSchluessel(nsec);
    abmelden();
    expect(ich()).toBeNull();
    expect(signer()).toBeNull();
    expect(sessionStorage.getItem('relihub-ich')).toBeNull();
  });

  it('ohne Erweiterung: Hinweis auf den Schlüssel', async () => {
    await expect(anmeldenMitErweiterung()).rejects.toThrow('fehlt die Erweiterung');
  });

  it('Erweiterung (gefälscht): signiert über window.nostr', async () => {
    win.nostr = {
      getPublicKey: async () => hex,
      signEvent: async (/** @type {any} */ t) => finalizeEvent(t, sk)
    };
    await anmeldenMitErweiterung();
    expect(ich()).toMatchObject({ hex, kannSignieren: true, art: 'erweiterung' });
    expect((await signer()?.signEvent(vorlage))?.pubkey).toBe(hex);
  });

  it('Neuladen: Schlüssel-Anmeldung wird zu nur ansehen', async () => {
    sessionStorage.setItem('relihub-ich', JSON.stringify({ hex, art: 'schluessel' }));
    await wiederherstellen();
    expect(ich()).toMatchObject({ hex, kannSignieren: false, art: 'ansehen' });
    expect(signer()).toBeNull();
  });

  it('Neuladen: Erweiterung meldet sich wieder an', async () => {
    win.nostr = { getPublicKey: async () => hex, signEvent: async () => ({}) };
    sessionStorage.setItem('relihub-ich', JSON.stringify({ hex, art: 'erweiterung' }));
    await wiederherstellen();
    expect(ich()).toMatchObject({ hex, kannSignieren: true, art: 'erweiterung' });
    expect(signer()).not.toBeNull();
  });
});
