// Material (AMB, kind 30142) in Schritten (index.html: openChooser, openResource). Über amb-nostr-converter
// wie edufeed-app src/lib/helpers/educational/buildTemplateResourceSubmission.js (Stand 07fac479e),
// gekürzt für rpi-virtuell: feste Auswahl statt Wertelisten-Suche. Rein.
import { ambToNostr } from 'amb-nostr-converter';
import { lizenzLabel } from '$lib/helpers/lizenz.js';
import { sichereUrl } from '$lib/helpers/sichere-url.js';

export const SCHRITTE = [
  'Bildungsbereich',
  'Ressourcen-URL',
  'Titel & Beschreibung',
  'Einordnung',
  'Lizenz',
  'Schlagworte',
  'Prüfen & veröffentlichen'
];
export const BEREICHE = [
  'Elementarpädagogik',
  'Schule',
  'Gottesdienstliche Angebote mit Kindern',
  'Konfi-Arbeit',
  'Jugendarbeit',
  'Hochschule',
  'Erwachsenenbildung',
  'Familienbildung',
  'Seniorenbildung'
];
/** Bereiche mit Editor; die übrigen folgen. */
export const BEREICHE_OFFEN = ['Schule', 'Konfi-Arbeit'];

const KIM = 'https://w3id.org/kim/';
/** Bildungsstufen (KIM educationalLevel) für Schule. */
export const STUFEN = [
  [KIM + 'educationalLevel/level_1', 'Primarbereich'],
  [KIM + 'educationalLevel/level_2', 'Sekundarbereich I'],
  [KIM + 'educationalLevel/level_3', 'Sekundarbereich II']
];
/** Arbeitsfelder der Konfi-Arbeit: ohne Werteliste, sie gehen als Schlagwort hinaus. */
export const ARBEITSFELDER = [
  'Konfirmand:innenarbeit',
  'Vorkonfirmand:innenarbeit',
  'Teamer:innenarbeit'
];
/** Fächer (KIM Schulfächer). */
export const FAECHER = [
  ['http://w3id.org/kim/schulfaecher/s1024', 'Religionslehre (evangelische)'],
  ['http://w3id.org/kim/schulfaecher/s1026', 'Religionslehre (katholische)'],
  ['http://w3id.org/kim/schulfaecher/s1055', 'Religion'],
  ['http://w3id.org/kim/schulfaecher/s1008', 'Ethik'],
  ['http://w3id.org/kim/schulfaecher/s1021', 'Philosophie']
];
/** Materialarten (KIM HCRT). */
export const ARTEN = [
  [KIM + 'hcrt/worksheet', 'Arbeitsmaterial'],
  [KIM + 'hcrt/lesson_plan', 'Unterrichtsplanung'],
  [KIM + 'hcrt/text', 'Text'],
  [KIM + 'hcrt/video', 'Video'],
  [KIM + 'hcrt/audio', 'Audio'],
  [KIM + 'hcrt/web_page', 'Webseite']
];
/** Offene Lizenzen; die Namen kommen aus lizenzLabel. */
export const LIZENZEN = [
  'https://creativecommons.org/publicdomain/zero/1.0/',
  'https://creativecommons.org/licenses/by/4.0/',
  'https://creativecommons.org/licenses/by-sa/4.0/'
].map((id) => ({ id, label: lizenzLabel(id) }));

/**
 * @typedef {{
 *   bereich: string, url: string, titel: string, beschreibung: string,
 *   stufe: string, fach: string, art: string, lizenz: string, tags: string[]
 * }} MaterialFelder
 */

/** @returns {MaterialFelder} */
export const leeresMaterial = () => ({
  bereich: '',
  url: '',
  titel: '',
  beschreibung: '',
  stufe: '',
  fach: FAECHER[0][0],
  art: ARTEN[0][0],
  lizenz: LIZENZEN[2].id,
  tags: []
});

/**
 * Fehler des Schritts (1–7); im letzten Schritt alle Pflichtfelder (AMB: id, name, Lizenz).
 * @param {MaterialFelder} f
 * @param {number} schritt
 * @returns {string} '' = weiter
 */
export function materialPruefen(f, schritt) {
  const alle = schritt === 7;
  if ((alle || schritt === 1) && !BEREICHE_OFFEN.includes(f.bereich))
    return 'Wähle einen Bildungsbereich mit Editor.';
  if ((alle || schritt === 2) && !sichereUrl(f.url.trim()))
    return 'Gib die Adresse des Materials ein (https://…).';
  if ((alle || schritt === 3) && !f.titel.trim()) return 'Gib einen Titel ein.';
  if ((alle || schritt === 5) && !LIZENZEN.some((l) => l.id === f.lizenz))
    return 'Wähle eine Lizenz.';
  return '';
}

/** @param {string[][]} liste @param {string} id */
const begriff = (liste, id) => {
  const b = liste.find((x) => x[0] === id);
  return b ? [{ id: b[0], prefLabel: { de: b[1] } }] : [];
};

/**
 * Das Material als AMB-Objekt.
 * @param {MaterialFelder} f
 * @returns {Record<string, any>}
 */
export function materialAmb(f) {
  const schule = f.bereich === 'Schule';
  const schlag = [...new Set([...(schule || !f.stufe ? [] : [f.stufe]), ...f.tags])];
  /** @type {Record<string, any>} */
  const amb = {
    '@context': ['https://w3id.org/kim/amb/context.jsonld', { '@language': 'de' }],
    id: f.url.trim(),
    type: ['LearningResource'],
    name: f.titel.trim(),
    inLanguage: ['de'],
    license: { id: f.lizenz }
  };
  if (f.beschreibung.trim()) amb.description = f.beschreibung.trim();
  if (schlag.length) amb.keywords = schlag;
  const fach = begriff(FAECHER, f.fach);
  if (fach.length) amb.about = fach;
  const stufe = schule ? begriff(STUFEN, f.stufe) : [];
  if (stufe.length) amb.educationalLevel = stufe;
  const art = begriff(ARTEN, f.art);
  if (art.length) amb.learningResourceType = art;
  return amb;
}

/**
 * Vorlage für `senden`: Tags aus dem Umwandler, dazu `r` (die Adresse) und das eigene `h` aus dem Raum.
 * @param {MaterialFelder} f
 * @param {{ pubkey: string, raum?: string }} o
 * @returns {import('$lib/stores/senden.js').Vorlage}
 */
export function materialVorlage(f, { pubkey, raum }) {
  const fehler = materialPruefen(f, 7);
  if (fehler) throw new Error(fehler);
  const r = ambToNostr(/** @type {any} */ (materialAmb(f)), { pubkey });
  if (!r.success || !r.data) throw new Error('Die Angaben ließen sich nicht umwandeln.');
  const tags = [...r.data.tags, ['r', f.url.trim()]];
  if (raum) tags.push(['h', raum]);
  return { kind: 30142, tags, content: r.data.content ?? '' };
}
