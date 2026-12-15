# ADR-0023: Eine Marke, die Seite heißt rpi-virtuell

## Status
Entschieden · 15.12.2026 · löst ADR-0022 ab

## Kontext
ADR-0022 hat dieselbe Seite umschaltbar als „ReliHub“ und als „rpi-virtuell“ gezeigt, damit sich beide Fassungen am Bildschirm vergleichen lassen. Der Vergleich hat seinen Zweck erfüllt. Das Projektteam hat sich für rpi-virtuell entschieden: Die Marke ist eingeführt, und eine zweite daneben müsste erst über Jahre aufgebaut werden.

## Entscheidung
1. **Die Seite heißt rpi-virtuell.** Die Fassung „ReliHub“ und der Umschalter oben auf der Seite entfallen. Die Adresse `?marke=` hat keine Wirkung mehr, eine im Browser gemerkte Wahl wird gelöscht.
2. **Das Wort zur Marke ist „Netzwerk“.** Es ersetzt überall „Portal“. Der Leitsatz heißt: „Dein Netzwerk für religionsbezogene Bildung“. Der Zusatz „offen · vernetzt · digital“ hinter dem Namen entfällt.
3. **Das Zeichen ist die Blüte aus fünf Ringen.** Fünf gleich große Ringe stehen im Kreis; gefüllt ist, wo sich zwei Ringe überlagern. Das Zeichen ist einfarbig und trägt keine Schrift. Der Name steht in Schrift daneben.
   Nachtrag vom selben Tag: In der Kopfleiste, im Anmeldeweg und auf den Nebenseiten steht die vielfarbige Blume aus fünf vollen Kreisen (`logo/rpi-virtuell-blume.svg`), dieselbe wie die Blume zum Einrollen. Sie führt zur Startseite und hebt sich dort mit Schatten und Lichtschein wie ein Knopf ab. Die einfarbige Blüte aus Ringen liegt weiter als Datei vor, die Seite verwendet sie derzeit nicht. Welches der beiden das Zeichen der Marke ist, ist offen.
4. **Die Kopfleiste ist blau.** Sie trägt das Blau der Marke (`#0073AA`), das Zeichen und die Schrift sind weiß, der Anmeldeknopf ist weiß mit dunkelblauer Schrift. Der Kopf des Anmeldewegs ist ebenso aufgebaut.
5. **Alles Übrige aus ADR-0022 gilt weiter:** rpi-virtuell steht nicht als Ort unter den Orten, die Unterseiten nennen ihr Ding neben der Marke und sind eckig, die Mitte der Blume ist blau mit knappen Ecken. An den Daten ändert sich nichts.

## Umsetzung
- Das erste Skript setzt `window.RH_MARKE = 'rpi'` und die Klasse `marke-rpi` ohne Bedingung. Im Anmeldeweg ist `RPI` fest wahr.
- Das Zeichen liegt als `logo/rpi-virtuell-zeichen.svg` (blau) und `logo/rpi-virtuell-zeichen-weiss.svg` vor.
- Die Seitentitel nennen rpi-virtuell.

## Folgen
- **Der alte Name steht noch im Quelltext.** Die Texte der Seite sind weiter mit „ReliHub“ geschrieben und werden beim Anzeigen durch `mkText` umgeschrieben. Das hält die Änderung klein, ist aber ein Umweg. Die Texte an der Quelle umzuschreiben und `mkText` samt Beobachter zu entfernen, ist ein eigener Schritt.
- **Technische Kennungen bleiben.** `relihub-steuerkonsole`, `relihub-leiste`, Speicherschlüssel mit `relihub:` und der Name des Repos ändern sich nicht.
- **Nebenseiten.** Die Redaktionsseite, die Erklärseite zu den Wuchsformen und die Seite zum Community-Label nennen seit dem 15.12.2026 ebenfalls rpi-virtuell.
- **Alte Zeichen.** `logo/relihub-blume.svg` und die Dateien mit der Blüte am i liegen noch im Ordner. Die Hauptseite verwendet sie nicht mehr als Marke.
- **Adressen.** Unter welcher Adresse die Seite künftig erreichbar ist und wie das bisherige rpi-virtuell weiterläuft, ist nicht Teil dieser Entscheidung.
