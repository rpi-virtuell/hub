// Was gerade passiert (Startseite; index.html: PULS, pulsSpalte, pulsRender). Ein Band aus Karten, je Ding bis zu
// drei echte Einträge und bis zu zwei Aktivitäten als Sprechblase, reihum gemischt. Quelle ist die Abfrage der Aktivitäten.
import { naddrFuer, npubFuer } from '$lib/helpers/adresse.js';
import { materialAus } from '$lib/helpers/amb.js';
import { sichereUrl } from '$lib/helpers/sichere-url.js';
import { tagWert } from '$lib/helpers/tags.js';
import { evToTermin } from '$lib/helpers/termin.js';
import { newsZeit } from '$lib/news/news.js';

/** @typedef {import('nostr-tools').Event} NostrEvent */
/** @typedef {import('./aktivitaeten.js').Aktivitaet} Aktivitaet */
/** @typedef {'material'|'termine'|'news'|'communities'|'personen'} Ding */
/**
 * @typedef {{ art: 'karte', id: string, ding: Ding, kopf: string, titel: string, kurz: string, href: string,
 *   bild: string, marke: string, rund: boolean, akt?: Aktivitaet }} Karte
 * @typedef {{ art: 'blase', id: string, ding: Ding, kopf: string, akt: Aktivitaet }} Blase
 */

/** @type {{ ding: Ding, name: string, kopf: string }[]} */
export const PULS = [
  { ding: 'material', name: 'Material', kopf: 'neu geteilt' },
  { ding: 'termine', name: 'Termine', kopf: 'als Nächstes' },
  { ding: 'news', name: 'News', kopf: 'zuletzt erschienen' },
  { ding: 'communities', name: 'Communities', kopf: 'im Gespräch' },
  { ding: 'personen', name: 'Personen', kopf: 'zuletzt aktiv' }
];

const ART = /** @type {Record<number, string>} */ ({
  1111: 'Kommentar',
  1: 'Beitrag',
  7: 'Reaktion',
  6: 'weitergegeben',
  16: 'weitergegeben',
  31925: 'Zusage',
  30000: 'Mitgliedschaft'
});
const INHALT = [30142, 30023, 31922, 31923];

/** Zu welchem Ding eine Aktivität gehört: Beiträge und Beitritte zu Communities, sonst nach ihrem Ziel. @param {Aktivitaet} a */
export const aktDing = (a) =>
  a.kind === 1 || a.kind === 30000
    ? 'communities'
    : /** @type {Ding|''} */ (
        a.teile.map((t) => t.href?.match(/^\/(material|news|termine)\//)?.[1]).find(Boolean) || ''
      );

/** Initialen eines Namens für die Fläche ohne Bild. @param {string} n */
export const initialen = (n) =>
  String(n)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

/**
 * Das Band.
 * @param {NostrEvent[]} events  alles aus dem eventStore zur Abfrage der Aktivitäten
 * @param {Aktivitaet[]} liste  Aktivitäten, neueste zuerst
 * @param {Set<string>} communities  bekannte Community-Schlüssel
 * @param {(hex: string) => { name: string, bild: string } | null} wer  bekanntes Profil, sonst null
 * @param {number} [jetzt] Sekunden
 * @returns {(Karte|Blase)[]}
 */
export function pulsBand(events, liste, communities, wer, jetzt = Date.now() / 1000) {
  const von = (/** @type {number} */ k) => events.filter((e) => e.kind === k);
  /** @param {Ding} ding @param {Partial<Karte> & { id: string, titel: string, href: string }} k @returns {Karte} */
  const karte = (ding, k) => ({
    art: 'karte',
    ding,
    kopf: '',
    kurz: '',
    bild: '',
    marke: '',
    rund: false,
    ...k
  });

  /** @type {Record<Ding, Karte[]>} */
  const kreise = {
    material: von(30142)
      .map((ev) => ({ ev, m: materialAus(ev) }))
      .sort((a, b) => b.m.datum - a.m.datum)
      .slice(0, 3)
      .map(({ ev, m }) =>
        karte('material', {
          id: ev.id,
          titel: m.titel,
          kurz: m.beschreibung,
          bild: m.bild,
          href: `/material/${naddrFuer(ev)}`
        })
      ),
    termine: von(31923)
      .map((ev) => ({ ev, t: evToTermin(ev) }))
      .filter((x) => x.t.titel && x.t.start && x.t.start >= jetzt - 86400)
      .sort((a, b) => a.t.start - b.t.start)
      .slice(0, 3)
      .map(({ ev, t }) =>
        karte('termine', {
          id: ev.id,
          titel: t.titel,
          kurz: t.ort,
          bild: t.bild,
          marke: new Date(t.start * 1000).toLocaleDateString('de-DE', {
            day: 'numeric',
            month: 'numeric'
          }),
          href: `/termine/${t.naddr}`
        })
      ),
    news: von(30023)
      .filter((ev) => tagWert(ev, 'title'))
      .sort((a, b) => newsZeit(b) - newsZeit(a))
      .slice(0, 3)
      .map((ev) =>
        karte('news', {
          id: ev.id,
          titel: tagWert(ev, 'title'),
          kurz: tagWert(ev, 'summary'),
          bild: sichereUrl(tagWert(ev, 'image')),
          href: `/news/${naddrFuer(ev)}`
        })
      ),
    communities: [...new Set(liste.flatMap((a) => a.communities))]
      .map((h) => ({ h, p: wer(h) }))
      .filter((x) => x.p)
      .slice(0, 3)
      .map(({ h, p }) =>
        karte('communities', {
          id: 'c:' + h,
          titel: /** @type {{ name: string }} */ (p).name,
          bild: /** @type {{ bild: string }} */ (p).bild,
          rund: true,
          href: `/communities/${npubFuer(h)}`
        })
      ),
    // Personen zeigen, was sie zuletzt getan haben
    personen: [
      ...new Map(liste.filter((a) => !communities.has(a.pk)).map((a) => [a.pk, a])).values()
    ]
      .toSorted((a, b) => b.zeit - a.zeit)
      .map((a) => ({ a, p: wer(a.pk) }))
      .filter((x) => x.p)
      .slice(0, 3)
      .map(({ a, p }) =>
        karte('personen', {
          id: 'p:' + a.pk,
          titel: /** @type {{ name: string }} */ (p).name,
          bild: /** @type {{ bild: string }} */ (p).bild,
          rund: true,
          akt: a,
          href: `/personen/${npubFuer(a.pk)}`
        })
      )
  };

  const reihen = PULS.map((p) => {
    // Sprechblasen: keine bloßen Veröffentlichungen (die zeigen schon die Karten), Kommentare und Beiträge zuerst
    const blasen =
      p.ding === 'personen'
        ? []
        : liste
            .filter((a) => !INHALT.includes(a.kind) && aktDing(a) === p.ding)
            .toSorted(
              (a, b) =>
                Number([1111, 1].includes(b.kind)) - Number([1111, 1].includes(a.kind)) ||
                b.zeit - a.zeit
            )
            .slice(0, 2)
            .map(
              (a) =>
                /** @type {Blase} */ ({
                  art: 'blase',
                  id: a.id,
                  ding: p.ding,
                  kopf: ART[a.kind] || 'Aktivität',
                  akt: a
                })
            );
    return [...kreise[p.ding].map((k) => ({ ...k, kopf: p.kopf })), ...blasen];
  });
  // reihum: erst je Ding die erste Karte, dann die zweite, damit die Farben wechseln
  /** @type {(Karte|Blase)[]} */
  const band = [];
  for (let i = 0; reihen.some((r) => r[i]); i++) for (const r of reihen) if (r[i]) band.push(r[i]);
  return band;
}
