// Profile (kind 0) aus index.html: profilAus. Svelte maskiert beim Ausgeben, deshalb hier kein esc.
import { npubFuer } from './adresse.js';
import { sichereUrl } from './sichere-url.js';
import { istHex64 } from './tags.js';

/**
 * @typedef {{ pk: string, npub: string, name: string, about: string, bild: string, web: string, nip05: string, bot: boolean }} Profil
 */

/**
 * Profil aus einem kind:0 oder null (kein JSON, kein Name, fremder Schlüssel). `name` aus
 * display_name oder name (höchstens 80 Zeichen), `about` auf 160 Zeichen am Wortende gekürzt,
 * Adressen über sichereUrl, nip05 nur als name@domain, `bot` bei `"bot": true`.
 * @param {{ pubkey: string, content: string }} ev
 * @returns {Profil | null}
 */
export function profilAus(ev) {
  let c;
  try {
    c = JSON.parse(ev.content);
  } catch {
    return null;
  }
  if (!c || typeof c !== 'object' || !istHex64(ev.pubkey)) return null;
  const text = (/** @type {unknown} */ x, /** @type {number} */ n) =>
    typeof x === 'string' ? x.trim().slice(0, n) : '';
  const name = text(c.display_name, 80) || text(c.name, 80);
  if (!name) return null;
  let about = text(c.about, 4000);
  if (about.length > 160) {
    const k = about.slice(0, 160);
    const i = k.lastIndexOf(' ');
    about = (i > 80 ? k.slice(0, i) : k).trimEnd() + '…';
  }
  const nip05 = text(c.nip05, 120);
  return {
    pk: ev.pubkey,
    npub: npubFuer(ev.pubkey),
    name,
    about,
    bild: sichereUrl(text(c.picture, 500)),
    web: sichereUrl(text(c.website, 500)),
    nip05: /^[^@\s]+@[^@\s]+$/.test(nip05) ? nip05 : '',
    bot: c.bot === true
  };
}
