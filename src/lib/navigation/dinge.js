// Die fünf Dinge und die Orte für Blume, Blume am Rand und Leiste (index.html: V_SATZ, STREIFEN, OEKO_ORTE, ORT_INFO;
// ADR-0018, ADR-0020). Die Bausteine selbst bekommen nur fertige Daten; diese Tabellen füllt die App.
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';

/** @typedef {'material'|'termine'|'news'|'communities'|'personen'} Ding */

/**
 * Die fünf Blätter, Material oben, dann im Uhrzeigersinn. `raus` geht immer, `rein` braucht die Anmeldung.
 * @type {{ ding: Ding, name: string, pfad: import('$app/types').Pathname, satz: string, raus: [string, string], rein: [string, string] }[]}
 */
export const DINGE = [
  {
    ding: 'material',
    name: 'Material',
    pfad: '/material',
    satz: 'Material: Unterrichtsideen, Entwürfe und Medien, gebündelt aus vielen Instituten und Communities.',
    raus: ['finden', 'Material finden'],
    rein: ['teilen', 'Material teilen']
  },
  {
    ding: 'termine',
    name: 'Termine',
    pfad: '/termine',
    satz: 'Termine: Fortbildungen, Werkstätten und Treffen, meist online.',
    raus: ['finden', 'Termine finden'],
    rein: ['eintragen', 'Termin eintragen']
  },
  {
    ding: 'news',
    name: 'News',
    pfad: '/news',
    satz: 'News: Artikel und Neuigkeiten aus den Instituten und Communities.',
    raus: ['lesen', 'News lesen'],
    rein: ['schreiben', 'Beitrag schreiben']
  },
  {
    ding: 'communities',
    name: 'Communities',
    pfad: '/communities',
    satz: 'Communities: Finde Gruppen zu deinen Themen und gestalte mit.',
    raus: ['finden', 'Communities finden'],
    rein: ['mitgestalten', 'Community mitgestalten']
  },
  {
    ding: 'personen',
    name: 'Personen',
    pfad: '/personen',
    satz: 'Personen: Finde Menschen, die an deinen Themen arbeiten, und nimm Kontakt auf.',
    raus: ['finden', 'Personen finden'],
    rein: ['kontaktieren', 'Person kontaktieren']
  }
];

/** Reihenfolge der Streifen am Rand: die Blume zeilenweise gelesen. @type {Ding[]} */
export const STREIFEN = ['material', 'personen', 'termine', 'communities', 'news'];

/** Auf welcher Seite eines Dings steht man? '' sonst. @param {string} pfad */
export const dingVonPfad = (pfad) =>
  DINGE.find((d) => pfad === d.pfad || pfad.startsWith(d.pfad + '/'))?.ding || '';

/**
 * Stehen die Streifen am Rand offen da und rückt der Inhalt daneben? Nur auf den Seiten der Dinge (index.html SB_SEITE):
 * Listen von Terminen, News, Communities, Personen (samt Kontakt), Einzelseiten von Material, Terminen und News.
 * Nicht über dem Materialpool im Rahmen, in Räumen, Profilen, Sammlung und Aktivitäten: dort schaut nur die Blume herein.
 * @param {string} pfad
 */
export const streifenStehen = (pfad) =>
  /^\/(material\/[^/]+|termine(\/[^/]+)?|news(\/[^/]+)?|communities|personen(\/[^/]+\/kontakt)?)\/?$/.test(
    pfad
  );

/** @param {string} id */
const npub = (id) => CO_SCHLUESSEL.find((c) => c.id === id)?.npub || '';

/**
 * Orte des Netzwerks. Nur echte Orte: mit Seite in dieser App (`app`) oder eigener Webseite (`web`, darf nur als
 * Rahmen oder „Zur Quelle“ erscheinen). `art` und `bringt` sind vorläufig, von den Orten zu bestätigen (ADR-0017).
 * `wege`: Navigationspunkte der eigenen Seite je Weg (`<ding>.<weg>`), nur https. `npub`: Raum der Community in
 * dieser App. `ohne`: noch kein Schlüssel im Datenraum. `tab`: die Seite verbietet das Einbetten.
 * Die Nachbauten des Prototyps (Materialpool, relidesk, OER-Community) entfallen; der Materialpool ist `/material`.
 * `kurz` und `unter`: Kürzel und Unterzeile der Kachel auf der Startseite.
 * @type {{ id: string, name: string, kurz: string, unter?: string, art: string[], bringt: Ding[], app?: import('$app/types').Pathname, web?: string, npub?: string,
 *   wege?: Record<string, string>, ohne?: boolean, tab?: boolean }[]}
 */
export const ORTE = [
  {
    id: 'materialpool',
    kurz: 'MP',
    unter: 'Material finden',
    name: 'Materialpool',
    art: ['Ort'],
    bringt: ['material'],
    app: '/material'
  },
  {
    id: 'relilab',
    kurz: 'rl',
    unter: 'gemeinsam Material entwickeln',
    name: 'relilab',
    art: ['Community', 'Labor'],
    bringt: ['termine', 'material', 'personen'],
    web: 'https://relilab.org/',
    npub: npub('relilab'),
    wege: {
      'termine.finden': 'https://relilab.org/termine/',
      'termine.eintragen': 'https://relilab.org/termin-einreichen/',
      'material.finden': 'https://relilab.org/alle-material4you-beitraege/'
    }
  },
  {
    id: 'religlobal',
    kurz: 'rG',
    unter: 'Globales Lernen im RU',
    name: 'reliGlobal',
    art: ['Community'],
    bringt: ['material', 'termine'],
    web: 'https://religlobal.org/',
    npub: npub('religlobal'),
    wege: {
      'termine.finden': 'https://religlobal.org/termine/',
      'material.finden': 'https://religlobal.org/unit/',
      'personen.finden': 'https://religlobal.org/kontakt/'
    }
  },
  {
    id: 'konfi',
    kurz: 'KA',
    unter: 'konfi-arbeit.de',
    name: 'Konfiarbeit EKD',
    art: ['Community'],
    bringt: ['termine', 'material'],
    web: 'https://konfi-arbeit.de/',
    npub: 'npub1jt62efpmw02uuj58fqzgss2nxe2wvsjx48x6etvdrpa4prtp8l2s0zld3w',
    wege: {
      'material.finden': 'https://konfi-arbeit.de/category/praxismaterial/',
      'termine.finden': 'https://konfi-arbeit.de/category/veranstaltungen/',
      'news.lesen': 'https://konfi-arbeit.de/category/konfi-news/'
    }
  },
  {
    id: 'alpika-gs',
    kurz: 'AG',
    name: 'ALPIKA Grundschule',
    art: ['Community'],
    bringt: [],
    web: 'https://alpika.de/blog/grundschulen/',
    npub: npub('alpika-gs')
  },
  {
    id: 'oer-community',
    kurz: 'OC',
    unter: 'Schaufenster des Projekts FOERBICO',
    name: 'OER-Community',
    art: ['Projekt'],
    bringt: ['news', 'termine', 'personen'],
    web: 'https://oer.community/'
  },
  {
    id: 'narrt',
    kurz: 'na',
    unter: 'antisemitismus- und rassismuskritisch',
    name: 'narrt',
    art: ['Community'],
    bringt: ['termine', 'material', 'personen'],
    web: 'https://narrt.de/',
    ohne: true,
    tab: true
  },
  {
    id: 'relimentar',
    kurz: 're',
    unter: 'Elementarpädagogik',
    name: 'relimentar',
    art: ['Community'],
    bringt: ['material', 'termine'],
    web: 'https://relimentar.de/',
    ohne: true,
    tab: true
  }
];

/** Wort eines Wegs `<ding>.<weg>` aus der Tabelle der Dinge („Termine finden“), sonst der Schlüssel. @param {string} weg */
export function wegLabel(weg) {
  const [ding, w] = weg.split('.');
  const d = DINGE.find((x) => x.ding === ding);
  return d ? ([d.raus, d.rein].find((x) => x[0] === w)?.[1] ?? weg) : weg;
}

/** @param {string} id */
export const ortVon = (id) => ORTE.find((o) => o.id === id) || null;

/**
 * Ziel einer Ranke: die Seite in dieser App, sonst die Seite des Orts.
 * @param {(typeof ORTE)[number]} o @returns {import('$app/types').Pathname}
 */
export const ortPfad = (o) => o.app || `/orte/${o.id}`;

/**
 * Adresse, die `/orte/<id>?w=<weg>` in den Rahmen lädt: nur aus der Tabelle, nie aus der Adresszeile;
 * '' wenn der Ort nicht eingebettet werden darf oder keine Seite hat.
 * @param {(typeof ORTE)[number] | null} o @param {string | null} weg
 */
export function ortZiel(o, weg) {
  if (!o?.web || o.tab) return '';
  const w = weg ? o.wege?.[weg] : '';
  return w && /^https:\/\//.test(w) ? w : o.web;
}
