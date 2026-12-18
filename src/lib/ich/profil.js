// Profil bearbeiten (index.html: pbKontext, pbInteressen, pbInhalt, pbListe; docs/daten.md „Profil bearbeiten“). Rein.

export const PB_BEREICH_NS = 'https://edufeed.org/ns/bildungsbereich#';
export const PB_FACH_NS = 'http://w3id.org/kim/schulfaecher/';
export const PB_BEREICHE = [
  ['schule', 'Schule', 'School'],
  ['hochschule', 'Hochschule', 'Higher Education'],
  ['extra', 'Non-formale und informelle Bildung', 'Non-formal and informal education'],
  ['konfi', 'Konfi-Arbeit', 'Confirmation program']
];
/** Schulfächer: Werteliste von KIM (CC0), Kennung und Name. */
export const PB_FAECHER = [
  ['s1000', 'Alt-Griechisch'],
  ['s1048', 'Arbeitslehre'],
  ['s1040', 'Astronomie'],
  ['s1049', 'Berufs- und Studienorientierung'],
  ['s1001', 'Biologie'],
  ['s1002', 'Chemie'],
  ['s1003', 'Chinesisch'],
  ['s1004', 'Darstellendes Spiel'],
  ['s1005', 'Deutsch'],
  ['s1006', 'Deutsch als Zweitsprache'],
  ['s1041', 'Deutsche Gebärdensprache'],
  ['s1007', 'Englisch'],
  ['s1044', 'Ernährung'],
  ['s1045', 'Erziehungswissenschaften'],
  ['s1008', 'Ethik'],
  ['s1009', 'Französisch'],
  ['s1050', 'Fremdsprachen'],
  ['s1010', 'Geografie'],
  ['s1011', 'Geschichte'],
  ['s1042', 'Gesellschaftswissenschaften'],
  ['s1012', 'Gesundheit'],
  ['s1047', 'Hauswirtschaft'],
  ['s1034', 'Hebräisch'],
  ['s1051', 'Herkunftssprachen'],
  ['s1013', 'Informatik'],
  ['s1014', 'Italienisch'],
  ['s1035', 'Japanisch'],
  ['s1015', 'Kunst'],
  ['s1016', 'Latein'],
  ['s1017', 'Mathematik'],
  ['s1046', 'Medienbildung'],
  ['s1019', 'MINT'],
  ['s1020', 'Musik'],
  ['s1052', 'Naturwissenschaften'],
  ['s1036', 'Neugriechisch'],
  ['s1053', 'Niederdeutsch'],
  ['s1021', 'Philosophie'],
  ['s1022', 'Physik'],
  ['s1023', 'Politik'],
  ['s1037', 'Polnisch'],
  ['s1038', 'Portugiesisch'],
  ['s1043', 'Psychologie'],
  ['s1054', 'Recht'],
  ['s1055', 'Religion'],
  ['s1056', 'Religionslehre (alevitisch)'],
  ['s1024', 'Religionslehre (evangelische)'],
  ['s1025', 'Religionslehre (islamisch)'],
  ['s1057', 'Religionslehre (jüdisch)'],
  ['s1026', 'Religionslehre (katholische)'],
  ['s1027', 'Russisch'],
  ['s1028', 'Sachunterricht'],
  ['s1029', 'Sexualerziehung'],
  ['s1039', 'Sorbisch'],
  ['s1058', 'Sozialkunde'],
  ['s1030', 'Spanisch'],
  ['s1031', 'Sport'],
  ['s1059', 'Technik'],
  ['s1060', 'Textiles Gestalten'],
  ['s1032', 'Türkisch'],
  ['s1061', 'Werken und Gestalten'],
  ['s1033', 'Wirtschaftskunde']
];
export const PB_BILD = /^https:\/\/[^\s"<>]+$/;
export const PB_WEB = /^https?:\/\/[^\s"<>]+$/;

/**
 * @typedef {{ id: string, prefLabel?: Record<string, string>, vocab?: string }} Begriff
 * @typedef {{ name: string, lat?: number, lng?: number }} Ort
 */

/** Texte gestutzt, ohne leere und ohne Doppelte (Groß- und Kleinschreibung egal). @param {string[]} l */
export function ohneDoppelte(l) {
  const s = new Set();
  return l
    .map((x) => x.trim())
    .filter((x) => x && !s.has(x.toLowerCase()) && s.add(x.toLowerCase()));
}

/**
 * Pädagogischer Kontext aus dem Inhalt eines kind 0 (Feld `edufeed`), nachsichtig gelesen.
 * @param {any} c
 * @returns {{ educationalLevels: Begriff[], subjects: Begriff[], locations: Ort[], interests: string[] }}
 */
export function pbKontext(c) {
  const e =
    c && typeof c.edufeed === 'object' && c.edufeed && !Array.isArray(c.edufeed) ? c.edufeed : {};
  const begriffe = (/** @type {unknown} */ l) => {
    const s = new Set();
    return (Array.isArray(l) ? l : []).filter(
      (x) => x && typeof x === 'object' && typeof x.id === 'string' && !s.has(x.id) && s.add(x.id)
    );
  };
  const orte = (Array.isArray(e.locations) ? e.locations : [])
    .filter((/** @type {any} */ o) => o && typeof o.name === 'string' && o.name.trim())
    .map((/** @type {any} */ o) =>
      Object.assign(
        { name: o.name.trim() },
        Number.isFinite(o.lat) && Number.isFinite(o.lng) ? { lat: o.lat, lng: o.lng } : {}
      )
    );
  return {
    educationalLevels: begriffe(e.educationalLevels),
    subjects: begriffe(e.subjects),
    locations: orte,
    interests: ohneDoppelte(
      (Array.isArray(e.interests) ? e.interests : []).filter(
        (/** @type {unknown} */ i) => typeof i === 'string'
      )
    )
  };
}

/** Interessen aus der Liste kind 10015 (t-Tags). @param {{ tags?: string[][] } | null | undefined} ev */
export const pbInteressen = (ev) =>
  ohneDoppelte(
    (ev?.tags ?? []).filter((t) => t[0] === 't' && typeof t[1] === 'string').map((t) => t[1])
  );

/** Name eines Begriffs: deutsch, sonst englisch, sonst die Kennung. @param {Begriff} c */
export const pbLabel = (c) => c.prefLabel?.de || c.prefLabel?.en || c.id;

/**
 * Neuer Inhalt des kind 0: Das bisherige Profil bleibt, die Felder liegen darüber; geleerte gehen als ''
 * hinaus. Der Name wird nur geschrieben, wenn er geändert ist; `display_name` folgt ihm, wo es das Feld
 * gibt oder das Profil neu ist. `edufeed` wird ganz ersetzt, ohne Interessen (die stehen in kind 10015).
 * @param {any} alt
 * @param {{ name: string, nameAlt: string, about: string, picture: string, banner: string, website: string,
 *   educationalLevels: Begriff[], subjects: Begriff[], locations: Ort[] }} f
 */
export function pbInhalt(alt, f) {
  const c = Object.assign({}, alt && typeof alt === 'object' && !Array.isArray(alt) ? alt : {}, {
    about: f.about,
    picture: f.picture,
    banner: f.banner,
    website: f.website
  });
  if (!alt || f.name !== f.nameAlt || typeof c.name !== 'string') {
    c.name = f.name;
    if (!alt || typeof c.display_name === 'string') c.display_name = f.name;
  }
  c.edufeed = {
    educationalLevels: f.educationalLevels,
    subjects: f.subjects,
    locations: f.locations
  };
  return c;
}

/**
 * Liste der Interessen (kind 10015) als Vorlage: Tags außer t und der Inhalt bleiben. null ohne Änderung.
 * @param {{ tags?: string[][], content?: string } | null | undefined} alt
 * @param {string[]} neu
 */
export function pbListe(alt, neu) {
  const bisher = pbInteressen(alt);
  if (bisher.length === neu.length && bisher.every((x, i) => x === neu[i])) return null;
  const rest = (alt?.tags ?? []).filter((t) => t[0] !== 't').map((t) => t.slice());
  return {
    kind: 10015,
    content: typeof alt?.content === 'string' ? alt.content : '',
    tags: [...rest, ...neu.map((x) => ['t', x])]
  };
}
