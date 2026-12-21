# Rückmeldung als ngit-Issue: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Angemeldete melden Fehler und Ideen aus der App; die Meldung wird ein NIP-34-Issue (kind 1621) im Repo `reli-hub`.

**Architecture:** Reine Bausteine in `$lib/rueckmeldung/issue.js` (nach edufeed-app `helpers/issue-report.js`), gesendet über das vorhandene `senden(vorlage, relays)`. Ein Formular auf `FormDialog`, geöffnet aus dem Fuß und aus einer neuen Fehlerseite.

**Tech Stack:** SvelteKit, Svelte 5, nostr-tools `nip19`, vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-rueckmeldung-design.md`

## Global Constraints

- Nur mit Signer senden; ohne Anmeldung öffnet der Einstieg `anmeldeDialog.offen = true`.
- Gesendet wird nur auf Klick von „Rückmeldung senden“.
- Kontext nur: Pfad ohne Query und Hash, App-Version (`version` aus `$app/environment`), User-Agent, auf der Fehlerseite Status und Meldung. Nie Inhalte, Schlüssel, Kontodaten, nie `?c=`.
- Oberfläche deutsch; Farben nur über `tokens.css`.
- Prototyp unverändert; `.woodpecker/`, `app.yaml` unverändert.

## Review Focus

- Pfad mit `?c=…#…`: Im Issue steht nur der Pfad (Test in Task 1).
- Leerer oder nur aus Leerzeichen bestehender Betreff: keine Vorlage, Knopf gesperrt (Test in Task 1).
- Kein Relay nimmt an (`ok === 0`): Meldung „Keines der Relays hat die Rückmeldung angenommen.“, Eingaben bleiben.
- Signieren abgebrochen: Fehlermeldung aus `senden` erscheint im Formular, Dialog bleibt offen.
- Fehlerseite ohne `page.error.message`: nur Status in der Vorausfüllung.

---

### Task 1: Issue-Bausteine

**Files:**
- Create: `src/lib/rueckmeldung/issue.js`
- Test: `src/lib/rueckmeldung/__tests__/issue.test.js`

**Interfaces:**
- Produces:
  - `REPO = { koordinate: '30617:1c5ff3caacd842c01dca8f378231b16617516d214da75c7aeabbe9e1efe9c0f6:reli-hub', relays: string[], maintainer: string[] }` (Werte aus der Repo-Ankündigung von laoc, kind 30617 `d=reli-hub`: relays `wss://relay.ngit.dev`, `wss://gitnostr.com`, `wss://ngit.danconwaydev.com`, `wss://groups.edufeed.org`; maintainers `1c5ff3caacd842c01dca8f378231b16617516d214da75c7aeabbe9e1efe9c0f6`, `1bf3806bd3f0af9f17a2afbc2478f5cbc4b0336db2dfb20984efbe9dfbbd0b47`, `4fa5d1c413e2b45e10d40bf3562ab701a5331206e359c90baae0e99bfd6c6e41`, `3c35fc4a95a306b4ca418d678d03c91376a759d4078043436d11095efa5a25c9`, `f0a250fda57445e71fca119fdd6179ac3d915f043bb4594856e79a733145a00f`).
  - `kontextAus({ pfad, version?, userAgent?, fehler? }) => string` — Markdown-Liste; `pfad` wird an `?`/`#` abgeschnitten; `fehler` ist ein Text (Status und Meldung).
  - `issueVorlage({ betreff, text, art: 'fehler'|'idee', kontext: string }) => { kind: 1621, content, tags }`; wirft bei leerem Betreff.
  - `issueLink(ev: { id, pubkey }) => string` — `https://gitworkshop.dev/<nevent mit relays[0]>`.

- [ ] **Step 1: Failing test** `issue.test.js`:
  - `issueVorlage({ betreff: ' Knopf hängt ', text: 'x', art: 'fehler', kontext: '- Pfad: `/a`' })`: `kind === 1621`; Tags enthalten `['a', REPO.koordinate, REPO.relays[0]]`, je Maintainer `['p', pk, REPO.relays[0]]`, `['subject', 'Knopf hängt']`, `['t', 'bug']`, `['t', 'in-app-report']`; `content === 'x\n\n---\n- Pfad: `/a`'`.
  - `art: 'idee'` → `['t', 'feature']`.
  - `issueVorlage({ betreff: '  ', … })` wirft.
  - `kontextAus({ pfad: '/material?c=abc#x', version: '1', userAgent: 'UA' })` enthält `` `/material` `` und nicht `c=abc`, `#x`.
  - `kontextAus({ pfad: '/', fehler: '404 Not Found' })` enthält `404 Not Found`.
  - `issueLink({ id: '0'.repeat(64), pubkey: '1'.repeat(64) })` beginnt mit `https://gitworkshop.dev/nevent1`.
- [ ] **Step 2:** `pnpm vitest run src/lib/rueckmeldung` → FAIL (Modul fehlt).
- [ ] **Step 3:** Implementieren, Kopfvermerk „nach edufeed-app src/lib/helpers/issue-report.js“.
- [ ] **Step 4:** `pnpm vitest run src/lib/rueckmeldung` → PASS.
- [ ] **Step 5:** Commit `Rückmeldung: Bausteine für das ngit-Issue`.

### Task 2: Formular und Einstiege

**Files:**
- Create: `src/lib/rueckmeldung/Rueckmeldung.svelte`
- Create: `src/lib/rueckmeldung/dialog.svelte.js` — `export const rueckmeldung = $state({ offen: false, fehler: '' })`
- Create: `src/routes/+error.svelte`
- Modify: `src/routes/+layout.svelte` (Fuß, Formular einhängen)
- Modify: `src/lib/teilen/FormDialog.svelte` (JSDoc `ding` um `''` erweitern)

**Interfaces:**
- Consumes: Task 1; `senden(vorlage, relays)` aus `$lib/stores/senden.js` (`{ ok, von, ev }`, wirft deutsch); `ich()`; `anmeldeDialog`.
- Produces: `rueckmeldung.offen`/`rueckmeldung.fehler` zum Öffnen von überall.

- [ ] **Step 1:** `Rueckmeldung.svelte` auf `FormDialog` (`titel="Rückmeldung geben"`, `ding=""`): Radio „Fehler“/„Idee“, Feld „Betreff *“, Textfeld „Was ist passiert, was wünschst du dir? *“, Vorschau „Angehängt wird:“ mit `kontextAus({ pfad: page.url.pathname, version, userAgent: navigator.userAgent, fehler: rueckmeldung.fehler })`, festgehalten beim Öffnen. Hinweis „Die Rückmeldung ist öffentlich und mit deinem Konto unterschrieben.“ Knopf „Rückmeldung senden“ gesperrt, solange Betreff oder Text leer oder `laeuft`. Ergebnis: `ok > 0` → „Danke! Deine Rückmeldung ist angekommen.“ mit Link `issueLink(ev)` („Im Repo ansehen ›“); `ok === 0` → „Keines der Relays hat die Rückmeldung angenommen.“; Fehler → `e.message`. Muster wie `BeitragFormular.svelte` (`laeuft`, `meldung`, `geaendert`).
- [ ] **Step 2:** `+layout.svelte`: im Fuß Knopf-Link „Rückmeldung geben“ → angemeldet mit Signer `rueckmeldung.fehler = ''; rueckmeldung.offen = true`, sonst `anmeldeDialog.offen = true`. `{#if rueckmeldung.offen}<Rueckmeldung bind:offen={rueckmeldung.offen} />{/if}`.
- [ ] **Step 3:** `+error.svelte`: Überschrift mit `page.status`, `page.error?.message`, Link zur Startseite, Knopf „Fehler melden“ (wie Step 2, mit `fehler = [page.status, page.error?.message].filter(Boolean).join(' ')`).
- [ ] **Step 4:** `pnpm test && pnpm check && pnpm lint && pnpm build` → alles grün.
- [ ] **Step 5:** Im Browser (`pnpm dev`): unbekannte Route zeigt die Fehlerseite; ohne Anmeldung öffnet „Rückmeldung geben“ die Anmeldung; angemeldet öffnet sich das Formular mit Kontext-Vorschau. Nicht absenden (wäre ein echtes öffentliches Issue), außer laoc will es.
- [ ] **Step 6:** Commit `Rückmeldung: Formular im Fuß und auf der Fehlerseite`.
