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


Deno.test('terminLogik und terminMerkmale: fehlende Tags', () => {
  const relilab = '48706e89'.padEnd(64, '0');
  const extra = `const KAL_HEX = new Map([['${'f6'.repeat(32)}', { logik: 'labor' }], ['${'65'.repeat(32)}', { logik: 'institut' }]]); const RL_HEX = '${relilab}';`;
  const tl = bau('terminLogik', extra), tm = bau('terminMerkmale');
  const ev = (pk: string, tags: string[][]) => ({ pubkey: pk, tags });
  assertEquals(tl(ev('f6'.repeat(32), [])), 'labor');
  assertEquals(tl(ev('65'.repeat(32), [['t', 'Relilab']])), 'labor', 't=relilab zählt als Labor');
  assertEquals(tl(ev('65'.repeat(32), [['h', relilab]])), 'labor');
  assertEquals(tl(ev('65'.repeat(32), [])), 'institut'); assertEquals(tl(ev('00'.repeat(32), [])), 'institut');
  assertEquals(tm(ev('', [])), { online: null, anmeldung: null, kostenfrei: null });
  assertEquals(tm(ev('', [['location', 'Zoom: https://relilab.org/live'], ['registrationUrl', 'https://x.org/a'], ['price', '0', 'EUR']])), { online: true, anmeldung: true, kostenfrei: true });
  assertEquals(tm(ev('', [['location', 'Evangelische Akademie Frankfurt'], ['price', '25', 'EUR'], ['registrationUrl', 'javascript:x']])), { online: false, anmeldung: null, kostenfrei: false });
});

Deno.test('kalLaden: eine Abfrage für Kalender und rpi-virtuell, feste Quellen', async () => {
  const q = block(/const KAL_QUELLEN = \[[\s\S]*?\n  \];/);
  assertEquals((q.match(/npub1[0-9a-z]{58}/g) || []).length, 14); assert(!/npub1f7jar/.test(q), 'kein persönlicher Schlüssel als Quelle');
  const k = block(/function kalLaden\(\)[\s\S]*?\n  \}/);
  assert(/hubFetch\('kalender', \[/.test(k) && /logik === 'labor'/.test(k) && (k.match(/since:/g) || []).length >= 3 && (k.match(/limit: 500/g) || []).length === 2 && /authors: labor/.test(k) && /authors: andere/.test(k) && /'#h': CO_SCHLUESSEL\.map/.test(k) && /RT_RAW/.test(k), 'zwei Filter, Schnappschuss gemischt');
  assert(!/amb-relay/.test(k) && !/groups\.edufeed\.org|GRUPPEN_RELAY/.test(k));
  assert(/Relay-Grenze erreicht/.test(fn('kaRender')), 'Grenze sichtbar');
  const rv = block(/function rvOpen\(qs\)[\s\S]*?\n  \}/);
  assert(/RT_RAW\.filter\(ev => RT_HEX\[ev\.pubkey\]\)/.test(s), 'relilab filtert den Schnappschuss');
  assert(/'termine\.finden': 'finden\/fortbildungen'/.test(s), 'Konsole');
  assert(/id="v-fortbildungen"/.test(html) && /keine Angabe/.test(block(/function kaRender\(\)[\s\S]*?\n  \}/)), 'Ansicht und ehrliche Merkmale');
  const t = await Deno.readTextFile(new URL('../tools/schnappschuss.ts', import.meta.url));
  assert(new Set(t.match(/npub1[0-9a-z]{58}/g) || []).size >= 14, 'Schnappschuss kennt alle Quellen');
  assert(/#finden\/fortbildungen/.test(await Deno.readTextFile(new URL('../../docs/navigation.md', import.meta.url))));
});

Deno.test('profilAus: maskiert, sichere Adressen, Bots erkannt', () => {
  const pa = bau('profilAus', block(/  function bech32\([^)]*\) \{[\s\S]*?\n  \}/));
  const ev = (c: unknown) => ({ pubkey: 'ab'.repeat(32), content: typeof c === 'string' ? c : JSON.stringify(c), tags: [] });
  const p = pa(ev({ name: '<b>Ada</b>', about: 'x'.repeat(400), picture: 'data:image/png;base64,AAA', website: 'https://ada.example', nip05: 'ada@example.org', bot: true }));
  assert(p.name === '&lt;b&gt;Ada&lt;/b&gt;' && p.about.length <= 162 && p.bild === '' && p.web === 'https://ada.example' && p.nip05 === 'ada@example.org' && p.bot === true && /^npub1/.test(p.npub));
  assertEquals(pa(ev('{kaputt')), null); assertEquals(pa(ev({ about: 'ohne Namen' })), null);
  assertEquals(pa(ev({ name: 'A', nip05: 'kein mail' })).nip05, '');
});

Deno.test('peLaden: zwei Abfragen, feste Autoren; Personen und Person: Rückfall Teamseite, Folgen deaktiviert', () => {
  const l = block(/function peLaden\(\)[\s\S]*?\n  \}/);
  assert(/hubFetch\('personen', \[\{ kinds: \[30000\], authors: PERSONEN_LISTE\.autoren, '#d': \[PERSONEN_LISTE\.d\]/.test(l), 'Liste nur von festen Autoren');
  assert(/hubFetch\('personen:profile'/.test(l) && /kinds: \[0\]/.test(l) && /'#d': \['communities'\]/.test(l) && (l.match(/hubFetch\(/g) || []).length === 2, 'zweite Abfrage abhängig, keine dritte');
  assert(/istHex64\(/.test(l) && /150/.test(l), 'Schlüssel geprüft, gedeckelt');
  const r = block(/function peRender\(daten\)[\s\S]*?\n  \}/);
  assert(!/OC_TEAM/.test(r) && /e\.typ === 'person' && ozSichtbar\(e\) && !PERSONEN_AUS\.includes\(e\.pk\)/.test(r) && /antworten gerade nicht/.test(r) && /disabled aria-disabled="true"/.test(r) && /\.bot/.test(r), 'Alle Personen des Ökosystems, Ausschlussliste, Zustände, Folgen, Bots');
  const o = block(/function prOpen\(qs\)[\s\S]*?\n  \}/);
  assert(/npubToHex\(/.test(o) && /kinds: \[30142, 30023, 31923\]/.test(o) && /Kein gültiges Profil/.test(o), 'Profilseite');
  assert(/kinds: \[0\], authors: \[FO_HEX\], limit: 1/.test(o) && /antworten gerade nicht/.test(o) && /!evs\.length/.test(o), 'Profilseite im Funkloch: Gesundheitsfilter, ehrliche Meldung');
  assert(/id="v-personen" data-stand="nachbau:Personen laden/.test(html) && /const PERSONEN_AUS = \[\];/.test(s) && /ozQuellenLaden\(\)\.then\(r => \{\n      if \(lauf !== peStart\) return;/.test(s) && /id="v-person" data-stand="nachbau:/.test(html), 'Ansichten mit Stand');
  assert(/'menschen\.personen': 'kooperieren\/personen'/.test(s) && /'person'/.test(block(/function route\(\)[\s\S]*?window\.scrollTo/)), 'Konsole und Route');
});

Deno.test('ADR-0008 und README nennen die Etappe', async () => {
  const adr = await Deno.readTextFile(new URL('../../docs/adr/0008-community-inhalte-und-listen.md', import.meta.url));
  assert(/^# ADR-0008/.test(adr) && /## Status/.test(adr) && /## Entscheidung/.test(adr) && /b68eaaa5/.test(adr) && /693c69cc/.test(adr) && /d=personen/.test(adr) && /d=katalog/.test(adr) && /ohne Rollenprüfung|Mitgliederrollen/.test(adr));
  assert(!/Arbeitspaket|Meilenstein|Förderkennzeichen|Projektträger|Zwischenbericht/.test(adr), 'Projektsprache');
  const r = await Deno.readTextFile(new URL('../../README.md', import.meta.url));
  assert(/0008-community-inhalte-und-listen/.test(r) && /Sammlung/.test(r) && /Personen/.test(r), 'README');
});

Deno.test('Personenseite: Band „Gerade im Gespräch“ zeigt Anrufe und Kanäle, den Wortlaut gekürzt und als reinen Text', () => {
  const s = appScript();
  assert(/<section id="peGespraech" aria-labelledby="pgTitel"><\/section>/.test(html), 'Das Band fehlt in der Ansicht');
  assert(/hubFetch\('gespraech', \[\{ kinds: \[39000\], limit: 80 \}, \{ kinds: \[39004\], limit: 40 \}, \{ kinds: \[9, 11\], limit: 60 \}\], \{ relays: \[GRUPPEN_RELAY\], gruppen: true \}\)/.test(s), 'Das Gruppen-Relay wird nicht mit einer sparsamen Abfrage gelesen');
  const l = s.slice(s.indexOf('function grLesen('), s.indexOf('function grLaden('));
  assert(/t\[0\] === 'private' \|\| t\[0\] === 'hidden'/.test(l) && /n === '\[deleted\]'/.test(l), 'Private, versteckte oder gelöschte Kanäle werden gezeigt');
  assert(/tagWerte\(ev, 'participant'\)/.test(l) && /jetzt - ev\.created_at < 43200/.test(l) && /filter\(a => a\.wer\.length\)/.test(l), 'Anrufe ohne Teilnehmende oder alte Anrufe werden gezeigt');
  assert(/w\.length > 160 \? w\.slice\(0, 160\)/.test(l) && !/innerHTML|mdSeite/.test(l), 'Der Wortlaut aus Kanälen ist nicht gekürzt oder wird als Markup gelesen');
  const g = s.slice(s.indexOf('function peGespraech('), s.indexOf('function peSchreib('));
  assert(/\[7, 1111, 1\]\.includes\(e\.ev\.kind\)/.test(g) && /im Kanal „\$\{esc\(c\.gruppe\)\}“/.test(g) && /`: „\$\{esc\(c\.text\)\}“`/.test(g) && /bzProfil\(hex\) \? pkAutor\(hex\) : 'Jemand'/.test(g), 'Das Band zeigt Material oder Termine, oder Kanalnamen und Wortlaut ungeschützt, oder Kennungen statt Namen');
});

Deno.test('Voransicht „kontaktieren“: links die Personen, rechts das Schreibfenster, es wird nichts gesendet', () => {
  const s = appScript();
  assert(/<aside id="peSchreib" aria-labelledby="psTitel" hidden><\/aside>/.test(html) && /\.pe-kontakt \.pe-zwei\{display:grid;grid-template-columns:minmax\(260px,360px\) minmax\(0,1fr\)/.test(html), 'Die zwei Spalten fehlen');
  const f = s.slice(s.indexOf('function peSchreib('), s.indexOf('function peOpen('));
  assert(/<button type="button" class="btn" disabled aria-disabled="true">Senden<\/button>/.test(f) && /Voransicht: Nachrichten lassen sich hier noch nicht senden/.test(f), 'Senden ist nicht aus oder der Hinweis fehlt');
  assert(!/hubSenden|signEvent|localStorage|sessionStorage|new WebSocket|fetch\(/.test(f), 'Das Schreibfenster sendet oder speichert');
  assert(/data-pe-an="\$\{esc\(p\.pk\)\}" aria-pressed="\$\{p\.pk === peAn\}">Anschreiben/.test(s) && /peKontakt = pp\.has\('kontakt'\)/.test(s) && /npubToHex\(an\)/.test(s), 'Eine Person lässt sich nicht einsetzen');
});

Deno.test('Personenseite: „Nachricht schreiben“ führt in die Voransicht mit eingesetzter Person', () => {
  const r = appScript(); const f = r.slice(r.indexOf('function prRender('), r.indexOf('function prRender(') + 4000);
  assert(/d\.hex === ICH\.hex \? '<p class="an-du">Das bist du<\/p>' : akKnopf\('folgen', d\.hex, 'Folgen'\) \+ \(p\.bot \? '' : `<a class="pe-btn" href="#kooperieren\/personen\?kontakt=1&amp;an=\$\{esc\(bech32\('npub'/.test(f) && />Nachricht schreiben ›<\/a>/.test(f), 'Der Knopf fehlt, steht am eigenen Profil oder an einem automatischen Konto');
});
