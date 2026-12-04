# ADR-0020: Fünf Dinge ohne Schalter; Personen und Communities als eigene Blätter

## Status
Angenommen · 04.12.2026 · ändert ADR-0017 (Umschalter, Belegung der Blätter) und ADR-0019 (Blätter der Ökosystem-Blume)

## Kontext
Auf der Startseite stand über der Blume ein Schalter zwischen zwei Sichten: von den Dingen her und vom Tun her. In Erprobungen irritierte er. Die Blume vom Tun her trug sehr ähnliche Farben, „teilen“ und „erstellen“ waren schwer zu trennen, und ohne Anmeldung ließ sich ohnehin nur finden. Das Blatt „Menschen“ war das einzige mit Knospen. Das Blatt „Aktivitäten“ zeigte kein Ding, sondern ein Geschehen, das an allen Dingen hängt. Neben der Blume standen zur Erklärung drei Beispiel-Einträge, deren Flächen der Mausführung im Weg lagen.

## Entscheidung
1. **Nur von den Dingen her.** Der Schalter steht nicht mehr auf der Startseite. Er liegt zum Ausprobieren bei der Einstellung der Konsole auf der Profilseite, mit dem Hinweis, dass die Sicht noch nicht voll nutzbar ist. Ohne Anmeldung gilt immer die Sicht von den Dingen her. Was zur Sicht vom Tun her vorliegt, hält [vom-tun-her.md](../vom-tun-her.md) fest.
2. **Fünf Blätter ohne Knospen.** Material oben, dann im Uhrzeigersinn Termine, News, Communities, Personen. Zeilenweise von links nach rechts gelesen ergibt das Material, Personen, Termine, Communities, News; in dieser Reihenfolge stehen auch die Streifen am Rand. Jedes Blatt führt direkt zu seinem Ding.
3. **Personen und Communities statt Menschen.** Personen tragen das Rotbraun, das bisher Menschen trug. Communities tragen das Violett, das bisher Aktivitäten trug.
4. **Aktivitäten ist kein Blatt.** Interaktion gehört zu jedem Ding. Die Seite der Aktivitäten bleibt bestehen; wo das öffentliche Gespräch sichtbar wird, ist offen.
5. **Streifen am Rand.** Personen: finden und kontaktieren. Communities: finden und mitgestalten. Der erste Weg eines Streifens geht immer. Der zweite (teilen, kontaktieren, eintragen, mitgestalten, schreiben) braucht die Anmeldung und ist bis dahin grau.
6. **Ein kurzer Satz je Blatt.** Die Erläuterung neben der Blume sagt, was man dort erwarten kann. Beispiel-Einträge und Listen mit Neuem entfallen.
7. **Versuch: die große Blume stellt die kleine vor.** Fährt der Zeiger auf der Startseite über ein Blatt, fährt die kleine Blume am Rand heraus und dreht dieses Blatt zu den Streifen. Alle fünf Streifen stehen da, nur der des Blatts trägt Farbe, die anderen sind grau. Sie bleiben stehen, wenn der Zeiger die Blume verlässt, und lassen sich bedienen. Ein Klick auf die kleine Blume räumt sie weg. Nur mit Maus und breitem Schirm, nur solange die Navigation geschlossen ist. Trägt der Versuch nicht, entfällt er.
8. **Standort auf der Seite des Dings.** Wer über die Blume oder einen Streifen zu Material, Personen, Terminen, Communities oder News geht, sieht dort links dieselbe Reihe in schmaler Form: nur die Namen, der eigene farbig, die anderen grau. Die Wege zeigen sich beim Überfahren. Das gilt erst ab 1400 Pixeln Breite, weil die Reihe sonst über dem Inhalt läge.
9. **Die Blume im Ökosystem folgt.** Sie zeigt dieselben fünf Blätter in denselben Farben. Die Wahl zwischen Personen und Communities in einem Blatt entfällt, das Blatt Aktivitäten ebenso.

## Folgen
- „Kontaktieren“ und „mitgestalten“ führen vorerst auf dieselbe Seite wie „finden“. Einen Chat mit Personen oder in Communities gibt es noch nicht.
- Im Ökosystem ist das Protokoll der Aktivitäten nicht mehr zu sehen. Die Seite der Aktivitäten ist von keinem Blatt aus erreichbar, nur angemeldet über „Mein ReliHub“ und über ihre Adresse.
- Eine früher im Browser gemerkte Sicht vom Tun her gilt nicht weiter.
- Die schmale Ansicht ist nicht neu gestaltet. Dort fährt nichts seitlich heraus.
