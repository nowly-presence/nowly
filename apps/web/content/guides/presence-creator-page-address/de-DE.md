---
title: Die Seitenadresse im Status verwenden
description: Nimm einen Teil der Seitenadresse, etwa eine Kennung oder einen Suchbegriff, als Seitenelement und nutze ihn in Texten, Links und Bedingungen im Presence-Creator von Nowly (Beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Manche Informationen stehen nur in der Adresse: eine Video-Kennung, ein Benutzername, ein Suchbegriff. Der Creator kann sie wie jedes andere [Seitenelement](/guides/presence-creator-page-content) lesen.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die Entwicklungsvorschau von Nowly auf Englisch mit simulierten Daten, keine echte Discord-Verbindung.

## Einen Teil der Adresse nehmen

1. Wähle unter **Seitenelemente** die Option **Weitere Information** und dann **Ein Teil der Adresse**.
2. Wähle **Ein Teil des Pfads** und die **Nummer des Teils** oder **Ein ?-Parameter** und den **Name des Parameters**.
3. Gib einen **Name** an und wähle **Speichern**. **Auf der Seite gefunden** zeigt den Wert, der in deinem geöffneten Tab gelesen wurde.

Bei `https://site.com/watch/abc123?t=5` ist Teil 1 `watch`, Teil 2 `abc123` und der Parameter `t` hat den Wert `5`. Ein fehlender Teil ergibt einen leeren Wert, der als fehlend gilt. Mit der Bearbeiten-Schaltfläche kannst du das Element wieder öffnen und den Teil ändern.

![Blatt Teil der Adresse mit Nummer und Name](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Blatt Teil der Adresse mit Nummer und Name.")

![Liste der Seitenelemente mit dem aus der Adresse gelesenen Element](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Liste der Seitenelemente mit dem aus der Adresse gelesenen Element.")

## Die vollständige Seitenadresse hinzufügen

1. Wähle unter **Seitenelemente** die Option **Weitere Information**.
2. Wähle unter **Versteckte Infos der Seite** die Option **Seitenadresse**.

![Blatt mit versteckten Seiteninformationen](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Blatt mit versteckten Seiteninformationen.")

Dieses Element enthält die vollständige Adresse, auch die Teile nach `?` und `#`. Das unterscheidet sich von der Adresse einer erkannten Seite, die nur den Pfad vergleicht und alles nach `?` ignoriert (siehe [Detailseite und Profil unterscheiden](/guides/presence-creator-detail-vs-profile)).

Die Adresse wird auf deinem Gerät gelesen. Sie erreicht Discord nur, wenn du sie in einen Text oder Link einfügst. Verwende also nur, was du auf deinem Profil zeigen möchtest.

![Liste der Seitenelemente mit der Seitenadresse](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Liste der Seitenelemente mit der Seitenadresse.")

## Einen Teil auslesen

Wähle den Zauberstab neben dem Element und füge Bausteine hinzu (siehe [Einen Text bereinigen und aufteilen](/guides/presence-creator-clean-text)). Nimm `https://site.com/watch/abc123?t=5`:

- **Das Muster ... finden** mit `/watch/([^/?#]+)` behält `abc123`: den Teil in Klammern.
- Oder **Behalte, was nach ... steht** mit `/watch/`, dann **Bei ... teilen** mit `?` und den ersten Teil behalten: ebenfalls `abc123`.
- **Das Muster ... finden** mit `[?&]t=(\d+)` behält `5`, den Wert des Parameters `t`.

**Beispiel** beginnt mit der Adresse, die beim Auswählen des Elements gelesen wurde. Gib eine andere Adresse ein, um deine Bausteine auszuprobieren. Ein Baustein, der nichts findet, ergibt ein leeres Ergebnis, das als fehlend gilt.

## Das Ergebnis verwenden

- In einem Text schreibst du den Elementnamen in geschweiften Klammern, etwa `{videoId}`.
- In einem Schaltflächen- oder Bildlink nutzt du einen eigenen Link, der mit `https://` beginnt, etwa `https://site.com/watch/{videoId}`. Schaltfläche oder Bild werden ausgelassen, solange der Wert fehlt.
- In einer [Bedingung](/guides/presence-creator-conditions) wählst du das Element unter **Seitenelement**, zum Beispiel Adresse **enthält** `/live/`.

Prüfe die Werte mit dem [Live-Test](/guides/presence-creator-test-troubleshooting) auf einer echten Seite.
