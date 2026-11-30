---
title: Eine Discord-Präsenz ohne Programmieren erstellen
description: Eine Website mit dem Präsenz-Creator von Nowly (Beta) auf Discord zeigen: Voraussetzungen, die sechs Schritte und ein erstes Beispiel, ganz ohne Code.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Eine Präsenz sagt Nowly, was Discord zeigen soll, während du eine Website nutzt. Mit dem Präsenz-Creator baust du sie direkt in der Erweiterung: Du fügst Bilder und Texte hinzu und klickst dann auf der Seite an, was Discord anzeigen soll. Den Code erzeugt Nowly.

> Der Präsenz-Creator ist in der **Beta**: Einige Ansichten und Regeln können sich noch ändern. Die Screenshots zeigen die englische Entwicklungsvorschau von Nowly mit simulierten Daten. Sie veranschaulichen die Oberfläche der Erweiterung, keine echte Discord-Verbindung.

## Bevor du beginnst

- Nutze Nowly **2.6.0 oder neuer** in einem Desktop-Browser: Chrome, ein anderer Chromium-Browser oder Firefox. Firefox für Mobilgeräte kann die Erweiterung nicht ausführen.
- Zum Erstellen und Bearbeiten von Entwürfen brauchst du kein Konto. Um [deine Präsenz zu senden](/guides/presence-creator-submit), ist ein mit Discord angemeldetes Nowly-Konto nötig.
- Zum Testen auf deinem Profil öffnest du **Nowly Desktop** und die Discord-Desktop-App. Neu bei Nowly? Folge [Nowly einrichten](/guides/set-up-nowly).
- Wähle eine Website, die noch nicht in der Bibliothek ist: Zwei Präsenzen können nicht denselben Namen haben.

## Den Creator öffnen

![Tab zum Erstellen mit der Willkommenskarte und der Schaltfläche für eine neue Präsenz](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Beginne im Tab Erstellen (Create) mit der Schaltfläche New presence.")

1. Öffne das Seitenpanel von Nowly und dann den Tab **Erstellen**. Die Ansicht heißt **Präsenz erstellen** und trägt das Abzeichen **Beta**.
2. Wähle **Neue Präsenz**.

Wenn eine Suche in der Bibliothek nichts findet, führt auch die Schaltfläche **Präsenz erstellen** dorthin. Fehlt der Tab, prüfe **Einstellungen**, **Navigation**: Er lässt sich ausblenden.

## Die sechs Schritte

| Schritt | Was du tust | Anleitung |
| --- | --- | --- |
| Bilder | Banner, Logo und Symbol hinzufügen | [Bilder und Identität](/guides/presence-creator-identity) |
| Identität | Dienst benennen, Websites, Farbe und Kategorie angeben | [Bilder und Identität](/guides/presence-creator-identity) |
| Sprache | Schreibsprache und Übersetzung wählen | [Sprachen](/guides/presence-creator-identity) |
| Beschreibungen | Die Präsenz für die Bibliothek beschreiben | [Beschreibungen](/guides/presence-creator-identity) |
| Erkannte Seiten | Festlegen, welche Seiten zählen und was Discord zeigt | [Seiten](/guides/presence-creator-pages) |
| Prüfen und senden | Alles prüfen und senden | [Prüfung](/guides/presence-creator-submit) |

## Ein erstes Beispiel

Nehmen wir eine Videoseite. Ersetze die Beispielwerte durch deine eigenen.

1. Füge die drei Bilder hinzu und bestätige, dass du das Banner verwenden darfst.
2. Gib den Namen des Dienstes und seine Domain ein, zum Beispiel `example-tube.com`.
3. Behalte **Automatisch übersetzen**, um nur in einer Sprache zu schreiben.
4. Schreibe eine Kurzbeschreibung und mindestens eine Funktion.
5. Wähle **Seite hinzufügen**, nenne die Seite Video und gib die Adresse `/watch` ein.
6. Öffne ein Video im aktuellen Tab, wähle **Auswählen**, klicke den Titel an und nenne ihn `title`. Die Anleitung [Seiteninhalt](/guides/presence-creator-page-content) erklärt diesen Schritt.
7. Schreibe `Schaut {title}` als erste Zeile.
8. Wähle unter **Live-Test** die Option **Testen**, um [das Ergebnis zu prüfen](/guides/presence-creator-test-troubleshooting).

## Zwischen den Schritten wechseln

**Nächster Schritt** bleibt deaktiviert, solange der aktuelle Schritt ein Problem hat: Die Meldung über den Schaltflächen sagt, was zu korrigieren ist. Die Schrittauswahl oben öffnet **Springen zu**, von wo du jeden Schritt und jede Seite erreichst. **Später weitermachen** verlässt den Creator. Dein Entwurf wird beim Schreiben im Browser gespeichert; Änderungen an einer Seite werden gespeichert, wenn du sie bestätigst.

Später kannst du den Status mit [Bedingungen](/guides/presence-creator-conditions) je nach Seite ändern. Wenn du lieber Code schreibst, lies [Erstelle deine erste Nowly-Presence](/guides/create-your-first-presence).
