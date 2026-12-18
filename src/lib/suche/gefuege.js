// Beziehungsgefüge der vernetzten Suche (docs/daten.md „Beziehungsgefüge“, „Verbraucher: Ökosystem“;
// index.html: bzLaden, bzBauen, bzPunkte, ozSichtbar, ozListeTyp, ozAehnlich, ozPasst, ozSatz). Alles rein, ohne Netz.
import { CO_SCHLUESSEL, FO_HEX, KAL_QUELLEN, PERSONEN_LISTE } from '$lib/config/quellen.js';
import { aTagLesen, naddrFuer, npubFuer, repostZiel } from '$lib/helpers/adresse.js';
import { materialAus } from '$lib/helpers/amb.js';
import { kalenderFilter } from '$lib/termine/kalender.js';
import { istHex64, tagWert, tagWerte, zeitWert } from '$lib/helpers/tags.js';
import { unique } from '$lib/helpers/unique.js';
import { labelFilter, labelLesen } from '$lib/communities/art.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {import('nostr-tools').Filter} Filter
 * @typedef {import('$lib/helpers/profil.js').Profil} Profil
 * @typedef {'person'|'community'|'material'|'event'} Typ
 * @typedef {'material'|'event'|'news'|'community'|'person'} Blatt
 * @typedef {{ id: string, typ: Typ, pk: string, ev?: NostrEvent, start?: number, ende?: number }} Ent
 * @typedef {{ ents: Map<string, Ent>, kanten: Map<string, Set<string>> }} Gefuege
 * @typedef {{
 *   materialien?: NostrEvent[], beitraege?: NostrEvent[], termine?: NostrEvent[], reposts?: NostrEvent[],
 *   mitgliedschaften?: NostrEvent[], zusagen?: NostrEvent[], reaktionen?: NostrEvent[],
 *   personenListe?: string[], communities?: string[]
 * }} Quellen
 * @typedef {{ g: Gefuege, profile: Map<string, Profil>, personenListe: Set<string>, jetzt: number,
 *   fund?: import('./wortsuche.js').Fund | null }} Kontext
 */

const INHALT = [30142, 30023, 31922, 31923];
const HUB = CO_SCHLUESSEL.map((c) => c.hex);

/** Die fünf Blätter im Uhrzeigersinn, Material oben (ADR-0019, ADR-0020). @type {Blatt[]} */
export const BLAETTER = ['material', 'event', 'news', 'community', 'person'];
/** Blatt → Ding der Gestaltung (tokens.css). */
export const BLATT_DING = /** @type {const} */ ({
  material: 'material',
  event: 'termine',
  news: 'news',
  community: 'communities',
  person: 'personen'
});
export const BLATT_NAME = {
  material: 'Material',
  event: 'Termine',
  news: 'News',
  community: 'Communities',
  person: 'Personen'
};
const EINZAHL = { person: 'Person', event: 'Termin', community: 'Community', material: 'Material' };
const MEHRZAHL = {
  person: 'Personen',
  event: 'Termine',
  community: 'Communities',
  material: 'Materialien'
};

/**
 * Die eine Abfrage der Ansicht (ladeAnsicht): die Abfragen, aus deren Caches der Prototyp das Gefüge baut
 * (ozQuellenLaden: mpLaden, ocLaden, kalLaden, peLaden, bzLaden, coLaden je Hub-Community), mit deren Grenzen.
 * @param {number} [jetzt] Sekunden
 * @returns {Filter[]}
 */
export function sucheFilter(jetzt = Math.floor(Date.now() / 1000)) {
  const kal = KAL_QUELLEN.map((q) => q.hex);
  return [
    { kinds: [30142], limit: 500 },
    { kinds: [30023], authors: [FO_HEX], '#l': ['seite'], limit: 40 },
    { kinds: [30023], authors: [FO_HEX], limit: 40 },
    { kinds: [31923], authors: [FO_HEX], limit: 200 },
    ...kalenderFilter(jetzt),
    ...CO_SCHLUESSEL.filter((c) => !c.eigene).flatMap((c) => [
      { kinds: INHALT, '#h': [c.hex], limit: 150 },
      { kinds: [6, 16], '#h': [c.hex], limit: 150 }
    ]),
    { kinds: [30000], authors: PERSONEN_LISTE.autoren, '#d': [PERSONEN_LISTE.d], limit: 2 },
    { kinds: [30000], '#d': ['communities'], limit: 300 },
    { kinds: [10222], limit: 60 },
    { kinds: [0], authors: unique([...HUB, ...kal]).slice(0, 60), limit: 60 },
    { kinds: [31925], limit: 200 },
    { kinds: [7], '#k': INHALT.map(String), limit: 200 },
    ...labelFilter()
  ];
}

/** Dieselben Filter ohne Grenzen, zum Lesen aus dem eventStore (was andere Ansichten schon geholt haben, zählt mit). */
export const sucheLeseFilter = () =>
  sucheFilter().map(({ limit: _l, since: _s, ...f }) => /** @type {Filter} */ (f));

/** Je Adresse `kind:pubkey:d` das neueste Event; fremde Schlüssel fallen heraus. @param {NostrEvent[]} liste */
function neueste(liste) {
  /** @type {Map<string, NostrEvent>} */
  const neu = new Map();
  for (const ev of liste) {
    if (!ev || !istHex64(ev.pubkey)) continue;
    const k = ev.kind + ':' + ev.pubkey + ':' + tagWert(ev, 'd');
    const alt = neu.get(k);
    if (!alt || ev.created_at > alt.created_at) neu.set(k, ev);
  }
  return [...neu.values()];
}

/**
 * Events der Ansicht als Quellen für bzBauen. Personen-Liste: die neueste von einem der beiden erlaubten Autoren.
 * Communities (cyMitArt): die Hub-Schlüssel und Autoren einer Definition (10222), die das Hub-Konto eingeordnet hat.
 * @param {NostrEvent[]} events
 * @returns {Quellen}
 */
export function quellenAus(events) {
  /** @param {number[]} kinds */
  const art = (kinds) => events.filter((e) => kinds.includes(e.kind));
  const listen = events.filter(
    (e) =>
      e.kind === 30000 &&
      tagWert(e, 'd') === PERSONEN_LISTE.d &&
      PERSONEN_LISTE.autoren.includes(e.pubkey)
  );
  const liste = listen.toSorted((a, b) => b.created_at - a.created_at)[0];
  const label = labelLesen(art([1985]));
  return {
    materialien: art([30142]),
    beitraege: art([30023]),
    termine: art([31922, 31923]),
    reposts: art([6, 16]),
    mitgliedschaften: events.filter((e) => e.kind === 30000 && tagWert(e, 'd') === 'communities'),
    zusagen: art([31925]),
    reaktionen: art([7]),
    personenListe: liste ? unique(tagWerte(liste, 'p').filter(istHex64)) : [],
    communities: unique([
      ...HUB,
      ...art([10222])
        .map((e) => e.pubkey)
        .filter((h) => label.get(h)?.length)
    ]).filter(istHex64)
  };
}

/**
 * Schlüssel für die eine abhängige Profilabfrage: Community-Konten, Personen der Liste, Absender von
 * Mitgliedslisten mit bekannter Community, von Zusagen und Reaktionen; ohne vorhandenes Profil, höchstens 150.
 * @param {Quellen} q
 * @param {Set<string>} habe
 */
export function profilFehlend(q, habe) {
  const comm = new Set(q.communities);
  return unique([
    ...(q.communities || []),
    ...(q.personenListe || []),
    ...(q.mitgliedschaften || [])
      .filter((ev) => tagWerte(ev, 'p').some((h) => comm.has(h)))
      .map((ev) => ev.pubkey),
    ...(q.zusagen || []).map((ev) => ev.pubkey),
    ...(q.reaktionen || []).map((ev) => ev.pubkey)
  ])
    .filter((pk) => istHex64(pk) && !habe.has(pk))
    .slice(0, 150);
}

/** @param {Map<string, Set<string>>} kanten @param {string|null} a @param {string|null} b */
function verbinde(kanten, a, b) {
  if (!a || !b || a === b) return;
  if (!kanten.has(a)) kanten.set(a, new Set());
  if (!kanten.has(b)) kanten.set(b, new Set());
  kanten.get(a)?.add(b);
  kanten.get(b)?.add(a);
}

/** Zeitraum eines Termins in Sekunden; 31922 aus Tagen (Ende ist der Beginn des Folgetags). @param {NostrEvent} ev */
export function terminZeitraum(ev) {
  if (ev.kind === 31922) {
    /** @param {string} t */
    const tag = (t) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || '');
      return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 1000 : 0;
    };
    const start = tag(tagWert(ev, 'start'));
    const ende = tag(tagWert(ev, 'end'));
    return { start, ende: (ende >= start && ende ? ende : start) + 86400 };
  }
  const start = zeitWert(tagWert(ev, 'start'));
  const ende = zeitWert(tagWert(ev, 'end'));
  return { start, ende: ende >= start && ende ? ende : start };
}

/**
 * Entitäten und ungerichtete Kanten (Kantenregeln in docs/daten.md). Je Adresse gilt das neueste created_at;
 * Schlüssel ohne 64 Hex ergeben nichts; Community-Schlüssel sind nie Personen.
 * @param {Quellen} q
 * @returns {Gefuege}
 */
export function bzBauen(q) {
  /** @type {Map<string, Ent>} */
  const ents = new Map();
  /** @type {Map<string, Set<string>>} */
  const kanten = new Map();
  const adr = new Map();
  const byId = new Map();
  const comm = new Set((q.communities || []).filter(istHex64));
  /** @param {string} id @param {Typ} typ @param {string} pk @param {Partial<Ent>} [extra] */
  const nimm = (id, typ, pk, extra) => {
    if (!ents.has(id)) ents.set(id, { id, typ, pk, ...extra });
    return id;
  };
  /** @param {string} pk */
  const community = (pk) => (comm.has(pk) ? nimm('c:' + pk, 'community', pk) : null);
  /** @param {string} pk */
  const person = (pk) =>
    !istHex64(pk) ? null : comm.has(pk) ? community(pk) : nimm('p:' + pk, 'person', pk);

  comm.forEach(community);
  (q.personenListe || []).forEach(person);
  for (const ev of neueste([
    ...(q.materialien || []),
    ...(q.beitraege || []),
    ...(q.termine || [])
  ])) {
    const d = tagWert(ev, 'd');
    if (!d || !INHALT.includes(ev.kind)) continue;
    const stoff = ev.kind === 30142 || ev.kind === 30023;
    const a = ev.kind + ':' + ev.pubkey + ':' + d;
    const id = stoff
      ? nimm('m:' + a, 'material', ev.pubkey, { ev })
      : nimm('e:' + a, 'event', ev.pubkey, { ev, ...terminZeitraum(ev) });
    adr.set(a, id);
    if (istHex64(ev.id)) byId.set(ev.id, id);
    verbinde(kanten, id, person(ev.pubkey));
    tagWerte(ev, 'h').forEach((h) => verbinde(kanten, id, community(h)));
    if (!stoff) tagWerte(ev, 'p').forEach((p) => verbinde(kanten, id, person(p)));
  }
  for (const ev of neueste(
    (q.mitgliedschaften || []).filter((e) => e.kind === 30000 && tagWert(e, 'd') === 'communities')
  )) {
    const ziele = tagWerte(ev, 'p').filter((h) => comm.has(h));
    const von = ziele.length ? person(ev.pubkey) : null;
    ziele.forEach((c) => verbinde(kanten, von, community(c)));
  }
  /** erster gültiger a-Tag, sonst erster e-Tag auf ein bekanntes Event @param {NostrEvent} ev */
  const ziel = (ev) => {
    const a = tagWerte(ev, 'a').map(aTagLesen).find(Boolean);
    if (a && adr.has(a.kind + ':' + a.pk + ':' + a.d))
      return adr.get(a.kind + ':' + a.pk + ':' + a.d);
    const e = tagWerte(ev, 'e').find((i) => istHex64(i) && byId.has(i));
    return e ? byId.get(e) : null;
  };
  for (const r of q.reposts || []) {
    if (!r || ![6, 16].includes(r.kind)) continue;
    const z = repostZiel(r);
    const id = z && (z.id ? byId.get(z.id) : adr.get(z.adr));
    if (id) tagWerte(r, 'h').forEach((h) => verbinde(kanten, id, community(h)));
  }
  for (const ev of neueste((q.zusagen || []).filter((e) => e.kind === 31925))) {
    if (!['accepted', 'tentative'].includes(tagWert(ev, 'status'))) continue;
    verbinde(kanten, ziel(ev), person(ev.pubkey));
  }
  for (const ev of q.reaktionen || []) {
    if (!ev || ev.kind !== 7 || ev.content === '-' || !istHex64(ev.pubkey)) continue;
    verbinde(kanten, ziel(ev), person(ev.pubkey));
  }
  return { ents, kanten };
}

/** @type {Set<string>} */
const LEER = new Set();
/** @param {Gefuege} g @param {string} id */
const kantenVon = (g, id) => g.kanten.get(id) || LEER;

/** Nachbarn einer Entität, nur vom Typ `typ` (ohne: alle). @param {Gefuege} g @param {string} id @param {Typ} [typ] */
export const nachbarn = (g, id, typ) =>
  [...kantenVon(g, id)]
    .map((i) => g.ents.get(i))
    .filter((e) => !!e && (!typ || e.typ === typ))
    .map((e) => /** @type {Ent} */ (e));

/**
 * Gewicht für die Reihenfolge: Person 3 je Community, Materialien bis 5, Termine bis 4, 2 mit Profilbild;
 * Community = Zahl der Personen; Inhalt 0.
 * @param {Gefuege} g @param {string} id @param {Map<string, Profil>} [profile]
 */
export function punkte(g, id, profile) {
  const e = g.ents.get(id);
  if (!e) return 0;
  const nb = nachbarn(g, id);
  /** @param {Typ} t */
  const zahl = (t) => nb.filter((n) => n.typ === t).length;
  if (e.typ === 'community') return zahl('person');
  if (e.typ !== 'person') return 0;
  return (
    3 * zahl('community') +
    Math.min(5, zahl('material')) +
    Math.min(4, zahl('event')) +
    (profile?.get(e.pk)?.bild ? 2 : 0)
  );
}

/** In welchem Blatt steht ein Eintrag? Beiträge (30023) unter News. @param {Ent} e @returns {Blatt} */
export const blattVon = (e) =>
  e.typ === 'material' ? (e.ev?.kind === 30023 ? 'news' : 'material') : e.typ;

/**
 * Sichtbarkeit (ozSichtbar): Personen nur mit Profilname und mindestens einer Kante, Communities immer,
 * Termine bis einen Tag nach dem Ende, Beiträge nur mit Community-Bezug oder Autor in der Personen-Liste.
 * @param {Kontext} k @param {Ent} e
 */
export function sichtbar(k, e) {
  if (e.typ === 'community') return true;
  if (e.typ === 'person') return !!k.profile.get(e.pk)?.name && kantenVon(k.g, e.id).size > 0;
  if (e.typ === 'event') return Math.max(e.start || 0, e.ende || 0) >= k.jetzt - 86400;
  if (e.ev?.kind !== 30023) return true;
  return (
    [...kantenVon(k.g, e.id), ...kantenVon(k.g, 'p:' + e.pk)].some((i) => i.startsWith('c:')) ||
    k.personenListe.has(e.pk)
  );
}

/** Anzeigename: Profilname, bei Communities sonst der Name aus der Schlüsselliste, sonst gekürzter npub. @param {Kontext} k @param {Ent} e */
export function name(k, e) {
  if (e.typ === 'person' || e.typ === 'community') {
    const p = k.profile.get(e.pk);
    if (p) return p.name;
    const c = CO_SCHLUESSEL.find((x) => x.hex === e.pk);
    return c ? c.name : npubFuer(e.pk).slice(0, 12) + '…';
  }
  const ev = /** @type {NostrEvent} */ (e.ev);
  if (ev.kind === 30142) return materialAus(ev).titel;
  return tagWert(ev, 'title') || tagWert(ev, 'name') || tagWert(ev, 'd');
}

/** Datum für die Reihenfolge der Inhalte. @param {Ent} e */
const datum = (e) =>
  e.typ === 'event'
    ? e.start || 0
    : !e.ev
      ? 0
      : e.ev.kind === 30142
        ? materialAus(e.ev).datum
        : zeitWert(tagWert(e.ev, 'published_at')) || e.ev.created_at;

/**
 * Personen und Communities nach Punkten, dann Name; Inhalte mit Community-Bezug zuerst, dann Datum
 * (Termine aufsteigend, sonst absteigend).
 * @param {Kontext} k @param {Ent[]} liste @param {Typ} typ
 */
export function sortiert(k, liste, typ) {
  if (typ === 'person' || typ === 'community')
    return liste
      .map((e) => /** @type {const} */ ([punkte(k.g, e.id, k.profile), name(k, e), e]))
      .sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1], 'de'))
      .map((x) => x[2]);
  /** @param {Ent} e */
  const bezug = (e) =>
    [...kantenVon(k.g, e.id), ...kantenVon(k.g, 'p:' + e.pk)].some((i) => i.startsWith('c:'))
      ? 1
      : 0;
  return liste
    .map((e) => /** @type {const} */ ([bezug(e), datum(e), e]))
    .sort((a, b) => b[0] - a[0] || (typ === 'event' ? a[1] - b[1] : b[1] - a[1]))
    .map((x) => x[2]);
}

/** Ähnliche desselben Typs über gemeinsame Nachbarn: [Kennung, Zahl], die meisten zuerst. @param {Gefuege} g @param {string} id @param {Typ} typ */
export function aehnlich(g, id, typ) {
  /** @type {Map<string, number>} */
  const zahl = new Map();
  for (const n of kantenVon(g, id))
    for (const x of kantenVon(g, n)) {
      if (x !== id && g.ents.get(x)?.typ === typ) zahl.set(x, (zahl.get(x) || 0) + 1);
    }
  return [...zahl].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** @type {WeakMap<NostrEvent, string>} */
const materialText = new WeakMap();
/** Suchtext: bei Materialien Titel, Beschreibung, Fach, Stufe, Art und Schlagworte, sonst der Name. @param {Kontext} k @param {Ent} e */
export function suchtext(k, e) {
  const ev = e.ev;
  if (!ev || ev.kind !== 30142) return name(k, e).toLowerCase();
  let t = materialText.get(ev);
  if (t === undefined) {
    const m = materialAus(ev);
    t = [
      m.titel,
      m.beschreibung,
      ...[...m.faecher, ...m.stufen, ...m.arten].map((w) => w.label),
      ...tagWerte(ev, 'keywords'),
      ...tagWerte(ev, 't'),
      ...tagWerte(ev, 'about:prefLabel:de')
    ]
      .join('\n')
      .toLowerCase();
    materialText.set(ev, t);
  }
  return t;
}

/**
 * Ab zwei Zeichen muss jedes Wort im Suchtext stehen; was das Relay zu genau diesem Wort gefunden hat, passt immer.
 * @param {Kontext} k @param {Ent} e @param {string} q klein und getrimmt
 */
export const passt = (k, e, q) =>
  q.length < 2 ||
  (k.fund?.q === q && k.fund.ids.has(e.id)) ||
  q.split(/\s+/).every((w) => suchtext(k, e).includes(w));

/**
 * Inhalt eines Blatts (ozListeTyp): ohne Auswahl alle sichtbaren Einträge (mit Suchwort nur Treffer), bei fremdem
 * Typ die Nachbarn der Auswahl, im Blatt des eigenen Typs erst die direkt, dann die ähnlich Verbundenen.
 * @param {Kontext} k @param {Blatt} blatt @param {{ wahl?: Ent|null, q?: string }} opts
 * @returns {{ art: 'start'|'treffer'|'nachbar'|'aehnlich', zeilen: { e: Ent, note?: string }[] }}
 */
export function blattListe(k, blatt, { wahl = null, q = '' }) {
  const typ = blatt === 'news' ? 'material' : blatt;
  /** @param {Ent} e */
  const hier = (e) => sichtbar(k, e) && blattVon(e) === blatt;
  if (!wahl) {
    const alle = [...k.g.ents.values()].filter((e) => e.typ === typ && hier(e) && passt(k, e, q));
    return {
      art: q.length < 2 ? 'start' : 'treffer',
      zeilen: sortiert(k, alle, typ).map((e) => ({ e }))
    };
  }
  const direkt = sortiert(k, nachbarn(k.g, wahl.id, typ).filter(hier), typ);
  if (wahl.typ !== typ) return { art: 'nachbar', zeilen: direkt.map((e) => ({ e })) };
  const schon = new Set(direkt.map((e) => e.id));
  return {
    art: 'aehnlich',
    zeilen: [
      ...direkt.map((e) => ({ e, note: 'direkt verbunden' })),
      ...aehnlich(k.g, wahl.id, typ)
        .filter(([id]) => !schon.has(id))
        .map(([id, n]) => ({ e: /** @type {Ent} */ (k.g.ents.get(id)), note: n + ' gemeinsam' }))
        .filter((x) => hier(x.e))
    ]
  };
}

/**
 * Treffer für die Eingabetaste: Wortanfang im Namen zuerst, dann Name, dann übriger Text; darin nach Zahl der Kanten.
 * @param {Kontext} k @param {string} q klein und getrimmt
 */
export function treffer(k, q) {
  if (q.length < 2) return [];
  const rest = k.fund?.q === q ? k.fund.rest : null; // weniger passende Materialien stehen hinten
  /** @param {Ent} e */
  const rang = (e) => {
    if (rest?.has(e.id)) return 3;
    const i = name(k, e).toLowerCase().indexOf(q);
    return i === 0 ? 0 : i > 0 ? 1 : 2;
  };
  return [...k.g.ents.values()]
    .filter((e) => sichtbar(k, e) && passt(k, e, q))
    .map((e) => /** @type {const} */ ([rang(e), kantenVon(k.g, e.id).size, e]))
    .sort((a, b) => a[0] - b[0] || b[1] - a[1])
    .map((x) => x[2]);
}

/** Zahl der sichtbaren Nachbarn je Typ als Satzteile („3 Communities“). @param {Kontext} k @param {Ent} e @param {boolean} [alle] auch Nullen */
export function zahlen(k, e, alle = false) {
  return /** @type {Typ[]} */ (['material', 'event', 'community', 'person'])
    .map((t) => {
      const n = nachbarn(k.g, e.id, t).filter((x) => sichtbar(k, x)).length;
      return n || alle ? `${n} ${n === 1 ? EINZAHL[t] : MEHRZAHL[t]}` : '';
    })
    .filter(Boolean);
}

/** Satz zu Material und Termin aus sichtbaren Kanten: wer veröffentlicht hat, in welchen Communities es liegt. @param {Kontext} k @param {Ent} e */
export function satz(k, e) {
  if (e.typ !== 'material' && e.typ !== 'event') return '';
  const von = k.g.ents.get('c:' + e.pk) || k.g.ents.get('p:' + e.pk);
  const teile = [];
  if (von && sichtbar(k, von)) teile.push('Veröffentlicht von ' + name(k, von));
  const co = sortiert(
    k,
    nachbarn(k.g, e.id, 'community').filter((c) => sichtbar(k, c) && c !== von),
    'community'
  );
  if (co.length)
    teile.push(
      (von?.typ === 'community' ? 'auch in ' : 'in ') +
        co
          .slice(0, 2)
          .map((c) => name(k, c))
          .join(', ') +
        (co.length > 2 ? ` und ${co.length - 2} weiteren` : '')
    );
  return teile.join(' · ');
}

/** Kurzangabe unter dem Namen. @param {Kontext} k @param {Ent} e */
export function kurzangabe(k, e) {
  /** @param {Typ} t */
  const nb = (t) => nachbarn(k.g, e.id, t).filter((x) => sichtbar(k, x)).length;
  if (e.typ === 'person')
    return nb('community') + (nb('community') === 1 ? ' Community' : ' Communities');
  if (e.typ === 'community')
    return nb('person') + (nb('person') === 1 ? ' Mitglied' : ' Mitglieder');
  if (e.typ === 'event')
    return e.start ? new Date(e.start * 1000).toLocaleDateString('de-DE') : 'Termin';
  const ev = /** @type {NostrEvent} */ (e.ev);
  return ev.kind === 30142 ? materialAus(ev).arten[0]?.label || 'Material' : 'Beitrag';
}

/**
 * Seite dieser App zum Eintrag (Detailrouten aus dem Entwurf, Abschnitt 6.4); '' ohne gültigen Schlüssel.
 * @param {Ent} e @returns {import('$app/types').Pathname | ''}
 */
export function appPfad(e) {
  if (e.typ === 'person' || e.typ === 'community') {
    const npub = npubFuer(e.pk);
    return npub ? `/${e.typ === 'person' ? 'personen' : 'communities'}/${npub}` : '';
  }
  const naddr = e.ev ? naddrFuer(e.ev) : '';
  if (!naddr) return '';
  return `/${e.typ === 'event' ? 'termine' : e.ev?.kind === 30023 ? 'news' : 'material'}/${naddr}`;
}

/** @param {Ent} e @param {'stufen'|'arten'} feld */
const matWerte = (e, feld) =>
  e.ev?.kind === 30142
    ? materialAus(e.ev)
        [feld].map((w) => w.label)
        .filter(Boolean)
    : [];

/**
 * Filter im Materialblatt (ozMatFiltern): Stufe und Art aus den Angaben der Materialien. Die Auswahlwerte kommen
 * aus der ungefilterten Liste (die zwölf häufigsten, dazu der gewählte); ein Wert, den die Liste nicht kennt, gilt nicht.
 * @template {{ e: Ent }} Z
 * @param {Z[]} zeilen @param {{ stufen: string, arten: string }} f
 */
export function matFiltern(zeilen, f) {
  const wahl = {
    stufen: /** @type {[string, number][]} */ ([]),
    arten: /** @type {[string, number][]} */ ([])
  };
  const gilt = { stufen: '', arten: '' };
  for (const k of /** @type {const} */ (['stufen', 'arten'])) {
    /** @type {Map<string, number>} */
    const z = new Map();
    for (const x of zeilen)
      for (const w of new Set(matWerte(x.e, k))) z.set(w, (z.get(w) || 0) + 1);
    if (z.has(f[k])) gilt[k] = f[k];
    wahl[k] = [...z]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de'))
      .filter((w, i) => i < 12 || w[0] === gilt[k]);
  }
  return {
    zeilen: zeilen.filter((x) =>
      /** @type {const} */ (['stufen', 'arten']).every(
        (k) => !gilt[k] || matWerte(x.e, k).includes(gilt[k])
      )
    ),
    wahl,
    gilt,
    alle: zeilen.length
  };
}

/** Konten, die das Team aus der Personen-Ansicht nimmt, weil sie nicht zu religionsbezogener Bildung gehören (Hex; ADR-0017). */
export const PERSONEN_AUS = /** @type {string[]} */ ([]);

/**
 * Alle Personen des Gefüges (peRender, ADR-0017): sichtbar (Profilname und mindestens eine Kante), nicht
 * ausgenommen, kein automatisches Konto; nach Punkten, dann Name. Je Person ihre Communities aus den Kanten.
 * @param {Kontext} k
 * @returns {{ e: Ent, p: Profil, comms: Ent[] }[]}
 */
export function personenAus(k) {
  const alle = [...k.g.ents.values()].filter(
    (e) => e.typ === 'person' && sichtbar(k, e) && !PERSONEN_AUS.includes(e.pk)
  );
  return sortiert(k, alle, 'person')
    .map((e) => ({ e, p: k.profile.get(e.pk), comms: nachbarn(k.g, e.id, 'community') }))
    .filter((x) => !!x.p && !x.p.bot)
    .map((x) => ({ ...x, p: /** @type {Profil} */ (x.p) }));
}

/**
 * Auswahl „Community“ über den Personen (cFilterListe): [Kennung, Name, Zahl], die meisten zuerst.
 * @param {Kontext} k @param {{ comms: Ent[] }[]} personen
 * @returns {[string, string, number][]}
 */
export function communityWahl(k, personen) {
  /** @type {Map<string, number>} */
  const zahl = new Map();
  personen.forEach((x) =>
    unique(x.comms.map((c) => c.id)).forEach((id) => zahl.set(id, (zahl.get(id) || 0) + 1))
  );
  return [...zahl]
    .map(
      ([id, z]) =>
        /** @type {[string, string, number]} */ ([
          id,
          name(k, /** @type {Ent} */ (k.g.ents.get(id))),
          z
        ])
    )
    .sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1], 'de'));
}
