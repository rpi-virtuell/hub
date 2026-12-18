// Sammlung (docs/daten.md „Verbraucher: Sammlung“; index.html: mpPasst, sammlungFilter, sammlungPasst,
// shortcodeAus, kontextprofilAus).
import { ambWerte, materialAus } from '$lib/helpers/amb.js';
import { tagWert, tagWerte } from '$lib/helpers/tags.js';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { RELAYS } from '$lib/config/relays.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {{ c: string, fach: string[], stufe: string[], lizenz: ''|'offen'|'geschuetzt'|'unbekannt', q: string[] }} Filter
 */

const LIZENZEN = ['offen', 'geschuetzt', 'unbekannt'];

/**
 * Jeder Begriff muss ohne Groß-/Kleinschreibung in Titel, Beschreibung, Fach, Stufe, Art,
 * Schlagworten, `t`-Tags oder `about:prefLabel:de` stehen.
 * @param {NostrEvent} ev
 * @param {string[]} begriffe
 */
export function materialPasst(ev, begriffe) {
  if (!begriffe.length) return true;
  const m = materialAus(ev);
  const heu = [
    m.titel,
    m.beschreibung,
    ...[...m.faecher, ...m.stufen, ...m.arten].map((w) => w.label),
    ...tagWerte(ev, 'keywords'),
    ...tagWerte(ev, 't'),
    ...tagWerte(ev, 'about:prefLabel:de')
  ]
    .join('\n')
    .toLowerCase();
  return begriffe.every((b) => heu.includes(b.toLowerCase()));
}

/** Filter aus der Adresszeile; unbekannte Lizenz fällt weg. @param {URLSearchParams} p @returns {Filter} */
export function sammlungFilter(p) {
  const lizenz = p.get('lizenz') || '';
  return {
    c: p.get('c') || '',
    fach: p.getAll('fach').filter(Boolean),
    stufe: p.getAll('stufe').filter(Boolean),
    lizenz: /** @type {Filter['lizenz']} */ (LIZENZEN.includes(lizenz) ? lizenz : ''),
    q: (p.get('q') || '').split(/\s+/).filter(Boolean)
  };
}

/** Der Filter als Suchteil der Adresse (ohne `?`). @param {Filter} f */
export function sammlungQuery(f) {
  const p = new URLSearchParams();
  if (f.c) p.set('c', f.c);
  f.fach.forEach((x) => p.append('fach', x));
  f.stufe.forEach((x) => p.append('stufe', x));
  if (f.lizenz) p.set('lizenz', f.lizenz);
  if (f.q.length) p.set('q', f.q.join(' '));
  return p.toString();
}

/** Adresse eines Materials, wie sie in `a`-Tags steht. @param {NostrEvent} ev */
export const materialAdresse = (ev) => `30142:${ev.pubkey}:${tagWert(ev, 'd')}`;

/**
 * Trifft das Material den Filter? Fach und Stufe: eine Bezeichnung gleich (ohne Groß-/Kleinschreibung);
 * Community: Herausgeber ist ihr Schlüssel oder das Material steht unter den geteilten (`geteilt`
 * enthält Adressen `30142:<pk>:<d>` und `e:<id>`).
 * @param {NostrEvent} ev
 * @param {Filter} f
 * @param {Set<string> | null} geteilt
 */
export function sammlungPasst(ev, f, geteilt) {
  /** @param {string[]} gewaehlt @param {string} feld */
  const gleich = (gewaehlt, feld) => {
    if (!gewaehlt.length) return true;
    const da = ambWerte(ev, feld).map((w) => w.label.toLowerCase());
    return gewaehlt.some((g) => da.includes(g.toLowerCase()));
  };
  if (!gleich(f.fach, 'about') || !gleich(f.stufe, 'educationalLevel')) return false;
  if (f.lizenz && materialAus(ev).lizenzStand !== f.lizenz) return false;
  if (!materialPasst(ev, f.q)) return false;
  if (f.c) {
    const k = CO_SCHLUESSEL.find((x) => x.id === f.c);
    if (!k) return false;
    if (ev.pubkey !== k.hex && !geteilt?.has(materialAdresse(ev)) && !geteilt?.has('e:' + ev.id))
      return false;
  }
  return true;
}

/**
 * WordPress-Schnipsel für das Plugin amb_nostr. `stufeId`/`fachId` sind die Vokabular-Kennungen der
 * gewählten Begriffe; die Lizenz hat im Plugin kein Attribut und steht als Kommentarzeile.
 * @param {Filter & { stufeId?: string, fachId?: string }} f
 */
export function shortcodeAus(f) {
  const w = (/** @type {string} */ x) => String(x).replace(/"/g, '');
  const npub = CO_SCHLUESSEL.find((x) => x.id === f.c)?.npub || '';
  const attr = [];
  if (npub) attr.push(`community="${w(npub)}"`);
  if (f.q.length) attr.push(`search="${w(f.q.join(' '))}"`);
  if (f.stufeId) attr.push(`fixed_level="${w(f.stufeId)}"`);
  if (f.fachId) attr.push(`fixed_subject="${w(f.fachId)}"`);
  const hinweis = f.lizenz
    ? `\n<!-- Lizenzfilter: ${w(f.lizenz)}; das Plugin zeigt die Lizenz je Treffer -->`
    : '';
  if (!attr.length && !f.lizenz && !f.fach.length && !f.stufe.length)
    return '[amb_nostr limit="12"]';
  return `[amb_nostr_search ${[...attr, 'limit="12"', 'button="Suchen"'].join(' ')}]` + hinweis;
}

/** Kontextprofil für die Steuerkonsole als JSON-Text. @param {Filter} f */
export function kontextprofilAus(f) {
  const npub = CO_SCHLUESSEL.find((x) => x.id === f.c)?.npub || null;
  return JSON.stringify(
    {
      name: 'Sammlung',
      version: 1,
      c: npub,
      actions: {
        'material.finden': { params: { thema: f.q, stufe: f.stufe, ...(npub ? { c: npub } : {}) } }
      },
      sammlung: {
        community: npub,
        fach: f.fach,
        stufe: f.stufe,
        lizenz: f.lizenz,
        q: f.q,
        relays: RELAYS
      }
    },
    null,
    2
  );
}

/** Der Nostr-Filter als REQ: kinds 30142, bei Community `#h`, bei Suchbegriffen `search`. @param {Filter} f */
export function abfrageAus(f) {
  /** @type {Record<string, unknown>} */
  const req = { kinds: [30142], limit: 200 };
  const hex = CO_SCHLUESSEL.find((x) => x.id === f.c)?.hex;
  if (hex) req['#h'] = [hex];
  if (f.q.length) req.search = f.q.join(' ');
  return JSON.stringify(['REQ', 'sammlung', req], null, 2);
}
