# Umbau: vom HTML-Prototyp zur SvelteKit-App

Stand 18.12.2026 · Entwurf zur Freigabe

## 1. Absicht

Der Prototyp (`index.html`, rund 8.200 Zeilen, ein Skript, Hash-Routing) hat Gestalt, Begriffe und Regeln von rpi-virtuell „Netzwerk“ geklärt. Jetzt wird daraus eine gebaute, wartbare Anwendung: dieselbe Seite, dieselben Regeln, aber mit Komponenten, einer gemeinsamen Datenschicht und echten Schreibwegen. Einstieg und verbindliche Regeln stehen in [docs/uebergabe-umbau.md](../../uebergabe-umbau.md); dieses Dokument sagt, wie gebaut wird.

## 2. Ziele

1. Eigene SvelteKit-App (Svelte 5) in diesem Repo.
2. Alle Nostr-Arbeit über applesauce (v7). Die Nostr-Schicht wird aus edufeed-app kopiert und auf das Nötige gekürzt.
3. Erste Fassung (Umfang **B**):
   - alle Ansichten, die die Übergabe als „echt“ führt (Abschnitt 4 der Übergabe),
   - die heute echten Schreibaktionen: Folgen, Beitreten, Zusagen/Vielleicht, Gefällt mir, eigenes Profil, Sammlung speichern,
   - die drei Formulare veröffentlichen wirklich: Termin (NIP-52), Material (AMB, kind 30142), Beitrag (kind 30023), jeweils mit „Mit Communities teilen“ nach ADR-0003.
4. Die offenen Punkte 1–9 aus Abschnitt 9 der Übergabe werden beim Bauen erledigt (ein Knopf, ein Dialog-Muster, Variablen statt fester Farben, neue Adressnamen, nur benötigte Schriften, kein festes Datum im Termin-Formular, eigene Adresse für Termine).

## 3. Nicht-Ziele (erste Fassung)

- Steuerkonsole und Leiste als einbettbare Web Components für fremde Seiten. Die Komponenten werden aber so geschnitten, dass das später ein zweites Build-Ziel ist und kein Umbau (siehe 6.6).
- Private Nachrichten senden, Chat in Communities, Schreibtisch.
- Bilder hochladen (Blossom). Bilder bleiben URLs mit Platzhalter (ADR-0002, Punkt 4).
- Mehrsprachigkeit. Die Oberfläche ist deutsch, ohne i18n-Gerüst.
- Alles aus Abschnitt 10 der Übergabe: Nachbauten (`#materialpool`, `#relidesk`, `#oercommunity`), Beispielinhalte, Umschalter „Zeichen im Kopf“, Auffangnetz für den früheren Namen, Streifen „In Entwicklung“.
- Flowi (Hilfe-Blume mit festen Antworten), Sicht „vom Tun her“.

## 4. Anti-Ziele (wäre ein Fehlschlag, auch wenn es läuft)

Die acht Regeln aus Abschnitt 2 der Übergabe gelten unverändert. Besonders:

- **Relay-Sperre auslösen.** Die edufeed-Relays sperren einen Anschluss bei vielen schnellen Anfragen für etwa eine Stunde. Eine App, die beim Wechsel der Ansicht neu fragt oder je Eintrag eine Subscription öffnet, ist kaputt.
- **Erfundene Inhalte.** Was nicht aus dem Datenraum kommt, wird nicht gezeigt.
- **Wechsel der Instanz zum Ansehen.** Alles öffnet sich auf der Seite; nur „Zur Quelle“ führt hinaus.
- **Schlüssel im Browser speichern** (ADR-0021).
- Eine zweite edufeed-App. Der Code wird kopiert, die Oberfläche bleibt die des Prototyps.

## 5. Ansätze

| | Ansatz | Abwägung |
|---|---|---|
| **gewählt** | **Eigene SvelteKit-App, Nostr-Schicht aus edufeed-app kopiert** | Eigener Takt, eigene Gestalt, eigener Betrieb. Bewährte Lösungen für Zwischenspeicher, Löschungen, Zeitgrenzen und Anmeldung kommen mit. Kosten: Korrekturen in edufeed-app müssen von Hand nachgezogen werden. |
| verworfen | Ansichten als Routen und Marke innerhalb von edufeed-app (`APP_NAME`) | Am wenigsten Code, aber rpi-virtuell hinge an Takt und Oberfläche von edufeed. |
| verworfen | Prototyp schrittweise in Module zerlegen, ohne Framework | Kein Neubau nötig, aber jede Datenschicht-Frage (Zwischenspeicher, Löschungen, Signer) müsste neu gelöst werden, die edufeed bereits gelöst hat. |

Umfang: A (nur Stand heute), **B (A + Formulare veröffentlichen)**, C (B + einbettbare Konsole). Gewählt ist B.

## 6. Bauweise

### 6.1 Ort und Werkzeuge

- Die App liegt an der Wurzel dieses Repos. Der Prototyp zieht nach `prototyp/` und bleibt dort, bis die App alles kann, was er kann; dann wird er entfernt (siehe 8, Phase 5).
- pnpm, Vite, SvelteKit 2, Svelte 5, JavaScript mit JSDoc und `svelte-check` (wie edufeed-app), Vitest, Prettier, ESLint. Versionen wie in edufeed-app.
- Kein Tailwind, kein daisyUI: Die Gestaltung steht als CSS-Variablen im Prototyp und wird übernommen (6.5).
- `adapter-static` mit Rückfallseite, `ssr = false`; die Seiten werden im Browser geroutet.
- Ausgeliefert wird über die eingeführte ngit-Release-Pipeline wie bei `kanban-editor`: `.ngit/release.yaml` und ein `scripts/release.sh build`, das `build/` als ein Archiv packt (`dist-release/reli-hub-{version}.tar.gz`, über Blossom veröffentlicht, signiert mit dem Projektschlüssel). Der Server liefert es mit Rückfall auf die Startdatei aus. Die Woodpecker-Abläufe und `app.yaml` werden in Phase 5 durch diesen Weg ersetzt.

### 6.2 Nostr-Schicht (aus edufeed-app kopiert)

Kopiert und gekürzt werden, mit Herkunftsvermerk im Kopf jeder Datei. Das ist mehr als Kürzen: Anmeldekomponenten und `CommunityShare` hängen an paraglide, `modalStore`, `runtimeConfig` und (beim Teilen) an `concord/*` für private Kanäle; diese Abhängigkeiten werden beim Kopieren gelöst, die Kanal-Teile entfallen.

- `stores/nostr-infrastructure.svelte.js`: EventStore, RelayPool, eigener Prototyp für Events.
- `loaders/base.js`: `timedPool`, `fetchEvents`, `fetchEventsFromFirst`, `countEvents`; die IDB-Zwischenspeicherung (`stores/event-cache.svelte.js`).
- `stores/profile-map.svelte.js` (`useProfileMap`), `stores/author-deletions.svelte.js` (`useContentDeletions`), der Adress-Loader.
- Domänen-Loader und -Modelle nur für das, was hier gebraucht wird: Kalender (31922/31923, Zusagen 31925), AMB (30142, über `amb-nostr-converter`), Beiträge (30023), Communities (10222, Teilen per `h`-Tag und kind 16), Reaktionen (7), Listen (3, 30000, 30004), Labels (1985).
- Beim Kopieren der Kalender-Loader und des Event-Zwischenspeichers prüfen, dass nichts Termine entdoppelt oder ausfiltert (Regel 4 der Übergabe; zum Beispiel `withoutChannelMeetings`).
- `helpers/unique.js` und die Regeln aus edufeed-apps `CLAUDE.md` (Store zuerst, `$state.raw` für Events, Schlüssel in `{#each}` entdoppeln) gelten hier ebenso und kommen in eine eigene `CLAUDE.md`.

Nicht kopiert: Termi und Agenten, webxdc, Anrufe, Kanban, Formulare, Wiki, Gruppen-Chat, Blossom, Paraglide.

**Relays.** Gelesen wird von `relay.edufeed.org`, `relay-rpi.edufeed.org`, `amb-relay.edufeed.org` (eine Konstante in `config`). Das Gruppen-Relay `groups.edufeed.org` wird nur gelesen, mit einer gebündelten Abfrage für das Band „Gerade im Gespräch“ und die Mitgliederlisten (39000, 39001, 39002, 39004, 9, 11), ohne private oder versteckte Gruppen.

**Sparsamkeit.** Der EventStore ist der gemeinsame Speicher, der den Wechsel der Ansicht übersteht; der IDB-Zwischenspeicher übersteht das Neuladen. Eine Ansicht fragt einmal mit allen ihren Filtern. Fehlgeschlagene Abfragen werden nicht sofort wiederholt. Die eine dauerhafte Subscription für die Aktivitäten bleibt die einzige.

**Schnappschuss.** Der eingebettete Schnappschuss (ADR-0006) entfällt; seine Aufgabe übernimmt der IDB-Zwischenspeicher. Jede Ansicht zeigt weiter ihren Datenstand: „live“, sobald Relays geantwortet haben, sonst „Stand vom <Datum>“ aus dem Zwischenspeicher, sonst eine leere Ansicht mit Hinweis. Dafür wird ein neues ADR geschrieben (ersetzt ADR-0006, Punkt 1). `tools/schnappschuss.ts` fällt weg.

### 6.3 Anmelden und Schreiben

- applesauce-accounts **ohne Persistenz**: Der `AccountManager` wird nie gespeichert. In `sessionStorage` steht nur der öffentliche Schlüssel und die Art der Anmeldung, wie heute.
- Wege: Browser-Erweiterung (NIP-07, empfohlen), Schlüssel im Arbeitsspeicher (`nsec` oder `ncryptsec` mit Passwort, NIP-49), Bunker (NIP-46), „nur ansehen“ (npub). Die Anmeldekomponenten werden aus edufeed-app übernommen (`LoginWithPrivateKey`, `LoginWithBunker`, `LoginWithNpub`) und ohne Speichern verdrahtet. Nach dem Neuladen gilt: Erweiterung meldet sich wieder an, die anderen Wege verlangen eine neue Anmeldung (ADR-0021, Punkt 2).
- Signieren und Entschlüsseln kommen aus applesauce-signers und nostr-tools statt aus den eigenen Bündeln `schluessel-lib.js`/`bunker-lib.js`. Der Kern von ADR-0021, Punkt 4 (keine eigene Kryptografie, geprüfte Bibliotheken, Laden erst bei Bedarf per dynamischem Import) bleibt; ein neues ADR hält den Wechsel der Bibliothek fest. *(Entscheidung des Planenden.)*
- `anmeldung.html` (Konto anlegen, mit eigenen Sperren: keine Verbindung nach außen, kein Speicher, Bilder als Daten) bleibt eine eigenständige Datei unter `static/` und läuft wie heute als Rahmen im Anmeldedialog. Sie wird nicht in Svelte überführt.
- Schreiben geht über applesauce-actions und die EventFactory, nur auf Klick des Knopfes, der die Aktion nennt. Gesendet wird an die drei Lese-Relays; Inhalte mit `h`-Tag und Teilungen (kind 16) gehen zusätzlich an die Relays der Community (`r`-Tags ihres kind 10222), wie in edufeed-app (`community-publish-relays.js`, `communityRepost.js`), sonst bleiben sie dort unsichtbar. *(Entscheidung des Planenden.)*
- **Listen-Regel** bleibt: Vor dem Ergänzen von 3, 30000 oder 30004 wird die Liste frisch geholt; beim Folgen bleibt die Rückfrage zur Folgeliste.
- Formulare:
  - Termin: aus edufeed-apps `CalendarEventModal`, kind 31923 (und 31922 für ganztägig), ohne festes Datum als Vorgabe.
  - Material: aus edufeed-apps `create/resource`, kind 30142 über `amb-nostr-converter`, in Schritten wie im Prototyp.
  - Beitrag: aus edufeed-apps `create/article`, kind 30023.
  - Teilen: edufeed-apps `CommunityShare` (Communities der Person, nur Mitglieder dürfen teilen, Vorbelegung aus dem Raum, `h`-Tag am Inhalt, weitere Communities als ein kind 16 mit mehreren `h`-Tags).
  - Alle drei in der Gestalt der Seite (`data-ding`, Balken in der Farbe des Dings), als Dialog nach dem einen Muster.

### 6.4 Adressen

Echte Pfade statt Raute, Namen nach den Wörtern der Oberfläche. Alte Rauten-Adressen werden nicht weitergeleitet: Es wurden noch keine geteilt (Entscheidung laoc). Die Tabelle zeigt, welche Ansicht des Prototyps wohin wandert.

| Prototyp | App |
|---|---|
| `#start` | `/` |
| `#oekosystem?q=&wahl=` | `/suche?q=&wahl=` |
| `#material`, `?d=&p=` | `/material` (bettet wie bisher `material.rpi-virtuell.net` ein), `/material/<naddr>` (eigene Detailansicht) |
| `#finden/fortbildungen`, `#termin?a=` | `/termine`, `/termine/<naddr>` (neu: direkt aufrufbar) |
| `#news`, `?b=` | `/news`, `/news/<naddr>` |
| `#communities`, `#community?c=` | `/communities`, `/communities/<npub>` |
| `#kooperieren/personen`, `#person?p=` | `/personen`, `/personen/<npub>` |
| `#kooperieren/personen?kontakt=1&an=` | `/personen/<npub>/kontakt` (Voransicht, sendet nichts) |
| `#mitmachen?c=` | `/aktivitaeten?c=` |
| `#profil` | `/ich` |
| `#finden/sammlung` | `/ich/sammlung` |
| `#ort?o=&w=` | `/orte/<kennung>?w=` |
| `#eigene-instanz` | `/eigene-instanz` |
| `?c=<npub>` vor der Raute (Zuschnitt) | bleibt `?c=<npub>`, gilt auf jeder Seite |

Variablen- und Dateinamen folgen den neuen Wörtern (`communities` statt `gespraeche`, `personen` statt `menschen`). Technische Kennungen `relihub-*` und `relihub:*` bleiben (Regel 5).

### 6.5 Gestaltung

- Die Variablen aus dem Prototyp (`--c-hub`, `--x-hub`, `--t-hub`, `--n-/--nx-/--nt-<ding>`, Flächen) kommen in eine globale `tokens.css`. Die Altlast-Tabellen `C`, `X`, `TINT` entfallen.
- Komponenten mit eigenem, gekapseltem Stil. Ein `Knopf` mit Varianten statt sechs Klassen, ein `Dialog` auf Basis von `<dialog>` mit Fokusführung statt drei Mustern.
- Schriften lokal: Space Grotesk, Barlow, Barlow Condensed (fontsource). Inter, Oswald, Roboto fallen weg.
- Kontrastregel aus ADR-0001: Schrift nur in der dunklen Fassung. Sie wird als Test über `tokens.css` übernommen.

### 6.6 Bausteine

`$lib/components`: Blume (Startseite und Suche, ein Baustein mit Belegung als Daten), Blume am Rand mit Streifen und Ranken, Leiste der Orte, Steuerkonsole, Karten (Material, Termin, Beitrag, Person, Community), Band „Gerade im Gespräch“, Aktivitätenliste, Formulare, Dialoge.

Blume, Leiste und Steuerkonsole hängen nicht am Router und nicht an globalen Stores: Sie bekommen Daten über Props und melden Wünsche über Ereignisse. So können sie später ohne Umbau mit `customElement` als Web Component für fremde Seiten gebaut werden.

### 6.7 Prüfungen

- Vitest für Logik (Loader-Filter, Listen-Regel, Umwandlung von Events) und für die Zusagen der Übergabe, die als Regel prüfbar sind: kein früherer Name in Quelltext und Texten, kein Ziel auf einer anderen Instanz außer „Zur Quelle“, kein `localStorage` und kein `sessionStorage` mit Schlüsselmaterial, Kontraste aus `tokens.css`, ein `REQ` je Ansicht (gemessen am Pool-Aufruf).
- Die Deno-Tests des Prototyps ziehen mit nach `prototyp/` und laufen dort weiter, bis er entfernt wird.
- Vor der Freigabe einer Phase einmal mit Playwright durch alle Routen: Ansicht wechseln und zurück darf kein neues `REQ` auslösen.

## 7. Entschieden von laoc

- Eigene SvelteKit-App, Nostr-Schicht aus edufeed-app kopiert, applesauce für alles Nostr.
- Umfang der ersten Fassung: B.
- `/material` bleibt vorerst die eingebettete Seite des Materialpools. Eine eigene Materialliste ist ein eigenes Projekt nach diesem Umbau.
- Auslieferung über die ngit-Release-Pipeline wie bei `kanban-editor`.

## 8. Reihenfolge

1. **Gerüst:** Prototyp nach `prototyp/`, SvelteKit-App, kopierte Nostr-Schicht, `tokens.css`, Wurzel-Layout mit Kopf, Leiste, Blume am Rand, `.ngit/release.yaml` und `scripts/release.sh`.
2. **Lesen:** Startseite und Suche, Material, Termine, News, Communities, Personen, Aktivitäten, Orte, Zuschnitt.
3. **Anmelden und einfache Aktionen:** Anmeldedialog, `/ich`, Sammlung, Folgen, Beitreten, Zusagen, Gefällt mir, Profil bearbeiten.
4. **Formulare:** Termin, Material, Beitrag, Teilen in Communities.
5. **Umschalten:** neue ADRs (Zwischenspeicher statt Schnappschuss, Signer-Bibliothek), Dokumente nachziehen (`daten.md`, das noch „Gruppen-Relay wird nie gelesen“ sagt; `betrieb.md`, das ein nicht vorhandenes `Dockerfile` nennt; README), Prototyp und `tools/schnappschuss.ts` entfernen.

Jede Phase ist für sich auslieferbar und geht als eigener PR über ngit.

## 9. Dem Bauenden überlassen

- Zuschnitt der kopierten Dateien und welche Hilfsfunktionen mitkommen.
- Aufteilung in Routen-Dateien, Stores und Komponenten im Einzelnen.
- Genaue Abfragefilter je Ansicht; Vorlage sind die Verbraucher in `docs/daten.md`.
- Gestaltung im Einzelnen, soweit der Prototyp sie nicht festlegt; der Prototyp ist die Vorlage.
