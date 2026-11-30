---
title: Testen und Probleme lösen
description: Live-Test nutzen, das Ergebnis auf deinem Discord zeigen und fehlende Elemente oder Adressen im Präsenz-Creator von Nowly (Beta) beheben.
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Teste jede Seite auf der echten Website, bevor du [deine Präsenz sendest](/guides/presence-creator-submit).

> Der Creator ist in der **Beta**. Der Screenshot zeigt die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Discord-Verbindung.

## Einen Live-Test starten

![Live-Test einer Seite mit der Discord-Vorschau](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "Die Vorschau folgt dem Inhalt des aktuellen Tabs.")

1. Öffne die Seite der Website im aktuellen Tab.
2. Wähle im Seiteneditor unter **Live-Test** die Option **Testen**.
3. Der Creator liest den Tab etwa alle 3 Sekunden und aktualisiert die Vorschau.
4. Wähle **Stoppen**, wenn du fertig bist.

Aktiviere **Auf meinem Discord zeigen**, um das Ergebnis auf deinem Profil zu sehen. **Nowly Desktop** muss verbunden und das Teilen darf nicht pausiert sein. Die Anzeige gilt nur während des Tests, danach kehrt deine gewohnte Aktivität zurück. Logo und Symbol werden bei diesem Test nicht gesendet, weil sie noch nicht online sind.

## Was der Test nicht abdeckt

- Er prüft nur die Seite, die du gerade bearbeitest. Er zeigt nicht, ob eine weiter oben stehende Seite auch passt.
- Er zeigt nicht den Status für [andere Seiten der Website](/guides/presence-creator-pages).
- Die Vorschau kann erscheinen, obwohl ein Element der ersten Zeile fehlt. Die veröffentlichte Präsenz zeigt dann nichts, außer eine Bedingung ersetzt diese Zeile.

## Warnungen

| Meldung | Was zu tun ist |
| --- | --- |
| Der aktuelle Tab passt nicht zur Adresse dieser Seite. | Adresse und Abgleichsart prüfen oder die richtige Seite öffnen |
| {title} wurde auf der Seite nicht gefunden. | Eine Seite mit dem Element öffnen oder es neu auswählen |
| Öffne die Website zuerst im aktuellen Tab. | Zum Tab der Website wechseln |
| Nowly erreicht diesen Tab nicht. Lade die Seite neu und versuche es erneut. | Seite neu laden |
| Das Teilen ist pausiert. Setze es fort, um auf Discord zu testen. | Teilen fortsetzen |
| Nowly Desktop ist nicht verbunden. | Nowly Desktop öffnen und die Verbindung prüfen |

## Häufige Probleme

- **Ein Tab war schon vor der Installation oder Aktualisierung von Nowly offen.** Lade ihn neu.
- **Ein Element wird nicht mehr gefunden.** Es wird über das HTML der Website gesucht. Nach einer Layoutänderung entfernst du es und wählst es neu aus.
- **Ein Element lässt sich nicht auswählen.** Inhalte in eingebetteten Frames (iframe) können nicht gelesen werden. Tab-Titel oder Linkvorschau können helfen.
- **Der Medienfortschritt stimmt nicht.** Nur der erste Video- oder Audioplayer der Hauptseite wird gelesen.
- **Ein Bild oder Link bleibt leer.** Wähle das Bild oder den Link selbst. Bilder müssen `https` verwenden.
- **Nichts erscheint.** Prüfe die erste Zeile und jede [Bedingung](/guides/presence-creator-conditions), die die Aktivität ausblendet.
- **Nächster Schritt ist deaktiviert.** Behebe die Meldungen über den Schaltflächen.

Wenn der Creator funktioniert, Discord aber leer bleibt, folge der [Anleitung zur Fehlersuche bei Rich Presence](/guides/rich-presence-not-showing).
