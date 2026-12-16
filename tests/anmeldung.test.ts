// Anmeldeweg als separater Entwurf (anmeldung.html): Der geheime Schlüssel darf die Seite nicht verlassen.
import { decode, decrypt, encrypt, finalizeEvent, generateSecretKey, getPublicKey, npubEncode, nsecEncode } from '../schluessel-lib.js';

const seite = Deno.readTextFileSync(new URL('../anmeldung.html', import.meta.url));
const skript = (seite.match(/<script type="module">([\s\S]*?)<\/script>/) || ['', ''])[1];
function assert(b: unknown, text: string) { if (!b) throw new Error(text); }
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, '0')).join('');

Deno.test('Anmeldung: Die Seite kann keine Verbindung nach außen aufbauen', () => {
  const csp = (seite.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || ['', ''])[1];
  assert(/default-src 'none'/.test(csp) && /connect-src 'none'/.test(csp) && /form-action 'none'/.test(csp) && /script-src 'self' 'unsafe-inline'(;|$)/.test(csp), 'Die Richtlinie lässt Verbindungen oder fremde Skripte zu');
  assert(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(skript), 'Das Skript der Seite ruft etwas ab oder sendet etwas');
});

Deno.test('Anmeldung: Der Schlüssel wird nirgends abgelegt', () => {
  assert(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(skript), 'Der Schlüssel landet im Browser-Speicher');
  assert(/if \(Z\.sk\) Z\.sk\.fill\(0\);/.test(skript), '„Von vorn“ räumt den Schlüssel nicht weg');
});

Deno.test('Anmeldung: Verschickt wird nur die geschützte Fassung', () => {
  for (const weg of ['teilen', 'mail', 'telegram', 'sms', 'datei-geschuetzt']) {
    assert(new RegExp('data-weg="' + weg + '" data-braucht-pw').test(seite), 'Der Weg ' + weg + ' geht ohne Passwort');
  }
  const nachricht = (skript.match(/const nachricht = \(\) => ([^\n]+)/) || ['', ''])[1];
  assert(/Z\.geschuetzt/.test(nachricht) && !/Z\.nsec|Z\.sk/.test(nachricht), 'Die Nachricht zum Verschicken enthält den ungeschützten Schlüssel');
  for (const weg of ['teilen', 'mail', 'telegram', 'sms']) {
    const zeile = (skript.match(new RegExp("'" + weg + "': [^\\n]+")) || [''])[0];
    assert(/nachricht\(\)/.test(zeile) && !/Z\.nsec/.test(zeile), 'Der Weg ' + weg + ' verschickt nicht die geschützte Nachricht');
  }
});

Deno.test('Anmeldung: Schreibweise rpi-virtuell, edufeed nur als eine Tür', () => {
  const text = seite.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  assert(!/\brelihub\b/.test(text), 'In der Oberfläche steht „relihub“ statt „rpi-virtuell“');
  assert((seite.match(/edufeed/g) || []).length === 2, 'edufeed kommt außerhalb des Türenbilds vor');
});

Deno.test('Anmeldung: Lesen geht ohne Schlüssel, der Passwortspeicher wird angeboten, Bewegung lässt sich abstellen', () => {
  const bild = (n: string) => (seite.match(new RegExp('data-schritt="' + n + '"[\\s\\S]*?</section>')) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert(/auch ohne Schlüssel/.test(bild('bild2')) && /fürs Mitmachen/.test(bild('bild2')), 'Bild 2 sagt nicht, dass Hineinschauen ohne Schlüssel geht');
  assert(/Solange du nur liest, sieht dich niemand/.test(bild('bild3')), 'Bild 3 sagt nicht, dass das Profil erst beim Beitragen sichtbar wird');
  const form = (seite.match(/<form[^>]*id="speicher"[\s\S]*?<\/form>/) || [''])[0];
  assert(/autocomplete="username"/.test(form) && /type="password"[^>]*autocomplete="new-password"/.test(form) && /type="submit"/.test(form) && !/\baction=/.test(form), 'Der Sichern-Schritt ist kein Anmeldeformular, das der Passwortspeicher erkennt');
  assert(/\$\('speicher'\)\.addEventListener\('submit', async e => \{\s*e\.preventDefault\(\);/.test(skript), 'Das Formular könnte abgeschickt werden');
  assert(/Passwortspeicher, der in deinem Browser oder Handy schon eingebaut ist/.test(seite), 'Der eingebaute Passwortspeicher wird nicht als erster Weg genannt');
  assert(/@media \(prefers-reduced-motion:reduce\)\{\.anim,\.dopen,\.kmove,\.kturn\{animation:none\}\}/.test(seite), 'Die Bewegung lässt sich nicht abstellen');
  assert(!/https?:\/\//.test((seite.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || ['', ''])[1]), 'Die Richtlinie lässt eine fremde Quelle zu');
});

Deno.test('Schlüsseltechnik: bekannter Testvektor, Rundweg und Passwortschutz', () => {
  const drei = new Uint8Array(32); drei[31] = 3;
  assert(getPublicKey(drei).toUpperCase() === 'F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9', 'Der öffentliche Schlüssel zum Testvektor stimmt nicht');
  const sk = generateSecretKey(), nsec = nsecEncode(sk), npub = npubEncode(getPublicKey(sk));
  assert(/^nsec1[0-9a-z]{58}$/.test(nsec) && /^npub1[0-9a-z]{58}$/.test(npub), 'Schlüssel oder Anhänger haben nicht die übliche Form');
  assert(hex(decode(nsec).data as Uint8Array) === hex(sk), 'Der Schlüssel übersteht den Rundweg nicht');
  const zu = encrypt(sk, 'nur-ein-test-passwort', 16);
  assert(/^ncryptsec1[0-9a-z]+$/.test(zu) && zu.length <= 213, 'Die geschützte Fassung passt nicht in den QR-Code');
  assert(hex(decrypt(zu, 'nur-ein-test-passwort')) === hex(sk), 'Die geschützte Fassung lässt sich nicht öffnen');
  let abgewiesen = false; try { decrypt(zu, 'falsch'); } catch { abgewiesen = true; }
  assert(abgewiesen, 'Ein falsches Passwort wird angenommen');
});

Deno.test('Signieren mit dem eigenen Schlüssel: das Bündel liefert ein vollständiges Event unter dem passenden öffentlichen Schlüssel', () => {
  const sk = generateSecretKey(), ev = finalizeEvent({ kind: 7, created_at: 1700000000, tags: [['e', '00'.repeat(32)]], content: '+' }, sk);
  assert(ev.pubkey === getPublicKey(sk) && /^[0-9a-f]{64}$/.test(ev.id) && /^[0-9a-f]{128}$/.test(ev.sig) && ev.kind === 7 && ev.content === '+', 'Das signierte Event ist unvollständig');
  const zwei = finalizeEvent({ kind: 7, created_at: 1700000000, tags: [['e', '00'.repeat(32)]], content: '+' }, generateSecretKey());
  assert(zwei.pubkey !== ev.pubkey && zwei.id !== ev.id, 'Die Kennung hängt nicht am Schlüssel');
});

Deno.test('Sendewege: auch WhatsApp, nur mit geschützter Fassung', () => {
  assert(/<button type="button" class="b s" data-weg="whatsapp" data-braucht-pw>WhatsApp<\/button>/.test(seite), 'Knopf fehlt oder geht ohne Passwort');
  assert(/'whatsapp': \(\) => \{ window\.open\('https:\/\/wa\.me\/\?text=' \+ encodeURIComponent\(nachricht\(\)\), '_blank', 'noopener'\)/.test(seite), 'WhatsApp öffnet nicht die eigene App mit der vorbereiteten Nachricht');
});

Deno.test('Anmeldung im Anmeldekasten: Ein Schlüssel geht nur mit zwei Knöpfen und nur an dieselbe Herkunft an den Kasten', () => {
  const sag = (skript.match(/function sag\([^\n]+/) || [''])[0];
  assert(/window\.parent\.postMessage\(Object\.assign\(\{ relihub: 'anmeldung', was \}, mehr\), location\.origin\)/.test(sag), 'Die Meldung an den Kasten fehlt oder geht an eine fremde Herkunft');
  assert((skript.match(/postMessage/g) || []).length === 1 && !/'\*'/.test(sag), 'Es gibt einen zweiten Weg aus der Seite oder die Herkunft ist offen');
  const kasten = (skript.match(/if \(IM_KASTEN\) \{[\s\S]*?\n\}\n/) || [''])[0];
  const rufe = skript.match(/sag\('[^\n]*?\)\)?;/g) || [];
  assert(rufe.length === 5 && rufe.filter((r) => /nsec|\.sk|anKey|anPw|geschuetzt/.test(r)).length === 2, 'Ein Schlüssel geht an mehr als zwei Stellen an den Kasten: ' + rufe.join(' '));
  assert(/if \(Z\.sk\) sag\('fertig', \{ eingabe: Z\.nsec, profil: profil\(\) \}\);/.test(kasten) && /sag\('schluessel', \{ eingabe: \$\('anKey'\)\.value, passwort: \$\('anPw'\)\.value \}\)/.test(kasten), 'Die zwei Übergaben sind nicht die erwarteten');
  assert(/e\.preventDefault\(\);/.test(kasten) && /a\[href\^="index\.html"\]/.test(kasten) && /geh\('anmelden'\); return;/.test(kasten), 'Im Kasten würde der rpi-virtuell im Rahmen geladen');
  assert(/data-fertig>Jetzt im Netzwerk durchstarten/.test(seite), 'Der letzte Knopf ist nicht als Abschluss markiert');
});

Deno.test('Anmeldung im Anmeldekasten: Anmelden ist ein Schritt des Wegs, Fachwörter stehen erst hinter dem Aufklappen', () => {
  const schritt = (seite.match(/data-schritt="anmelden"[\s\S]*?<\/section>/) || [''])[0], vor = schritt.split('<details')[0];
  assert(/<h1>Anmelden<\/h1>/.test(vor) && /id="anKey" name="password" autocomplete="current-password"/.test(vor) && /autocomplete="username"/.test(vor), 'Das Feld für den Schlüssel fehlt oder der Passwortspeicher erkennt es nicht');
  assert(!/Nostr|npub|NIP-07|nos2x|Alby/.test(vor.replace(/placeholder="[^"]*"/g, '')), 'Fachwörter stehen vor dem Aufklappen');
  assert(/<summary>Wie funktioniert das genau\?<\/summary>/.test(schritt) && /id="anNpubWeg"/.test(schritt.split('<details')[1] || '') && /id="anBeispiel"/.test(schritt), 'Einzelheiten, Nur-Ansehen oder das Beispielprofil sind nicht erreichbar');
  assert(/id="anErw" hidden>/.test(schritt) && /if \(name === 'anmelden'\) \$\('anErw'\)\.hidden = !erweiterung\(\);/.test(skript), 'Der Knopf für die Erweiterung steht auch ohne Erweiterung da');
  assert(/data-geh="start">Zurück</.test(schritt) && /data-geh="bild1">Ich bin neu hier: Konto anlegen</.test(schritt), 'Vom Anmelden führt kein Weg zurück oder zum Anlegen');
  assert(/\[hidden\]\{display:none!important\}/.test(seite), 'Verborgenes kann durch eine Klasse sichtbar werden');
});

Deno.test('Anmeldung: Der Einstieg sagt, was der rpi-virtuell ist, und kommt ohne Fachwort aus; Nutzen und Selbstbestimmung stehen in den Bildern', () => {
  const bild = (n: string) => (seite.match(new RegExp('data-schritt="' + n + '"[\\s\\S]*?</section>')) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert(/Das Netzwerk verbindet Materialien, Termine, Menschen und Communities/.test(bild('start')) && !/nostr/i.test(bild('start')) && />Ich habe schon einen Schlüssel</.test(bild('start')), 'Der Einstieg erklärt den rpi-virtuell nicht oder nennt ein Fachwort');
  assert(/nicht für jedes Angebot ein neues Konto/.test(bild('bild2')), 'Bild 2 nennt den Nutzen nicht');
  assert(/Du bestimmst selbst, wie viel du von dir zeigst/.test(bild('bild3')), 'Bild 3 sagt nicht, dass man selbst bestimmt, was sichtbar ist');
});

Deno.test('Anmeldung: zehn freie Blüten als Profilbild, gezeichnet ohne Abruf; veröffentlicht wird nur mit Namen und nur, was der Knopf sagt', () => {
  const liste = JSON.parse(Deno.readTextFileSync(new URL('../avatare/liste.json', import.meta.url))).filter((e: { m: string }) => e.m === 'image/png');
  const xs = [...skript.matchAll(/\{ x: '([0-9a-f]{64})', name: '[^']+', svg: '/g)].map((m) => m[1]);
  assert(xs.length === 10 && liste.length === 10 && xs.every((x, i) => x === liste[i].x), 'Die Blüten im Weg sind nicht die veröffentlichten Bilder');
  assert(/id="avReihe"/.test(seite) && (seite.match(/<svg class="av-bild"/g) || []).length === 2 && !/av-skin|av-hair/.test(seite), 'Auswahl oder Anhänger zeigen noch die alten Köpfe');
  assert(!/<img[^>]*src="(?!data:)|https:\/\/blossom/.test(seite), 'Die Seite würde ein Bild von außen laden');
  assert(/const profil = \(\) => Z\.anonym \|\| !\$\('pfName'\)\.value\.trim\(\) \? null : \{ name: [^}]*ueber: [^}]*bild: [^}]*adresse: [^}]*\};/.test(skript), 'Anonym oder ohne Namen würde ein Profil mitgegeben');
  const schluss = (skript.match(/function schlussZeigen\(\) \{[\s\S]*?\n\}/) || [''])[0];
  assert(/'Profil veröffentlichen und loslegen' : 'Jetzt im Netzwerk durchstarten'/.test(schluss) && /im offenen Datenraum sichtbar/.test(schluss) && /Es wird nichts veröffentlicht/.test(schluss), 'Der letzte Knopf sagt nicht, ob er veröffentlicht');
  assert(/Diese Angaben werden noch nicht gespeichert/.test(seite), 'Der pädagogische Kontext verspricht mehr, als geschieht');
});

Deno.test('Anmeldung: eigenes Bild nur als https-Adresse, Hochladen gesperrt; im Kasten bleibt Weiter sichtbar', () => {
  const schritt = (seite.match(/data-schritt="profil"[\s\S]*?<\/section>/) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert(/id="pfBildAdresse" type="url"/.test(schritt) && /Nimm nur ein Bild, das du zeigen darfst/.test(schritt) && /lädt bewusst nichts von außen/.test(schritt), 'Feld für die eigene Adresse oder seine Hinweise fehlen');
  assert(/<button type="button" class="b s" disabled>Eigenes Bild hochladen<\/button>/.test(schritt) && /erst freigeschaltet, wenn dein Konto verifiziert ist/.test(schritt) && !/type="file"/.test(seite), 'Das Hochladen ist nicht gesperrt oder ohne Hinweis');
  assert(/const BILD_ADRESSE = \/\^https:\\\/\\\/\[\^\\s"<>\]\+\$\/;/.test(skript) && /if \(adr && !Z\.av && !BILD_ADRESSE\.test\(adr\)\)/.test(skript), 'Eine ungültige Adresse würde übernommen');
  assert(/\.im-kasten \.schritt>\.nav\{position:sticky;bottom:0;/.test(seite) && /<div class="wege raster">/.test(seite), 'Weiter ist im Kasten nur mit Rollen erreichbar oder die Wege stehen untereinander');
});
