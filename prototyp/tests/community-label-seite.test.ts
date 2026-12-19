// Erklärseite zu den Community-Labeln (community-label.html): liest Konto und Liste aus der Hauptseite, nennt denselben Namensraum, schreibt nichts.
import { assert, assertEquals } from 'jsr:@std/assert@1';

const seite = Deno.readTextFileSync(new URL('../community-label.html', import.meta.url));
const haupt = Deno.readTextFileSync(new URL('../index.html', import.meta.url));

Deno.test('Erklärseite: derselbe Namensraum wie die Hauptseite, Konto nur aus der Hauptseite', () => {
  const ns = (haupt.match(/const LABEL_NS = '([^']+)'/) || [])[1];
  assert(ns, 'Namensraum in index.html');
  assert(seite.includes(`const NS = '${ns}';`), 'Namensraum der Seite');
  assert(seite.includes("fetch('index.html'"), 'liest die Hauptseite');
  assert(!/[0-9a-f]{64}/.test(seite), 'kein fest eingetragener Schlüssel');
});

Deno.test('Erklärseite: liest nur, signiert und sendet nichts, schließt die Verbindungen', () => {
  assert(!seite.includes("'EVENT',") && !seite.includes('window.nostr') && !seite.includes('nsec'), 'kein Senden, kein Signieren');
  assert(seite.includes('ws.close()'), 'Verbindung wird geschlossen');
  assert(!seite.includes('groups.'), 'kein Gruppen-Relay');
});

Deno.test('Erklärseite: der Name des Datenraum-Anbieters steht nicht im sichtbaren Text, die Übersicht verlinkt die Seite', () => {
  const sichtbar = seite.replace(/<script>[\s\S]*<\/script>/, '').replace(/<style>[\s\S]*<\/style>/, '');
  assert(!/edufeed/i.test(sichtbar), 'kein Anbietername im Text');
  assertEquals(haupt.split('href="community-label.html"').length - 1, 1);
});

Deno.test('Logo: die runde Blume liegt als SVG mit fünf Kreisen und als PNG vor', () => {
  const svg = Deno.readTextFileSync(new URL('../logo/relihub-blume.svg', import.meta.url));
  assertEquals(svg.split('<circle').length - 1, 5);
  assert(Deno.statSync(new URL('../logo/relihub-blume.png', import.meta.url)).size > 1000);
});

Deno.test('Erklärseite: ein Maßstab für Community, die Art ist nur der Rahmen', () => {
  const i = seite.indexOf('<h2>Was hier als Community zählt</h2>'), j = seite.indexOf('<h2>Drei Arten</h2>');
  assert(i > 0 && i < j, 'Der Maßstab steht nicht vor den Arten');
  const text = seite.slice(i, j);
  assert(/„Wo zwei oder drei versammelt sind“/.test(text) && /Menschen zusammenkommen und gemeinsam an religiöser Bildung arbeiten/.test(text), 'Der Maßstab fehlt');
  assert(/hinter dem niemand zusammenkommt, ist keine Community/.test(text) && (text.match(/<p>/g) || []).length === 2, 'Die Abgrenzung fehlt oder der Abschnitt ist nicht knapp');
  assert(/in welchem Rahmen die zwei oder drei zusammenkommen/.test(seite.slice(j, j + 200)), 'Die Arten sind nicht als Rahmen erklärt');
});
