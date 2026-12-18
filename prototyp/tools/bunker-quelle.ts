// Quelle des Bündels bunker-lib.js: nur das, was die Redaktionsseite (redaktion.html) zum Signieren über einen entfernten Signierer (NIP-46) braucht.
// Neu bauen, aus dem Repo-Wurzelordner:
//   deno bundle --no-lock --platform browser --format esm --minify -o /tmp/lib.js tools/bunker-quelle.ts
// Danach die zwei Kopfzeilen von bunker-lib.js wieder voranstellen.
// Eigene Kryptografie schreiben wir nicht: Verbindung, Verschlüsselung (NIP-44) und Schlüssel kommen aus geprüften Bibliotheken.
import { generateSecretKey, getPublicKey } from "npm:nostr-tools@2.25.2/pure";
import { npubEncode } from "npm:nostr-tools@2.25.2/nip19";
import { BunkerSigner, parseBunkerInput } from "npm:nostr-tools@2.25.2/nip46";
export { BunkerSigner, generateSecretKey, getPublicKey, npubEncode, parseBunkerInput };
