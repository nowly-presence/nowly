---
title: Festlegen, was Discord zeigt
description: Elemente einer Seite wählen, Statuszeilen schreiben sowie Bild, Schaltflächen und Zeit im Präsenz-Creator von Nowly (Beta) einstellen.
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Für jede [Seite](/guides/presence-creator-pages) wählst du, welche Informationen gelesen werden und wie sie auf Discord erscheinen.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Discord-Verbindung.

## Elemente auf der Seite wählen

1. Öffne im aktuellen Tab eine passende Seite der Website.
2. Wähle unter **Seitenelemente** die Option **Auswählen**.
3. Zeige auf das Gewünschte. Die Pfeiltasten nach oben und unten erweitern oder verkleinern die Auswahl. Klicke oder drücke die Eingabetaste zum Bestätigen, Escape zum Abbrechen. Die schwebende Leiste lässt sich verschieben, wenn sie stört.
4. Wähle in **Element benennen**, ob es als **Text**, **Bild** oder **Link** gelesen wird, benenne es und bestätige.

![Fenster zum Benennen eines Elements nach der Auswahl](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Ein kurzer Name macht das Element zur Variable (Name this element).")

Der Name behält nur Buchstaben und Ziffern; nicht lateinische Zeichen werden entfernt. Verwende ihn in deinen Texten in geschweiften Klammern, etwa `{title}`. Wähle bei einem Bild oder Link das Bild oder den Link selbst, nicht einen Block darum. Bilder brauchen eine `https`-Adresse.

Ist etwas schwer anzuklicken, bietet **Weitere Information** den Tab-Titel sowie Titel, Beschreibung oder Bild der Linkvorschau an. Nicht jede Website liefert diese Angaben. Eine Seite kann bis zu 12 Elemente haben, und Inhalte in eingebetteten Frames lassen sich nicht auswählen. **Seitenadresse** liefert die vollständige Adresse der Seite mit ihren Teilen nach `?` und `#`. Sie wird auf deinem Rechner gelesen und erreicht Discord nur, wenn du sie in einem Text oder Link verwendest.

Um einen Text vor der Verwendung zu bereinigen, wähle am Element **title umwandeln** (die Aktion trägt den Namen des Elements). Füge mit **Baustein hinzufügen** nacheinander Bausteine hinzu, um den Text zu teilen, zu ersetzen, zu extrahieren, die Schreibweise zu ändern oder zu begrenzen, bis zu 8 Bausteine. **In Teile aufteilen** erstellt mehrere Elemente auf einmal, zum Beispiel mit **3 Elemente erstellen**. Siehe [Text bereinigen](/guides/presence-creator-clean-text).

> Jedes Element behält einen **Beispielwert** von der Seite. Er wird im Entwurf gespeichert, bei aktivierter Synchronisierung abgeglichen und mit der Präsenz gesendet. Wähle nichts Persönliches oder Privates: deinen Namen, eine E-Mail-Adresse, private Nachrichten.

## Die zwei Zeilen schreiben

![Elemente title, channel und thumbnail mit den Zeilen Watching {title} und by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Verbinde eigene Wörter mit Elementen der Seite.")

Die **Erste Zeile** ist Pflicht, die **Zweite Zeile** freiwillig, jeweils höchstens 128 Zeichen. **Einfügen** fügt ein Element an der Cursorposition ein. Zum Beispiel `Schaut {title}` und `von {channel}`.

Fehlt auf der Seite ein Element, das die erste Zeile verwendet, wird für diese Seite **keine Aktivität angezeigt**, außer eine [Bedingung](/guides/presence-creator-conditions) ersetzt diese Zeile.

## Großes Bild, Schaltflächen und Zeit

![Bildauswahl, Schaltfläche Watch video und Einstellung der angezeigten Zeit](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Stelle großes Bild, Schaltflächen und Zeit ein.")

| Großes Bild | Ergebnis |
| --- | --- |
| Logo | Dein Logo, standardmäßig gewählt |
| Auf der Seite | Ein auf der Seite gewähltes Bild |
| Adresse | Deine eigene `https`-Adresse, die `{variables}` enthalten darf |

Fehlt ein Wert, den das Bild braucht, wird das Logo verwendet.

Du kannst bis zu **zwei Schaltflächen** hinzufügen, jede mit Name (höchstens 32 Zeichen) und Link: **Aktuelle Seite** (ohne den Teil nach `?`), ein Link über **Auf der Seite** oder eine eigene `https`-Adresse. Eine Schaltfläche entfällt, solange ein benötigter Wert fehlt. Nutzer erhalten die Einstellung **Schaltflächen anzeigen**, die standardmäßig an ist.

Unter **Angezeigte Zeit** zählt **Verbrachte Zeit** die Zeit auf der Seite. **Medienfortschritt** folgt dem ersten Video- oder Audioplayer der Seite und nutzt ohne Player die Zeit auf der Seite. Discord zeigt immer eine Zeit.

Dann [testest du die Seite](/guides/presence-creator-test-troubleshooting).
