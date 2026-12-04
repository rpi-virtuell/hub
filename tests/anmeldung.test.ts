// Anmeldeweg als separater Entwurf (anmeldung.html): Der geheime Schlüssel darf die Seite nicht verlassen.
import { decode, decrypt, encrypt, generateSecretKey, getPublicKey, npubEncode, nsecEncode } from '../schluessel-lib.js';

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
