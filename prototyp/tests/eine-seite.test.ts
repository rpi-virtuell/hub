// Eine Seite (ADR-0017): Suche oben, Umschalter über der Blume, vier Belegungen nach Sicht und Anmeldung, einstellbare Blume der Community (ADR-0016).
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { appScript, consoleScript, contrast, html } from './helfer.ts';
const c = consoleScript(), s = appScript();
const beleg = (name: string) => (s.match(new RegExp("registerBelegung\\('" + name + "', \\[[\\s\\S]*?\\n  \\]\\);")) || [''])[0];

Deno.test('Eine Seite: kein Entwurfsvergleich mehr, kein sichtbarer Claim', () => {
  assert(!/id="vz"|id="vLinks"|data-v="/.test(html) && !/\bVERSIONEN\b|versionSetzen|\bVERSION ===/.test(s), 'Reste des Entwurfsvergleichs');
  assert(!/Miteinander Bildung religionsbezogen machen<\/h1>/.test(html) && /\.stage h1\{position:absolute;width:1px;height:1px/.test(html), 'Claim kostet noch Platz');
  const stage = (html.match(/<section class="stage">[\s\S]*?<\/section>/) || [''])[0];
  const pos = ['id="stThemen"', 'id="startFlower"', 'id="vDrei"'].map((x) => stage.indexOf(x));
  assert(pos.every((p, i) => p > 0 && (i === 0 || p > pos[i - 1])) && !stage.includes('id="stSicht"'), 'Reihenfolge: Suche, Blume, vier Antworten; kein Umschalter auf der Startseite (ADR-0020)');
});

Deno.test('Suchschlitz: Beispiele als Platzhalter, die Suche führt auf die ganze Seite, nichts geht über der Startseite auf', () => {
  assert(/<input id="stThemenFeld" type="search"[^>]*placeholder="Advent, Frieden, relilab"/.test(html), 'Platzhalter fehlt');
  assert(!/stFeld\.addEventListener\('input'/.test(s) && /function stSuchen\(text\) \{[\s\S]*?if \(q\.length < 2\) return;[\s\S]*?feld\.value = q; ozQ = q;\s*go\('oekosystem\?q=' \+ encodeURIComponent\(q\)\);/.test(s) && /addEventListener\('submit', e => \{\s*e\.preventDefault\(\);\s*stSuchen\(stFeld\.value\);/.test(s), 'Die Suche der Startseite führt nicht gleich auf die ganze Seite');
  assert(!/oz-pop|ozPop|oz-zu|data-oz-ganz|data-oz-zu|--oz-top/.test(html), 'Reste des Suchfensters über der Startseite stehen noch in der Seite');
  assert(/art: q\.length < 2 \? 'start' : 'treffer'/.test(s) && /Treffer zu „\$\{esc\(ozQ\)\}“/.test(s), 'Treffer erscheinen nicht in jedem Blatt');
});

Deno.test('Umschalter nur in der Einstellung der Konsole: ein Schalter, gilt nur angemeldet', () => {
  assert(/<button type="button" class="st-schalter" id="stSchalter" role="switch" aria-checked="false"/.test(html), 'Schalter fehlt');
  assertEquals((html.match(/<div class="st-sicht st-sicht-probe"[\s\S]*?<\/div>/) || [''])[0].match(/<button/g)!.length, 1);
  assert(/id="konsoleFeld"><\/div>\s*<div class="st-sicht st-sicht-probe" id="stSicht"/.test(html) && /noch nicht voll nutzbar/.test(html), 'Schalter steht nicht bei der Einstellung der Konsole oder ohne Hinweis');
  assert(/setAttribute\('aria-checked', String\(SICHT === 'formen'\)\)/.test(s), 'Schalter zeigt die Sicht nicht');
  assert(/const beleg = 'eins-' \+ \(SICHT === 'formen' && LOGGED \? 'tun' : 'dinge'\) \+ '-' \+ \(LOGGED \? 'ich' : 'gast'\);/.test(s), 'Belegung folgt nicht Sicht und Anmeldung');
});

Deno.test('Von den Dingen her direkt zum Ding: fünf Blätter ohne Knospen; vom Tun her ausdifferenziert; grau ohne Anmeldung', () => {
  const d = (s.match(/registerBelegung\('eins-dinge-' \+ wer, \[[\s\S]*?\n    \]\);/) || [''])[0], t = (s.match(/registerBelegung\('eins-tun-' \+ wer, \[[\s\S]*?\n    \]\);/) || [''])[0];
  assertEquals([...d.matchAll(/blatt\('e-[a-z]+', '([^']+)', '([a-z]+)', \{ (aktion|subs)/g)].map((m) => [m[1], m[2], m[3]]), [['Material', 'material', 'aktion'], ['Termine', 'termine', 'aktion'], ['News', 'news', 'aktion'], ['Communities', 'communities', 'aktion'], ['Personen', 'menschen', 'aktion']], 'von den Dingen her führt ein Blatt nicht direkt zum Ding');
  assertEquals([...t.matchAll(/(?:tun|blatt)\('t-[a-z]+', '([a-z]+)'/g)].map((m) => m[1]), ['finden', 'teilen', 'erstellen', 'mitreden', 'bearbeiten']);
  assert(/\[false, true\]\.forEach\(an => \{/.test(s) && /!an && NUR_ANGEMELDET\.includes\(id\) \? \{ stand: 'anmelden' \} : null/.test(s), 'ohne Anmeldung sind die Erweiterungen nicht ausgegraut');
  assert(/anmelden: \{ fill: '#C9CED6', text: '#2B2F36' \}/.test(c) && /anmelden: 'anmelden' \}/.test(c), 'graue Knospe sagt nicht, dass die Anmeldung fehlt');
  assert(/function standardAktion\(d, ctx\) \{\n    if \(brauchtAnmeldung\(d\)\) return false;/.test(s), 'graue Knospe führt nicht zuerst zur Anmeldung');
  for (const k of ['gespraeche.oeffentlich', 'gespraeche.communities', 'gespraeche.eigenes']) assert(s.includes(`if (d.action === '${k}')`), 'Ziel fehlt: ' + k);
  assert(/'gespraeche\.chat', 'Chat', \{ stand: 'offen' \}/.test(s) && (s.match(/groups\.edufeed\.org/g) || []).length === 1 && (s.match(/gruppen: true/g) || []).length === 2, 'Chat ist nicht als „bald“ gezeichnet, oder das Gruppen-Relay wird an mehr als zwei Stellen gelesen');
});

Deno.test('Tun auf der Seite des Dings: Knöpfe im Materialpool, im Kalender und bei den Gesprächen', () => {
  const tun = (s.match(/const TUN = \{[\s\S]*?\n  \};/) || [''])[0];
  assert(/materialpool: \['material'/.test(tun) && /fortbildungen: \['termine'/.test(tun) && /mitmachen: \['gespraeche'/.test(tun), 'Seite ohne Tun');
  assert(/'material\.teilen', 'veröffentlichen'/.test(tun) && /'material\.erstellen', 'erstellen'/.test(tun) && /'termine\.erstellen', 'veröffentlichen'/.test(tun), 'Tun fehlt');
  assert(/view\.prepend\(z\)/.test(s) && /const b = e\.target\.closest\('\[data-tun\]'\); if \(b\) standardAktion\(/.test(s), 'Knopf führt nicht in die Standardkette');
});

Deno.test('Farbnavigation: eine Farbe je Inhaltsart aus dem Erscheinungsbild des Instituts', () => {
  assert(/--n-ich:#0073AA;--n-material:#85992C;--n-termine:#DAB000;--n-menschen:#AF4112;--n-gespraeche:#B549F0;--n-news:#F1693E;/.test(html), 'Farbwerte fehlen');
  assert(/material: \['#85992C', '#1B2400'\], termine: \['#DAB000', '#2B1A00'\], news: \['#F1693E', '#2B1000'\], gespraeche: \['#B549F0', '#1B0A2A'\]/.test(c), 'Blume trägt die Farben nicht');
  assert(/\[data-typ="material"\]\{--tc:var\(--n-material\)/.test(html) && /\[data-typ="event"\]\{--tc:var\(--n-termine\)/.test(html) && /\[data-typ="person"\]\{--tc:var\(--n-menschen\)/.test(html), 'Ökosystem trägt andere Farben als die Blume');
  assert(/vInfo\.style\.setProperty\('--hc', blattFarbe\(e\.detail\.action\)\)/.test(s) && /@media \(min-width:1240px\)\{\.v-info\{position:absolute;left:calc\(50% \+ 318px\)/.test(html), 'Erläuterung steht nicht neben dem Blatt in dessen Farbe');
});

Deno.test('Erläuterung neben der Blume: ein kurzer Satz je Blatt, keine Beispiel-Einträge; links schaut der passende Streifen heraus', () => {
  assert(!/id="vVor"|id="vVorKopf"|function vorZeigen|VOR_TYP/.test(html), 'Vorschau mit Beispielen steht noch');
  for (const b of ['e-material', 'e-termine', 'e-news', 'e-personen', 'e-communities']) assert(new RegExp(`'${b}': '[A-Z][a-zä]+: [^']{20,110}\\.'`).test(s), 'Satz fehlt oder ist zu lang: ' + b);
  assert(/<h2>Fünf Dinge und du<\/h2><p>Material, Personen, Termine, Communities und News:/.test(s) && !/Vier Dinge und du|Klick auf eine Knospe öffnet/.test(s), 'Hilfetext nennt nicht die fünf Blätter');
  assert(/addEventListener\('hashchange', \(\) => \{ CUR = leseHash\(\); sbZu\(\); route\(\); \}\)/.test(s) && /addEventListener\('popstate', \(\) => \{ CUR = leseHash\(\); sbZu\(\); route\(\); \}\)/.test(s), 'Navigation bleibt beim Seitenwechsel offen');
  assert(/const sbZeig = e => \{ const b = !window\.matchMedia\('\(hover:none\)'\)\.matches &&/.test(s) && /@media \(max-width:640px\)\{\.sb-ranken:not\(\.auf\) \.sb-ort:not\(\.griff\)\{display:none\}\}/.test(html), 'Wortschild oder Stummel stören am Handy');
  assert(/if \(geht && sbIch\) \{ sbIch = false; sbRender\(\); return; \}/.test(s), 'mit eigener Konsole bleibt die gezeigte Reihe leer');
  assert(/gebündelt aus vielen Instituten und Communities/.test(s) && !/'e-menschen'|'e-gespraeche'/.test(s), 'Wortlaut oder alte Blätter');
  const l = (s.match(/  function sbLugSetz\(ding, steht\) \{[\s\S]*?\n  \}/) || [''])[0], st = (s.match(/  function sbLugStand\(v\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/\(hover:hover\) and \(min-width:900px\)/.test(l) && /!sbEl\.classList\.contains\('auf'\)/.test(l) && /n\.dataset\.streifen === ding/.test(l), 'Streifen zeigen sich nicht nur am Desktop und bei geschlossener Navigation');
  assert(/sbLug\(e\.detail\.action\)/.test(s) && !/startBlume\.addEventListener\('mouseleave'/.test(s), 'Streifen verschwinden, wenn der Zeiger die Blume verlässt');
  assert(/\.sb\.lugt:not\(\.auf\) \.sb-weg\{transform:none;opacity:\.5;filter:grayscale\(1\);transition/.test(html) && /\.sb-weg\.lug,\.sb\.lugt:not\(\.auf\) \.sb-weg:hover,\.sb\.lugt:not\(\.auf\) \.sb-weg:focus-within\{opacity:1;filter:none\}/.test(html), 'alle Streifen stehen da und sind bedienbar, nur der des Blatts trägt Farbe');
  assert(/setProperty\('--dreh', \(90 - 72 \* SB_PLATZ\[ding\]\) \+ 'deg'\)/.test(l) && /const SB_PLATZ = \{ material: 0, termine: 1, news: 2, communities: 3, menschen: 4 \}/.test(s) && /\.sb\.lugt:not\(\.auf\) \.sb-blume svg\{transform:rotate\(var\(--dreh,0deg\)\)\}/.test(html), 'kleine Blume dreht das Blatt nicht zu den Streifen');
  assert(/const SB_SEITE = \{ material: 'material', materialpool: 'material', fortbildungen: 'termine', news: 'news', personen: 'menschen', communities: 'communities' \}/.test(s) && /sbFest && SB_SEITE\[v\] && !imRahmen \? SB_SEITE\[v\] : '', v !== 'start'\)/.test(st) && /const imRahmen = v === 'material' && !\/\[\?&\]d=\/\.test\(CUR\);/.test(st) && !/body\.sb-steht #mtRahmen/.test(html) && /\(hover:hover\) and \(min-width:1200px\)/.test(l) && /\.sb\.lugt\.steht:not\(\.auf\) \.sb-weg\{opacity:1;filter:none\}/.test(html) && /sbLugStand\(v\);\n  \}/.test(s), 'Standort auf der Seite des Dings fehlt');
  assert(/startBlume\.addEventListener\('click', \(\) => \{ sbFest = true; \}, true\)/.test(s) && /\{ sbFest = false; sbLugDing = ''; sbLugSetz\(''\); return; \}/.test(s), 'Standort folgt nicht dem Klick oder lässt sich nicht wegräumen');
  assert(/rein: \['kontaktieren', 'menschen\.kontakt', 'Person kontaktieren'\]/.test(s) && /if \(akt === 'menschen\.kontakt'\) \{ if \(k\.art !== 'ort'\) \{ go\('kooperieren\/personen\?kontakt=1'\); return false; \} akt = 'menschen\.personen'; \}/.test(s) && /rein: \['mitgestalten', 'menschen\.communities', 'Community mitgestalten', true\]/.test(s) && /NUR_ANGEMELDET\.includes\(w\[1\]\) \|\| !!w\[3\]/.test(s) && /b\.dataset\.sbAn && !LOGGED\) \{ anDialogAuf\(\)/.test(s), 'kontaktieren führt nicht zur Voransicht, oder mitgestalten ist ohne Anmeldung nicht grau');
});

Deno.test('Blüten am linken Rand ersetzen Leiste und kleine Blume', () => {
  assert(/<nav class="sb" id="sb" aria-label="rpi-virtuell-Navigation">/.test(html) && /#leiste,relihub-steuerkonsole\[floating\]\{display:none!important\}/.test(html), 'Blüten fehlen oder Leiste und kleine Blume stehen noch');
  assertEquals((html.match(/<button type="button" class="sb-blume" id="sbGriff"[\s\S]*?<\/button>/) || [''])[0].match(/<circle /g)!.length, 6);
  assert(/const ORT_ART = \{ materialpool: 'Ort', 'rpi-virtuell': 'Ort', relilab: 'Community · Labor', relidesk: 'Werkzeug', oercommunity: 'Projekt' \};/.test(s), 'Ort, Community, Werkzeug und Projekt sind nicht unterschieden');
  const weg = (s.match(/function sbWeg\(akt, label\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/if \(k\.art === 'ort'\)/.test(weg) && !/rlAktion|rgAktion/.test(weg) && /standardAktion\(d, 'hub'\)/.test(weg), 'bei einer Community führen die Wege nicht auf ihre eigene Seite oder noch in einen Ausschnitt des Hubs');
  assert(/<a href="#start"><span aria-hidden="true">‹ <\/span>rpi-virtuell<\/a>/.test(s) && /e\.key === 'Escape' && \(sbEl\.classList\.contains\('auf'\)/.test(s), 'Weg zum Start oder Schließen fehlt');
});

Deno.test('Orte tragen keine Inhaltsfarbe: Art in Worten, Beiträge als Punkte; Wendekarten ohne durchscheinendes Logo', () => {
  assert(/'relilab': \[\['Community', 'Labor'\], \['termine', 'material', 'menschen'\]\]/.test(s), 'ein Ort kann nicht mehreres zugleich sein');
  assert(/<span class="art">\$\{ORT_INFO\[n\]\[0\]\.join\(' · '\)\}<\/span>/.test(s) && /<i style="--c:var\(--n-\$\{x\}\)"><\/i>/.test(s), 'Art oder Beiträge fehlen auf der Kachel');
  assert(!/class="cc\$\{logo \? ' cc-logo' : ''\}" style="background/.test(s), 'Kreis des Orts trägt noch eine Bereichsfarbe');
  assert(/\.cy-f \*,\.cy-av::before,\.cy-av::after\{backface-visibility:hidden/.test(html), 'Logo scheint durch die gedrehte Karte');
});

Deno.test('Anmelden ohne Fachwörter; Wege vom Tun her als Blau-Treppe; Randblüten führen zur Seite', () => {
  const d = (html.match(/<dialog class="an-dialog" id="anmelden"[\s\S]*?<\/dialog>/) || [''])[0], vor = d.split('<details')[0];
  assert(!/Nostr|npub|NIP-07|nos2x|Alby|Schlüssel/.test(vor), 'Fachwörter stehen vor dem Aufklappen');
  assert(/<div id="anWeg"><\/div>/.test(d) && !/<details|<input|href=|an-btn/.test(d), 'Der Kasten trägt neben dem Anmeldeweg noch eine eigene Ansicht');
  assert(/color: '#1F2F7A'/.test(c) && /color: '#2F74C0'/.test(c) && /color: '#63AEDD'/.test(c) && /color: '#B5D3EE'/.test(c) && /const FORM_T = \{ anlegen: '#10233A', bearbeiten: '#10233A' \}/.test(s), 'Wege sind nicht gestaffelt');
  assert(/function aktionVon\(action, label\) \{ let url = 'https:\/\/relihub\.example\/'; try \{ url = RelihubSteuerkonsole\.resolve\(action, 'hub-start'\)/.test(s) && !/url: '#' \}/.test(s), 'Randblüte ohne gültige Adresse');
});

Deno.test('Aktivitäten: ein Name, eine Liste; Zusagen nur auf Wunsch, Gefolgte nach Anmeldung', () => {
  assert(/<h1>Aktivitäten<\/h1>/.test(s) && /<section class="pk-eins" aria-label="Aktivitäten">\$\{gespr\}\$\{prot\}<\/section>/.test(s), 'Ansicht ist nicht eine Liste unter einem Namen');
  assert(!/<h2>Protokoll<\/h2>|<h2>Feed<\/h2>|Was sonst passiert|<h1>Mitmachen<\/h1>|<h1>Gespräche<\/h1>/.test(s), 'alte Namen oder Zwischenüberschriften stehen noch');
  assert(!/blatt\('e-gespraeche'/.test(s) && !/\{ ding: 'gespraeche', name:/.test(s) && /mitmachen: \['gespraeche', 'Aktivitäten'/.test(s), 'Aktivitäten ist kein Blatt und kein Streifen mehr, die Seite bleibt (ADR-0020)');
  assert(/const rest = liste\.filter\(e => e\.ev\.kind !== 1111 && e\.ev\.kind !== 1\);/.test(s), 'Kommentare stehen doppelt');
  assert(/pkMitLeisem \? alle : alle\.filter\(e => e\.ev\.kind !== 31925 && e\.ev\.kind !== 7\)/.test(s), 'Zusagen und Reaktionen stehen ungefragt in der Liste');
  assert(/new Set\(tagWerte\(ichDaten\.kontakte, 'p'\)\)/.test(s) && /!pkNurFolge \|\| folge\.has\(e\.ev\.pubkey\)/.test(s) && /w\.dataset\.pkwer === 'folge' && !LOGGED\) \{ anDialogAuf\(\);/.test(s), 'Eingrenzen auf Gefolgte fehlt oder geht ohne Anmeldung');
  assert(!/Schreiben mit Schlüssel in der edufeed-App/.test(s) && /const kopf = view\.querySelector\(':scope > header'\); if \(kopf\) kopf\.after\(z\)/.test(s), 'Fachwort im Vorspann oder Knopfzeile über dem Kopf');
});

Deno.test('News: längere Beiträge als Kacheln mit Bild und Auszug, lesbar im Hub; Aktivitäten sind etwas anderes', () => {
  assert(/<div class="view" id="v-news"/.test(html) && /'news\.finden': 'news',/.test(s) && /if \(v === 'news'\) nwOpen\(qs\);/.test(s), 'News führen nicht auf eine eigene Ansicht');
  assert(/class="nw-karte"/.test(s) && /class="nw-bild"/.test(s) && /tagWert\(ev, 'summary'\)/.test(s) && /\.nw-raster\{display:grid/.test(html), 'Kachel ohne Bild, Auszug oder Raster');
  assert(/ocDaten\.beitraege/.test(s) && /e\.ev\.kind === 30023/.test(s) && /tagWerte\(ev, 'l'\)\.includes\('seite'\)\) return;/.test(s), 'Quellen: nur längere Beiträge, keine Seiten');
  assert(/'#news\?b=' \+ encodeURIComponent\(ev\.pubkey \+ ':' \+ tagWert\(ev, 'd'\)\)/.test(s) && /mdSeite\(x\.ev\.content\)/.test(s), 'Beitrag öffnet sich nicht im Hub');
  assert(/news: \['news', 'News', \[\['news\.veroeffentlichen', 'Beitrag schreiben'\]\]\]/.test(s), 'Tun auf der Seite fehlt');
});

Deno.test('Beispielprofil: ohne Anmeldung ein echtes Profil mit Einwilligung, im Code nur der öffentliche Schlüssel', () => {
  assert(/const BEISPIEL_NPUB = 'npub1[0-9a-z]{58}';/.test(s) && /if \(CUR\.split\('\?'\)\[0\] === 'profil' && !LOGGED\) CUR = 'person\?p=' \+ BEISPIEL_NPUB \+ '&beispiel=1';/.test(s), 'ohne Anmeldung zeigt Mein Profil noch die erfundene Person');
  const b = (html.match(/<section class="bsp" id="prBeispiel" hidden>[\s\S]*?<\/section>/) || [''])[0];
  assert(/mit Einwilligung der Person/.test(b) && /data-anmelden/.test(b) && /Konto anlegen/.test(b), 'Hinweis auf Einwilligung oder Wege zum eigenen Profil fehlen');
  assert(/document\.getElementById\('prBeispiel'\)\.hidden = !\(v === 'person' && new URLSearchParams\(qs \|\| ''\)\.get\('beispiel'\)\);/.test(s), 'Hinweis steht auch an anderen Profilen');
  assert(/else if \(d\.was === 'beispiel'\) \{ anDialogZu\(\); go\('profil'\); \}/.test(html), 'Anmeldekasten führt nicht zum Beispielprofil');
});

Deno.test('Personenseite: Über mit Bereich, Fächern, Interessen und Orten, alle Communities; Kopf mit rpi-virtuell links', () => {
  assert(/kinds: \[0, 10015\], authors: \[hex\]/.test(s) && /c0\.edufeed/.test(s) && /ef\.educationalLevels/.test(s) && /ef\.subjects/.test(s) && /ef\.locations/.test(s), 'Angaben aus dem Profil werden nicht gelesen');
  assert(/zeile\('Bildungsbereich', m\.bereiche/.test(s) && /zeile\('Fächer', m\.faecher/.test(s) && /zeile\('Interessen', m\.interessen/.test(s) && /zeile\('Orte', m\.orte/.test(s), 'Über zeigt die Angaben nicht');
  assert(/<h2>Communities<\/h2>/.test(s) && /hubFetch\('person:communities:' \+ hex/.test(s), 'Communities der Person fehlen oder bleiben ohne Namen');
  const kopf = (html.match(/<div class="view" id="v-person"[\s\S]*?<\/header>/) || [''])[0];
  assert(/class="hub-top"/.test(kopf) && /<a class="brand" href="#start">/.test(kopf) && !/mp-head/.test(kopf), 'Kopfzeile der Personenseite bricht mit dem Hub');
  const start = (html.match(/<div class="view" id="v-start">[\s\S]*?<\/header>/) || [''])[0];
  assert(/<a href="#profil">Mein Profil<\/a>\s*<a class="btn btn-profil" href="#profil">Anmelden<\/a>/.test(start) && !/#oekosystem/.test(start), 'Startseite: Mein Profil fehlt oder Ökosystem steht noch im Menü');
  assert(/previousElementSibling;\s*if \(v && v\.getAttribute\('href'\) === '#profil'\) v\.hidden = !!ICH\.hex;/.test(html), 'Angemeldet steht „Mein Profil“ zweimal in der Kopfzeile');
});

Deno.test('Material und Termine: Hub-Seiten mit allem aus dem Ökosystem, Kopf des Hubs, „Termine“ statt „Fortbildungen“', () => {
  assert(/<div class="view" id="v-material"/.test(html) && /'material\.finden': 'material',/.test(s) && /if \(v === 'material'\) mtOpen\(qs\);/.test(s), 'Material führt nicht auf die Hub-Seite');
  assert(/e\.typ === 'material' && e\.ev && e\.ev\.kind === 30142 && ozSichtbar\(e\)/.test(s) && /data-mt-mehr/.test(s), 'Material zeigt nicht alles aus dem Gefüge');
  assert(/mpLaden\(\)\.then\(ms => \{ if \(lauf !== mtStart \|\| mtVoll \|\| !ms\.length\) return; mtSetzen\(ms, false\); mtRender\(\); \}/.test(s), 'Material wartet auf das ganze Gefüge, statt erst die schnelle Abfrage zu zeigen');
  const k = (s.match(/function mtKarte\(m\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/class="mt-bild"/.test(k) && /mtBild\(m\.bild\)/.test(k) && /class="stufe"/.test(k) && /m\.art/.test(k) && /m\.fach/.test(k), 'Karte ohne Vorschaubild oder ohne Bildungsstufe');
  assert(/class="mt-lic lic-\$\{m\.stand\} amp-\$\{m\.ampel\}/.test(k) && /cc \? CC_ZEICHEN : ''/.test(k) && /\.mt-lic\{position:absolute/.test(html), 'Lizenzpille liegt nicht auf dem Bild oder trägt kein CC-Zeichen');
  assert(/<b>Materialfeed<\/b>/.test(html) && /Materialpool mit Redaktion und Filtern nach Alter und Thema ist noch in Entwicklung/.test(html), 'Seite sagt nicht, dass sie ein Feed ist und der Pool noch aussteht');
  assert(/\.ka-in h1\{[^}]*color:var\(--nx-termine\)/.test(html) && !/--[cxt]-(finden|koop|ver|erstellen|profil)\b/.test(html), 'Terminseite trägt nicht die Farbe der Termine, oder eine Farbe nach dem Tun steht noch in der Seite');
  for (const v of ['v-material', 'v-fortbildungen', 'v-personen', 'v-person', 'v-news']) {
    const kopf = (html.match(new RegExp('<div class="view" id="' + v + '"[\\s\\S]*?</header>')) || [''])[0];
    assert(/class="hub-top"/.test(kopf) && /<a class="brand" href="#start">/.test(kopf), v + ': Kopf ohne rpi-virtuell links');
  }
  const termine = (html.match(/<div class="view" id="v-fortbildungen"[\s\S]*?<\/main>/) || [''])[0];
  assert(/<h1>Termine<\/h1>/.test(termine) && !/Fortbildungskalender|<h1>Fortbildungen<\/h1>/.test(termine) && /fortbildungen: 'rpi-virtuell · Termine'/.test(s), 'Terminseite heißt noch Fortbildungen');
});

Deno.test('OER-Ampel an den Lizenzpillen; Termine ohne „nostr:“', () => {
  const f = (s.match(/function lizenzAmpel\(url\) \{[\s\S]*?\n  \}/) || [''])[0];
  const ampel = new Function(f + '; return lizenzAmpel;')();
  assertEquals(['https://creativecommons.org/publicdomain/zero/1.0/', 'https://creativecommons.org/licenses/by/4.0/', 'https://creativecommons.org/licenses/by-sa/4.0/'].map(ampel), ['gruen', 'gruen', 'gruen']);
  assertEquals(['https://creativecommons.org/licenses/by-nc/4.0/', 'https://creativecommons.org/licenses/by-nd/4.0/', 'https://creativecommons.org/licenses/by-nc-sa/4.0/', 'https://creativecommons.org/licenses/by-nc-nd/4.0/'].map(ampel), ['orange', 'orange', 'orange', 'orange']);
  assertEquals(['https://de.wikipedia.org/wiki/Urheberrecht', '', 'https://example.org/lizenz'].map(ampel), ['rot', '', '']);
  assert(/\.amp-gruen\{background:#1F6B2B!important/.test(html) && /\.amp-orange\{/.test(html) && /\.amp-rot\{background:#B3261E!important/.test(html), 'Farben der Ampel fehlen');
  assertEquals((s.match(/class="lic lic-\$\{m\.stand\} amp-\$\{m\.ampel\}"/g) || []).length, 5, 'nicht jede Lizenzpille trägt die Ampel');
  assert(!/>nostr:<\/button><\/div><\/div><\/article>/.test(s) && !/data-kan="\$\{i\}"/.test(s), 'Terminliste zeigt noch den Knopf nostr:');
});

Deno.test('reliGLOBAL als zweites Beispiel neben relilab', () => {
  const b = (s.match(/religlobal: \{ name: 'reliGLOBAL', blaetter: \[[\s\S]*?\] \}/) || [''])[0];
  assertEquals([...b.matchAll(/ding: '([a-z]+)'/g)].map((m) => m[1]), ['menschen', 'material', 'material', 'termine', 'termine']);
  assert(/Werkstätten finden/.test(b), 'Beispiel fehlt');
  const rg = (s.match(/function rgAktion\(d\) \{[\s\S]*?\n  \}/) || [''])[0];
  for (const z of ["if (d.action === 'material.finden') return zu('katalog');", "if (d.action === 'termine.finden') return zu('kal');", "if (d.action === 'menschen.personen') return zu('mem');", "if (d.action === 'news.finden') return zu('art');", "if (d.action === 'gespraeche.oeffentlich') return zu('chat');"]) assert(rg.includes(z), 'Ziel fehlt: ' + z);
  assert(/\.cr \.cr-side\{display:none\}/.test(html) && /class="sb-name" href="#ort\?o=\$\{esc\(oid\)\}"/.test(s) && !/data-sb="raum\.home"/.test(s) && /BLUMEN\[k\.o\.blume\]\.blaetter/.test(s), 'Raum hat noch eine zweite linke Leiste oder die Wege tragen seine Wörter nicht');
  assert(/frieden: \{ name: 'Friedensarbeit', blaetter: \[/.test(s) && !/RAUM_BLAUPAUSE/.test(s) && !/v === 'community' &&/.test((s.match(/function entwStand\(v\) \{.*/) || [''])[0]), 'Räume tragen noch den Hinweis In Entwicklung');
  assert(/<section class="cr-mat"><h2 class="cr-h">Materialien<\/h2><div id="crMat"><\/div><\/section>/.test(s) && /e\.pk === hx \|\| \(g\.kanten\.get\(e\.id\) \|\| new Set\(\)\)\.has\(k\)/.test(s) && /ms\.slice\(0, 6\)/.test(s) && /sicht\.map\(mtKarte\)/.test(s), 'Raum zeigt keine echten Materialien');
});
Deno.test('Räume und relilab zeigen nur, was unter echten Schlüsseln im Netz steht', () => {
  const fn = (n: string) => (s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
  assert(!/Anna Krüger|Willkommen im Kanal|Kürzliche Aktivität|Digitales Community-Treffen/.test(s), 'erfundene Inhalte in den Räumen');
  assert(/const CR = \{\};/.test(s) && /function crHex\(id\)/.test(s), 'Sitzungsspeicher und Schlüsselsuche');
  const m = fn('crMain');
  assert(/if \(!hx\) return/.test(m) && /Noch kein Schlüssel im Datenraum/.test(m) && /id="crBeitr"/.test(m) && /id="crTerm"/.test(m) && /id="crPers"/.test(m) && !/edufeed\.org\/c\//.test(m), 'Raum ohne Schlüssel bleibt leer, mit Schlüssel füllt das Netz');
  const l = fn('crLaden');
  assert(/coLaden\(hx\)/.test(l) && /kinds: \[30023, 31923\], authors: \[hx\]/.test(l) && /eintraegeAufloesen\(es\)/.test(l) && /nwExtra\.set\(/.test(l), 'Beiträge und Termine: eigene und geteilte');
  const f = fn('crFuellen');
  assert(/ls\.map\(nwKarte\)/.test(f) && /class="cr-ev" href="\$\{esc\(x\.u\)\}">/.test(f) && /lauf !== crFuellLauf \|\| crId !== c\.id/.test(f), 'Kacheln, Termine, Schutz gegen späte Antworten');
  assert(/nwExtra\.forEach\(ev => auf\(ev, ev\.pubkey !== FO_HEX\)\)/.test(fn('nwListe')), 'Beiträge aus den Räumen öffnen sich unter News');
  // relilab: Überschrift, echte Communities, Beiträge als Kacheln
  const h = fn('rlHome');
  const rl = [...s.matchAll(/\{ id: '([a-z-]+)', n: [^\n]*\n/g)].filter((x) => / rl: 1[, ]/.test(x[0])).map((x) => x[1]);
  assertEquals(rl.sort(), ['alpika-gs', 'relilab', 'relilab-impuls']);
  assert(/npub1lde034983zllh2nhe48lt60q6p3a6lsxn0g90uemhg0906jsnzesh5vz8y'\), 'relilab-impuls'\]/.test(s), 'Schlüssel von relilab-impuls');
});
Deno.test('Blume am Rand: Wege als Streifen, Orte als Ranken, Orte im Rahmen (ADR-0018)', () => {
  const fn = (n: string) => (s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
  const st = (s.match(/const STREIFEN = \[[\s\S]*?\n  \];/) || [''])[0];
  assertEquals([...st.matchAll(/ding: '([a-z]+)'/g)].map((m) => m[1]), ['material', 'menschen', 'termine', 'communities', 'news']);
  assert(/name: 'Personen', raus: \['finden', 'menschen\.personen', 'Personen finden'\], rein: \['kontaktieren'/.test(st) && /name: 'Communities', raus: \['finden', 'menschen\.communities', 'Communities finden'\], rein: \['mitgestalten'/.test(st), 'Personen: finden und kontaktieren; Communities: finden und mitgestalten');
  for (const a of ['material.finden', 'material.teilen', 'termine.finden', 'termine.erstellen', 'news.finden', 'news.veroeffentlichen', 'menschen.personen', 'menschen.communities']) assert(st.includes("'" + a + "'"), 'Weg fehlt: ' + a);
  const r = fn('sbRender');
  assert(/streifen\.map\(/.test(r) && /STREIFEN\.filter\(s => !sbStreifenAus\.includes\(s\.ding\)\)/.test(r) && /class="sb-ort"/.test(r) && /x\.o\.web \? 'ort\?o=' \+ x\.o\.id : x\.o\.hub/.test(r) && /href="#partner"/.test(r), 'Streifen, Ranken und der Weg zu allen Orten');
  assert(/sbBesuche\[o\.id\]/.test(r) && /NUR_ANGEMELDET\.includes\(w\[1\]\)/.test(r), 'besuchte Orte zuerst, Wege mit Anmeldung gekennzeichnet');
  // Die zweite Spalte gibt es nur auf der eigenen Seite einer Community: kein Datenraum-Knopf, keine Übersicht, der Name führt auf ihre Startseite, was sie nicht hat, bleibt leer
  const kx = fn('sbKontext');
  assert(!/art: 'raum'|art: 'relilab'/.test(kx) && /if \(v === 'ort'\)/.test(kx), 'Ansichten im Hub zeigen noch eine zweite Spalte');
  assert(!/'Datenraum'<\/a>|>Datenraum<|>Übersicht<|>Webseite</.test(r) && /data-wort="Startseite von \$\{esc\(on\)\}"/.test(r), 'Datenraum-Knopf, Übersicht oder Webseite stehen noch in der Leiste');
  assert(/if \(k\.art === 'ort' && !\/\^https:\\\/\\\/\/\.test\(ziel \|\| ''\)\) return '<i class="sb-leer"><\/i>';/.test(r) && /\.sb-weg\.zwei:not\(\.ein\) \.sb-teil:not\(:has\(button\)\)\{opacity:\.22\}/.test(html), 'Leerstelle fehlt');
  assert(!/im Datenraum teilt/.test(fn('ortOpen')), 'die Zeile über dem Rahmen führt noch in einen Ausschnitt des Hubs');
  // Auf der Seite eines Dings stehen die Streifen farbig da, der eigene ist umrandet; der Kasten der Community ist unten nicht abgeschnitten
  assert(/var sbLugDing = '', sbFest = true, sbV = '';/.test(s) && /\.sb\.lugt\.steht:not\(\.auf\) \.sb-weg\{opacity:1;filter:none\}/.test(html) && /\.sb\.lugt\.steht:not\(\.auf\) \.sb-weg\.lug\{padding-left:14px\}/.test(html), 'Standort ist noch grau oder erscheint nur nach einem Klick');
  // Die Streifen stehen ausgeklappt mit ihren Wegen da, ohne Umrandung; der Inhalt rückt daneben; sie sind mit der Tastatur erreichbar
  assert(!/\.sb\.lugt\.schmal|\.sb-ding~\*\{display:none\}|inset 0 0 0 3px #1B2440/.test(html) && /body\.sb-steht \.view\.on>main\{margin-left:360px/.test(html) && /document\.body\.classList\.toggle\('sb-steht', geht && !!steht\)/.test(s) && /sbEl\.classList\.contains\('auf'\) \|\| sbEl\.classList\.contains\('steht'\)/.test(s), 'Streifen stehen gekürzt, umrandet oder über dem Inhalt');
  // Material finden: der Materialpool im Rahmen, kein Feed; ein einzelnes Material bleibt Detailseite
  assert(/<iframe id="mtRahmen" title="Materialpool" sandbox=/.test(html) && /const MT_POOL = 'https:\/\/material\.rpi-virtuell\.net\/';/.test(s) && /classList\.toggle\('rahmen', !d\)/.test(s) && /#v-material\.rahmen>main/.test(html), 'Material finden lädt nicht den Materialpool');
  // Größen der Navigation in zwei Stufen
  assert(/--sb-h:44px;--sb-h2:36px;--sb-ding:128px/.test(html) && /\.sb-weg\.ein\{height:var\(--sb-h2\);font-size:15px\}/.test(html) && /\.sb-ranken\.auf \.sb-ort\{color:#fff;transform:none;height:var\(--sb-h2\)/.test(html), 'Größen der Navigation sind nicht abgestimmt');
  assert(/\.sb\.auf #sbWege\.zw\{padding-bottom:16px\}/.test(html), 'Kasten der Community ist unten abgeschnitten');
  // Jeder Ort legt seine Wege selbst fest: nur auf die eigene Seite
  const orte = (s.match(/const OEKO_ORTE = \[[\s\S]*?\n  \];/) || [''])[0];
  assert(/'termine\.finden': 'https:\/\/relilab\.org\/termine\/'/.test(orte) && /'termine\.finden': 'https:\/\/religlobal\.org\/termine\/'/.test(orte), 'Wege auf die eigene Seite');
  assert(![...orte.matchAll(/'[a-z]+\.[a-z]+': '([^']+)'/g)].some((m) => !/^https:\/\//.test(m[1])) && /id: 'rpi-virtuell'[^\n]*wege: \{\}/.test(orte) && /id: 'frieden', n: 'Friedenspädagogik', web: ''[^\n]*wege: \{\}/.test(orte), 'ein Weg führt noch in den Hub statt auf die eigene Seite');
  const w = fn('sbWeg');
  assert(/const k = sbKontext\(\);/.test(w) && /const ziel = k\.o && k\.o\.wege\[akt\]/.test(w) && /if \(\/\^https:\\\/\\\/\/\.test\(ziel \|\| ''\)\) go\('ort\?o=' \+ k\.o\.id \+ '&w=' \+ akt\); return false;/.test(w), 'es gilt nur, was der Ort festgelegt hat');
  // Rahmen: nur Adressen aus der Tabelle, kein Wechsel der Hub-Adresse durch die eingebettete Seite
  const o = fn('ortOpen');
  assert(/ortVon\(p\.get\('o'\)\)/.test(o) && /o\.wege\[p\.get\('w'\)\]/.test(o) && !/p\.get\('u'\)|p\.get\('url'\)/.test(o) && /rahmen\.removeAttribute\('src'\)/.test(o), 'Rahmen lädt nur Adressen aus der Tabelle und leert sich beim Verlassen');
  const rahmen = (html.match(/<iframe id="ortRahmen"[^>]*>/) || [''])[0];
  assert(/sandbox="[^"]*"/.test(rahmen) && !/allow-top-navigation/.test(rahmen) && /referrerpolicy="no-referrer"/.test(rahmen), 'Rahmen darf die Adresse des Hubs nicht wechseln');
  assert(/'eigene-instanz', 'ort'\]\.includes\(view\)/.test(s) && /ortOpen\(v === 'ort' \? qs : null\);/.test(s), 'Route ort');
  // Räume im Hub sind ein Feed mit Verweis auf die eigene Seite
  const h = fn('crHinweis');
  assert(/Feed von \$\{n\}/.test(h) && /auf der eigenen Webseite/.test(h) && /href="#ort\?o=\$\{esc\(o\.id\)\}">Zur Webseite ›/.test(h) && /\$\{crHinweis\(c\)\}\$\{crMain\(c, hx\)\}/.test(s), 'Hinweis und Weg zur Webseite über dem Raum');
});
Deno.test('Lizenzpille nennt den Urheber', () => {
  assert(/urheber: \[\.\.\.new Set\(tagWerte\(ev, 'creator:name'\)/.test(s), 'Urheber aus creator:name');
  const k = (s.match(/function mtKarte\(m\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/!\/\^\(CC0\|Public Domain\)\/\.test\(m\.licLabel\)/.test(k) && /m\.urheber \? esc\(m\.urheber\) : m\.quelle \? esc\(m\.quelle\)/.test(k) && /<span class="mt-urh">· \$\{wer\}<\/span>/.test(k) && /title="\$\{esc\(voll\)\}"/.test(k), 'Kürzel · Urheber, volle Angabe im title');
  assert(/\.mt-urh\{[^}]*text-overflow:ellipsis/.test(html), 'lange Namen werden gekürzt');
});

Deno.test('In Entwicklung liegt über Ansichten ohne eigene Entwicklung; Flowi sitzt unten rechts', () => {
  assert(/const IN_ENTW = \['materialpool', 'sammlung', 'relidesk', 'eigene-instanz'\];/.test(s) && /<div class="entw-wort" aria-hidden="true">IN ENTWICKLUNG<\/div>/.test(html) && /class="entw-band" role="status"/.test(html), 'Hinweis fehlt');
  assert(/\.entw-wort\{[^}]*pointer-events:none/.test(html), 'Schriftzug fängt Klicks ab');
  assert(/<div class="fl" id="flowi">/.test(html) && /\.fl\{position:fixed;right:16px;bottom:16px/.test(html) && /Entwurf · feste Antworten/.test(html), 'Flowi fehlt oder sagt nicht, dass er ein Entwurf ist');
  assert(/const FLOWI = \[/.test(s) && !/fetch\([^)]*flowi/i.test(s), 'Flowi sendet etwas');
  assert(/@media \(max-width:640px\)\{\.fl\{right:4px;bottom:8px\}\.fl-knopf\{width:44px;height:44px\}/.test(html), 'Flowi verdeckt am Handy den Text');
});

Deno.test('Mitte: rpi-virtuell mit „anmelden“, angemeldet „Mein rpi-virtuell“', () => {
  assert(/'ohne-mitte', 'mitte-unter', 'mitte-knopf', 'sicht', 'mitte', 'stiel'\]/.test(c), 'Attribut mitte-knopf wird nicht beobachtet');
  assert(/if \(unter \|\| this\.hasAttribute\('mitte-knopf'\)\) \{/.test(c) && /mitte\.addEventListener\('click', e => \{ e\.stopPropagation\(\); this\.fire\('ich'\); \}\)/.test(c), 'Mitte ist kein Knopf');
  assert(/setze\(k, 'mitte', LOGGED \? 'Mein rpi-virtuell' : null\)/.test(s) && /setze\(k, 'mitte-unter', LOGGED \? \(start \? null : 'mein Profil'\) : 'anmelden'\)/.test(s), 'Mitte zeigt den Stand der Anmeldung nicht');
  assert(/if \(d\.action === 'ich'\) \{ if \(!LOGGED\) anDialogAuf\(\); else go\('profil'\); return false; \}/.test(s) && /kopfzeilen\(\); mitteStand\(\);/.test(s), 'Mitte führt nicht zur Anmeldung oder zum Profil');
  assert(/if \(LOGGED \|\| !NUR_ANGEMELDET\.includes\(d\.action\)\) return false;/.test(s), 'Teilen und Eintragen gehen ohne Anmeldung');
});

Deno.test('Steuerkonsole: Belegungen, direkte Blätter, dauerhafte Beschriftung', () => {
  assert(/registerBelegung\(name, liste\) \{/.test(c) && /get funcs\(\) \{ return this\.belegung \|\|/.test(c), 'Belegung lässt sich nicht anmelden oder wählen');
  assert(/const a = \(-90 \+ 360 \/ n \* i\) \* Math\.PI \/ 180/.test(c), 'Blätter verteilen sich nicht gleichmäßig');
  assert(/'data-action': f\.aktion \|\| f\.id/.test(c), 'Blatt ohne Knospen führt nicht direkt zur Aktion');
  assert(/if \(this\.hasAttribute\('beschriftet'\)\) this\.funcs\.forEach\(f => this\.wort\(base, f\.label/.test(c), 'Wort steht nicht dauerhaft auf dem Blatt');
});

Deno.test('relilab: gefilterte Ansichten mit Hinweis und Unternavigation, das Formular bleibt am Ort', () => {
  const rx = (s.match(/const RX_SUB = \[.*?\];\n/) || [''])[0];
  for (const ziel of ["go('relilab?zu=materialien&von=konsole')", "go('relilab?room=relilab&rtab=art&von=konsole')", "go('relilab?tab=communities&von=konsole')", "go('relilab?zu=menschen&von=konsole')", "go('relilab?tab=termine&von=konsole')"]) assert(s.includes(ziel), 'Ziel fehlt: ' + ziel);
  assert(/if \(d\.action === 'material\.teilen'\) \{ if \(CUR\.split\('\?'\)\[0\] !== 'relilab'\) go\('relilab'\); openChooser\('relilab'\); return false; \}/.test(s), 'Formular verlässt den Ort');
});

Deno.test('Einstellbare Blume: Community wählt Blätter, Wortlaut und Ziel; Farbe und Platz bleiben', () => {
  const blumen = (s.match(/const BLUMEN = \{[\s\S]*?\n  \};/) || [''])[0];
  const von = (k: string) => [...(blumen.match(new RegExp(k + ": \\{ name: '[^']+', blaetter: \\[[\\s\\S]*?\\] \\}")) || [''])[0].matchAll(/ding: '([a-z]+)', wort: '([^']+)'/g)].map((m) => [m[1], m[2]]);
  assertEquals(von('relilab').map((x) => x[1]), ['Kontakt aufnehmen', 'Material finden', 'Material teilen', 'Termin eintragen', 'Fortbildungen suchen']);
  for (const k of ['relilab', 'wissenschaft', 'konfi']) {
    assertEquals(von(k).map((x) => x[0]), ['menschen', 'material', 'material', 'termine', 'termine'], `${k}: Dinge stehen nicht an ihrem festen Platz`);
  }
  assert(/color: D_FARBE\[ding\]\[0\]/.test(s), 'Farbe kommt nicht vom Ding');
  assert(/'ort-' \+ k \+ '-geteilt'/.test(s), 'Spielart mit geteilten Blättern fehlt');
  assert(/entscheidet ihre Redaktion/.test(s), 'Hinweis zur Redaktion der Community fehlt');
});

Deno.test('Vier Antworten der Startseite stehen unter der Blume', () => {
  const drei = (html.match(/<ul class="v-drei" id="vDrei">[\s\S]*?<\/ul>/) || [''])[0];
  assert(/an deine Lerngruppe anpassen/.test(drei), 'Warum spricht Lehrkräfte nicht an');
  assertEquals([...drei.matchAll(/<li><b>([^<]+)<\/b>/g)].map((m) => m[1]), ['Was du hier findest', 'Was du hier tun kannst', 'Warum offen', 'Was wir dir bieten']);
});

Deno.test('ADR-0017 und README nennen die eine Seite', async () => {
  const adr = await Deno.readTextFile(new URL('../../docs/adr/0017-eine-seite-suche-umschalter-blume.md', import.meta.url));
  const alt = await Deno.readTextFile(new URL('../../docs/adr/0016-entwurfsvergleich-und-einstellbare-blume.md', import.meta.url));
  const readme = await Deno.readTextFile(new URL('../../docs/adr/README.md', import.meta.url));
  assert(/## Status\nEntwurf/.test(adr) && /Suchschlitz/.test(adr) && /Mein ReliHub/.test(adr), 'ADR-0017 unvollständig');
  assert(/ADR-0017/.test(alt), 'ADR-0016 verweist nicht auf die Nachfolge');
  assert(/\[0017\]\(0017-eine-seite-suche-umschalter-blume\.md\)/.test(readme) && /\[0016\]\(0016-entwurfsvergleich-und-einstellbare-blume\.md\)/.test(readme), 'README nennt ADR-0016 oder ADR-0017 nicht');
});

Deno.test('Barrierefreiheit der Blume am Rand: Kontraste, Kontur, Zielgröße, Ansage (WCAG 2.2 AA)', () => {
  const farben = JSON.parse((c.match(/const FARBE = (\{[^\n]*?\});/) || ['', '{}'])[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));
  const skizze = Deno.readTextFileSync(new URL('../wuchsformen.html', import.meta.url));
  for (const d of ['material', 'termine', 'news', 'gespraeche', 'menschen']) {
    assert(contrast(farben[d][0], farben[d][1]) >= 4.5, 'Schrift auf dem Streifen: ' + d);
    const m = skizze.match(new RegExp('--d-' + d + ':(#[0-9A-F]{6}); --t-' + d + ':(#[0-9A-F]{6})'));
    assert(m && contrast(m[1], m[2]) >= 4.5, 'Schrift auf dem Streifen der Skizze: ' + d);
  }
  for (const f of ['#2E7B4F', '#5F6670', '#1B2440']) assert(contrast('#FFFFFF', f) >= 4.5, 'Schrift auf der Ranke ' + f);
  for (const [datei, weg, ort] of [[html, '.sb-weg', '.sb-ort'], [skizze, '.weg', '.ort']]) {
    assert((datei.includes(weg + '{display:flex;align-items:stretch;flex:none;height:var(--sb-h);') || datei.includes(weg + '{display:flex;align-items:stretch;flex:none;height:40px;')) && !/1\.5px color-mix/.test(datei.replace('.sb-weg.zwei:not(.ein) .sb-teil{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--c) 55%,#1B2440)}', '')), 'Streifen ohne Kontur');   // die Kante der Knöpfe im Feld eines Orts ist keine Kontur des Streifens
    assert(datei.includes(ort + '{display:flex;align-items:center;gap:8px;flex:none;height:24px;'), 'Stummel mindestens 24 Pixel hoch');
    assert(new RegExp('@media \\(pointer:coarse\\)\\{[^{]*\\' + ort + '\\{height:36px\\}').test(datei), 'mehr Fläche für den Finger');
  }
  assert(/\.sb-weg button\.grau\{background:#E4E6EA;color:#4F5560\}/.test(html) && contrast('#4F5560', '#E4E6EA') >= 4.5 && contrast('#4F5560', '#D6D9DF') >= 4.5, 'Wege nach Anmeldung sind sichtbar grau und lesbar');
  assert(/<p class="ort-zeile" id="ortZeile" role="status">/.test(html) && /id="ortszeile" role="status"/.test(skizze), 'Wechsel des Orts wird angesagt');
  assert(/rahmen\.title = 'Seite von ' \+ o\.n;/.test(s) && /Date\.now\(\) - sbKlick < 1500\) \{ sbKlick = 0; rahmen\.focus\(/.test(s) && /zeile\.dataset\.ziel === ziel\) return;/.test(s), 'Rahmen trägt den Namen des Orts, Fokus folgt, keine doppelte Ansage');
});

Deno.test('Ranken sind wählbar: Häkchen je Ort, gemerkt im Browser, Orte ohne Schlüssel führen auf ihre Webseite', () => {
  const fn = (n: string) => (s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
  const orte = (s.match(/const OEKO_ORTE = \[[\s\S]*?\n  \];/) || [''])[0];
  for (const id of ['narrt', 'relimentar']) assert(new RegExp("id: '" + id + "'[^\\n]*web: 'https://[^']+'[^\\n]*hub: 'partner'[^\\n]*ohne: true, tab: true").test(orte), 'Ort ohne Schlüssel: ' + id);
  const r = fn('sbRender');
  assert(/\.filter\(x => !sbAus\.includes\(x\.o\.id\) \|\| \(k\.o && k\.o\.id === x\.o\.id\)\)/.test(r), 'Abgewähltes fehlt, der aktuelle Ort bleibt');
  assert(/x\.o\.tab \? esc\(sichereUrl\(x\.o\.web\)\)/.test(r) && /target="_blank" rel="noopener" aria-label="\$\{esc\(o\.n\)\}, öffnet in neuem Tab"/.test(r) && /noch ohne Inhalte im Datenraum/.test(r), 'Ranke ohne Schlüssel: neue Registerkarte, mit Hinweis');
  assert(/\.sort\(\(a, b\) => !!a\.o\.ohne - !!b\.o\.ohne \|\| /.test(r), 'Orte ohne Schlüssel stehen immer unten');
  assert(/id="sbWahlGriff" aria-expanded="\$\{!sbWahl\.hidden\}" aria-controls="sbWahl"/.test(r), 'Griff zur Auswahl');
  const w = fn('sbWahlZeig');
  assert(/<fieldset><legend>Welche Orte sollen als Ranken erscheinen\?<\/legend>/.test(w) && /OEKO_ORTE\.map\(o => `<label><input type="checkbox"/.test(w) && /Rangfolge des Hubs/.test(w) && /bleibt in diesem Browser/.test(w), 'Liste mit Häkchen und Erklärung der Voreinstellung');
  assert(/localStorage\.getItem\('relihub:orte-aus'\)/.test(s) && /localStorage\.setItem\('relihub:orte-aus', JSON\.stringify\(sbAus\)\)/.test(s), 'Auswahl im Browser gemerkt');
  assert(/if \(!ziel \|\| o\.tab\) \{ go\(/.test(fn('ortOpen')), 'was das Einbetten verbietet, lädt nie in den Rahmen');
  assert(/<div class="sb-wahl" id="sbWahl" hidden><\/div>/.test(html) && /\.sb-spalte\{[^}]*overflow-y:auto/.test(html), 'Auswahl im Markup, Spalte scrollt');
});

Deno.test('Ranken zeigen bei einem Ort zuerst seine Nachbarn aus dem Beziehungsgefüge', () => {
  const fn = (n: string) => (s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
  const n = fn('sbNachbarn');
  assert(/bzDaten\.mitgliedschaften/.test(n) && /tagWerte\(ev, 'p'\)/.test(n) && /if \(!hx \|\| !bzDaten\) return z;/.test(n) && !/hubFetch|new WebSocket/.test(n), 'Nachbarn nur aus geladenen Mitgliedslisten, keine eigene Abfrage');
  const r = fn('sbRender');
  assert(/!!a\.o\.ohne - !!b\.o\.ohne \|\| hier\(b\) - hier\(a\) \|\| \(nb\[b\.o\.id\] \|\| 0\) - \(nb\[a\.o\.id\] \|\| 0\) \|\| b\.b - a\.b \|\| a\.i - b\.i/.test(r), 'Reihenfolge: ohne Schlüssel unten, der Ort selbst, Nachbarn, Besuchtes, Rangfolge');
  assert(/const nb = k\.o \? sbNachbarn\(k\.o\) : \{\}/.test(r) && /if \(zwei && !bzDaten && !sbBzGeholt\) \{ sbBzGeholt = true; bzLaden\(\)/.test(r), 'nur bei einem Ort, Gefüge höchstens einmal angefragt');
  assert(/data-nachbar="\$\{nb\[o\.id\]\}"/.test(r) && /gemeinsame Mitglieder'\} mit \$\{esc\(k\.o\.n\)\}/.test(r) && /seine Nachbarn zuerst/.test(fn('sbWahlZeig')), 'Nachbar ist benannt und in der Auswahl erklärt');
});

Deno.test('Ranken haben einen einzigen Griff: in Ruhe ist nur der oberste Stummel bedienbar, erst sein Klick öffnet die Orte', () => {
  const css = html.match(/<style>[\s\S]*?<\/style>/g)!.join('\n');
  assert(/\.sb-ranken:not\(\.auf\) \.sb-ort:not\(\.griff\)\{pointer-events:none\}/.test(css), 'geschlossen sind die übrigen Stummel nur Andeutung');
  assert(/e\.tabIndex = auf \? 0 : -1; if \(auf\) e\.removeAttribute\('aria-hidden'\); else e\.setAttribute\('aria-hidden', 'true'\)/.test(html), 'geschlossen weder anzuspringen noch vorgelesen');
  assert(/id="sbOrteGriff" aria-expanded="\$\{sbRanken\.classList\.contains\('auf'\)\}"/.test(html), 'der Griff sagt, ob die Orte offen sind');
  assert(/a\.id === 'sbOrteGriff'\) \{ sbOrteZeig\(!sbRanken\.classList\.contains\('auf'\)\)/.test(html), 'Klick auf den Griff öffnet und schließt');
  assert(!/sbRanken\.addEventListener\('mouseenter'/.test(html) && !/sbRanken\.addEventListener\('focusin'/.test(html), 'kein Öffnen durch Überfahren oder Fokus');
  assert(/e\.key === 'Escape' && sbRanken\.classList\.contains\('auf'\)/.test(html), 'Escape schließt und gibt den Fokus an den Griff zurück');
});

Deno.test('Blumenmenü hat zwei Spalten, sobald ein Ort gewählt ist: links der ganze rpi-virtuell, rechts die Wege des Orts', () => {
  const r = html.slice(html.indexOf('function sbRender()'), html.indexOf('function sbWahlZeig('));
  assert(/zwei = !!k\.o \|\| k\.art === 'raum' \|\| ich/.test(r), 'zwei Spalten nur mit Ort, Raum oder auf Mein rpi-virtuell');
  assert(/class="sb-ding" data-sb-hub="\$\{s\.raus\[1\]\}"/.test(r) && /aria-label="\$\{esc\(s\.name\)\} im ganzen Netzwerk"/.test(r) && /ganz && !zwei \? ganz \+ ' im ganzen Netzwerk'/.test(r), 'links ist jedes Ding ein Knopf ins ganze Netzwerk, ohne Ort trägt der erste Weg dasselbe Wort');
  assert(/role="group" aria-label="\$\{esc\(s\.name\)\} bei \$\{esc\(on\)\}"/.test(r), 'rechts ist die Gruppe nach dem Ort benannt');
  assert(/h\.dataset\.sbHub, h\.textContent\), 'hub'\)/.test(html), 'die linke Spalte führt immer in den Hub, nie auf die Seite des Orts');
  assert(/\.sb-weg\.zwei \.sb-teil\{[^}]*background:var\(--c\)/.test(html) && /\.sb-weg\.zwei:not\(\.ein\) \.sb-teil\{box-shadow:0 0 0 1\.5px color-mix\(in srgb,var\(--c\) 55%,#1B2440\)\}/.test(html) && /\.sb-feld\{grid-column:2;[^}]*border:2px solid var\(--o\)/.test(html) && /grid-row:1\/span \$\{streifen\.length \+ 2\}/.test(r), 'die rechte Spalte ist ein Feld in der Farbe des Orts');
  assert(/\$\{SB_MINI\}rpi-virtuell/.test(r) && /sbLogo\(oid, on\)/.test(r), 'links die kleine Blume, rechts das Zeichen des Orts');
  assert(/bzDaten\.profile\.find\(e => e\.pubkey === hx\)/.test(html) && /JSON\.parse\(ev\.content\)\.picture/.test(html), 'das Zeichen ist das Profilbild aus dem Datenraum, nichts Erfundenes');
  for (const o of ['#6D3BE0', '#AF4112', '#0072AA', '#B02A5B', '#AD5F00']) assert(contrast('#FFFFFF', o) >= 4.5, 'weiße Schrift auf der Ortsfarbe ' + o);
});

Deno.test('Mein rpi-virtuell ist angemeldet ein eigener Ort: rechts stehen die Wege zu meinen Dingen', () => {
  const k = html.slice(html.indexOf('function sbKontext()'), html.indexOf('const SB_MINI'));
  assert(/if \(\(v === 'profil' \|\| sbIch\) && LOGGED\) return \{ art: 'ich', o: null \}/.test(k), 'nur angemeldet: auf der Profilseite oder mit geöffneter eigener Konsole');
  const w = (html.match(/const ICH_WEGE = \{[\s\S]*?\n  \};/) || [''])[0];
  for (const d of ['material', 'termine', 'news', 'menschen', 'communities']) assert(new RegExp('\\n    ' + d + ': \\[').test(w), 'Wege bei mir fehlen: ' + d);
  for (const z of [...w.matchAll(/'go:profil\?zu=([a-z]+)'/g)].map((m) => m[1])) assert(html.includes('id="' + z + '"'), 'Sprungziel fehlt auf der Profilseite: ' + z);
  const r = html.slice(html.indexOf('function sbRender()'), html.indexOf('function sbWahlZeig('));
  assert(/ich \? ICH_WEGE\[s\.ding\]\.map\(ichKnopf\)\.join\(''\) : paar\(s\)/.test(r) && /const paar = st => \{ const leer = '<i class="sb-leer"><\/i>', a = knopf\(st\.raus, st\.name\), b = knopf\(st\.rein\);/.test(r), 'rechte Spalte wechselt auf meine Wege');
  assert(/ichP && ichP\.bild/.test(r) && /oc = ich \? D_FARBE\.ich\[0\]/.test(r), 'Kopf mit eigenem Profilbild, Feld in der Farbe der Mitte');
  assert(/z\.startsWith\('go:'\)\) go\(z\.slice\(3\)\); else standardAktion\(/.test(html), 'Route oder Aktion');
});

Deno.test('Mein rpi-virtuell zeigt sich sofort: Das Menü bleibt offen, und die offene Profilseite wechselt mit der Anmeldung', () => {
  assert(/b\.dataset\.sb === 'ich' && LOGGED\) \{[^\n]*\n\s*sbIch = !sbIch; sbHalt = true; sbRender\(\); sbTab\(\);/.test(html), 'Klick auf Mein rpi-virtuell wechselt nicht die Seite und schließt das Menü nicht');
  assert(/route\(\); sbMeineKonsole\(\);/.test(html) && !/=== 'start'\) go\('profil'\); else route\(\)/.test(html), 'nach der Anmeldung bleibt man, wo man ist, die eigene Konsole öffnet sich');
  assert(/\(v === 'profil' \|\| sbIch\) && LOGGED/.test(html) && /function route\(\) \{\n[^\n]*\n    sbIch = false;/.test(html), 'eigene Konsole gilt bis zum nächsten Seitenwechsel');
  assert(/if \(sbHalt\) \{ sbHalt = false; return; \}/.test(html), 'der Klick daneben gilt erst beim nächsten Mal');
  assert(/leseHash\(\)\.split\('\?'\)\[0\] === 'profil' && \(LOGGED \? \/\[\?&\]beispiel=1\/\.test\(CUR\) : CUR\.split\('\?'\)\[0\] === 'profil'\)\) \{ CUR = 'profil'; route\(\); \}/.test(html), 'Profilseite wechselt zwischen Beispielprofil und eigenem Profil');
});

Deno.test('Skizze der Wuchsformen hat den einen Griff und die zwei Spalten', () => {
  const sk = Deno.readTextFileSync(new URL('../wuchsformen.html', import.meta.url));
  assert(/\.ranken:not\(\.auf\) \.ort:not\(\.griff\)\{pointer-events:none;opacity:\.4/.test(sk) && /id="orteGriff" aria-expanded=/.test(sk), 'Griff als einziger bedienbarer Stummel');
  assert(!/ranken\.addEventListener\('mouseenter'/.test(sk) && !/ranken\.addEventListener\('focusin'/.test(sk), 'kein Öffnen durch Überfahren oder Fokus');
  assert(/wege\.classList\.toggle\('zw', zw\)/.test(sk) && /\.feld-ort\{grid-column:2;grid-row:1\/span 6;/.test(sk), 'zwei Spalten mit Feld des Orts');
  assert(/ausgeben\(d, 'ganz'\)/.test(sk) && /' bei ' \+ ho\.n/.test(sk), 'links der ganze rpi-virtuell, rechts die Gruppe des Orts');
});

Deno.test('Mein rpi-virtuell steht oben im Blumenmenü, die Steuerkonsole ist auf der Profilseite einstellbar', () => {
  const r = html.slice(html.indexOf('function sbRender()'), html.indexOf('function sbWahlZeig('));
  assert(/class="sb-ding ich" data-sb="ich"/.test(r) && r.indexOf('data-sb="ich"') < r.indexOf('streifen.map('), 'Mein rpi-virtuell steht vor den Streifen');
  assert(/<a href="#profil\?zu=konsole">Konsole einstellen<\/a>/.test(r) && /<section class="panel" id="konsole">/.test(html), 'Weg zur Einstellung auf der Profilseite');
  const dash = (html.match(/<main class="dash">[\s\S]*?<\/main>/) || [''])[0];
  assert(!dash.includes('id="konsole"') && /<div class="an-ich an-konsole" id="konsoleRahmen" hidden>\s*<section class="panel" id="konsole">/.test(html) && /getElementById\('konsoleRahmen'\)\.hidden = false;/.test(s) && /if \(kr\) kr\.hidden = !LOGGED;/.test(s), 'Einstellung liegt in der Beispielansicht, die angemeldet verborgen ist');
  assert(/data-art="streifen" value="\$\{s\.ding\}"/.test(html) && /data-art="ort" value="\$\{o\.id\}"/.test(html), 'Bereiche und Orte wählbar');
  assert(/localStorage\.setItem\('relihub:streifen-aus'/.test(html), 'Auswahl der Bereiche bleibt im Browser');
  assert(/<h1>rpi-virtuell<\/h1>\s*<p class="st-leit">Keine weitere Plattform: /.test(html), 'der Schlüsselsatz steht im Kopf der Startseite');
  const sk = Deno.readTextFileSync(new URL('../wuchsformen.html', import.meta.url));
  assert(!/data-var="rad"/.test(sk), 'die verworfene Variante Rad mit Knospen ist in der Skizze nicht mehr wählbar');
});

Deno.test('Kurze Terminlisten zeigen den Kurztext des Termins', () => {
  const f = (s.match(/function terminKurz\(t\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(f, 'Helfer terminKurz fehlt');
  const kurz = new Function(f + '; return terminKurz;')() as (t: { t?: string; x?: string }) => string;
  assertEquals(kurz({ t: 'Titel', x: '' }), '');
  assertEquals(kurz({ t: 'Titel', x: 'Titel' }), '', 'wiederholt der Kurztext nur den Titel, bleibt er weg');
  assertEquals(kurz({ t: 'Titel', x: 'Ein kurzer Satz.' }), 'Ein kurzer Satz.');
  const lang = kurz({ t: 'Titel', x: 'Wort '.repeat(60) });
  assert(lang.length <= 142 && lang.endsWith(' …') && !/ \s…$/.test(lang), 'am Wort gekürzt');
  assert(/class="oc-termin">[^\n]*<span class="t-kurz">\$\{esc\(terminKurz\(e\)\)\}/.test(s), 'Termine im Schaufenster');
});

Deno.test('Startseite: Was gerade passiert als Band in fünf Farben; Blume und Erklärtexte größer', () => {
  const vor = html.indexOf('<section class="narrativ">'), puls = html.indexOf('<section class="puls" id="puls"'), oeko = html.indexOf('<section class="partners" id="partner">');
  assert(vor > 0 && vor < puls && puls < oeko, 'Der Abschnitt steht nicht zwischen „Worum es hier geht“ und dem Ökosystem');
  const dinge = [...(s.match(/const PULS = \[[\s\S]*?\n  \];/) || [''])[0].matchAll(/ding: '(\w+)'/g)].map(m => m[1]);
  assert(dinge.join() === 'material,termine,news,communities,menschen' && /--hc:\$\{D_FARBE\[p\.ding\]\[0\]\}/.test(s), 'fünf Dinge in ihren Farben');
  // nur echte Einträge aus dem Gefüge und den Aktivitäten; Kommentare und Gespräche zuerst; keine eigene Subscription
  const sp = (s.match(/  function pulsSpalte\(ding, liste\) \{[\s\S]*?\n  \}/) || [''])[0], la = (s.match(/  function pulsLaden\(\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/stVorschau\(typ, 60\)/.test(sp) && /\[1111, 1\]\.includes\(b\.ev\.kind\)/.test(sp) && /\.slice\(0, 3\)/.test(sp) && /\.slice\(0, 2\)/.test(sp), 'Kreise und Sprechblasen');
  assert(/ozQuellenLaden\(\)/.test(la) && /pkLaden\(\)/.test(la) && !/pkStart\(|hubAbonnieren\(/.test(la) && /IntersectionObserver/.test(s.slice(s.indexOf('function pulsLaden'), s.indexOf('function pulsLaden') + 900)), 'lädt nicht erst in Sicht oder öffnet eine eigene Subscription');
  assert(/if \(pulsStand === 'da'\) pulsRender\(\);/.test(s) && /\.puls-raster\{display:flex;[^}]*overflow-x:auto;scroll-snap-type:x mandatory/.test(html) && /\.pc\{flex:0 0 236px;[^}]*scroll-snap-align:start/.test(html), 'zeichnet nicht mit oder ist kein Band zum Durchwischen');
  // Band: Pfeile mit Namen, per Tastatur erreichbar, ohne Selbstlauf; reihum gemischt; Personen mit ihrer letzten Aktivität statt einer Zählzeile
  const re = (s.match(/  function pulsRender\(\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/<button type="button" class="puls-pfeil" data-puls="-1" aria-label="Zurück blättern"/.test(html) && /data-puls="1" aria-label="Weiter blättern"/.test(html) && /id="pulsRaster" tabindex="0"/.test(html) && /prefers-reduced-motion: reduce/.test(s) && !/setInterval\([^)]*puls/.test(s), 'Band ist nicht bedienbar oder läuft von selbst');
  assert(/reihen\.some\(r => r\[i\]\)/.test(re) && /pkListe\.find\(x => 'p:' \+ x\.ev\.pubkey === e\.id\)/.test(re) && /ozUntertitel\(e\)/.test(re) && !/in den letzten 30 Tagen aktiv/.test(s), 'Karten ohne Anriss oder Personen ohne Aktivität');
  assert(/<div class="pgrid" id="pgrid"><\/div>\s*<p class="puls-mehr"><a href="#oekosystem">Zur vernetzten Suche ›<\/a><\/p>/.test(html), 'Unter den Partnern fehlt der Link zur vernetzten Suche');
  assert(/window\.innerWidth < 640 \? '280' : window\.innerWidth < 1000 \? '340' : '400'/.test(s) && /\.v-drei li\{[^}]*font-size:19px/.test(html) && /\.v-hinweis\{[^}]*font-size:19px/.test(html), 'Blume oder Erklärtexte sind noch klein');
});

Deno.test('Kein Nachbau: Alte Adressen der Community-Ansichten führen auf die eigene Seite im Rahmen', () => {
  const quelle = (s.match(/  const ORT_WEG = [\s\S]*?\n  function ortUmleiten\(cur\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(quelle && /CUR = zuschnittUmleiten\(CUR\);\n    CUR = ortUmleiten\(CUR\);/.test(s), 'Die Umleitung fehlt oder greift nicht bei jedem Seitenwechsel');
  const orte: Record<string, { id: string; web: string; tab?: boolean; wege: Record<string, string> }> = {
    relilab: { id: 'relilab', web: 'https://relilab.org/', wege: { 'termine.finden': 'https://relilab.org/termine/', 'material.finden': 'https://relilab.org/m/' } },
    'rpi-virtuell': { id: 'rpi-virtuell', web: 'https://rpi-virtuell.de/', wege: {} },
    religlobal: { id: 'religlobal', web: 'https://religlobal.org/', wege: {} },
    frieden: { id: 'frieden', web: '', wege: {} },
    narrt: { id: 'narrt', web: 'https://narrt.de/', tab: true, wege: {} },
  };
  const um = new Function('ortVon', 'SPIELREGELN', 'history', quelle + '; return ortUmleiten;')((id: string) => orte[id] || null, [{ d: 'spielregeln-redaktion' }], { replaceState() {} });
  assertEquals(um('relilab'), 'ort?o=relilab');
  assertEquals(um('relilab?tab=termine&von=konsole'), 'ort?o=relilab&w=termine.finden');
  assertEquals(um('relilab?zu=materialien'), 'ort?o=relilab&w=material.finden');
  assertEquals(um('rpi-virtuell?tab=fortbildungen'), 'ort?o=rpi-virtuell');
  assertEquals(um('oercommunity'), 'ort?o=oercommunity');
  assertEquals(um('oercommunity/tagungen'), 'ort?o=oercommunity&p=tagungen');
  assertEquals(um('community?c=religlobal&zu=katalog'), 'ort?o=religlobal');
  assertEquals(um('materialpool?thema=OER'), 'material');
  // Im Hub bleibt, was es anderswo nicht gibt: Communities ohne eigene Seite, Seiten, die das Einbetten verbieten, die Spielregeln, und alles andere
  for (const bleibt of ['community?c=frieden', 'community?c=narrt', 'community?c=unbekannt', 'oercommunity/spielregeln', 'oercommunity/kooperationsvereinbarung', 'oercommunity/spielregeln-redaktion', 'news', 'material?d=x', 'start']) assertEquals(um(bleibt), bleibt);
  // Unterseite im Rahmen: nur ein einfacher Pfadteil unter der eigenen Adresse des Orts
  assert(/\/\^\[a-z0-9-\]\{1,80\}\$\/\.test\(p\.get\('p'\) \|\| ''\) \? o\.web \+ p\.get\('p'\) \+ '\/' : ''/.test(s), 'Die Unterseite ist nicht auf die eigene Adresse begrenzt');
});

Deno.test('Kein Nachbau: Die Ansichten von relilab und rpi-virtuell gibt es im Hub nicht mehr', () => {
  assert(!/id="v-relilab"|id="v-rpi-virtuell"/.test(html) && !/function (rlShow|rlHome|rlLaden|rvOpen|rvRender|rtOpen|rtRender|rlKonfigRender)\(/.test(s), 'Ein Nachbau steht noch im Markup oder im Skript');
  const erlaubt = (s.match(/const v = finden \? finden : \(\[([^\]]*)\]/) || ['', ''])[1];
  assert(erlaubt && !/'relilab'|'rpi-virtuell'/.test(erlaubt) && !/\.rl-head|\.rv-head|#v-relilab|#v-rpi-virtuell/.test(html), 'Route oder Stil eines Nachbaus ist noch da');
  // was andere Ansichten davon brauchen, bleibt: Datumsformate, Maskierung, Kalenderdatei, Kopieren, Absendername
  assert(/const rtF = /.test(s) && /const rtEsc = /.test(s) && /function rtIcs\(list, name\)/.test(s) && /function rtCopy\(/.test(s) && /function rvAbs\(pk\)/.test(s), 'Eine gemeinsame Hilfe fehlt');
});

Deno.test('Filter nach Community über News und Personen', () => {
  const quelle = (s.match(/  function cFilterHtml\(id, liste, wahl\) \{[\s\S]*?\n  \}\n[\s\S]*?  function cFilterListe\(eintraege, je, g\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(quelle, 'Die gemeinsame Auswahl fehlt');
  const esc = (x: string) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  const namen: Record<string, string> = { 'c:a': 'Zebra', 'c:b': 'Anker', 'c:c': 'Mitte' };
  const api = new Function('esc', 'bzName', 'ozEntesc', quelle + '; return { cFilterHtml, cFilterListe };')(esc, (e: { id: string }) => namen[e.id], (x: string) => x);
  const g = { ents: new Map(Object.keys(namen).map((id) => [id, { id }])) };
  // gezählt wird je Eintrag einmal, unbekannte Communities zählen nicht; die meisten zuerst, bei Gleichstand nach Name
  const liste = api.cFilterListe([['c:a', 'c:a', 'c:x'], ['c:a', 'c:b'], ['c:c']], (x: string[]) => x, g);
  assertEquals(liste, [['c:a', 'Zebra', 2], ['c:b', 'Anker', 1], ['c:c', 'Mitte', 1]]);
  const feld = api.cFilterHtml('probe', liste, 'c:b');
  assert(/<label class="c-filter" for="probe">Community<select id="probe"><option value="">Alle Communities<\/option>/.test(feld) && /<option value="c:b" selected>Anker \(1\)<\/option>/.test(feld) && (feld.match(/ selected/g) || []).length === 1, 'Auswahl mit Namen, Zahl und Vorauswahl');
  assertEquals(api.cFilterHtml('probe', [], ''), '', 'ohne Communities kein Feld');
  // Personen: nach den Communities, mit denen sie im Gefüge verbunden sind; News: h-Tags, veröffentlichender Schlüssel, geteilt in
  assert(/data-pe-c="\$\{esc\(peCs\(e\)\.join\(' '\)\)\}"/.test(s) && /\(c\.dataset\.peC \|\| ''\)\.split\(' '\)\.includes\(peC\)/.test(s) && /e\.target\.id === 'peCWahl'/.test(s), 'Personen lassen sich nicht nach Community filtern');
  const nc = (s.match(/  function nwCs\(x, g\) \{[\s\S]*?\n  \}/) || [''])[0];
  assert(/tagWerte\(ev, 'h'\)/.test(nc) && /'c:' \+ ev\.pubkey/.test(nc) && /g\.kanten\.get\(id\)/.test(nc) && /liste\.filter\(x => nwCs\(x, g\)\.includes\(nwC\)\)/.test(s) && /e\.target\.id === 'nwCWahl'/.test(s), 'News lassen sich nicht nach Community filtern');
  assert(/\.c-filter select\{[^}]*min-height:44px/.test(html) && /\.c-filter select:focus-visible\{outline:3px solid/.test(html), 'Auswahl ohne Zielgröße oder Fokusrahmen');
});

Deno.test('Navigation: Nach dem Weg aus der offenen Navigation bleiben die Streifen auf der Seite des Dings stehen', () => {
  const st = (s.match(/  function sbLugStand\(v\) \{[\s\S]*?\n  \}/) || [''])[0], zu = (s.match(/  const sbZu = \(\) => \{[\s\S]*?\};/) || [''])[0];
  assert(/^  function sbLugStand\(v\) \{\n    sbV = v;/.test(st), 'Die Ansicht wird nicht gemerkt');
  assert(/sbEl\.classList\.remove\('auf'\)/.test(zu) && /if \(sbV\) sbLugStand\(sbV\);/.test(zu) && zu.indexOf("remove('auf')") < zu.indexOf('sbLugStand(sbV)'), 'Nach dem Schließen wird der Standort nicht neu gesetzt');
});

Deno.test('Communities: Auswahl nach Art in drei Labeln, von Hand zugeordnet', () => {
  assert(/data-cf="meine">Meine<\/button><button type="button" data-cf="thema">thematisch<\/button><button type="button" data-cf="institution">institutionell<\/button><button type="button" data-cf="projekt">projektbezogen<\/button>/.test(html), 'Knöpfe tragen nicht die drei Label');
  const cy = (s.match(/  const CY = \[[\s\S]*?\n  \];/) || [''])[0], arten = [...cy.matchAll(/\{ id: '([\w-]+)',[^\n]*?ty: '([\w ]*)'/g)];
  assert(arten.length > 15 && arten.every(m => m[2].split(' ').every(a => ['thema', 'institution', 'projekt'].includes(a))), 'Eine Community der Liste trägt eine andere Art');
  assert(arten.filter(m => m[2].split(' ').includes('projekt')).map(m => m[1]).sort().join() === 'oercommunity,religlobal', 'Projektteams');
  // eine Community kann mehrere Arten tragen und steht dann unter jedem ihrer Label
  assert(/meine\(c\) : c\.ty\.split\(' '\)\.includes\(cyFilter\)/.test(s) && arten.filter(m => m[2].includes(' ')).map(m => m[1]).sort().join() === 'konfi,kuru,relilab', 'Mehrfachzuordnung');
  // wer nur über den Datenraum bekannt ist, bekommt keine Art untergeschoben
  const art = (s.match(/  const CY_ART = new Map\(\[[\s\S]*?\n  \]\);/) || [''])[0], zeilen = [...art.matchAll(/\['([0-9a-f]{64})', '(\w+)'\]/g)];
  assert(/col: C\.kooperieren, ty: cyArtVon\(hex, ev\), bio: about \?/.test(s) && /emb, \{ hex: ev\.pubkey, ty: c\.ty, bild/.test(s) && !/Institute &amp; Netzwerke/.test(html), 'Unbekannte Communities werden einer Art zugeschlagen');
  assert(zeilen.length === 9 && new Set(zeilen.map(m => m[1])).size === 9 && zeilen.every(m => ['thema', 'institution', 'projekt'].includes(m[2])), 'Zuordnung nach Schlüssel');
});

Deno.test('Vernetzte Suche lässt sich verlinken: Suchwort in der Adresse', () => {
  assert(/if \(pp\.has\('q'\)\) \{ const q = String\(pp\.get\('q'\) \|\| ''\)\.replace\(\/#\/g, ''\)\.trim\(\)\.slice\(0, 200\), feld = document\.getElementById\('ozSuche'\); if \(feld\) feld\.value = q; ozQ = q; \}/.test(s), 'Die Suche liest das Wort nicht aus der Adresse oder nicht als reinen Text');
  assert(/function ozAdresse\(\) \{[^\n]*ozWahl \? '\?wahl=' \+ encodeURIComponent\(ozWahl\) : q\.length >= 2 \? '\?q=' \+ encodeURIComponent\(q\) : ''/.test(s), 'Die Adresse schreibt das Suchwort nicht mit');
  assert(/CUR = ozAdresse\(\); try \{ history\.replaceState\(null, '', '#' \+ CUR\); \}/.test(s), 'Tippen füllt den Verlauf oder ändert die Adresse nicht');
});
