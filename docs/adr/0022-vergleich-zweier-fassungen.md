# ADR-0022: Vergleich zweier Fassungen, „ReliHub“ und „rpi-virtuell“

## Status
Abgelöst durch [ADR-0023](0023-eine-marke-rpi-virtuell.md) · 15.12.2026 · war Arbeitshypothese vom 14.12.2026

## Kontext
Offen ist, ob der Hub eine eigene Marke bleibt oder ob er das neue rpi-virtuell ist. Für beides gibt es Gründe. Eine neue Marke braucht Jahre, bis sie trägt, und rpi-virtuell ist eingeführt. Zugleich läuft das bisherige rpi-virtuell weiter, und eine Seite gleichen Namens darf nicht zur Zentrale werden, die man als einzige braucht. Im Gespräch allein ließ sich das nicht klären. Es braucht beide Fassungen nebeneinander, an derselben Seite und mit denselben Daten.

Zwei Leitlinien gelten für beide Fassungen:

1. **Durchreiche.** Die Seite zeigt, was im Datenraum liegt, und führt zur Quelle. Sie wählt für religionsbezogene Bildung aus, hält aber nichts fest.
2. **Die Person in der Mitte.** Was jemand einstellt, sammelt und teilt, hängt an seinem Schlüssel und geht auf jede angeschlossene Seite mit.

## Entscheidung
1. **Ein Umschalter oben auf der Seite** wechselt zwischen „ReliHub“ und „rpi-virtuell“. Die Wahl steht in der Adresse (`?marke=rpi`, `?marke=relihub`) und wird im Browser gemerkt. Ohne Angabe gilt die bisherige Fassung.
2. **Die Fassung rpi-virtuell ändert vier Dinge:**
   - Die Marke im Kopf ist das Zeichen von rpi-virtuell. Der Punkt auf dem i verwandelt sich in einer Schleife in die Blume und zurück: Er rundet sich, steigt auf und wächst mit einer leichten Drehung nach rechts zur Blüte, zurück dreht sie nach links. Die Blüte liegt vor der Schrift, tritt oben und rechts aus dem Quadrat und lässt den Stamm des i frei. Ihre fünf Kreise tragen die Farben der Steuerung auf breitem weißem Rand. Wer Bewegung abgeschaltet hat, sieht sie offen stehen. Daneben steht das Wort „Portal“; Blume und Wort ergeben zusammen einen Schlüssel.
   - Der Name „ReliHub“ wird in allen Texten durch „rpi-virtuell“ ersetzt, samt Artikel.
   - rpi-virtuell steht nicht mehr als Ort unter den Orten, in der Leiste, bei den Partnerseiten und in der Liste der Communities. Es ist das Ganze.
   - Der Leitsatz der Startseite heißt: „Dein Portal für religionsbezogene Bildung: Material, Termine und Menschen aus Instituten und Communities.“
   - Die Unterseiten für Material, Termine, Personen, News und Communities nennen ihr Ding neben der Marke, tragen dessen Farbe als Linie und sind eckig gezeichnet. Die Startseite bleibt rund.
3. **Die Mitte der Blume** ist in dieser Fassung weiß auf dem Blau der Marke, mit knappen Ecken. Auf der Startseite steht dort ohne Anmeldung nur „anmelden“.
4. **Nichts an den Daten ändert sich.** Abfragen, Anmeldung und Senden sind in beiden Fassungen gleich.

## Umsetzung
- Die Fassung wird am Anfang des ersten Skripts bestimmt (`window.RH_MARKE`, Klasse `marke-rpi` am Wurzelelement).
- `mkText` schreibt den Namen um. Ein Beobachter wendet es auf Texte und ausgewählte Attribute an, auch in den Schattenbäumen von Blume und Leiste. Skripte, Stile, Eingabefelder und der Umschalter bleiben unberührt.
- `mkMarke` tauscht das Zeichen im Kopf und kennzeichnet die Unterseiten.
- Die Marke liegt als `logo/rpi-virtuell-bluete.svg` vor. `logo/relihub-blume.svg` trägt jetzt ebenfalls die Farben der Steuerung.
- Der Wechsel lädt die Seite neu, weil die Listen der Orte beim Start gekürzt werden.

## Grenzen
- Das Ersetzen von Wörtern ist ein Mittel für den Vergleich, kein Zustand für den Betrieb. Fällt die Entscheidung, werden die Texte von Hand gesetzt und der Umschalter entfällt.
- Der Anmeldeweg im Rahmen und die Seiten zur Redaktion und zur Community-Liste nennen weiter „ReliHub“.
- Der Materialpool lädt als eigene Seite im Rahmen. Seine Gestaltung liegt nicht beim Hub.
- Nicht berührt sind die Fragen nach Adresse, bisherigen Diensten und dem Weiterlauf des alten rpi-virtuell.

## Barrierefreiheit
Der Umschalter ist eine beschriftete Gruppe mit zwei Knöpfen, die ihren Stand ansagen. Weiß auf dem Blau der Marke hält 4,5 zu 1. Die Marke im Kopf hat einen Alternativtext. Nicht geprüft sind Screenreader und Zoom in der neuen Fassung.
