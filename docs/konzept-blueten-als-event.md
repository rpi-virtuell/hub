# Konzept: Orte, Wege und Nachbarn einer Community

Stand: 27.11.2026, zweite Fassung · Status: Vorschlag zum Lesen, nicht gebaut · Bezug: ADR-0009 (Zuschnitt), ADR-0016 (einstellbare Blume), ADR-0018 (Wege und Ranken)

Die erste Fassung vom selben Tag wollte jeder Community eigene Wörter, eigene Wege und einen eigenen Eintrag als Ort geben. Eine Abstimmung im Projektteam hat die Richtung verschoben. Diese Fassung hält fest, was daraus folgt. Sie hat zwei Teile: die Ranken am Rand und das Event, mit dem eine Community sich selbst beschreibt.

## Kurzfassung

- Der Hub zeigt die vernetzte Suche über alle Orte. Wer einen Fund anklickt, landet bei der Community, zu der er gehört. Rad und Ranken bleiben dabei sichtbar.
- An einem Ort stehen nur wenige Ranken: der Ort selbst und seine Nachbarn. Alle anderen liegen hinter einem Griff.
- Aktivität ist kein Ding wie Material oder Termin. Sie zeigt sich am Fund und als Puls am Ort.
- Die Benennung der Blätter bleibt für alle gleich. Eigene Wörter kommen erst, wenn eine Community sie braucht.
- Eintragen führt überall zum selben Formular, mit der Community schon gewählt.
- Das Event wird kleiner. Es sagt je Streifen nur, wo die Community zu Hause ist: im Hub, auf ihrer Seite oder an beiden Orten.
- Das Zielbild ist die Blume auf der Seite der Community, nicht ihre Seite im Rahmen des Hubs.

## Teil 1: Ranken

### Was heute gebaut ist

Auf dem Zweig `pr/ranken-nachbarschaft` ordnet der Hub die Ranken an einem Ort nach gemeinsamen Mitgliedern. Zuerst kommt der Ort selbst, dann seine Nachbarn, dann Besuchtes, dann die Rangfolge. Orte ohne Schlüssel stehen unten. Der Stand ist nicht ausgeliefert.

### Weniger statt nur sortiert

Die Rückmeldung zum ersten Eindruck heißt „überladen“. Am Handy fahren die Ranken zu leicht heraus, weil sie dicht an den Blättern liegen. Beides hat dieselbe Antwort:

1. **An einem Ort stehen höchstens fünf Ranken:** der Ort selbst und bis zu vier Nachbarn.
2. **Ein einziger Griff öffnet alle Orte.** Nur dieser Griff reagiert auf Zeiger und Finger. Die übrigen Ranken fahren erst heraus, wenn er gewählt ist.
3. **Auf der Startseite** stehen die Orte nach Rangfolge und Besuch, ebenfalls begrenzt, der Rest hinter dem Griff.
4. Die Auswahl im Browser bleibt. Wer einen Ort abwählt, sieht ihn nie.

### Gegen die Blase

Gemeinsame Mitglieder zeigen das schon Vertraute. Ein Netz ohne steuernden Algorithmus braucht trotzdem Anstöße von außen. Vorschlag: Eine der Ranken ist für einen Ort reserviert, mit dem der aktuelle Ort noch nichts teilt. Sie trägt den Hinweis „noch keine gemeinsamen Mitglieder“. Welcher Ort dort steht, wechselt mit dem Tag, damit niemand ihn festlegt.

### Zweites Maß: gemeinsam Geteiltes

Nähe entsteht auch über Dinge. Zwei Communities, die dasselbe Material oder denselben Termin in ihren Raum geholt haben, sind Nachbarn, auch ohne gemeinsame Mitglieder. Die Daten liegen schon im Gefüge. Vorschlag: beide Maße zählen, gemeinsame Mitglieder zuerst, gemeinsam Geteiltes als zweites. Der Hinweistext nennt, was verbindet.

### Aktivität als Puls am Ort

Offen ist, ob Aktivitäten ein Blatt am Rad bleiben. Material, Termine, Beiträge und Menschen sind Dinge, die man findet oder einbringt. Aktivität ist Handlung und hat immer einen Bezug: zu einem Fund, zu einer Person, zu einer Community. Zugleich soll sichtbar werden, wo gerade viel geschieht. Vorschlag in drei Teilen:

- **Am Fund:** Kommentare, Reaktionen und das Teilen in weitere Communities stehen bei jedem Material, Termin und Beitrag.
- **Am Ort:** Eine Ranke pulsiert, wenn in der Community in den letzten Stunden viel geschehen ist. Gezählt wird, was das Gefüge schon lädt. Der Hinweistext nennt die Zahl. Wer Bewegung im System abgeschaltet hat, sieht einen ruhenden Punkt.
- **Der offene Raum:** Das Reden ohne festen Bezug bekommt einen eigenen Ort unter den Ranken. Dort landet, wer „mitreden“ will, ohne schon in einer Community zu sein.

Das Blatt am Rad wird damit frei. Naheliegend ist, Personen und Communities zu trennen, die heute unter „Menschen“ zusammenstehen. Diese Entscheidung ist nicht getroffen.

## Teil 2: Vom Fund zur Community

Das ist die Regel, die das Bild klärt. Sie braucht kein Event.

- Der Hub zieht die Funde aller angeschlossenen Communities zusammen, gefiltert auf den eigenen Kreis.
- Ein Fund gehört zu einer Community, wenn sie ihn in ihren Raum geholt hat.
- **Klick auf den Fund:** Gehört er zu genau einer Community, führt er zu ihr. Ziel ist die Adresse des Fundes auf ihrer Seite, wenn sie zu ihrer Webseite gehört. Sonst ist es ihr Ausschnitt im Datenraum.
- **Mehrere Communities:** Der Fund öffnet sich im Hub und nennt alle Orte, an denen er liegt. Die Person wählt.
- **Keine Community:** Der Fund öffnet sich im Hub wie heute.
- Die Blume und die Ranken bleiben auf jedem dieser Wege sichtbar und führen zurück.

Zu klären ist, ob bei mehreren Communities die erste gewinnt, die den Fund eingebracht hat. Das wäre bequemer, bevorzugt aber die Schnelleren.

## Teil 3: Eintragen

- Wer etwas einträgt, findet überall dasselbe Formular. Es schreibt in den Datenraum.
- Steht die Person an einem Ort, ist dessen Community im Formular schon gewählt.
- Darf sie dort nicht veröffentlichen, wird der Eintrag eine Anfrage zur Freigabe. Das Formular sagt das vor dem Absenden.
- Ohne Ort wählt die Person selbst, in welche Community der Eintrag gehört. Ein Eintrag ohne Community ist möglich, aber das Formular rät davon ab, weil er schwer wiederzufinden ist.
- Fachliche Unterschiede liegen in den hinterlegten Vokabularen, nicht im Aufbau.
- Eine Community darf Felder ausblenden, die sie nicht braucht.

Ein eigenes Formular auf der Seite einer Community bleibt möglich, wenn es über ein Plugin ohnehin in den Datenraum schreibt. Das ist ein Übergang für Menschen, die ihr gewohntes Formular behalten sollen, kein Ziel.

## Teil 4: Das Event

### Was sich ändert

| Erste Fassung | Diese Fassung |
|---|---|
| Eigene Wörter je Blatt | zurückgestellt, bis eine Community sie braucht |
| Freie Wege je Aktion | je Streifen eine Ausbaustufe, dazu höchstens eine Adresse |
| Weg zum eigenen Formular | Eintragen führt zum gemeinsamen Formular |
| Seite im Rahmen als Normalfall | Rahmen als Vorschau, Blume auf der eigenen Seite als Ziel |

### Ausbaustufen

Eine Community muss nicht alles auf einmal umstellen. Je Streifen kann sie an anderer Stelle stehen.

| Stufe | Bedeutung | Was der Hub tut |
|---|---|---|
| `zeichen` | Sie gehört dazu, hat aber noch nichts im Datenraum | Ranke führt auf ihre Webseite, mit Hinweis |
| `seite` | Ihre Inhalte liegen auf ihrer Webseite | „Finden“ führt auf ihre Seite |
| `beides` | Inhalte liegen im Datenraum und erscheinen auf ihrer Seite | Funde führen auf ihre Seite, der Hub zeigt sie in der Suche |
| `hub` | Sie lebt im Datenraum und braucht keine eigene Seite | alles im Hub, in ihrem Ausschnitt |

### Form

- **Art:** `kind:30078` nach NIP-78, ersetzbar
- **Absender:** der Schlüssel der Community
- **`d`:** `relihub-ort`

```json
{
  "v": 1,
  "ort": { "web": "https://example.org/", "rahmen": false },
  "streifen": {
    "material": { "stufe": "beides", "web": "https://example.org/material/" },
    "termine":  { "stufe": "seite",  "web": "https://example.org/termine/" },
    "news":     { "stufe": "hub" }
  },
  "nachbarn": ["npub1…"]
}
```

Fehlt ein Streifen, gilt `hub`. Name und Farbe kommen aus dem Profil der Community und aus der Tabelle des Hubs, nicht aus diesem Event. Unbekannte Felder überliest der Hub. So lassen sich eigene Wörter später ergänzen, ohne die Form zu brechen.

### Lesen und prüfen

1. Eine Abfrage mehr im Gefüge, nur von Schlüsseln, die als Community bekannt sind oder in der Schlüsselliste des Hubs stehen.
2. Adressen nur mit `https://`. Eine Adresse je Streifen muss zur Herkunft von `ort.web` gehören.
3. `rahmen` ist ein Wunsch. Der Rahmen lädt weiter nur geprüfte Adressen und bleibt in seiner Sandbox.
4. Rangfolge der Quellen: Event der Community, dann die Tabelle im Hub, dann die Voreinstellung.

### Schreiben

Die Seite „Eigene Instanz“ bekommt eine Tabelle: je Streifen eine Auswahl der Stufe und ein Feld für die Adresse. Das ist die Grundkonfiguration, die eine Community für sich festlegt. Zuerst zeigt die Seite das fertige Event zum Kopieren, später speichert sie es mit dem Signer der Community.

## Teil 5: Blume auf der eigenen Seite

Die Seite einer Community im Rahmen des Hubs war ein erster Versuch. Er hat zwei Grenzen:

- **Manche Seiten lassen sich nicht einbetten.** Sie verbieten es in ihren Kopfzeilen. Der Hub kann das nicht umgehen und soll es nicht.
- **Statistik.** Der Hub ist kein Proxy: Die Seite wird direkt vom Browser der Person geladen und vom Server der Community gezählt. Statistik mit Cookies kann aber Lücken bekommen, weil Browser sie im Rahmen oft sperren. Das ist nicht an einer echten Seite gemessen.

Das Zielbild dreht die Richtung um: Rad und Ranken liegen als Ebene über der Seite der Community. Sie bleibt Gastgeberin, behält ihre Adresse, ihre Besuche und ihr Aussehen. Der Rahmen im Hub bleibt als Vorschau für Seiten, die die Ebene noch nicht eingebunden haben.

Erster Schritt wäre eine Einbindung für eine WordPress-Seite, an der das Projektteam selbst Zugriff hat. Sie liest dasselbe Event wie der Hub.

## Reihenfolge

**Bis zum festgehaltenen Stand vor Weihnachten**

1. Wenige Ranken und ein Griff.
2. Klick vom Fund zur Community.
3. Nachbarschaft, wie gebaut.
4. Entscheidung über das Blatt Aktivitäten. Bis dahin bleibt es, wie es ist.

**Danach, in Schleifen**

5. Gemeinsames Formular mit gewählter Community und Anfrage zur Freigabe.
6. Puls am Ort und der offene Raum als Ort.
7. Event lesen, zuerst mit einem von Hand veröffentlichten Beispiel.
8. Blume auf einer eigenen Seite als Beispiel.
9. Event schreiben über „Eigene Instanz“.
10. Eigene Wörter, wenn eine Community sie verlangt.

## Offene Fragen

- **Blatt am Rad:** Bleibt Aktivitäten ein Blatt, oder werden Personen und Communities getrennt?
- **Mehrere Communities an einem Fund:** Auswahl durch die Person oder Vorrang für die erste?
- **Freigabe:** Wer in einer Community gibt Anfragen frei, und wo sieht diese Person sie?
- **Eigene Art oder NIP-78:** Wenn auch die edufeed-App die Stufen lesen soll, wäre ein Feld im `kind:10222` oder eine abgestimmte Art der bessere Ort. Vor dem Schreibweg mit den Entwicklern der App klären.
- **Der fremde Ort unter den Ranken:** hilfreich oder störend? Das zeigt nur ein Versuch mit Nutzenden.
- **Puls:** Welche Schwelle macht aus Betrieb eine Häufung? Zu niedrig, und alles pulsiert.
- **Orte ohne Schlüssel:** Sie bleiben auf der Stufe `zeichen` in der Tabelle. Wer lädt sie ein, einen Schlüssel anzulegen?
- **Communities mit eigener geschlossener Plattform:** Wie kommen sie dazu, ohne ihre Plattform aufzugeben?
