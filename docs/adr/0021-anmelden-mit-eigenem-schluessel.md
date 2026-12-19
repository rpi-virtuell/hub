# ADR-0021: Anmelden mit dem eigenen Schlüssel, wenn die Erweiterung fehlt

## Status
Angenommen · 08.12.2026 · ändert ADR-0009 (Punkt 5: Anmeldung nur über NIP-07 oder „nur ansehen“)
Punkt 4 (Bündel `schluessel-lib.js`) für die App geändert durch ADR-0025 am 18.12.2026; der Grundsatz „keine eigene Kryptografie“ gilt weiter.

## Kontext
Bisher ließ sich im Hub nur mitmachen, wer eine Browser-Erweiterung für seinen Schlüssel eingerichtet hatte. Ohne Erweiterung blieb „nur ansehen“. In Erprobungen endete die Anmeldung damit für viele an dieser Stelle: am Handy, an Dienstrechnern ohne Erweiterungen und bei allen, die ihren Schlüssel nach dem Anmeldeweg im Passwortspeicher des Browsers abgelegt haben.

## Entscheidung
1. **Ohne Erweiterung meldet man sich direkt mit dem Schlüssel an.** Das Formular erscheint erst, wenn „Anmelden“ keine Erweiterung findet. Es nimmt den Schlüssel (`nsec`) oder seine mit Passwort geschützte Fassung (`ncryptsec`, NIP-49) samt Passwort.
2. **Der Schlüssel bleibt im Arbeitsspeicher des Tabs.** Er steht in keiner Sitzung, in keinem Speicher des Browsers und geht an kein Relay. In der Sitzung steht weiter nur der öffentliche Schlüssel. Nach dem Neuladen oder Schließen ist die Anmeldung zum Mitmachen weg und man meldet sich neu an. Beim Abmelden und bei jedem Wechsel der Anmeldung wird er überschrieben.
3. **Die Erweiterung bleibt der empfohlene Weg.** Der Dialog sagt das. Mit Erweiterung sieht die Seite den Schlüssel nie.
4. **Keine eigene Kryptografie.** Entschlüsseln, öffentlicher Schlüssel und Signatur kommen aus demselben geprüften Bündel wie im Anmeldeweg (`schluessel-lib.js`, Quelle `tools/schluessel-quelle.ts`). Es lädt erst, wenn sich jemand so anmeldet.
5. **Der Passwortspeicher des Browsers darf helfen.** Das Formular ist als Anmeldung ausgezeichnet. Wer Anhänger und Schlüssel dort abgelegt hat, bekommt sie angeboten.
6. **Alles Weitere gilt wie bisher.** Jede Aktion bleibt ein eigener Klick auf den Knopf, der sie nennt. Listen werden frisch geholt und ergänzt. „Nur ansehen“ sendet nie.

## Folgen
- Mitmachen geht auch am Handy und ohne Erweiterung.
- Der Schlüssel liegt in diesem Fall im Speicher einer Webseite. Ein Fehler der Seite, der fremdes Skript ausführt, könnte ihn erreichen. Das Risiko trägt, wer sich so anmeldet; der Dialog nennt die Erweiterung als sichereren Weg. Fremde Inhalte zeigt der Hub weiter nur maskiert an.
- Nach jedem Neuladen ist eine neue Anmeldung nötig. Angemeldet bleiben ist bewusst nicht gebaut.
- Die Aussage „Der Hub kennt keinen nsec“ aus ADR-0009 gilt nicht mehr. Es gilt: Der Hub speichert und versendet keinen.
