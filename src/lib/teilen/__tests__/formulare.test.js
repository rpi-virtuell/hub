import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nostrToAmb } from 'amb-nostr-converter';
import { RELAYS } from '$lib/config/relays.js';

const ICH = 'a'.repeat(64);
const CO1 = 'b'.repeat(64);
const CO2 = 'c'.repeat(64);

/** @type {{ ok: number, von: number }[]} */
let antworten = [];
const senden = vi.fn(async (/** @type {any} */ v, /** @type {string[]} */ relays) => {
  const a = antworten.shift() ?? { ok: 1, von: relays.length };
  return { ...a, ev: { ...v, id: 'e'.repeat(64), pubkey: ICH, created_at: 1, sig: '' } };
});
vi.mock('$lib/stores/senden.js', async (orig) => ({
  .../** @type {any} */ (await orig()),
  senden
}));
vi.mock('$lib/stores/ich.svelte.js', () => ({
  ich: () => ({ hex: ICH, npub: '', kannSignieren: true, art: 'schluessel' }),
  signer: () => ({})
}));

const { teilenVorlage, zielRelays, veroeffentlichen, empfehlen, mitgliedIn, engagiert, suchform } =
  await import('../teilen.js');
const { terminPruefen, terminVorlage, leererTermin } = await import('$lib/termine/vorlage.js');
const { beitragVorlage, eindeutigerSlug, slugAus, beitragPruefen, leererBeitrag } =
  await import('$lib/news/vorlage.js');
const { materialVorlage, materialAmb, materialPruefen, leeresMaterial, materialFelderAus } =
  await import('$lib/material/vorlage.js');

/** @param {any} v @param {string} n */
const werte = (v, n) =>
  v.tags.filter((/** @type {string[]} */ t) => t[0] === n).map((/** @type {string[]} */ t) => t[1]);

beforeEach(() => {
  senden.mockClear();
  antworten = [];
});

describe('teilenVorlage', () => {
  const ev = /** @type {any} */ ({
    id: 'f'.repeat(64),
    kind: 30023,
    pubkey: ICH,
    created_at: 1,
    content: 'x',
    sig: '',
    tags: [['d', 'mein-beitrag']]
  });
  it('ein kind 16 mit e, a, k, p und einem h je Community', () => {
    const v = teilenVorlage(ev, [CO1, CO2, CO1]);
    expect(v.kind).toBe(16);
    expect(v.content).toBe('');
    expect(v.tags).toEqual([
      ['e', ev.id],
      ['a', `30023:${ICH}:mein-beitrag`],
      ['k', '30023'],
      ['p', ICH],
      ['h', CO1],
      ['h', CO2]
    ]);
  });
  it('Nicht-Adressierbares ohne a, mit dem Event als Inhalt', () => {
    const v = teilenVorlage({ ...ev, kind: 1, tags: [] }, [CO1]);
    expect(werte(v, 'a')).toEqual([]);
    expect(JSON.parse(/** @type {string} */ (v.content)).id).toBe(ev.id);
  });
});

describe('empfehlen', () => {
  it('genau ein kind 16 mit einem h je Community (entdoppelt), an RELAYS', async () => {
    const ev = /** @type {any} */ ({
      id: 'f'.repeat(64),
      kind: 30142,
      pubkey: CO2,
      created_at: 1,
      content: '',
      sig: '',
      tags: [['d', 'musik-oer']]
    });
    await empfehlen(ev, [CO1, CO2, CO1, 'kein-hex']);
    expect(senden).toHaveBeenCalledTimes(1);
    const [v, relays] = senden.mock.calls[0];
    expect(v.kind).toBe(16);
    expect(werte(v, 'h')).toEqual([CO1, CO2]);
    expect(werte(v, 'a')).toEqual([`30142:${CO2}:musik-oer`]);
    expect(relays).toEqual(expect.arrayContaining(RELAYS.map((u) => u.replace(/\/+$/, ''))));
  });
});

describe('zielRelays', () => {
  it('RELAYS und die r-Tags der Communities, ohne Doppel', () => {
    const defs = [
      {
        tags: [
          ['r', 'wss://relay.edufeed.org/'],
          ['r', 'wss://co.example']
        ]
      },
      {
        tags: [
          ['r', 'wss://co.example'],
          ['r', 'javascript:alert(1)']
        ]
      },
      undefined
    ];
    expect(zielRelays([CO1, CO2, 'x'], defs)).toEqual([...RELAYS, 'wss://co.example']);
  });
});

describe('veroeffentlichen', () => {
  const vorlage = {
    kind: 30023,
    tags: [
      ['d', 'x'],
      ['h', CO1]
    ],
    content: ''
  };
  it('teilt erst nach mindestens einem OK, nur in die weiteren Communities', async () => {
    const r = await veroeffentlichen(vorlage, [CO1, CO2]);
    expect(senden).toHaveBeenCalledTimes(2);
    const [teilen] = senden.mock.calls[1];
    expect(teilen.kind).toBe(16);
    expect(werte(teilen, 'h')).toEqual([CO2]);
    expect(r.geteilt).toEqual({ ok: 1, von: RELAYS.length });
  });
  it('kein Teilen, wenn der Inhalt kein OK bekam', async () => {
    antworten = [{ ok: 0, von: 3 }];
    const r = await veroeffentlichen(vorlage, [CO2]);
    expect(senden).toHaveBeenCalledTimes(1);
    expect(r.geteilt).toBe(null);
  });
  it('scheitert nur das Teilen, gilt der Inhalt als veröffentlicht (kein zweiter Klick nötig)', async () => {
    senden.mockImplementationOnce(async (/** @type {any} */ v, /** @type {string[]} */ relays) => ({
      ok: 1,
      von: relays.length,
      ev: { ...v, id: 'e'.repeat(64), pubkey: ICH, created_at: 1, sig: '' }
    }));
    senden.mockImplementationOnce(async () => {
      throw new Error('Signieren abgebrochen.');
    });
    const r = await veroeffentlichen(vorlage, [CO2]);
    expect(r.ok).toBe(1);
    expect(r.geteilt).toEqual({ ok: 0, von: 0, fehler: 'Signieren abgebrochen.' });
  });
});

describe('zielRelays mit fremden Community-Definitionen', () => {
  it('nur öffentliche wss-Adressen, höchstens drei je Community, Host klein', () => {
    const def = {
      tags: [
        ['r', 'wss://localhost:4869'],
        ['r', 'wss://127.0.0.1'],
        ['r', 'wss://192.168.0.1'],
        ['r', 'wss://10.1.2.3'],
        ['r', 'wss://172.20.0.1'],
        ['r', 'wss://[::1]'],
        ['r', 'wss://drucker.local'],
        ['r', 'wss://evil"x'],
        ['r', 'ws://klar.example'],
        ['r', 'wss://EINS.example'],
        ['r', 'wss://zwei.example'],
        ['r', 'wss://drei.example'],
        ['r', 'wss://vier.example']
      ]
    };
    expect(zielRelays([CO1], [def])).toEqual([
      ...RELAYS,
      'wss://eins.example',
      'wss://zwei.example',
      'wss://drei.example'
    ]);
  });
});

describe('mitgliedIn', () => {
  it('p-Tags der neuesten eigenen Mitgliedsliste', () => {
    const l = (/** @type {number} */ t, /** @type {string[]} */ ps) =>
      /** @type {any} */ ({
        kind: 30000,
        pubkey: ICH,
        created_at: t,
        tags: [['d', 'communities'], ...ps.map((p) => ['p', p])]
      });
    expect(mitgliedIn([l(1, [CO1]), l(2, [CO2, CO2])], ICH)).toEqual([CO2]);
  });
});

describe('engagiert', () => {
  const liste = /** @type {any} */ ({
    kind: 30000,
    pubkey: ICH,
    created_at: 1,
    tags: [
      ['d', 'communities'],
      ['p', CO1],
      ['p', ICH]
    ]
  });
  const def = (/** @type {string} */ pk) =>
    /** @type {any} */ ({ kind: 10222, pubkey: pk, tags: [] });
  it('eigene Community zuerst, dann die Mitgliedschaften, ohne Doppel', () => {
    expect(engagiert([liste], ICH, [def(ICH)])).toEqual([ICH, CO1]);
  });
  it('fremde Definitionen machen nicht engagiert; abgemeldet nichts', () => {
    expect(engagiert([], ICH, [def(CO2)])).toEqual([]);
    expect(engagiert([liste], undefined, [def(ICH)])).toEqual([]);
  });
});

describe('suchform', () => {
  it('ohne Groß/klein und Akzente', () => {
    expect(suchform(' Fröhliche Ökumene ')).toBe('frohliche okumene');
    expect(suchform('Église')).toBe(suchform('eglise'));
  });
});

describe('Termin', () => {
  const basis = { ...leererTermin(), titel: 'Bibliolog', startDatum: '2027-03-01' };
  it('ganztägig: 31922 mit Datum, Ende exklusiv', () => {
    const v = terminVorlage(
      { ...basis, ganztags: true, endDatum: '2027-03-02', tags: ['fortbildung'], ort: 'Kassel' },
      { d: 'id1', tz: 'Europe/Berlin', raum: CO1 }
    );
    expect(v.kind).toBe(31922);
    expect(v.tags).toEqual([
      ['d', 'id1'],
      ['title', 'Bibliolog'],
      ['start', '2027-03-01'],
      ['end', '2027-03-03'],
      ['location', 'Kassel'],
      ['t', 'fortbildung'],
      ['h', CO1]
    ]);
  });
  it('mit Zeit: 31923 mit Sekunden, Zeitzone und D-Tag', () => {
    const v = terminVorlage(
      { ...basis, startZeit: '16:00', endZeit: '18:00', links: ['https://x.example'] },
      { d: 'id2', tz: 'Europe/Berlin' }
    );
    const start = Math.floor(new Date('2027-03-01T16:00').getTime() / 1000);
    expect(v.kind).toBe(31923);
    expect(werte(v, 'start')).toEqual([String(start)]);
    expect(werte(v, 'end')).toEqual([String(start + 7200)]);
    expect(werte(v, 'start_tzid')).toEqual(['Europe/Berlin']);
    expect(werte(v, 'D')).toEqual([String(Math.floor(start / 86400))]);
    expect(werte(v, 'r')).toEqual(['https://x.example']);
    expect(werte(v, 'h')).toEqual([]);
  });
  it('prüft Titel, Beginn und Ende nicht vor Beginn', () => {
    expect(terminPruefen(leererTermin())).toMatchObject({
      titel: expect.any(String),
      start: expect.any(String)
    });
    expect(terminPruefen({ ...basis, startZeit: '16:00', endZeit: '15:00' }).ende).toBeTruthy();
    expect(terminPruefen({ ...basis, ganztags: true, endDatum: '2027-02-28' }).ende).toBeTruthy();
    expect(
      terminPruefen({ ...basis, startZeit: '16:00', endDatum: '2027-03-02' }).ende
    ).toBeTruthy();
    expect(terminPruefen({ ...basis, startZeit: '16:00', endZeit: '16:00' })).toEqual({});
  });
});

describe('Beitrag', () => {
  it('d aus dem Titel, eindeutig je Autor', () => {
    expect(slugAus('Über Schöpfung & Frieden!')).toBe('ueber-schoepfung-frieden');
    expect(slugAus('???')).toBe('beitrag');
    expect(eindeutigerSlug('a', ['b'])).toBe('a');
    let n = 0;
    expect(eindeutigerSlug('a', ['a', 'a-x1'], () => 'x' + ++n)).toBe('a-x2');
  });
  it('kind 30023 mit title, summary, image, published_at, t und h', () => {
    const v = beitragVorlage(
      {
        ...leererBeitrag(),
        titel: ' T ',
        zusammenfassung: 'S',
        bild: 'https://b.example/x.png',
        text: '# Hallo',
        tags: ['a', 'a']
      },
      { d: 't', jetzt: 1700000000, raum: CO1 }
    );
    expect(v).toEqual({
      kind: 30023,
      content: '# Hallo',
      tags: [
        ['d', 't'],
        ['title', 'T'],
        ['summary', 'S'],
        ['image', 'https://b.example/x.png'],
        ['published_at', '1700000000'],
        ['t', 'a'],
        ['h', CO1]
      ]
    });
  });
  it('Titel nötig, Bild nur http(s)', () => {
    expect(beitragPruefen({ ...leererBeitrag(), bild: 'javascript:x' })).toEqual({
      titel: expect.any(String),
      bild: expect.any(String)
    });
  });
});

describe('Material', () => {
  const f = {
    ...leeresMaterial(),
    bereich: 'Schule',
    url: 'https://example.org/stationen',
    titel: 'Schöpfung erzählen',
    beschreibung: 'Stationen',
    stufe: 'https://w3id.org/kim/educationalLevel/level_2',
    tags: ['schöpfung']
  };
  it('30142 über den Umwandler; zurückgewandelt dasselbe AMB', () => {
    const v = materialVorlage(f, { pubkey: ICH, raum: CO1 });
    expect(v.kind).toBe(30142);
    expect(werte(v, 'd')).toEqual([f.url]);
    expect(werte(v, 'license:id')).toEqual(['https://creativecommons.org/licenses/by-sa/4.0/']);
    expect(werte(v, 'r')).toEqual([f.url]);
    expect(werte(v, 'h')).toEqual([CO1]);
    const ohneRaum = materialVorlage(f, { pubkey: ICH });
    const rueck = nostrToAmb(/** @type {any} */ ({ ...ohneRaum, pubkey: ICH, created_at: 1 }));
    expect(rueck.success).toBe(true);
    expect(rueck.data).toEqual(materialAmb(f));
  });
  it('Pflichtfelder: Bereich, Adresse, Titel, Lizenz', () => {
    expect(materialPruefen({ ...f, bereich: 'Hochschule' }, 1)).toBeTruthy();
    expect(materialPruefen({ ...f, url: 'ftp://x' }, 2)).toBeTruthy();
    expect(materialPruefen({ ...f, titel: ' ' }, 3)).toBeTruthy();
    expect(materialPruefen({ ...f, lizenz: '' }, 5)).toBeTruthy();
    expect(materialPruefen(f, 7)).toBe('');
    expect(() => materialVorlage({ ...f, url: '' }, { pubkey: ICH })).toThrow();
  });
});

describe('Material weiterbearbeiten', () => {
  const KIM = 'https://w3id.org/kim/';
  const orig = /** @type {any} */ ({
    id: 'f'.repeat(64),
    kind: 30142,
    pubkey: CO2,
    created_at: 1,
    content: '',
    sig: '',
    tags: [
      ['d', 'musik-oer'],
      ['name', 'Weihnachtslieder'],
      ['description', 'Lieder für den Advent'],
      ['r', 'https://example.org/lieder'],
      ['image', 'https://example.org/bild.png'],
      ['license:id', 'https://creativecommons.org/licenses/by/4.0/'],
      ['about:id', 'https://w3id.org/kim/schulfaecher/s1024'],
      ['educationalLevel:id', KIM + 'educationalLevel/level_1'],
      ['learningResourceType:id', KIM + 'hcrt/audio'],
      ['keywords', 'advent'],
      ['keywords', 'advent']
    ]
  });
  it('Felder aus dem Original: Titel, Text, Einordnung, Lizenz, Adresse, Bild, Schlagworte', () => {
    expect(materialFelderAus(orig)).toEqual({
      bereich: 'Schule',
      url: 'https://example.org/lieder',
      titel: 'Weihnachtslieder',
      beschreibung: 'Lieder für den Advent',
      stufe: KIM + 'educationalLevel/level_1',
      fach: 'http://w3id.org/kim/schulfaecher/s1024',
      art: KIM + 'hcrt/audio',
      lizenz: 'https://creativecommons.org/licenses/by/4.0/',
      tags: ['advent'],
      bild: 'https://example.org/bild.png'
    });
  });
  it('Unbekanntes fällt auf die Vorgabe, ohne Original-Lizenz keine; Konfi am Schlagwort', () => {
    const f = materialFelderAus({
      ...orig,
      tags: [
        ['d', 'x'],
        ['keywords', 'konfi']
      ]
    });
    expect(f.bereich).toBe('Konfi-Arbeit');
    expect(f.lizenz).toBe('');
    expect(f.fach).toBe(leeresMaterial().fach);
    expect(f.titel).toBe('');
  });
  it('neues d unter eigenem Schlüssel, isBasedOn auf das Original', () => {
    const v = materialVorlage(materialFelderAus(orig), {
      pubkey: ICH,
      d: 'neu-123',
      basis: orig
    });
    expect(werte(v, 'd')).toEqual(['neu-123']);
    expect(werte(v, 'isBasedOn:name')).toEqual(['Weihnachtslieder']);
    expect(werte(v, 'isBasedOn:id')[0]).toMatch(/^nostr:naddr1/);
    expect(v.tags).toContainEqual(['a', `30142:${CO2}:musik-oer`, '', 'isBasedOn']);
    expect(werte(v, 'image')).toEqual(['https://example.org/bild.png']);
    expect(werte(v, 'r')).toEqual(['https://example.org/lieder']);
  });
});

describe('ganztägiger Termin in der Ansicht', async () => {
  const { evToTermin } = await import('$lib/helpers/termin.js');
  it('31922: Datum als Mitternacht, Ende ist der letzte Tag', () => {
    const v = terminVorlage(
      {
        ...leererTermin(),
        ganztags: true,
        titel: 'x',
        startDatum: '2027-03-01',
        endDatum: '2027-03-02'
      },
      { d: 'd', tz: '' }
    );
    const t = evToTermin(
      /** @type {any} */ ({ ...v, pubkey: ICH, id: '', created_at: 1, sig: '' })
    );
    expect(t.ganztags).toBe(true);
    expect(t.start).toBe(new Date('2027-03-01T00:00:00').getTime() / 1000);
    expect(t.ende).toBe(new Date('2027-03-02T00:00:00').getTime() / 1000);
  });
});
