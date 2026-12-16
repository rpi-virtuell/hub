// Redaktionsseite (redaktion.html): pflegt die Community-Label nur über das rpi-virtuell-Konto und behält keinen Schlüssel.
import { assert, assertEquals } from 'jsr:@std/assert@1';

const seite = Deno.readTextFileSync(new URL('../redaktion.html', import.meta.url));
const haupt = Deno.readTextFileSync(new URL('../index.html', import.meta.url));
const erklVerb = () => Deno.readTextFileSync(new URL('../community-label.html', import.meta.url)).includes("t[1] === 'verborgen' && t[2] === NS");
const fn = (name: string) => (seite.match(new RegExp(`(?:async )?function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`)) || [''])[0];

Deno.test('Redaktion: Namensraum wie die Hauptseite, Konto nur aus der Hauptseite, kein Gruppen-Relay', () => {
  const ns = (haupt.match(/const LABEL_NS = '([^']+)'/) || [])[1];
  assert(seite.includes(`const NS = '${ns}';`));
  assert(seite.includes("fetch('index.html'") && !/[0-9a-f]{64}/.test(seite), 'kein fest eingetragener Schlüssel');
  assert(!seite.includes('groups.'));
});

Deno.test('Redaktion: signiert nur für das rpi-virtuell-Konto, sonst Abbruch', () => {
  const v = fn('verbinden'), e = fn('mitErweiterung'), s = fn('veroeffentlichen');
  assert(v.includes('pk !== konto') && v.indexOf('pk !== konto') < v.indexOf('signierer = '), 'Bunker: Kontoprüfung vor dem Setzen');
  assert(e.includes('pk !== konto') && e.indexOf('pk !== konto') < e.indexOf('signierer = '), 'Erweiterung: Kontoprüfung vor dem Setzen');
  assertEquals(s.split('ev.pubkey !== konto').length - 1, 2, 'jedes signierte Event wird vor dem Senden geprüft');
  assert(s.includes('if (!signierer || !p.length) return;'));
});

Deno.test('Redaktion: gemerkt wird nur die Verbindung, kein Kontoschlüssel und kein Einmal-Geheimnis', () => {
  assertEquals(seite.split('localStorage.setItem(').length - 1, 1);
  assert(seite.includes("localStorage.setItem(MERK, JSON.stringify({ sk: bytesHex(sk), pubkey: bp.pubkey, relays: bp.relays }))"));
  assert(!/nsec/.test(seite) && seite.includes('type="password" id="anLink"') && seite.includes("$('anLink').value = ''"), 'Link wird verdeckt eingegeben und sofort geleert');
});

Deno.test('Redaktion: Label und Rücknahme wie im Werkzeug, Erklärseite verweist auf die Redaktion', async () => {
  const w = await import('../tools/community-label.ts');
  const kern = (seite.match(/function labelEvent[\s\S]*?\n}\n[\s\S]*?function ruecknahme[\s\S]*?\n}/) || [''])[0];
  const m = new Function('NS', 'RELAYS', `${kern}; return { labelEvent, ruecknahme };`)(w.NS, w.RELAYS);
  const hex = 'a'.repeat(64);
  assertEquals(m.labelEvent(hex, ['thema', 'projekt'], 5), w.labelEvent(hex, ['thema', 'projekt'], 5));
  assertEquals(m.ruecknahme(['x', 'y'], 5), w.ruecknahme(['x', 'y'], 5));
  // Ausblenden: dasselbe Label mit dem Wert „verborgen“, auch ohne Art
  assertEquals(m.labelEvent(hex, ['thema'], 5, true).tags, [['L', w.NS], ['l', 'thema', w.NS], ['l', 'verborgen', w.NS], ['p', hex, w.RELAYS[0]]]);
  assertEquals(m.labelEvent(hex, [], 5, true).tags.length, 3);
  assert(seite.includes("if (s.nach !== 'offen') {") && seite.includes("lv.append(iv, 'ausblenden')"));
  assert(erklVerb(), 'Erklärseite kennt verborgen');
  const erkl = Deno.readTextFileSync(new URL('../community-label.html', import.meta.url));
  assert(erkl.includes('href="redaktion.html"') && !erkl.includes('deno task'));
  const sichtbar = seite.replace(/<script[\s\S]*<\/script>/, '').replace(/<style>[\s\S]*<\/style>/, '');
  assert(!/edufeed/i.test(sichtbar));
});

Deno.test('Bunker-Bündel: trägt Quelle und Lizenzhinweis, die Quelle nennt die Version fest', () => {
  const b = Deno.readTextFileSync(new URL('../bunker-lib.js', import.meta.url)), q = Deno.readTextFileSync(new URL('../tools/bunker-quelle.ts', import.meta.url));
  assert(b.startsWith('/* bunker-lib.js:') && b.includes('tools/bunker-quelle.ts') && b.includes('BunkerSigner'));
  assertEquals((q.match(/npm:nostr-tools@2\.25\.2\//g) || []).length, 3);
});

Deno.test('Redaktion: die eine Frage steht vor der Liste', () => {
  const i = seite.indexOf('id="frage"'), j = seite.indexOf('id="stand"');
  assert(i > 0 && i < j && /Kommen hier zwei oder drei zusammen\? Dann wähle die Art\. Wenn nicht: ausblenden\. Unsicher: offen lassen/.test(seite.slice(i, j)), 'Die Frage fehlt oder steht nicht vor der Liste');
});
