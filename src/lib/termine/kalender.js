// Termine über alle Quellen (index.html: kalLaden, kaFilter, kaSync, kaPasst, kaRender, rtIcs; docs/daten.md
// „Verbraucher: Fortbildungskalender“). Regel 4: Termine bleiben unverändert, nichts wird entdoppelt.
import { nip19 } from 'nostr-tools';
import { CO_SCHLUESSEL, KAL_HEX, KAL_QUELLEN } from '$lib/config/quellen.js';
import { evToTermin, terminLogik, terminMerkmale } from '$lib/helpers/termin.js';
import { istHex64 } from '$lib/helpers/tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */
/** @typedef {{ logik: ''|'labor'|'institut', merkmal: string[], q: string, community: string[] }} KalFilter */

/** Nur diese beiden Relays, nie das AMB- oder Gruppen-Relay. */
export const KAL_RELAYS = ['wss://relay.edufeed.org', 'wss://relay-rpi.edufeed.org'];

export const MERKMALE = /** @type {const} */ ([
  ['online', 'online'],
  ['praesenz', 'Präsenz'],
  ['anmeldung', 'mit Anmeldung'],
  ['kostenfrei', 'kostenfrei']
]);

/** Wahl „Communities“: npub einer festen Quelle oder `weitere` (alle anderen Absender). */
export const COMMUNITIES = [
  ...KAL_QUELLEN.map((q) => /** @type {[string, string]} */ ([q.npub, q.name])),
  /** @type {[string, string]} */ (['weitere', 'weitere (über Community)'])
];

const TAG = 86400;
const BK_HEX = /** @type {string} */ (
  KAL_QUELLEN.find((q) => q.name === 'bildung-kirchen.de')?.hex
);

/**
 * Die vier Filter der Abfrage `kalender`.
 * @param {number} jetzt Sekunden
 * @returns {import('nostr-tools').Filter[]}
 */
export function kalenderFilter(jetzt) {
  const labor = KAL_QUELLEN.filter((q) => q.logik === 'labor').map((q) => q.hex);
  const andere = KAL_QUELLEN.filter((q) => q.logik !== 'labor' && q.hex !== BK_HEX).map(
    (q) => q.hex
  );
  return [
    // der Bot legt viele Termine an: nur 120 Tage
    { kinds: [31923], authors: labor, since: jetzt - 120 * TAG, limit: 500 },
    { kinds: [31923], authors: andere, since: jetzt - 365 * TAG, limit: 500 },
    // Import dieser Quelle steht still, nur zur Vollständigkeit
    { kinds: [31923], authors: [BK_HEX], since: jetzt - 365 * TAG, limit: 50 },
    { kinds: [31923], '#h': CO_SCHLUESSEL.map((c) => c.hex), limit: 200 }
  ];
}

/**
 * Filter aus der Adresse; unbekannte Werte fallen weg. `community` steht mehrfach, das alte
 * einzelne `quelle` gilt weiter.
 * @param {URLSearchParams} p
 * @returns {KalFilter}
 */
export function filterAus(p) {
  const logik = p.get('logik');
  const gewaehlt = [...p.getAll('community'), ...p.getAll('quelle')];
  return {
    logik: logik === 'labor' || logik === 'institut' ? logik : '',
    merkmal: MERKMALE.map((m) => m[0]).filter((m) => p.getAll('merkmal').includes(m)),
    q: (p.get('q') || '').trim(),
    community: COMMUNITIES.map((c) => c[0]).filter((c) => gewaehlt.includes(c))
  };
}

/**
 * Suchteil der Adresse zu einem Filter, ohne „?“.
 * @param {KalFilter} f
 */
export function filterSuche(f) {
  const p = new URLSearchParams();
  if (f.logik) p.set('logik', f.logik);
  for (const m of f.merkmal) p.append('merkmal', m);
  if (f.q) p.set('q', f.q);
  for (const c of f.community) p.append('community', c);
  return p.toString();
}

/**
 * Bevorstehende Termine, nach Start sortiert, mit Logik und Merkmalen. Eintägige Termine gelten bis
 * zu ihrem Ende, Reihen über mehr als zwei Tage nur bis zu ihrem Start.
 * @param {NostrEvent[]} events
 * @param {number} jetzt Sekunden
 */
export function bevorstehend(events, jetzt) {
  return events
    .map((ev) => ({ ev, t: evToTermin(ev), logik: terminLogik(ev), m: terminMerkmale(ev) }))
    .filter(
      ({ t }) => t.start && (t.ende && t.ende - t.start <= 2 * TAG ? t.ende : t.start) >= jetzt
    )
    .sort((a, b) => a.t.start - b.t.start);
}

/** @typedef {ReturnType<typeof bevorstehend>[number]} Eintrag */

/**
 * Ob ein Termin zum Filter passt. Ein Merkmal lässt nur Termine mit dieser Angabe durch;
 * eine fehlende Angabe ist keine Aussage.
 * @param {Eintrag} e
 * @param {KalFilter} f
 */
export function passt({ ev, t, logik, m }, f) {
  const npub = KAL_HEX.get(ev.pubkey)?.npub || 'weitere';
  const quelle = !f.community.length || f.community.includes(npub);
  const merkmal = f.merkmal.every((k) =>
    k === 'online'
      ? m.online === true
      : k === 'praesenz'
        ? m.online === false
        : k === 'anmeldung'
          ? m.anmeldung === true
          : m.kostenfrei === true
  );
  const text = [t.titel, t.kurz, ...t.schlagworte, t.absender].join(' ').toLowerCase();
  return (
    quelle &&
    merkmal &&
    (!f.logik || logik === f.logik) &&
    (!f.q || text.includes(f.q.toLowerCase()))
  );
}

/**
 * Merkmale für die Liste, „keine Angabe“ wenn keines bekannt ist.
 * @param {ReturnType<typeof terminMerkmale>} m
 */
export function merkmalWoerter(m) {
  const w = [
    m.online === true ? 'online' : m.online === false ? 'Präsenz' : '',
    m.anmeldung ? 'mit Anmeldung' : '',
    m.kostenfrei === true ? 'kostenfrei' : m.kostenfrei === false ? 'kostenpflichtig' : ''
  ].filter(Boolean);
  return w.length ? w : ['keine Angabe'];
}

/**
 * Adresse eines Termins aus einem naddr (kind 31923, oder 31922 ganztägig), sonst null.
 * @param {string} naddr
 * @returns {{ kind: number, pk: string, d: string } | null}
 */
export function terminAdresse(naddr) {
  try {
    const r = nip19.decode(naddr);
    if (
      r.type !== 'naddr' ||
      (r.data.kind !== 31923 && r.data.kind !== 31922) ||
      !istHex64(r.data.pubkey)
    )
      return null;
    return { kind: r.data.kind, pk: r.data.pubkey, d: r.data.identifier };
  } catch {
    return null;
  }
}

/** @param {unknown} t */
const icText = (t) =>
  String(t || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/[,;]/g, (m) => '\\' + m);

/**
 * Kalenderdatei (.ics) zu Terminen aus evToTermin; nennt die Veranstalterseite, keine andere Instanz.
 * @param {ReturnType<typeof evToTermin>[]} liste
 * @param {number} jetzt Sekunden
 */
export function icsAus(liste, jetzt) {
  const z = (/** @type {number} */ s) =>
    new Date(s * 1000)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//rpi-virtuell//Termine via Nostr//DE'];
  for (const t of liste)
    L.push(
      'BEGIN:VEVENT',
      'UID:' + t.naddr,
      'DTSTAMP:' + z(jetzt),
      'DTSTART:' + z(t.start),
      ...(t.ende ? ['DTEND:' + z(t.ende)] : []),
      'SUMMARY:' + icText(t.titel),
      'DESCRIPTION:' + icText(t.kurz + (t.quelle ? '\n' + t.quelle : '')),
      'LOCATION:' + icText(t.ort),
      ...(t.quelle ? ['URL:' + t.quelle] : []),
      'END:VEVENT'
    );
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}

/**
 * Lädt eine Kalenderdatei herunter.
 * @param {ReturnType<typeof evToTermin>[]} liste
 * @param {string} name
 */
export function icsLaden(liste, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([icsAus(liste, Math.floor(Date.now() / 1000))], { type: 'text/calendar' })
  );
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
