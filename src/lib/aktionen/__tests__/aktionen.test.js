import { beforeEach, describe, expect, it, vi } from 'vitest';

const HEX_ICH = 'a'.repeat(64);
const HEX_B = 'b'.repeat(64);
const HEX_C = 'c'.repeat(64);
const ID = 'd'.repeat(64);

/** @type {any} */
let liste = null;
const senden = vi.fn(async (/** @type {any} */ _v) => ({ ok: 2, von: 3 }));
const listeFrischHolen = vi.fn(async () => liste);
vi.mock('$lib/stores/senden.js', async (orig) => {
  const echt = /** @type {any} */ (await orig());
  return { ...echt, senden, listeFrischHolen };
});
vi.mock('$lib/stores/ich.svelte.js', () => ({
  ich: () => ({ hex: HEX_ICH, npub: '', kannSignieren: true, art: 'schluessel' }),
  signer: () => ({})
}));

const { folgen } = await import('../folgen.js');
const { beitreten } = await import('../beitreten.js');
const { zusageVorlage, zusagen } = await import('../zusagen.js');
const { reaktionVorlage, gefaellt } = await import('../gefaellt.js');
const { sammlungListe, sammlungSpeichern } = await import('../sammlung-speichern.js');
const { aktionZustand } = await import('../zustand.js');

const termin = {
  id: ID,
  kind: 31923,
  pubkey: HEX_B,
  created_at: 1,
  content: '',
  sig: '',
  tags: [
    ['d', 'abc'],
    ['title', 'Tagung']
  ]
};
const ADR = `31923:${HEX_B}:abc`;
const ja = vi.fn(async (/** @type {string} */ _t) => true);

beforeEach(() => {
  liste = null;
  senden.mockClear();
  listeFrischHolen.mockClear();
  ja.mockClear();
});

describe('Vorlagen', () => {
  it('Zusage: d, a, e, p, status', () => {
    expect(zusageVorlage(/** @type {any} */ (termin), 'tentative')).toEqual({
      kind: 31925,
      tags: [
        ['d', 'rsvp-' + ADR],
        ['a', ADR],
        ['e', ID],
        ['p', HEX_B],
        ['status', 'tentative']
      ]
    });
  });
  it('Reaktion: +, e, p, a, k', () => {
    const m = { ...termin, kind: 30142, tags: [['d', 'm']] };
    expect(reaktionVorlage(/** @type {any} */ (m))).toEqual({
      kind: 7,
      content: '+',
      tags: [
        ['e', ID],
        ['p', HEX_B],
        ['a', `30142:${HEX_B}:m`],
        ['k', '30142']
      ]
    });
  });
  it('ohne 64-stellige Event-Kennung keine Zusage und keine Reaktion', async () => {
    const ohne = /** @type {any} */ ({ ...termin, id: 'x1' });
    await expect(zusagen(ohne, 'accepted')).rejects.toThrow(/Event-Kennung/);
    await expect(gefaellt(ohne)).rejects.toThrow(/Event-Kennung/);
    expect(senden).not.toHaveBeenCalled();
  });
  it('Zusage sendet und meldet die Relays', async () => {
    expect(await zusagen(/** @type {any} */ (termin), 'accepted')).toBe(
      'Zugesagt: Tagung. (angenommen von 2 von 3 Relays)'
    );
    senden.mockResolvedValueOnce({ ok: 0, von: 3 });
    expect(await gefaellt(/** @type {any} */ (termin))).toBe(
      'Kein Relay hat das Ereignis angenommen.'
    );
  });
  it('Sammlung: d aus dem Filter, Titel, Beschreibung, nur gültige a-Tags', () => {
    const f = {
      c: '',
      fach: ['Religion'],
      stufe: [],
      lizenz: /** @type {const} */ ('offen'),
      q: []
    };
    const v = sammlungListe(f, [`30142:${HEX_B}:x`, 'kaputt']);
    expect(v.tags[0][1]).toMatch(/^sammlung-[0-9a-f]{8}$/);
    expect(v.tags.slice(1)).toEqual([
      ['title', 'Sammlung: Religion · offen lizenziert'],
      [
        'description',
        'Aus dem Materialpool zusammengestellt: Fach Religion; Lizenz offen lizenziert.'
      ],
      ['a', `30142:${HEX_B}:x`]
    ]);
    expect(sammlungListe(f, []).tags[0]).toEqual(v.tags[0]);
  });
});

describe('Listen-Regel', () => {
  it('Folgen hängt p an, alles Bisherige bleibt, fragt mit Datum und Größe', async () => {
    liste = {
      kind: 3,
      pubkey: HEX_ICH,
      created_at: 1765000000,
      content: '{"x":1}',
      tags: [['p', HEX_C]]
    };
    const text = await folgen(HEX_B, 'Bea', ja);
    expect(ja.mock.calls[0][0]).toMatch(
      /^Gefunden: Folgeliste vom \d\d\.\d\d\.\d{4} mit 1 Einträgen\. Sie wird um Bea ergänzt/
    );
    expect(senden).toHaveBeenCalledWith({
      kind: 3,
      tags: [
        ['p', HEX_C],
        ['p', HEX_B]
      ],
      content: '{"x":1}',
      created_at: 1765000001
    });
    expect(text).toBe('Du folgst jetzt Bea. (angenommen von 2 von 3 Relays)');
  });
  it('Folgen fragt auch ohne Liste; Nein sendet nichts', async () => {
    const nein = vi.fn(async (/** @type {string} */ _t) => false);
    expect(await folgen(HEX_B, 'Bea', nein)).toBe('');
    expect(nein.mock.calls[0][0]).toMatch(/noch keine Folgeliste/);
    expect(senden).not.toHaveBeenCalled();
  });
  it('schon enthalten: nichts senden, nicht fragen', async () => {
    liste = {
      kind: 30000,
      pubkey: HEX_ICH,
      created_at: 5,
      content: '',
      tags: [
        ['d', 'communities'],
        ['p', HEX_B]
      ]
    };
    expect(await beitreten(HEX_B, 'Rpi', ja)).toBe('Du bist schon Mitglied in Rpi.');
    expect(listeFrischHolen).toHaveBeenCalledWith(30000, 'communities');
    expect(ja).not.toHaveBeenCalled();
    expect(senden).not.toHaveBeenCalled();
  });
  it('Beitreten an bestehende Liste fragt nicht, neue Liste mit d', async () => {
    liste = {
      kind: 30000,
      pubkey: HEX_ICH,
      created_at: 5,
      content: '',
      tags: [['d', 'communities']]
    };
    await beitreten(HEX_B, 'Rpi', ja);
    expect(ja).not.toHaveBeenCalled();
    expect(senden.mock.calls[0]).toEqual([
      {
        kind: 30000,
        tags: [
          ['d', 'communities'],
          ['p', HEX_B]
        ],
        content: '',
        created_at: 6
      }
    ]);
    liste = null;
    await beitreten(HEX_C, 'Andere', ja);
    expect(ja).toHaveBeenCalledOnce();
    expect(/** @type {any} */ (senden.mock.calls[1])[0].tags).toEqual([
      ['d', 'communities'],
      ['p', HEX_C]
    ]);
  });
  it('Relays schweigen: Fehler kommt durch, nichts gesendet', async () => {
    listeFrischHolen.mockRejectedValueOnce(
      new Error('Nicht alle Relays haben geantwortet; nichts gesendet.')
    );
    await expect(folgen(HEX_B, 'Bea', ja)).rejects.toThrow(/Nicht alle Relays/);
    expect(senden).not.toHaveBeenCalled();
  });
  it('Sammlung ergänzt eine gespeicherte Liste, leer wird nicht gespeichert', async () => {
    const f = { c: '', fach: [], stufe: [], lizenz: /** @type {const} */ (''), q: [] };
    expect(await sammlungSpeichern(f, [], ja)).toBe('Die Sammlung ist leer; nichts gespeichert.');
    const d = sammlungListe(f, []).tags[0][1];
    liste = {
      kind: 30004,
      pubkey: HEX_ICH,
      created_at: 9,
      content: '',
      tags: [
        ['d', d],
        ['title', 'alt'],
        ['a', `30142:${HEX_B}:x`]
      ]
    };
    await sammlungSpeichern(f, [`30142:${HEX_B}:x`, `30142:${HEX_C}:y`], ja);
    expect(ja).not.toHaveBeenCalled();
    expect(senden).toHaveBeenCalledWith({
      kind: 30004,
      tags: [
        ['d', d],
        ['title', 'alt'],
        ['a', `30142:${HEX_B}:x`],
        ['a', `30142:${HEX_C}:y`]
      ],
      content: '',
      created_at: 10
    });
  });
});

describe('Zustand', () => {
  const ev = (/** @type {number} */ kind, /** @type {string[][]} */ tags, t = 1, content = '') =>
    /** @type {any} */ ({ kind, pubkey: HEX_ICH, created_at: t, content, tags });
  it('folgen, beitreten, gefällt, zusagen aus den eigenen Events', () => {
    const eigene = [
      ev(3, [['p', HEX_B]]),
      ev(30000, [
        ['d', 'communities'],
        ['p', HEX_C]
      ]),
      ev(7, [['a', ADR]], 1, '+'),
      ev(
        31925,
        [
          ['d', 'rsvp-' + ADR],
          ['status', 'accepted']
        ],
        1
      ),
      ev(
        31925,
        [
          ['d', 'rsvp-' + ADR],
          ['status', 'tentative']
        ],
        2
      )
    ];
    expect(aktionZustand('folgen', HEX_ICH, HEX_ICH, eigene)).toBe('Das bist du');
    expect(aktionZustand('folgen', HEX_B, HEX_ICH, eigene)).toBe('Folgst du');
    expect(aktionZustand('folgen', HEX_C, HEX_ICH, eigene)).toBe('');
    expect(aktionZustand('beitreten', HEX_C, HEX_ICH, eigene)).toBe('Mitglied');
    expect(aktionZustand('gefaellt', ADR, HEX_ICH, eigene)).toBe('Gefällt dir');
    expect(aktionZustand('zusagen', ADR, HEX_ICH, eigene)).toBe('');
    expect(aktionZustand('vielleicht', ADR, HEX_ICH, eigene)).toBe('Vielleicht zugesagt');
    expect(aktionZustand('folgen', HEX_B, undefined, eigene)).toBe('');
  });
});
