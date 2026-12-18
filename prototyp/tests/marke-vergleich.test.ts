import { assert, assertEquals } from 'jsr:@std/assert@1';
import { appScript, consoleScript, html } from './helfer.ts';
const s = appScript();
const fn = (name: string) => (s.match(new RegExp(`  function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`)) || [''])[0];

Deno.test('Vergleich der Fassungen: Der Name wird samt Artikel ersetzt', () => {
  const mkText = new Function(fn('mkText') + '; return mkText;')();
  assertEquals(mkText('Keine weitere Plattform: rpi-virtuell verbindet, was es gibt.'), 'Keine weitere Plattform: rpi-virtuell verbindet, was es gibt.');
  assertEquals(mkText('Suche bei rpi-virtuell'), 'Suche bei rpi-virtuell');
  assertEquals(mkText('Zu den Communities von rpi-virtuell'), 'Zu den Communities von rpi-virtuell');
  assertEquals(mkText('zu rpi-virtuell und von rpi-virtuell'), 'zu rpi-virtuell und von rpi-virtuell');
  assertEquals(mkText('Mein rpi-virtuell'), 'Mein rpi-virtuell');
  assertEquals(mkText('rpi-virtuell · Termine'), 'rpi-virtuell · Termine');
  assertEquals(mkText('relihub-leiste und RelihubSteuerkonsole'), 'relihub-leiste und RelihubSteuerkonsole', 'Technische Kennungen werden umgeschrieben');
});

Deno.test('Eine Marke (ADR-0023): kein Umschalter, keine zweite Fassung', () => {
  assert(!/mk-leiste/.test(html) && !/data-marke=/.test(html) && !/Vergleich der Fassungen/.test(html), 'Der Umschalter steht noch in der Seite');
  const c = consoleScript();
  assert(/window\.RH_MARKE = 'rpi';\n  document\.documentElement\.classList\.add\('marke-rpi'\);/.test(c), 'rpi-virtuell gilt nicht ohne Bedingung');
  assert(/localStorage\.removeItem\('relihub:marke'\)/.test(c) && !/localStorage\.setItem\('relihub:marke'/.test(html) && !/get\('marke'\)/.test(c), 'Die Fassung lässt sich noch über Adresse oder Speicher wählen');
  assert(/<title>rpi-virtuell · Prototyp<\/title>/.test(html), 'Der Seitentitel nennt noch den alten Namen');
  assert(/closest\('script,style,textarea,\[data-mk-fest\]'\)/.test(s), 'Skripte, Stile, Eingaben oder der Umschalter werden umgeschrieben');
});

Deno.test('Vergleich der Fassungen: rpi-virtuell ist das Ganze und kein Ort', () => {
  for (const liste of ['PARTNERS', 'LEISTE', 'OEKO_ORTE']) assert(new RegExp(`if \\(RPI\\) ${liste}\\.splice\\(${liste}\\.findIndex\\(`).test(s), liste + ' führt rpi-virtuell weiter als Ort');
  assert(/if \(RPI\) \{ mkMarke\(\); mkWurzel\(document\.documentElement\); \}/.test(s), 'Die bisherige Fassung wird angefasst, oder die neue startet nicht');
  assert(/FARBE\.ich = \['#0073AA', '#FFFFFF'\]/.test(consoleScript()), 'Die Mitte trägt nicht die Farbe der Marke');
  const mkKeinOrt = new Function('RPI', 'crHex', fn('mkKeinOrt') + '; return mkKeinOrt;');
  const an = mkKeinOrt(true, () => 'ab'), aus = mkKeinOrt(false, () => 'ab');
  assertEquals([an({ id: 'rpi-virtuell' }), an({ n: 'rpi-virtuell' }), an({ hex: 'ab', n: 'x' }), an({ id: 'relilab', n: 'relilab', hex: 'cd' })], [true, true, true, false]);
  assertEquals(aus({ id: 'rpi-virtuell' }), false, 'Die bisherige Fassung verliert die Community');
  assert(/cyDaten\.liste\.filter\(c => !mkKeinOrt\(c\)\)/.test(s) && /CY\.filter\(c => !mkKeinOrt\(c\) &&/.test(s), 'Die Liste der Communities führt rpi-virtuell weiter');
  assert(/leit\.textContent = MK_CLAIM/.test(s) && /const MK_CLAIM = 'Dein Netzwerk für religionsbezogene Bildung';/.test(s), 'Der Leitsatz der Fassung fehlt');
  assert(/const MK_FUEHR = 'Die Blume führt dich zu Material, Terminen, News, Communities und Personen /.test(s) && /class="st-runter">Mehr dazu weiter unten</.test(s) && /getElementById\('vDrei'\)/.test(s) && !/scrollIntoView\(\{ behavior: matchMedia/.test(s), 'Die zweite Zeile im Kopf oder ihr Weg nach unten fehlt');
});

Deno.test('Vergleich der Fassungen: Marke liegt als Datei vor, Unterseiten tragen ihr Ding', () => {
  const svg = Deno.readTextFileSync(new URL('../logo/rpi-virtuell-bluete.svg', import.meta.url));
  assertEquals(svg.split('opacity=".66"').length - 1, 5, 'Die Blüte hat keine fünf Blätter');
  for (const f of ['#85992C', '#DAB000', '#F1693E', '#B549F0', '#AF4112']) assert(svg.includes(f), 'Farbe der Steuerung fehlt: ' + f);
  assert(/bunt: 'rpi-virtuell-blume', blau: 'rpi-virtuell-zeichen-weiss'/.test(s) && /zeichen\(ZK_DATEI\[window\.RH_ZEICHEN\]\)/.test(s) && /html\.marke-rpi \.hub-top\{background:#0073AA;color:#fff\}/.test(html) && /<b class="mk-name">rpi-virtuell<\/b>/.test(s), 'Das Zeichen oder der Name daneben fehlt im Kopf');
  const blume = Deno.readTextFileSync(new URL('../logo/rpi-virtuell-blume.svg', import.meta.url));
  for (const f of ['#85992C', '#DAB000', '#F1693E', '#B549F0', '#AF4112']) assert(blume.includes(`r="100" fill="${f}" opacity=".66"`), 'Der Blume im Kopf fehlt ein Blatt: ' + f);
  assert(/<g fill="#fff">(<circle [^>]*r="100"\/>){5}<\/g>/.test(blume) && !blume.includes('stroke'), 'Die Blume im Kopf hat keinen deckenden Grund oder ist aus Ringen gezeichnet');
  assert(/\.brand \.mk-logo\{[^}]*filter:drop-shadow/.test(html) && /\.brand:hover \.mk-logo,\.brand:focus-visible \.mk-logo\{/.test(html), 'Die Blume im Kopf hebt sich nicht wie ein Knopf ab');
  for (const [datei, farbe] of [['rpi-virtuell-zeichen', '#0073aa'], ['rpi-virtuell-zeichen-weiss', '#fff']]) {
    const z = Deno.readTextFileSync(new URL(`../logo/${datei}.svg`, import.meta.url));
    assertEquals(z.split('stroke-width="18"').length - 1, 5, 'Das Zeichen hat keine fünf Ringe: ' + datei);
    assertEquals(z.split('<clipPath ').length - 1, 10, 'Die Überlagerungen der Ringe sind nicht gefüllt: ' + datei);
    assert(!z.includes('<path ') && z.split(`"${farbe}"`).length - 1 === 15, 'Das Zeichen ist nicht einfarbig und ohne Schrift: ' + datei);
  }
  const bewegt = Deno.readTextFileSync(new URL('../logo/rpi-virtuell-bluete-bewegt.svg', import.meta.url));
  assert(/animation:auf 6s ease-in-out infinite/.test(bewegt), 'Die Blüte am i entfaltet sich nicht in einer Schleife');
  assert(/@media\(prefers-reduced-motion:reduce\)\{\.f,\.b circle\{animation:none\}\.p\{animation:none;opacity:0\}\}/.test(bewegt), 'Abgeschaltete Bewegung wird übergangen');
  assertEquals(bewegt.split('<g class="b"').length - 1, 2, 'Weißer Grund und Farben wachsen nicht gemeinsam');
  assert(bewegt.indexOf('<g transform="translate(461 64) scale(.6)">') > bewegt.lastIndexOf('<path '), 'Die Blüte liegt hinter der Schrift');
  assert(/viewBox="0 -75 642 642"/.test(bewegt) && /viewBox="0 -75 642 642"/.test(svg), 'Die Blüte tritt nicht aus dem Quadrat');
  assert(64 + 0.6 * (79.3 + 124) < 191.46, 'Die Blüte überdeckt den Stamm des i');
  assert(/@keyframes punkt\{[^@]*translate\(0,-78\.7px\) scale\(0\)/.test(bewegt) && /@keyframes steig\{0%,12%\{transform:translate\(0,131px\) rotate\(-72deg\)\}34%,64%\{transform:translate\(0,0\) rotate\(0deg\)\}/.test(bewegt), 'Der Punkt verwandelt sich nicht in die Blüte');
  assertEquals(bewegt.split('r="124"').length - 1, 5, 'Der weiße Rand der Blüte ist zu dünn');
  const c = consoleScript();
  assert(/marke = rpi && !attrMitte && !!ort && ort\.label === 'rpi-virtuell'/.test(c) && /if \(marke && unter\) \{[^\n]*\n\s+el\('rect', \{ x: -66, y: -24, width: 132, height: 48, rx: 8, fill: '#0073AA' \}, mitte\);\n\s+this\.text\(mitte, unter, 0, 1, 23, '#FFFFFF', 'lbl'\);/.test(c), 'In der Mitte der Startblume steht nicht nur das Wort, weiß auf Blau');
  assert(/mFarbe = \(ort && ort\.color\) \|\| rpi \? '#FFFFFF' : '#1B2440'/.test(c) && /rpi \? '#0073AA' : '#FFFFFF'/.test(c), 'Die Mitte ist in der Fassung nicht weiß auf Blau');
  assert(/<span class="mk-portal">Netzwerk<\/span>/.test(s), 'Das Wort Netzwerk fehlt an der Marke');
  assert(/k\.nodeType === 3 \|\| k\.nodeName === 'SMALL'\) k\.remove\(\)/.test(s), 'Der Zusatz hinter dem Namen bleibt in der Fassung stehen');
  assert(/rx: window\.RH_MARKE === 'rpi' \? 8 : unter \? 22 : 19/.test(consoleScript()), 'Die Mitte der Blume hat in der Fassung nicht die knappen Ecken');
  for (const v of ['v-material', 'v-fortbildungen', 'v-personen', 'v-news', 'v-communities']) assert(s.includes(`'${v}': [`), 'Unterseite ohne Kennzeichnung: ' + v);
});

Deno.test('Vergleich der Fassungen: Der Anmeldeweg folgt der Fassung, ohne Speicher und ohne Abruf', async () => {
  const weg = await Deno.readTextFile(new URL('../anmeldung.html', import.meta.url));
  const skript = (weg.match(/<script type="module">([\s\S]*?)<\/script>/) || ['', ''])[1];
  assert(/const RPI = true;/.test(skript) && !/RH_MARKE/.test(skript) && /<title>rpi-virtuell · Anmeldung/.test(weg), 'Der Weg trägt nicht immer die Gestalt von rpi-virtuell');
  assert(!/localStorage/.test(skript) && /const MK_LOGO = '<svg /.test(skript) && /'data:image\/svg\+xml,' \+ encodeURIComponent\(ZEICHEN_BLAU \? MK_LOGO_BLAU : MK_LOGO\)/.test(skript), 'Die Marke käme aus dem Speicher oder von außen');
  assert(!/ReliHub/.test(weg) && !/MK_WORT|\bmk\(|MutationObserver/.test(skript), 'Der alte Name steht noch im Weg, oder beim Anzeigen wird noch getauscht');
  assert(/Das Netzwerk verbindet Materialien/.test(weg) && /Das Netzwerk versendet nichts\. Es öffnet deine eigene App/.test(weg) && /Jetzt im Netzwerk durchstarten/.test(weg) && /Mein rpi-virtuell-Schlüssel/.test(weg), 'Die Sätze des Wegs nennen das Netzwerk nicht');
  assert(/>rpi-virtuell<\/text>/.test(weg) && />Fortbildungen<\/text>/.test(weg), 'Das Türenbild nennt die Türen nicht fest');
  assert(/<b>rpi-virtuell <span class="mk-netz">Netzwerk<\/span><\/b>/.test(skript) && /const MK_LOGO = '<svg [^']*fill="#85992C" opacity="\.66"/.test(skript) && /\.marke-rpi \.kopf\{[^}]*background:#0073aa/.test(weg), 'Kopf mit Netzwerk und Blau fehlt');
  assert(/html\.marke-rpi \.an-dialog\{border-top:8px solid #0073AA/.test(html), 'Der Anmeldekasten trägt die Farbe der Marke nicht');
});

Deno.test('Startseite: Der Satz neben der Blume beginnt bei der Mitte und nennt keinen Markennamen', () => {
  const satz = fn('startSatz');
  assert((satz.match(/'Die Mitte bist du: /g) || []).length === 2 && !/rpi-virtuell|rpi-virtuell/.test(satz), 'Der Satz beginnt nicht bei der Mitte oder hängt an einem Namen');
  assert(/'ich': 'Die Mitte bist du: Hier meldest du dich an und kommst zu deinem Profil\.'/.test(s), 'Der Satz beim Überfahren der Mitte fehlt');
});

Deno.test('Der Satz der Zeichen liegt im Logo-Ordner, mit Quadrat und Übersicht', () => {
  const lies = (n: string) => Deno.readTextFileSync(new URL('../logo/' + n, import.meta.url));
  for (const n of ['rpi-virtuell-zeichen.svg', 'rpi-virtuell-zeichen-weiss.svg', 'rpi-virtuell-zeichen-schrift.svg', 'rpi-virtuell-zeichen-weiss-schrift.svg', 'rpi-virtuell-blume.svg', 'rpi-virtuell-blume-quadrat.svg']) {
    const z = lies(n);
    assert(z.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox=') && /<title>rpi-virtuell<\/title>/.test(z), 'Kein eigenständiges Bild mit Titel: ' + n);
    assert(!/<script|href=|<image/.test(z), 'Das Bild lädt etwas nach oder trägt ein Skript: ' + n);
  }
  const q = lies('rpi-virtuell-blume-quadrat.svg');
  assert(/viewBox="-256 -256 512 512"/.test(q) && /<rect x="-256" y="-256" width="512" height="512" fill="#0073aa"\/>/.test(q), 'Das Quadrat ist nicht quadratisch oder nicht im Blau der Marke');
  for (const f of ['#85992C', '#DAB000', '#F1693E', '#B549F0', '#AF4112']) assert(q.includes(`fill="${f}" opacity=".66"`), 'Der Blume im Quadrat fehlt ein Blatt: ' + f);
  assert(/feDropShadow/.test(q), 'Die Blume im Quadrat hebt sich nicht ab');
  for (const n of ['rpi-virtuell-zeichen-schrift.svg', 'rpi-virtuell-zeichen-weiss-schrift.svg']) assert(lies(n).includes('<path '), 'Die Schrift fehlt im Zeichen: ' + n);
  const blatt = lies('rpi-virtuell-zeichen.html');
  assert(!/<img |<script|Portal|ReliHub/.test(blatt) && blatt.split('<svg ').length - 1 > 20, 'Die Übersicht lädt Bilder nach, trägt ein Skript oder nennt alte Namen');
  assert(/Dein Netzwerk für religionsbezogene Bildung/.test(blatt), 'Der Leitsatz fehlt in der Übersicht');
});

Deno.test('Jedes Zeichen liegt auch als PNG vor, das Quadrat in drei Größen', () => {
  const kante = (n: string) => {
    const b = Deno.readFileSync(new URL('../logo/' + n, import.meta.url));
    assertEquals([...b.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'Keine PNG-Datei: ' + n);
    const v = new DataView(b.buffer, b.byteOffset);
    return [v.getUint32(16), v.getUint32(20), b[25]];   // Breite, Höhe, Farbtyp (6 = mit Durchsicht)
  };
  for (const n of ['rpi-virtuell-blume', 'rpi-virtuell-zeichen', 'rpi-virtuell-zeichen-weiss', 'rpi-virtuell-zeichen-schrift', 'rpi-virtuell-zeichen-weiss-schrift']) assertEquals(kante(n + '.png'), [1024, 1024, 6], n + ' ist nicht 1024 Pixel groß oder hat keinen durchsichtigen Grund');
  for (const [n, g] of [['rpi-virtuell-blume-quadrat', 1024], ['rpi-virtuell-blume-quadrat-512', 512], ['rpi-virtuell-blume-quadrat-192', 192]] as const) assertEquals(kante(n + '.png').slice(0, 2), [g, g], n + ' hat die falsche Größe');
});

Deno.test('Das Quadrat mit Blume ist das Symbol jeder Seite', async () => {
  for (const n of ['index.html', 'community-label.html', 'redaktion.html', 'wuchsformen.html']) {
    const seite = await Deno.readTextFile(new URL('../' + n, import.meta.url));
    assert(seite.includes('<link rel="icon" href="logo/rpi-virtuell-blume-quadrat.svg" type="image/svg+xml">'), 'Das Symbol fehlt: ' + n);
    assert(seite.includes('<link rel="icon" href="logo/rpi-virtuell-blume-quadrat-192.png" type="image/png" sizes="192x192">') && seite.includes('<link rel="apple-touch-icon" href="logo/rpi-virtuell-blume-quadrat-192.png">'), 'Die PNG-Fassung des Symbols fehlt: ' + n);
    assertEquals(seite.split('rel="icon"').length - 1, 2, 'Ein altes Symbol steht noch in ' + n);
  }
  const weg = await Deno.readTextFile(new URL('../anmeldung.html', import.meta.url));
  assert(/<link rel="icon" href="data:image\/svg\+xml,[^"]*0073aa[^"]*" type="image\/svg\+xml">/.test(weg), 'Der Anmeldeweg trägt das Symbol nicht eingebettet');
  assert(/img-src data: blob:; connect-src 'none'/.test(weg), 'Die Sicherheitsregel des Anmeldewegs wurde für das Symbol gelockert');
});


Deno.test('Vergleich zweier Zeichen: Umschalter im Kopf, ohne Wahl gilt die vielfarbige Blume', () => {
  assert(/<div class="zk-leiste" role="group" aria-label="Vergleich zweier Zeichen" data-mk-fest>/.test(html), 'Die Leiste fehlt oder wird umgeschrieben');
  assert(/data-zeichen="bunt">Vielfarbige Blume<\/button><button type="button" data-zeichen="blau">Sachliche Blüte</.test(html), 'Die beiden Knöpfe fehlen');
  assert(/window\.RH_ZEICHEN = z === 'blau' \? 'blau' : 'bunt';/.test(html), 'Ohne Wahl gilt nicht die vielfarbige Blume');
  assert(/function zkSetzen\(z\) \{[\s\S]*?setAttribute\('aria-pressed'/.test(html), 'Die Knöpfe sagen nicht, welche Fassung gilt');
  for (const f of ['rpi-virtuell-blume', 'rpi-virtuell-zeichen-weiss']) Deno.statSync(new URL(`../logo/${f}.svg`, import.meta.url));
});

Deno.test('Der frühere Name steht in keiner Seite mehr, nur noch im Auffangnetz für geladene Inhalte', () => {
  for (const f of ['anmeldung.html', 'wuchsformen.html', 'community-label.html', 'redaktion.html']) assert(!Deno.readTextFileSync(new URL('../' + f, import.meta.url)).includes('ReliHub'), 'Der alte Name steht in ' + f);
  const a = html.indexOf('// ---------- Auffangnetz für den früheren Namen'), b = html.indexOf('// Unterseiten der Fassung rpi-virtuell');
  assert(a > 0 && b > a && !(html.slice(0, a) + html.slice(b)).includes('ReliHub'), 'Der alte Name steht außerhalb des Auffangnetzes in der Hauptseite');
});

Deno.test('Vergleich zweier Zeichen: Der Anmeldeweg folgt der Wahl über die Adresse, ohne Speicher', async () => {
  const weg = await Deno.readTextFile(new URL('../anmeldung.html', import.meta.url));
  const skript = (weg.match(/<script type="module">([\s\S]*?)<\/script>/) || ['', ''])[1];
  assert(/r\.src = 'anmeldung\.html\?v=' \+ Date\.now\(\) \+ \(window\.RH_ZEICHEN === 'blau' \? '&zeichen=blau' : ''\);/.test(html), 'Die Seite gibt die Wahl nicht an den Weg weiter');
  assert(/const ZEICHEN_BLAU = \/\[\?&\]zeichen=blau\(&\|\$\)\/\.test\(location\.search\);/.test(skript) && /encodeURIComponent\(ZEICHEN_BLAU \? MK_LOGO_BLAU : MK_LOGO\)/.test(skript) && !/localStorage/.test(skript), 'Der Weg liest die Wahl nicht aus der Adresse');
  assert(/const MK_LOGO_BLAU = '<svg [^']*aria-label="rpi-virtuell: Blüte aus fünf Ringen"[^']*fill="#fff"/.test(skript), 'Die sachliche Blüte fehlt im Weg');
});
