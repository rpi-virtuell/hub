# rpi-virtuell (reli-hub): Hinweise für Agenten

Zwei Dinge liegen in diesem Repo nebeneinander, bis Phase 5 des Umbaus sie trennt:

- **Der Prototyp** an der Wurzel (`index.html`, `anmeldung.html`, `*-lib.js`, `tests/` mit Deno). Er ist die Vorlage und bleibt unverändert. Prüfung: `deno task test`.
- **Die SvelteKit-App** (`src/`, `package.json`). Prüfungen: `pnpm test`, `pnpm check`, `pnpm lint`, `pnpm build`.

Verbindlich sind die Regeln in `docs/uebergabe-umbau.md`, Abschnitt 2, und der Entwurf `docs/superpowers/specs/2026-12-18-svelte-umbau-design.md`. Die Oberfläche ist deutsch, der frühere Name der Seite steht in keinem Text.

## Nostr: nur applesauce

Die Nostr-Schicht ist aus edufeed-app kopiert (Kopfvermerk in jeder Datei). Bei Fehlern dort nachsehen, ob edufeed-app sie schon behoben hat.

- **Nie `SimplePool` aus nostr-tools.** Abfragen laufen über `fetchEvents(relays, filters, { cache })` aus `$lib/loaders/base.js`.
- **Eine Ansicht, eine Abfrage:** `ladeAnsicht(name, filters)` aus `$lib/stores/datenstand.svelte.js` stellt alle Filter der Ansicht in einem `REQ`, fragt binnen 60 s nicht erneut und liefert den Datenstand („live“, „Stand vom …“, leer). Die Relays sperren einen Anschluss bei vielen schnellen Anfragen für etwa eine Stunde.
- **Loader, Modell, Komponente:** Loader füllen den `eventStore`, Modelle lesen nur aus ihm, Komponenten verbinden beides in einem `$effect` mit Aufräumen.
- **Store zuerst:** Zeigen, was der `eventStore` schon hat; Ladeanzeigen nur, solange nichts da ist.
- **Gelöschtes:** Listen über `eventStore.model(TimelineModel, …)`, nicht `eventStore.timeline(…)`, damit gelöschte Events herausfallen.
- **Schreiben** nur auf Klick des Knopfes, der die Aktion nennt. Kein Schlüsselmaterial in `localStorage`, `sessionStorage` oder IndexedDB (ADR-0021).

## Svelte 5

- Abos, Zeitgeber und andere interne Verweise in einfachem `let`, nicht in `$state` (sonst Endlosschleife im `$effect`).
- `$derived` ist rein: `toSorted`, nicht `sort`.
- Event-Listen in `$state.raw`, nicht `$state` (Proxies zerstören die Symbol-Eigenschaften von applesauce).
- Werte aus Tags sind fremde Eingaben: vor einem `{#each}` mit Schlüssel entdoppeln, sonst stürzt die Seite bei einem doppelten Tag ab.

## Gestaltung

Farben nur über die Variablen in `src/lib/styles/tokens.css`. Schrift immer in der dunklen Fassung (`--x-hub`, `--nx-<ding>`, `--ink`, `--muted`); die Farbe selbst trägt Flächen, Balken und Ränder. Dinge: `material`, `termine`, `news`, `communities`, `personen`.
