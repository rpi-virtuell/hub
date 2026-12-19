// Termin-Formular (NIP-52): kind 31923 mit Zeit und Zeitzone, 31922 ganztägig mit Datum.
// Nach edufeed-app src/lib/helpers/calendar.js (validateEventForm, convertFormDataToEvent; Stand 07fac479e),
// gekürzt für rpi-virtuell: Zeitzone ist die des Browsers. Rein.
import { sichereUrl } from '$lib/helpers/sichere-url.js';

/**
 * @typedef {{
 *   ganztags: boolean, titel: string, beschreibung: string,
 *   startDatum: string, startZeit: string, endDatum: string, endZeit: string,
 *   ort: string, bild: string, links: string[], tags: string[]
 * }} TerminFelder
 */

const TAG = 86400;

/** @param {string} datum @param {string} zeit */
const sekunden = (datum, zeit) => Math.floor(new Date(`${datum}T${zeit}`).getTime() / 1000);

/** Gibt es diese Uhrzeit an diesem Tag? Nicht in der Lücke der Zeitumstellung. @param {string} datum @param {string} zeit */
const gibtEs = (datum, zeit) => {
  const d = new Date(`${datum}T${zeit}`);
  return (
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` ===
    zeit.slice(0, 5)
  );
};
const LUECKE = 'Diese Uhrzeit gibt es wegen der Zeitumstellung an diesem Tag nicht.';

/** @param {string} datum YYYY-MM-DD @param {number} n */
const plusTage = (datum, n) =>
  new Date(Date.parse(datum + 'T00:00:00Z') + n * TAG * 1000).toISOString().slice(0, 10);

/** @returns {TerminFelder} */
export const leererTermin = () => ({
  ganztags: false,
  titel: '',
  beschreibung: '',
  startDatum: '',
  startZeit: '',
  endDatum: '',
  endZeit: '',
  ort: '',
  bild: '',
  links: [],
  tags: []
});

/**
 * Fehler je Feld; leer heißt gültig.
 * @param {TerminFelder} f
 * @returns {Partial<Record<'titel'|'start'|'ende'|'bild', string>>}
 */
export function terminPruefen(f) {
  /** @type {Partial<Record<'titel'|'start'|'ende'|'bild', string>>} */
  const e = {};
  if (!f.titel.trim()) e.titel = 'Gib einen Titel für die Veranstaltung ein.';
  if (!f.startDatum || (!f.ganztags && !f.startZeit))
    e.start = f.ganztags ? 'Gib ein Startdatum ein.' : 'Gib Startdatum und Startzeit ein.';
  if (f.bild.trim() && !sichereUrl(f.bild.trim()))
    e.bild = 'Das Bild braucht eine http(s)-Adresse.';
  if (e.start) return e;
  if (!f.ganztags && !gibtEs(f.startDatum, f.startZeit)) e.start = LUECKE;
  if (!f.ganztags && f.endZeit && !gibtEs(f.endDatum || f.startDatum, f.endZeit)) e.ende = LUECKE;
  if (e.start || e.ende) return e;
  if (f.ganztags) {
    if (f.endDatum && f.endDatum < f.startDatum) e.ende = 'Das Ende liegt vor dem Beginn.';
  } else if (f.endDatum || f.endZeit) {
    if (!f.endZeit) e.ende = 'Gib zum Enddatum auch eine Endzeit ein.';
    else if (sekunden(f.endDatum || f.startDatum, f.endZeit) < sekunden(f.startDatum, f.startZeit))
      e.ende = 'Das Ende liegt vor dem Beginn.';
  }
  return e;
}

/**
 * Die Vorlage für `senden`. `raum`: Schlüssel der Community, aus deren Raum der Termin kommt (eigenes `h`).
 * @param {TerminFelder} f
 * @param {{ d: string, tz: string, raum?: string }} o
 * @returns {import('$lib/stores/senden.js').Vorlage}
 */
export function terminVorlage(f, { d, tz, raum }) {
  /** @type {string[][]} */
  const tags = [
    ['d', d],
    ['title', f.titel.trim()]
  ];
  if (f.ganztags) {
    tags.push(['start', f.startDatum]);
    // NIP-52: das Ende ist exklusiv, der Tag nach dem letzten Tag
    if (f.endDatum && f.endDatum > f.startDatum) tags.push(['end', plusTage(f.endDatum, 1)]);
  } else {
    const start = sekunden(f.startDatum, f.startZeit);
    const ende = f.endZeit ? sekunden(f.endDatum || f.startDatum, f.endZeit) : 0;
    tags.push(['start', String(start)]);
    if (ende) tags.push(['end', String(ende)]);
    tags.push(['start_tzid', tz]);
    if (ende) tags.push(['end_tzid', tz]);
    // D: die Tage (Unix-Tage), die der Termin berührt, höchstens ein Jahr
    const bis = Math.min(Math.floor(Math.max(start, ende) / TAG), Math.floor(start / TAG) + 366);
    for (let t = Math.floor(start / TAG); t <= bis; t++) tags.push(['D', String(t)]);
  }
  const ort = f.ort.trim();
  if (ort) tags.push(['location', ort]);
  const bild = sichereUrl(f.bild.trim());
  if (bild) tags.push(['image', bild]);
  for (const t of new Set(f.tags)) tags.push(['t', t]);
  for (const r of new Set(f.links)) tags.push(['r', r]);
  if (raum) tags.push(['h', raum]);
  return { kind: f.ganztags ? 31922 : 31923, tags, content: f.beschreibung.trim() };
}
