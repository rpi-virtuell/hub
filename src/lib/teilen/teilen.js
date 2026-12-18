// Teilen in Communities (ADR-0003). Nach edufeed-app src/lib/helpers/communityRepost.js und
// community-publish-relays.js (Stand 07fac479e), gekürzt für rpi-virtuell.
import { RELAYS } from '$lib/config/relays.js';
import { tagWert, tagWerte, istHex64 } from '$lib/helpers/tags.js';
import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
import { ich } from '$lib/stores/ich.svelte.js';
import { senden } from '$lib/stores/senden.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {import('$lib/stores/senden.js').Vorlage} Vorlage
 */

/**
 * Ein Repost (kind 16) mit einem `h`-Tag je Community, nicht ein Repost je Community.
 * Adressierbares trägt `a` und keinen Inhalt (NIP-18).
 * @param {NostrEvent} ev
 * @param {string[]} communityHexe
 * @returns {Vorlage}
 */
export function teilenVorlage(ev, communityHexe) {
  const adressierbar = ev.kind >= 30000 && ev.kind < 40000;
  const tags = [
    ['e', ev.id],
    ...(adressierbar ? [['a', `${ev.kind}:${ev.pubkey}:${tagWert(ev, 'd')}`]] : []),
    ['k', String(ev.kind)],
    ['p', ev.pubkey],
    ...[...new Set(communityHexe)].filter(istHex64).map((h) => ['h', h])
  ];
  return { kind: 16, tags, content: adressierbar ? '' : JSON.stringify(ev) };
}

/**
 * Relays einer Community aus ihrem kind 10222: alle `r`-Tags mit wss-Adresse.
 * @param {{ tags: string[][] } | undefined} def
 */
export const communityRelays = (def) =>
  (def ? tagWerte(def, 'r') : []).filter((u) => /^wss:\/\/[^\s]+$/.test(u));

/**
 * Die drei RELAYS und die Relays der Communities, ohne Doppel. Die Definitionen kommen aus dem
 * eventStore (der Picker lädt sie); fehlt eine, bleibt es bei den RELAYS.
 * @param {string[]} communityHexe
 * @param {({ tags: string[][] } | undefined)[]} [defs]
 */
export function zielRelays(
  communityHexe,
  defs = communityHexe.map((h) => eventStore.getReplaceable(10222, h))
) {
  const norm = (/** @type {string} */ u) => u.replace(/\/+$/, '');
  return [...new Set([...RELAYS, ...defs.flatMap(communityRelays)].map(norm))];
}

/**
 * Sendet den Inhalt (an RELAYS und die Relays seiner `h`-Communities) und, erst wenn ihn mindestens ein
 * Relay angenommen hat, einen Repost in die weiteren Communities. Wirft wie `senden`.
 * @param {Vorlage} vorlage
 * @param {string[]} teilen weitere Communities (ohne die des eigenen `h`-Tags)
 * @returns {Promise<{ ok: number, von: number, ev: NostrEvent, geteilt: { ok: number, von: number } | null }>}
 */
export async function veroeffentlichen(vorlage, teilen) {
  const wer = ich()?.hex;
  const eigene = (vorlage.tags ?? []).filter((t) => t[0] === 'h').map((t) => t[1]);
  const r = await senden(vorlage, zielRelays(eigene));
  const weitere = teilen.filter((h) => !eigene.includes(h));
  if (r.ok === 0 || !weitere.length) return { ...r, geteilt: null };
  // Kein Kontowechsel zwischen Inhalt und Repost
  if (ich()?.hex !== wer) throw new Error('Das Konto hat gewechselt; nicht geteilt.');
  const g = await senden(teilenVorlage(r.ev, weitere), zielRelays(weitere));
  return { ...r, geteilt: { ok: g.ok, von: g.von } };
}

/**
 * Text des Ergebnisses für die Zeile unter dem Formular.
 * @param {{ ok: number, von: number, geteilt: { ok: number, von: number } | null }} r
 * @param {number} anzahl gewählte Communities zum Teilen
 */
export function ergebnisText(r, anzahl) {
  if (r.ok === 0) return 'Kein Relay hat das Ereignis angenommen.';
  let t = `Veröffentlicht: angenommen von ${r.ok} von ${r.von} Relays.`;
  if (r.geteilt)
    t +=
      r.geteilt.ok > 0
        ? ` Geteilt in ${anzahl} ${anzahl === 1 ? 'Community' : 'Communities'}: angenommen von ${r.geteilt.ok} von ${r.geteilt.von} Relays.`
        : ' Das Teilen hat kein Relay angenommen.';
  return t;
}

/**
 * Communities aus der eigenen Mitgliedsliste (neueste kind 30000 `d=communities`).
 * @param {NostrEvent[]} eigene
 * @param {string | undefined} hex
 */
export function mitgliedIn(eigene, hex) {
  const liste = eigene
    .filter((e) => e.pubkey === hex && e.kind === 30000 && tagWert(e, 'd') === 'communities')
    .toSorted((a, b) => b.created_at - a.created_at)[0];
  return liste ? [...new Set(tagWerte(liste, 'p').filter(istHex64))] : [];
}
