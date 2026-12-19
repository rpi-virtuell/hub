// Termine (NIP-52, kind 31923) aus index.html: evToTermin, terminLogik, terminMerkmale.
// Regel 4 der Übergabe: Termine bleiben unverändert, nichts wird entdoppelt oder ausgefiltert.
import { KAL_HEX, RL_HEX } from '$lib/config/quellen.js';
import { naddrFuer, npubFuer } from './adresse.js';
import { sichereUrl } from './sichere-url.js';
import { tagWert, tagWerte, zeitWert } from './tags.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */

/** Datum `YYYY-MM-DD` eines ganztägigen Termins (31922) als Sekunden, Mitternacht hier; sonst 0. @param {string} s */
const tagSek = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) ? zeitWert(new Date(s + 'T00:00:00').getTime() / 1000) : 0;

/** Der Tag vor `s` als YYYY-MM-DD, im Kalender gerechnet (nicht 86400 s: Zeitumstellung). @param {string} s */
const vortag = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? new Date(Date.parse(s + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10)
    : '';

/**
 * Ein Termin-Event als flaches Objekt. Kurztext aus summary (sonst content), höchstens rund 300 Zeichen;
 * Ort ohne Zoom-Links; Mitwirkende erst performer, dann contributor; Absender ist der Name aus
 * KAL_QUELLEN, sonst der gekürzte npub.
 * @param {NostrEvent} ev
 */
export function evToTermin(ev) {
  const ort = tagWert(ev, 'location');
  let kurz = (tagWert(ev, 'summary') || ev.content || '').replace(/\s+/g, ' ').trim();
  if (kurz.length > 300) kurz = kurz.slice(0, kurz.lastIndexOf(' ', 300)) + ' …';
  const namen = ev.tags
    .filter((t) => t[0] === 'performer:name' || t[0] === 'contributor:name')
    .sort((a, b) => (a[0] === 'performer:name' ? 0 : 1) - (b[0] === 'performer:name' ? 0 : 1))
    .map((t) =>
      String(t[1] || '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean);
  return {
    d: tagWert(ev, 'd'),
    titel: tagWert(ev, 'title'),
    start: ev.kind === 31922 ? tagSek(tagWert(ev, 'start')) : zeitWert(tagWert(ev, 'start')),
    // 31922: das Ende ist exklusiv (NIP-52), gezeigt wird der letzte Tag
    ende: ev.kind === 31922 ? tagSek(vortag(tagWert(ev, 'end'))) : zeitWert(tagWert(ev, 'end')),
    ganztags: ev.kind === 31922,
    kurz,
    ort: /zoom/i.test(ort) ? 'Online (Zoom)' : /^https?:/.test(ort) ? 'Online' : ort,
    schlagworte: [...new Set(tagWerte(ev, 't').filter((t) => t !== 'relilab'))],
    mit: [...new Set(namen)],
    bild: sichereUrl(tagWert(ev, 'image')),
    quelle: sichereUrl(tagWert(ev, 'r')),
    absender: KAL_HEX.get(ev.pubkey)?.name || npubFuer(ev.pubkey).slice(0, 14) + '…',
    naddr: naddrFuer(ev)
  };
}

/**
 * `labor` bei Labor-Quelle, t-Tag relilab (ohne Groß-/Kleinschreibung) oder h-Tag relilab;
 * alles andere, auch unbekannte Absender über h, ist `institut`.
 * @param {NostrEvent} ev
 * @returns {'labor'|'institut'}
 */
export function terminLogik(ev) {
  if (
    KAL_HEX.get(ev.pubkey)?.logik === 'labor' ||
    tagWerte(ev, 't').some((t) => t.toLowerCase() === 'relilab') ||
    tagWerte(ev, 'h').includes(RL_HEX)
  )
    return 'labor';
  return 'institut';
}

/**
 * Merkmale aus den Tags; eine fehlende Angabe ist null und keine Aussage (nicht „nein“).
 * @param {NostrEvent} ev
 * @returns {{ online: boolean|null, anmeldung: true|null, kostenfrei: boolean|null }}
 */
export function terminMerkmale(ev) {
  const ort = tagWert(ev, 'location').trim();
  const preis = ev.tags.find((t) => t[0] === 'price');
  const betrag = preis ? parseFloat(String(preis[1]).replace(',', '.')) : NaN;
  return {
    online: ort ? /zoom|online|https?:\/\/|teams|bbb|jitsi/i.test(ort) : null,
    anmeldung: sichereUrl(tagWert(ev, 'registrationUrl')) ? true : null,
    kostenfrei: isNaN(betrag) ? null : betrag <= 0
  };
}

const fTag = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});
const fZeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });

/**
 * Zeitangabe eines Termins: „Di., 23.12.2026 · 18:00–19:30 Uhr“, über mehrere Tage mit Enddatum; ohne Start ''.
 * @param {{ start: number, ende: number }} t
 */
export function terminZeit({ start, ende }) {
  if (!start) return '';
  const s = start * 1000;
  const e = ende > start ? ende * 1000 : 0;
  const tag = fTag.format(s);
  if (!e) return `${tag} · ${fZeit.format(s)} Uhr`;
  if (fTag.format(e) === tag) return `${tag} · ${fZeit.format(s)}–${fZeit.format(e)} Uhr`;
  return `${tag}, ${fZeit.format(s)} Uhr – ${fTag.format(e)}, ${fZeit.format(e)} Uhr`;
}
