# Rückmeldung als ngit-Issue (kurzer Entwurf)

**Warum:** Wer die App testet, soll Fehler und Ideen direkt aus der Seite melden können; die Meldung landet als
NIP-34-Issue (kind 1621) im Repo `reli-hub`, wie in edufeed-app (`ReportIssueModal`, `helpers/issue-report.js`).

**Entschieden:** Nur angemeldet (mit Signer). Ohne Anmeldung öffnet der Knopf die Anmeldung.

## Ansätze

- **A. Nur angemeldet** (gewählt): Jede Meldung hat eine echte Absenderin, Rückfragen sind möglich.
- B. Ohne Anmeldung mit Einmalschlüssel: mehr Meldungen, aber anonym und spam-anfällig. Verworfen.
- C. Beides: verworfen mit B.

## Bau

- `$lib/rueckmeldung/issue.js`: reine Funktionen nach edufeed-app (Kopfvermerk). Repo-Koordinate
  `30617:1c5ff3ca…:reli-hub`, die fünf Maintainer und die vier Relays der Repo-Ankündigung als Konstanten.
  `issueVorlage({ betreff, text, art, kontext })` → kind 1621 mit `a`, `p` je Maintainer, `subject`,
  `t bug|feature`, `t in-app-report`. Kontext nur: Pfad (ohne Query und Hash), App-Version, User-Agent,
  bei Fehlerseite Status und Meldung. Nie Inhalte, Schlüssel oder Kontodaten.
- Senden über `senden(vorlage, ISSUE_RELAYS)`; danach Link auf gitworkshop.dev.
- `Rueckmeldung.svelte` auf `Dialog.svelte`: „Fehler / Idee“, Betreff, Text, Vorschau des Kontexts,
  Knopf „Rückmeldung senden“.
- Einstiege: Link „Rückmeldung geben“ im Fuß von `+layout.svelte`; neue `src/routes/+error.svelte` mit
  „Fehler melden“, vorausgefüllt.
- Test: vitest für `issueVorlage` (Tags, Pfad ohne Query/Hash).

## Nicht dabei

Render-Abstürze (`<svelte:boundary>`), Dubletten- oder Spam-Schutz, Änderungen am Prototyp.
