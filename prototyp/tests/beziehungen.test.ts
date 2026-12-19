import { assert, assertEquals } from 'jsr:@std/assert@1';
import { appScript, html } from './helfer.ts';
const s = appScript();
const block = (re: RegExp) => (s.match(re) || [''])[0];
const esc = (t: string) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const sichereUrl = (u: string) => /^https?:\/\//.test(u || '') ? u : '';
const istHex64 = (x: string) => /^[0-9a-f]{64}$/.test(x || '');
const tagWert = (ev: any, n: string) => (ev.tags.find((t: string[]) => t[0] === n) || [])[1] || '';
const tagWerte = (ev: any, n: string) => ev.tags.filter((t: string[]) => t[0] === n).map((t: string[]) => t[1]);
const fn = (name: string) => block(new RegExp(`  function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`));
const bau = (name: string, extra = '') => new Function('esc', 'sichereUrl', 'istHex64', 'tagWert', 'tagWerte', extra + fn(name) + `; return ${name};`)(esc, sichereUrl, istHex64, tagWert, tagWerte);

Deno.test('Beziehungsgefüge: Signaturen, Abfrage, Doku', async () => {
  for (const f of ['bzLaden()', 'bzQuellen()', 'bzBauen(q)', 'bzVerbinde(kanten, a, b)', 'bzNachbarn(kanten, ents, id, typ)', 'bzPunkte(ents, kanten, id, ich)', 'bzZeit(ev)', 'bzProfil(hex)']) assert(s.includes('function ' + f), f);
  const l = fn('bzLaden');
  // Konten ohne Art gelten nirgends als Community: bzLaden nimmt sie aus, damit fehlen sie in Übersicht, Ökosystem und Filtern
  assert(/communities: neueste\(art\(10222\)\)\.filter\(ev => cyMitArt\(ev\.pubkey\)\)/.test(l), 'bzLaden nimmt Konten ohne Art nicht aus');
  const NS = 'net.rpi-virtuell.hub.community-art', KONTO = 'f0'.repeat(32), A = 'a0'.repeat(32), B = 'b0'.repeat(32), D = 'd0'.repeat(32);
  const artApi = (konto: string, label: [string, string][]) => new Function('CY_ART', 'CY', 'CY_HEX', 'HUB_C', 'LABEL_NS', 'CY_ARTEN', 'RELIHUB_KONTO', 'istHex64', 'cyLabel',
    fn('labelArten') + fn('cyLabelLesen') + fn('cyHubArt') + fn('cyArtVon') + fn('cyMitArt') + '; return { cyMitArt, cyHubArt, cyArtVon, cyLabelLesen, labelArten };')(
    new Map([['a', 'thema']]), [{ id: 'x', ty: 'projekt' }, { id: 'y', ty: '' }], new Map([['b', 'x'], ['c', 'y']]), 'z', NS, ['thema', 'institution', 'projekt'], konto, (x: string) => /^[0-9a-f]{64}$/.test(x || ''), new Map(label));
  // ohne Label gilt die Handliste
  assertEquals(['a', 'b', 'c', 'd', 'z'].map(artApi('', []).cyMitArt), [true, true, false, false, true]);
  // mit Labeln von rpi-virtuell-Kontos gelten nur sie: Aufnahme und Art
  const mit = artApi(KONTO, [[A, 'thema institution']]);
  assertEquals(['a', 'b', A, 'z'].map(mit.cyMitArt), [false, false, true, true], 'Label ersetzen die Handliste');
  assertEquals(mit.cyHubArt(A), 'thema institution');
  // Eigenlabel an der Definition hat Vorrang für die Art, nimmt aber niemanden auf; fremde Namensräume und unbekannte Werte zählen nicht
  const eigen = { tags: [['L', NS], ['l', 'projekt', NS], ['l', 'projekt', NS], ['l', 'unsinn', NS], ['l', 'thema', 'ugc']] };
  assertEquals([mit.cyArtVon(A, eigen), mit.cyArtVon(A, { tags: [] }), mit.cyArtVon(B, eigen), mit.cyMitArt(B)], ['projekt', 'thema institution', 'projekt', false]);
  // Lesen der Label: nur von rpi-virtuell-Konto, je Community das neueste, zurückgezogene zählen nicht, mehrere Arten möglich
  const lab = (id: string, pk: string, zeit: number, arten: string[], ziele: string[]) => ({ id, kind: 1985, pubkey: pk, created_at: zeit, tags: [['L', NS], ...arten.map((a) => ['l', a, NS]), ...ziele.map((z) => ['p', z, 'wss://relay.edufeed.org'])] });
  const evs = [lab('1', KONTO, 10, ['thema'], [A, B]), lab('2', KONTO, 20, ['institution', 'thema'], [A]), lab('3', 'e0'.repeat(32), 30, ['projekt'], [A]), lab('4', KONTO, 40, ['projekt'], [D]), { id: '5', kind: 5, pubkey: KONTO, created_at: 50, tags: [['e', '4'], ['k', '1985']] }, { id: '6', kind: 5, pubkey: 'e0'.repeat(32), created_at: 50, tags: [['e', '2']] }];
  assertEquals([...mit.cyLabelLesen(evs)], [[A, 'institution thema'], [B, 'thema']]);
  // „verborgen“ im neuesten Label blendet aus: die Community bleibt ohne Art, auch wenn das Label Arten trägt; ein späteres Label ohne „verborgen“ zeigt sie wieder
  const aus = mit.cyLabelLesen([...evs, lab('7', KONTO, 60, ['thema', 'verborgen'], [A])]);
  assertEquals([aus.get(A), aus.get(B)], ['', 'thema']);
  assertEquals(mit.cyLabelLesen([...evs, lab('7', KONTO, 60, ['thema', 'verborgen'], [A]), lab('8', KONTO, 70, ['projekt'], [A])]).get(A), 'projekt');
  assertEquals(artApi('', []).cyLabelLesen(evs).size, 0, 'ohne Konto wird nichts gelesen');
  assert(/\.\.\.\(istHex64\(RELIHUB_KONTO\) \? \[\{ kinds: \[1985\], authors: \[RELIHUB_KONTO\], '#L': \[LABEL_NS\], limit: 300 \}, \{ kinds: \[5\], authors: \[RELIHUB_KONTO\], '#k': \['1985'\], limit: 300 \}\] : \[\]\)/.test(l) && /cyLabel = cyLabelLesen\(events\);/.test(l), 'bzLaden holt Label und Rücknahmen nur von rpi-virtuell-Konto');
  assert(/hubFetch\('beziehungen', \[/.test(l) && /kinds: \[30000\], '#d': \['communities'\], limit: 300/.test(l) && /kinds: \[10222\], limit: 60/.test(l) && /kinds: \[31925\], limit: 200/.test(l) && /kinds: \[7\], '#k': \['30142', '30023', '31922', '31923'\]/.test(l), 'fünf Filter in einem Aufruf');
  assert(/relay-rpi\.edufeed\.org/.test(l) && !/amb-relay/.test(l) && !/purplepag/.test(html) && !/groups\.edufeed\.org|GRUPPEN_RELAY/.test(l), 'Relays');
  const aufrufe = l.match(/hubFetch\(/g) || [];
  assert(aufrufe.length === 2, 'höchstens zwei Abfragen: die Beziehungsabfrage und eine abhängige Profilabfrage');
  const nach = l.slice(l.indexOf("hubFetch('beziehungen:profile'"));
  assert(/hubFetch\('beziehungen:profile', \[\{ kinds: \[0\], authors: fehlend, limit: 150 \}\]/.test(nach) && /slice\(0, 150\)/.test(l) && !/kinds: \[(?!0\])/.test(nach.split('\n')[0]), 'zweite Abfrage: nur kind 0 mit authors, höchstens 150');
  const d = await Deno.readTextFile(new URL('../../docs/daten.md', import.meta.url));
  assert(/bzBauen/.test(d) && /31925/.test(d) && /ohne Rollenprüfung/.test(d), 'docs/daten.md');
});

Deno.test('bzBauen: Kanten nur aus gültigen Bezügen', () => {
  const bz = bau('bzBauen', fn('aTagLesen') + fn('repostZiel') + fn('bzVerbinde') + fn('bzZeit'));
  const A = 'aa'.repeat(32), B = 'bb'.repeat(32), C = 'cc'.repeat(32), ID = 'dd'.repeat(32), F = '99'.repeat(32), G = '88'.repeat(32);
  const mat = { id: ID, kind: 30142, pubkey: A, created_at: 10, tags: [['d', 'm1'], ['h', C], ['h', F]] };
  const term = { id: 'ee'.repeat(32), kind: 31923, pubkey: A, created_at: 11, tags: [['d', 't1'], ['start', '1800000000'], ['p', B]] };
  const q = { materialien: [mat], beitraege: [], termine: [term], reposts: [{ kind: 16, pubkey: B, created_at: 12, tags: [['a', `30142:${A}:m1`], ['h', C]] }, { kind: 16, pubkey: B, created_at: 13, tags: [['e', 'ff'.repeat(32)]] }],
    mitgliedschaften: [{ kind: 30000, pubkey: B, created_at: 14, tags: [['d', 'communities'], ['p', C], ['p', 'kaputt'], ['p', F]] }, { kind: 30000, pubkey: G, created_at: 14, tags: [['d', 'communities'], ['p', F]] }],
    zusagen: [{ kind: 31925, pubkey: B, created_at: 15, tags: [['a', `31923:${A}:t1`], ['status', 'declined']] }, { kind: 31925, pubkey: B, created_at: 16, tags: [['a', `31923:${A}:t1`], ['status', 'accepted']] }],
    reaktionen: [{ kind: 7, pubkey: B, created_at: 17, content: '-', tags: [['e', ID]] }, { kind: 7, pubkey: B, created_at: 18, content: '+', tags: [['e', ID]] }],
    personenListe: [], communities: [C] };
  const { ents, kanten } = bz(q);
  assert(ents.has('p:' + A) && ents.has('p:' + B) && ents.has('c:' + C) && ents.has(`m:30142:${A}:m1`) && ents.has(`e:31923:${A}:t1`), 'Entitäten');
  assert(!ents.has('p:kaputt') && !ents.has('c:kaputt'), 'kaputter Schlüssel ergibt nichts');
  assert(!ents.has('c:' + F) && !ents.has('p:' + F) && !kanten.has('c:' + F) && !kanten.has('p:' + F), 'gültiger fremder Schlüssel in p- oder h-Tag ergibt weder Community noch Kante');
  assert(!ents.has('p:' + G) && !kanten.has('p:' + G), 'Liste nur mit fremden Schlüsseln: keine Person, keine Kante');
  const n = (id: string) => [...(kanten.get(id) || [])].sort();
  assertEquals(n(`m:30142:${A}:m1`), ['c:' + C, 'p:' + A, 'p:' + B].sort(), 'Material: Autor, h-Community, Repost-Community bleibt C, Reaktion B');
  assertEquals(n(`e:31923:${A}:t1`), ['p:' + A, 'p:' + B].sort(), 'Termin: Autor, p-Tag, Zusage (declined zählt nicht)');
  assert(n('c:' + C).includes('p:' + B), 'Mitgliedschaft');
  assertEquals(ents.get(`e:31923:${A}:t1`).start, 1800000000);
});

Deno.test('bzNachbarn und bzPunkte', () => {
  const nb = bau('bzNachbarn'), pt = bau('bzPunkte');
  const ents = new Map([['p:a', { id: 'p:a', typ: 'person', pk: 'a' }], ['c:b', { id: 'c:b', typ: 'community', pk: 'b' }], ['m:x', { id: 'm:x', typ: 'material', pk: 'a' }]]);
  const kanten = new Map([['p:a', new Set(['c:b', 'm:x'])], ['c:b', new Set(['p:a'])], ['m:x', new Set(['p:a'])]]);
  assertEquals(nb(kanten, ents, 'p:a', 'community').map((e: any) => e.id), ['c:b']);
  assertEquals(nb(kanten, ents, 'p:a', null).length, 2);
  assertEquals(pt(ents, kanten, 'p:a', null), 4); assertEquals(pt(ents, kanten, 'p:a', 'a'), 104); assertEquals(pt(ents, kanten, 'c:b', null), 1); assertEquals(pt(ents, kanten, 'm:x', null), 0);
});

Deno.test('Ökosystem: Ansicht, Route, drei Zustände, Zeilen maskiert', () => {
  assert(/id="v-oekosystem" data-stand="nachbau:/.test(html), 'Ansicht mit Stand-Zeile');
  assert(/'oekosystem'/.test(block(/function route\(\)[\s\S]*?window\.scrollTo/)) && /ozOpen\(/.test(s), 'Route');
  const o = fn('ozOpen');
  assert(/bzLaden\(\)/.test(fn('ozQuellenLaden')) && /ozQuellenLaden\(\)/.test(o) && /bzBauen\(bzQuellen\(\)\)/.test(o + fn('ozBauen')) && /Stand vom/.test(o + fn('datenstand')) && /ohne Rollenprüfung/.test(o) && /können gerade nicht geladen werden/.test(o), 'Zustände');
  const k = fn('ozZeile') + fn('ozMarke') + fn('ozPille');
  assert(/esc\(e\.id\)/.test(k) && /sichereUrl\(/.test(k) && /kurzHash\(/.test(k) && /esc\(ozPille\(e\)\)/.test(k) && /Das bist du/.test(k), 'Zeile');
  assert(/function ozSichtbar\(ent\)/.test(s) && /HUB_C/.test(fn('ozSichtbar')), 'Sichtbarkeit kennt den Zuschnitt');
  assert(/'menschen\.personen': \{[^\n]*\['Im Überblick ansehen','#oekosystem'\]/.test(s), 'Konsole: ein Weg führt ins Ökosystem');
  assert(!/href="#partner">Ökosystem/.test(html) && (html.match(/href="#oekosystem">Vernetzte Suche/g) || []).length >= 3 && /<h1>Vernetzte Suche<\/h1>/.test(html), 'Menüpunkt und Überschrift heißen nicht „Vernetzte Suche“');
});

Deno.test('Communities live: cyAus, Partnerkacheln, RpiCommunity ausgeblendet', () => {
  const ca = bau('cyAus', "const C = { kooperieren: '#000' }; const kurzHash = () => 'abcd1234'; const cyArtVon = (hex, ev) => hex === 'cd'.repeat(32) ? 'projekt' : '';");
  assertEquals(ca({ kind: 10222, pubkey: 'cd'.repeat(32), created_at: 1, tags: [] }, {}).ty, 'projekt');
  const ev = { kind: 10222, pubkey: 'ab'.repeat(32), created_at: 1, tags: [['r', 'wss://relay.edufeed.org']] };
  const c = ca(ev, { name: '<b>Kreis</b>', about: 'x'.repeat(200), picture: 'javascript:x' });
  assertEquals(c.hex, 'ab'.repeat(32)); assertEquals(c.n, '<b>Kreis</b>'); assertEquals(c.ty, ''); assert(c.bio.length <= 92 && c.bild === '' && c.live === true);
  const cy = fn('cyRender');
  assert(!/cyCards\(hinten/.test(cy) && /cy-ohne/.test(cy) && /crHex\(c\.id\) \|\| c\.id === 'oercommunity'/.test(cy), 'Kacheln nur für Communities mit Schlüssel');
  assert(/const mitArt = live\.filter\(c => c\.ty\);/.test(cy) && /const vorn = \[\.\.\.mitArt\]\.sort\(/.test(cy) && /`\$\{mitArt\.length\} Communities mit Schlüssel`/.test(cy), 'Übersicht zeigt Communities ohne Art');
  assert(/npub1gc2zfp/.test(s) && /ausgeblendet|RpiCommunity/.test(block(/const CY_HEX[\s\S]*?\n  \]\)?;/) + fn('cyLaden')), 'RpiCommunity ausgeblendet');
  assert(html.includes('id="v-communities" data-stand="stand:26.10.2026 · Texte teils Beispiel"'), 'Startwert bleibt');
});

Deno.test('Communities live: echter Knopf „Beitreten“ statt Beispiel-Folgen, keine Persona', () => {
  const stubs = "const cyBtn = c => '<button data-cyf=\"' + c.id + '\">Folgen</button>'; const akKnopf = (was, ziel, label) => '<button data-ak=\"' + was + '\" data-ziel=\"' + ziel + '\">' + label + '</button>';"
    + "const cyAv = () => ''; const cyRel = () => ''; const SHIELD = ''; const PARTNERS = []; const CY = [{ id: 'relilab' }]; const CO_SCHLUESSEL = [{ id: 'relilab' }];";
  const cc = bau('cyCards', stubs), H = 'ab'.repeat(32);
  const mitSchluessel = cc([{ id: 'relilab', n: 'relilab', bio: '', back: '', m: 3, hex: H, live: true, mine: 'Mitglied' }], true, null, true);
  assert(mitSchluessel.includes(`data-ak="beitreten" data-ziel="${H}"`) && !/data-cyf/.test(mitSchluessel) && !/Mitglied ✓|Folge ich/.test(mitSchluessel), 'live mit Schlüssel: Beitreten, keine Persona');
  const ohne = cc([{ id: 'oercommunity', n: 'OER', bio: '', back: '', m: 0, mine: 'folge ich' }], true, null, true);
  assert(!/data-cyf|data-ak/.test(ohne), 'live ohne Schlüssel: kein Knopf');
  assert(/data-cyf/.test(cc([{ id: 'relilab', n: 'relilab', bio: '', back: '', m: 3 }], true)), 'eingebetteter Stand: Beispiel-Knopf bleibt');
  // Kachel: vorn kein Knopf, Katalog oben auf der Rückseite, die Kachel selbst ist kein Link, Einzahl bei einem Mitglied
  const vorn = mitSchluessel.split('cy-f cy-back')[0], hinten = mitSchluessel.split('cy-f cy-back')[1];
  assert(!/<button|data-ak/.test(vorn) && /data-ak="beitreten"/.test(hinten), 'Knopf steht auch auf der Vorderseite');
  assert(/<div class="cy-kopf"><small>Über die Community<\/small><a class="cy-katalog" href="#community\?c=relilab&zu=katalog">Katalog ›<\/a><\/div>/.test(hinten) && hinten.indexOf('cy-katalog') < hinten.indexOf('data-cyopen'), 'Katalog steht nicht oben');
  assert(/>3 Mitglieder</.test(hinten) && />1 Mitglied</.test(cc([{ id: 'x', n: 'x', bio: '', back: '', m: 1, hex: H, live: true }], true, null, true)), 'Einzahl');
  const klick = block(/document\.getElementById\('cyGrid'\)\.addEventListener\('click'[\s\S]*?\n  \}\);/);
  assert(!/go\('community\?c=' \+ c\.id/.test(klick) && !/go\(c\.dataset\.ziel\)/.test(klick) && /if \(!matchMedia\('\(hover: none\)'\)\.matches\) return;/.test(klick) && /if \(!war\) c\.classList\.add\('flip'\)/.test(klick), 'Kachel führt beim Klick noch irgendwohin');
  assert(/\.cy-back \.cy-follow,\.cy-back \.an-knopf\{margin-top:14px\}/.test(html) && !/\.cy-card\{[^}]*cursor:pointer/.test(html), 'Abstand zwischen den Knöpfen, kein Zeiger auf der Kachel');
  const r = fn('cyRender');
  assert(/cyCards\(\[\.\.\.vorn, \.\.\.schau\], true, null, true\)/.test(r) && /live \? !!\(istHex64\(c\.hex\) && akZustand\('beitreten', c\.hex\)\) : cyFollow\.has\(c\.id\)/.test(r), 'live: echter Knopf und „meine“ aus der eigenen Mitgliedsliste');
  assert(/\$\{hx \? '' : `<button type="button" class="cr-fol/.test(fn('crRender')), 'Raum mit Schlüssel: kein Beispiel-Folgen');
  assert(/'communities'\) cyRender\(\)/.test(fn('akZeichnen')), 'nach dem Beitreten neu zeichnen');
});

Deno.test('Ökosystem als Blume: Kelch, fünf Blätter, ähnlich Verbundene, Aktionen im Kelch', () => {
  assert(/id="ozBuehne"/.test(html) && /id="ozWeg"/.test(html) && /<dialog id="ozAlle"/.test(html) && !/id="ozReihen"/.test(html) && !/oz-karte/.test(html), 'Bühne, Weg und Dialog statt Reihen');
  assert(/OZ_TYPEN\.forEach\(k =>/.test(fn('ozBuehne')) && /const OZ_TYPEN = \['material', 'event', 'news', 'community', 'person'\]/.test(s) && /const OZ_WINKEL = \{ material: 0, event: 72, news: 144, community: 216, person: 288 \}/.test(s) && /bl-calyx/.test(fn('ozBuehne')), 'fünf Blätter wie die Grundnavigation und Kelch');
  const ae = bau('ozAehnlich');
  const ents = new Map(['p:a', 'p:b', 'p:c', 'c:x', 'c:y', 'm:1'].map((id) => [id, { id, typ: id[0] === 'p' ? 'person' : id[0] === 'c' ? 'community' : 'material' }]));
  const kanten = new Map<string, Set<string>>();
  [['p:a', 'c:x'], ['p:a', 'c:y'], ['p:b', 'c:x'], ['p:b', 'c:y'], ['p:c', 'c:y'], ['p:a', 'm:1']].forEach(([x, y]) => { for (const [u, v] of [[x, y], [y, x]]) { if (!kanten.has(u)) kanten.set(u, new Set()); kanten.get(u)!.add(v); } });
  assertEquals(ae(kanten, ents, 'p:a', 'person'), [['p:b', 2], ['p:c', 1]]);
  assertEquals(ae(kanten, ents, 'c:x', 'community'), [['c:y', 2]]);
  assertEquals(ae(kanten, ents, 'm:1', 'material'), []);
  const l = fn('ozListeTyp');
  assert(/'start' : 'treffer'/.test(l) && /art: 'nachbar'/.test(l) && /ozAehnlich\(/.test(l) && (l.match(/hier\(|\(hier\)/g) || []).length >= 4 && /ozSichtbar\(e\) && ozBlattVon\(e\) === blatt/.test(l) && /direkt verbunden/.test(l), 'drei Arten, jede mit Sichtbarkeitsregel');
  const k = fn('ozKelch');
  assert(/akKnopf\('folgen'/.test(k) && /akKnopf\('beitreten'/.test(k) && /akKnopf\('zusagen'/.test(k) && /akKnopf\('vielleicht'/.test(k) && /akKnopf\('gefaellt'/.test(k) && /esc\(href\)/.test(k) && /rel="noopener"/.test(k), 'Aktionen und Link im Kelch');
  assert(/prefers-reduced-motion/.test(fn('ozFliegen')) && /ozWeg\.length > 7/.test(fn('ozWegMerken')) && /CUR = ozAdresse\(\);/.test(fn('ozRoute')) && /'\?wahl=' \+ encodeURIComponent\(ozWahl\)/.test(fn('ozAdresse')), 'Bewegung abschaltbar, Weg begrenzt, Route');
  assert(/@media \(max-width:760px\)\{\s*\.bl-wrap/.test(html) && /max-width:760px/.test(s.slice(s.indexOf('const ozSchmal'), s.indexOf('const ozSchmal') + 80)), 'schmale Schirme: Blätter untereinander');
});

Deno.test('cyLaden: keine eigene Profilabfrage, Konten stehen in der Beziehungsabfrage', () => {
  assert(!/hubFetch\(/.test(fn('cyLaden')) && !/communities:profile/.test(s), 'cyLaden holt nichts nach');
  assert(/daten\.communities\.map\(ev => ev\.pubkey\), \.\.\.daten\.mitgliedschaften/.test(fn('bzLaden')), 'Community-Konten stehen vorn in der Profilabfrage von bzLaden');
});

Deno.test('pkEintrag: Sätze je Kind, Kommentar als Text, ohne Ziel null', () => {
  const pe = bau('pkEintrag', fn('aTagLesen') + fn('repostZiel') + "const bzProfil = () => null; const bech32 = () => 'npub1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'; const CO_SCHLUESSEL = [];");
  const A = 'aa'.repeat(32), C = 'cc'.repeat(32);
  const ents = new Map([[`m:30142:${A}:m1`, { id: `m:30142:${A}:m1`, typ: 'material', ev: { kind: 30142, pubkey: A, tags: [['d', 'm1'], ['name', 'Gen 1 <b>']] }, pk: A }], ['c:' + C, { id: 'c:' + C, typ: 'community', pk: C }]]);
  const g = { ents, kanten: new Map() };
  const k = pe({ id: 'k1', kind: 1111, pubkey: A, created_at: 5, content: '<script>x</script> gut', tags: [['K', '30142'], ['A', `30142:${A}:m1`], ['a', `30142:${A}:m1`]] }, g);
  assert(k && /hat zu/.test(k.html) && /&lt;script&gt;/.test(k.html) && !/<script/.test(k.html) && /Gen 1 &lt;b&gt;/.test(k.html), 'Kommentar maskiert');
  assertEquals(pe({ id: 'k2', kind: 7, pubkey: A, created_at: 6, content: '+', tags: [['e', 'ff'.repeat(32)]] }, g), null, 'ohne Ziel null');
  const r = pe({ id: 'k3', kind: 16, pubkey: A, created_at: 7, tags: [['a', `30142:${A}:m1`], ['h', C]] }, g);
  assert(r && /geteilt/.test(r.html) && r.bezug.includes('c:' + C) && r.bezug.includes('p:' + A), 'Repost mit Community');
});

Deno.test('Protokoll live: nur Brauchbares, gekappt, Ökosystem nur bei geändertem Gefüge', () => {
  const pb = bau('pkBrauchbar', fn('aTagLesen') + fn('repostZiel'));
  const A = 'aa'.repeat(32), C = 'cc'.repeat(32), F = '99'.repeat(32), M = 'dd'.repeat(32), comm = new Set([C]);
  const g = { ents: new Map([[`m:30142:${A}:m1`, { id: `m:30142:${A}:m1`, typ: 'material', pk: A, ev: { id: M, kind: 30142, pubkey: A, tags: [['d', 'm1']] } }], ['c:' + C, { id: 'c:' + C, typ: 'community', pk: C }]]), kanten: new Map() };
  const ev = (kind: number, tags: string[][], content = 'x', id = 'e' + Math.random()) => ({ id, kind, pubkey: A, created_at: 1, content, tags });
  assert(pb(ev(1, [['h', C]]), g, comm), 'kind 1 in bekannter Community');
  assert(!pb(ev(1, []), g, comm) && !pb(ev(1, [['h', F]]), g, comm) && !pb(ev(1, [['h', C]], '  '), g, comm), 'kind 1 ohne bekannte Community oder ohne Text fällt weg');
  assert(!pb(ev(4, [['h', C]]), g, comm) && !pb(ev(30001, [['d', 'x']]), g, comm), 'Kinds, die das Protokoll nicht zeigt');
  assert(pb(ev(7, [['e', M]], '+'), g, comm) && pb(ev(7, [['a', `30142:${A}:m1`]], '+'), g, comm), 'Reaktion auf bekanntes Ziel');
  assert(!pb(ev(7, [['e', 'ff'.repeat(32)]], '+'), g, comm) && !pb(ev(31925, [['a', `31923:${A}:t9`], ['status', 'accepted']]), g, comm), 'Reaktion und Zusage ohne bekanntes Ziel fallen weg');
  assert(pb(ev(1111, [['A', `30142:${A}:m1`]], 'gut'), g, comm) && !pb(ev(1111, [['A', `30142:${A}:m1`]], ''), g, comm), 'Kommentar nur mit Ziel und Text');
  assert(pb(ev(16, [['a', `30142:${A}:m1`], ['h', C]]), g, comm) && !pb(ev(16, [['e', 'ff'.repeat(32)]]), g, comm), 'Repost nur mit bekanntem Ziel');
  assert(pb(ev(30000, [['d', 'communities'], ['p', C]]), g, comm) && !pb(ev(30000, [['d', 'communities'], ['p', F]]), g, comm) && !pb(ev(30000, [['d', 'andere'], ['p', C]]), g, comm), 'Beitritt nur zu bekannter Community');
  assert(pb(ev(30142, [['d', 'neu']]), g, comm) && !pb(ev(30142, []), g, comm), 'eigene Inhalte mit d');
  assert(pb(ev(7, [['e', 'ff'.repeat(32)]], '+'), null, comm), 'vor dem ersten Gefüge zählt nur die Form');
  const kap = bau('pkKappen'), ich = 'ee'.repeat(32);
  const liste = Array.from({ length: 700 }, (_, i) => ({ id: 'i' + i, pubkey: i === 3 ? ich : A })), gesehen = new Set(liste.map((e) => e.id)), marke = new Map(liste.map((e) => [e.id, 1]));
  kap(liste, gesehen, marke, 500, ich);
  assertEquals(liste.length, 500); assert(liste.some((e) => e.id === 'i3'), 'eigenes Event bleibt');
  assertEquals(liste[1].id, 'i201', 'die ältesten fremden gehen zuerst'); assertEquals(liste.at(-1)!.id, 'i699');
  assertEquals(gesehen.size, 500); assert(gesehen.has('i699') && !gesehen.has('i0'), 'gesehene Kennungen: älteste hinaus');
  assert(!marke.has('i0') && marke.has('i699'), 'Marken mit ihrem Event');
  const le = fn('pkLiveEvent'), bu = fn('pkBuendeln'), nz = fn('ozNachzeichnen');
  assert(/pkBrauchbar\(ev, /.test(le) && le.indexOf('pkBrauchbar') < le.indexOf('pkNeu.push'), 'pkLiveEvent verwirft vor dem Sammeln');
  assert(/pkKappen\(pkLive, pkGesehen, pkMarke, PK_MAX, ICH\.hex\)/.test(bu) && /const PK_MAX = 500/.test(s), 'pkBuendeln kappt');
  assert(/bzMass\(ozGefuege\) !== vorher\) ozNachzeichnen\(\)/.test(bu) && !/ozRender\(\)/.test(bu), 'Ökosystem nur bei geändertem Gefüge');
  assert(/input, select, textarea/.test(nz) && /ozVeraltet = true/.test(nz), 'nicht bei Fokus in einem Eingabefeld');
});

Deno.test('Mitmachen: Ansicht, Abfrage, Zustände, Protokoll im Ökosystem', () => {
  assert(/id="v-mitmachen" data-stand="nachbau:/.test(html) && /'mitmachen'/.test(block(/function route\(\)[\s\S]*?window\.scrollTo/)), 'Ansicht und Route');
  const l = fn('pkLaden');
  assert(/hubFetch\('mitmachen', \[\{ kinds: \[1111\], '#K': \['30142', '30023', '31922', '31923'\], limit: 100 \}, \{ kinds: \[1\], '#h': CO_SCHLUESSEL\.map/.test(l), 'zwei Filter, feste Mengen');
  const r = fn('pkRender');
  assert(/Noch kein Gespräch/.test(r) && /antworten gerade nicht|Relays nicht erreichbar/.test(r) && /keine Live-Verbindung/.test(r) && /· verbunden mit/.test(r), 'Zustände');
  assert(/hubAbonnieren\('protokoll', \[\{ kinds: PK_KINDS/.test(s) && /id="ozProtokoll"/.test(html), 'Subscription und Streifen');
  assert(!/mdSeite\(/.test(r) && !/mdSeite\(/.test(fn('pkEintrag')), 'Kommentare nie als Markdown');
});

Deno.test('Keine Attrappen im Markup', () => {
  assert(!/Auf Instagram folgen/.test(html) && !/data-todo="Suche"/.test(html), 'Attrappen entfernt');
});

Deno.test('Suche im Ökosystem: Materialien auch über Beschreibung und Schlagworte, Relay-Funde passen immer', () => {
  const mpMaterial = (ev: any) => ({ t: tagWert(ev, 'name'), x: tagWert(ev, 'description'), fach: '', stufe: '', art: '' });
  const baue = (fund: any) => new Function('tagWerte', 'mpMaterial', 'ozName', 'ozEntesc', 'ozSuchFund', fn('ozSuchtext') + fn('ozPasst') + '; return ozPasst;')(tagWerte, mpMaterial, (e: any) => e.titel || tagWert(e.ev, 'name'), (t: string) => t, fund);
  const passt = baue({ q: '', ids: new Set() });
  const mat = { id: 'm:1', typ: 'material', ev: { kind: 30142, tags: [['name', 'Schulgottesdienst'], ['description', 'Wie buchstabiert man Advent?'], ['keywords', 'Kirchenjahr']] } };
  const person = { id: 'p:1', typ: 'person', titel: 'Advent Beispiel' }, andere = { id: 'p:2', typ: 'person', titel: 'Jemand' };
  assert(passt(mat, 'advent') && passt(mat, 'kirchenjahr') && passt(mat, 'schulgottesdienst advent'), 'Material: Titel, Beschreibung, Schlagwort, mehrere Wörter');
  assert(!passt(mat, 'advent ostern') && passt(person, 'advent') && !passt(andere, 'advent') && passt(andere, 'a'), 'jedes Wort muss passen; Personen über den Namen; unter zwei Zeichen passt alles');
  assert(baue({ q: 'frieden', ids: new Set(['p:2']) })(andere, 'frieden') && !baue({ q: 'krieg', ids: new Set(['p:2']) })(andere, 'frieden'), 'Fund des Relays gilt nur für sein Wort');
  const l = fn('ozSuchLaden');
  assert(/search: q \+ ' fit:only', limit: 100/.test(l) && /relays: \[OZ_SUCH_RELAY\]/.test(l) && /q\.length < 3/.test(l) && /setTimeout\(/.test(l) && /istHex64\(ev\.pubkey\)/.test(fn('ozSuchMerk')), 'Wortsuche: ein Relay, ab drei Zeichen, verzögert, nur gültige Schlüssel, nur Passendes');
  // weniger Passendes kommt erst auf Wunsch, einmal je Wort, und steht in der Trefferliste hinten
  const rs = fn('ozSuchRest'), rz = fn('ozRestZeigen');
  assert(/search: q \+ ' fit:rest', limit: 100/.test(rs) && /if \(!q \|\| f\.rest \|\| f\.restLauf\) return;/.test(rs) && /filter\(id => !f\.ids\.has\(id\)\)/.test(rs), 'Rest: eigene Abfrage, einmal, ohne die passenden');
  assert(/b\.hidden = !\(q\.length >= 3 && f\.q === q && !f\.rest && !ozWahl\)/.test(rz) && /id="ozRest" hidden>Weniger passende Materialien zeigen ›</.test(html) && /closest\('#ozRest'\)\) ozSuchRest\(\)/.test(s), 'Knopf für den Rest');
  assert(/if \(rest && rest\.has\(e\.id\)\) return 3;/.test(fn('ozSucheRender')) && /weniger passende Materialien\./.test(fn('ozSucheRender')), 'Rest steht hinten und wird gezählt');
  assert(/\.\.\.ozSuchMat\.values\(\)/.test(fn('bzQuellen')) && /ozPasst\(e, q\)/.test(fn('ozListeTyp')) && /ozPasst\(e, q\)/.test(fn('ozSucheRender')), 'Funde fließen ins Gefüge, Blätter und Suchblatt nutzen dieselbe Regel');
});

Deno.test('Termine nennen ihre Mitwirkenden, wie sie am Termin stehen', () => {
  const mit = new Function(fn('terminMit') + '; return terminMit;')();
  assertEquals(mit({ m: [] }), ''); assertEquals(mit({}), '');
  assertEquals(mit({ m: ['A'] }), 'Mit A'); assertEquals(mit({ m: ['A', 'B', 'C'] }), 'Mit A, B und C');
  assertEquals(mit({ m: ['A', 'B', 'C', 'D', 'E', 'F'] }), 'Mit A, B, C, D und 2 weiteren');
  const t = fn('evToTermin');
  assert(/'performer:name'/.test(t) && /'contributor:name'/.test(t) && /new Set\(/.test(t), 'Namen aus performer und contributor, ohne Doppelte');
  assert((s.match(/class=\\?"t-mit\\?"/g) || []).length >= 1 && /\.t-mit\{/.test(html), 'kurze Listen und Terminkarte zeigen die Zeile');
});

Deno.test('Materialblatt: Filter nach Stufe und Art, Einklappen auf schmalen Schirmen, Hinweis auf mehr', () => {
  const ambWerte = (ev: any, feld: string) => tagWerte(ev, feld + ':prefLabel:de').map((label: string) => ({ id: label, label }));
  const F = { stufe: '', art: '' };
  const filtern = new Function('ambWerte', 'ozMatF', 'OZ_MATF', fn('ozMatWerte') + fn('ozMatFiltern') + '; return ozMatFiltern;')(ambWerte, F, { stufe: 'educationalLevel', art: 'learningResourceType' });
  const m = (id: string, stufe: string[], art: string) => ({ e: { id, ev: { kind: 30142, tags: [...stufe.map((x) => ['educationalLevel:prefLabel:de', x]), ['learningResourceType:prefLabel:de', art]] } } });
  const l = { art: 'start', zeilen: [m('1', ['Primarstufe'], 'Arbeitsblatt'), m('2', ['Primarstufe', 'Sekundarstufe I'], 'Video'), m('3', ['Sekundarstufe I'], 'Video'), { e: { id: '4', ev: { kind: 30023, tags: [] } } }] };
  assertEquals(filtern('event', l), l);
  let r = filtern('material', l);
  assertEquals([r.zeilen.length, r.alle, r.wahl.stufe.length, r.wahl.art[0]], [4, 4, 2, ['Video', 2]]);
  F.stufe = 'Primarstufe'; r = filtern('material', l);
  assertEquals(r.zeilen.map((x: any) => x.e.id), ['1', '2']);
  F.art = 'Video'; assertEquals(filtern('material', l).zeilen.map((x: any) => x.e.id), ['2']);
  F.stufe = 'Gibt es nicht'; F.art = ''; assertEquals([filtern('material', l).zeilen.length, F.stufe], [4, '']);
  const zu = (schmal: boolean, wahl: string, q: string, klapp: Record<string, boolean>) => new Function('ozSchmal', 'ozWahl', 'ozQ', 'ozKlapp', fn('ozZu') + '; return ozZu;')(() => schmal, wahl, q, klapp);
  assert(!zu(false, '', '', {})('event') && zu(true, '', '', {})('event') && !zu(true, '', '', {})('material'), 'breit nie zu; schmal ohne Auswahl nur Material offen');
  assert(!zu(true, 'm:1', '', {})('person') && !zu(true, '', 'advent', {})('person') && !zu(true, '', '', { event: false })('event') && zu(true, 'm:1', '', { person: true })('person'), 'Auswahl und Suchwort öffnen; eigene Wahl gilt');
  const b = fn('ozBlatt'), h = fn('ozMehrHinweis');
  assert(/data-oz-f=/.test(b) && /aria-expanded=/.test(b) && /aria-controls=/.test(b) && /b\.liste\.hidden = zu/.test(b) && /ozMehrHinweis\(l\)/.test(b), 'Blatt: Filterfelder, Klappknopf mit Zustand, Hinweis');
  assert(/MP_GRENZE/.test(h) && /ozSuchFund\.voll/.test(h) && /voll: evs\.length >= 100/.test(fn('ozSuchLaden')), 'Hinweis nur, wenn die Grenze erreicht ist');
  const sz = fn('ozSatz');
  assert(/Veröffentlicht von/.test(sz) && /ozSichtbar\(von\)/.test(sz) && /bzNachbarn\(/.test(sz) && /ozSatz\(e\)/.test(fn('ozKelch')), 'Kelch nennt Herkunft und Communities nur aus sichtbaren Kanten');
});

Deno.test('Ökosystem-Blume gleicht der Grundnavigation: Blätter, Farben, Zuordnung, Beschriftung der Links', () => {
  const blatt = new Function(fn('ozBlattVon') + '; return ozBlattVon;')();
  assertEquals(['person', 'community', 'event'].map((typ) => blatt({ typ })), ['person', 'community', 'event']);
  assertEquals([blatt({ typ: 'material', ev: { kind: 30023 } }), blatt({ typ: 'material', ev: { kind: 30142 } }), blatt({ typ: 'material' })], ['news', 'material', 'material']);
  assert(/const OZ_BLATT = \{ material: 'Material', event: 'Termine', news: 'News', person: 'Personen', community: 'Communities' \}/.test(s), 'Namen wie in der Grundnavigation');
  for (const [typ, farbe] of [['material', 'material'], ['event', 'termine'], ['news', 'news'], ['person', 'menschen'], ['community', 'gespraeche']]) assert(new RegExp(`#v-oekosystem \\[data-typ="${typ}"\\]\\{--tc:var\\(--n-${farbe}\\)`).test(html), 'Farbe ' + typ);
  const wort = new Function(fn('ozLinkWort') + '; return ozLinkWort;')();
  assertEquals([wort('#material?d=x'), wort('#news?b=x'), wort('https://oer.community/alpika-tagung-2026/')], ['Ansehen', 'Ansehen', 'Zur Quelle']);
  assert(!/edufeed\.org/.test(fn('ozLink')) && !/Im Datenraum ansehen/.test(s) && /return '#news\?b=' \+ encodeURIComponent\(e\.pk \+ ':' \+ d\);/.test(fn('ozLink')) && /zuschnittCyId\(e\.pk\)/.test(fn('ozLink')), 'Ein Eintrag im Ökosystem führt zum Ansehen auf eine andere Instanz');
  assert(!/Bei edufeed ansehen ›<\/a>/.test(s) && !/Details auf edufeed/.test(s) && /t\.src \|\| t\.u;/.test(fn('ozLink')) && /return id \? '#community\?c=' \+ id : '';/.test(fn('ozLink')), 'Links nennen die Quelle, Termine führen zuerst dorthin, Communities bleiben auf dieser Seite');
  const li = fn('ozListe');
  assert(/ozListeTyp\(blatt === 'news' \? 'material' : blatt, blatt\)/.test(li) && !/ozAktivListe|ozMenschArt|data-oz-m/.test(s), 'je Ding ein Blatt: keine Aktivitäten, keine Wahl zwischen Personen und Communities (ADR-0020)');
  assert(/id="ozSuche"/.test(html) && /id="ozTrefferZeile" role="status"/.test(html) && /ozTreffer\[0\]\.id/.test(s), 'Suchfeld über der Blume, Zahl der Treffer als Meldung, Eingabetaste wählt den ersten');
});

Deno.test('Oberfläche nennt den Dienst nicht beim Namen: Datenraum statt edufeed, Links bleiben', () => {
  const s = html;
  for (const alt of ['Bei edufeed', 'bei edufeed', 'n der edufeed-App', 'Eigene edufeed-App', 'Betrieb der edufeed-App', '<b>Chat aus den edufeed-Räumen', 'edufeed-Logik', 'edufeed-Dokumentation', 'auf edufeed', '(edufeed)', '(edufeed.org)']) assert(!s.includes(alt), alt);
  assert(!/Quelle: [^<]*edufeed/.test(s) && !/Materialien, wss:/.test(s) && !/· blossom\.edufeed\.org ·/.test(s), 'Quellenzeilen ohne Adressen');
  assert(!/\['edufeed', 'offene Bildungsdaten/.test(s) && !/'edufeed': \[\['Infrastruktur'\]/.test(s), 'kein Partner-Eintrag');
  assert(!/Im Datenraum öffnen ›/.test(s) && !/Im Datenraum ansehen/.test(s) && /Im Datenraum ändern/.test(s), 'Zum Ansehen oder Öffnen führt noch ein Link auf eine andere Instanz');
  assert(!/https:\/\/edufeed\.org\/(c\/|\$\{|' \+)/.test(s), 'Eine Adresse der anderen Instanz steht noch als Ziel in der Seite');
  assert(/u: terminAdr\(ev\)/.test(s) && /return '#termin\?a=' \+ encodeURIComponent\(adr\);/.test(s) && /<dialog class="pb-dialog tm-dialog" id="terminAnsicht" aria-labelledby="tmTitel">/.test(s) && /a\[href\^="#termin\?a="\]/.test(s), 'Ein Termin öffnet sich nicht auf dieser Seite');
  assert(/\.\.\.\(e\.src \? \['URL:' \+ e\.src\] : \[\]\)/.test(s), 'Die Kalenderdatei nennt eine andere Instanz statt der Veranstalterseite');
  assert(!/sichereUrl\('https:\/\/edufeed\.org\/' \+ npub\)/.test(s) && !/edufeed\.org\/\$\{naddr\(m\.d, m\.pk, 30142\)\}/.test(s), 'Personenseite oder Materialseite schickt zum Ansehen auf eine andere Instanz');
  assert(!/edufeed\.org/.test(fn('eintragKarte').split('31923')[1] || 'edufeed.org') && /'#news\?b=' \+ encodeURIComponent\(ev\.pubkey \+ ':' \+ d\)/.test(fn('eintragKarte')), 'Eine Karte in Katalog oder Profil schickt einen Beitrag auf eine andere Instanz');
});

