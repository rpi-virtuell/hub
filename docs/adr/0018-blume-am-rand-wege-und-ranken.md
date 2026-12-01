# ADR-0018: Blume am Rand, Wege je Ort und Ranken zu den Nachbarn

## Status
Entwurf · 26.11.2026 · folgt auf ADR-0017 nach der Rückmeldung aus dem Projektteam und der klickbaren Skizze (`wuchsformen.html`)

## Kontext
Die Räume der Communities im Hub sahen nach dem letzten Umbau wie vollwertige Seiten aus. Aus dem Projektteam kam der Einwand, der Hub wirke so wie eine Zentrale, in die alle Gruppen umziehen sollen. Gemeint ist das Gegenteil: Der Hub ist kein Ort, er verbindet Orte über einen gemeinsamen Datenraum. Drei Prüffragen gelten seither für jede Entscheidung:

- Ermöglichen wir die eigene Identität der Beteiligten?
- Unterstützen wir schrittweises Hineinwachsen?
- Verhindern wir, dass der Hub Zentralinstanz wird?

Dazu gehört ein Stufenmodell, das jeder Ort in seinem Tempo geht: Daten teilen, das Zeichen zeigen, die Bedienung nutzen, die Nachbarn zeigen.

## Entscheidung
1. **Blume am Rand.** Die Navigation sitzt als Blume am linken Rand und schaut halb herein. Ein Klick rollt sie heraus. Sie ersetzt die Blütenleiste aus ADR-0017.
2. **Wege als Streifen.** Aus dem Rand springt je Inhaltsart ein Streifen in ihrer Farbe: Material, Termine, News, Aktivitäten, Menschen. An jedem Streifen hängen direkt zwei Wege, einer holt etwas heraus, einer gibt etwas hinein. Ein zweiter Klick ist nicht nötig. Im Hub führen die Wege auf die Seiten für Material, Termine, News, Aktivitäten, Personen und Communities.
3. **Orte als Ranken.** Unter den Streifen schauen alle Orte des Ökosystems als kurze Ranken aus dem Rand. Beim Überfahren oder Antippen wachsen sie mit ihren Namen heraus. Besuchte Orte rücken nach oben, die Reihenfolge bleibt im Browser.
4. **Der Klick auf einen Ort führt auf seine Seite.** Hat ein Ort eine eigene Seite, lädt sie in einen Rahmen unter die Navigation. Blume, Wege, Ranken und die Hilfe unten rechts bleiben stehen. Eine Zeile sagt, wo man ist, und führt in einen neuen Tab oder zu dem, was der Ort im Datenraum teilt. Orte ohne eigene Seite öffnen ihre Ansicht im Hub.
5. **Jeder Ort legt seine Wege selbst fest.** Je Weg steht in einer kleinen Tabelle, wohin er führt:
   - auf einen Navigationspunkt der eigenen Seite, zum Beispiel „Termine finden“ auf die Terminseite der Community,
   - in den ganzen Datenraum, zum Beispiel auf alle Termine im Hub,
   - in einen selbst gewählten Ausschnitt, zum Beispiel nur die Beiträge dieser Community.

   Ohne Eintrag gilt der Ausschnitt des Orts im Datenraum. So geht ein Ort die Stufen in seinem Tempo: Wer am Anfang steht, nutzt den Datenraum, wer eine ausgebaute Seite hat, bindet ihre Navigationspunkte an.
6. **Die Wörter der Community bleiben.** Wo eine Community eigene Wörter eingestellt hat (ADR-0016), stehen sie an den Wegen.
7. **Die Ansicht im Hub ist ein Feed.** Über dem Raum einer Community steht ein Hinweis: Hier läuft zusammen, was sie im Netz teilt. Redaktionell betreut, eingeordnet und im eigenen Design gibt es sie auf ihrer eigenen Seite. Der Weg dorthin steht groß daneben.

## Technik
- `STREIFEN` beschreibt die fünf Inhaltsarten mit ihren zwei Wegen und den Kennungen der Aktionen. Die Kennungen sind die bisherigen.
- `OEKO_ORTE` ist die Tabelle der Orte: eigene Seite (`web`), Ansicht im Hub (`hub`), Wörter (`blume`) und Ziele je Weg (`wege`). Im Prototyp steht sie in der Seite.
- `sbKontext()` sagt, wo die Navigation steht: im Hub, im Rahmen eines Orts, im relilab oder im Raum einer Community. `sbWeg()` wählt danach das Ziel.
- Die Route `#ort?o=<Kennung>` lädt die eigene Seite eines Orts in den Rahmen, mit `&w=<Weg>` einen seiner Navigationspunkte. Geladen werden nur Adressen aus der Tabelle, nie eine Adresse aus der Adresszeile. Der Rahmen darf die Adresse des Hubs nicht wechseln.

## Folgen
- Der Rahmen ist ein Mittel des Prototyps. Die Adresszeile zeigt weiter den Hub, und jeder Ort kann das Einbetten abschalten. Im Betrieb bindet jeder Ort das Element selbst ein.
- Im Raum einer Community entfallen die Blüten „Lernbausteine“ und „Einstellungen“. Die Reiter bleiben über die Adresse erreichbar.
- Die Ansicht des relilab im Hub ist über die Zeile im Rahmen, über die Orte und über die Communities erreichbar, nicht mehr über die Ranke.

## Offen
- Wo ein Ort seine Tabelle pflegt. Vorgeschlagen ist ein Eintrag unter dem Schlüssel der Community im Datenraum.
- Die Ziele der Wege sind aus den Navigationen der Seiten abgelesen und nicht mit den Communities abgestimmt.
- Das Zeichen als kleinste Stufe und das Element zum Einbinden auf fremden Seiten sind in der Skizze gezeigt, aber nicht gebaut.
- Ob die Blume in der Mitte der Startseite bleibt oder die Bedienung am Rand vorführt.

## Fortschreibung: Barrierefreiheit (26.11.2026)

Ziel ist WCAG 2.2 Stufe AA. Schrift auf Streifen und Ranken hält 4,5 zu 1. Die Streifen bleiben ohne Kontur: Gelb und Orange heben sich zwar nicht mit 3 zu 1 vom Seitengrund ab, die Schaltflächen sind aber über ihre Schrift erkennbar, das genügt der Stufe AA. Wege, die erst nach Anmeldung gehen, tragen eine graue Fläche mit grauer Schrift. Die Stummel der Ranken sind 24 Pixel hoch, ausgefahren auf Geräten mit Fingerbedienung 36 Pixel. Lädt ein Ort in den Rahmen, trägt der Rahmen dessen Namen, die Ortszeile sagt den Wechsel an, und der Fokus folgt in die geladene Seite, wenn der Wechsel aus der Navigation kam. Ein Test rechnet die Kontraste nach. Offen bleiben ein Durchlauf mit Screenreader und die Prüfung bei 200 und 400 Prozent Zoom.

## Fortschreibung: Ranken sind wählbar (26.11.2026)

Wer die Ranken sieht, soll wählen können, welche Orte erscheinen. Die letzte Ranke „Orte auswählen“ öffnet eine Liste mit einem Häkchen je Ort. Gemerkt wird im Browser nur, was abgewählt ist (`relihub:orte-aus`), neue Orte erscheinen so von selbst. Voreingestellt sind alle Orte in der Reihenfolge der Tabelle, Besuchtes rückt nach oben, die Spalte scrollt. Orte ohne Schlüssel im Datenraum stehen mit in der Tabelle (`ohne`): Ihre Ranke führt nur auf die eigene Webseite und trägt den Hinweis „noch ohne Inhalte im Datenraum“. Sie stehen immer unter den übrigen Orten, auch wenn sie besucht wurden. Verbietet eine Seite das Einbetten (`tab`), öffnet sie in neuem Tab. So gilt weiter: Im Hub selbst stehen nur Inhalte echter Schlüssel.

## Fortschreibung: Nachbarn zuerst (27.11.2026)

Steht die Navigation bei einem Ort, ordnen sich die Ranken nach Nähe: zuerst der Ort selbst, dann seine Nachbarn, dann Besuchtes, dann die Rangfolge. Nachbarn sind Orte, die mit ihm Mitglieder teilen. Gezählt werden Mitgliedslisten (`kind:30000`, `d=communities`) aus dem Beziehungsgefüge (ADR-0009), die beide Schlüssel nennen. Die Ranke eines Nachbarn nennt die Zahl im Hinweistext und trägt einen doppelten Ring am Punkt. Das Gefüge wird dafür höchstens einmal je Sitzung angefragt, und nur bei einem Ort. Auf der Startseite bleibt die Reihenfolge wie zuvor. Wie eine Community Wörter, Wege und Nachbarn künftig selbst festlegt, beschreibt `docs/konzept-blueten-als-event.md` als Vorschlag.

## Fortschreibung 01.12.2026: ein einziger Griff

Rückmeldung aus dem Projektteam: Der Rand wirkt überladen, und am Handy fahren die Ranken zu leicht heraus. In Ruhe deuten die Stummel die Ranken weiter an, damit die Blume das leitende Element bleibt. Bedienbar ist aber nur der oberste Stummel, der Griff. Erst sein Klick lässt die Ranken wachsen. Überfahren und Fokus öffnen nichts mehr. Die übrigen Stummel sind geschlossen weder anklickbar noch mit der Tastatur erreichbar und werden nicht vorgelesen. Der Griff sagt seinen Zustand an, Escape und ein Klick daneben schließen. Die Auswahl der Orte und ihre Reihenfolge bleiben, wie sie sind.

## Fortschreibung 01.12.2026: zwei Spalten im Blumenmenü

Bisher stand in jedem Streifen links der Name als Beschriftung, rechts zwei Knöpfe. An einem Ort galten beide Knöpfe für den Ort, ohne dass man es dem Streifen ansah. Jetzt teilt sich das Menü, sobald ein Ort oder Raum gewählt ist:

- **Links** steht der ganze ReliHub. Material, Termine, News, Aktivitäten und Menschen sind farbige Knöpfe mit Pfeil und führen immer in die Ansicht des Hubs.
- **Rechts** stehen die Wege des gewählten Orts als eigenes Feld in seiner Farbe. Darüber stehen sein Zeichen und sein Name, daneben ein einziger Wechsel: „Datenraum“ auf seiner Webseite, „Webseite“ in seinem Datenraum.
- **Zeichen:** links die kleine Blume, rechts das Profilbild des Orts aus dem Datenraum. Fehlt es, stehen zwei Buchstaben in seiner Farbe.

Ohne gewählten Ort bleibt es bei einer Spalte. Auch dort ist der Name links jetzt ein Knopf.

## Fortschreibung 01.12.2026: „Mein ReliHub“ als eigener Ort

Angemeldet und auf der eigenen Profilseite gilt dieselbe Zweiteilung wie an einem Ort. Rechts steht dann ein Feld in der Farbe der Mitte, mit dem eigenen Profilbild und Namen. Seine Wege führen zu dem, was für die Person zusammengestellt ist oder ihr gehört: Materialien für mich und die Sammlung, Termine für mich und eintragen, Artikel aus meinen Communities und schreiben, Aktivitäten zu meinen Dingen, mein Netz und meine Communities. Die Spalte erscheint nur auf dieser Seite, nicht überall nach der Anmeldung. Sonst stünden an einem Ort drei Spalten nebeneinander.

## Fortschreibung 01.12.2026: „Mein ReliHub“ zeigt sich sofort, Skizze nachgezogen

Zwei Stellen verdeckten die eigene Spalte. Der Klick auf „Mein ReliHub“ schloss das Menü, die neue Spalte war erst nach erneutem Öffnen zu sehen. Jetzt bleibt das Menü offen und zeigt sie gleich. Und wer sich anmeldete, während die Profilseite schon offen war, blieb beim Beispielprofil. Jetzt wechselt die Seite mit der Anmeldung zum eigenen Profil und mit der Abmeldung zurück.

Die Skizze `wuchsformen.html` hat den einen Griff und die zwei Spalten übernommen. Die Auswahl der Orte, die Nachbarschaft und die Spalte „bei mir“ bleiben dem Hub vorbehalten, weil die Skizze keine Daten und keine Anmeldung kennt.

## Fortschreibung 02.12.2026: „Mein ReliHub“ oben, Konsole einstellbar, Rad verworfen

Aus der Abstimmung im Projektteam mit der UX-Beratung:

- **„Mein ReliHub“ steht oben.** Der Knopf unten wirkte verloren. Er steht jetzt gleich unter „ReliHub“, abgemeldet heißt er „Anmelden“. An einem Ort füllt die rechte Seite dieser Zeile der Wechsel des Orts, also „Datenraum“, „Übersicht“ oder „Webseite“.
- **Steuerkonsole einstellen.** Auf der Profilseite gibt es den Abschnitt „Meine Steuerkonsole“. Dort wählt man, welche Bereiche die Blume zeigt und welche Orte als Ranken erscheinen. Gemerkt wird es im Browser. Ein Speichern im Datenraum, das die Auswahl auf andere Geräte mitnimmt, ist gewollt und noch nicht gebaut.
- **Schlüsselsatz.** „Keine weitere Plattform: Der ReliHub verbindet, was es gibt.“ steht in einer Zeile im Kopf der Startseite.
- **Rad mit Knospen ist verworfen.** Die Skizze bietet die Variante nicht mehr an. Es bleibt bei Streifen und Ranken.
- **Startseite.** Das Feld neben der Blume bleibt an einem festen Platz und erklärt nur. Es wird keine zweite Navigation.

## Fortschreibung 02.12.2026: Die eigene Konsole öffnet sich dort, wo man ist

Die Anmeldung führte von der Startseite auf die Profilseite, und „Mein ReliHub“ im Blumenmenü ebenso. Beides riss aus dem Zusammenhang. Jetzt gilt:

- **Nach der Anmeldung** bleibt man auf der Seite. Die Blume öffnet sich und zeigt rechts die eigene Konsole.
- **„Mein ReliHub“ im Blumenmenü** ist ein Umschalter. Er zeigt rechts die eigene Konsole, ein zweiter Klick zeigt wieder den Ort. Die Seite wechselt nicht.
- **Zur Profilseite** führt der eigene Name im Kopf der Konsole, zur Einstellung „Konsole einstellen“.
- Die eigene Konsole gilt bis zum nächsten Seitenwechsel. Auf der Profilseite ist sie immer da.

Die Mitte der großen Blume auf der Startseite führt weiter zur Profilseite.
