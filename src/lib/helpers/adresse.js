// Adressen von Events und Schlüsseln (index.html: aTagLesen, repostZiel, naddr, npubToHex).
import { nip19 } from 'nostr-tools';
import { istHex64, tagWert, tagWerte } from './tags.js';

/**
 * Wert eines a-Tags `kind:pubkey:d` als Teile; alles andere (kein Hex-Schlüssel, leeres d) ergibt null.
 * @param {unknown} wert
 * @returns {{ kind: number, pk: string, d: string } | null}
 */
export function aTagLesen(wert) {
  const m = /^(\d+):([0-9a-f]{64}):(.+)$/.exec(typeof wert === 'string' ? wert : '');
  return m ? { kind: +m[1], pk: m[2], d: m[3] } : null;
}

/**
 * Ziel eines Reposts (kind 6/16): zuerst der erste gültige a-Tag, sonst der erste e-Tag mit 64 Hex.
 * @param {{ tags?: string[][] }} ev
 * @returns {{ adr: string, kind: number, pk?: string, d?: string, id?: string } | null}
 */
export function repostZiel(ev) {
  const a = tagWerte(ev, 'a').map(aTagLesen).find(Boolean);
  if (a) return { adr: `${a.kind}:${a.pk}:${a.d}`, kind: a.kind, pk: a.pk, d: a.d };
  const id = tagWerte(ev, 'e').find(istHex64);
  if (!id) return null;
  return { adr: 'e:' + id, id, kind: +tagWert(ev, 'k') || 0 };
}

/**
 * naddr eines adressierbaren Events, für die Detailrouten (`/material/<naddr>` usw.); '' bei fremdem Schlüssel.
 * @param {{ kind: number, pubkey: string, tags?: string[][] }} ev
 */
export const naddrFuer = (ev) =>
  istHex64(ev.pubkey)
    ? nip19.naddrEncode({ kind: ev.kind, pubkey: ev.pubkey, identifier: tagWert(ev, 'd') })
    : '';

/** npub eines Hex-Schlüssels; '' bei ungültigem Schlüssel. @param {unknown} hex */
export const npubFuer = (hex) =>
  istHex64(hex) ? nip19.npubEncode(/** @type {string} */ (hex)) : '';

/** Hex-Schlüssel aus einem npub mit gültiger Prüfsumme, sonst null. @param {unknown} npub */
export function hexAusNpub(npub) {
  try {
    const r = nip19.decode(/** @type {string} */ (npub));
    return r.type === 'npub' ? r.data : null;
  } catch {
    return null;
  }
}
