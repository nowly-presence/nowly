---
title: Bilder, Identität, Sprachen und Beschreibungen
description: Bildgrößen, Regeln für Name und Domain, automatische oder manuelle Übersetzung und Längen der Beschreibungen im Präsenz-Creator (Beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

Die ersten vier Schritte im [Präsenz-Creator](/guides/create-presence-without-code) legen fest, wie deine Präsenz in der Bibliothek und auf Discord aussieht.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Discord-Verbindung.

## Grafiken

![Schritt für Grafiken mit hinzugefügtem Banner, Logo und Symbol](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Füge im Schritt Visuals Banner, Logo und Symbol (Icon) hinzu.")

| Bild | Endgröße | Regeln |
| --- | --- | --- |
| Banner | 1920 x 1080, JPG | Zugeschnitten, um den Rahmen zu füllen |
| Logo | 300 x 300, PNG | Mit Hintergrund, zugeschnitten auf das Quadrat |
| Symbol | 128 x 128, PNG | Transparenter Hintergrund, in das Quadrat eingepasst |

Du kannst PNG-, JPEG-, WebP- oder SVG-Dateien mit höchstens **12 MB** pro Datei importieren. Nowly passt die Größe an. Musste ein Bild vergrößert werden, warnt ein Hinweis vor möglicher Unschärfe. Ein Symbol mit undurchsichtigen Rändern wird abgelehnt.

Außerdem musst du ankreuzen, dass das Banner lizenzfrei ist oder vom Dienst bereitgestellt wird und dass du es verwenden darfst.

## Identität

![Schritt zur Identität mit Example Tube, example-tube.com, einer Farbe und einer Kategorie](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Gib Name, Websites, Hauptfarbe und Kategorie des Dienstes an.")

- **Name des Dienstes**: 1 bis 40 Zeichen. Buchstaben, Ziffern, Leerzeichen und `. + ! & ' -` sind erlaubt, am Anfang steht ein Buchstabe oder eine Ziffer. Der Name darf noch nicht von einer Präsenz der Bibliothek verwendet werden.
- **Websites**: Füge mindestens eine Domain hinzu, ohne `https://` und `www`. Subdomains sind eingeschlossen. Höchstens 10 Domains werden akzeptiert.
- **Hauptfarbe**: wird aus deinem Logo vorgeschlagen und lässt sich ändern.
- **Kategorie**: Streaming, Musik, Video, Social, Gaming, Tools, KI, Lernen, Kreativ oder Sonstiges.

Einen Autor gibst du nicht ein: Beim Senden wird dein Konto als Autor angezeigt.

## Sprache

![Schritt zur Sprache mit Schreibsprache und Übersetzungsauswahl](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Wähle die Schreibsprache und dann, wie die anderen Sprachen entstehen.")

Die Option **Schreibsprache** wird aus deinem Browser erkannt. Wähle dann eine Möglichkeit:

- **Automatisch übersetzen**: Du schreibst nur in dieser Sprache. Nowly übersetzt vor der Veröffentlichung mit Microsoft Azure AI Translator in alle Sprachen der Website. Namen in geschweiften Klammern wie `{title}` bleiben erhalten. Ist eine Übersetzung zu lang, behält eine Schaltflächenbeschriftung den Originaltext, andere Texte werden an einem Wort gekürzt.
- **Selbst übersetzen**: Du wählst die Sprachen und schreibst jede selbst. Englisch ist Pflicht. Dann erscheinen Sprachreiter bei den Beschreibungen und Seitentexten.

## Beschreibungen

![Schritt für Beschreibungen mit Kurzbeschreibung, langer Beschreibung und Funktionen](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Beschreibe, was man vor der Installation der Präsenz liest.")

| Feld | Pflicht | Grenze |
| --- | --- | --- |
| Kurzbeschreibung | Ja | 120 Zeichen |
| Ausführliche Beschreibung | Nein | 600 Zeichen |
| Funktionen | Mindestens eine | Bis zu 5, je 80 Zeichen |

Bei manueller Übersetzung füllst du die Pflichtfelder in jeder gewählten Sprache aus. Sage konkret, was auf Discord erscheint.

Weiter: [Seiten der Website hinzufügen](/guides/presence-creator-pages).
