---
title: Seiten einer Website hinzufügen
description: Adressen abgleichen, Seiten ordnen, Stöbern einrichten und den Aktivitätstyp wählen im Präsenz-Creator von Nowly (Beta).
category: creator
order: 3
updated: 2026-11-28
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code
---

Eine Präsenz zeigt je nach Seitenart etwas anderes: ein Video, eine Suche, ein Profil. Im Schritt **Erkannte Seiten** beschreibst du mindestens eine und höchstens 20 Seiten.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Discord-Verbindung.

![Schritt der erkannten Seiten mit den Seiten Video und Search und der Option zum Stöbern](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Deine Seiten in der Reihenfolge, in der sie geprüft werden.")

## Eine Seite hinzufügen

Wähle **Seite hinzufügen** und gib ihr einen Namen (höchstens 40 Zeichen), eine Adresse und einen Aktivitätstyp.

![Oberer Teil des Seiteneditors mit dem Namen Video, der Adresse /watch und dem Aktivitätstyp](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Lege Seitenname, Adresse und Aktivitätstyp fest.")

Die Adresse ist der Teil nach der Domain, etwa `/watch`. Der Teil nach `?` wird nicht verglichen.

| Abgleichsart | Die Seite gilt, wenn die Adresse |
| --- | --- |
| Beginnt mit | mit deinem Text anfängt |
| Ist genau | dein Text ist, mit oder ohne abschließendes `/` |
| Enthält | deinen Text irgendwo enthält |
| Alle Seiten | eine beliebige Adresse der Website ist |

- Mit **Adresse hinzufügen** deckt eine Seite bis zu 10 Adressen derselben Abgleichsart ab, etwa `/movie/` und `/tv/`. Eine davon genügt.
- **Adresse des aktuellen Tabs verwenden** füllt das Feld aus dem geöffneten Tab. Dieser muss auf der ersten Website deiner Liste sein.
- Fügst du eine vollständige Adresse ein, bleibt nur der Pfad. Eine Adresse einer anderen Website wird gemeldet.

## Seiten ordnen

Nowly prüft die Seiten von oben nach unten und nimmt die **erste passende**. Ziehe sie so, dass die genauesten zuerst stehen. Eine Seite mit leerer Adresse oder mit **Alle Seiten** passt auf alles: Sie muss zuletzt stehen.

## Andere Seiten der Website

Aktiviere **Andere Seiten der Website**, um auf Seiten, die zu keiner deiner Seiten passen, den Namen der Präsenz mit der Zeile „Stöbert“ zu zeigen. Wer die Präsenz installiert, erhält die Einstellung **Surfaktivität anzeigen**, die **standardmäßig aus** ist.

## Aktivitätstyp

| Typ | Geeignet für |
| --- | --- |
| Schaut | Videos, Serien und Streams |
| Hört | Musik, Podcasts und Radio |
| Spielt | Spiele und alles andere |
| Tritt an | Wettkämpfe und Turniere |

## Speichern oder abbrechen

Änderungen an einer Seite werden zurückgehalten, bis du sie bestätigst. **Speichern und nächster Schritt** speichert und geht weiter zu **Prüfen und senden**; mit **Zurück** kommst du zu deinen Seiten zurück. **Abbrechen** verwirft die Änderungen. Verlässt du die Seite anders, fragt der Creator: **Speichern** oder **Verwerfen**.

Die Speicherschaltfläche bleibt deaktiviert, solange die Seite ein Problem hat, etwa eine leere erste Zeile. Danach [wählst du, was Discord zeigt](/guides/presence-creator-page-content).
