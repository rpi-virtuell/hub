// Person und „Gerade im Gespräch“ (index.html: peLaden, prOpen, grLesen). Rein, ohne Netz.
import { CO_SCHLUESSEL, FO_HEX } from '$lib/config/quellen.js';
import { npubFuer } from '$lib/helpers/adresse.js';
import { istHex64, tagWert, tagWerte } from '$lib/helpers/tags.js';
import { unique } from '$lib/helpers/unique.js';

/** @typedef {{ pubkey: string, kind: number, created_at: number, content: string, tags: string[][] }} Ev */

/** Schlüssel der Communities einer Mitgliedsliste (`d=communities`), ohne den eigenen. @param {Ev | null | undefined} ev */
export const communitySchluessel = (ev) =>
  ev ? unique(tagWerte(ev, 'p').filter(istHex64)).filter((h) => h !== ev.pubkey) : [];

/**
 * Communities einer Mitgliedsliste mit Namen (prOpen, coName): Hub-Communities aus der Schlüsselliste, andere aus
 * ihrem Profil; ohne Namen zählen sie nur mit.
 * @param {Ev | null | undefined} ev
 * @param {Map<string, string>} namen Hex → Profilname
 */
export function communitiesAus(ev, namen) {
  /** @type {{ hex: string, npub: string, name: string }[]} */
  const comms = [];
  let weitere = 0;
  for (const h of communitySchluessel(ev)) {
    const name = CO_SCHLUESSEL.find((c) => c.hex === h)?.name || namen.get(h);
    if (name) comms.push({ hex: h, npub: npubFuer(h), name });
    else weitere++;
  }
  return { comms, weitere };
}

/** Höchstzahl je Art auf der Profilseite; wer sie erreicht, hat womöglich mehr. */
export const PUBS_MAX = 100;

/** Die eine Abfrage der Profilseite (auch für die Kontakt-Voransicht). @param {string} hex */
export const personFilter = (hex) => [
  // je Art ein eigenes limit, damit viele Termine die Materialien nicht verdrängen; das Profil zeigt alle
  ...[30142, 30023, 31923].map((k) => ({ kinds: [k], authors: [hex], limit: PUBS_MAX })),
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

/**
 * Kurztext einer Kanalnachricht zum Lesen: Nostr-Verweise als „(Verweis)“, Bildadressen als „(Bild)“,
 * andere Adressen nur mit ihrem Hostnamen (Links nach außen gibt es hier nicht), Leerraum zusammengezogen.
 * @param {string} text
 */
export function gespraechText(text) {
  return String(text || '')
    .replace(/nostr:\S+/g, '(Verweis)')
    .replace(/https?:\/\/\S+/g, (u) => {
      if (/\.(png|jpe?g|gif|webp|avif|svg)(\?\S*)?$/i.test(u)) return '(Bild)';
      try {
        return new URL(u).hostname.replace(/^www\./, '');
      } catch {
        return '(Link)';
      }
    })
    .replace(/\s+/g, ' ')
    .trim();
}
