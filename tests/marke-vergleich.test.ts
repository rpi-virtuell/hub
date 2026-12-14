import { assert, assertEquals } from 'jsr:@std/assert@1';
import { appScript, consoleScript, html } from './helfer.ts';
const s = appScript();
const fn = (name: string) => (s.match(new RegExp(`  function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`)) || [''])[0];

Deno.test('Vergleich der Fassungen: Der Name wird samt Artikel ersetzt', () => {
  const mkText = new Function(fn('mkText') + '; return mkText;')();
  assertEquals(mkText('Keine weitere Plattform: Der ReliHub verbindet, was es gibt.'), 'Keine weitere Plattform: rpi-virtuell verbindet, was es gibt.');
  assertEquals(mkText('Suche im ReliHub'), 'Suche bei rpi-virtuell');
  assertEquals(mkText('Zu den Communities des ReliHubs'), 'Zu den Communities von rpi-virtuell');
  assertEquals(mkText('zum ReliHub und vom ReliHub'), 'zu rpi-virtuell und von rpi-virtuell');
  assertEquals(mkText('Mein ReliHub'), 'Mein rpi-virtuell');
  assertEquals(mkText('ReliHub · Termine'), 'rpi-virtuell · Termine');
  assertEquals(mkText('relihub-leiste und RelihubSteuerkonsole'), 'relihub-leiste und RelihubSteuerkonsole', 'Technische Kennungen werden umgeschrieben');
});

Deno.test('Vergleich der Fassungen: Umschalter, Merken und Voreinstellung', () => {
  assert(/<div class="mk-leiste" role="group" aria-label="Vergleich zweier Fassungen" data-mk-fest>/.test(html), 'Umschalter fehlt oder wird selbst umgeschrieben');
  assert(/data-marke="relihub">ReliHub<\/button><button type="button" data-marke="rpi">rpi-virtuell<\/button>/.test(html), 'Die beiden Knöpfe fehlen');
  const c = consoleScript();
  assert(/window\.RH_MARKE = m === 'rpi' \? 'rpi' : 'relihub'/.test(c), 'Ohne Angabe gilt nicht die bisherige Fassung');
  assert(/localStorage\.setItem\('relihub:marke', q\)/.test(c) && /get\('marke'\)/.test(c), 'Die Fassung kommt nicht aus der Adresse oder wird nicht gemerkt');
  assert(/aria-pressed/.test(s) && /searchParams\.set\('marke'/.test(s), 'Der Umschalter sagt seinen Stand nicht an oder schreibt ihn nicht in die Adresse');
  assert(/closest\('script,style,textarea,\[data-mk-fest\]'\)/.test(s), 'Skripte, Stile, Eingaben oder der Umschalter werden umgeschrieben');
});

Deno.test('Vergleich der Fassungen: rpi-virtuell ist das Ganze und kein Ort', () => {
  for (const liste of ['PARTNERS', 'LEISTE', 'OEKO_ORTE']) assert(new RegExp(`if \\(RPI\\) ${liste}\\.splice\\(${liste}\\.findIndex\\(`).test(s), liste + ' führt rpi-virtuell weiter als Ort');
  assert(/if \(RPI\) \{ mkMarke\(\); mkWurzel\(document\.documentElement\); \}/.test(s), 'Die bisherige Fassung wird angefasst, oder die neue startet nicht');
  assert(/FARBE\.ich = \['#0073AA', '#FFFFFF'\]/.test(consoleScript()), 'Die Mitte trägt nicht die Farbe der Marke');
});

Deno.test('Vergleich der Fassungen: Marke liegt als Datei vor, Unterseiten tragen ihr Ding', () => {
  const svg = Deno.readTextFileSync(new URL('../logo/rpi-virtuell-bluete.svg', import.meta.url));
  assertEquals(svg.split('opacity=".66"').length - 1, 5, 'Die Blüte hat keine fünf Blätter');
  for (const f of ['#85992C', '#DAB000', '#F1693E', '#B549F0', '#AF4112']) assert(svg.includes(f), 'Farbe der Steuerung fehlt: ' + f);
  assert(/src="logo\/rpi-virtuell-bluete\.svg" alt="rpi-virtuell"/.test(s), 'Die Marke hat keinen Alternativtext');
  for (const v of ['v-material', 'v-fortbildungen', 'v-personen', 'v-news', 'v-communities']) assert(s.includes(`'${v}': [`), 'Unterseite ohne Kennzeichnung: ' + v);
});
