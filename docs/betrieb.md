# Betrieb: Build, Release, Auslieferung

Stand 18.12.2026. Diese Anleitung richtet sich an die technische Umsetzung. Seit dem Umbau ist die Seite eine SvelteKit-App mit Build; der frühere Prototyp liegt unter `prototyp/` und wird nicht mehr ausgeliefert.

## Wie der Code fließt

```
gitworkshop.dev (Nostr, reli-hub)  ──pusht main──▶  Forgejo Comenius-Institut/hub  ──Push auf main──▶  Woodpecker (deploy_vorschau.yaml)  ──▶  hub.rpi-virtuell.net
      Quelle, PRs, Issues                           Arbeitskopie, Issues im Projekt  ──Push auf released──▶  Woodpecker (deploy_released.yaml)  ──▶  relihub.net
```

- **Quelle** ist das Nostr-Repo `reli-hub` (nostr://laoc.xyz/reli-hub, Web: gitworkshop.dev). Änderungen kommen dort als Pull Request an und werden nach `main` gemergt.
- **Forgejo** `Comenius-Institut/hub` bekommt `main` nach jedem Merge gepusht. Hier liegt auch der Zweig `released`.
- Ein GitHub-Spiegel mit GitHub Pages war bis November 2026 der Weg zur Seite. Pages lieferte die Repo-Wurzel ohne Build aus; dort liegt keine Seite mehr. Für die App ist Pages nicht eingerichtet.

## Build

```bash
pnpm install
pnpm build
```

`pnpm build` schreibt die fertige Seite nach `build/`: statische Dateien, `index.html` als Startdatei, Skripte und Stile unter `_app/`. Die Seiten werden im Browser geroutet (`adapter-static` mit `fallback: 'index.html'`, `ssr = false`). Der Server muss deshalb jede Adresse, zu der keine Datei gehört, mit `build/index.html` beantworten. Ohne diesen Rückfall endet jeder direkte Aufruf einer Unterseite (`/termine`, `/personen/<npub>`) und jedes Neuladen dort mit 404.

Ausgeliefert wird nur der Inhalt von `build/`. `src/`, `docs/`, `prototyp/`, `node_modules/` und versteckte Dateien gehören nicht zur Seite.

## Release

Wie bei `kanban-editor`: ein Archiv je Version, über die ngit-Release-Pipeline veröffentlicht.

```bash
sh scripts/release.sh build 0.1.0   # pnpm build, packt build/ nach dist-release/reli-hub-0.1.0.tar.gz
sh scripts/release.sh smoke 0.1.0   # entpackt das Archiv und prüft index.html und _app/
ngit release publish 0.1.0 --tag v0.1.0 [--channel dev]
```

Die Version muss in `package.json` stehen. Das Archiv ist reproduzierbar (sortiert, ohne Besitzer und Zeitstempel). `.ngit/release.yaml` beschreibt das Release: Blossom-Server `blossom.edufeed.org`, signiert mit dem Projektschlüssel. Wer das Archiv ausliefert, entpackt es und richtet den Rückfall auf `index.html` ein (siehe Build).

## Auslieferung: vor dem Merge nach `main` klären

Die Woodpecker-Abläufe `.woodpecker/deploy_vorschau.yaml` (`main` → hub.rpi-virtuell.net) und `.woodpecker/deploy_released.yaml` (`released` → relihub.net) melden sich per SSH auf dem Zielserver an und führen dort ein Skript aus, das nur als Woodpecker-Secret vorliegt (`deploy_script`, `deploy_script_released`). Dieses Repo sieht das Skript nicht. `app.yaml` (`kind: static`, `subdomain: hub.rpi-virtuell.net`) wird von der Server-Seite gelesen.

**Vorschau (hub.rpi-virtuell.net):** Das Skript auf der Hetzner-VM (Repo `Comenius-Institut/WebAppDeployment`, `Hetzner/scripts/deploy-app.sh`) baut ein vorhandenes `Containerfile` des App-Repos statt des Templates `app-static`. Das `Containerfile` hier baut die App mit pnpm und liefert nur `build/` mit Rückfall auf `index.html` aus; `.dockerignore` hält `.git`, `node_modules` und den Prototyp heraus.

**relihub.net** (rpivirt02, `RpiVirt02/relihub.net/bin/deploy-app.sh`) spiegelt dagegen per `rsync` die Dateien von `released` ohne Build. Bevor `released` auf den neuen Stand vorrückt, muss dieses Skript bauen (oder das Release-Archiv holen) und den Apache-Rückfall auf `index.html` bekommen.

Bis zum Umbau lieferten beide Wege die Repo-Wurzel ohne Build aus. Dort liegt jetzt keine `index.html` mehr. **Ob das Skript baut und `build/` mit Rückfall auf `index.html` ausliefert, ist offen und muss mit den Betreibern von hub.rpi-virtuell.net geklärt sein, bevor dieser Stand nach `main` geht.** Sonst ist die Vorschau nach dem Merge leer. Möglich sind: das Skript baut selbst (`pnpm install && pnpm build`) und liefert `build/` aus, oder es holt das Release-Archiv. `.woodpecker/*.yaml` und `app.yaml` bleiben bis zu dieser Entscheidung unverändert.

## Freigabe nach relihub.net (Zweig `released`)

`main` ist die tägliche Vorschau unter `https://hub.rpi-virtuell.net`. Was auf `released` liegt, wird unter `https://relihub.net` ausgeliefert. Zugangsdaten stehen nur in den Woodpecker-Secrets des Repos (für `released` mit der Endung `_released`), nie im Repo.

`released` wird nur aus `main` aktualisiert, nie direkt committet und nur mit `--ff-only` gemergt:

```bash
cd ~/repositories/reli-hub && git fetch forgejo && git checkout released && git merge --ff-only forgejo/main && git push forgejo released
```

Der Push auf Forgejo startet den Woodpecker-Lauf. Schlägt `--ff-only` fehl, hat `released` einen eigenen Commit bekommen: nicht mergen, sondern klären, woher er stammt.

**`app.yaml` gilt nur für `main`.** Die Auslieferung nach relihub.net liest diese Datei nicht. Sie ist auf beiden Zweigen gleich; auf `released` nicht ändern.

Das Zertifikat kommt von Let's Encrypt und wird automatisch erneuert. `www.relihub.net` und `http://` leiten auf `https://relihub.net` um.

## Laufender Betrieb

Nach jedem Merge auf gitworkshop wird `main` nach Forgejo gepusht. Befehl im Klon des Nostr-Repos:

```bash
cd ~/repositories/reli-hub && git fetch origin && git checkout main && git merge --ff-only origin/main && git push forgejo main
```

Dabei ist `forgejo` ein zweites Remote: `git remote add forgejo git@git.rpi-virtuell.de:Comenius-Institut/hub.git`. Nie direkt auf Forgejo oder GitHub committen. Issues zur Seite werden auf gitworkshop geführt; Forgejo-Issues gehören zur Projektarbeit.

Ein Schnappschuss ist nicht mehr zu erneuern: Den Rückfall ohne Relay trägt der Zwischenspeicher im Browser ([ADR-0024](adr/0024-zwischenspeicher-statt-schnappschuss.md)).

## Wenn etwas nicht geht

- **Unterseite zeigt 404, Startseite geht:** Der Rückfall auf `index.html` fehlt im Server.
- **Alter Stand sichtbar:** Woodpecker-Lauf prüfen (grün? welcher Commit?) und mit `git log -1 forgejo/main` oder `forgejo/released` vergleichen. Sonst ein alter Stand im Browser-Cache (Strg + F5).
- **Zertifikatsfehler oder fremde Seite:** Alle Nameserver der Domain müssen auf den Zielserver zeigen (`dig +short relihub.net @<nameserver>`).
- **Woodpecker-Lauf rot:** Details zur Fehlersuche stehen in der internen Betriebsdoku (nicht im Repo).
- **Seite zeigt leere Ansichten mit „Stand vom …“:** Die Relays antworten nicht oder haben den Anschluss gesperrt (etwa eine Stunde nach vielen schnellen Anfragen). Warten, nicht wiederholt neu laden.
