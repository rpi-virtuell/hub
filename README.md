# rpi-virtuell Netzwerk (reli-hub)

**Aktuelle Fassung zum Ausprobieren:** https://hub.rpi-virtuell.net. Quelle ist dieses Repo auf gitworkshop.dev (`nostr://laoc.xyz/relay.ngit.dev/reli-hub`).

rpi-virtuell zeigt, was im offenen Datenraum der religiösen Bildung liegt, und führt zu den Orten, an denen es entsteht: Material, Termine, News, Communities und Personen, dazu die vernetzte Suche (das frühere Ökosystem), Aktivitäten (früher Mitmachen), der Zuschnitt auf eine Community über `?c=<npub>` und die Anmeldung mit eigenem Schlüssel. Die Seite ist eine SvelteKit-App; alle Daten kommen über Nostr von den edufeed-Relays.

## Starten

Voraussetzung: Node (Version in `.nvmrc`) und pnpm.

```bash
pnpm install
pnpm dev        # Entwicklung unter http://localhost:5173
pnpm build      # fertige Seite nach build/
pnpm preview    # build/ lokal ansehen
```

Prüfungen vor jedem Pull Request:

```bash
pnpm test       # Vitest, nur src/
pnpm check      # svelte-check
pnpm lint       # Prettier und ESLint
pnpm build
```

Release und Auslieferung: [docs/betrieb.md](docs/betrieb.md). Hinweise für Agenten: [CLAUDE.md](CLAUDE.md).

## Der Prototyp

Unter `prototyp/` liegt die frühere Fassung: eine einzelne HTML-Datei ohne Build (`prototyp/index.html`) mit den Nebenseiten, den Bündeln `schluessel-lib.js` und `bunker-lib.js`, den Avataren und den Werkzeugen. Er ist die Vorlage für die App und wird nicht mehr geändert. Er läuft direkt im Browser, `prototyp/logo` verweist auf `logo/` an der Wurzel. Neben den Ansichten, die die App übernommen hat, enthält er Nachbauten, die nicht übernommen werden: Materialpool, relilab, relidesk und das Schaufenster mit den Spielregeln. Im Prototyp: relilab-Termine und rpi-virtuell laden live von den Relays, mit eingebettetem Schnappschuss als Startzustand und Rückfall ([docs/daten.md](docs/daten.md)). Seine Tests:

```bash
cd prototyp && deno task test
```

Sie prüfen den Quelltext als Text (Syntax, Farbkontraste, Struktur, ADRs, sparsame Abfragen, Sperren des Anmeldewegs) und lesen dazu auch `docs/` und dieses README.

**Herkunft:** Entwurf von Jens Dechow (`npub17z39pld9w3z7w872zx0a6cte4s7ezhcy8w69jjzku7d8xv295q8s6dmu40`), Prototyp 5 vom 26.10.2026, geschenkt zum Start dieses Repos im Oktober 2026. Die Konstruktionsbeschreibung in `docs/konstruktion.md` ist aus der Datei rekonstruiert (Jörg Lohrer) und beschreibt Leitidee, Funktionsmodell und Bauweise.

**Arbeitsweise:** Änderungen kommen als Pull Requests über Nostr (`pr/`-Branches, gitworkshop.dev); Maintainer mergen nach `main`.

**Lizenz:** Inhalte und der Prototyp unter CC BY 4.0, Urheber Jens Dechow und Comenius-Institut (FOERBICO/rpi-virtuell). Der Code der App (`src/`, `scripts/`) steht unter AGPL-3.0-only (`LICENSE`), weil er Teile aus edufeed-app übernimmt.

## Dokumentation

- [docs/uebergabe-umbau.md](docs/uebergabe-umbau.md): Regeln, die die App vom Prototyp übernimmt
- [docs/daten.md](docs/daten.md): Relays, eine Abfrage je Ansicht, Zwischenspeicher, Anmelden und Schreiben
- [docs/betrieb.md](docs/betrieb.md): Build, Release, Auslieferung
- [docs/navigation.md](docs/navigation.md): Begriffe, Farben und Ziele von Startseite, Konsole und Leiste
- [docs/leiste.md](docs/leiste.md): die Leiste der Orte
- [docs/konstruktion.md](docs/konstruktion.md): Leitidee, Funktionsmodell, Bauweise des Prototyps

## Grundentscheidungen

Die Grundentscheidungen stehen als ADRs in `docs/adr/` (Vorlage und Regeln in [docs/adr/README.md](docs/adr/README.md)). Sie sind Referenzpunkte, auch wenn sich etwas ändert: Eine Änderung ist ein neues ADR, das das alte ersetzt.

| Nr. | Titel | Status |
|---|---|---|
| [0001](docs/adr/0001-farbsystem.md) | Farbsystem: Fünf-Bereiche-Ontologie, FOERBICO-Blau und -Orange, Kontrastregel | angenommen |
| [0002](docs/adr/0002-instanzen-als-nachbau.md) | Instanzen als Nachbau im Hub | angenommen |
| [0003](docs/adr/0003-teilen-in-communities.md) | Teilen in Communities nach dem edufeed-Modell | angenommen |
| [0004](docs/adr/0004-newsletter-als-nip-b0.md) | Newsletter einer Community als NIP-B0-Lesezeichen | angenommen |
| [0005](docs/adr/0005-artikel-im-finden.md) | Artikel und Nachrichten gehören zu „finden“ | angenommen |
| [0006](docs/adr/0006-live-daten-mit-rueckfall.md) | Live-Daten mit Schnappschuss als Rückfall, Kennzeichnung „Nachbau“ (ersetzt Punkt 1 von ADR-0002) | angenommen |
| [0007](docs/adr/0007-inhalte-aus-events.md) | Inhalte aus Events: Seiten, Beiträge, Materialien, Lizenzstand | angenommen |
| [0008](docs/adr/0008-community-inhalte-und-listen.md) | Community-Inhalte und Listen: Kataloge, Sammlung, Fortbildungskalender, Personen | angenommen |
| [0009](docs/adr/0009-beziehungsgefuege-mitmachen-anmeldung.md) | Beziehungsgefüge, Mitmachen, Zuschnitt, Anmeldung | angenommen |
| [0024](docs/adr/0024-zwischenspeicher-statt-schnappschuss.md) | Zwischenspeicher statt Schnappschuss | angenommen |
| [0025](docs/adr/0025-signieren-mit-applesauce-signers.md) | Signieren mit applesauce-signers | angenommen |

Die vollständige Liste steht in [docs/adr/README.md](docs/adr/README.md).
