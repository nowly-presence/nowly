---
title: Einen Text bereinigen und aufteilen
description: Mache aus einem unordentlichen Titel einen sauberen Text mit fertigen Bausteinen, teile ihn in Teile auf und ordne die Bausteine per Drag-and-drop im Präsenz-Creator von Nowly (Beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

Ein Seitentitel enthält oft mehr, als du zeigen willst, etwa `NARUTO - Episode 12 | Site`. Du kannst aus einem Element Baustein für Baustein einen neuen Text bauen. Du brauchst mindestens ein [Seitenelement](/guides/presence-creator-page-content). Das ursprüngliche Element bleibt unverändert.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die Entwicklungsvorschau von Nowly auf Englisch mit simulierten Daten, keine echte Discord-Verbindung.

## Ein Element umwandeln

1. Wähle unter **Seitenelemente** den Zauberstab neben dem Element.
2. Der erste Baustein, **Starte mit** deinem Element, bleibt fest. Gib unter **Beispiel** einen Wert zum Ausprobieren ein: **Ergebnis** aktualisiert sich laufend.
3. Wähle **Baustein hinzufügen**, eine Kategorie und tippe auf einen Baustein. Er wird am Ende angefügt.
4. Fülle die Felder im Satz des Bausteins aus.
5. Prüfe den **Name** und wähle **Erstellen**.

Das neue Element nutzt du wie jedes andere: Schreibe seinen Namen in geschweiften Klammern, etwa `{episode}`, in einen Text.

![Umwandlungsblatt mit drei Blöcken](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Umwandlungsblatt mit drei Blöcken.")

## Fertige Bausteine

![Palette fertiger Blöcke](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Palette fertiger Blöcke.")

| Kategorie | Bausteine |
| --- | --- |
| **Teilen** | Bei ... teilen und den ... behalten; Behalte, was vor ... steht; Behalte, was nach ... steht; Behalte, was zwischen ... und ... steht |
| **Ersetzen** | ... durch ... ersetzen; ... am Anfang entfernen; ... am Ende entfernen |
| **Extrahieren** | Das Muster ... finden; Nur die Ziffern behalten |
| **Schreibweise** | In Kleinbuchstaben umwandeln; In GROSSBUCHSTABEN umwandeln; Ersten Buchstaben großschreiben |
| **Bereinigen** | Leerzeichen um den Text entfernen; Mehrfache Leerzeichen zusammenführen |
| **Begrenzen** | Auf ... Zeichen kürzen; Die ersten ... Wörter behalten |
| **Standard** | Wenn leer, ... verwenden |

- Ein Element hat bis zu 8 Bausteine, jedes Feld bis zu 64 Zeichen.
- Der zu behaltende Teil kann der erste, der zweite, der letzte oder eine Nummer von 1 bis 20 sein.
- **Das Muster ... finden** nimmt einen regulären Ausdruck, Groß- und Kleinschreibung wird ignoriert. Es behält die erste Gruppe in Klammern, ohne Gruppe den ganzen Treffer.
- **Auf ... Zeichen kürzen** akzeptiert 1 bis 128 Zeichen und hängt beim Kürzen Auslassungspunkte an. **Die ersten ... Wörter behalten** akzeptiert 1 bis 32.
- Ergebnisse werden von Leerzeichen am Rand befreit, ein leeres Ergebnis gilt als fehlend. Mit **Wenn leer, ... verwenden** hast du immer einen Text.
- Ein Baustein mit leerem Feld oder ungültigem Muster wird rot und blockiert **Erstellen**.

## Beispiel

Mit dem Titel `NARUTO - Episode 12 | Site`:

1. **... am Ende entfernen** mit ` | Site` ergibt `NARUTO - Episode 12`.
2. **Bei ... teilen und den ... behalten** mit ` - ` und dem zweiten Teil ergibt `Episode 12`.
3. **Nur die Ziffern behalten** ergibt `12`.

![Live-Vorschau eines Beispiels und seines Ergebnisses](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Live-Vorschau eines Beispiels und seines Ergebnisses.")

## Per Drag-and-drop ordnen

Jeder Baustein arbeitet mit dem Ergebnis des Bausteins darüber. Ziehe einen Baustein am Griff (**Zum Umsortieren ziehen**) oder wähle ihn aus und nutze die Pfeiltasten nach oben und unten. Der erste Baustein bleibt fest.

Die Reihenfolge zählt. Steht im Beispiel **Nur die Ziffern behalten** zuerst, bleibt `12`, und das Teilen findet sein Trennzeichen nicht mehr: Das Ergebnis ist leer.

## In Teile aufteilen

Enthält ein Text mehrere Stücke, etwa `Naruto - Episode 12 - Site`, erstelle sie alle auf einmal:

1. Wähle im Umwandeln-Fenster **In Teile aufteilen**.
2. Lege das **Trennzeichen** (standardmäßig ` - `) und die **Anzahl der Teile** von 2 bis 6 fest. Jedes Teil zeigt seinen Wert für das Beispiel.
3. Wähle die Schaltfläche zum Erstellen, etwa **3 Elemente erstellen**.

Du erhältst ein Element pro Teil, benannt nach dem Original und der Teilnummer. Auf der Seite muss dafür Platz sein. Prüfe am Ende mit dem [Live-Test](/guides/presence-creator-test-troubleshooting).

![Bereich In Teile aufteilen mit einem Element pro Teil](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Bereich In Teile aufteilen mit einem Element pro Teil.")
