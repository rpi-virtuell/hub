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

Deno.test('Anmeldung: Schreibweise ReliHub, edufeed nur als eine Tür', () => {
  const text = seite.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  assert(!/\brelihub\b/.test(text), 'In der Oberfläche steht „relihub“ statt „ReliHub“');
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
  assert(/<button type="button" class="b s" data-weg="whatsapp" data-braucht-pw>Über WhatsApp<\/button>/.test(seite), 'Knopf fehlt oder geht ohne Passwort');
  assert(/'whatsapp': \(\) => \{ window\.open\('https:\/\/wa\.me\/\?text=' \+ encodeURIComponent\(nachricht\(\)\), '_blank', 'noopener'\)/.test(seite), 'WhatsApp öffnet nicht die eigene App mit der vorbereiteten Nachricht');
});

Deno.test('Anmeldung im Anmeldekasten: Der Schlüssel geht nur mit dem letzten Knopf und nur an dieselbe Herkunft an den Kasten', () => {
  const sag = (skript.match(/function sag\([^\n]+/) || [''])[0];
  assert(/window\.parent\.postMessage\(\{ relihub: 'anmeldung', was, sk: sk \|\| null \}, location\.origin\)/.test(sag), 'Die Meldung an den Kasten fehlt oder geht an eine fremde Herkunft');
  assert((skript.match(/postMessage/g) || []).length === 1 && !/'\*'/.test(sag), 'Es gibt einen zweiten Weg aus der Seite oder die Herkunft ist offen');
  const kasten = (skript.match(/if \(IM_KASTEN\) \{[\s\S]*?\n\}\n/) || [''])[0];
  assert((skript.match(/sag\('/g) || []).length === 2 && /sag\('konto'\); return;/.test(kasten), 'Der Kasten wird öfter gerufen als bei den zwei Ausgängen, oder „Ich habe schon einen Schlüssel“ gibt etwas mit');
  assert(/if \(!a\.hasAttribute\('data-fertig'\)\) \{ sag\('konto'\); return; \}\s+const sk = Z\.sk \? Z\.sk\.slice\(\) : null; if \(Z\.sk\) Z\.sk\.fill\(0\); Z = neu\(\);\s+sag\('fertig', sk\); if \(sk\) sk\.fill\(0\);/.test(kasten), 'Der Schlüssel geht nicht erst mit dem letzten Knopf oder bleibt danach in der Seite liegen');
  assert(/e\.preventDefault\(\);/.test(kasten) && /a\[href\^="index\.html"\]/.test(kasten), 'Im Kasten würde der ReliHub im Rahmen geladen');
  assert(/data-fertig>Jetzt im ReliHub durchstarten/.test(seite), 'Der letzte Knopf ist nicht als Abschluss markiert');
});

Deno.test('Anmeldung: Der Einstieg sagt, was der ReliHub ist, und kommt ohne Fachwort aus; Nutzen und Selbstbestimmung stehen in den Bildern', () => {
  const bild = (n: string) => (seite.match(new RegExp('data-schritt="' + n + '"[\\s\\S]*?</section>')) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert(/Der ReliHub verbindet Materialien, Termine, Menschen und Communities/.test(bild('start')) && !/nostr/i.test(bild('start')) && />Ich habe schon einen Schlüssel</.test(bild('start')), 'Der Einstieg erklärt den ReliHub nicht oder nennt ein Fachwort');
  assert(/nicht für jedes Angebot ein neues Konto/.test(bild('bild2')), 'Bild 2 nennt den Nutzen nicht');
  assert(/Du bestimmst selbst, wie viel du von dir zeigst/.test(bild('bild3')), 'Bild 3 sagt nicht, dass man selbst bestimmt, was sichtbar ist');
});
