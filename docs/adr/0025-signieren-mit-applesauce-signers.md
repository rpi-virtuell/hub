# ADR-0025: Signieren mit applesauce-signers

## Status
angenommen · 18.12.2026 · Entscheidung der Maintainer · ändert ADR-0021, Punkt 4

## Kontext
Der Prototyp signiert und entschlüsselt mit zwei eigenen Bündeln: `schluessel-lib.js` (Schlüssel, NIP-49, Signatur, Quelle `tools/schluessel-quelle.ts`) und `bunker-lib.js` (NIP-46, Quelle `tools/bunker-quelle.ts`). Die App übernimmt ihre Nostr-Schicht aus edufeed-app und liest und schreibt dort über applesauce. Zwei Wege zum Signieren in einer App wären doppelte Pflege und doppelte Prüfung.

## Entscheidung
1. **In der App signieren applesauce-accounts und applesauce-signers.** Erweiterung (NIP-07), Schlüssel im Arbeitsspeicher (`nsec` oder `ncryptsec` mit Passwort, NIP-49, entschlüsselt über nostr-tools) und Bunker (NIP-46) laufen über deren Konten und Signer. „Nur ansehen“ hat keinen Signer und sendet nie. Die Bibliotheken laden erst beim Anmelden, per dynamischem Import (`src/lib/stores/ich.svelte.js`).
2. **Kein `AccountManager`, keine Persistenz.** Es gibt ein Konto je Tab. Der private Schlüssel steht nur im Arbeitsspeicher. In `sessionStorage` steht nur `{ hex, art }`: der öffentliche Schlüssel und die Art der Anmeldung. Nach dem Neuladen meldet sich die Erweiterung wieder an, die anderen Wege verlangen eine neue Anmeldung (ADR-0021, Punkt 2).
3. **Konto anlegen bleibt beim Anmeldeweg.** `static/anmeldung.html` mit `static/schluessel-lib.js` läuft weiter als Rahmen im Anmeldedialog, mit seinen Sperren: keine Verbindung nach außen, kein Speicher, Bilder als Daten. Er wird nicht in Svelte überführt.
4. Der Kern von ADR-0021, Punkt 4 gilt weiter: keine eigene Kryptografie, nur geprüfte Bibliotheken, Laden erst bei Bedarf.

Verworfen: die eigenen Bündel in die App übernehmen (zweiter Signierweg neben applesauce, eigene Pflege der Quellen); den Anmeldeweg in Svelte nachbauen (seine Sperren hängen daran, dass er eine eigene Seite ohne Netz ist).

## Folgen
- `bunker-lib.js` und die Bündel-Quellen gehören nur noch zum Prototyp unter `prototyp/`.
- Die App folgt bei Signer-Fehlern den Versionen von applesauce; Korrekturen kommen über Updates, nicht über ein neues Bündel.
- `schluessel-lib.js` liegt zweimal vor: im Prototyp und unter `static/` für den Anmeldeweg. Wer es erneuert, erneuert die Datei unter `static/`.
