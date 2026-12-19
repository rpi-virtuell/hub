// Rollenprüfung moderierter Communities (docs/daten.md, „Rollenprüfung“; index.html: coAbschnitte, coPruefer, coPruefen).
import { repostZiel } from '$lib/helpers/adresse.js';
import { GRUPPEN_RELAY } from '$lib/config/relays.js';
import { istHex64, tagWert, tagWerte } from '$lib/helpers/tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

const INHALT = [30142, 30023, 31923];

/**
 * Neueste Definition (kind 10222) des Schlüssels.
 * @param {NostrEvent[]} events @param {string} hex
 */
export const definition = (events, hex) =>
  events
    .filter((ev) => ev.kind === 10222 && ev.pubkey === hex)
    .reduce(
      (/** @type {NostrEvent | undefined} */ a, ev) =>
        a && a.created_at >= ev.created_at ? a : ev,
      undefined
    );

/**
 * Gruppe einer moderierten Community (`membership`-Zeiger) oder null; nur auf dem Gruppen-Relay lesbar.
 * Gruppen mit `concord` (private Kanäle) bleiben draußen.
 * @param {NostrEvent | undefined} def
 * @returns {{ gruppe: string, lesbar: boolean } | null}
 */
export function moderation(def) {
  if (!def || def.tags.some((t) => t[0] === 'concord')) return null;
  const m = def.tags.find((t) => t[0] === 'membership' && t[1]);
  return m ? { gruppe: m[1], lesbar: m[2] === GRUPPEN_RELAY } : null;
}

/** Die eine Abfrage beim Gruppen-Relay: Metadaten, Rollen und Mitglieder der Gruppe. @param {string} gruppe */
export const gruppenFilter = (gruppe) => [
  { kinds: [39000, 39001, 39002], '#d': [gruppe], limit: 10 }
];

/**
 * Regeln je Inhaltsart: kind → null (offen), { rolle: '' } (Mitglieder) oder { rolle: '<name>' }.
 * Ein Abschnitt beginnt mit `content`; die erste `access`-Angabe zählt, eine unlesbare lässt ihn offen.
 * @param {string[][]} tags
 * @returns {Map<number, { rolle: string } | null>}
 */
export function abschnitte(tags) {
  /** @type {{ regel: { rolle: string } | null, fest: boolean, kinds: number[] }[]} */
  const liste = [];
  /** @type {(typeof liste)[number] | null} */
  let ab = null;
  for (const t of tags) {
    if (t[0] === 'content') liste.push((ab = { regel: null, fest: false, kinds: [] }));
    else if (ab && t[0] === 'k' && /^\d+$/.test(t[1] || '')) ab.kinds.push(+t[1]);
    else if (ab && t[0] === 'access' && !ab.fest) {
      ab.fest = true;
      ab.regel =
        t[1] === 'members' ? { rolle: '' } : t[1] === 'role' && t[2] ? { rolle: t[2] } : null;
    }
  }
  /** @type {Map<number, { rolle: string } | null>} */
  const je = new Map();
  for (const a of liste) for (const k of a.kinds) if (!je.has(k)) je.set(k, a.regel);
  return je;
}

/**
 * Rollen und Mitglieder aus den neuesten Listen der Gruppe (39001: p-Tags mit Rollen, 39002: p-Tags).
 * Private und versteckte Gruppen (Tag `private` oder `hidden` an 39000) zeigen ihre Mitglieder nicht.
 * @param {NostrEvent[]} events
 * @param {string} gruppe
 */
export function gruppeLesen(events, gruppe) {
  /** @param {number} k */
  const neu = (k) =>
    events
      .filter((ev) => ev.kind === k && tagWert(ev, 'd') === gruppe)
      .sort((a, b) => b.created_at - a.created_at)[0];
  const meta = neu(39000),
    admins = neu(39001),
    mitgl = neu(39002);
  /** @type {Map<string, Set<string>>} */
  const rollen = new Map();
  /** @type {Set<string>} */
  const mitglieder = new Set();
  for (const t of admins?.tags || [])
    if (t[0] === 'p' && istHex64(t[1])) {
      rollen.set(t[1], new Set(t.slice(2).filter(Boolean)));
      mitglieder.add(t[1]);
    }
  for (const t of mitgl?.tags || []) if (t[0] === 'p' && istHex64(t[1])) mitglieder.add(t[1]);
  const privat = !!meta?.tags.some((t) => t[0] === 'private' || t[0] === 'hidden');
  return { da: !!(admins || mitgl), rollen, mitglieder, privat };
}

/**
 * Prüfer (kind, pubkey) → darf veröffentlichen. Der Community-Schlüssel darf immer; Inhaltsarten ohne
 * Regel sind offen. Ein Override (kind 30223) ersetzt die Abschnitte, wenn sein Absender moderiert und
 * er neuer ist als die Definition.
 * @param {string} hex
 * @param {NostrEvent} def
 * @param {ReturnType<typeof gruppeLesen>} gruppe
 * @param {NostrEvent[]} overrides
 */
export function pruefer(hex, def, { rollen, mitglieder }, overrides) {
  /** @param {string} pk */
  const moderiert = (pk) => ['admin', 'king', 'moderator'].some((r) => rollen.get(pk)?.has(r));
  const ov = overrides
    .filter(
      (o) =>
        o.kind === 30223 &&
        tagWert(o, 'd') === hex &&
        moderiert(o.pubkey) &&
        o.created_at > def.created_at
    )
    .sort((a, b) => b.created_at - a.created_at || (a.id < b.id ? -1 : 1))[0];
  const je = abschnitte((ov || def).tags);
  return (/** @type {number} */ kind, /** @type {string} */ pk) => {
    const r = je.get(kind);
    return pk === hex || !r || (r.rolle ? !!rollen.get(pk)?.has(r.rolle) : mitglieder.has(pk));
  };
}

/**
 * Events ohne geteilte Inhalte und Reposts Unberechtigter; bei einem Repost zählt, wer teilt.
 * @param {NostrEvent[]} events
 * @param {string} hex
 * @param {(kind: number, pk: string) => boolean} darf
 * @returns {{ events: NostrEvent[], verborgen: number }}
 */
export function nurBerechtigte(events, hex, darf) {
  let verborgen = 0;
  const bleibt = events.filter((ev) => {
    if (!tagWerte(ev, 'h').includes(hex)) return true;
    let ok = true;
    if (INHALT.includes(ev.kind)) ok = darf(ev.kind, ev.pubkey);
    else if (ev.kind === 6 || ev.kind === 16)
      ok = darf(repostZiel(ev)?.kind || +tagWert(ev, 'k') || (ev.kind === 6 ? 1 : 0), ev.pubkey);
    if (!ok) verborgen++;
    return ok;
  });
  return { events: bleibt, verborgen };
}
