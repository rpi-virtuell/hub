// Aktivitäten (docs/daten.md, „Subscription für das Protokoll“ und „Verbraucher: Mitmachen“; index.html: pkEintrag, pkBrauchbar, pkZeit).
// Statt des Beziehungsgefüges gilt als bekannt, was als Inhalt im eventStore liegt.
import { aTagLesen, naddrFuer, npubFuer, repostZiel } from '$lib/helpers/adresse.js';
import { istHex64, tagWert, tagWerte } from '$lib/helpers/tags.js';
import { kalenderFilter } from '$lib/termine/kalender.js';
import { communityListe, labelFilter, labelLesen } from './art.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */
/** @typedef {{ t: string, href?: import('$app/types').Pathname }} Teil */
/**
 * @typedef {{ id: string, zeit: number, kind: number, pk: string, teile: Teil[], zitat: string, communities: string[], bezug?: Teil }} Aktivitaet
 * `bezug`: bei Kommentaren das Ziel, bei kurzen Beiträgen die Community (für die Karten über der Liste)
 */

export const PK_KINDS = [30142, 30023, 31922, 31923, 31925, 7, 16, 30000, 1111, 1];
export const PK_RELAYS = ['wss://relay.edufeed.org', 'wss://relay-rpi.edufeed.org'];
const INHALT = [30142, 30023, 31922, 31923];
const K = INHALT.map(String);

/**
 * Die eine Abfrage der Ansicht: was die Hub-Communities teilen, die Termine des Kalenders (wie pkAnstossen über
 * kalLaden), Beitritte, Kommentare, kurze Beiträge, Zusagen, Reaktionen, die Definitionen der Communities, ihre
 * Label und die Profile der Hub-Schlüssel.
 * @param {string[]} hubHexe
 * @param {number} [jetzt] Sekunden
 */
export const aktivitaetFilter = (hubHexe, jetzt = Math.floor(Date.now() / 1000)) => [
  { kinds: [30142, 30023], '#h': hubHexe, limit: 150 },
  ...kalenderFilter(jetzt),
  ...labelFilter(),
  { kinds: [6, 16], '#h': hubHexe, limit: 150 },
  { kinds: [30000], '#d': ['communities'], limit: 300 },
  { kinds: [1111], '#K': K, limit: 100 },
  { kinds: [1], '#h': hubHexe, limit: 100 },
  { kinds: [31925], limit: 200 },
  { kinds: [7], '#k': K, limit: 200 },
  { kinds: [10222], limit: 100 },
  { kinds: [0], authors: hubHexe }
];

/**
 * Bekannte Communities wie im Gefüge des Prototyps (bzQuellen, cyMitArt): die Hub-Schlüssel und Autoren einer
 * Definition (kind 10222), die das Hub-Konto eingeordnet hat. Nicht eingeordnete Konten (Testkonten,
 * Einzelkonten) ergeben keine Beitritte.
 * @param {string[]} hubHexe
 * @param {NostrEvent[]} defs kind 10222
 * @param {NostrEvent[]} label kind 1985 des Hub-Kontos
 */
export const bekannteCommunities = (hubHexe, defs, label) =>
  new Set([...hubHexe, ...communityListe(defs, labelLesen(label)).map((c) => c.hex)]);

/** @param {NostrEvent} ev */
const adresse = (ev) => `${ev.kind}:${ev.pubkey}:${tagWert(ev, 'd')}`;

/**
 * Bekannte Inhalte (Material, Beiträge, Termine) nach Adresse und nach Kennung.
 * @param {NostrEvent[]} events
 * @returns {Map<string, NostrEvent>}
 */
export function bekannteInhalte(events) {
  /** @type {Map<string, NostrEvent>} */
  const je = new Map();
  for (const ev of events)
    if (INHALT.includes(ev.kind) && tagWert(ev, 'd')) {
      je.set(adresse(ev), ev);
      je.set(ev.id, ev);
    }
  return je;
}

/**
 * Ziel eines Events: a- oder A-Tag, sonst e- oder E-Tag, nur wenn bekannt.
 * @param {NostrEvent} ev @param {Map<string, NostrEvent>} bekannt
 */
function ziel(ev, bekannt) {
  for (const w of [...tagWerte(ev, 'a'), ...tagWerte(ev, 'A')])
    if (aTagLesen(w) && bekannt.has(w)) return bekannt.get(w);
  const id = [...tagWerte(ev, 'e'), ...tagWerte(ev, 'E')].find(
    (i) => istHex64(i) && bekannt.has(i)
  );
  return id ? bekannt.get(id) : undefined;
}

/**
 * Kann ein Live-Event einen Eintrag ergeben? Eigene Inhalte brauchen ein d, kurze Beiträge Text und eine
 * bekannte Community, Beitritte eine bekannte Community, alles andere ein bekanntes Ziel.
 * @param {NostrEvent} ev
 * @param {Map<string, NostrEvent>} bekannt
 * @param {Set<string>} communities
 */
export function brauchbar(ev, bekannt, communities) {
  if (!ev || typeof ev.id !== 'string' || !istHex64(ev.pubkey) || !Array.isArray(ev.tags))
    return false;
  const k = ev.kind;
  const text = String(ev.content || '').trim();
  if (INHALT.includes(k)) return !!tagWert(ev, 'd');
  if (k === 1) return !!text && tagWerte(ev, 'h').some((h) => communities.has(h));
  if (k === 30000)
    return tagWert(ev, 'd') === 'communities' && tagWerte(ev, 'p').some((h) => communities.has(h));
  if (k === 16 || k === 6) {
    const r = repostZiel(ev);
    return !!r && bekannt.has(r.id || r.adr);
  }
  if (k === 1111 && !text) return false;
  return (k === 7 || k === 31925 || k === 1111) && !!ziel(ev, bekannt);
}

/** @param {unknown} t @param {number} n */
const kurz = (t, n) => {
  const x = String(t || '')
    .replace(/\s+/g, ' ')
    .trim();
  return x.length > n ? x.slice(0, n).trimEnd() + '…' : x;
};

/** Pfad der Detailansicht eines Inhalts. @param {NostrEvent} ev @returns {Teil['href']} */
const inhaltPfad = (ev) =>
  ev.kind === 30142
    ? `/material/${naddrFuer(ev)}`
    : ev.kind === 30023
      ? `/news/${naddrFuer(ev)}`
      : `/termine/${naddrFuer(ev)}`;

/**
 * Ein Eintrag aus einem Event oder null.
 * @param {NostrEvent} ev
 * @param {Map<string, NostrEvent>} bekannt
 * @param {Set<string>} communities  bekannte Community-Schlüssel
 * @param {(hex: string) => string} name  Name eines Schlüssels
 * @returns {Aktivitaet | null}
 */
export function aktivitaet(ev, bekannt, communities, name) {
  if (!ev?.id || !istHex64(ev.pubkey)) return null;
  const k = ev.kind;
  /** @param {NostrEvent} z @returns {Teil} */
  const titel = (z) => ({
    t: kurz(
      tagWert(z, z.kind === 30142 ? 'name' : 'title') ||
        tagWert(z, 'title') ||
        tagWert(z, 'name') ||
        tagWert(z, 'd'),
      80
    ),
    href: inhaltPfad(z)
  });
  /** @param {string} h @returns {Teil} */
  const comm = (h) => ({ t: name(h), href: `/communities/${npubFuer(h)}` });
  /** @param {string[]} hs @returns {Teil[]} */
  const liste = (hs) => hs.slice(0, 3).flatMap((h, i) => (i ? [{ t: ', ' }, comm(h)] : [comm(h)]));
  /** @type {Teil} */
  const wer = communities.has(ev.pubkey)
    ? comm(ev.pubkey)
    : { t: name(ev.pubkey), href: `/personen/${npubFuer(ev.pubkey)}` };
  const hs = [...new Set(tagWerte(ev, 'h').filter((h) => communities.has(h)))];
  /** @param {Teil[]} teile @param {string[]} coms @param {string} [zitat] @param {Teil} [bezug] @returns {Aktivitaet} */
  const fertig = (teile, coms, zitat = '', bezug = undefined) => ({
    bezug,
    id: ev.id,
    zeit: ev.created_at || 0,
    kind: k,
    pk: ev.pubkey,
    teile: [wer, { t: ' ' }, ...teile],
    zitat,
    communities: [...new Set([...coms, ...(communities.has(ev.pubkey) ? [ev.pubkey] : [])])]
  });
  /** h-Tags des Ziels gehören dazu: so findet der Community-Filter auch Kommentare zu ihren Inhalten. @param {NostrEvent} z */
  const zielComs = (z) => [...hs, ...tagWerte(z, 'h').filter((h) => communities.has(h))];

  if (INHALT.includes(k)) {
    if (!tagWert(ev, 'd')) return null;
    const satz =
      k === 30142
        ? [{ t: 'hat ' }, titel(ev), { t: ' veröffentlicht' }]
        : k === 30023
          ? [{ t: 'hat den Beitrag ' }, titel(ev), { t: ' geschrieben' }]
          : [{ t: 'hat ' }, titel(ev), { t: ' angelegt' }];
    return fertig(satz, hs);
  }
  if (k === 31925) {
    const z = ziel(ev, bekannt);
    const st = tagWert(ev, 'status');
    if (!z) return null;
    const satz =
      st === 'accepted'
        ? [{ t: 'hat ' }, titel(z), { t: ' im Kalender gespeichert' }]
        : st === 'tentative'
          ? [{ t: 'kommt vielleicht zu ' }, titel(z)]
          : st === 'declined'
            ? [{ t: 'hat ' }, titel(z), { t: ' abgesagt' }]
            : null;
    return satz ? fertig(satz, zielComs(z)) : null;
  }
  if (k === 7) {
    const z = ziel(ev, bekannt);
    if (!z) return null;
    const c = String(ev.content || '');
    const satz =
      c === '-'
        ? [{ t: 'hat ' }, titel(z), { t: ' abgelehnt' }]
        : c === '' || c === '+'
          ? [{ t: 'hat ' }, titel(z), { t: ' geliked' }]
          : [{ t: 'hat ' }, titel(z), { t: ` mit ${kurz(c, 8)} markiert` }];
    return fertig(satz, zielComs(z));
  }
  if (k === 6 || k === 16) {
    const r = repostZiel(ev);
    const z = r && bekannt.get(r.id || r.adr);
    if (!z) return null;
    return fertig(
      [
        { t: 'hat ' },
        titel(z),
        ...(hs.length ? [{ t: ' in ' }, ...liste(hs)] : []),
        { t: ' geteilt' }
      ],
      zielComs(z)
    );
  }
  if (k === 30000) {
    if (tagWert(ev, 'd') !== 'communities') return null;
    const cs = [...new Set(tagWerte(ev, 'p').filter((h) => communities.has(h)))];
    if (!cs.length) return null;
    return fertig([{ t: 'ist ' }, ...liste(cs), { t: ' beigetreten' }], cs);
  }
  if (k === 1111) {
    const z = ziel(ev, bekannt);
    const t = kurz(ev.content, 160);
    if (!z || !t) return null;
    return fertig([{ t: 'hat zu ' }, titel(z), { t: ' geschrieben:' }], zielComs(z), t, titel(z));
  }
  if (k === 1) {
    const t = kurz(ev.content, 160);
    if (!hs.length || !t) return null;
    return fertig([{ t: 'schreibt in ' }, comm(hs[0]), { t: ':' }], hs, t, comm(hs[0]));
  }
  return null;
}

/**
 * Einträge aus allen Events, neueste zuerst; je Adresse gilt die neueste Fassung (die Timeline liefert sie schon).
 * Events mit Zeit mehr als einen Tag in der Zukunft bleiben draußen.
 * @param {NostrEvent[]} events
 * @param {Set<string>} communities
 * @param {(hex: string) => string} name
 * @param {number} [jetzt] Sekunden
 * @returns {Aktivitaet[]}
 */
export function aktivitaeten(events, communities, name, jetzt = Date.now() / 1000) {
  const bekannt = bekannteInhalte(events);
  /** @type {Aktivitaet[]} */
  const liste = [];
  for (const ev of events) {
    if (!(ev.created_at <= jetzt + 86400)) continue;
    const a = aktivitaet(ev, bekannt, communities, name);
    if (a) liste.push(a);
  }
  return liste.sort((a, b) => b.zeit - a.zeit);
}

/** Relative Zeit: gerade eben, vor n Min., vor n Std., vor n Tg., sonst Datum. @param {number} sek @param {number} [jetzt] */
export function zeitRelativ(sek, jetzt = Date.now() / 1000) {
  const d = Math.floor(jetzt - sek);
  if (d < 60) return 'gerade eben';
  if (d < 3600) return `vor ${Math.floor(d / 60)} Min.`;
  if (d < 86400) return `vor ${Math.floor(d / 3600)} Std.`;
  if (d < 30 * 86400) return `vor ${Math.floor(d / 86400)} Tg.`;
  return new Date(sek * 1000).toLocaleDateString('de-DE');
}
