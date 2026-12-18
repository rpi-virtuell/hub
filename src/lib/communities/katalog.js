// Katalog je Community (docs/daten.md, „Verbraucher: Katalog je Community“; index.html: listeEintraege, katRender).
import { aTagLesen } from '$lib/helpers/adresse.js';
import { sichereUrl } from '$lib/helpers/sichere-url.js';
import { tagWert, tagWerte } from '$lib/helpers/tags.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {import('$lib/loaders/community.js').Eintrag} Eintrag
 */

const INHALT = [30142, 30023, 31923];

/**
 * Kataloge der Community: Listen (kind 30004) des Schlüssels mit d=katalog oder katalog-<thema>;
 * `katalog` zuerst, sonst neueste zuerst. a-Tags in Reihenfolge ohne Duplikate, ungültige nur gezählt.
 * @param {NostrEvent[]} events
 * @param {string} hex
 */
export function katalogListen(events, hex) {
  return events
    .filter(
      (ev) => ev.kind === 30004 && ev.pubkey === hex && /^katalog(-.+)?$/.test(tagWert(ev, 'd'))
    )
    .map((ev) => {
      const d = tagWert(ev, 'd');
      /** @type {Eintrag[]} */
      const eintraege = [];
      let unaufloesbar = 0;
      for (const w of new Set(tagWerte(ev, 'a'))) {
        const a = aTagLesen(w);
        if (!a) unaufloesbar++;
        else
          eintraege.push({
            adr: w,
            kind: a.kind,
            pk: a.pk,
            d: a.d,
            ev: null,
            geteilt: null,
            zeit: 0
          });
      }
      return {
        ev,
        d,
        titel: tagWert(ev, 'title') || d,
        beschreibung: tagWert(ev, 'description'),
        bild: sichereUrl(tagWert(ev, 'image')),
        stand: ev.created_at,
        eintraege,
        unaufloesbar
      };
    })
    .sort((a, b) => +(b.d === 'katalog') - +(a.d === 'katalog') || b.stand - a.stand);
}

/**
 * Grundschicht des Schaufenster-Schlüssels (ohne Community): seine eigenen Inhalte, neueste zuerst.
 * @param {NostrEvent[]} events
 * @param {string} hex
 * @returns {Eintrag[]}
 */
export const eigeneEintraege = (events, hex) =>
  events
    .filter((ev) => ev.pubkey === hex && INHALT.includes(ev.kind))
    .map((ev) => {
      const d = tagWert(ev, 'd');
      return {
        adr: `${ev.kind}:${ev.pubkey}:${d}`,
        kind: ev.kind,
        pk: ev.pubkey,
        d,
        ev,
        geteilt: null,
        zeit: ev.created_at
      };
    })
    .sort((a, b) => b.zeit - a.zeit);

/**
 * Fehlende Ziele aus gefundenen Events eintragen: exakt über die Adresse (`kind:pk:d`) oder `e:<id>`.
 * @param {Eintrag[]} eintraege
 * @param {NostrEvent[]} gefunden
 * @returns {Eintrag[]}
 */
export function aufloesen(eintraege, gefunden) {
  /** @type {Map<string, NostrEvent>} */
  const je = new Map();
  for (const ev of gefunden) {
    je.set('e:' + ev.id, ev);
    const adr = `${ev.kind}:${ev.pubkey}:${tagWert(ev, 'd')}`;
    if ((je.get(adr)?.created_at ?? -1) < ev.created_at) je.set(adr, ev);
  }
  return eintraege.map((e) => (e.ev ? e : { ...e, ev: je.get(e.adr) || null }));
}

/** FNV-1a über die sortierte Adressliste: verschiedene Listen teilen nie einen Namen. @param {string[]} adressen */
export function kurzHash(adressen) {
  let h = 0x811c9dc5;
  for (const c of [...adressen].sort().join('\n')) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/**
 * Feed einer Community (index.html: crLaden): was mit ihr geteilt wurde und was ihr Schlüssel selbst
 * veröffentlicht hat, je Adresse einmal (das geteilte Event behält seinen Teiler), neueste zuerst.
 * @param {Eintrag[]} geteilt
 * @param {Eintrag[]} eigene
 * @returns {Eintrag[]}
 */
export function feedEintraege(geteilt, eigene) {
  /** @type {Map<string, Eintrag>} */
  const je = new Map();
  for (const e of [...geteilt, ...eigene]) {
    const alt = je.get(e.adr);
    if (!alt) je.set(e.adr, e);
    else if (!alt.ev && e.ev) je.set(e.adr, { ...alt, ev: e.ev });
  }
  return [...je.values()].sort((a, b) => b.zeit - a.zeit);
}
