# Konzept: Blüten, Wege und Nachbarn einer Community als Event

Stand: 27.11.2026 · Status: Vorschlag, nicht gebaut · Bezug: ADR-0009 (Zuschnitt), ADR-0016 (einstellbare Blume), ADR-0018 (Wege und Ranken)

## Worum es geht

Heute stehen drei Dinge im Code des Hubs, die eigentlich jeder Community selbst gehören:

- ihre **Wörter** an den Blättern (`BLUMEN`), etwa „Werkstatt eintragen“ statt „Termin eintragen“,
- ihre **Wege** (`OEKO_ORTE[].wege`), also wohin „Termine finden“ bei ihr führt,
- ihr **Eintrag als Ort**: Name, Farbe, Webseite, ob die Seite sich einbetten lässt.

Wer etwas ändern will, braucht einen Commit im Hub. Das widerspricht dem Bild vom Hub als Geflecht ohne Mitte: Die Mitte entscheidet, wie die Ränder heißen. Das Konzept legt diese Angaben unter den Schlüssel der Community. Der Hub liest sie und wendet sie an, so wie er heute schon Profil (`kind:0`) und Community-Definition (`kind:10222`) liest.

## Leitgedanken

1. **Die Community packt ihren Werkzeugkoffer selbst.** Was in ihrem Event steht, gilt. Was fehlt, füllt der Hub mit seiner Voreinstellung.
2. **Stufenweise.** Eine Community kann mit einem einzigen Weg anfangen, etwa nur „Termine finden“ auf ihre Webseite. Alles andere bleibt Voreinstellung.
3. **Kein neues Protokoll.** Das Event nutzt die anwendungsbezogenen Daten nach NIP-78. Andere Clients ignorieren es.
4. **Der Hub bleibt Leser.** Er schreibt das Event nicht von sich aus. Geschrieben wird nur auf Klick, mit dem Signer der Community.
5. **Die Regel der echten Schlüssel bleibt.** Ohne Schlüssel gibt es kein Event. Solche Orte bleiben in der Tabelle des Hubs, mit dem Hinweis „noch ohne Inhalte im Datenraum“.

## Das Event

- **Art:** `kind:30078` (ersetzbar, je Schlüssel und `d` genau eine gültige Fassung)
- **Absender:** der Schlüssel der Community, derselbe wie bei ihrem `kind:10222`
- **`d`:** `relihub-ort`
- **Inhalt:** JSON mit einer Versionsnummer

```json
{
  "v": 1,
  "ort": {
    "name": "reliGlobal",
    "web": "https://religlobal.org/",
    "farbe": "#AF4112",
    "rahmen": true
  },
  "blaetter": [
    { "aktion": "termine.finden", "wort": "Werkstätten finden", "kurz": "finden" },
    { "aktion": "termine.erstellen", "wort": "Werkstatt eintragen", "kurz": "eintragen" }
  ],
  "wege": {
    "termine.finden": { "web": "https://religlobal.org/termine/" },
    "material.finden": { "web": "https://religlobal.org/unit/" },
    "news.finden": { "hub": "community", "filter": { "tab": "art" } }
  },
  "teilt": ["material", "termine", "menschen"],
  "nachbarn": ["npub1…", "npub1…"]
}
```

| Feld | Bedeutung | Fehlt es |
|---|---|---|
| `ort.name`, `ort.farbe` | Name und Farbe der Ranke | Name aus `kind:0`, Farbe des Hubs |
| `ort.web` | eigene Webseite | Feld `website` aus `kind:0` |
| `ort.rahmen` | Seite darf im Rahmen laden | der Hub öffnet einen neuen Tab |
| `blaetter` | eigene Wörter je Aktion | Wörter des Hubs |
| `wege.<aktion>.web` | Navigationspunkt der eigenen Seite | nächster Fall |
| `wege.<aktion>.hub` | Ansicht im Hub, auf Wunsch mit Filter | Ausschnitt der Community im Datenraum |
| `teilt` | welche Streifen die Community zeigt | alle fünf |
| `nachbarn` | Orte, die sie selbst als nah benennt | Nachbarn aus gemeinsamen Mitgliedern |

Die Aktionen sind die, die der Hub schon kennt (`material.finden`, `material.teilen`, `termine.finden`, `termine.erstellen`, `news.finden`, `news.veroeffentlichen`, `gespraeche.oeffentlich`, `gespraeche.communities`, `menschen.personen`, `menschen.communities`). Unbekannte Aktionen überliest der Hub.

## Wie der Hub liest

1. **Eine Abfrage mehr im Gefüge.** `bzLaden` fragt schon nach `kind:10222` und `kind:0`. Dazu kommt ein Filter `{ kinds: [30078], '#d': ['relihub-ort'], authors: <bekannte Community-Schlüssel> }`. Es bleibt bei einer Abfrage je Sitzung und bei den beiden eigenen Relays.
2. **Nur von Community-Schlüsseln.** Ein Event zählt nur, wenn derselbe Schlüssel ein `kind:10222` hat oder in der Schlüsselliste des Hubs steht. Sonst könnte sich jedes Konto als Ort eintragen.
3. **Prüfen vor dem Anwenden.**
   - Adressen nur mit `https://`, durch `sichereUrl`.
   - Ein Weg auf die eigene Seite muss zur Herkunft von `ort.web` gehören. So kann ein Event nicht auf fremde Seiten umleiten.
   - Wörter werden beim Ausgeben maskiert und auf eine Länge begrenzt (Vorschlag: 40 Zeichen, `kurz` 14).
   - Farben nur als sechsstelliger Hex-Wert. Der Hub rechnet die Schriftfarbe selbst aus, damit der Kontrast von 4,5 zu 1 hält.
   - `rahmen: true` ist ein Wunsch. Der Rahmen lädt weiter nur Adressen aus der geprüften Tabelle und bleibt in seiner Sandbox.
4. **Rangfolge der Quellen.** Event der Community, dann die Tabelle im Hub, dann die Voreinstellung. Die Tabelle bleibt als Rückfall, solange Communities noch kein Event haben, und für Orte ohne Schlüssel.
5. **Der Zuschnitt nutzt dasselbe Event.** Wer den Hub mit `?c=<npub>` aufruft oder die Konsole auf einer fremden Seite einbindet, bekommt Wörter und Wege aus dem Event. Das heutige Kontextprofil als JSON-Datei bleibt als Export für Seiten, die ohne Relay arbeiten wollen.

## Wie eine Community schreibt

- Die Seite „Eigene Instanz“ zeigt heute Vorschau, Link und Kontextprofil. Sie bekommt einen Abschnitt „Wege und Wörter“ mit einem Formular: je Streifen zwei Felder für das Wort und das Ziel.
- Der Knopf heißt „Für <Name> speichern“. Er ist nur aktiv, wenn der angemeldete Schlüssel der Schlüssel der Community ist.
- Gespeichert wird wie bei den Listen: frische Fassung holen, ändern, signieren, an die eigenen Relays senden, Antworten zählen.
- Viele Communities führen ihren Schlüssel nicht im Browser. Für sie zeigt die Seite das fertige Event als JSON zum Kopieren. Signieren können sie es mit einem Werkzeug ihrer Wahl.

Offen ist, ob andere Schlüssel für eine Community schreiben dürfen, etwa die Menschen, die sie betreuen. Das wäre bequemer, bräuchte aber eine Regel, wessen Fassung gilt. Vorschlag: zunächst nur der Community-Schlüssel selbst.

## Nachbarn

Seit dem 27.11.2026 ordnet der Hub die Ranken bei einem Ort nach gemeinsamen Mitgliedern. Das ist ein Maß, das niemand festlegt. Das Feld `nachbarn` ergänzt es um eine Aussage der Community selbst: „Diese Orte gehören für uns dazu.“ Vorschlag für die Reihenfolge bei einem Ort: er selbst, dann benannte Nachbarn, dann Nachbarn aus gemeinsamen Mitgliedern, dann Besuchtes, dann die Rangfolge. Die Auswahl der Person im Browser gilt immer zuletzt und kann alles abwählen.

## Stufen der Umsetzung

1. **Lesen der Wege.** `bzLaden` holt das Event, `ortVon` mischt `wege` und `ort` über die Tabelle. Sichtbarer Gewinn: Eine Community ändert ihr Ziel für „Termine finden“ ohne Commit.
2. **Lesen der Wörter und der geteilten Streifen.** `BLUMEN` wird zur Voreinstellung, das Event überschreibt.
3. **Schreiben über „Eigene Instanz“**, zuerst als JSON zum Kopieren, dann mit Signer.
4. **Zuschnitt und eingebettete Konsole** lesen dasselbe Event.
5. **Benannte Nachbarn.**

Jede Stufe ist für sich nutzbar. Stufe 1 und 2 brauchen keinen Schreibweg im Hub: Ein erstes Event lässt sich von Hand veröffentlichen und zeigt, ob das Format trägt.

## Offene Fragen

- **Eigene Art oder NIP-78?** `kind:30078` ist schnell und stört niemanden, ist aber nur für eine Anwendung gedacht. Wenn auch die edufeed-App die Wege lesen soll, wäre ein Feld im `kind:10222` oder eine abgestimmte eigene Art der bessere Ort. Das sollte mit den Entwicklern der App geklärt werden, bevor Stufe 3 beginnt.
- **Mehrere Fassungen.** Braucht eine Community verschiedene Wörter je Sprache oder Zielgruppe? Dann trüge `d` einen Zusatz, etwa `relihub-ort:en`.
- **Einbetten.** Ob eine Seite sich einbetten lässt, kann der Hub nicht verlässlich prüfen. `rahmen` bleibt eine Angabe der Community. Stimmt sie nicht, bleibt der Rahmen leer. Ein Hinweis mit „in neuem Tab öffnen“ steht deshalb immer in der Ortszeile.
- **Barrierefreiheit fremder Wörter.** Der Hub kann Länge und Kontrast sichern, nicht die Verständlichkeit. Eine kurze Hilfe im Formular sollte Verb plus Ding empfehlen.
- **Orte ohne Schlüssel.** Sie bleiben in der Tabelle. Offen ist, ob der Hub sie aktiv einlädt, einen Schlüssel anzulegen, und wer das begleitet.
