---
title: Senden, Prüfung verfolgen und Entwürfe verwalten
description: Eine Präsenz zur Prüfung senden, Status verstehen und Entwürfe synchronisieren, exportieren oder löschen im Präsenz-Creator (Beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Sind alle Schritte vollständig, sende deine Präsenz zur Prüfung an das Nowly-Team.

> Der Creator ist in der **Beta**. Die Screenshots zeigen die englische Entwicklungsvorschau von Nowly mit simulierten Daten, keine echte Einsendung oder Discord-Verbindung.

## Konto verbinden

Zum Senden brauchst du ein Nowly-Konto mit Anmeldung ausschließlich über Discord und die Erlaubnis zum Veröffentlichen.

1. Suche in **Prüfen und senden** die Karte **Zum Senden anmelden** oder **Veröffentlichen erlauben** und wähle **Weiter mit Discord**.
2. Melde dich auf account.nowly.me an, falls gefragt, und wähle **Erweiterung verbinden**.
3. Kehre zur Erweiterung zurück.

Dein Kontoname und dein Discord-Konto werden als Autor der Präsenz angezeigt.

## Senden

![Schritt zum Prüfen und Senden mit der Zusammenfassung](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "Die Zusammenfassung zeigt, was vollständig ist und was korrigiert werden muss.")

Die Zusammenfassung zeigt jeden Schritt. **Zur Prüfung senden** bleibt deaktiviert, solange Probleme bestehen. Ein Konto kann höchstens **5 Mal pro Stunde** senden.

> Senden zielt auf eine Veröffentlichung. Bilder, Texte, Seitendefinitionen, Beispielwerte und dein Autorenname werden an Nowly gesendet. Wird die Präsenz aufgenommen, landen ihr Code, ihre Texte, Bilder und der Autorenname in einem öffentlichen Repository.

## Die Prüfung verfolgen

![Zeitleiste des Einsendestatus nach dem Senden](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Verfolge den Status im Prüfschritt.")

| Status | Bedeutung |
| --- | --- |
| Entwurf | Noch nicht gesendet |
| Wartet auf Prüfung | Wartet auf das Nowly-Team |
| Änderungen angefragt | Präsenz bearbeiten und erneut senden |
| Genehmigt | Angenommen, noch nicht aufgenommen |
| Wird hinzugefügt | Wird über einen Pull Request im Präsenz-Repository aufgenommen |
| Veröffentlicht | In der Bibliothek verfügbar |
| Abgelehnt | Nicht angenommen; du kannst sie bearbeiten und erneut senden |

**Status aktualisieren** aktualisiert einen laufenden Status. Allgemeine oder feldbezogene Kommentare der Prüfenden erscheinen im Prüfschritt und auf account.nowly.me unter **Deine Kreationen**, mit Verlauf.

Nach **Änderungen angefragt** oder **Abgelehnt** bearbeitest du den Entwurf: **Erneut senden** wird aktiv, sobald sich etwas geändert hat. Solange die Präsenz wartet, genehmigt ist oder aufgenommen wird, kannst du keine weitere Version senden. Pro Präsenzname ist nur eine offene Einsendung möglich, und Präsenzen, die nicht mit dem Creator erstellt wurden, lassen sich damit nicht bearbeiten.

## Nach der Veröffentlichung

Alle können deine Präsenz aus der Bibliothek installieren. Ein Update einer veröffentlichten Präsenz aus dem Creator zu senden ist **noch nicht möglich**, auch wenn du den Entwurf öffnen und bearbeiten kannst. Frage auf dem [Discord-Server von Nowly](https://discord.gg/MnZap7czgB) nach.

## Entwürfe verwalten

![Tab zum Erstellen mit Entwürfen und der Zeile zum Importieren](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Entwürfe sind nach Fortschritt gruppiert.")

Entwürfe werden in deinem Browser gespeichert und unter **Zu beenden**, **In Prüfung**, **Veröffentlicht** und **Abgelehnt** gruppiert.

- **Synchronisierung**: Mit der Erlaubnis zum Veröffentlichen folgen Entwürfe deinem Konto auf andere Geräte. Die letzte Änderung gewinnt. Das Konto behält bis zu 20 Entwürfe mit je etwa 3 MB.
- **Export und Import**: **Entwurf exportieren** lädt eine JSON-Datei herunter. **Entwurf importieren** liest eine Datei bis 8 MB und erstellt einen neuen Entwurf ohne Einsendestatus.
- **Löschen**: Nur ein nie gesendeter Entwurf lässt sich löschen. Das ist endgültig, und mit Synchronisierung wird er auch aus deinem Konto gelöscht.

Export und Löschung deines Nowly-Kontos umfassen auch deine Einsendungen.

## Für Entwickler

Im Prüfschritt zeigt **Erzeugte Dateien** den erzeugten Code. Sobald kein Problem mehr offen ist, lädt **Herunterladen (.zip)** die Quelldateien und Bilder herunter. Dieses Archiv enthält Quellcode: Du kannst es nicht so in der Erweiterung installieren.
