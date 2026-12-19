// Community-Inhalte (docs/daten.md, „Community-Inhalte und Listen“; index.html: coLaden, entferntAus, coEintraege).
import { repostZiel } from '$lib/helpers/adresse.js';
import { istHex64, tagWert, tagWerte } from '$lib/helpers/tags.js';

/**
 * @typedef {import('nostr-tools').Filter} Filter
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {{ adr: string, kind: number, pk: string|null, d: string|null, ev: NostrEvent|null, geteilt: string|null, zeit: number }} Eintrag
 */

const INHALT = [30142, 30023, 31923];

/**
 * Die fünf Filter einer Community für `ladeAnsicht`: geteilte Inhalte, Reposts, Kuratierungslisten,
 * Entfernen-Labels des Community-Schlüssels und als Gesundheitsblick sein Profil (zählt nie als Inhalt).
 * @param {string} hex
 * @returns {Filter[]}
 */
export const communityFilter = (hex) => [
  { kinds: INHALT, '#h': [hex], limit: 150 },
  { kinds: [6, 16], '#h': [hex], limit: 150 },
  { kinds: [30004], authors: [hex], limit: 20 },
  { kinds: [1985], '#h': [hex], '#L': ['communikey.moderation'], authors: [hex], limit: 100 },
  { kinds: [0], authors: [hex], limit: 1 }
];

/**
 * Entfernt-Menge: e- (als `e:<id>`) und a-Tags der Labels `remove` aus `communikey.moderation`,
 * nur von Labels, die der Community-Schlüssel selbst signiert hat.
 * @param {NostrEvent[]} events
 * @param {string} hex
 */
function entferntAus(events, hex) {
  const weg = new Set();
  for (const ev of events) {
    if (ev.kind !== 1985 || ev.pubkey !== hex) continue;
    if (!ev.tags.some((t) => t[0] === 'l' && t[1] === 'remove' && t[2] === 'communikey.moderation'))
      continue;
    for (const t of ev.tags) {
      if (t[0] === 'e' && t[1]) weg.add('e:' + t[1]);
      else if (t[0] === 'a' && t[1]) weg.add(t[1]);
    }
  }
  return weg;
}

/**
 * Einträge einer Community aus den Events ihrer Filter (etwa aus `useTimeline(() => communityFilter(hex))`):
 * direkte Events mit `h`-Tag und Repost-Ziele, je Adresse der neueste, ohne die vom Community-Schlüssel
 * entfernten; neueste zuerst. Ein Repost-Ziel hat zunächst kein Event (`ev` ist null, siehe `zielFilter`).
 * @param {NostrEvent[]} events
 * @param {string} hex
 * @returns {Eintrag[]}
 */
export function coEintraege(events, hex) {
  const entfernt = entferntAus(events, hex);
  /** @type {Map<string, Eintrag>} */
  const je = new Map();
  /** @param {Eintrag} e */
  const nimm = (e) => {
    if (entfernt.has(e.adr)) return;
    const alt = je.get(e.adr);
    if (!alt || e.zeit > alt.zeit) je.set(e.adr, alt && !e.ev ? { ...e, ev: alt.ev } : e);
  };
  for (const ev of events) {
    if (!INHALT.includes(ev.kind) || !tagWerte(ev, 'h').includes(hex)) continue;
    if (!istHex64(ev.pubkey) || entfernt.has('e:' + ev.id)) continue;
    const d = tagWert(ev, 'd');
    const adr = `${ev.kind}:${ev.pubkey}:${d}`;
    nimm({ adr, kind: ev.kind, pk: ev.pubkey, d, ev, geteilt: null, zeit: ev.created_at });
  }
  for (const r of events) {
    if ((r.kind !== 6 && r.kind !== 16) || !tagWerte(r, 'h').includes(hex) || !istHex64(r.pubkey))
      continue;
    const z = repostZiel(r);
    if (!z) continue;
    nimm({
      adr: z.adr,
      kind: z.kind,
      pk: z.pk || null,
      d: z.d || null,
      ev: null,
      geteilt: r.pubkey,
      zeit: r.created_at
    });
  }
  return [...je.values()].sort((a, b) => b.zeit - a.zeit);
}

/**
 * Filter für die Ziele ohne Event, in einer Abfrage: eine Obermenge nach Kind, Autoren und `#d`
 * (danach exakt über die Adresse zu prüfen) und bei `e`-Zielen die ids. Leer, wenn nichts fehlt.
 * @param {Eintrag[]} eintraege
 * @returns {Filter[]}
 */
export function zielFilter(eintraege) {
  const fehlt = eintraege.filter((e) => !e.ev);
  const a = fehlt.filter((e) => e.pk && e.d);
  const ids = fehlt.filter((e) => e.adr.startsWith('e:')).map((e) => e.adr.slice(2));
  /** @type {Filter[]} */
  const filter = [];
  if (a.length)
    filter.push({
      kinds: INHALT,
      authors: [...new Set(a.map((e) => /** @type {string} */ (e.pk)))],
      '#d': [...new Set(a.map((e) => /** @type {string} */ (e.d)))],
      limit: a.length + 10
    });
  if (ids.length) filter.push({ ids });
  return filter;
}
