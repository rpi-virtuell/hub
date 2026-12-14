import { assert, assertEquals } from 'jsr:@std/assert@1';
import { appScript, html } from './helfer.ts';
const s = appScript();
const block = (re: RegExp) => (s.match(re) || [''])[0];
const fn = (name: string) => block(new RegExp(`  function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`));
const bau = (name: string, extra = '') => new Function(extra + fn(name) + `; return ${name};`)();

Deno.test('Profil bearbeiten: Das bisherige Profil bleibt, die Felder liegen darüber', () => {
  const pbInhalt = bau('pbInhalt');
  const alt = { name: 'testi', display_name: 'Test Person', about: 'Alt', nip05: 'a@b.org', lud16: 'x@y.z', fremd: { a: 1 }, edufeed: { interests: ['alt'], subjects: [{ id: 'x' }] } };
  const f = { name: 'Test Person', nameAlt: 'Test Person', about: 'Neu', picture: '', banner: 'https://b.example/b.jpg', website: '', educationalLevels: [{ id: 'l' }], subjects: [], locations: [{ name: 'Kassel' }] };
  const c = pbInhalt(alt, f);
  assertEquals([c.nip05, c.lud16, c.fremd], ['a@b.org', 'x@y.z', { a: 1 }]);
  assertEquals([c.name, c.display_name], ['testi', 'Test Person'], 'Ein unveränderter Name überschreibt name oder display_name');
  assertEquals([c.about, c.picture, c.banner, c.website], ['Neu', '', 'https://b.example/b.jpg', '']);
  assertEquals(c.edufeed, { educationalLevels: [{ id: 'l' }], subjects: [], locations: [{ name: 'Kassel' }] }, 'Das Feld edufeed wird nicht ganz ersetzt, oder Interessen bleiben im kind 0');
  assertEquals(alt.about, 'Alt', 'Das bisherige Profil wird verändert');
  const um = pbInhalt(alt, { ...f, name: 'Neuer Name' });
  assertEquals([um.name, um.display_name], ['Neuer Name', 'Neuer Name']);
  const ohneAnzeige = pbInhalt({ name: 'a' }, { ...f, name: 'b', nameAlt: 'a' });
  assert(ohneAnzeige.name === 'b' && !('display_name' in ohneAnzeige), 'display_name entsteht, wo es das Feld nicht gab');
  const neu = pbInhalt(null, { ...f, nameAlt: '' });
  assertEquals([neu.name, neu.display_name], ['Test Person', 'Test Person']);
});

Deno.test('Profil bearbeiten: pädagogischer Kontext wird nachsichtig gelesen', () => {
  const pbKontext = bau('pbKontext', fn('pbOhneDoppelte'));
  const leer = { educationalLevels: [], subjects: [], locations: [], interests: [] };
  for (const c of [null, {}, { edufeed: 'x' }, { edufeed: [] }, { edufeed: { subjects: 'x', locations: {}, interests: 3 } }]) assertEquals(pbKontext(c), leer);
  const k = pbKontext({ edufeed: { educationalLevels: [{ id: 'a' }, { id: 'a' }, { ohne: 1 }, null], subjects: [{ id: 's', vocab: 'schulfaecher' }], locations: [{ name: ' Münster ', lat: 51.9, lng: 7.6 }, { name: 'Kassel', lat: 'x' }, { name: ' ' }, 'Ort'], interests: ['Frieden', 'frieden', ' ', 4, 'Bibel'] } });
  assertEquals(k.educationalLevels, [{ id: 'a' }]);
  assertEquals(k.subjects, [{ id: 's', vocab: 'schulfaecher' }]);
  assertEquals(k.locations, [{ name: 'Münster', lat: 51.9, lng: 7.6 }, { name: 'Kassel' }]);
  assertEquals(k.interests, ['Frieden', 'Bibel']);
});

Deno.test('Profil bearbeiten: Interessen stehen in kind 10015, andere Tags und der Inhalt der Liste bleiben', () => {
  const pbListe = bau('pbListe', fn('pbOhneDoppelte') + fn('pbInteressen'));
  const alt = { kind: 10015, content: 'verschlüsselt', tags: [['t', 'Frieden'], ['a', '30015:x:y'], ['t', 'Bibel']] };
  assertEquals(pbListe(alt, ['Frieden', 'Bibel']), null, 'Ohne Änderung wird gesendet');
  assertEquals(pbListe(null, []), null);
  assertEquals(pbListe(alt, ['Bibel', 'Advent']), { kind: 10015, content: 'verschlüsselt', tags: [['a', '30015:x:y'], ['t', 'Bibel'], ['t', 'Advent']] });
  assertEquals(pbListe(null, ['Advent']), { kind: 10015, content: '', tags: [['t', 'Advent']] });
});

Deno.test('Profil bearbeiten: Namen der Begriffe', () => {
  const pbLabel = bau('pbLabel');
  assertEquals([pbLabel({ id: 'x', prefLabel: { de: 'Schule', en: 'School' } }), pbLabel({ id: 'x', prefLabel: { en: 'School' } }), pbLabel({ id: 'x', prefLabel: { de: { a: 1 } } }), pbLabel({ id: 'x' }), pbLabel(null)], ['Schule', 'School', 'x', 'x', '']);
});

Deno.test('Profil bearbeiten: frisch lesen, nichts blind überschreiben, über den einen Sendeweg', () => {
  const auf = fn('pbAuf'), sp = fn('pbSpeichern');
  assert(/\{ bericht: true \}/.test(auf) && /\{ kinds: \[0\], authors: \[hex\], limit: 1 \}, \{ kinds: \[10015\], authors: \[hex\], limit: 1 \}, \{ kinds: \[0\], authors: \[FO_HEX\], limit: 1 \}/.test(auf), 'Der Kasten liest nicht frisch, oder der Gesundheitsblick fehlt');
  assert(/if \(!events\.length\) \{[^}]*Die Relays antworten gerade nicht[^}]*return false; \}/.test(auf), 'Ohne Antwort der Relays gäbe es Felder zum Überschreiben');
  assert(/if \(!ICH\.kann \|\| !ICH\.hex\)/.test(auf) && /if \(!ICH\.kann \|\| ICH\.hex !== hex\)/.test(sp), 'Bearbeiten geht ohne Schlüssel oder für ein fremdes Konto');
  assert(/signierenUndSenden\(\{ kind: 0, tags, content \}, 'Profil gespeichert'\)/.test(sp) && /signierenUndSenden\(vorlage, 'Interessen gespeichert'\)/.test(sp) && !/hubSenden|WebSocket|signEvent/.test(sp), 'Gespeichert wird nicht über den einen Sendeweg');
  assert(/const neu = pbInhalt\(pb\.alt, f\)/.test(sp) && /tags = pb\.tags/.test(sp), 'Das bisherige Profil oder seine Tags gehen beim Speichern verloren');
  assert(/PB_BILD\.test\(f\.picture\)/.test(sp) && /PB_BILD\.test\(f\.banner\)/.test(sp) && /PB_WEB\.test\(f\.website\)/.test(sp) && /const PB_BILD = \/\^https:\\\/\\\//.test(s), 'Bild, Banner oder Website werden nicht geprüft, oder Bilder ohne https gehen durch');
});

Deno.test('Profil bearbeiten: Felder wie im Datenraum, kein Hochladen, alles Fremde maskiert', () => {
  const z = fn('pbZeichnen'), d = (html.match(/<dialog class="pb-dialog" id="profilBearbeiten"[\s\S]*?<\/dialog>/) || [''])[0];
  for (const id of ['pbBild', 'pbBanner', 'pbName', 'pbUeber', 'pbFach', 'pbInteresse', 'pbOrt', 'pbWeb']) assert(new RegExp(`<label for="${id}">`).test(z) && new RegExp(`id="${id}"`).test(z), `Feld ${id} fehlt oder hat keine Beschriftung`);
  assert(/data-pb-bereich=/.test(z) && /<legend>In welchem Bildungsbereich arbeitest du\?<\/legend>/.test(z), 'Der Bildungsbereich fehlt');
  assert(/<button type="button" class="an-btn zweit" disabled aria-describedby="pbHochHinweis">Eigenes Bild hochladen<\/button>/.test(z) && /Das Hochladen wird erst freigeschaltet, wenn dein Konto verifiziert ist\./.test(z) && !/type="file"/.test(html), 'Das Hochladen ist nicht gesperrt');
  for (const w of ['pb.picture', 'pb.banner', 'pb.name', 'pb.about', 'pb.website']) assert(z.includes('${esc(' + w + ')}') && !z.includes('${' + w + '}'), `${w} steht unmaskiert im Kasten`);
  assert(/const n = esc\(name\(x\)\);/.test(fn('pbChips')), 'Fächer, Interessen oder Orte stehen unmaskiert im Kasten');
  assert(/aria-labelledby="pbTitel"/.test(d) && /<p class="an-fehler" id="pbFehler" role="alert" hidden><\/p>/.test(d) && /<button type="submit" class="an-btn" id="pbSpeichern">Profil speichern<\/button>/.test(d), 'Der Kasten hat keinen Namen, keine Meldung oder keinen Knopf zum Speichern');
  assert(!/edufeed/i.test(d) && !/>[^<]*edufeed[^<]*</i.test(z.replace(/https:\/\/blossom\.edufeed\.org/g, '')), 'Der Name des Datenraums steht in der Oberfläche');
  const faecher = (s.match(/const PB_FAECHER = (\[.*?\]);/) || ['', '[]'])[1], blueten = (s.match(/const PB_BLUETEN = (\[.*?\]);/) || ['', '[]'])[1];
  assertEquals((faecher.match(/\['s\d{4}','/g) || []).length, 61);
  assertEquals((blueten.match(/'[0-9a-f]{64}'/g) || []).length, 10);
  assert(/'s1024','Religionslehre \(evangelische\)'/.test(faecher) && /'s1026','Religionslehre \(katholische\)'/.test(faecher), 'Die Religionsfächer fehlen');
});

Deno.test('Profil bearbeiten: Knopf nur mit Schlüssel, Kontext auf der eigenen Profilseite', () => {
  const r = fn('ichRender'), l = fn('ichLaden');
  assert(/\$\{ICH\.kann && antwort \? `<button type="button" class="an-btn" data-pb-auf>\$\{p \? 'Profil bearbeiten' : 'Profil anlegen'\}<\/button>` : ''\}/.test(r), 'Der Knopf steht auch ohne Schlüssel oder ohne Antwort der Relays');
  assert(/l\.map\(esc\)\.join\(', '\)/.test(r) && /<p class="pe-kontext">\$\{kontext\}<\/p>/.test(r), 'Der Kontext fehlt auf der Profilseite oder steht unmaskiert da');
  assert(/\{ kinds: \[10015\], authors: \[hex\], limit: 1 \}/.test(l) && /ichDaten\.kontext = pbKontext\(roh\)/.test(l), 'Die Profilseite liest Kontext oder Interessen nicht');
  assert(!/anlegen kannst du es im Datenraum/.test(html), 'Der Hinweis schickt weiter in den Datenraum');
});
