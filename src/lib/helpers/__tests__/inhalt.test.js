import { describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import { darstellung, filterFuer, verweiseAus, zerlege } from '../inhalt.js';
import { mdSeite } from '../markdown.js';

const PK = '73097f71c641cd1bbe024ca4c3d50d2c8286e1423bfcec0d3e600f8e37adc358';
const NPUB = nip19.npubEncode(PK);
const NADDR_M = nip19.naddrEncode({ kind: 30142, pubkey: PK, identifier: 'https://x.org/a' });
const NADDR_T = nip19.naddrEncode({ kind: 31923, pubkey: PK, identifier: 'treffen' });
const NOTE = nip19.noteEncode('a'.repeat(64));

/** @param {unknown} s */
const arten = (s) => zerlege(s).map((t) => t.art);

describe('zerlege', () => {
  it('Text, Adresse, Text; Satzzeichen bleibt beim Satz', () => {
    const t = zerlege(
      'Siehe https://www.oer.community/pfad/zum/artikel-mit-langem-namen.html, danke.'
    );
    expect(arten('Siehe https://a.org/x, danke.')).toEqual(['text', 'web', 'text']);
    expect(t[1]).toMatchObject({ art: 'web', text: 'oer.community › …/artikel-mit-langem-name…' });
    expect(/** @type {any} */ (t[2]).text).toBe(', danke.');
  });

  it('Host allein, wenn kein Pfad', () =>
    expect(zerlege('https://dev.edufeed.org/')[0]).toMatchObject({ text: 'dev.edufeed.org' }));

  it('Klammer um eine Adresse', () =>
    expect(zerlege('(https://a.org/x)').map((t) => /** @type {any} */ (t).text)).toEqual([
      '(',
      'a.org › x',
      ')'
    ]));

  it('Bilder werden nicht geladen, nur benannt', () =>
    expect(zerlege('https://example.com/f/foto.JPG')[0]).toMatchObject({
      bild: true,
      text: 'Bild · example.com'
    }));

  it('nostr:-Verweise und Codes in Adressen von Nostr-Seiten', () => {
    const t = zerlege(`a nostr:${NPUB} b https://dev.edufeed.org/${NADDR_M} c ${NOTE}`);
    expect(t.filter((x) => x.art === 'nostr').map((x) => /** @type {any} */ (x).typ)).toEqual([
      'npub',
      'naddr',
      'note'
    ]);
    expect(t.some((x) => x.art === 'web')).toBe(false);
  });

  it('kaputte Codes bleiben Text', () => {
    expect(arten('nostr:naddr1qqqqqqqqqq kaputt')).toEqual(['text']);
    expect(arten(`nostr:${NPUB.slice(0, -1)}x`)).toEqual(['text']);
    expect(arten('nostr:<script>')).toEqual(['text']);
  });

  it('nur http(s) wird Link', () => {
    for (const s of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox',
      'JaVaScRiPt:alert(1)'
    ])
      expect(arten(s)).toEqual(['text']);
  });

  it('Anführungszeichen beenden die Adresse', () => {
    const t = zerlege('https://a.org/x"><img src=x onerror=alert(1)>');
    expect(t[0]).toMatchObject({ art: 'web', url: 'https://a.org/x' });
    expect(/** @type {any} */ (t[1]).text).toBe('"><img src=x onerror=alert(1)>');
  });

  it('Richtungs- und Steuerzeichen fallen weg', () => {
    const t = zerlege('https://evil.com/\u202Egpj.exe\u0007 und \u2066x\u2069');
    // eslint-disable-next-line no-control-regex -- genau diese Zeichen
    expect(JSON.stringify(t)).not.toMatch(/[\u202E\u2066\u2069\u0007]/);
    expect(t[0]).toMatchObject({ url: 'https://evil.com/gpj.exe' });
  });

  it('Host als Punycode', () =>
    expect(zerlege('https://p\u0430ypal.com/')[0]).toMatchObject({ text: 'xn--pypal-4ve.com' }));

  it('10 000 Zeichen und lange Wiederholungen sind schnell', () => {
    const t0 = performance.now();
    zerlege('nostr:npub1'.repeat(2000));
    zerlege('https://' + 'a'.repeat(10000));
    zerlege('x'.repeat(10000) + ' https://a.org/' + 'q'.repeat(5000));
    mdSeite('[' + 'a'.repeat(10000));
    expect(performance.now() - t0).toBeLessThan(500);
  });

  it('kein Text, keine Teile', () => {
    expect(zerlege(undefined)).toEqual([]);
    expect(zerlege('')).toEqual([]);
  });
});

describe('Verweise auflösen', () => {
  const teile = zerlege(`nostr:${NPUB} nostr:${NPUB} nostr:${NADDR_T} nostr:${NOTE}`);
  const v = verweiseAus(teile);

  it('je Code einmal, eine Abfrage mit allen Filtern', () => {
    expect(v).toHaveLength(3);
    expect(filterFuer(v)).toEqual([
      { kinds: [0], authors: [PK] },
      { ids: ['a'.repeat(64)] },
      { kinds: [31923], authors: [PK], '#d': ['treffen'] }
    ]);
  });

  it('ohne Event: Art und Ziel, nie der rohe Code', () => {
    expect(darstellung(v[0])).toMatchObject({ href: `/personen/${NPUB}`, ding: 'personen' });
    expect(darstellung(v[1])).toEqual({
      text: 'Nostr-Verweis · Termin',
      href: `/termine/${NADDR_T}`,
      ding: 'termine'
    });
    expect(darstellung(v[2])).toEqual({ text: 'Nostr-Verweis', href: '', ding: undefined });
  });

  it('mit Event: Name, Titel und Datum, Wortlaut', () => {
    const ev = (/** @type {any} */ x) => ({
      id: 'a'.repeat(64),
      pubkey: PK,
      sig: '',
      tags: [],
      created_at: 0,
      content: '',
      ...x
    });
    expect(darstellung(v[0], ev({ kind: 0, content: '{"name":"Jörg"}' })).text).toBe('@Jörg');
    expect(
      darstellung(
        v[1],
        ev({
          kind: 31923,
          tags: [
            ['d', 'treffen'],
            ['title', 'Lizenzen'],
            ['start', '1796900000']
          ]
        })
      ).text
    ).toMatch(/^Termin · \d+\.\d+\.2026 · Lizenzen$/);
    expect(darstellung(v[2], ev({ kind: 1, content: 'Hallo\n Welt' })).text).toBe('„Hallo Welt“');
  });
});

describe('mdSeite mit Verweisen', () => {
  it('freie Adresse kurz, maskiert, nach außen ohne Weitergabe', () => {
    const h = mdSeite('Am Beispiel von https://a.org/x?q=1&b=<2> wollen *wir*');
    expect(h).toContain(
      '<a href="https://a.org/x?q=1&amp;b=" class="verweis" target="_blank" rel="noopener noreferrer nofollow"'
    );
    expect(h).toContain('>a.org › x</a>&lt;2&gt; wollen <i>wir</i>');
  });

  it('Code in Adresse einer Nostr-Seite wird interner Link mit Titel', () => {
    const h = mdSeite(`Siehe https://dev.edufeed.org/${NADDR_M}.`, () => ({
      id: '',
      pubkey: PK,
      kind: 30142,
      sig: '',
      created_at: 0,
      content: '',
      tags: [
        ['d', 'https://x.org/a'],
        ['name', '<b>Fies</b>']
      ]
    }));
    expect(h).toBe(
      `<p>Siehe <a href="/material/${NADDR_M}" class="verweis v-material">Material · &lt;b&gt;Fies&lt;/b&gt;</a>.</p>`
    );
  });

  it('Linktext als Adresse wird gekürzt, nostr: als Ziel', () => {
    expect(mdSeite('[https://a.org/lang/pfad](https://a.org/lang/pfad)')).toContain(
      '>a.org › …/pfad</a>'
    );
    expect(mdSeite(`[Treffen](nostr:${NADDR_T})`)).toContain(
      `<a href="/termine/${NADDR_T}" class="verweis v-termine">Treffen</a>`
    );
  });
});
