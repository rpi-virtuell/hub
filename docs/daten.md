# Datenschicht: Live von den Relays, Zwischenspeicher als Rückfall

## Die App

Die App liest und schreibt nur über applesauce. Die Bausteine stehen in `src/lib/`; die Regeln für Agenten in `CLAUDE.md`.

| Konstante (`src/lib/config/relays.js`) | Wert | Bedeutung |
|---|---|---|
| `RELAYS` | `wss://relay.edufeed.org`, `wss://relay-rpi.edufeed.org`, `wss://amb-relay.edufeed.org` | die Relays zum Lesen und Schreiben |
| `GRUPPEN_RELAY` | `wss://groups.edufeed.org` | wird nur gelesen, je Ansicht mit einer Abfrage: das Band „Gerade im Gespräch“ (39000, 39004, 9, 11) und die Mitglieder einer moderierten Community (39001, 39002). Private und versteckte Gruppen bleiben draußen. Geschrieben wird dorthin nie. |
| `RETRY_MS` | 60000 | binnen einer Minute fragt dieselbe Ansicht nicht erneut |

- **Eine Ansicht, eine Abfrage** ([ADR-0024](adr/0024-zwischenspeicher-statt-schnappschuss.md)): `ladeAnsicht(name, filters)` aus `src/lib/stores/datenstand.svelte.js` stellt alle Filter einer Ansicht in einem `REQ` (`fetchEvents` aus `src/lib/loaders/base.js`, höchstens 10 s) und liefert den Datenstand: „live“, „Stand vom …“ oder leer. Nach einem Versuch, auch einem gescheiterten und auch nach dem Neuladen, fragt dieselbe Ansicht 60 s lang nicht erneut. Dafür stehen im Speicher des Browsers nur die Zeitpunkte des letzten Versuchs und der letzten Antwort je Ansicht.
- **Zwischenspeicher:** Der `eventStore` hält die Events über den Wechsel der Ansicht. IndexedDB (`nostr-idb`, `src/lib/stores/event-cache.svelte.js`) hält Profile, Listen, Labels, Communities, Beiträge, Materialien, Termine, Zusagen und Löschungen über das Neuladen, höchstens 20.000 Events. Ohne IndexedDB läuft die App ohne ihn. Der eingebettete Schnappschuss des Prototyps entfällt.
- **Gelöschtes:** Listen lesen über `TimelineModel`; Events mit einer Löschung (kind 5) ihres Autors fallen heraus.
- **Die eine Subscription** bleibt die des Aktivitätsprotokolls (`/aktivitaeten`).
- **Anmelden** ([ADR-0025](adr/0025-signieren-mit-applesauce-signers.md)): Erweiterung (NIP-07), Schlüssel im Arbeitsspeicher (`nsec` oder `ncryptsec`), Bunker (NIP-46) oder „nur ansehen“, über applesauce-accounts und -signers ohne Speichern. In `sessionStorage` (`relihub-ich`) steht nur `{ hex, art }`. Konto anlegen läuft im Rahmen `static/anmeldung.html`.
- **Schreiben** über `senden` (`src/lib/stores/senden.js`) an die drei `RELAYS`; Inhalte mit `h`-Tag und Teilungen (kind 16) gehen zusätzlich an die Relays der Community. Die Listen-Regel unten gilt unverändert.

### Verbraucher: Sammlungen

Eine Sammlung ist eine eigene Auswahl von Materialien als NIP-51-Liste `kind:30003`, im selben Format wie edufeed-app: `d`, `title`, optional `description`, ein `a`-Tag `30142:<pubkey>:<d>` je Material (`src/lib/sammlungen/`).

- **Zur Sammlung hinzufügen** (Material-Detail, nur offen lizenziert): Der Dialog liest beim Öffnen die eigenen `kind:30003` frisch (`frischHolen`, `authors: [ich]`) und zeigt sie als Häkchen (gesetzt, wenn das Material schon drinsteht), dazu „Neue Sammlung …“. Gesendet wird erst auf „Speichern“, je geänderte Liste einmal nach der Listen-Regel (`listeSchreiben`, nacheinander): Anhängen über `listeErgaenzen` (kein doppelter `a`-Tag), Herausnehmen über `listeOhne`. Eine neue Sammlung bekommt `d` = Titel als Wortkette plus sechs Zufallszeichen (`neueKennung`); das trifft nie die Listen aus dem Filter (`sammlung-<8 Hex>`) oder `d=sammlung`. Ohne Schlüssel bleibt der Knopf gesperrt mit „geht nach der Anmeldung“.
- **In diesen Sammlungen** (Material-Detail): Die eine Abfrage der Seite (`material:<pk>:<d>`) trägt `{ kinds: [30003], '#a': [<Adresse>], limit: 50 }`; der Filter für das Material selbst fällt weg, wenn der `eventStore` es schon hat. Gezeigt werden Titel, Besitzer (Profil über `useProfileMap`) und Zahl der Einträge; ohne Treffer entfällt der Abschnitt.
- **Seite einer Sammlung** (`/sammlungen/<naddr>`): eine Abfrage `sammlung-liste:<pk>:<d>` (die Liste und `kind:0` des Besitzers), danach alle Einträge in einer gebündelten Abfrage `sammlung-eintraege:<pk>:<d>:<Hash>` (`zielFilter`). Nicht Auffindbares steht als Karte „nicht gefunden“. Wer die Sammlung besitzt, sieht je Eintrag „Entfernen“.
- **Meine Sammlungen** (`/ich`) und **Sammlungen** (`/personen/<npub>`): alle `kind:30003` (Lesezeichenlisten) der Person, aus der Abfrage der Profilseite (`personFilter`, `limit: 100`), dazu die aus dem Filter gespeicherten Listen.
- „Material nach Fach und Stufe“ (`/ich/sammlung`) ist die frühere Sammlung: ein Filter über den Materialpool, ohne eigene Liste, bis man ihn als Nostr-Liste speichert.

Die Abschnitte ab hier beschreiben die Datenschicht des Prototyps (`prototyp/index.html`). Sie bleiben die Vorlage für Filter und Verbraucher der App.

## Der Prototyp

Umsetzung von [ADR-0006](adr/0006-live-daten-mit-rueckfall.md). Die Datenschicht steht im Anwendungsskript von `prototyp/index.html` (letzter `<script>`-Block), direkt nach den Farbkonstanten.

## Relays und Grenzen

| Konstante | Wert | Bedeutung |
|---|---|---|
| `RELAYS` | `wss://relay.edufeed.org`, `wss://relay-rpi.edufeed.org`, `wss://amb-relay.edufeed.org` | die Relays, von denen der Hub liest; das Gruppen-Relay (`GRUPPEN_RELAY`) liest er nur mit `gruppen: true`, für Mitgliederlisten und das Band „Gerade im Gespräch“ |
| `TIMEOUT_MS` | 8000 | eine Abfrage schließt spätestens nach 8 s, auch ohne `EOSE` |
| `MAX_CONN` | 3 | höchstens drei WebSockets gleichzeitig; weitere warten in einer Warteschlange |
| `RETRY_MS` | 60000 | innerhalb einer Minute liefert eine erneute Abfrage derselben Ansicht den Zwischenspeicher, ohne Netz |

Die Relays weisen Adressen ab, die viele Anfragen schnell hintereinander stellen. Deshalb gilt: ein `REQ` je Relay und Ansicht (alle Filter der Ansicht in einem `REQ`), nie eine Subscription je Eintrag. Einzige Ausnahme ist die Subscription für das Aktivitätsprotokoll (unten).

## Funktionen

- `hubFetch(name, filters, opts)` → `Promise<Event[]>`: sendet die Filter als ein `REQ` an jedes Relay aus `opts.relays` (Standard: alle `RELAYS`), sammelt `EVENT`s, dedupliziert nach `id` und schließt bei `EOSE` oder nach `TIMEOUT_MS`. Bei `NOTICE`, `CLOSED` oder Verbindungsfehler schließt der Socket, und das bis dahin Empfangene zählt. Das Versprechen löst immer auf, nie ab; im schlechtesten Fall mit `[]`. Das Ergebnis liegt in `sessionStorage` unter `relihub:<name>` als `{t, events}`; ist der Speicher gesperrt (privates Fenster), läuft alles ohne Zwischenspeicher. Mit `opts.bericht` geht der Aufruf am Zwischenspeicher vorbei, schreibt keinen und liefert `{ events, alle }`; `alle` ist nur dann `true`, wenn jedes Relay mit `EOSE` geendet hat (`NOTICE`, `CLOSED`, Fehler und Zeitgrenze zählen nicht). Das braucht die Listen-Regel.
- `hubBuendeln(name, fn)`: alle `hubFetch`-Aufrufe, die `fn` synchron auslöst und die nicht aus dem Zwischenspeicher kommen, gehen als **ein** `REQ` je Relay unter `name` hinaus (an die Vereinigung ihrer Relays). Die Filter bleiben unverändert, also gilt auch jedes `limit` je Filter wie bei Einzelaufrufen; die Antwort teilt `passtFilter(ev, f)` (ids, kinds, authors, `#x`, since, until) je Aufruf auf und legt sie unter dessen Namen ab wie eine Einzelantwort. Ein späterer Einzelaufruf findet den Zwischenspeicher warm.
- `hubAbonnieren(name, filters, opts)` → `{ schliessen() }` und `hubAbbestellen(name)`: dauerhafte Subscription, siehe „Subscription für das Protokoll“. Sie zählt nicht gegen `MAX_CONN`.
- `datenstand(viewId, zustand, info)`: schreibt die Stand-Zeile `<p class="stand">` der Ansicht: `live · <info>`, `Stand vom <info>` oder `Nachbau · <info>`.
- `npubToHex(npub)`: Bech32 nach NIP-19, liefert 64 Hex-Zeichen.
- `evToTermin(ev)`: NIP-52-Event (kind 31923) → Termin-Objekt der relilab-Ansicht (`id` aus dem `d`-Tag, Titel, Start, Ende, Kurztext aus `summary`, Ort, `t`-Tags, Bild und Anmeldelink aus `r` nur mit `http(s)://`, sonst leer (`sichereUrl`), Absender über `RT_SRC`, `naddr` und edufeed-Link).

## Zustände je Ansicht

Jede Ansicht außer der Startseite trägt direkt unter ihrer Kopfzeile eine Stand-Zeile und am `div.view` ihren Startwert in `data-stand="<zustand>:<info>"`. Beim Laden wird er einmal angewendet.

| Ansicht | Startwert | Datenquelle |
|---|---|---|
| `v-profil` | Nachbau · Persona Luca Beispiel | keine, Persona |
| `v-communities` | Stand vom 26.10.2026 · Texte teils Beispiel → live | eingebettete Liste, dann `cyLaden()` (Konten mit `kind:10222` aus `bzLaden()`); „live · <n> Communities · <m> Partner ohne Schlüssel“ |
| `v-oekosystem` | Nachbau · Gefüge laden → Stand vom (jüngstes Schnappschuss-Datum) → live | Schnappschüsse (`MP`, `RT_RAW`, `OC_RAW`, `CY`) ohne Kanten, dann `bzLaden()` und die Caches der anderen Ansichten |
| `v-mitmachen` | Nachbau · Protokoll verbinden → live · <n> Aktivitäten · <k> Kommentare · Protokoll verbunden mit <r> von 2 Relays (ohne Verbindung mit „· keine Live-Verbindung“); ohne Antwort „Nachbau · Relays nicht erreichbar“ | Quellen von `bzQuellen()`, Abfrage `mitmachen` (`pkLaden()`), Subscription `protokoll` |
| `v-community` | Nachbau · Beispielinhalte | Beispielinhalte (Beiträge, Chat), keine Datenquelle |
| `v-materialpool` | Stand vom 22.10.2026 → live | eingebettete Liste (`MP`), dann `mpLaden()` |
| `v-relilab` | Stand vom `RT_STAND` → live | Schnappschuss, dann `hubFetch('relilab-termine', …)` |
| `v-relidesk` | Nachbau · relidesk ohne Datenquelle | keine |
| `v-oercommunity` | Stand vom `OC_STAND` → live | Schnappschuss der Beiträge, dann `ocLaden()` |
| `v-rpi-virtuell` | Nachbau · Termine und News laden → live | `kalLaden()` (Abfrage `kalender`) und `hubFetch('rpi-virtuell-news', …)`, kein eigener Schnappschuss |
| `v-fortbildungen` | Stand vom `RT_STAND` (beim Laden aus der Konstante gesetzt) → live | Schnappschuss (`RT_RAW`), dann `kalLaden()` |
| `v-sammlung` | Nachbau · Materialien laden → live | `mpLaden()` und, bei gesetztem Community-Filter, `coLaden(hex)`; keine eigene Abfrage |
| `v-personen` | live | Beziehungsgefüge (Abfrage `suche`, dann `suche:profile`) |
| `v-person` | Nachbau · Profil laden → live | `prOpen(qs)` (Abfrage `person:<hex>`); ohne Relay-Antwort „Nachbau · Relays nicht erreichbar“ |
| `v-community`, Tab Katalog | Nachbau · Beispielinhalte → live (nur im Tab Katalog) | `coLaden(hex)`; „live · <n> geteilt · <k> Listen“, „noch nichts geteilt“ oder „Nachbau · Relays nicht erreichbar“ |

Drei Zustände: **live** (Relay-Daten sind angekommen), **Stand vom …** (eingebetteter Schnappschuss, auch wenn das Relay schweigt, abweist oder nichts liefert), **Nachbau** (Ansicht ohne Datenquelle). Nichts wird als live ausgegeben, was nicht vom Relay kam.

## Erster Verbraucher: relilab-Termine

`rtOpen` zeigt sofort den Schnappschuss und fragt einmal je Sitzung `relay.edufeed.org` nach kind 31923 der drei Absender in `RT_SRC`, angelegt in den letzten 30 Tagen. Weil `since` auf `created_at` wirkt, liefert das Relay nur kürzlich angelegte oder geänderte Termine; früher angelegte, aber bevorstehende Termine fehlen in der Antwort. Deshalb wird gemischt, nicht ersetzt: Schnappschuss und Relay-Antwort werden je Adresse (`pubkey:d`) zusammengeführt, das neuere `created_at` gewinnt. Stand-Zeile und Fußnote zeigen dann `live · <k> vom Relay · <n> Termine`: `k` ist die Zahl der in dieser Sitzung vom Relay empfangenen Termine, `n` die Gesamtzahl nach dem Mischen (davon `n − k` höchstens aus dem Schnappschuss, Stand `RT_STAND`). Kommt nichts, bleibt `Stand vom <RT_STAND>`.

## Zweiter Verbraucher: rpi-virtuell (Fortbildungen und News)

`rvOpen(qs)` setzt den Tab (`?tab=material|fortbildungen|news`, unbekannte Werte fallen auf `material`) und holt einmal je Sitzung zweierlei:

| Quelle | Wert | Zweck |
|---|---|---|
| `kalLaden()` | Abfrage `kalender`, siehe „Verbraucher: Fortbildungskalender“ | Termine; der Tab zeigt nur die mit `terminLogik(ev) === 'institut'`, darunter steht der Link „Alle Fortbildungen, auch Laborformate ›“ (`#finden/fortbildungen`) |
| `hubFetch('rpi-virtuell-news', …)` | `{ kinds: [30023], authors: [<Hex von npub12jguy…05rr6j>], limit: 10 }` | die zehn neuesten Beiträge der News-Redaktion rpi-virtuell (der Schlüssel hat kein Profil, der Name steht im Code) |

Relays: `wss://relay.edufeed.org`, `wss://relay-rpi.edufeed.org` (nicht das AMB-Relay). Die Termine teilen sich die Abfrage mit dem Fortbildungskalender: Wer zuerst öffnet, löst sie aus, der andere nutzt dasselbe Ergebnis. Termine werden mit `evToTermin` umgesetzt, clientseitig auf `start ≥ jetzt` gefiltert, nach Start sortiert, die ersten 40 angezeigt; Absender ist der Name aus `KAL_QUELLEN`, sonst der gekürzte npub. News: Titel aus `title`, Datum aus `published_at` (sonst `created_at`), Zusammenfassung aus `summary`, Link `https://edufeed.org/<naddr>`.

Stand-Zeile: vor der Antwort `Nachbau · Termine und News laden`; mit Antwort `live · <n> Termine · <m> News` (`n` = bevorstehende Termine der Institute, `m` = News); ohne Antwort `Nachbau · Relay nicht erreichbar`, und die Tabs zeigen „Gerade keine Verbindung zu den Relays; die Termine stehen auch unter rpi-virtuell.de“ mit Link. Weil `since` auf `created_at` wirkt, fehlen Termine, die vor mehr als 365 Tagen angelegt und seitdem nicht geändert wurden.

## Inhalte aus Events

Das Schaufenster auf oer.community liegt als Events unter einem eigenen Schlüssel; im Code steht nur der npub (`FO_NPUB`, daraus `FO_HEX`). `ocLaden()` fragt einmal je Sitzung beide Relays (`wss://relay-rpi.edufeed.org`, `wss://relay.edufeed.org`) mit **einem** `REQ` je Relay und vier Filtern:

| Filter | Wert | Zweck |
|---|---|---|
| 1 | `{ kinds: [30023], authors: [FO_HEX], '#l': ['seite'], limit: 40 }` | Seiten (Beiträge mit Label `seite`) |
| 2 | `{ kinds: [30023], authors: [FO_HEX], limit: 40 }` | Beiträge |
| 3 | `{ kinds: [30004], authors: [FO_HEX], limit: 5 }` | Listen (Navigation, Fußzeile) |
| 4 | `{ kinds: [31923], authors: [FO_HEX], limit: 200 }` | Termine |

Je Adresse (`kind:pubkey:d`) gilt das Event mit dem neuesten `created_at`. Seiten sind `kind:30023` mit Tag `['l','seite',…]` (Schlüssel: `d`), alle übrigen `kind:30023` sind Beiträge, sortiert nach `published_at` (sonst `created_at`) absteigend; Termine sind nach `start` aufsteigend sortiert. Das Ergebnis `{ seiten, beitraege, listen, termine }` bleibt in `ocDaten`; spätere Aufrufe liefern es ohne Netz. Eine leere Antwort (Relays nicht erreichbar) wird nicht gehalten: der nächste Aufruf fragt erneut.

Der Bereich `#oercommunity/spielregeln` (Konstante `SPIELREGELN`) kennt vier Seiten mit den `d`-Namen `spielregeln-qualitaetskriterien`, `spielregeln-metadatenprofil`, `spielregeln-redaktion` und `spielregeln-ablaeufe`; das ist die Konvention für den Inhaltsstrang. Fehlt eine Seite auf dem Relay, steht dort „in Vorbereitung“ mit Verweis auf oer.community; die Stand-Zeile zählt `live · <k> von 4 Seiten`. `spielregelLink(d)` liefert die Route der Seite oder, wenn sie fehlt, die des Bereichs.

**Sicherheitsregel für `mdSeite(src)`:** Inhalte vom Relay sind fremder Text. Jede Zeile wird zuerst mit `esc()` maskiert, erst danach entsteht Auszeichnung (Überschriften eine Stufe tiefer, Absätze, Listen, Zitate, Fett, Kursiv, Code, Trennlinie). `href` und `src` gehen nur über `sichereUrl()` (nur `http(s)://`): ein Link mit anderer Adresse wird zum bloßen Text, ein Bild mit relativer oder unsicherer Adresse zu „Bild: <alt>“. Tabellen werden nicht erkannt, rohes HTML bleibt maskiert.

**Lizenzregel:** `lizenzLabel(url)` macht aus der Lizenzadresse ein Kürzel (`CC BY-SA 4.0`, `CC0 (Public Domain)`, bei Länderfassung `CC BY 3.0 DE`; `legalcode.de` und `deed.de` am Ende werden vorher abgeschnitten); Unbekanntes bleibt die Adresse. `lizenzStand(url)` ordnet in drei Werte ein:

| Wert | Adressen | erlaubt |
|---|---|---|
| `offen` | CC0, Public Domain Mark, CC BY, CC BY-SA | holen, weiterbearbeiten, sammeln |
| `geschuetzt` | CC mit NC oder ND, Wikipedia-Urheberrecht, Unsplash, Pixabay, Canva | ansehen, verlinken |
| `unbekannt` | leer oder nicht erkannt | gilt als geschützt: ansehen, verlinken |

## Community-Inhalte und Listen

Die fünf Hub-Communities (`CO_SCHLUESSEL`: rpi-virtuell, relilab, reliGlobal, ALPIKA Grundschule und der Schaufenster-Schlüssel FOERBICO) werden über `coLaden(hex)` geladen, einmal je Community und Sitzung (`coDaten`; eine leere Antwort wird nicht gehalten). `hex` ist der Community-Schlüssel, aus dem npub in der Konstante abgeleitet. Die Abfrage geht an alle drei Relays, je Relay ein REQ mit vier Filtern:

| Filter | Wert | Zweck |
|---|---|---|
| 1 | `{ kinds: [30142, 30023, 31923], '#h': [hex], limit: 150 }` | geteilte Materialien, Beiträge, Termine |
| 2 | `{ kinds: [6, 16], '#h': [hex], limit: 150 }` | Reposts: was die Community von anderen übernommen hat |
| 3 | `{ kinds: [30004], authors: [hex], limit: 20 }` | Kuratierungslisten der Community |
| 4 | `{ kinds: [1985], '#h': [hex], '#L': ['communikey.moderation'], authors: [hex], limit: 100 }` | Entfernen-Labels des Community-Schlüssels |
| 5 | `{ kinds: [0], authors: [hex], limit: 1 }` | Gesundheitsblick: das Profil des Community-Schlüssels belegt, dass die Relays geantwortet haben; es zählt nie als Inhalt. Eine leere Gesamtantwort heißt „keine Antwort“, eine Antwort nur mit dem Profil „noch nichts geteilt“ |

Der Schaufenster-Schlüssel (`eigene: true`) hat keine Community: seine Grundschicht sind die eigenen Events aus `ocLaden()` (Seiten, Beiträge, Termine); nur seine Listen holt `coLaden` mit einem eigenen Aufruf bei den zwei Relays des Schaufensters (`{ kinds: [30004], authors: [hex], limit: 20 }`), gleichzeitig mit `ocLaden()`.

**Gebündelt im Ökosystem und in Mitmachen:** `ozOpen` und `pkAnstossen` rufen die fünf `coLaden` innerhalb von `hubBuendeln('communities', …)` auf. Fehlen die Zwischenspeicher, geht so **eine** Abfrage je Relay mit allen Filtern (vier Communities je fünf, dazu die Listenabfrage des Schaufensters) hinaus statt fünf; die Antwort landet je Community in `coDaten` in derselben Form wie bei einem Einzelaufruf, ein späteres `coLaden(hex)` (Community-Raum, Sammlung, relilab) findet sie dort. In der Bündelung geht die Listenabfrage des Schaufensters auch an `amb-relay.edufeed.org` (Vereinigung der Relays); es sind nur Listen des eigenen Schlüssels.

**Entfernen-Labels (Annahme):** Die Labels (`kind:1985`, `l=remove`) tragen `h`- und `L`-Tags, wie im edufeed-Wikiartikel „Sharing and reading community content“ beschrieben. Tragen sie sie nicht, fragt Filter 4 sie nie ab und Entfernungen wirken nie.

**Konvention für Kataloge:** Eine Liste (`kind:30004`) mit `d=katalog` oder `d=katalog-<thema>` ist ein Katalog der Community; `katalog` steht zuerst, die übrigen nach `created_at` absteigend. `listeEintraege(ev)` liest Titel (`title`, sonst `d`), Beschreibung, Bild (über `sichereUrl`) und die `a`-Tags in Reihenfolge ohne Duplikate; ungültige Adressen (`aTagLesen` verlangt `kind:64-Hex:d`) werden nur gezählt (`unaufloesbar`). Je Adresse (`kind:pubkey:d`) gilt das Event mit dem neuesten `created_at`.

**Einträge und Reposts:** `coEintraege(daten)` führt direkte Events und Repost-Ziele zusammen (`repostZiel`: zuerst der erste gültige `a`-Tag, sonst der erste `e`-Tag mit 64 Hex), je Adresse ein Eintrag mit dem neuesten Zeitpunkt, neueste zuerst. Ein Repost-Ziel hat zunächst kein Event (`ev` ist `null`).

**Auflösung, Cache vor Netz:** `eintraegeAufloesen(eintraege)` sucht fehlende Ziele zuerst in `mpDaten` und `ocDaten`; was dann noch fehlt, geht in **einer** Abfrage (`aufloesen:<kurzHash>`, ein FNV-1a-Hash über die sortierte, vollständige Adressliste, damit verschiedene Listen nie denselben Cache-Schlüssel teilen) an die Relays: ein Filter nach Kind, Autoren und `#d` (eine Obermenge, die danach exakt auf die Adressen gefiltert wird, `limit` = Zahl der Adressen plus 10) und, bei `e`-Zielen, ein Filter mit `ids`. Je Eintrag gibt es keinen zweiten Aufruf. Was nicht gefunden wird, zeigt `eintragKarte` als „nicht auflösbar“, ohne Link.

**Rollenprüfung:** Eine Community ist moderiert, wenn ihre Definition (`kind:10222`) einen `membership`-Zeiger trägt. Dann holt `coPruefen` Mitglieder (`kind:39002`) und Rollen (`kind:39001`) der Gruppe vom Gruppen-Relay `wss://groups.edufeed.org`, nur lesend und nur für diese eine Abfrage (`hubFetch` mit `gruppen: true`). Je Inhaltsart gilt die Regel des Abschnitts (`access members`, `access role <name>`, ohne Angabe offen); ein Override (`kind:30223`) eines Mitglieds mit Moderationsrolle ersetzt die Abschnitte, wenn er neuer ist als die Definition. Behalten wird, was Berechtigte veröffentlicht oder per Repost hineingeteilt haben; der Community-Schlüssel darf immer. Offene Communities und Communities ohne erreichbare Listen bleiben ungefiltert. Entfernt ist weiterhin nur, was der Community-Schlüssel selbst per `kind:1985` (`['l','remove','communikey.moderation']`, Ziel als `e`- oder `a`-Tag) entfernt hat (`entferntAus`); Labels von Moderatorinnen und Moderatoren zählt der Hub noch nicht.

**Grenze:** `limit` 150 je Art (Inhalt, Reposts) bei großen Communities; ältere Einträge fehlen dann in der Ansicht.

### Verbraucher: Schaufenster

`#oercommunity` zeigt sofort den Schnappschuss (`ocRender(null)`: Beiträge aus `OC_RAW`/`OC_POSTS`, Tagungen und Team eingebettet) und rendert danach mit der Antwort von `ocLaden()` (`ocRender(daten)`); die Filter sind die von `ocLaden`, die Stand-Zeile wechselt auf „live · n Beiträge · m Seiten“, bei leerer Antwort bleibt sie beim Stand. Das Menü entsteht aus der Liste `navigation` (die `a`-Tags nennen `30023:<pubkey>:<d>`, Beschriftung ist der `title` der Seite, fehlende Seiten fallen weg), danach kommen Spielregeln, Blog und Team; die Fußzeile aus `fusszeile`. Ohne Liste bleiben die festen Knöpfe und Links. Die Route `#oercommunity/<d>` zeigt die Seite `d` als Artikel (`mdSeite`); fehlt eine bekannte Seite auf dem Relay, steht dort „in Vorbereitung“ mit Verweis auf oer.community; antworten die Relays gar nicht, steht „Die Relays antworten gerade nicht.“ mit demselben Verweis, ein unbekanntes `d` führt zum Schaufenster mit Hinweis. Der Block `/* schnappschuss:beitraege */` (`OC_RAW`, `OC_STAND`) enthält die sechs neuesten Beiträge ohne Text und wird wie der Terminblock mit `deno task schnappschuss` erneuert.

### Verbraucher: Materialpool

`#materialpool` zeigt sofort die sechs Karten aus `MP` (Stand vom 22.10.2026) und rendert danach mit der Antwort von `mpLaden()`; `mpOpen(qs)` wird aus `route()` gerufen und liest die Vorauswahl (`thema`, `stufe`). Der Filter ist ein einziger: `{ kinds: [30142], limit: 500 }` auf allen drei Relays, ein REQ je Relay. Je Adresse (`pubkey:d`) gilt das neueste `created_at`. Die Karten zeigen die neuesten 24 nach `datum` (`datePublished`, sonst `dateCreated`, sonst `created_at`), jede Karte verweist auf `#materialpool?d=<d>&p=<pubkey>`. Events, deren `pubkey` nicht aus 64 Hex-Zeichen besteht (`istHex64`), verwirft `mpLaden`; `mpOpen` verwirft ein ungültiges `p` und sucht dann nur über `d`.

Suche und Vorauswahl nutzen dieselbe Regel (`mpPasst`): jeder Begriff muss ohne Groß-/Kleinschreibung in Titel, Beschreibung, Fach, Stufe, Art, Schlagworten, `t`-Tags oder `about:prefLabel:de` vorkommen. Ältere Events tragen Felder ohne `:id`; sie gelten als Rückfall (`feld` für `feld:id`, `feld:prefLabel` für `feld:prefLabel:de`).

Zählerregel: „n von m Materialien mit vollständigen Metadaten · abgefragt bei k Relays“. m sind alle Materialien nach dem Zusammenführen, n die mit Name, Beschreibung, Lizenz, Materialart und Fach oder Stufe; k ist die Zahl der abgefragten Relays, weil `hubFetch` nicht meldet, welche geantwortet haben. Die Lizenzpille folgt `lizenzStand` (`offen`, `geschuetzt`, `unbekannt`); ohne Lizenzangabe steht „Lizenz nicht angegeben“, bei einer Angabe, die nicht erkannt wird, die Angabe selbst und im Satz „Lizenz nicht erkannt“.

Rückfall: Kommt keine Antwort, bleiben die sechs Karten, die Stand-Zeile „Stand vom 22.10.2026“ und die Fußzeile unverändert; eine leere Antwort wird nicht gehalten, der nächste Besuch fragt erneut.

### Verbraucher: Fortbildungskalender

`#finden/fortbildungen?logik=labor|institut&merkmal=online|praesenz|anmeldung|kostenfrei&q=<Begriffe>&quelle=<npub>` (`merkmal` mehrfach) zeigt die bevorstehenden Termine aller Quellen; `route()` bildet `finden/fortbildungen` auf die Ansicht `v-fortbildungen` ab, `kaOpen(qs)` liest den Filter, zeigt sofort den Schnappschuss (`RT_RAW`, `Stand vom <RT_STAND>`) und ruft `kalLaden()`.

Abfrage `kalender` (`kalLaden()`, einmal je Sitzung, ein `REQ` je Relay an `relay.edufeed.org` und `relay-rpi.edufeed.org`, nie das AMB- oder Gruppen-Relay):

| Filter | Wert | Zweck |
|---|---|---|
| 1 | `{ kinds: [31923], authors: [<Labor-Quellen>], since: <jetzt − 120 Tage>, limit: 500 }` | Termine der Labor-Quellen (relilab); kürzeres Fenster, weil der Bot viele Termine anlegt, ältere bevorstehende trägt der Schnappschuss |
| 2 | `{ kinds: [31923], authors: [<übrige Quellen aus KAL_QUELLEN>], since: <jetzt − 365 Tage>, limit: 500 }` | Termine der Institute und Communities; eigene Grenze, damit das dichte Labor sie nicht verdrängt |
| 3 | `{ kinds: [31923], authors: [<bildung-kirchen.de>], since: <jetzt − 365 Tage>, limit: 50 }` | der Import dieser Quelle steht still; eigener kleiner Filter, nur zur Vollständigkeit |
| 4 | `{ kinds: [31923], '#h': [<Schlüssel der Hub-Communities>], limit: 200 }` | Termine, die einer Hub-Community zugeordnet sind (so kommen auch Termine unter persönlichen Schlüsseln, etwa die ptz-Termine, sobald sie einen `h`-Tag tragen) |

Die Antwort wird je Adresse (`pubkey:d`) mit dem Schnappschuss gemischt, das neuere `created_at` gewinnt; Ergebnis sind rohe Events. Ohne Antwort bleibt `Stand vom <RT_STAND>` stehen, und die nächste Öffnung versucht es erneut. Mit Antwort: `live · <n> Termine · <k> Quellen` (`n` = bevorstehende Termine nach dem Mischen, `k` = Zahl verschiedener Absender in der Relay-Antwort). Der Schlüssel der ptz-Termine ist kein Eintrag in `KAL_QUELLEN` (persönlicher Schlüssel).

Logikregel (`terminLogik`): `labor`, wenn die Quelle in `KAL_QUELLEN` die Logik `labor` trägt, ein `t`-Tag `relilab` (ohne Groß-/Kleinschreibung) da ist oder ein `h`-Tag dem relilab-Schlüssel gleicht; sonst `institut`, auch bei unbekannten Absendern, die über `h` kommen. Die Logik ist ein Merkmal, kein getrenntes Verzeichnis.

Merkmalregel (`terminMerkmale`): `online` ist `true`, wenn `location` Zoom, online, einen http(s)-Link, Teams, BBB oder Jitsi nennt, `false` bei anderer nicht-leerer `location`, sonst `null`; `anmeldung` ist `true` bei `registrationUrl` mit http(s), sonst `null`; `kostenfrei` ist `true` bei `price` mit Betrag 0, `false` bei Betrag über 0, sonst `null`. Eine fehlende Angabe ist keine Aussage: Der Merkmal-Filter lässt nur Termine mit der Angabe durch, ohne gesetzten Filter fällt kein Termin heraus, und die Karte schreibt „keine Angabe“.

Der Schnappschuss trägt alle Quellen; die relilab-Ansicht liest daraus nur ihre drei Schlüssel (`RT_RAW.filter(ev => RT_HEX[ev.pubkey])`), im Anfangszustand wie beim Mischen in `rtOpen`.

### Verbraucher: Sammlung

`#finden/sammlung?c=<community-id>&fach=<Begriff>&stufe=<Begriff>&lizenz=offen|geschuetzt|unbekannt&q=<Begriffe>` filtert die Materialien aus `mpLaden()`; `route()` bildet `finden/<sub>` auf die Ansicht `v-<sub>` ab, `saOpen(qs)` liest den Filter (`sammlungFilter`). Die Sammlung stellt keine eigene Abfrage: sie nutzt den Cache von `mpLaden()` und nur bei gesetztem Community-Filter den von `coLaden(hex)`; ist der Materialpool schon geladen, öffnet sie keine weitere Verbindung.

Filterregel (`sammlungPasst`): `fach` und `stufe` treffen, wenn ein `about:prefLabel:de` beziehungsweise `educationalLevel:prefLabel:de` ohne Groß-/Kleinschreibung gleich ist; `lizenz` vergleicht mit dem Lizenzstand; `q` nutzt `mpPasst`. Die Community trifft, wenn der Herausgeber der Schlüssel der Community ist oder `30142:<pubkey>:<d>` unter den mit ihr geteilten Einträgen steht (`coEintraege`, Rollen unprüft, wie beim Parameter `community` des WordPress-Plugins).

Bei gesetztem Community-Filter lädt die Sammlung geteilte Materialien, die nicht in der Pool-Liste stehen, einmal über `eintraegeAufloesen` nach (eine gebündelte Abfrage); sie landen nur in der Liste der Sammlung, `mpDaten` bleibt unverändert. Zähler und Treffer stimmen so überein; ein geteiltes Material, das auf keinem Relay mehr liegt, zählt nicht mit und steht in der Stand-Zeile („n geteilt, aber nicht auffindbar“).

Drei Ausgänge: **Teilen** kopiert die Adresse mit dem Filter. **Einbetten** erzeugt den Schnipsel `[amb_nostr_search …]` für WordPress (`shortcodeAus`; `fixed_level` und `fixed_subject` mit den Vokabular-Kennungen der gewählten Begriffe; die Lizenz hat im Plugin kein Attribut und steht als Kommentarzeile) und ein Kontextprofil als JSON (`kontextprofilAus`) für die Steuerkonsole. **Abonnieren** zeigt den Nostr-Filter als `REQ` (kinds 30142, bei Community `#h`, bei Suchbegriffen `search`); Fach, Stufe und Lizenz prüft die Seite selbst. „Als Nostr-Liste speichern“ ist ausgegraut, bis die Anmeldung mit Schlüssel da ist. Ein Feed zu einem beliebigen Filter braucht einen Server; der Prototyp hat keinen.

### Verbraucher: Katalog je Community

`#community?c=<id>&zu=katalog` (Alias `tab=katalog`, `zu` gewinnt) öffnet im Community-Raum den Tab „Katalog“; er steht auch im eingebetteten Raum der Instanzen. `katRender(c)` füllt den Platzhalter `#katRoot` und zeichnet zwei Schichten:

1. **In der Community geteilt** (Grundschicht): `coLaden(hex)` und `coEintraege` liefern die Einträge, `eintraegeAufloesen` holt die Ziele, `eintragKarte` zeichnet sie. Gruppiert nach Material (30142), Beiträge (30023) und Termine (31923); je Gruppe die neuesten zwölf Karten, der Knopf „mehr“ klappt den Rest auf. Termine zeigen nur bevorstehende, vergangene stehen als Zahl. Die Zeile „zuletzt geteilt am …“ nennt das Datum des neuesten Eintrags und die Grenze „ohne Rollenprüfung“.
2. **Vom Redaktionskreis zusammengestellt** (Kuratierung): je `kind 30003` des Community-Schlüssels mit `d = katalog` oder `katalog-<name>` ein Abschnitt mit Titel, Beschreibung, Bild (nur `http(s)`), „Stand vom <created_at>“, Zahl der Einträge, bei Bedarf „<u> nicht auflösbar“ (ungültige Adressen plus Ziele, die auf keinem Relay liegen) und eine Karte je Eintrag. „Teilen“ kopiert `nostr:naddr…` der Liste. Fehlt jede Liste, entfällt die Schicht.

Zustände: Lädt, noch nichts geteilt (mit Einladung und Link `https://edufeed.org/c/<npub>`), Relays antworten nicht (gleicher Link, Stand-Zeile „Nachbau · Relays nicht erreichbar“), Katalog mit Einträgen (Stand-Zeile „live · <n> geteilt · <k> Listen · ohne Rollenprüfung“). Communities ohne Eintrag in `CO_SCHLUESSEL` zeigen nur den Hinweis, dass Kataloge Communities mit eigenem Schlüssel vorbehalten sind. Auf allen anderen Tabs steht die Stand-Zeile wieder auf „Nachbau · Beispielinhalte“. Das Ergebnis wird je Community einmal je Sitzung gehalten, damit Neuzeichnen keine zweite Abfrage auslöst.

Konvention: Die Karte eines Materials führt zum Detail im Materialpool, Beiträge und Termine zur edufeed-App (Beiträge des Schaufenster-Schlüssels auf die eigene Seite). „Teilen“ kopiert die Adresse des Katalogs, „Einbetten“ den Shortcode `[amb_nostr_search community="<npub>"]` (`shortcodeAus`), der dieselben geteilten Materialien auf einer WordPress-Seite zeigt.

Materialpool: Für Communities mit `pool: true` (rpi-virtuell) steht zusätzlich der Abschnitt „Der Materialpool als Katalog der Instanz“ mit dem Zähler aus `mpLaden()` („<m> Materialien bei 3 Relays“) und dem Link `#materialpool`. Der Zähler kommt ohne eigene Abfrage aus der Pool-Liste.

Grenze der Rollenprüfung: Der Katalog einer moderierten Community zeigt nur, was Berechtigte veröffentlicht oder geteilt haben (siehe Rollenprüfung oben), und sagt das unter den Einträgen. Kommen die Listen nicht an, zeigt er alles und nennt den Stand „ohne Rollenprüfung“. Entfernen-Labels zählen weiter nur vom Community-Schlüssel.

### Verbraucher: Material-Detail

`#materialpool?d=<d>&p=<pubkey>` (`mpOpen` ruft `mpDetail(d, p)`, `p` nur bei 64 Hex-Zeichen, sonst `null`) blendet Hero und Abschnitte aus und zeigt ein Material. Cache vor Netz: `mpDetail` sucht zuerst in `mpDaten`, der Liste der Sitzung (läuft deren Abfrage noch, wird sie abgewartet); nur bei Fehlen folgt eine gezielte Abfrage `hubFetch('material:' + d + ':' + p, [{ kinds: [30142], '#d': [d], authors: [p], limit: 2 }])` (ohne `p` ohne `authors`), das neueste Event gilt; fehlt auch das, steht dort „Material nicht gefunden.“, wenn die Liste geantwortet hat, sonst „Gerade keine Verbindung zu den Relays oder Material nicht vorhanden.“, jeweils mit Weg zurück. Es gibt keine Subscription je Eintrag.

Die Felder Fach, Bildungsstufe, Art und Zielgruppe kommen aus `ambWerte(ev, feld)` (`feld:id` plus folgendes `feld:prefLabel:de`, ältere Events mit bloßem `feld`), je Wert ein Chip, der auf die Kennung im Vokabular verweist (`sichereUrl`, sonst ohne Link). Der Bildnachweis erscheint nur mit `image:license:id` oder `image:creator:name`.

Lizenzstand-Regel (`lizenzStand`, Aktionen aus `lizenzAktionen(stand, angemeldet)`): Die Aktionen stehen in einer Reihe, „Gefällt mir“ eingeschlossen: in Communities empfehlen, weiterbearbeiten, zur Sammlung hinzufügen, gefällt mir, Link kopieren. Weiterbearbeiten und Sammeln gehen nur bei `offen`; bei `geschuetzt` und `unbekannt` (gilt als geschützt) bleiben sie sichtbar und ausgegraut („nur mit offener Lizenz“). Empfehlen ist keine Nachnutzung und geht bei jeder Lizenz. Ohne Anmeldung ist alles außer „Link kopieren“ ausgegraut, darunter „geht nach der Anmeldung“ mit dem Weg zum Anmeldedialog.

„In Communities empfehlen“ öffnet die Auswahl der eigenen Communities (`Teilen`) und sendet auf „Empfehlen“ genau einen Repost (kind 16, `teilenVorlage`) mit einem `h` je gewählter Community an die RELAYS und die Relays dieser Communities (`empfehlen`, `zielRelays`; ADR-0003). Das Ergebnis steht in der Statuszeile der Seite.

„Weiterbearbeiten“ öffnet das Material-Formular vorausgefüllt aus dem Original (`materialFelderAus`: Titel, Beschreibung, Fach, Stufe, Art, Schlagworte, Lizenz, Adresse, Vorschaubild) mit dem Hinweis „Bearbeitung von „<Titel>““. Veröffentlicht wird ein neues Material unter dem eigenen Schlüssel: frisches `d` (UUID, daher keine Ersetzen-Warnung) und `isBasedOn` auf das Original wie in edufeed-app (`isBasedOn:id` als `nostr:naddr…` ohne Relays, `isBasedOn:name`, `["a", "30142:<pubkey>:<d>", "", "isBasedOn"]`).

Rohdaten: `ambJsonLd(ev)` bildet das AMB-Objekt allein aus den Tags (Kontext `https://w3id.org/kim/amb/context.jsonld`); ein neues Objekt je Feld beginnt bei `feld:id`, bei `feld:name` oder `feld:type`, wenn das aktuelle Objekt den Schlüssel schon hat; `feld:prefLabel:<sprache>` wird zu `prefLabel: { <sprache>: … }`. Fehlende Felder fehlen, nichts wird ergänzt.

Prüf-Marker (Stufe B): Trägt das Event ein Tag `l` mit dem Wert `geprueft`, steht „Nach den Qualitätskriterien geprüft.“; sonst „Noch nicht nach den Qualitätskriterien geprüft.“ mit Link zu den Kriterien (`spielregelLink`). Bisher trägt kein Event das Tag, die Lücke bleibt sichtbar.

### Verbraucher: Personen

`/personen` zeigt alle Menschen des Beziehungsgefüges (ADR-0017 „Alle Personen“, ersetzt ADR-0008 Punkt 4; index.html: `peRender`): wer ein Profil mit Namen hat und mit einer Community, einem Material, einem Termin, einer Zusage oder Reaktion verbunden ist (`sichtbar`, siehe Beziehungsgefüge). Automatische Konten (`"bot": true`) bleiben draußen, ebenso die Schlüssel der Ausschlussliste `PERSONEN_AUS` (noch leer). Die Seite stellt dieselbe Abfrage wie die vernetzte Suche (`useGefuege`, Name `suche`, plus die abhängige Profilabfrage `suche:profile`). Reihenfolge nach `punkte`, dann Name. Je Karte die Communities aus den Kanten (höchstens vier), dazu ein Suchfeld (Name) und die Auswahl „Community“ (`communityWahl`: Kennung, Name, Zahl der Personen). Communities aus `kind:10222` zählen nur, wenn das Hub-Konto sie per Label eingeordnet hat (`cyMitArt`); sonst wären Einzelkonten mit Definition keine Personen mehr. `/personen/<npub>/kontakt` zeigt dieselbe Liste schmal links neben dem Schreibfenster.

`profilAus(ev)`: `name` aus `display_name` oder `name` (höchstens 80 Zeichen), ohne Namen kein Profil; `about` auf 160 Zeichen am Wortende gekürzt; `picture` und `website` über `sichereUrl`; `nip05` nur als `name@domain`; alle Texte über `esc`. Bot-Regel: Profile mit `"bot": true` stehen nicht in der Liste (auf der Profilseite mit Hinweis „automatisches Konto“); Profile mit Mastodon-Brücke erscheinen wie alle anderen.

### Verbraucher: Person

`#person?p=<npub>` zeigt Profil, Mitgliedschaften und Veröffentlichungen eines Schlüssels. `prOpen(qs)` prüft den npub (`npubToHex`, Rückprobe mit `bech32`; sonst „Kein gültiges Profil in der Adresse.“ mit Rückweg) und fragt in einer Abfrage je Relay `{kinds:[30142, 30023, 31923], authors:[<hex>], limit:30}`, bei nicht zwischengespeichertem Profil zusätzlich `kind:0` und `kind:30000` mit `d=communities` des Schlüssels. Ein weiterer Filter `{kinds:[0], authors:[<Schaufenster-Schlüssel>], limit:1}` ist der Gesundheitsblick. Liegt das Profil schon im Cache von `peLaden()`, entfallen die beiden Filter für `kind:0` und `kind:30000` des Schlüssels (der Gesundheitsblick bleibt). Die Veröffentlichungen laufen über `eintragKarte` (neueste 10 je Abschnitt Materialien, Beiträge, Termine; leere Abschnitte sagen „noch nichts veröffentlicht“). Antwort leer (auch der Gesundheitsblick fehlt): „Die Relays antworten gerade nicht.“ mit Rückweg, Stand-Zeile `Nachbau · Relays nicht erreichbar`; Gesundheitsblick da, aber kein Profil der Person: „Zu diesem Schlüssel liegt kein Profil vor.“. Stand-Zeile: `live · Profil vom <Datum>` oder `Nachbau · Profil nicht gefunden`. Die Persona-Ansicht `#profil` bleibt Nachbau und verweist auf die Personen.

Der Link „Im Datenraum ansehen“ führt auf `https://edufeed.org/<npub>`; die App bedient diese Adresse (geprüft am 04.12.2026).

**Benennung:** Die Oberfläche nennt den Dienst nicht beim Namen. Der Ort heißt „Datenraum“, das Werkzeug „App des Datenraums“; die Links führen unverändert dorthin (ADR-0019). Quellenzeilen nennen den offenen Datenraum und die Zahl der Relays, keine Adressen.

## Beziehungsgefüge

Das Beziehungsgefüge verbindet Personen, Communities, Materialien und Beiträge sowie Termine zu einem Graphen (Entitäten `p:<hex>`, `c:<hex>`, `m:<kind>:<pk>:<d>`, `e:<kind>:<pk>:<d>`; Kanten ungerichtet). Verbraucher sind die Ansicht Ökosystem und die Communities-Liste (unten); weitere Ansichten lesen es. Communities (`c:<hex>`) entstehen nur aus bekannten Schlüsseln: den Hub-Communities (`CO_SCHLUESSEL`) und den Autoren von `kind:10222` aus `bzLaden`. Ein gültiger fremder Schlüssel in einem `p`-Tag einer Mitgliedsliste oder in einem `h`-Tag ergibt weder Community noch Kante.

**Quellen aus den Caches:** `bzQuellen()` sammelt ohne Netz, was die anderen Ansichten schon geholt haben: Materialpool (`mpDaten`), Beiträge, Seiten und Termine der Schaufenster-Schlüssel (`ocDaten`), die direkten Inhalte und Reposts je Community (`coLaden`), die Termine des Kalenders (`kalLaden`) und die Personen-Liste (`peDaten`). Fehlende Caches ergeben leere Listen.

**Eine Abfrage plus eine abhängige Profilabfrage:** `bzLaden()` holt, was die Caches nicht tragen, einmal je Sitzung in einem `REQ` je Relay (`relay.edufeed.org`, `relay-rpi.edufeed.org`): `{kinds:[30000], '#d':['communities'], limit:300}` (Mitgliedschaften), `{kinds:[10222], limit:60}` (Community-Konten), `{kinds:[0], authors:<Hex der Hub-Communities und der Kalender-Quellen, höchstens 60>, limit:60}` (deren Profile, weil `peLaden` nur die Personen der Liste kennt), `{kinds:[31925], limit:200}` (Zusagen) und `{kinds:[7], '#k':['30142','30023','31922','31923'], limit:200}` (Reaktionen). Eine leere Antwort wird nicht gehalten.

**Grenzen von „feste Mengen, nie global“:** Drei Filter dieser Abfrage sind relayweit nach Kind, ohne `authors` oder `#h`: `{kinds:[31925], limit:200}`, `{kinds:[10222], limit:60}` und `{kinds:[30000], '#d':['communities'], limit:300}`. Das `limit` begrenzt die Menge, nicht die Herkunft. Bei `kind:10222` ist die Grenze sichtbar: liegen auf den Relays mehr als 60 Community-Konten, fallen ältere heraus, auch bekannte; sie fehlen dann in der Live-Liste der Communities und zählen nicht als bekannte Community im Gefüge.

Nach der ersten Antwort fragt `bzLaden()` genau einmal nach Profilen (`hubFetch('beziehungen:profile', [{ kinds: [0], authors: <fehlende>, limit: 150 }])`, beide Relays): Absender der Mitgliedslisten mit einer bekannten Community sowie Absender von Zusagen und Reaktionen, ohne Schlüssel mit vorhandenem Profil, nur `istHex64`, höchstens 150. Die Ergebnisse gehen (neuestes je Schlüssel) in `bzDaten.profile`; bleibt die Antwort aus, gilt die erste Antwort unverändert. Personen erscheinen weiter nur mit Profilname und mindestens einer Kante.

**Kantenregeln** (`bzBauen(q)`, rein): je Adresse zählt das neueste `created_at`; Schlüssel ohne 64 Hex-Zeichen erzeugen weder Entität noch Kante; Schlüssel aus `q.communities` sind immer Communities.

| Quelle | Kante |
| --- | --- |
| Material, Beitrag, Termin | Inhalt und Autor |
| `h`-Tag eines Inhalts | Inhalt und jede genannte Community |
| `p`-Tag eines Termins | Termin und jede genannte Person |
| `kind:30000` `d=communities` | Absender und jede Community aus den `p`-Tags |
| Repost (6, 16) mit `h`-Tags | Ziel (über `repostZiel`, nur wenn das Ziel in den Quellen liegt) und jede Community aus den `h`-Tags |
| Zusage `31925` mit `status` `accepted` oder `tentative` | Ziel und Absender |
| Reaktion `7` mit Inhalt außer `-` | Ziel und Absender |

Das Ziel von Zusage und Reaktion ist der erste gültige `a`-Tag, sonst der erste `e`-Tag, der auf einen bekannten Inhalt zeigt. `bzPunkte` ordnet Personen (3 je Community, bis 5 für Materialien, bis 4 für Termine, 2 mit Profilbild, 100 für den Angemeldeten) und Communities (Zahl der Personen); das Profilbild kommt aus dem Feld `bild` der Entität, das die Ansicht aus `bzProfil` setzt.

**Regel ohne Rollenprüfung:** Kanten aus `h`-Tags gelten wie „geteilt“. Für die Communities der Schlüsselliste hat `coLaden` die Rollen schon geprüft; Kanten aus anderen Quellen (Materialpool, Kalender) sind ungeprüft. Mitgliedschaft allein macht niemanden in der Personen-Ansicht sichtbar.

**Grenze:** Zusagen und Reaktionen sind nur die neuesten 200 je Art; ältere Beziehungen fehlen im Gefüge.

### Verbraucher: Ökosystem

`#oekosystem?wahl=<id>` zeigt eine Blume ([ADR-0012](adr/0012-oekosystem-als-blume.md)): im Kelch den gewählten Eintrag, in vier Blättern Menschen, Communities, Materialien und Termine, im oberen Blatt die Suche. `wahl` ist eine Entitäts-ID des Gefüges (maskiert mit `encodeURIComponent`); jede Wahl schreibt sie in die Route (ohne nach oben zu springen). Ein altes `reihen=` wird ignoriert.

`ozOpen(qs)` zeigt sofort die Schnappschuss-Einträge (Materialien `MP`, Termine `RT_RAW`, Beiträge `OC_RAW`, Communities `CY`) ohne Kanten und ohne Personen, mit `Stand vom <jüngstes Datum>`. Dann läuft `Promise.all([mpLaden(), ocLaden(), kalLaden(), peLaden(), bzLaden(), …coLaden(<die fünf Schlüssel>)])`, danach `cyLaden()` (ohne eigene Abfrage, aus `bzDaten`) und `bzBauen(bzQuellen())`. Ein Lauf-Zähler verwirft späte Antworten.

**Relay-Last eines kalten Aufrufs** (keine andere Ansicht vorher besucht, Zwischenspeicher leer): neun Abfragen und die Subscription. Es sind `materialpool`, `oercommunity`, `kalender`, `personen` mit der abhängigen `personen:profile`, `beziehungen` mit der abhängigen `beziehungen:profile`, die fünf Community-Abfragen gebündelt als eine (`communities`, siehe oben) und nach der Antwort `mitmachen` (über `pkAnstossen`), dazu die Protokoll-Subscription. Jede Abfrage öffnet je Relay eine Verbindung (höchstens drei zugleich, `MAX_CONN`); `relay.edufeed.org` sieht alle neun und die Subscription, also zehn Verbindungen. Warm (Ansichten schon besucht, unter 60 s) bleiben es die Abfragen, deren Zwischenspeicher fehlt. Mehrere Besucher hinter einer gemeinsamen Adresse (Tagungs-WLAN) erreichen damit schnell die Sperrschwelle der Relays (etwa 20 schnelle Anfragen je Adresse): eine Leseausnahme für die Tagungsadresse bleibt nötig.

**Startseite (ADR-0010):** Die Vorschau der vier Elemente nutzt dieselben Quellen (`ozQuellenLaden`). Sie lädt erst beim ersten Blick auf eines der vier Elemente, einmal je Sitzung (`stLaden`), ohne die Subscription des Protokolls. Bis zur Antwort zeigt sie den eingebetteten Bestand; Menschen erscheinen erst mit der Antwort. Die Themen (`relihub-themen`) filtern nur im Browser und lösen keine Abfrage aus.

| Zustand | Stand-Zeile | Hinweis |
| --- | --- | --- |
| vor der Antwort | `Stand vom <Datum>` | „Verbindungen werden geladen …“ |
| Antwort von `bzLaden` | `live · <n> Einträge · <k> Kanten · ohne Rollenprüfung` | – |
| keine Antwort | `Stand vom <Datum>` | „Verbindungen können gerade nicht geladen werden“, Schnappschuss ohne Kanten bleibt |

**Sichtbarkeit** (`ozSichtbar`): Personen nur mit Profilname und mindestens einer Kante (oder als der Angemeldete); Communities immer; Termine nur, wenn Ende oder Beginn nicht älter als ein Tag sind; Beiträge (`kind:30023`) nur mit Community-Bezug (eigene Kante oder Kante des Autors) oder mit Autor in der Personen-Liste; bei gesetztem Zuschnitt `HUB_C` nur Einträge mit Kante zu dieser Community oder von einem Autor mit dieser Kante. Profile kommen aus `bzProfil` (Personen-Ansicht, Beziehungsabfrage, Community-Konten); Personen, deren Profil keine der Quellen trägt, bleiben unsichtbar. Bilder nur über `sichereUrl`, alle Texte über `esc`.

**Blätter** (`ozListe(typ)`): ohne Auswahl Personen und Communities nach `bzPunkte`, Termine und Materialien mit Community-Bezug zuerst, dann Datum (Termine aufsteigend, Materialien absteigend); mit Auswahl in den fremden Blättern die Nachbarn („Verbunden mit „<Name>““ oder „Keine Verbindung zu „<Name>““), im Blatt des eigenen Typs erst die direkt Verbundenen, dann die ähnlich Verbundenen (`ozAehnlich`: gemeinsame Nachbarn, „<n> gemeinsam“). Ein Blatt zeigt höchstens 60 Zeilen (`OZ_MAX`), „Alle ›“ öffnet die ganze Liste im Dialog `#ozAlle` mit Filter.

**Kelch** (`ozKelch()`): Art, Kurzangabe, Name, Zahl der sichtbaren Nachbarn je Typ, die Knöpfe zum Mitmachen (`akKnopf`: Folgen, Beitreten, Zusagen, Vielleicht, Gefällt mir) und der Link zur Detailseite (im Hub „Ansehen ›“, sonst „Bei edufeed ansehen ›“). „Auswahl aufheben ✕“ im Suchblatt oder Escape leeren den Kelch. Ohne Auswahl steht dort die Zahl der sichtbaren Einträge.

**Blätter (ADR-0019, ADR-0020):** Die Blume zeigt die fünf Blätter der Grundnavigation: Material oben, dann im Uhrzeigersinn Termine, News, Communities, Personen. `ozBlattVon()` ordnet zu: Beiträge (kind 30023) stehen unter News, Personen und Communities haben je ein Blatt. Das Protokoll der Aktivitäten steht nicht mehr in der Blume. Der Link im Kelch heißt nach seinem Ziel (`ozLinkWort()`): „Ansehen“ im Hub, „Zur Quelle“ bei der Herkunftsseite, sonst „Im Datenraum ansehen“. **Suche** (`ozSucheRender()`): ein Feld über der Blume, die Treffer stehen in den Blättern, die Eingabetaste wählt den ersten; ab zwei Zeichen Treffer nach `ozPasst()`: jedes Wort muss im Suchtext stehen, bei Materialien sind das Titel, Beschreibung, Fach, Stufe, Art und Schlagworte, sonst der Name. Namenstreffer stehen zuerst, höchstens 50; Pfeiltasten und Eingabe wählen. Ab drei Zeichen fragt `ozSuchLaden()` zusätzlich das Material-Relay nach dem Wort (`{ kinds: [30142], search: <Wort>, limit: 100 }`, nur `amb-relay.edufeed.org`, nur lesend, verzögert); die Funde fließen über `ozSuchMat` ins Gefüge und gelten für ihr Wort als Treffer. `mpLaden()` holt bis zu 500 Materialien je Relay (`MP_GRENZE`). **Materialblatt:** Ab neun Einträgen stehen im Kopf zwei Filter für Stufe und Art (`ozMatFiltern()`); die Werte kommen unverändert aus `educationalLevel` und `learningResourceType` der Materialien, gezeigt werden die zwölf häufigsten. Ist die Grenze der Abfrage erreicht, sagt `ozMehrHinweis()` das am Ende der Liste (500 je Relay in der Grundmenge, 100 Funde je Suchwort). **Kelch:** Bei Material und Termin nennt `ozSatz()` statt der Zahlen, wer veröffentlicht hat und in welchen Communities der Eintrag liegt, nur aus sichtbaren Kanten. **Schmale Schirme:** Die Blätter lassen sich einklappen (`ozZu()`); ohne Auswahl und ohne Suchwort ist nur das Materialblatt offen. **Termine:** `evToTermin()` liest die Namen aus `performer:name` und `contributor:name`, `terminMit()` zeigt sie in den kurzen Listen und auf der Terminkarte als Zeile „Mit …“. **Weg** (`ozWeg`): die letzten sieben Stationen als Kette, nur in der Sitzung. Die Bühne (`ozBuehne`) entsteht einmal, `ozRender` zeichnet nur Blätter, Kelch, Weg und Trefferliste neu; `ozPassen` verkleinert sie unter 1100 Pixeln, unter 760 Pixeln stehen Suche, Kelch und Blätter untereinander.

### Verbraucher: Communities (live)

`cyLaden()` liest einmal je Sitzung aus `bzDaten.communities` (`kind:10222`) und `bzDaten.profile`; Die Profile der Konten holt schon die abhängige Profilabfrage von `bzLaden` (Community-Konten stehen vorn); `cyLaden` stellt keine eigene Abfrage. `cyAus(ev, profil)` macht daraus einen Eintrag (`id` = Hex-Präfix 8, `hex`, Name und Beschreibung roh, Bild nur über `sichereUrl`, Mitglieder aus dem Gefüge). Bekannte Schlüssel (`CY_HEX`, Hex → Kennung) behalten die Kennung der eingebetteten Karte, damit `#community?c=<id>` weiter gilt; die RpiCommunity ist ausgeblendet (Entscheidung 04.11.2026), der Schaufenster-Schlüssel `oercommunity` hat keine `10222` und bleibt eingebettet.

`cyRender()` zeigt die Live-Einträge nach Mitgliederzahl, dahinter die eingebetteten Einträge ohne Schlüssel als Partnerkacheln (`cy-partner`, Hinweis „Partner ohne eigenen Schlüssel im Datenraum“, ohne Folgen-, Raum- und Katalog-Knopf). Live trägt jede Karte mit Schlüssel den echten Knopf „Beitreten“ (`akKnopf`, wie im Community-Raum), Karten ohne Schlüssel keinen; der Filter „meine“ liest dann nur die eigene Mitgliedsliste, nicht die Persona. Im Community-Raum entfällt das Beispiel „+ Folgen“, wenn die Community einen Schlüssel hat. Stand-Zeile: `live · <n> Communities · <m> Partner ohne Schlüssel`; ohne Antwort bleibt der eingebettete Stand vom 26.10.2026. Live-Communities ohne eigene Karte im Hub öffnen im Ökosystem (`#oekosystem?wahl=c:<hex>`).

### Subscription für das Protokoll

`hubAbonnieren('protokoll', [{ kinds: PK_KINDS }], { relays, beiEvent, beiStatus })` ist die einzige dauerhafte Verbindung des Hubs. `PK_KINDS` = `30142, 30023, 31922, 31923, 31925, 7, 16, 30000, 1111, 1`. Regeln:

- **Eine Verbindung je Relay**, nur zu `relay.edufeed.org` und `relay-rpi.edufeed.org`; je Relay ein `REQ` mit den Filtern plus `since` = Startzeit der Subscription, also nur neue Events.
- **Wiederverbinden** nach einem Abbruch nach `4000 · (Versuch + 1)` ms, höchstens fünfmal je Relay; danach bleibt das Relay getrennt (die Stand-Zeile zählt die verbundenen Relays, ohne eine Verbindung steht „· keine Live-Verbindung“).
- **Derselbe Name ersetzt die vorige Subscription** (Halter `hubAbos`); `hubAbbestellen(name)` schließt und löscht. Es gibt nur den Namen `protokoll`; er gilt für die Sitzung (Verlassen der Ansicht schließt ihn nicht, Neuladen baut ihn neu auf).
- **Nie für Listen oder Inhalte**: Karten, Reihen und Detailansichten holen weiter über `hubFetch`.

Die Subscription filtert nur nach Kind; was davon bleibt, entscheidet `pkLiveEvent` mit `pkBrauchbar(ev, gefuege, communities)`: genommen wird nur, was einen Protokolleintrag oder eine Kante ergeben kann. Eigene Inhalte (`30142`, `30023`, `31922`, `31923`) brauchen ein `d`; `kind:1` braucht Text und eine bekannte Community im `h`-Tag; `kind:30000` braucht `d=communities` und eine bekannte Community; Reaktion, Zusage, Kommentar (mit Text) und Repost brauchen ein Ziel, das im Gefüge bekannt ist (vor dem ersten Gefüge zählt nur die Form). Alles andere wird verworfen. Bekannt sind die Hub-Schlüssel und die Autoren von `kind:10222`.

Die genommenen Events sammelt `pkLiveEvent` (`pkNeu`), nach 600 ms bündelt `pkBuendeln` sie in `pkLive`; `pkKappen` hält `pkLive` und die gesehenen Kennungen (`pkGesehen`) bei höchstens `PK_MAX` = 500 (die ältesten fremden Events gehen zuerst, eigene gesendete bleiben). `bzQuellen()` trägt sie nach (`bzDaten` und `coDaten` bleiben unverändert), das Gefüge wird neu gebaut; das Ökosystem wird nur neu gezeichnet, wenn sich das Gefüge geändert hat (`bzMass`: Zahl der Einträge und Kanten) und kein Eingabefeld darin den Fokus hat (sonst beim Verlassen des Felds, `ozNachzeichnen`). Mitmachen wird neu gezeichnet. Neue Zeilen tragen die Klasse `neu`.

### Verbraucher: Mitmachen

`#mitmachen?c=<Community>` (Kennung, Hex oder `alle`; ohne Angabe gilt der Zuschnitt `HUB_C`) zeigt links das Protokoll (neueste 80 Zeilen mit relativer Zeit) und rechts die Gespräche. `pkRender(root, c)` zeichnet in eine beliebige Wurzel (relilab bindet den Raum als Tab mit `c=relilab` ein). Quellen: alle Events von `bzQuellen()` (Materialien, Beiträge, Termine, Reposts, Mitgliedslisten, Zusagen, Reaktionen), die Abfrage `mitmachen` und die Live-Events.

`pkLaden()` stellt einmal je Sitzung einen `REQ` je Relay (`relay.edufeed.org`, `relay-rpi.edufeed.org`) mit zwei Filtern: Kommentare `kinds: [1111]` mit `#K` in `30142, 30023, 31922, 31923` (limit 100) und kurze Beiträge `kinds: [1]` mit `#h` aus den fünf Community-Schlüsseln (limit 100). Eine leere Antwort wird nicht gehalten.

`pkEintrag(ev, gefuege)` macht aus einem Event eine Zeile `{ id, zeit, bezug, html }` oder `null`. Das Ziel eines Events kommt aus dem `a`- (oder `A`-) Tag, sonst aus dem `e`-Tag, jeweils nur, wenn es im Gefüge steht; ohne Ziel ergibt sich `null`, außer bei eigenen Inhalten und kurzen Beiträgen mit bekannter Community im `h`-Tag. `bezug` nennt alle verlinkten Entitäts-IDs und den Autor; der Community-Filter lässt eine Zeile zu, wenn `bezug` die Community oder eine mit ihr verbundene Entität enthält. Alle Texte laufen durch `esc`, Kommentare und Beiträge erscheinen als Text, nie als Markdown; Links führen nur auf Hub-Routen (`#oekosystem?wahl=…`, `#materialpool?d=…`, `#person?p=…`, `#community?c=…`).

| Zustand | Stand-Zeile |
| --- | --- |
| vor der Antwort | `Nachbau · Protokoll verbinden` |
| Antwort | `live · <n> Aktivitäten · <k> Kommentare · Protokoll verbunden mit <r> von 2 Relays` |
| Antwort, keine Verbindung der Subscription | wie oben mit Zusatz „· keine Live-Verbindung“ |
| keine Antwort | `Nachbau · Relays nicht erreichbar` („Die Relays antworten gerade nicht.“) |

Ohne Gespräche zeigt die rechte Spalte „Noch kein Gespräch zu Materialien, Terminen oder Beiträgen des Ökosystems. Der erste Kommentar entsteht in der edufeed-App.“ mit Link auf `https://edufeed.org`. Das Ökosystem zeigt über `#ozProtokoll` die neuesten acht Zeilen mit dem Link „Alle im Raum Mitmachen ›“.

### Verbraucher: relilab

Die Startseite `#relilab` zeigt das relilab als Labor (Issue 16): oben die sieben Kriterien `RL_KRITERIEN` als Pillen, darunter drei Spalten, unter ihnen bleibt der Monatskalender des Nachbaus. `rlLaden()` stellt einmal je Sitzung zusammen, ohne eigene Subscription: `coLaden(RL_HEX)` → `coEintraege` → `eintraegeAufloesen` liefert Materialien (`30142`) und Beiträge (`30023`); `kalLaden()` liefert die Termine, gezeigt werden die bevorstehenden mit `terminLogik(ev) === 'labor'` (höchstens 6, `termineZahl` zählt alle). Menschen sind die Autoren dieser Inhalte ohne die Community-Schlüssel und die Kalenderquellen (`KAL_HEX`) (höchstens 40 Schlüssel); wer in der Personen-Liste steht, kommt zuerst. Ihre Profile kommen aus `bzProfil`, fehlende in **einer** Abfrage `relilab:menschen` (`kinds: [0]`, `authors`); gezeigt werden nur Profile mit Namen, Bots bleiben draußen. Eine leere Antwort wird nicht gehalten.

| Spalte | Inhalt | Link |
| --- | --- | --- |
| Materialien | neueste 6 über `eintragKarte` | „Alle im Katalog ›“ nach `#community?c=relilab&zu=katalog` |
| Menschen | Profilkarten (Bild oder Initiale, Name, `about`) | `#person?p=<npub>` |
| Mitmachen | nächste 6 Labortermine | „Alle Labortermine ›“ nach `#finden/fortbildungen?logik=labor`, „Zum Raum Mitmachen ›“ nach `#relilab?tab=mitmachen` |

Stand-Zeile: `live · <m> Materialien · <p> Menschen · <t> Labortermine`; vor der Antwort und ohne Antwort bleibt `Stand vom <Datum des Schnappschusses>` (die Termine der dritten Spalte kommen dann aus dem Schnappschuss). `#relilab?tab=mitmachen` bindet den Raum Mitmachen mit festem Zuschnitt ein (`pkRender` mit `data-pkfest="relilab"`, Hinweis „Zuschnitt: relilab“, keine Auswahl). Die Konsole im relilab führt `menschen.finden` nach `#relilab?zu=menschen` (Scroll auf die Spalte Menschen).

## Zuschnitt

Der ganze Hub lässt sich auf eine Community zuschneiden: `https://hub.rpi-virtuell.net/?c=<npub>#start`. `c` ist ein npub oder ein 64-stelliger Hex-Schlüssel (`zuschnittAus`). Der Zuschnitt (`HUB_C`, Hex) kommt aus der Adresse, sonst aus der Sitzung (`sessionStorage`, Schlüssel `relihub-c`); `zuschnittSetzen(hex)` schreibt Zustand, Sitzung und den Suchparameter `c`, setzt die Leiste und die Konsolen neu und zeichnet die Ansicht; `zuschnittSetzen(null)` hebt auf. Der Suchparameter `c` steht vor dem `#` und bleibt beim Routenwechsel erhalten. Der Zuschnitt öffnet keine eigene Abfrage und keine Subscription: Die Ansichten lesen `HUB_C` aus den Daten, die sie ohnehin holen.

| Ansicht | Wirkung |
|---|---|
| Startseite | Kachel der Community oben, Satz „Dieser Hub ist auf <Name> zugeschnitten.“ mit Aufheben |
| Sammlung (`#finden/sammlung`) | Filter „Community“ vorbelegt, falls die Community eine Kennung im Hub hat; „Alle“ bleibt wählbar |
| Fortbildungen (`#finden/fortbildungen`) | Termine der Community (Absender oder `#h`) zuerst, Chip „nur <Name>“ |
| Community-Raum (`#community`) | ohne `c` gilt der Zuschnitt; Communities nur mit Schlüssel (npub oder Hex) führen ins Ökosystem |
| Personen (`#kooperieren/personen`) | von der Personen-Liste nur, wer im Beziehungsgefüge mit der Community verbunden ist; Satz „Zuschnitt: <Name>“ (eine zwischengespeicherte Abfrage des Gefüges) |
| Ökosystem, Mitmachen | der Zuschnitt setzt den Rahmen: nur, was mit der Community verbunden ist (`ozSichtbar`, `pkPasst`) |
| Steuerkonsole | `material.finden`, `termine.finden` und `communities.finden` tragen den Parameter `c` |
| Leiste | abwählbare Markierung „Zuschnitt: <Name>“ (`kind: 'zuschnitt'`), Knopf „Zuschnitt aufheben“ im Panel „Leiste anpassen“ |

Die Seite `#eigene-instanz?c=<npub>` zeigt die Vorschau (zweite Steuerkonsole und Leiste, Kontext `vorschau-<hex>`) und vier Schnipsel zum Kopieren: den Link, das Kontextprofil (`kontextprofilAus`, Feld `c`), den WordPress-Shortcode (`shortcodeAus`) und den Hinweis auf den White-Label-Betrieb der edufeed-App. Sie zeigt keine Relay-Daten außer den Namen der Communities (Stand-Zeile „Nachbau · Vorschau“).

## Anmeldung und Schreiben

Angemeldet wird über eine Browser-Erweiterung nach NIP-07 (`window.nostr`, zum Beispiel nos2x oder Alby), ohne Erweiterung mit dem eigenen Schlüssel im Arbeitsspeicher (ADR-0021) oder mit „nur ansehen“ über einen npub. Der Hub speichert keinen privaten Schlüssel und merkt sich in der Sitzung nur den öffentlichen (`sessionStorage`, Schlüssel `relihub-ich`: Hex und ob signiert werden kann). Der Anmeldedialog (ein `<dialog>` mit der Kennung `anmelden`, keine Route) öffnet sich über „Anmelden“ in den Kopfzeilen; angemeldet heißt der Knopf „Mein Profil“ und führt nach `#profil`.

- `anmelden()`: ohne Erweiterung die Meldung, dass sie fehlt und man sich direkt mit dem Schlüssel anmeldet; sonst `getPublicKey()`, Schlüssel prüfen (`istHex64`), `ICH = { hex, kann: true }`, Profil laden, Dialog schließen, Ansicht neu.
- `nurAnsehen(npub)`: gültiger npub (Prüfsumme über die Rückwandlung), `ICH.kann = false`; alle Knöpfe zum Mitmachen bleiben aus.
- Der Dialog trägt keine eigene Ansicht mehr, nur den Anmeldeweg `anmeldung.html` als Rahmen (`anWegZeigen()`, kein Link nach außen). Der Weg ist Konto anlegen und Anmelden in einem: Die erste Seite unterscheidet „Ich möchte mitmachen“ und „Ich habe schon einen Schlüssel“; der zweite Knopf führt im Rahmen zum Schritt `anmelden` mit dem Feld für den Schlüssel, „nur ansehen“, dem Beispielprofil und, wenn eine Erweiterung da ist, einem Knopf dafür. Die Seite im Rahmen behält ihre Richtlinie ohne Verbindung nach außen und meldet per `postMessage` nur an dieselbe Herkunft (`{ relihub: 'anmeldung', was, … }`, geprüft auf Rahmen und Herkunft): `schluessel` (Eingabe und Passwort) und `fertig` (der eben erzeugte Schlüssel) rufen `anmeldenMitSchluessel`, `erweiterung` ruft `anmelden()`, `ansehen` ruft `nurAnsehen(npub)`, `beispiel` schließt den Dialog und zeigt das Beispielprofil. Nach `fertig` öffnet sich das eigene Profil. Der Schlüssel liegt danach nur in `ichSk` im Arbeitsspeicher. Der Rahmen überlebt das Schließen des Dialogs, damit ein noch nicht gesicherter Schlüssel nicht verloren geht; `anFertig` entfernt ihn. Fehlermeldungen stehen über dem Rahmen (`anFehler`). Beim neuen Konto gibt `fertig` auch das Profil mit (`{ name, ueber, bild }`, bei „Anonym bleiben“ `null`): `profilAusWeg` veröffentlicht daraus über `signierenUndSenden` ein kind 0 mit `name`, `display_name`, `about` und `picture`. Der letzte Knopf im Weg heißt dann „Profil veröffentlichen und loslegen“. Als Bild gibt es zehn Blüten: freie Bilder (CC0) im Datenraum, Dateien, Adressen und Lizenznachweise (kind 1063 des ReliHub-Kontos) stehen in `prototyp/avatare/` und `prototyp/avatare/liste.json`. Der Weg zeichnet sie aus der Seite selbst und gibt nur den Fingerabdruck des gewählten Bilds weiter. Statt einer Blüte kann die Person eine eigene https-Adresse angeben (`adresse`, ohne Vorschau, weil der Weg nichts von außen lädt); hochgeladen wird im Hub nichts, der Knopf dafür ist gesperrt mit dem Hinweis auf die Verifizierung des Kontos. Der pädagogische Kontext wird noch nicht gespeichert. Im Kasten bleibt die Leiste mit Zurück und Weiter am unteren Rand stehen.
- Neu laden: die Sitzung (`relihub-ich`) stellt den Schlüssel wieder her; signieren kann sie nur, wenn `window.nostr.signEvent` da ist, sonst gilt `ICH.kann = false` und die Knöpfe bleiben aus und zeigen den Hinweis. Hängt sich die Erweiterung erst nach dem Laden ein, wird `kann` dann gesetzt.
- `abmelden()`: `ICH` leeren, Sitzung löschen, Ansicht neu. `LOGGED` folgt `ICH.hex`.
- Profil: eine Abfrage `ich:<hex>` mit `kind:0`, `kind:30000 d=communities`, `kind:3` und `kind:10015` (Interessen), je `authors: [hex]`, `limit: 1`. Die Profilseite holt dazu einmal `ich:inhalte:<hex>` (eigene `30142`, `30023`, `31923`, eigene `30004`, dazu ein Gesundheitsblick auf das Schaufenster-Profil). „Meine Communities“ sind die Kanten der Person im Beziehungsgefüge, ergänzt um die eigene Mitgliedsliste; „Meine Sammlungen“ sind eigene `kind:30004` mit `d`, das mit `sammlung` beginnt. Stand-Zeile `live · angemeldet` oder `live · nur ansehen`; ohne Antwort `Nachbau · Relays nicht erreichbar · …`. Nicht angemeldet bleibt die Persona (`Nachbau · Persona Luca Beispiel`).
- Profil bearbeiten: Der Knopf „Profil bearbeiten“ (ohne Profil „Profil anlegen“) steht nur, wenn signiert werden kann und die Relays geantwortet haben. Er öffnet den Kasten `profilBearbeiten` mit den Feldern, die auch der Datenraum anbietet: Profilbild, Bannerbild, Name, Beschreibung, pädagogischer Kontext (Bildungsbereich, Fächer, Interessen, Orte) und Website. `pbAuf()` liest Profil und Interessen frisch und ohne Zwischenspeicher (`ich:bearbeiten:<hex>`: `kind:0` und `kind:10015` des Schlüssels, dazu der Gesundheitsblick); ohne Antwort der Relays gibt es keine Felder, damit kein Profil blind überschrieben wird. `pbSpeichern()` prüft (Name nötig, Bilder nur `https://`, Website `http(s)://`) und sendet über `signierenUndSenden` ein `kind:0`: `pbInhalt(alt, f)` legt die Felder über das bisherige Profil, alle anderen Angaben (`nip05`, `lud16`, Fremdes) und die Tags des alten Events bleiben. Der Name wird nur geschrieben, wenn er geändert ist; `display_name` folgt ihm, wo es das Feld gibt oder das Profil neu ist. Geleerte Felder gehen als leerer Text hinaus. Das Feld `edufeed` wird ganz ersetzt: `educationalLevels` (Begriffe `https://edufeed.org/ns/bildungsbereich#schule`, `#hochschule`, `#extra`, `#konfi` mit `prefLabel`), `subjects` (`{ id, prefLabel, vocab }`) und `locations` (`{ name }`, vorhandene Koordinaten bleiben). Die Interessen stehen nicht im `kind:0`, sondern als `t`-Tags in der Liste `kind:10015` (`pbListe`: andere Tags und der Inhalt bleiben; gesendet nur bei Änderung; alte Interessen aus dem `kind:0` ziehen beim ersten Speichern um). Grenzen gegenüber dem Datenraum: Hochgeladen wird nichts (Bild ist eine der zehn Blüten oder eine Adresse, der Knopf zum Hochladen ist gesperrt); wählbar sind die Schulfächer (`PB_FAECHER`, Werteliste von KIM, CC0), Fächer anderer Wertelisten bleiben erhalten und lassen sich entfernen; Orte sind Namen ohne Ortsdienst; den Namen im Datenraum (Handle) beantragt man dort. Was in der Sitzung gespeichert ist, hält `pbRoh` vor, falls ein Relay noch die ältere Fassung liefert. Die Profilseite zeigt den Kontext als Zeile unter der Beschreibung.

**Sendeweg.** Gesendet wird nur auf Klick des Knopfes, der es sagt. `signierenUndSenden(vorlage, erfolg)` ergänzt `created_at` (jetzt, oder der Wert der Vorlage, wenn er später liegt), `content: ''` und `pubkey`, lässt die Erweiterung signieren (`signEvent`) und gibt das Event an `hubSenden(ev)`: je Relay der drei `RELAYS` eine Verbindung, `['EVENT', ev]`, gezählt wird nur `['OK', id, true, …]`, je Relay höchstens 8 s, danach wird jede Verbindung geschlossen. Toasts: „<Erfolg> (angenommen von <n> Relays)“, „Kein Relay hat das Ereignis angenommen.“, „Signieren abgebrochen.“, ohne Schlüssel „Zum Mitmachen bitte mit Schlüssel anmelden.“. Ein angenommenes Event kommt in die Live-Quellen der Sitzung (`pkLive`): Gefüge, Protokoll und die offene Ansicht werden neu gezeichnet.

**Listen-Regel.** Vor jedem Schreiben in eine Liste (`kind:3`, `kind:30000`, `kind:30004`) holt der Hub die aktuelle Liste frisch von den Relays (`frischHolen`: `hubFetch` mit `bericht`, am Zwischenspeicher vorbei, ein `REQ` an jedes der drei Relays mit `authors: [ICH.hex]` und einem Gesundheitsblick) und ergänzt sie über `listeSchreiben` mit `listeErgaenzen(alt, kind, d, tag)`: alle bisherigen Tags und `content` bleiben, der neue Tag kommt hinten dazu; ist er schon enthalten, wird nichts gesendet. Grundlage ist die neuere von frischer Antwort und der Kopie, die die Sitzung schon kennt (eigene Folge- und Mitgliedsliste, in dieser Sitzung gesendete Sammlung): Geschrieben wird nur, wenn **jedes** Relay mit `EOSE` geantwortet hat; schweigt eines, meldet es `NOTICE` oder `CLOSED` oder läuft die Zeitgrenze ab, sagt der Toast „Nicht alle Relays haben geantwortet; nichts gesendet.“ und nichts wird signiert. Sonst könnte gerade das Relay mit der neuesten Fassung fehlen (Listen liegen oft nur dort, wo ein früheres Senden angenommen wurde). Fehlt die Liste, fragt der Hub vor dem Anlegen nach, für `kind:3`, `kind:30000` und beide `kind:30004` (`d=sammlung` und `sammlung-<hash>`). Eine neu geschriebene Liste bekommt `created_at` = max(jetzt, alte Fassung + 1), damit die Relays sie auch bei gleicher Sekunde oder schiefer Uhr als neuer nehmen.

**Grenze der Folgeliste.** `kind:3` ist die Folgeliste der Person für alle Nostr-Apps, der Hub liest aber nur seine drei Relays. Liegt dort eine ältere Fassung, würde sie ergänzt und neu veröffentlicht; Folgen, die anderswo dazugekommen sind, gingen verloren. Deshalb fragt „Folgen“ immer: „Gefunden: Folgeliste vom <Datum> mit <n> Einträgen. Sie wird um <Name> ergänzt und neu veröffentlicht. Folgst du anderswo mehr Personen, gehen diese Einträge verloren. Fortfahren?“ (ohne Liste die Frage nach dem Anlegen).

Reaktionen (`kind:7`) und Zusagen (`kind:31925`) gehen nur an Einträge mit 64-stelliger Event-Kennung (das `e`-Tag ist Pflicht); sonst sagt ein Toast, dass es hier nicht geht.

| Aktion | Wo | Event | Zustand statt Knopf |
|---|---|---|---|
| Folgen | Personen-Karten, `#person`, Auswahl im Ökosystem | `kind:3` ergänzt um `p` (immer mit Rückfrage) | „Folgst du“ (eigene Folgeliste); das eigene Profil zeigt „Das bist du“ |
| Beitreten | Community-Raum (Communities mit Schlüssel), Auswahl im Ökosystem | `kind:30000 d=communities` ergänzt um `p` der Community | „Mitglied“ (eigene Mitgliedsliste) |
| Zusagen, Vielleicht | Fortbildungskalender, Auswahl im Ökosystem | `kind:31925`, `d` = `rsvp-<Adresse>`, `a`, `e`, `p`, `status` `accepted` oder `tentative` | „Zugesagt“, „Vielleicht zugesagt“ (eigene Zusagen aus Gefüge-Abfrage und Sitzung) |
| Gefällt mir | Material-Detail, Auswahl im Ökosystem | `kind:7`, `content: '+'`, `e`, `p`, `a`, `k` | „Gefällt dir“ |
| Als Nostr-Liste speichern | Sammlung, Kasten „Abonnieren“ | `kind:30004` aus `sammlungListe(f, treffer)`: `d` = `sammlung-<Hash des Filters>`, `title`, `description`, `a`-Tags der ersten 100 Treffer; eine schon gespeicherte Liste wird ergänzt | „Diese Sammlung ist schon gespeichert.“ (Toast) |
| Zur eigenen Sammlung (öffentliche Liste) | Material-Detail (dritte Aktion, nur offen lizenziert) | `kind:30004 d=sammlung` ergänzt um `a` des Materials | „Das Material ist schon in deiner Sammlung.“ (Toast); die App wählt stattdessen im Dialog „Zur Sammlung hinzufügen“ unter allen eigenen Sammlungen (oben, „Verbraucher: Sammlungen“) |

Ohne Anmeldung und bei „nur ansehen“ bleiben alle Knöpfe sichtbar, deaktiviert und mit dem Hinweis „braucht Anmeldung mit Schlüssel“; „Zur eigenen Sammlung“ zeigt dann den Hinweis und öffnet die Sammlung mit dem Material. Der Hub setzt keinen eigenen `client`-Tag; Tags einer bisherigen Liste bleiben, wie sie sind.

## Schnappschuss

Der Prototyp trägt seinen Stand zwischen `/* schnappschuss:termine */` und `/* /schnappschuss:beitraege */` eingebettet. Das Skript, das ihn erneuerte (`tools/schnappschuss.ts`), ist entfallen ([ADR-0024](adr/0024-zwischenspeicher-statt-schnappschuss.md)); der Stand bleibt, wie er ist.

## Grenzen

- Das Relay liefert je `REQ` höchstens etwa 500 Events (neueste zuerst); früher angelegte Termine können dann fehlen.
- Die Live-Abfrage der relilab-Termine holt nur in den letzten 30 Tagen angelegte Termine; ältere kommen aus dem Schnappschuss. Der Fortbildungskalender fragt für die Institute 365 Tage zurück, für die Labor-Quellen 120 Tage (ältere bevorstehende Labortermine kommen aus dem Schnappschuss), in zwei Gruppen mit je höchstens 500 Events; der stillstehende Import bildung-kirchen.de hat einen eigenen Filter mit höchstens 50. Erreicht eine Gruppe die 500 in der Antwort, hängt die Stand-Zeile „· Relay-Grenze erreicht, ältere Termine können fehlen“ an.
- Löschungen (kind 5) werden nicht ausgewertet; ein gelöschter Termin bleibt im Prototyp sichtbar.
- Live sind bisher die relilab-Termine, der Fortbildungskalender und die Ansicht rpi-virtuell (Fortbildungen, News). Die übrigen Ansichten zeigen ihren eingebetteten Stand oder sind als Nachbau gekennzeichnet.

## Startblume und Streifen am Rand (ADR-0020)

Die Startblume trägt die Belegung `eins-dinge-gast` oder `eins-dinge-ich`: fünf Blätter ohne Knospen, jedes mit `aktion` (`material.finden`, `termine.finden`, `news.finden`, `menschen.personen`, `menschen.communities`). Die Sicht vom Tun her (`eins-tun-*`) gilt nur angemeldet und nur, wenn der Schalter bei der Einstellung der Konsole umgelegt ist (`relihub-sicht-2` im Browser); Stand und offene Fragen in [vom-tun-her.md](vom-tun-her.md).

Neben der Blume steht ein Satz je Blatt aus `V_SATZ`, in der Farbe des Blatts (`blattFarbe()`). Beispiel-Einträge gibt es dort nicht mehr.

`STREIFEN` führt dieselben fünf Dinge: Personen mit „finden“ und „kontaktieren“, Communities mit „finden“ und „mitgestalten“. Beide Wege eines Streifens führen dort vorerst auf dieselbe Seite. Die Streifen stehen in der Reihenfolge Material, Personen, Termine, Communities, News. `sbLug(aktion)` zeigt auf der Startseite beim Überfahren eines Blatts alle Streifen, grau bis auf den des Blatts (Klasse `lug`), und dreht die kleine Blume so, dass das Blatt zu den Streifen zeigt (`--dreh`); nur bei `(hover:hover) and (min-width:900px)` und geschlossener Navigation. Die Reihe bleibt stehen, bis die kleine Blume angeklickt wird (`sbLugDing`). `sbLugStand(v)` setzt den Zustand nach jedem Neuzeichnen: Nach einem Klick auf Blume oder Streifen (`sbFest`) zeigt die Seite eines Dings (`SB_SEITE`) dieselbe Reihe schmal als Standort, ab 1400 Pixeln Breite. Der zweite Weg eines Streifens ist ohne Anmeldung grau; bei Personen und Communities sagt das vierte Feld in `STREIFEN` das, der Klick öffnet dann die Anmeldung.

## Art der Communities als Label (NIP-32)

Die Art einer Community (thematisch, institutionell, projektbezogen; mehrere möglich) steht als Label im Datenraum, nicht mehr nur im Code.

- **Label des ReliHub-Kontos:** je Community ein `kind:1985` mit `["L", "net.rpi-virtuell.hub.community-art"]`, je Art einem `["l", "thema" | "institution" | "projekt", <Namensraum>]` und der Community als `["p", <hex>, <relay>]`. Der Namensraum liegt testweise auf der Domain des Prototyps.
- **Eigenlabel:** Dieselben `L`- und `l`-Tags an der eigenen Definition (`kind:10222`) einer Community. Das Eigenlabel hat Vorrang für die Art.
- **Aufnahme:** Im Hub erscheint eine Community nur, wenn das ReliHub-Konto sie eingeordnet hat. Ein Eigenlabel allein nimmt niemanden auf.
- **Erklärseite:** `community-label.html` beschreibt die Lösung für Mitlesende und zeigt den Stand der Label, wie er gerade auf den Relays liegt. Sie liest Konto und Handliste aus `index.html`, schreibt nichts und schließt ihre Verbindungen nach der Abfrage. Das Profilbild des Kontos liegt unter `logo/`.
- **Redaktionsseite:** `redaktion.html` ist der Weg der Pflege. Sie zeigt alle `kind:10222` des Datenraums mit Schaltern je Art und veröffentlicht je Änderung ein neues Label und die Rücknahme der alten (`kind:5`). Signiert wird nur über das ReliHub-Konto, per entferntem Signierer (NIP-46, Bündel `bunker-lib.js`) oder Browser-Erweiterung. Führt die Verbindung zu einem anderen Konto, bricht die Seite ab. Gemerkt wird im Browser nur die Verbindung, nie der Schlüssel des Kontos. `tools/community-label.ts` bleibt als Notbehelf.
- **Ausblenden:** Trägt das neueste Label einer Community zusätzlich `["l", "verborgen", <Namensraum>]`, zeigt der Hub sie nicht, auch wenn Arten dabeistehen. So hält die Redaktion eine bewusste Entscheidung fest und unterscheidet sie von Communities ohne Label, die noch offen sind. Der Abgleich aus der Handliste (`deno task label abgleich --send`) ist gesperrt, sobald Label auf den Relays stehen, damit er Entscheidungen der Redaktion nicht überschreibt.
- **Lesen:** `bzLaden` holt die Label und ihre Rücknahmen (`kind:5`) nur vom Schlüssel `RELIHUB_KONTO`; `cyLabelLesen` nimmt je Community das neueste Event. `cyArtVon` und `cyMitArt` entscheiden über Art und Aufnahme.
- **Rückfall:** Solange `RELIHUB_KONTO` leer ist oder das Konto noch kein Label veröffentlicht hat, gilt die Handliste (`CY`, `CY_ART`).
- **Pflege:** `deno task label stand | abgleich | setze | entferne | konto` (`tools/community-label.ts`). Ohne `--send` wird nichts signiert. Signiert wird über einen Amber-Bunker, dessen Verbindung in `~/.config/relihub/env` steht. Label-Events sind nicht ersetzbar: Eine Änderung veröffentlicht das neue Event und zieht das alte zurück.

