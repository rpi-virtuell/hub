// Quelle des Bündels schluessel-lib.js: nur das, was der Anmeldeweg (anmeldung.html) braucht.
// Neu bauen, aus dem Repo-Wurzelordner:
//   deno bundle --platform browser --format esm --minify -o /tmp/lib.js tools/schluessel-quelle.ts
// Danach die zwei Kopfzeilen von schluessel-lib.js wieder voranstellen.
// Eigene Kryptografie schreiben wir nicht: Schlüssel, Bech32 und Passwortschutz (NIP-49) kommen aus geprüften Bibliotheken.
import { generateSecretKey, getPublicKey } from "npm:nostr-tools@2.25.2/pure";
import { decode, npubEncode, nsecEncode } from "npm:nostr-tools@2.25.2/nip19";
import { decrypt, encrypt } from "npm:nostr-tools@2.25.2/nip49";
export { decode, decrypt, encrypt, generateSecretKey, getPublicKey, npubEncode, nsecEncode };
