// Personen, Person und „Gerade im Gespräch“ (index.html: peLaden, prOpen, grLesen). Rein, ohne Netz.
import { CO_SCHLUESSEL, FO_HEX, PERSONEN_LISTE } from '$lib/config/quellen.js';
import { istHex64, tagWert, tagWerte } from '$lib/helpers/tags.js';
import { unique } from '$lib/helpers/unique.js';

/** @typedef {{ pubkey: string, kind: number, created_at: number, content: string, tags: string[][] }} Ev */

/** Abfrage 1 der Personen: die Liste und ein Gesundheitsblick (Profile der Community-Schlüssel). */
export const LISTE_FILTER = [
  { kinds: [30000], authors: PERSONEN_LISTE.autoren, '#d': [PERSONEN_LISTE.d], limit: 2 },
  { kinds: [0], authors: CO_SCHLUESSEL.map((c) => c.hex), limit: 5 }
];

/**
 * Die gültige Personen-Liste: nur von den festen Autoren, bei beiden die neuere; sonst null.
 * @param {Ev[]} events
 */
export function listeWaehlen(events) {
  return (
    events
      .filter(
        (e) =>
          e.kind === 30000 &&
          PERSONEN_LISTE.autoren.includes(e.pubkey) &&
          tagWert(e, 'd') === PERSONEN_LISTE.d
      )
      .toSorted((a, b) => b.created_at - a.created_at)[0] || null
  );
}

/** Gültige Hex-Schlüssel der Liste, ohne Doppelte, höchstens 150. @param {Ev} liste */
export const listeSchluessel = (liste) =>
  unique(tagWerte(liste, 'p').filter(istHex64)).slice(0, 150);

/** Abfrage 2 der Personen: Profile und Mitgliedschaften der Genannten. @param {string[]} pks */
export const profilFilter = (pks) => [
  { kinds: [0], authors: pks },
  { kinds: [30000], authors: pks, '#d': ['communities'] }
];

/** Kurzer, fester Name für eine Menge von Schlüsseln (für den Namen der Ansicht). @param {string[]} pks */
export function kurzHash(pks) {
  let h = 5381;
  for (const c of pks.toSorted().join('')) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * Hub-Communities einer Mitgliedsliste (`d=communities`); unbekannte zählen nicht.
 * @param {Ev | null | undefined} ev
 * @returns {typeof CO_SCHLUESSEL}
 */
export function mitgliedschaften(ev) {
  if (!ev) return [];
  return unique(tagWerte(ev, 'p'))
    .map((h) => CO_SCHLUESSEL.find((c) => c.hex === h))
    .filter((c) => c !== undefined);
}

/** Wie viele Communities der Liste die Seite nicht kennt (ohne den eigenen Schlüssel). @param {Ev | null | undefined} ev */
export const weitereCommunities = (ev) =>
  ev
    ? unique(tagWerte(ev, 'p').filter(istHex64)).filter(
        (h) => h !== ev.pubkey && !CO_SCHLUESSEL.some((c) => c.hex === h)
      ).length
    : 0;

/** Neuestes Event je Autor. @param {Ev[]} events @returns {Map<string, Ev>} */
export function neuesteJeAutor(events) {
  /** @type {Map<string, Ev>} */
  const m = new Map();
  for (const e of events) {
    const alt = m.get(e.pubkey);
    if (!alt || e.created_at > alt.created_at) m.set(e.pubkey, e);
  }
  return m;
}

/** Die eine Abfrage der Profilseite (auch für die Kontakt-Voransicht). @param {string} hex */
export const personFilter = (hex) => [
  { kinds: [30142, 30023, 31923], authors: [hex], limit: 30 },
  { kinds: [0], authors: [FO_HEX], limit: 1 }, // Gesundheitsblick: belegt eine Relay-Antwort
  { kinds: [0, 10015], authors: [hex], limit: 4 },
  { kinds: [30000], authors: [hex], '#d': ['communities'], limit: 1 }
];

/**
 * „Über“ einer Person: voller Text, Bildungsbereich, Fächer und Orte aus dem Feld `edufeed` des Profils,
 * Interessen aus kind 10015.
 * @param {Ev | undefined} k0
 * @param {Ev | undefined} k10015
 */
export function ueberAus(k0, k10015) {
  /** @type {any} */
  let c = null;
  try {
    c = k0 ? JSON.parse(k0.content || '') : null;
  } catch {
    c = null;
  }
  const ef = c && c.edufeed && typeof c.edufeed === 'object' ? c.edufeed : {};
  const wort = (/** @type {unknown} */ x) => (typeof x === 'string' ? x.trim().slice(0, 80) : '');
  const labels = (/** @type {unknown} */ a) =>
    unique(
      (Array.isArray(a) ? a : [])
        .map((x) => wort(x?.prefLabel?.de || x?.prefLabel?.en))
        .filter(Boolean)
    ).slice(0, 8);
  return {
    about: c && typeof c.about === 'string' ? c.about.trim().slice(0, 1500) : '',
    bereiche: labels(ef.educationalLevels),
    faecher: labels(ef.subjects),
    orte: unique(
      (Array.isArray(ef.locations) ? ef.locations : [])
        .map((/** @type {any} */ o) => wort(o?.name))
        .filter(Boolean)
    ).slice(0, 4),
    interessen: k10015 ? unique(tagWerte(k10015, 't').map(wort).filter(Boolean)).slice(0, 12) : []
  };
}

/** Die eine Abfrage an das Gruppen-Relay für „Gerade im Gespräch“. */
export const GESPRAECH_FILTER = [
  { kinds: [39000], limit: 80 },
  { kinds: [39004], limit: 40 },
  { kinds: [9, 11], limit: 60 }
];

/** @param {string} t */
const kuerzen = (t) => (t.length > 160 ? t.slice(0, 160).trimEnd() + '…' : t);

/**
 * Events des Gruppen-Relays ordnen: Kanäle (39000, ohne private, versteckte und gelöschte),
 * laufende Anrufe (39004 mit participant-Tags, höchstens zwölf Stunden alt), Chat und Themen (9, 11)
 * nur aus diesen Kanälen, mit gekürztem Wortlaut.
 * @param {Ev[]} events
 * @param {number} jetzt Sekunden
 */
export function gespraechLesen(events, jetzt) {
  /** @type {Map<string, Ev>} */
  const neu = new Map();
  for (const ev of events) {
    if (!ev || !Array.isArray(ev.tags) || (ev.kind !== 39000 && ev.kind !== 39004)) continue;
    const k = ev.kind + ':' + tagWert(ev, 'd');
    const alt = neu.get(k);
    if (!alt || ev.created_at > alt.created_at) neu.set(k, ev);
  }
  /** @type {Map<string, string>} */
  const gruppen = new Map();
  for (const ev of neu.values()) {
    if (ev.kind !== 39000) continue;
    const n = tagWert(ev, 'name').trim();
    if (!n || n === '[deleted]' || ev.tags.some((t) => t[0] === 'private' || t[0] === 'hidden'))
      continue;
    gruppen.set(tagWert(ev, 'd'), n.slice(0, 80));
  }
  const anrufe = [...neu.values()]
    .filter(
      (ev) => ev.kind === 39004 && gruppen.has(tagWert(ev, 'd')) && jetzt - ev.created_at < 43200
    )
    .map((ev) => ({
      id: ev.kind + ':' + tagWert(ev, 'd'),
      gruppe: /** @type {string} */ (gruppen.get(tagWert(ev, 'd'))),
      zeit: ev.created_at,
      wer: unique(tagWerte(ev, 'participant').filter(istHex64))
    }))
    .filter((a) => a.wer.length)
    .toSorted((a, b) => b.zeit - a.zeit);
  const chats = events
    .filter(
      (ev) =>
        ev &&
        (ev.kind === 9 || ev.kind === 11) &&
        istHex64(ev.pubkey) &&
        Array.isArray(ev.tags) &&
        gruppen.has(tagWert(ev, 'h')) &&
        ev.created_at <= jetzt + 86400
    )
    .map((ev) => {
      const text = String(ev.content || '')
        .replace(/\s+/g, ' ')
        .trim();
      const titel = ev.kind === 11 ? tagWert(ev, 'title').replace(/\s+/g, ' ').trim() : '';
      return {
        id: /** @type {any} */ (ev).id || `${ev.pubkey}:${ev.created_at}`,
        pk: ev.pubkey,
        zeit: ev.created_at,
        thema: ev.kind === 11,
        gruppe: /** @type {string} */ (gruppen.get(tagWert(ev, 'h'))),
        text: kuerzen(titel || text)
      };
    })
    .toSorted((a, b) => b.zeit - a.zeit);
  return { anrufe, chats };
}

/** Relative Zeit wie im Protokoll des Prototyps (pkZeit). @param {number} sek @param {number} [jetzt] */
export function zeitRelativ(sek, jetzt = Date.now() / 1000) {
  const d = Math.floor(jetzt - sek);
  if (d < 60) return 'gerade eben';
  if (d < 3600) return `vor ${Math.floor(d / 60)} Min.`;
  if (d < 86400) return `vor ${Math.floor(d / 3600)} Std.`;
  if (d < 30 * 86400) return `vor ${Math.floor(d / 86400)} Tg.`;
  return new Date(sek * 1000).toLocaleDateString('de-DE');
}
