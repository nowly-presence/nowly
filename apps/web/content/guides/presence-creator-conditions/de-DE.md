---
title: Den Status mit Bedingungen ändern
description: Trifft ein Seitenelement eine Regel, ändere Texte, Bilder oder Schaltflächen oder blende die Aktivität aus, mit dem Präsenz-Creator (Beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Eine Bedingung ändert den Status je nach Inhalt der Seite: ein anderer Text bei einem Livestream, eine ausgeblendete Schaltfläche oder gar keine Aktivität. Du brauchst mindestens ein [Seitenelement](/guides/presence-creator-page-content).

> Der Creator ist in der **Beta**. Der Screenshot zeigt die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Discord-Verbindung.

![Bedingungseditor: Enthält title lo-fi, wird die zweite Zeile geändert](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Enthält title den Text lo-fi, ändere die zweite Zeile.")

## Eine Bedingung erstellen

1. Suche im Seiteneditor **Bedingungen** und wähle **Hinzufügen**.
2. Wähle unter **Wenn** das Feld **Seitenelement**, die Einstellung **Wert lesen als**, den Vergleich und bei Bedarf den Wert.
3. Wähle unter **Dann** die Option **Aktion hinzufügen**.
4. Aktiviere bei Bedarf **Sonst**, um zu handeln, wenn die Bedingung nicht zutrifft.
5. Wähle **Fertig**.

Um mehrere Dinge gleichzeitig zu prüfen, wähle **Test hinzufügen** (höchstens 4 Tests). **Tests verknüpfen** legt fest, ob die Regel **Und** (alle Tests sind wahr) oder **Oder** (mindestens einer ist wahr) verlangt. Die Wahl gilt für alle Tests der Regel, und **Diesen Test entfernen** löscht einen.

![Bedingung mit zwei Tests, verbunden durch Und](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Bedingung mit zwei Tests, verbunden durch Und.")

Der Satz unter der Regel prüft sie mit dem Beispielwert, der beim Auswählen des Elements gespeichert wurde. Für die aktuelle Seite nutzt du den [Live-Test](/guides/presence-creator-test-troubleshooting).

Ein Teil der Seitenadresse, etwa eine Kennung, ist ebenfalls ein Seitenelement: siehe [Die Seitenadresse in einem Status verwenden](/guides/presence-creator-page-address).

## Vergleiche

| Gelesen als | Mögliche Vergleiche |
| --- | --- |
| Text | enthält, enthält nicht, ist, ist nicht, beginnt mit, endet mit, entspricht dem Muster, ist leer, ist nicht leer |
| Zahl | ist größer als, ist mindestens, ist kleiner als, ist höchstens, ist gleich, ist ungleich, liegt zwischen |
| Boolesch | ist auf der Seite, ist nicht auf der Seite |

- Textvergleiche ignorieren Groß- und Kleinschreibung sowie Leerzeichen am Rand. Das Muster ist ein regulärer Ausdruck, ebenfalls ohne Beachtung der Schreibung.
- Eine Zahl behält nur Ziffern, Punkte und Minuszeichen: `1,284` wird als 1284 gelesen, aber `1,5` als 15 und `1.2K` als 1.2.
- Ein fehlendes Element ist leerer Text und keine Zahl. Verneinende Vergleiche wie **enthält nicht** oder **ist ungleich** treffen dann zu.
- Ein boolescher Vergleich prüft nur, ob das Element einen Wert hat.

## Aktionen

| Gruppe | Das kannst du ändern |
| --- | --- |
| Texte | Erste Zeile, zweite Zeile, Aktivitätsname, Text beim Zeigen auf das große Bild |
| Bilder | Großes Bild, kleines Bild (auch dein Symbol) |
| Aktivität | Aktivitätstyp, angezeigte Zeit |
| Schaltflächen | Schaltfläche ausblenden, ihren Text oder Link ändern |
| Präsenz | Aktivität ausblenden |

## Reihenfolge und Grenzen

Bedingungen werden nach dem normalen Status der Seite von oben nach unten gelesen. Ändern zwei dasselbe, **gewinnt die letzte**. **Präsenz ausblenden** entfernt die Aktivität, egal was danach folgt.

Eine Seite kann 10 Bedingungen haben, jeder Zweig 8 Aktionen, ein Vergleichswert 128 Zeichen. Eine unvollständige Bedingung oder eine mit Verweis auf ein entferntes Element oder eine entfernte Schaltfläche blockiert das Senden, bis du sie korrigierst.
