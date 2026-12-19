# Architekturentscheidungen (ADR)

Hier liegen die Grundentscheidungen von rpi-virtuell, erst des Prototyps, jetzt der App, als kurze, nummerierte Dokumente. Sie sind Referenzpunkte: Wer eine Entscheidung ändern will, schreibt ein neues ADR, das das alte ersetzt, statt das alte umzuschreiben. So bleibt nachvollziehbar, was wann aus welchem Grund galt.

## Vorlage

```markdown
# ADR-000N: Titel

## Status
angenommen · TT.MM.JJJJ · Entscheidung der Maintainer · Bezug: Issue `<id>` (gitworkshop)
(oder: vorgeschlagen · ersetzt durch ADR-000M)

## Kontext
Was war die Ausgangslage, welches Issue oder welche Frage hat die Entscheidung ausgelöst?

## Entscheidung
Was gilt ab jetzt, in ganzen Sätzen. Verworfene Alternativen mit einem Satz, warum nicht.

## Folgen
Was ändert sich für Prototyp, Daten und Weiterentwicklung; was wird dadurch leichter oder schwerer.
```

Regeln: Deutsch; Produktsicht (keine Projektverwaltung, keine Berichtsbezüge); keine Bewertungen von Personen, Rollen und Nostr-Handles statt Namen.

## Liste

| Nr. | Titel | Status |
|---|---|---|
| [0001](0001-farbsystem.md) | Farbsystem: Fünf-Bereiche-Ontologie, FOERBICO-Blau und -Orange, Kontrastregel | angenommen |
| [0002](0002-instanzen-als-nachbau.md) | Instanzen als Nachbau im Hub | angenommen |
| [0003](0003-teilen-in-communities.md) | Teilen in Communities nach dem edufeed-Modell | angenommen |
| [0004](0004-newsletter-als-nip-b0.md) | Newsletter einer Community als NIP-B0-Lesezeichen | angenommen |
| [0005](0005-artikel-im-finden.md) | Artikel und Nachrichten gehören zu „finden“ | angenommen |
| [0006](0006-live-daten-mit-rueckfall.md) | Live-Daten mit Schnappschuss als Rückfall, Kennzeichnung „Nachbau“ (ersetzt Punkt 1 von ADR-0002) | angenommen |
| [0007](0007-inhalte-aus-events.md) | Inhalte aus Events: Seiten, Beiträge, Materialien, Lizenzstand | angenommen |
| [0008](0008-community-inhalte-und-listen.md) | Community-Inhalte und Listen: Kataloge, Sammlung, Fortbildungskalender, Personen | angenommen |
| [0009](0009-beziehungsgefuege-mitmachen-anmeldung.md) | Beziehungsgefüge, Mitmachen, Zuschnitt, Anmeldung | angenommen |
| [0010](0010-vier-plus-ich.md) | Vier plus ich: Konsole nach Menschen, Communities, Materialien, Terminen und „ich“; Graustufen; Startseite mit Vorschau und Themen | angenommen als Entwurfsrunde |
| [0011](0011-matrix-dinge-und-aktionsformen.md) | Matrix aus Dingen und Aktionsformen: drei Ebenen, konkrete Knospen, umkehrbare Sicht, „Ich möchte“ in der Mitte | Entwurf |
| [0012](0012-oekosystem-als-blume.md) | Ökosystem als Blume mit Kelch: gewählter Eintrag in der Mitte, Verbundenes in den Blättern, Handlungen im Kelch | Entwurf |
| [0013](0013-mitte-plus-vier.md) | Mitte plus vier: der Ort in der Mitte, oben ich, ringsum die vier Dinge; Blume mit Instanz in der Mitte als mitwanderndes Zeichen; erstes Beispiel relilab | Entwurf |
| [0014](0014-stiel-mit-orten.md) | Stiel mit den Orten: die Orte der Leiste als Blätter am Stiel der Blume, aktueller Ort markiert; Hinweiszeile zum Filter bei relilab | Entwurf |
| [0015](0015-belegung-der-blume.md) | Belegung der Blume: ich, Menschen, Materialien, Termine, Artikel; Knospen als Wege (finden, teilen, erstellen, bearbeiten); Reagieren am Eintrag; umkehrbar vom Tun her mit denselben vier Wegen | Entwurf |
| [0016](0016-entwurfsvergleich-und-einstellbare-blume.md) | Entwurfsvergleich in fünf Versionen über eine Reiterzeile (Stand heute, rein und raus, Light, Suche zuerst, Leiste links); einstellbare Blume je Community am Beispiel relilab; Blütenreihe für die Orte | Entwurf |
| [0017](0017-eine-seite-suche-umschalter-blume.md) | Eine Seite statt fünf Versionen: Suchschlitz oben, der beim Tippen das Ökosystem öffnet; Umschalter über der Blume; Mitte als Anmeldung, angemeldet „Mein ReliHub“; ohne Anmeldung reduzierte Blume; eine Farbe je Inhaltsart | Entwurf |
| [0018](0018-blume-am-rand-wege-und-ranken.md) | Blume am linken Rand statt Blütenleiste: Wege als Streifen je Inhaltsart, Orte als Ranken, Orte laden im Rahmen; jeder Ort legt seine Wege selbst fest (eigene Seite, Datenraum oder eigener Ausschnitt); Räume im Hub als Feed mit Verweis | Entwurf |
| [0019](0019-oekosystem-blume-wie-grundnavigation.md) | Die Blume im Ökosystem trägt die fünf Blätter der Grundnavigation in deren Farben: Material, Termine, News, Aktivitäten, Menschen; Suche als Feld darüber; Links nennen ihr Ziel |
| [0020](0020-fuenf-dinge-ohne-schalter.md) | Nur von den Dingen her: kein Schalter auf der Startseite; fünf Blätter ohne Knospen (Material, Termine, News, Personen, Communities); Aktivitäten ist kein Blatt; ein kurzer Satz je Blatt; Versuch mit dem herausschauenden Streifen |
| [0021](0021-anmelden-mit-eigenem-schluessel.md) | Ohne Erweiterung anmelden mit dem eigenen Schlüssel oder seiner geschützten Fassung; der Schlüssel bleibt im Arbeitsspeicher des Tabs, wird nicht gespeichert und nicht versendet; die Erweiterung bleibt empfohlen; ändert ADR-0009 Punkt 5 |
| [0022](0022-vergleich-zweier-fassungen.md) | Zur Entscheidung: dieselbe Seite umschaltbar als „ReliHub“ oder als „rpi-virtuell“, mit Marke, Namen, Orten und eckigen Unterseiten; an den Daten ändert sich nichts |
| [0023](0023-eine-marke-rpi-virtuell.md) | Die Seite heißt rpi-virtuell: Fassung „ReliHub“ und Umschalter entfallen, „Netzwerk“ statt „Portal“, Zeichen ist die Blüte aus fünf Ringen, Kopfleiste blau; löst ADR-0022 ab |
| [0024](0024-zwischenspeicher-statt-schnappschuss.md) | Zwischenspeicher statt Schnappschuss: Events in IndexedDB, eine Abfrage je Ansicht, 60 s Ruhe nach jedem Versuch; `tools/schnappschuss.ts` entfällt; ersetzt Punkt 1 von ADR-0006 | angenommen |
| [0025](0025-signieren-mit-applesauce-signers.md) | Signieren mit applesauce-signers statt eigener Bündel; Schlüssel nur im Arbeitsspeicher, in der Sitzung nur `{ hex, art }`; Konto anlegen bleibt in `static/anmeldung.html`; ändert ADR-0021 Punkt 4 | angenommen |
