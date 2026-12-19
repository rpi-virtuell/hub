# Übergabe für den Umbau

Stand 16.12.2026, ergänzt 18.12.2026. Dieses Dokument ist der Einstieg für alle, die den Prototyp in eine gebaute Anwendung überführen. Es sagt, was gilt, was echt ist, was Attrappe ist und was vor dem Umbau noch vereinheitlicht werden sollte. Einzelheiten stehen in den verlinkten Dokumenten.

**Nachtrag 18.12.2026:** Der Umbau ist gebaut. Die App liegt an der Wurzel, der Prototyp unter `prototyp/`. Die Abschnitte 3 bis 7 und 13 beschreiben den Prototyp; die Pfade sind relativ zu `prototyp/`, außer `logo/` und `docs/`.

## 1. Was die Seite ist

- Die Seite heißt **rpi-virtuell**, das Wort dazu ist **Netzwerk** (ADR-0023). Sie ist keine weitere Plattform. Sie zeigt, was im offenen Datenraum liegt, und führt zu den Orten, an denen es entsteht.
- Die **Blume** ist die Navigation: fünf Dinge (Material, Termine, News, Communities, Personen) und in der Mitte „ich“ (ADR-0010, ADR-0020).
- Dieselbe Blume lässt sich als **Steuerkonsole** auf fremden Seiten einbinden. Jede Seite stellt sie für sich vor ein, wer angemeldet ist, stellt sie selbst zusammen.
- Finden und Lesen geht ohne Anmeldung. Schreiben geht mit einem eigenen Schlüssel (ADR-0021).

## 2. Regeln, die der Umbau übernehmen muss

1. **Nur echte Inhalte.** Was die Seite zeigt, kommt aus dem Datenraum. Keine erfundenen Personen, Beiträge oder Unterhaltungen.
2. **Kein Wechsel der Instanz zum Ansehen.** Material, Person, Community, Beitrag und Termin öffnen sich auf der Seite. Erlaubt ist „Zur Quelle“, wenn ein Inhalt selbst eine Herkunftsseite nennt.
3. **Der Name der zugrunde liegenden Anwendung steht nicht in der Oberfläche.** Links heißen nach ihrem Ziel.
4. **Termine bleiben unverändert.** Kein maschinelles Entdoppeln.
5. **Der frühere Name der Seite steht in keinem Text.** Technische Kennungen (`reli-hub`, `relihub-*`, `relihub:*`) bleiben.
6. **Leitsätze in Alltagssprache.** Arbeitsbegriffe aus den Entscheidungen gehören nicht in die Oberfläche.
7. **Das Gruppen-Relay wird nur gelesen**, sparsam und mit einer Abfrage. Private und versteckte Kanäle bleiben draußen.
8. **Der Anmeldeweg behält seine Sperren**: keine Verbindung nach außen, kein Speicher im Browser, Bilder nur als Daten in der Seite.

## 3. Aufbau des Prototyps

| Datei | Inhalt |
|---|---|
| `index.html` | die ganze Seite: Markup, Stile und Skript in einer Datei, rund 8.200 Zeilen |
| `anmeldung.html` | Anmeldeweg, läuft als Rahmen im Anmeldekasten und allein |
| `redaktion.html`, `community-label.html`, `wuchsformen.html` | Nebenseiten für Redaktion und Erklärung |
| `schluessel-lib.js`, `bunker-lib.js` | Schlüssel und Signieren |
| `logo/` | Zeichen und Blume als SVG und PNG |
| `tests/` | 206 Tests, sie lesen den Quelltext als Text |
| `docs/adr/` | 23 Entscheidungen |

Der Prototyp hat keinen Build. Bis zum Umbau wurde er so ausgeliefert, wie er im Repo lag; ausgeliefert wird jetzt die App (`docs/betrieb.md`).

## 4. Ansichten und Adressen

Alle Adressen hängen als Raute an der Seite. „Stand“ sagt, wie echt die Ansicht ist.

| Adresse | Ansicht | Stand |
|---|---|---|
| `#start` | Startseite mit Suche, Blume, „Was gerade passiert“ | echt |
| `#oekosystem`, `?q=<Wort>`, `?wahl=<Kennung>` | Vernetzte Suche: Blume mit fünf Blättern und Kelch | echt, mit Schnappschuss als Rückfall |
| `#material`, `?d=<d>&p=<pubkey>` | Material: eingebetteter Materialpool, mit `d` ein einzelnes Material | echt |
| `#finden/fortbildungen` | Termine | echt, mit Schnappschuss als Rückfall |
| `#termin?a=<kind:pubkey:d>` | Terminansicht als Dialog | echt, öffnet sich nur per Klick, nicht als direkte Adresse |
| `#news`, `?b=<pubkey:d>` | Beiträge, mit `b` ein einzelner | echt |
| `#communities` | Übersicht der Communities | echt, Texte teils Beispiel |
| `#community?c=<Kennung>` | Raum einer Community mit Reitern | teils Beispielinhalte |
| `#kooperieren/personen` | Personen mit Band „Gerade im Gespräch“ | echt |
| `#kooperieren/personen?kontakt=1&an=<npub>` | Voransicht „kontaktieren“ | Voransicht, sendet nichts |
| `#person?p=<npub>` | Profil einer Person | echt |
| `#mitmachen`, `?c=<Community>` | Aktivitäten | echt |
| `#profil` | Mein Profil | angemeldet echt, sonst Beispielprofil mit Einwilligung |
| `#finden/sammlung` | Meine Sammlung | echt |
| `#ort?o=<Kennung>&w=<Weg>` | Seite eines Orts im Rahmen | echt |
| `#eigene-instanz` | Vorschau des Zuschnitts für die eigene Seite | Vorschau |
| `#materialpool`, `#relidesk`, `#oercommunity` | Nachbauten einzelner Orte | Nachbau, nicht in den Umbau übernehmen |

Ein **Zuschnitt** auf eine Community gilt über `?c=<npub>` vor der Raute.

Die Namen der Adressen stammen aus früheren Fassungen des Modells. Sie passen nicht mehr zu den Wörtern der Oberfläche, siehe Abschnitt 9.

## 5. Bausteine

Diese Teile sind im Prototyp abgrenzbar und taugen als eigene Komponenten:

- **Steuerkonsole** (`relihub-steuerkonsole`): Web Component mit Schattenbaum, Ereignisse `relihub-action` und `relihub-activate`, Kontextprofile je Seite. Beschreibung in `docs/navigation.md`.
- **Leiste der Orte** (`relihub-leiste`), Beschreibung in `docs/leiste.md`.
- **Blume am Rand**: Streifen je Ding mit zwei Wegen, Ranken zu den Orten (ADR-0018).
- **Vernetzte Suche**: Blätter, Kelch, Auswahl, Weg (ADR-0012, ADR-0019).
- **Karten**: Material, Termin, Beitrag, Person, Community.
- **Dialoge**: Anmeldekasten, Terminansicht, Profil bearbeiten.
- **Formulare**: Termin, Material in Schritten, Beitrag.
- **Band „Gerade im Gespräch“** und Liste der Aktivitäten.

## 6. Daten

Ausführlich in `docs/daten.md`. Das Wichtigste:

- **Relays zum Lesen:** `relay.edufeed.org`, `relay-rpi.edufeed.org`, `amb-relay.edufeed.org`. Dazu das Gruppen-Relay `groups.edufeed.org` für Mitgliederlisten, Kanäle und Anrufe.
- **Ein Abfragehelfer** (`hubFetch`): höchstens drei Verbindungen zugleich, acht Sekunden Wartezeit, Antwort eine Minute im Sitzungsspeicher. Mehrere Abfragen lassen sich zu einer bündeln.
- **Eine dauerhafte Subscription** je Relay für neue Aktivitäten. Mehr gibt es nicht.
- **Achtung Sperre:** Die Relays sperren einen Anschluss bei vielen schnellen Anfragen für etwa eine Stunde. Schnelles Neuladen oder schnelle Wechsel der Ansicht lösen das aus. Der Umbau braucht deshalb einen gemeinsamen Speicher für Antworten, der Wechsel der Ansicht ohne neue Anfrage übersteht, und er darf fehlgeschlagene Abfragen nicht sofort wiederholen.
- **Arten von Einträgen:** Material 30142, Beitrag 30023, Termin 31922 und 31923, Zusage 31925, Reaktion 7, Kommentar 1111, kurzer Beitrag 1, Profil 0, Community 10222, Listen 30000 und 30004, Label 1985. Vom Gruppen-Relay: Gruppe 39000, Mitglieder 39001 und 39002, laufender Anruf 39004, Chat 9, Thema 11.
- **Schnappschuss als Rückfall** (ADR-0006): Antwortet kein Relay, zeigt die Seite den gespeicherten Stand und sagt das. In der App übernimmt das der Zwischenspeicher in IndexedDB (ADR-0024).

## 7. Anmelden und Schreiben

- Anmelden mit eigenem Schlüssel, Erweiterung im Browser oder Bunker (ADR-0021). Der Weg zum neuen Schlüssel liegt in `anmeldung.html`.
- Echt geschrieben werden heute: Folgen, Beitreten, Zusagen und „Vielleicht“ bei Terminen, „Gefällt mir“ und das eigene Profil. Alles läuft über eine Stelle (`hubSenden`).
- **Noch nicht echt:** Die drei Formulare veröffentlichen nichts. Sie zeigen am Ende eine Meldung, was veröffentlicht würde. Nachrichten lassen sich nicht senden.

## 8. Gestaltung

- **Marke:** Blau `#0073AA` (`--c-hub`), dunkle Fassung `--x-hub` für Schrift, helle Fläche `--t-hub`. Weiße Schrift in der Kopfleiste.
- **Fünf Dinge, je drei Farben** als Variablen: `--n-<ding>` Farbe, `--nx-<ding>` dunkle Fassung für Schrift, `--nt-<ding>` helle Fläche. Dinge: `material`, `termine`, `news`, `gespraeche` (steht für Communities), `menschen` (steht für Personen).
- **Flächen:** `--paper`, `--card`, `--line`, `--ink`, `--muted`.
- **Regel für Schrift:** Als Schriftfarbe dient immer die dunkle Fassung. Die Farbe selbst trägt Flächen, Balken und Ränder. Gelb trägt dunkle Schrift.
- **Altlast im Skript:** Die Farbtabellen `C`, `X` und `TINT` führen noch die Schlüssel `finden`, `erstellen`, `kooperieren` und `veroeffentlichen`. Sie zeigen auf die Farben der Dinge und färben nur die Kürzel der Communities.
- **Schriften:** Space Grotesk für Überschriften, Barlow für Text, Barlow Condensed für Name und kleine Zeilen.
- **Formulare** (seit 16.12.2026): Schrift und Flächen der Seite, oben ein Balken in der Farbe des Dings, Knöpfe in dessen dunkler Fassung. Gesteuert über `data-ding` am Formular und die Variablen `--ef-c`, `--ef-x`, `--ef-t`.
- **Dialoge der Marke:** Balken oben in Blau, kleine Rundung.

## 9. Vor dem Umbau vereinheitlichen

Erledigt:

- Formulare für Termin, Material und Beitrag im Stil der Seite, 36 feste Farbwerte durch Variablen ersetzt.
- Der frühere Name steht in keinem Text mehr.
- Suche ohne Fenster über der Startseite, mit Suchwort in der Adresse.
- Ein Farbsystem: Die früheren Farben nach dem Tun sind entfernt. Jede Ansicht trägt die Farbe ihres Dings, 63 Regeln sind umgestellt. Helle Farben dienen nicht mehr als Schriftfarbe.
- Ein Blau der Marke: `--c-hub` `#0073AA`, `--x-hub` `#005A87` für Schrift, `--t-hub` `#E3F1F8` als helle Fläche.

Offen, nach Wirkung geordnet:

1. **Sechs Knopfklassen** (`btn`, `ef-btn`, `an-btn`, `pe-btn`, `cy-follow`, `oc-btn`). Ein Knopf mit Varianten genügt.
2. **Drei Muster für Dialoge.** Anmeldekasten und Terminansicht sind echte Dialoge, die Formulare liegen in einer eigenen Schicht ohne Dialog-Element. Ein Muster mit sauberer Führung des Fokus.
3. **142 feste Farbwerte** im Stilteil, viele davon in den Nachbauten.
4. **Namen von Adressen und Variablen** passen nicht zu den Wörtern der Oberfläche: `oekosystem` heißt „Vernetzte Suche“, `mitmachen` heißt „Aktivitäten“, `kooperieren/personen` heißt „Personen“, `gespraeche` steht für Communities, `menschen` für Personen. Beim Umbau neu benennen und alte Adressen weiterleiten.
5. **Schriften im Ladeaufruf:** Inter, Oswald, Roboto und Roboto Condensed werden geladen, aber fast nur in Nachbauten gebraucht.
6. **Texte:** „Ökosystem“ steht noch in Fließtexten. „Mein rpi-virtuell“ braucht ein besseres Wort. Der Schreibtisch kommt an mehreren Stellen vor, obwohl es ihn noch nicht gibt.
7. **Termin-Formular** trägt ein festes Datum als Vorgabe.
8. **Termine ohne direkte Adresse.** Die Ansicht braucht eine Route, damit sich ein Termin weitergeben lässt.
9. **Sackgassen:** Gespräche im Raum einer Community und gespeicherte Sammlungen haben keine eigene Ansicht.

## 10. Was nicht in den Umbau gehört

- Die Nachbauten `#materialpool`, `#relidesk`, `#oercommunity` und die Beispielinhalte im Raum einer Community.
- Der Umschalter „Zeichen im Kopf“. Er dient nur dem Vergleich und fällt weg, sobald das Zeichen entschieden ist.
- Das Auffangnetz, das den früheren Namen in geladenen Inhalten umschreibt.
- Der Kennzeichen-Streifen „In Entwicklung“ an Ansichten ohne Datenquelle.

## 11. Offene Entscheidungen

- **Zeichen der Marke:** vielfarbige Blume oder sachliche Blüte neben dem Namen. Beide liegen in `logo/`.
- **Schreibtisch:** bis zum Start ganz heraus oder nur aus den Texten.
- **Einstiege nach Perspektive und Thema**, etwa „Für die Grundschule“: als Zuschnitt nach Bildungsstufe und Community. Die alte Seite hat dafür dreizehn Kacheln, die neue bisher nur die verlinkbare Suche.
- **Nachrichten:** echtes Senden privater Nachrichten.
- **Erprobung** mit Menschen, die wenig Erfahrung mitbringen.
- **Prüfung nach kirchlichem Datenschutzrecht** für den offenen Datenraum.

## 12. Welche Dokumente gelten

| Dokument | Stand |
|---|---|
| `docs/adr/` | gilt. Ältere Einträge nennen den früheren Namen, das ist Geschichte. |
| `docs/daten.md` | gilt für die Datenschicht: oben die App, danach der Prototyp als Vorlage der Filter. |
| `docs/navigation.md`, `docs/leiste.md` | gelten für Steuerkonsole und Leiste |
| `docs/konstruktion.md` | veraltet in Namen und Zahl der Ansichten, als Herleitung lesbar |
| `docs/betrieb.md` | gilt: Build, Release und Auslieferung der App. Offen ist, ob die Woodpecker-Auslieferung `build/` ausliefert. |

## 13. Tests

`cd prototyp && deno task test` läuft ohne Netz in einer Sekunde. Die Tests sichern Regeln ab, nicht Verhalten im Browser: kein Ziel auf einer anderen Instanz, kein früherer Name, Sperren des Anmeldewegs, sparsame Abfragen. Für den Umbau sind sie als Liste der Zusagen lesbar, nicht als Testgerüst übertragbar.
