# rpi-virtuell (reli-hub): Hinweise für Agenten

App und Prototyp liegen seit dem Umbau getrennt:

- **Die SvelteKit-App** an der Wurzel (`src/`, `static/`, `package.json`): SvelteKit 2, Svelte 5, Vite, applesauce, pnpm; `adapter-static` mit `fallback: 'index.html'`, `ssr = false`. Prüfungen: `pnpm test`, `pnpm check`, `pnpm lint`, `pnpm build`. Release: `scripts/release.sh`, `.ngit/release.yaml` (siehe `docs/betrieb.md`).
- **Der Prototyp** unter `prototyp/` (`index.html`, Nebenseiten, `*-lib.js`, `tests/` mit Deno). Er ist die Vorlage und bleibt unverändert. Prüfung: `cd prototyp && deno task test`; die Tests lesen auch `docs/` und `README.md`.
- `static/anmeldung.html` und `static/schluessel-lib.js` sind der Anmeldeweg zum Konto anlegen (ADR-0025). Sie laufen als Rahmen ohne Verbindung nach außen und werden nicht in Svelte überführt.
- `.woodpecker/*.yaml` und `app.yaml` nicht ändern: Wie ausgeliefert wird, entscheiden die Betreiber (`docs/betrieb.md`).
- **Rückmeldungen** aus der App (Fuß „Rückmeldung geben“, Fehlerseite „Fehler melden“) werden ngit-Issues mit `t in-app-report` (`src/lib/rueckmeldung/`).

## Remotes und Auslieferung

- `origin` (ngit, `nostr://laoc.xyz/relay.ngit.dev/reli-hub`) ist die Quelle: PRs und Issues dort. Dazu `rpi` (`git@git.rpi-virtuell.de:Comenius-Institut/hub.git`) und `github` (`git@github.com:rpi-virtuell/hub.git`); `main` geht auf alle drei. In einem frischen Klon fehlen `rpi` und `github`: mit `git remote add` anlegen.
- **Ein Push von `main` auf `rpi` liefert sofort aus** nach hub.rpi-virtuell.net (Woodpecker → Hetzner, Repo `Comenius-Institut/WebAppDeployment`). Der Server baut das `Containerfile` dieses Repos (Build mit pnpm, nur `build/`, Rückfall auf `index.html`). Was `pnpm install` braucht, kopiert es einzeln vor dem Rest (`package.json`, Lockfile, `pnpm-workspace.yaml`, `.npmrc`, `patches/`): Kommt dafür eine Datei dazu, gehört sie dort hinein. Vor dem Push `docker build -f Containerfile .` prüfen.
- `released` → relihub.net (rpivirt02, Apache, `rsync` ohne Build). Nicht vorrücken, bis das Skript dort baut (`docs/betrieb.md`, „Auslieferung“).

Verbindlich sind die Regeln in `docs/uebergabe-umbau.md`, Abschnitt 2, und der Entwurf `docs/superpowers/specs/2026-12-18-svelte-umbau-design.md`. Die Oberfläche ist deutsch, der frühere Name der Seite steht in keinem Text.

## Nostr: nur applesauce

Die Nostr-Schicht ist aus edufeed-app kopiert (Kopfvermerk in jeder Datei). Bei Fehlern dort nachsehen, ob edufeed-app sie schon behoben hat.

- **Nie `SimplePool` aus nostr-tools.** Abfragen laufen über `fetchEvents(relays, filters, { cache })` aus `$lib/loaders/base.js`.
- **Eine Ansicht, eine Abfrage:** `ladeAnsicht(name, filters)` aus `$lib/stores/datenstand.svelte.js` stellt alle Filter der Ansicht in einem `REQ`, fragt binnen 60 s nicht erneut und liefert den Datenstand („live“, „Stand vom …“, leer). Die Relays sperren einen Anschluss bei vielen schnellen Anfragen für etwa eine Stunde. Rückfall ist der IndexedDB-Zwischenspeicher, kein Schnappschuss (ADR-0024).
- **Loader, Modell, Komponente:** Loader füllen den `eventStore`, Modelle lesen nur aus ihm, Komponenten verbinden beides in einem `$effect` mit Aufräumen.
- **Store zuerst:** Zeigen, was der `eventStore` schon hat; Ladeanzeigen nur, solange nichts da ist.
- **Gelöschtes:** Listen über `eventStore.model(TimelineModel, …)`, nicht `eventStore.timeline(…)`, damit gelöschte Events herausfallen.
- **Schreiben** nur auf Klick des Knopfes, der die Aktion nennt. Kein Schlüsselmaterial in `localStorage`, `sessionStorage` oder IndexedDB (ADR-0021); signiert wird mit applesauce-signers (ADR-0025).

## Svelte 5

- Abos, Zeitgeber und andere interne Verweise in einfachem `let`, nicht in `$state` (sonst Endlosschleife im `$effect`).
- `$derived` ist rein: `toSorted`, nicht `sort`.
- Event-Listen in `$state.raw`, nicht `$state` (Proxies zerstören die Symbol-Eigenschaften von applesauce).
- Werte aus Tags sind fremde Eingaben: vor einem `{#each}` mit Schlüssel entdoppeln, sonst stürzt die Seite bei einem doppelten Tag ab.

## Gestaltung

Farben nur über die Variablen in `src/lib/styles/tokens.css`. Schrift immer in der dunklen Fassung (`--x-hub`, `--nx-<ding>`, `--ink`, `--muted`); die Farbe selbst trägt Flächen, Balken und Ränder. Dinge: `material`, `termine`, `news`, `communities`, `personen`.
