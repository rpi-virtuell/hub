import { describe, expect, it } from 'vitest';
import { CO_SCHLUESSEL, PERSONEN_LISTE } from '$lib/config/quellen.js';
import { KAL_QUELLEN } from '$lib/config/quellen.js';
import { HUB_KONTO, LABEL_NS } from '$lib/communities/art.js';
import {
  aehnlich,
  appPfad,
  blattListe,
  blattVon,
  bzBauen,
  communityWahl,
  name,
  nachbarn,
  passt,
  personenAus,
  profilFehlend,
  punkte,
  quellenAus,
  satz,
  sichtbar,
  sucheFilter,
  sucheLeseFilter,
  treffer,
  matFiltern
} from '../gefuege.js';

const hx = (/** @type {string} */ c) => c.repeat(64);
const A = hx('a');
const B = hx('b');
const C = CO_SCHLUESSEL[0].hex;
const C2 = CO_SCHLUESSEL[1].hex;
let n = 0;
/** @returns {any} */
const ev = (
  /** @type {number} */ kind,
  /** @type {string} */ pubkey,
  /** @type {string[][]} */ tags = [],
  extra = {}
) => ({
  id: (++n).toString(16).padStart(64, '0'),
  kind,
  pubkey,
  created_at: 1000 + n,
  content: '',
  sig: '',
  tags,
  ...extra
});
const profil = (/** @type {string} */ pk, /** @type {string} */ name, bild = '') => ({
  pk,
  npub: '',
  name,
  about: '',
  bild,
  web: '',
  nip05: '',
  bot: false
});

describe('bzBauen', () => {
  it('Material: Kante zu Autor und zu jeder bekannten Community aus h', () => {
    const m = ev(30142, A, [
      ['d', 'm1'],
      ['h', C],
      ['h', hx('f')]
    ]);
    const g = bzBauen({ materialien: [m], communities: [C] });
    const id = `m:30142:${A}:m1`;
    expect([...(g.kanten.get(id) || [])].sort()).toEqual([`c:${C}`, `p:${A}`].sort());
    expect(g.ents.has(`c:${hx('f')}`)).toBe(false);
  });

  it('je Adresse gilt das neueste Event, Ungültiges ergibt nichts', () => {
    const alt = ev(
      30023,
      A,
      [
        ['d', 'x'],
        ['title', 'alt']
      ],
      { created_at: 1 }
    );
    const neu = ev(
      30023,
      A,
      [
        ['d', 'x'],
        ['title', 'neu']
      ],
      { created_at: 2 }
    );
    const kaputt = ev(30142, 'zz', [['d', 'y']]);
    const ohneD = ev(30142, A, []);
    const g = bzBauen({ beitraege: [neu, alt], materialien: [kaputt, ohneD] });
    expect(g.ents.get(`m:30023:${A}:x`)?.ev?.created_at).toBe(2);
    expect([...g.ents.keys()].filter((k) => k.startsWith('m:'))).toHaveLength(1);
  });

  it('Community-Schlüssel sind nie Personen', () => {
    const m = ev(30142, C, [['d', 'z']]);
    const g = bzBauen({ materialien: [m], communities: [C] });
    expect(g.ents.has(`p:${C}`)).toBe(false);
    expect(g.kanten.get(`m:30142:${C}:z`)?.has(`c:${C}`)).toBe(true);
  });

  it('Termin: p-Tags sind Personen, Zeitraum aus 31922-Tagen', () => {
    const t = ev(31922, A, [
      ['d', 't'],
      ['start', '2026-12-24'],
      ['p', B]
    ]);
    const g = bzBauen({ termine: [t] });
    const e = g.ents.get(`e:31922:${A}:t`);
    expect(e?.start).toBe(Date.UTC(2026, 11, 24) / 1000);
    expect(e?.ende).toBe(Date.UTC(2026, 11, 25) / 1000);
    expect(g.kanten.get(`e:31922:${A}:t`)?.has(`p:${B}`)).toBe(true);
  });

  it('Mitgliedschaft nur zu bekannten Communities', () => {
    const l = ev(30000, A, [
      ['d', 'communities'],
      ['p', C],
      ['p', hx('e')]
    ]);
    const g = bzBauen({ mitgliedschaften: [l], communities: [C] });
    expect([...(g.kanten.get(`p:${A}`) || [])]).toEqual([`c:${C}`]);
  });

  it('Repost verbindet das Ziel mit den Communities aus h', () => {
    const m = ev(30142, A, [['d', 'm']]);
    const r = ev(16, B, [
      ['a', `30142:${A}:m`],
      ['h', C2]
    ]);
    const g = bzBauen({ materialien: [m], reposts: [r], communities: [C2] });
    expect(g.kanten.get(`m:30142:${A}:m`)?.has(`c:${C2}`)).toBe(true);
    expect(g.ents.has(`p:${B}`)).toBe(false);
  });

  it('Zusagen nur accepted/tentative, Reaktionen außer „-“', () => {
    const t = ev(31923, A, [
      ['d', 't'],
      ['start', '10']
    ]);
    const ja = ev(31925, B, [
      ['d', 'z1'],
      ['a', `31923:${A}:t`],
      ['status', 'accepted']
    ]);
    const nein = ev(31925, hx('c'), [
      ['d', 'z2'],
      ['a', `31923:${A}:t`],
      ['status', 'declined']
    ]);
    const plus = ev(7, hx('d'), [['e', t.id]], { content: '+' });
    const minus = ev(7, hx('e'), [['e', t.id]], { content: '-' });
    const g = bzBauen({ termine: [t], zusagen: [ja, nein], reaktionen: [plus, minus] });
    const nb = [...(g.kanten.get(`e:31923:${A}:t`) || [])].sort();
    expect(nb).toEqual([`p:${A}`, `p:${B}`, `p:${hx('d')}`].sort());
  });
});

describe('Quellen und Abfrage', () => {
  it('eine Abfrage mit allen Filtern; Lesefilter ohne Grenzen', () => {
    expect(sucheFilter().length).toBeGreaterThan(5);
    for (const f of sucheLeseFilter()) {
      expect(f).not.toHaveProperty('limit');
      expect(f).not.toHaveProperty('since');
    }
  });

  it('quellenAus: Personen-Liste nur von erlaubten Autoren, die neueste', () => {
    const fremd = ev(30000, A, [
      ['d', PERSONEN_LISTE.d],
      ['p', hx('1')]
    ]);
    const alt = ev(
      30000,
      PERSONEN_LISTE.autoren[0],
      [
        ['d', PERSONEN_LISTE.d],
        ['p', hx('2')]
      ],
      { created_at: 1 }
    );
    const neu = ev(
      30000,
      PERSONEN_LISTE.autoren[1],
      [
        ['d', PERSONEN_LISTE.d],
        ['p', hx('3')],
        ['p', hx('3')]
      ],
      { created_at: 5000 }
    );
    const k = ev(10222, B);
    const ohneLabel = ev(10222, hx('4')); // Einzelkonto mit Definition, vom Hub nicht eingeordnet
    const label = ev(1985, HUB_KONTO, [
      ['L', LABEL_NS],
      ['l', 'thema', LABEL_NS],
      ['p', B]
    ]);
    const q = quellenAus([fremd, alt, neu, k, ohneLabel, label]);
    expect(q.personenListe).toEqual([hx('3')]);
    expect(q.communities).toContain(B);
    expect(q.communities).toContain(C);
    expect(q.communities).not.toContain(hx('4'));
  });

  it('profilFehlend: ohne vorhandene, höchstens 150', () => {
    const zusagen = Array.from({ length: 200 }, (_, i) =>
      ev(31925, i.toString(16).padStart(64, '0'), [['d', 'x']])
    );
    const f = profilFehlend({ communities: [C], zusagen }, new Set([C]));
    expect(f).toHaveLength(150);
    expect(f).not.toContain(C);
  });
});

describe('Sichtbarkeit, Rangfolge, Blätter', () => {
  const m1 = ev(30142, A, [
    ['d', 'm1'],
    ['name', 'Adventskalender'],
    ['h', C]
  ]);
  const m2 = ev(30142, B, [
    ['d', 'm2'],
    ['name', 'Friedenstaube'],
    ['keywords', 'Advent']
  ]);
  const m3 = ev(
    30142,
    hx('8'),
    [
      ['d', 'm3'],
      ['name', 'Neu ohne Bezug']
    ],
    { created_at: 99999 }
  );
  const b1 = ev(30023, hx('9'), [
    ['d', 'b'],
    ['title', 'Ohne Bezug']
  ]);
  const alt = ev(31923, A, [
    ['d', 'alt'],
    ['start', '100'],
    ['end', '200']
  ]);
  const bald = ev(31923, A, [
    ['d', 'bald'],
    ['start', '100000']
  ]);
  const g = bzBauen({
    materialien: [m1, m2, m3],
    beitraege: [b1],
    termine: [alt, bald],
    communities: [C, C2],
    mitgliedschaften: [
      ev(30000, B, [
        ['d', 'communities'],
        ['p', C],
        ['p', C2]
      ])
    ]
  });
  const k = {
    g,
    profile: new Map([
      [A, profil(A, 'Anna')],
      [B, profil(B, 'Bert', 'https://x/b.png')]
    ]),
    personenListe: new Set(),
    jetzt: 100000
  };
  const ent = (/** @type {string} */ id) => /** @type {any} */ (g.ents.get(id));

  it('Personen nur mit Profilname und Kante, Termine bis einen Tag nach dem Ende, Beiträge nur mit Bezug', () => {
    expect(sichtbar(k, ent(`p:${A}`))).toBe(true);
    expect(sichtbar(k, ent(`p:${hx('9')}`))).toBe(false);
    expect(sichtbar(k, ent(`e:31923:${A}:alt`))).toBe(false);
    expect(sichtbar(k, ent(`e:31923:${A}:bald`))).toBe(true);
    expect(sichtbar(k, ent(`m:30023:${hx('9')}:b`))).toBe(false);
    expect(sichtbar({ ...k, personenListe: new Set([hx('9')]) }, ent(`m:30023:${hx('9')}:b`))).toBe(
      true
    );
    expect(sichtbar(k, ent(`c:${C2}`))).toBe(true);
  });

  it('Punkte: Person 3 je Community, Bild 2; Community = Zahl der Personen', () => {
    expect(punkte(g, `p:${B}`, k.profile)).toBe(3 * 2 + 1 + 2);
    expect(punkte(g, `c:${C}`)).toBe(1);
    expect(punkte(g, `m:30142:${A}:m1`)).toBe(0);
  });

  it('Blätter: Beiträge unter News, Material mit Community-Bezug zuerst', () => {
    expect(blattVon(ent(`m:30023:${hx('9')}:b`))).toBe('news');
    const l = blattListe(k, 'material', {});
    expect(l.art).toBe('start');
    // beide mit Bezug (B ist Mitglied), darin das neuere zuerst; ohne Bezug zuletzt, auch wenn neuer
    expect(l.zeilen.map((z) => z.e.id)).toEqual([
      `m:30142:${B}:m2`,
      `m:30142:${A}:m1`,
      `m:30142:${hx('8')}:m3`
    ]);
  });

  it('Suchwort: jedes Wort im Suchtext, bei Material auch Schlagworte', () => {
    expect(passt(k, ent(`m:30142:${B}:m2`), 'advent')).toBe(true);
    expect(passt(k, ent(`m:30142:${B}:m2`), 'advent ostern')).toBe(false);
    const l = blattListe(k, 'material', { q: 'advent' });
    expect(l.art).toBe('treffer');
    expect(l.zeilen).toHaveLength(2);
    expect(treffer(k, 'advent')[0].id).toBe(`m:30142:${A}:m1`);
  });

  it('Wortsuche: Fund des Relays passt immer, weniger passende stehen hinten', () => {
    const m3 = `m:30142:${hx('8')}:m3`;
    const fund = { q: 'ostern', ids: new Set([m3]), voll: false, rest: null, restLauf: false };
    expect(passt(k, ent(m3), 'ostern')).toBe(false);
    expect(passt({ ...k, fund }, ent(m3), 'ostern')).toBe(true);
    expect(passt({ ...k, fund }, ent(m3), 'pfingsten')).toBe(false);
    const ids = new Set([m3, `m:30142:${A}:m1`]);
    const kr = { ...k, fund: { ...fund, q: 'advent', ids, rest: new Set([m3]) } };
    expect(treffer(kr, 'advent').at(-1)?.id).toBe(m3);
  });

  it('Auswahl: fremde Blätter zeigen Nachbarn, das eigene direkt und ähnlich Verbundene', () => {
    const wahl = ent(`c:${C}`);
    expect(blattListe(k, 'person', { wahl }).zeilen.map((z) => z.e.id)).toEqual([`p:${B}`]);
    const eigen = blattListe(k, 'community', { wahl });
    expect(eigen.art).toBe('aehnlich');
    expect(eigen.zeilen).toEqual([{ e: ent(`c:${C2}`), note: '1 gemeinsam' }]);
    expect(aehnlich(g, `c:${C}`, 'community')).toEqual([[`c:${C2}`, 1]]);
    expect(nachbarn(g, `c:${C}`, 'material').map((e) => e.id)).toEqual([`m:30142:${A}:m1`]);
  });

  it('Satz und Name', () => {
    expect(satz(k, ent(`m:30142:${A}:m1`))).toBe(
      `Veröffentlicht von Anna · in ${CO_SCHLUESSEL[0].name}`
    );
    expect(name(k, ent(`c:${C2}`))).toBe(CO_SCHLUESSEL[1].name);
  });

  it('Ansehen führt auf die Seite dieser App', () => {
    expect(appPfad(ent(`p:${A}`))).toMatch(/^\/personen\/npub1/);
    expect(appPfad(ent(`c:${C}`))).toBe(`/communities/${CO_SCHLUESSEL[0].npub}`);
    expect(appPfad(ent(`m:30142:${A}:m1`))).toMatch(/^\/material\/naddr1/);
    expect(appPfad(ent(`m:30023:${hx('9')}:b`))).toMatch(/^\/news\/naddr1/);
    expect(appPfad(ent(`e:31923:${A}:bald`))).toMatch(/^\/termine\/naddr1/);
  });
});

describe('Personen aus dem Gefüge', () => {
  const R = hx('7');
  const mitglied = (/** @type {string} */ pk, /** @type {string[]} */ cs) =>
    ev(30000, pk, [['d', 'communities'], ...cs.map((c) => ['p', c])]);
  const g = bzBauen({
    materialien: [
      ev(30142, A, [
        ['d', 'm'],
        ['name', 'M']
      ])
    ],
    communities: [C, C2],
    mitgliedschaften: [mitglied(B, [C, C2]), mitglied(R, [C]), mitglied(hx('6'), [C])]
  });
  const k = {
    g,
    profile: new Map([
      [A, profil(A, 'Anna')],
      [B, profil(B, 'Bert')],
      [R, { ...profil(R, 'Robo'), bot: true }]
    ]),
    personenListe: new Set(),
    jetzt: 0
  };

  it('nur sichtbare Menschen ohne automatische Konten, nach Punkten; Communities aus den Kanten', () => {
    const l = personenAus(k);
    expect(l.map((x) => x.p.name)).toEqual(['Bert', 'Anna']);
    expect(l[0].comms.map((c) => c.pk).toSorted()).toEqual([C, C2].toSorted());
    expect(l[1].comms).toEqual([]);
  });

  it('Community-Auswahl zählt die Personen je Community', () => {
    expect(communityWahl(k, personenAus(k)).map((x) => x[2])).toEqual([1, 1]);
  });
});

describe('Abfrage wie im Prototyp', () => {
  it('bildung-kirchen.de nur mit eigener Grenze 50, nicht in der großen Kalendergruppe', () => {
    const bk = KAL_QUELLEN.find((q) => q.name === 'bildung-kirchen.de')?.hex;
    const mit = sucheFilter(0).filter(
      (f) => f.kinds?.includes(31923) && f.authors?.includes(/** @type {string} */ (bk))
    );
    expect(mit).toEqual([expect.objectContaining({ authors: [bk], limit: 50 })]);
  });
});

describe('matFiltern', () => {
  const mat = (
    /** @type {string} */ d,
    /** @type {string} */ stufe,
    /** @type {string} */ art
  ) => ({
    e: /** @type {any} */ ({
      id: d,
      typ: 'material',
      pk: A,
      ev: ev(30142, A, [
        ['d', d],
        ['educationalLevel:id', 'https://x/' + stufe],
        ['educationalLevel:prefLabel:de', stufe],
        ['learningResourceType:id', 'https://x/' + art],
        ['learningResourceType:prefLabel:de', art]
      ])
    })
  });
  const z = [mat('1', 'Primar', 'Bild'), mat('2', 'Primar', 'Text'), mat('3', 'Sek I', 'Text')];

  it('zählt Werte, filtert nach Stufe und Art', () => {
    const r = matFiltern(z, { stufen: 'Primar', arten: 'Text' });
    expect(r.wahl.stufen).toEqual([
      ['Primar', 2],
      ['Sek I', 1]
    ]);
    expect(r.zeilen.map((x) => x.e.id)).toEqual(['2']);
    expect(r.alle).toBe(3);
  });

  it('ein unbekannter Wert gilt nicht', () => {
    const r = matFiltern(z, { stufen: 'Hochschule', arten: '' });
    expect(r.gilt.stufen).toBe('');
    expect(r.zeilen).toHaveLength(3);
  });
});
