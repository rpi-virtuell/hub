// Materialien (AMB, kind 30142) aus index.html: ambWerte, ambJsonLd, mpMaterial.
import { lizenzLabel, lizenzStand } from './lizenz.js';
import { sichereUrl } from './sichere-url.js';
import { VOKABULAR } from '$lib/config/vokabular.js';
import { tagWert, tagWerte } from './tags.js';

/** @typedef {{ tags?: string[][], content?: string, created_at?: number }} AmbEvent */

/**
 * Werte eines AMB-Felds in Tag-Reihenfolge: `feld:id` (älter: `feld` mit Adresse) beginnt einen Eintrag,
 * `feld:prefLabel:de` (älter: `feld:prefLabel`) benennt den letzten; ohne Bezeichnung zählt der letzte
 * Pfadteil der Kennung. Ergebnis entdoppelt nach `id`.
 * @param {AmbEvent} ev
 * @param {string} feld
 * @returns {{ id: string, label: string }[]}
 */
export function ambWerte(ev, feld) {
  /** @type {{ id: string, label: string }[]} */
  const liste = [];
  for (const t of ev.tags || []) {
    if (t[1] == null) continue;
    if (t[0] === feld + ':id' || (t[0] === feld && /^https?:\/\//.test(t[1])))
      liste.push({ id: String(t[1]), label: '' });
    else if ((t[0] === feld + ':prefLabel:de' || t[0] === feld + ':prefLabel') && liste.length)
      liste[liste.length - 1].label = String(t[1]);
  }
  const gesehen = new Set();
  return liste
    .filter((e) => !gesehen.has(e.id) && gesehen.add(e.id))
    .map((e) => ({
      id: e.id,
      label:
        e.label ||
        VOKABULAR[e.id.replace(/^http:/, 'https:')] ||
        e.id
          .replace(/[/#]+$/, '')
          .split(/[/#]/)
          .pop() ||
        e.id
    }));
}

/**
 * Das Event als AMB-Objekt (JSON-LD) allein aus seinen Tags; fehlende Felder fehlen, nichts wird ergänzt.
 * @param {AmbEvent} ev
 * @returns {Record<string, any>}
 */
export function ambJsonLd(ev) {
  /** @type {Record<string, any>} */
  const j = { '@context': ['https://w3id.org/kim/amb/context.jsonld'] };
  const d = tagWert(ev, 'd');
  const typen = tagWerte(ev, 'type');
  const sprachen = tagWerte(ev, 'inLanguage');
  const schlag = tagWerte(ev, 'keywords');
  const lic = tagWert(ev, 'license:id') || tagWert(ev, 'license');
  const frei = tagWert(ev, 'isAccessibleForFree');
  if (d) j.id = d;
  if (typen.length) j.type = typen;
  for (const k of [
    'name',
    'description',
    'image',
    'dateCreated',
    'datePublished',
    'dateModified'
  ]) {
    const v = tagWert(ev, k);
    if (v) j[k] = v;
  }
  if (sprachen.length) j.inLanguage = sprachen.length > 1 ? sprachen : sprachen[0];
  if (lic) j.license = { id: lic };
  if (frei) j.isAccessibleForFree = frei === 'true';
  if (schlag.length) j.keywords = schlag;
  const felder = [
    'about',
    'learningResourceType',
    'educationalLevel',
    'audience',
    'creator',
    'publisher',
    'conditionsOfAccess',
    'interactivityType'
  ];
  /** @type {Record<string, Record<string, any>>} */
  const aktuell = {};
  for (const t of ev.tags || []) {
    const teile = String(t[0]).split(':');
    const feld = teile[0];
    if (!felder.includes(feld) || t[1] == null) continue;
    const schluessel = teile.length === 1 ? 'id' : teile[1];
    if (teile.length === 1 && !/^https?:\/\//.test(t[1])) continue;
    const liste = j[feld] || (j[feld] = []);
    let obj = aktuell[feld];
    if (
      !obj ||
      schluessel === 'id' ||
      ((schluessel === 'name' || schluessel === 'type') && schluessel in obj)
    ) {
      obj = aktuell[feld] = {};
      liste.push(obj);
    }
    if (schluessel === 'prefLabel' && teile[2]) {
      if (typeof obj.prefLabel !== 'object') obj.prefLabel = {};
      obj.prefLabel[teile[2]] = t[1];
    } else obj[schluessel] = t[1];
  }
  return j;
}

/**
 * Ein kind:30142-Event als flaches Material; Adressen über sichereUrl.
 * `datum` ist datePublished, sonst dateCreated, sonst created_at (Sekunden).
 * @param {AmbEvent} ev
 */
export function materialAus(ev) {
  const lizenz = tagWert(ev, 'license:id') || tagWert(ev, 'license');
  const roh = Date.parse(tagWert(ev, 'datePublished') || tagWert(ev, 'dateCreated'));
  return {
    titel: tagWert(ev, 'name') || tagWert(ev, 'title') || 'ohne Titel',
    beschreibung:
      tagWert(ev, 'description') ||
      tagWert(ev, 'summary') ||
      String(ev.content || '')
        .trim()
        .slice(0, 300),
    bild: sichereUrl(tagWert(ev, 'image')),
    lizenz,
    lizenzLabel: lizenzLabel(lizenz),
    lizenzStand: lizenzStand(lizenz),
    faecher: ambWerte(ev, 'about'),
    stufen: ambWerte(ev, 'educationalLevel'),
    arten: ambWerte(ev, 'learningResourceType'),
    quelle: tagWert(ev, 'publisher:name') || tagWert(ev, 'creator:name'),
    urheber: [
      ...new Set(
        tagWerte(ev, 'creator:name')
          .map((x) => x.trim())
          .filter(Boolean)
      )
    ],
    url: sichereUrl(tagWert(ev, 'r')) || sichereUrl(tagWert(ev, 'd')),
    datum: roh ? Math.floor(roh / 1000) : ev.created_at || 0
  };
}
