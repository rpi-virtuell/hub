# Umbau Phase 1 (Gerüst) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine lauffähige, leere SvelteKit-App neben dem Prototyp: Werkzeuge, Gestaltungsvariablen, die aus edufeed-app kopierte Nostr-Schicht mit Datenstand je Ansicht, Kopfzeile, alle neuen Adressen als Gerüst, Weiterleitung der alten Rauten-Adressen und ein Release-Archiv.

**Architecture:** SvelteKit 2 mit `adapter-static` und Rückfall auf `index.html` (Routing im Browser, `ssr = false`). Ein gemeinsamer applesauce-EventStore mit IDB-Zwischenspeicher; Ansichten laden über genau einen Helfer `ladeAnsicht`, der den Datenstand („live“ / „Stand vom …“ / „leer“) mitliefert. Der Prototyp bleibt in Phase 1 unverändert an der Wurzel liegen, damit die heutige Auslieferung weiterläuft.

**Tech Stack:** pnpm 10, Node 22, SvelteKit 2, Svelte 5 (Runes), Vite 7, JavaScript mit JSDoc und `svelte-check`, applesauce v7 (core, relay, loaders, common), nostr-tools 2, nostr-idb 6 (mit edufeeds Patch), rxjs 7, Vitest 4, Prettier, ESLint, fontsource.

**Spec:** `docs/superpowers/specs/2026-12-18-svelte-umbau-design.md` (dazu verbindlich: `docs/uebergabe-umbau.md`, Abschnitt 2)

## Abweichungen vom Spec (mit Grund)

- **Der Prototyp zieht erst in Phase 5 nach `prototyp/`.** Die Woodpecker-Auslieferung liefert die Repo-Wurzel aus; ein Verschieben in Phase 1 nähme hub.rpi-virtuell.net bis Phase 5 vom Netz. SvelteKit nutzt `src/app.html`, nicht die `index.html` an der Wurzel, beide stören sich nicht.
- **Leiste und Blume am Rand kommen in Phase 2**, zusammen mit Startseite und Orten. Ihre Einträge zeigen heute auf Nachbauten, die nicht übernommen werden (Übergabe, Abschnitt 10); was dort stattdessen steht, entscheidet sich erst mit den Orten.

## Global Constraints

- Nostr nur über applesauce; nie `SimplePool` aus nostr-tools.
- Lese-Relays genau: `wss://relay.edufeed.org`, `wss://relay-rpi.edufeed.org`, `wss://amb-relay.edufeed.org`.
- Eine Ansicht stellt **eine** Abfrage mit allen ihren Filtern; ein Wechsel der Ansicht und zurück löst keine neue Abfrage aus, solange die vorige jünger als 60 s ist (Wert `RETRY_MS` aus `docs/daten.md`).
- Kein `localStorage`/`sessionStorage`/IndexedDB mit Schlüsselmaterial (ADR-0021).
- Der frühere Name der Seite (`ReliHub`, Groß-/Kleinschreibung beachten) steht in keinem Text der App. Technische Kennungen `reli-hub`, `relihub-*`, `relihub:*` sind erlaubt.
- Kein Link zum Ansehen auf eine andere Instanz; nur „Zur Quelle“ (Regel 2 der Übergabe).
- Schriftfarbe nur in den dunklen Fassungen (`--x-hub`, `--nx-*`, `--ink`, `--muted`), Kontrast mindestens 4,5:1 auf `--paper`, `--card` und der eigenen hellen Fläche.
- Oberfläche deutsch, Umlaute im Text, kein i18n-Gerüst.
- Jede aus edufeed-app kopierte Datei beginnt mit `// Aus edufeed-app <Pfad> (Stand <Commit>), gekürzt für rpi-virtuell.`
- Keine Attribution-Trailer in Commits.

## Review Focus

1. **Relay-Sperre durch schnelles Hin und Her:** Wer zwischen zwei Ansichten mehrfach wechselt oder neu lädt, darf binnen 60 s kein zweites `REQ` derselben Ansicht senden. Test in Task 3 (`ladeAnsicht fragt binnen RETRY_MS nicht erneut`).
2. **Alle Relays tot oder gesperrt:** Die Ansicht endet nicht im Dauer-Laden, sondern zeigt Zwischenspeicher mit „Stand vom …“ oder „leer“. Test in Task 3 (`ohne Antwort und ohne Zwischenspeicher: leer`).
3. **Alte Links mit fremden oder kaputten Parametern** (`#person?p=kein-npub`, `#material?d=` ohne `p`, unbekannte Raute): keine Ausnahme, sondern Weiterleitung auf die Liste bzw. Startseite. Test in Task 4.
4. **Privates Fenster / IndexedDB gesperrt:** Die App läuft ohne Zwischenspeicher weiter. Test in Task 3 (`cacheRequest ohne IndexedDB liefert []`).
5. **Vitest greift die Deno-Tests des Prototyps** (`tests/*.test.ts` importieren `jsr:`): `pnpm test` muss nur `src/**` sammeln. Prüfung in Task 1, Schritt „Tests laufen“.

---

### Task 1: Werkzeuge und leere App

**Files:**
- Create: `package.json`, `pnpm-lock.yaml`, `.npmrc`, `.nvmrc` (`v22.16.0`), `svelte.config.js`, `vite.config.js`, `jsconfig.json`, `.prettierrc`, `.prettierignore`, `eslint.config.js`, `src/app.html`, `src/routes/+layout.js`, `src/routes/+layout.svelte`, `src/routes/+page.svelte`, `src/lib/__tests__/gerüst.test.js`
- Create: `.gitignore` ( `node_modules`, `.svelte-kit`, `build`, `dist-release`)

**Interfaces:**
- Produces: `pnpm dev`, `pnpm build` (→ `build/`), `pnpm check`, `pnpm test`, `pnpm lint`.

- [ ] **Step 1: `package.json`** mit `"name": "reli-hub"`, `"version": "0.1.0"`, `"type": "module"`, `"license": "CC-BY-4.0"`, `"packageManager": "pnpm@10.28.0"`, Skripten `dev`, `build`, `preview`, `check` (`svelte-kit sync && svelte-check --tsconfig ./jsconfig.json`), `test` (`vitest run`), `lint` (`prettier --check . && eslint .`), `format`. Abhängigkeiten in den Versionen aus `/home/laoc/coding/edufeed/edufeed-app/package.json`: `@sveltejs/kit`, `@sveltejs/adapter-static`, `@sveltejs/vite-plugin-svelte`, `svelte`, `svelte-check`, `vite`, `vitest`, `jsdom`, `@testing-library/svelte`, `fake-indexeddb`, `prettier`, `prettier-plugin-svelte`, `eslint`, `eslint-plugin-svelte`, `@eslint/js`, `eslint-config-prettier`, `globals`, `typescript`, `applesauce-core`, `applesauce-relay`, `applesauce-loaders`, `applesauce-common`, `nostr-tools`, `nostr-idb`, `nostr-wasm`, `rxjs`. `pnpm.patchedDependencies` übernimmt `nostr-idb@6.2.0` mit `patches/nostr-idb@6.2.0.patch` (Datei aus edufeed-app kopieren).
- [ ] **Step 2: `svelte.config.js`**: `adapter-static` mit `fallback: 'index.html'`; `src/routes/+layout.js` exportiert `ssr = false`, `prerender = false`.
- [ ] **Step 3: `vite.config.js`**: Vitest `include: ['src/**/*.test.{js,svelte.js}']`, `environment: 'jsdom'`.
- [ ] **Step 4: Rauchtest** `src/lib/__tests__/gerüst.test.js`: importiert `svelte.config.js` und prüft, dass `config.kit.adapter` gesetzt ist. Run: `pnpm install && pnpm test` → Expected: 1 Datei, PASS; **keine** Datei aus `tests/` gesammelt.
- [ ] **Step 5: Bauen und prüfen.** Run: `pnpm check && pnpm build && ls build/index.html` → Expected: 0 Fehler, Datei vorhanden. `deno task test` (Prototyp) läuft weiter grün.
- [ ] **Step 6: Commit** `git add -A && git commit -m "Gerüst der SvelteKit-App neben dem Prototyp"`

### Task 2: Gestaltungsvariablen und Schriften

**Files:**
- Create: `src/lib/styles/tokens.css`, `src/lib/styles/basis.css`, `src/lib/__tests__/tokens.test.js`
- Modify: `src/routes/+layout.svelte` (importiert beide CSS-Dateien und die Schriften), `package.json` (`@fontsource/space-grotesk`, `@fontsource/barlow`, `@fontsource/barlow-condensed`)

**Interfaces:**
- Produces: CSS-Variablen `--c-hub`, `--x-hub`, `--t-hub`, `--n-<ding>`, `--nx-<ding>`, `--nt-<ding>` für `ding ∈ {material, termine, news, communities, personen}`, `--ink`, `--muted`, `--line`, `--paper`, `--card`, `--lic-*`; Schriftvariablen `--font-titel` (Space Grotesk), `--font-text` (Barlow), `--font-schmal` (Barlow Condensed).

- [ ] **Step 1: Test schreiben** `tokens.test.js` liest `tokens.css` als Text (`fs.readFileSync`) und prüft:
  - `--c-hub:#0073AA`, `--x-hub:#005A87`, `--t-hub:#E3F1F8`;
  - die fünf Dinge in den Werten aus `index.html` Zeilen 18–20, mit Umbenennung `gespraeche → communities`, `menschen → personen` (z. B. `--n-communities:#B549F0`, `--nx-personen:#8F330B`);
  - je Ding: `contrast(--nx-<ding>, --paper|--card|--nt-<ding>) >= 4.5` und `contrast(--x-hub, --paper|--card|--t-hub) >= 4.5`;
  - kein Name `gespraeche`, `menschen`, `finden`, `erstellen`, `kooperieren`, `veroeffentlichen` in der Datei.
  Die Kontrastfunktion aus `tests/helfer.ts:17-30` nach `src/lib/helpers/kontrast.js` übertragen (`export function contrast(a, b): number`).
- [ ] **Step 2: Run** `pnpm test tokens` → FAIL (Datei fehlt).
- [ ] **Step 3: `tokens.css` und `basis.css` schreiben.** `tokens.css`: nur `:root` mit den Variablen oben, Werte aus `index.html:13-39` ohne die Nachbau-Paletten (`--mp*`, `--rv*`, `--fo-*`, `--pe-*`, `--ka-*`, `--oz-*`) und ohne `--relihub-*`. `basis.css`: Grundsatz für `body` (Hintergrund `--paper`, Schrift `--font-text`, Farbe `--ink`), Überschriften in `--font-titel`; Schriftgewichte nur 400/500/600/700 importieren.
- [ ] **Step 4: Run** `pnpm test tokens` → PASS.
- [ ] **Step 5: Commit** `"Gestaltungsvariablen und Schriften aus dem Prototyp"`

### Task 3: Nostr-Schicht und Datenstand

**Files:**
- Create (kopiert, gekürzt): `src/lib/stores/nostr-infrastructure.svelte.js`, `src/lib/helpers/latest-delete-manager.js`, `src/lib/stores/event-cache.svelte.js`, `src/lib/loaders/base.js`, `src/lib/helpers/unique.js`
- Create (neu): `CLAUDE.md` (Regeln aus edufeed-apps `CLAUDE.md`, Abschnitte 1–4 und „Svelte 5 Critical Patterns“, gekürzt auf das hier Kopierte, dazu Verweis auf `docs/uebergabe-umbau.md` Abschnitt 2), `src/lib/config/relays.js`, `src/lib/stores/datenstand.svelte.js`, `src/lib/loaders/__tests__/base.test.js`, `src/lib/stores/__tests__/datenstand.test.js`, `src/lib/stores/__tests__/event-cache.test.js`

**Interfaces:**
- Consumes: nichts aus früheren Tasks außer der Werkzeugkette.
- Produces:
  - `config/relays.js`: `export const RELAYS: string[]` (die drei Lese-Relays), `export const GRUPPEN_RELAY = 'wss://groups.edufeed.org'`, `export const RETRY_MS = 60_000`.
  - `nostr-infrastructure.svelte.js`: `eventStore`, `pool` (wie edufeed, **ohne** `relayLiveness`).
  - `event-cache.svelte.js`: `cacheRequest(filters): Promise<Event[]>`, `dbReady: Promise<void>`; zwischengespeicherte Arten `0, 3, 5, 10222, 30000, 30004, 30023, 30142, 31922, 31923, 31925, 1985`. **Ohne** `withoutChannelMeetings`/`isChannelMeeting` (Termine werden nicht ausgefiltert, Regel 4).
  - `loaders/base.js`: `timedPool(relays, filters, { onError })`, `fetchEvents(relays, filters, { cache })`, `addressLoader`, `eventLoader`, `fetchDeletionsOf(targets)`. Entfernt: `relay-liveness`, `answerAuthRequired`, `createRevalidatingCacheRequest`, Hintergrund-Logik (`background`, `whenForegroundIdle`), `fetchOutbox`, `syncEvents`, `countEvents`. `addressLoader`/`eventLoader` nutzen `RELAYS` als Lookup.
  - `datenstand.svelte.js`: `ladeAnsicht(name: string, filters: Filter[], { relays = RELAYS } = {}): { stand: { art: 'laedt'|'live'|'zwischenspeicher'|'leer', seit?: number }, start(): () => void }`. `start()` stellt die Abfrage über `fetchEvents(relays, filters, { cache: true })` und gibt die Abmeldung zurück. Regeln: Bei Abschluss ohne Fehler → `live`, Zeitpunkt in `localStorage` unter `relihub:stand:<name>`. Bei Fehler/Zeitgrenze und Events aus dem Zwischenspeicher → `zwischenspeicher` mit `seit` aus `relihub:stand:<name>`. Sonst `leer`. Ein zweites `start()` desselben `name` binnen `RETRY_MS` nach dem letzten Abschluss stellt **keine** Abfrage. Die Events liest die Ansicht wie in edufeed über ein Modell aus dem `eventStore`, nicht aus `ladeAnsicht`.

- [ ] **Step 1: Dateien kopieren** aus `/home/laoc/coding/edufeed/edufeed-app/src/lib/` (Pfade wie oben), Kopfvermerk mit `git -C /home/laoc/coding/edufeed/edufeed-app rev-parse --short HEAD`, dann auf die Exporte oben kürzen. Run: `pnpm check` → 0 Fehler.
- [ ] **Step 2: Tests schreiben.**
  - `base.test.js` mit gemocktem `pool.request`: `fetchEvents sendet alle Filter in einem Aufruf an RELAYS` (ein Aufruf, `filters.length === 2`); `fetchEvents endet sauber, wenn alle Relays scheitern` (Observable `complete`, kein `error`).
  - `event-cache.test.js`: `cacheRequest ohne IndexedDB liefert []` (Modul mit `indexedDB` undefiniert importieren); `Termine werden nicht ausgefiltert` (31923 mit `h`-Tag landet im Zwischenspeicher und kommt zurück; mit `fake-indexeddb`).
  - `datenstand.test.js` mit gemocktem `fetchEvents`: `antworten die Relays: live und Zeitpunkt gemerkt`; `ohne Antwort, mit Zwischenspeicher: zwischenspeicher mit seit`; `ohne Antwort und ohne Zwischenspeicher: leer`; `ladeAnsicht fragt binnen RETRY_MS nicht erneut` (zwei `start()` mit Fake-Timern 30 s auseinander → ein `fetchEvents`-Aufruf; nach 61 s → zwei).
- [ ] **Step 3: Run** `pnpm test` → die neuen Tests FAIL, solange `datenstand.svelte.js` fehlt.
- [ ] **Step 4: `datenstand.svelte.js` und `config/relays.js` schreiben.** `timedPool` bekommt `onError`, das `ladeAnsicht` nutzt, um „Zeitgrenze/Fehler“ von „Antwort“ zu unterscheiden.
- [ ] **Step 5: Run** `pnpm test && pnpm check` → PASS, 0 Fehler.
- [ ] **Step 6: Commit** `"Nostr-Schicht aus edufeed-app, Datenstand je Ansicht"`

### Task 4: Kopf, Adressen und Weiterleitung

**Files:**
- Create: `src/lib/components/Kopf.svelte`, `src/lib/components/Datenstand.svelte`, `src/lib/navigation/alte-adressen.js`, `src/lib/navigation/__tests__/alte-adressen.test.js`, Routen-Gerüst: `src/routes/suche/+page.svelte`, `material/+page.svelte`, `material/[naddr]/+page.svelte`, `termine/+page.svelte`, `termine/[naddr]/+page.svelte`, `news/+page.svelte`, `news/[naddr]/+page.svelte`, `communities/+page.svelte`, `communities/[npub]/+page.svelte`, `personen/+page.svelte`, `personen/[npub]/+page.svelte`, `personen/[npub]/kontakt/+page.svelte`, `aktivitaeten/+page.svelte`, `ich/+page.svelte`, `ich/sammlung/+page.svelte`, `orte/[kennung]/+page.svelte`, `eigene-instanz/+page.svelte`, `src/lib/__tests__/regeln.test.js`
- Modify: `src/routes/+layout.svelte`

**Interfaces:**
- Consumes: `ladeAnsicht` (Task 3) für `Datenstand.svelte`.
- Produces:
  - `neueAdresse(hash: string): string | null` in `alte-adressen.js` (Eingabe `location.hash` inkl. `#`, Ausgabe Pfad mit Suchteil oder `null` ohne Raute).
  - `Kopf.svelte`: Marke „rpi-virtuell“ mit Unterzeile „offen · vernetzt · digital“ (Link `/`), rechts „Mein Profil“ (`/ich`) und Knopf „Anmelden“ (in Phase 1 Link auf `/ich`). Zeichen: `logo/` ist noch offen (Übergabe 11), in Phase 1 die Blume aus `logo/` wie im Prototyp.
  - `Datenstand.svelte`: Prop `stand` aus `ladeAnsicht`; zeigt „live“, „Stand vom <TT.MM.JJJJ>“ oder „Keine Daten erreichbar“.

- [ ] **Step 1: Test schreiben** `alte-adressen.test.js`, Fälle exakt nach Spec 6.4:
  - `#start` → `/`; `#oekosystem?q=Advent` → `/suche?q=Advent`; `#oekosystem?q=x&wahl=y` → `/suche?q=x&wahl=y`
  - `#material` → `/material`; `#material?d=<d>&p=<hex64>` → `/material/<naddr kind 30142>`; `#material?d=abc` (ohne `p`) → `/material`
  - `#finden/fortbildungen` → `/termine`; `#termin?a=31923:<hex64>:<d>` → `/termine/<naddr>`
  - `#news` → `/news`; `#news?b=<hex64>:<d>` → `/news/<naddr kind 30023>`
  - `#communities` → `/communities`; `#community?c=<npub>` → `/communities/<npub>`
  - `#kooperieren/personen` → `/personen`; `#person?p=<npub>` → `/personen/<npub>`; `#person?p=kein-npub` → `/personen`; `#kooperieren/personen?kontakt=1&an=<npub>` → `/personen/<npub>/kontakt`
  - `#mitmachen?c=<npub>` → `/aktivitaeten?c=<npub>`; `#profil` → `/ich`; `#finden/sammlung` → `/ich/sammlung`; `#ort?o=relilab&w=2` → `/orte/relilab?w=2`; `#eigene-instanz` → `/eigene-instanz`
  - `#materialpool`, `#relidesk`, `#oercommunity`, `#unbekannt` → `/`; `''` → `null`
  - Werte mit `<script>` werden kodiert, nie roh übernommen.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: `neueAdresse` schreiben**, naddr/npub über `nostr-tools/nip19` (`naddrEncode`, `decode` zur Prüfung).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Layout und Routen.** `+layout.svelte` ruft beim ersten Laden `neueAdresse(location.hash)` und bei Treffer `goto(ziel, { replaceState: true })`; rendert `Kopf` und `<main>`. Ein `?c=<npub>` (Zuschnitt) bleibt beim Weiterleiten erhalten. Jede Route zeigt nur Überschrift und den Satz „Diese Ansicht entsteht gerade.“ – keine Beispielinhalte (Regel 1).
- [ ] **Step 6: Regeltest** `regeln.test.js` liest alle Dateien unter `src/` als Text und prüft: kein `ReliHub`; kein `SimplePool`; kein `localStorage`/`sessionStorage`-Zugriff außer in `datenstand.svelte.js`; keine `href="http` außer in Elementen mit dem Text „Zur Quelle“.
- [ ] **Step 7: Run** `pnpm test && pnpm check && pnpm build` → PASS. `pnpm preview`, im Browser `/#person?p=<gültiger npub>` öffnen → landet auf `/personen/<npub>`.
- [ ] **Step 8: Commit** `"Kopf, neue Adressen, Weiterleitung der alten"`

### Task 5: Release-Archiv

**Files:**
- Create: `.ngit/release.yaml`, `scripts/release.sh`

**Interfaces:**
- Produces: `sh scripts/release.sh build <version>` → `dist-release/reli-hub-<version>.tar.gz`; `sh scripts/release.sh smoke <version>`.

- [ ] **Step 1: `scripts/release.sh`** nach `/home/laoc/coding/edufeed/kanban-editor/scripts/release.sh`, Dateiname `reli-hub-$version.tar.gz`, ohne die `config*.json`-Teile (die App hat keine Laufzeit-Konfiguration).
- [ ] **Step 2: `.ngit/release.yaml`** nach kanban-editor: `application: reli-hub`, `name: reli-hub`, `license: CC-BY-4.0`, `pubkey: 28d7ca9cba0e40f59843cd1cd507c1a912919769f4495a0f38df2b0ab0238bc4`, `repository:` die URL aus `git remote get-url origin`, `blossom_servers: [https://blossom.edufeed.org]`, Asset `dist-release/reli-hub-{version}.tar.gz`, Kommentar: mit Rückfall auf `index.html` ausliefern.
- [ ] **Step 3: Run** `sh scripts/release.sh build 0.1.0 && sh scripts/release.sh smoke 0.1.0` → „smoke test passed“. Nicht veröffentlichen.
- [ ] **Step 4: Commit** `"Release-Archiv für die ngit-Pipeline"`

---

## Phasen 2–5 (Umriss, je eigener Plan)

- **Phase 2 – Lesen:** Startseite mit Suche und Blume, Blume am Rand, Leiste/Stiel der Orte, `/suche`, `/material` (Rahmen) und `/material/<naddr>`, `/termine` (+ Detail), `/news` (+ Detail), `/communities` (+ Raum), `/personen` (+ Profil, Band „Gerade im Gespräch“ mit einer Abfrage an das Gruppen-Relay), `/aktivitaeten` (die eine dauerhafte Subscription), `/orte`, Zuschnitt `?c=`. Karten, `Knopf`, `Dialog`. Vorlage: Verbraucher in `docs/daten.md`. Domänen-Loader aus edufeed-app (Kalender, AMB, Beiträge, Communities, Labels), `useProfileMap`, `useContentDeletions`.
- **Phase 3 – Anmelden und einfache Aktionen:** applesauce-accounts ohne Persistenz, Anmeldedialog (Erweiterung, Schlüssel im Speicher, Bunker, nur ansehen), `anmeldung.html` nach `static/` **kopieren** (Original bleibt bis Phase 5 für den Prototyp), `/ich`, Sammlung, Folgen (mit Rückfrage), Beitreten, Zusagen, Gefällt mir, Profil bearbeiten; Listen-Regel.
- **Phase 4 – Formulare:** Termin, Material, Beitrag; `CommunityShare`; Schreiben auch an Community-Relays.
- **Phase 5 – Umschalten:** Prototyp nach `prototyp/` (mit Deno-Tests), Woodpecker und `app.yaml` durch die ngit-Pipeline ersetzen, ADRs (Zwischenspeicher, Signer-Bibliothek), `daten.md`, `betrieb.md`, README nachziehen, `tools/schnappschuss.ts` entfernen.
