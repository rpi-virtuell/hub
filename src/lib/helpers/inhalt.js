// Freier Text aus Events (Beschreibungen, Beiträge, Kanalnachrichten) in Teile: Text, Webadresse,
// Nostr-Verweis. Fremde Eingabe: nur http(s) wird Link, Steuer- und Richtungszeichen fallen weg,
// alle Muster sind begrenzt. Gezeigt wird nie die rohe Adresse, sondern eine kurze Bezeichnung.
import { nip19 } from 'nostr-tools';
import { naddrFuer, npubFuer } from './adresse.js';
import { profilAus } from './profil.js';
import { sichereUrl } from './sichere-url.js';
import { tagWert } from './tags.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {{ art: 'text', text: string }} TextTeil
 * @typedef {{ art: 'web', url: string, text: string, bild: boolean }} WebTeil
 * @typedef {{ art: 'nostr', typ: string, code: string, id?: string, pk?: string, kind?: number,
 *   d?: string }} NostrTeil
 * @typedef {TextTeil | WebTeil | NostrTeil} Teil
 * @typedef {{ text: string, href?: string, extern?: boolean, titel?: string,
 *   ding?: 'material'|'termine'|'news'|'communities'|'personen' }} Darstellung
 */

// Steuerzeichen, Richtungswechsel (U+202A–202E, U+2066–2069), Nullbreiten und BOM: täuschen Adressen vor
const UNSICHTBAR =
  // eslint-disable-next-line no-control-regex -- genau diese Zeichen sollen heraus
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
// bech32-Zeichen ohne 1, b, i, o. U+E000 ist der Platzhalter von mdSeite und gehört nie zur Adresse.
const MUSTER =
  /https?:\/\/[^\s<>"'`\uE000]{1,2000}|(?<![\w/])(?:nostr:)?(?:npub|nprofile|nevent|note|naddr)1[02-9ac-hj-np-z]{6,1500}/gi;
const BILD = /\.(png|jpe?g|gif|webp|avif|svg)$/i;

/** Name der Art eines Verweises, wie die Oberfläche sie nennt. */
const ARTEN = /** @type {Record<number, [string, Darstellung['ding']?]>} */ ({
  0: ['Person', 'personen'],
  1: ['Notiz'],
  9: ['Kanalnachricht'],
  11: ['Thema'],
  10222: ['Community', 'communities'],
  30023: ['Beitrag', 'news'],
  30142: ['Material', 'material'],
  31922: ['Termin', 'termine'],
  31923: ['Termin', 'termine']
});

/** @param {string} s */
export const ohneUnsichtbares = (s) => s.replace(UNSICHTBAR, '');

/** @param {string} s @param {number} n */
const kappen = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/**
 * Nostr-Verweis aus einem bech32-Code; null, wenn er sich nicht lesen lässt.
 * @param {string} code
 * @returns {NostrTeil | null}
 */
export function nostrTeil(code) {
  code = code.replace(/^nostr:/i, '').toLowerCase();
  try {
    const r = nip19.decode(code);
    if (r.type === 'npub') return { art: 'nostr', typ: r.type, code, pk: r.data };
    if (r.type === 'nprofile') return { art: 'nostr', typ: r.type, code, pk: r.data.pubkey };
    if (r.type === 'note') return { art: 'nostr', typ: r.type, code, id: r.data };
    if (r.type === 'nevent')
      return { art: 'nostr', typ: r.type, code, id: r.data.id, kind: r.data.kind };
    if (r.type === 'naddr')
      return {
        art: 'nostr',
        typ: r.type,
        code,
        pk: r.data.pubkey,
        kind: r.data.kind,
        d: r.data.identifier
      };
  } catch {
    // kein gültiger Code
  }
  return null;
}

/**
 * Kurze Bezeichnung einer Webadresse: Host ohne www, dazu der letzte Pfadteil gekürzt.
 * „dev.edufeed.org › naddr1qvzqqqr4h…“. Host als Punycode, damit gleich aussehende Zeichen auffallen.
 * @param {URL} u
 */
export function kurzAdresse(u) {
  const host = u.hostname.replace(/^www\./, '');
  const teile = u.pathname.split('/').filter(Boolean);
  let letzt = teile.at(-1) ?? '';
  try {
    letzt = decodeURIComponent(letzt);
  } catch {
    // bleibt kodiert
  }
  letzt = ohneUnsichtbares(letzt);
  if (!letzt) return host;
  return `${host} › ${teile.length > 1 ? '…/' : ''}${kappen(letzt, 24)}`;
}

/**
 * Webadresse als Teil. Eine Adresse einer Nostr-Webseite, deren letzter Pfadteil ein gültiger Code
 * ist (`https://dev.edufeed.org/naddr1…`, njump.me), wird zum Nostr-Verweis.
 * @param {string} roh
 * @returns {WebTeil | NostrTeil | null}
 */
export function webTeil(roh) {
  if (!sichereUrl(roh)) return null;
  let u;
  try {
    u = new URL(roh);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const letzt = u.pathname.split('/').filter(Boolean).at(-1) ?? '';
  if (/^(?:nostr:)?(?:npub|nprofile|nevent|note|naddr)1[02-9ac-hj-np-z]{6,1500}$/i.test(letzt)) {
    const n = nostrTeil(letzt);
    if (n) return n;
  }
  const bild = BILD.test(u.pathname);
  return {
    art: 'web',
    url: u.href,
    text: bild ? `Bild · ${u.hostname.replace(/^www\./, '')}` : kurzAdresse(u),
    bild
  };
}

/**
 * Text in Teile. Satzzeichen am Ende einer Adresse gehören zum Satz, eine schließende Klammer nur,
 * wenn die Adresse keine öffnende hat. Ungültige Adressen und Codes bleiben Text.
 * @param {unknown} eingabe
 * @returns {Teil[]}
 */
export function zerlege(eingabe) {
  const s = ohneUnsichtbares(typeof eingabe === 'string' ? eingabe : '');
  /** @type {Teil[]} */
  const teile = [];
  /** @param {string} t */
  const text = (t) => {
    if (!t) return;
    const vor = teile.at(-1);
    if (vor?.art === 'text') vor.text += t;
    else teile.push({ art: 'text', text: t });
  };
  let pos = 0;
  for (const m of s.matchAll(MUSTER)) {
    let roh = m[0];
    const rest = /[.,;:!?'"»“”]+$/.exec(roh);
    if (rest) roh = roh.slice(0, rest.index);
    if (roh.endsWith(')') && !roh.includes('(')) roh = roh.slice(0, -1);
    const start = /** @type {number} */ (m.index);
    const teil = /^https?:/i.test(roh) ? webTeil(roh) : nostrTeil(roh);
    if (!teil) continue;
    text(s.slice(pos, start));
    teile.push(teil);
    pos = start + roh.length;
  }
  text(s.slice(pos));
  return teile;
}

/** Die Nostr-Verweise aus Teilen, je Code einmal, höchstens 30. @param {Teil[]} teile */
export const verweiseAus = (teile) =>
  /** @type {NostrTeil[]} */ (
    teile.filter(
      (t, i) =>
        t.art === 'nostr' && teile.findIndex((x) => x.art === 'nostr' && x.code === t.code) === i
    )
  ).slice(0, 30);

/**
 * Eine Abfrage für alle Verweise: Profile zusammen, Events nach id zusammen, Adressen einzeln.
 * @param {NostrTeil[]} verweise
 * @returns {import('nostr-tools').Filter[]}
 */
export function filterFuer(verweise) {
  const pks = [
    ...new Set(verweise.filter((v) => v.typ === 'npub' || v.typ === 'nprofile').map((v) => v.pk))
  ];
  const ids = [...new Set(verweise.filter((v) => v.id).map((v) => v.id))];
  /** @type {import('nostr-tools').Filter[]} */
  const f = [];
  if (pks.length) f.push({ kinds: [0], authors: /** @type {string[]} */ (pks) });
  if (ids.length) f.push({ ids: /** @type {string[]} */ (ids) });
  for (const v of verweise)
    if (v.typ === 'naddr')
      f.push({
        kinds: [/** @type {number} */ (v.kind)],
        authors: [/** @type {string} */ (v.pk)],
        '#d': [/** @type {string} */ (v.d)]
      });
  return f;
}

/** Gehört das Event zu diesem Verweis? @param {NostrTeil} v @param {NostrEvent} ev */
export function passt(v, ev) {
  if (v.id) return ev.id === v.id;
  if (v.typ === 'naddr')
    return ev.kind === v.kind && ev.pubkey === v.pk && tagWert(ev, 'd') === v.d;
  return ev.kind === 0 && ev.pubkey === v.pk;
}

/** Pfad dieser App zu einem Event-Ziel, '' wenn es keine Seite dafür gibt. */
function pfadFuer(/** @type {number} */ kind, /** @type {string} */ pk, /** @type {string} */ d) {
  const ding = ARTEN[kind]?.[1];
  if (ding === 'communities' || ding === 'personen') return `/${ding}/${npubFuer(pk)}`;
  if (!ding) return '';
  const naddr = naddrFuer({ kind, pubkey: pk, tags: [['d', d]] });
  return naddr ? `/${ding}/${naddr}` : '';
}

const fDatum = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric'
});

/**
 * Wie ein Teil (außer Text) gezeigt wird; `ev` ist das aufgelöste Event, wenn es schon da ist.
 * @param {WebTeil | NostrTeil} t
 * @param {NostrEvent} [ev]
 * @returns {Darstellung}
 */
export function darstellung(t, ev) {
  if (t.art === 'web') return { text: t.text, href: t.url, extern: true, titel: t.url };
  if (t.typ === 'npub' || t.typ === 'nprofile') {
    const name = ev ? profilAus(ev)?.name : '';
    const npub = npubFuer(t.pk);
    return {
      text: '@' + (name ? kappen(ohneUnsichtbares(name), 40) : npub.slice(0, 12) + '…'),
      href: `/personen/${npub}`,
      ding: 'personen'
    };
  }
  const kind = ev?.kind ?? t.kind;
  const [art, ding] = (kind !== undefined && ARTEN[kind]) || ['Nostr-Verweis'];
  const pk = ev?.pubkey ?? t.pk ?? '';
  const d = ev ? tagWert(ev, 'd') : (t.d ?? '');
  const href = kind !== undefined && pk && (t.typ === 'naddr' || ev) ? pfadFuer(kind, pk, d) : '';
  if (!ev) return { text: art === 'Nostr-Verweis' ? art : `Nostr-Verweis · ${art}`, href, ding };
  const titel = ohneUnsichtbares(tagWert(ev, 'title') || tagWert(ev, 'name')).trim();
  if (ding === 'termine') {
    const start = Number(tagWert(ev, 'start'));
    const tag =
      ev.kind === 31922 ? tagWert(ev, 'start') : start > 0 ? fDatum.format(start * 1000) : '';
    return { text: [art, tag, kappen(titel, 80)].filter(Boolean).join(' · '), href, ding };
  }
  if (titel) return { text: `${art} · ${kappen(titel, 80)}`, href, ding };
  if (ding === 'communities') return { text: art, href, ding };
  const wortlaut = ohneUnsichtbares(ev.content).replace(/\s+/g, ' ').trim();
  return { text: wortlaut ? `„${kappen(wortlaut, 80)}“` : art, href, ding };
}
