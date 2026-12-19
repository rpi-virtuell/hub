# ADR-0024: Zwischenspeicher statt Schnappschuss

## Status
angenommen · 18.12.2026 · Entscheidung der Maintainer · ersetzt Punkt 1 und den letzten Satz von Punkt 3 aus ADR-0006

## Kontext
Der Prototyp trug einen Schnappschuss der Termine und Beiträge in `index.html`. Ein Deno-Skript (`tools/schnappschuss.ts`) erneuerte ihn vor jeder Vorführung. So blieb die Datei ohne Netz und ohne Build lauffähig (ADR-0006). Die App wird gebaut und ausgeliefert. Ein eingebetteter Stand wäre dort ein zweiter Datenweg, der vor jedem Release erneuert werden müsste und trotzdem veraltet. Zugleich sperren die Relays einen Anschluss für etwa eine Stunde, wenn er viele schnelle Anfragen stellt. Schnelles Neuladen und schnelle Wechsel der Ansicht lösen das aus.

## Entscheidung
1. **Rückfall ist der Zwischenspeicher im Browser.** Profile, Listen, Labels, Communities, Beiträge, Materialien, Termine, Zusagen und Löschungen werden in IndexedDB gehalten (`nostr-idb`, `src/lib/stores/event-cache.svelte.js`, höchstens 20.000 Events). Eine Ansicht zeigt zuerst, was dort und im `eventStore` liegt, und ergänzt es mit der Antwort der Relays. Ohne IndexedDB (privates Fenster) läuft die App ohne Zwischenspeicher weiter.
2. **Eine Ansicht, eine Abfrage.** `ladeAnsicht(name, filters)` aus `src/lib/stores/datenstand.svelte.js` stellt alle Filter einer Ansicht in einem `REQ`. Der `eventStore` hält die Antwort über den Wechsel der Ansicht hinweg.
3. **60 Sekunden Ruhe.** Dieselbe Ansicht fragt binnen `RETRY_MS` (60 s) nicht erneut, auch nicht nach dem Neuladen und auch nicht nach einem Fehlschlag. Dafür steht je Ansicht der Zeitpunkt des letzten Versuchs und der letzten vollständigen Antwort im Speicher des Browsers, nichts sonst.
4. **Der Datenstand bleibt sichtbar** (ADR-0006, Punkt 2): „live“, sobald die Relays geantwortet haben, sonst „Stand vom <Datum>“ aus dem Zwischenspeicher, sonst eine leere Ansicht mit Hinweis.
5. `tools/schnappschuss.ts` und die Aufgabe `deno task schnappschuss` entfallen. Der Prototyp unter `prototyp/` behält seinen eingebetteten Stand, er wird nicht mehr erneuert.

Verworfen: den Schnappschuss beim Build erzeugen (der Build bräuchte Netz und würde je nach Relay-Zustand anders ausfallen); Zwischenspeicher nur im Arbeitsspeicher (das Neuladen fragte jedes Mal neu und liefe in die Sperre).

## Folgen
- Ein Erstbesuch ohne erreichbare Relays zeigt leere Ansichten mit Hinweis, keinen Stand. Ab dem zweiten Besuch zeigt er den Stand des letzten Besuchs.
- Vor einer Vorführung ist nichts zu erneuern.
- Wer eine Ansicht baut, nennt ihre Filter an einer Stelle und ruft `ladeAnsicht` einmal. Zusätzliche Abfragen einer Ansicht laufen gegen diese Regel und brauchen eine Begründung.
- Der Zwischenspeicher liegt im Browser der Besuchenden. Er enthält nur öffentliche Events, nie Schlüsselmaterial.
