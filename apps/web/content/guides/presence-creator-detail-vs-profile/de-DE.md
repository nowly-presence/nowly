---
title: Detailseite und Profil unterscheiden
description: Unterscheide /movie/42 von /user/42/posts mit dem Adressanfang und Adresselementen, nutze reguläre Ausdrücke und kombiniere Tests mit Und und Oder im Presence-Creator von Nowly (Beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Eine Website hat oft ähnliche Adressen: ein Video unter `/watch/42`, ein Profil unter `/user/42` und die Liste seiner Beiträge unter `/user/42/posts`. Gib jeder Art von Seite einen eigenen Eintrag, damit Discord den richtigen Status zeigt.

> Der Creator ist in der **Beta**. Gezeigt wird die Entwicklungsvorschau von Nowly auf Englisch mit simulierten Daten, keine echte Discord-Verbindung.

## Den veränderlichen Teil als Element behalten

Schreibe nur den festen Anfang der Adresse und nimm den veränderlichen Teil als Seitenelement. Öffne unter **Erkannte Seiten** eine Seite, lass **Beginnt mit** stehen und schreibe `/movie/` unter **Adresse**. Die `42` gehört nicht zur Adresse.

1. Wähle unter **Seitenelemente** die Option **Weitere Information** und dann **Ein Teil der Adresse**.
2. Wähle **Ein Teil des Pfads** und die **Nummer des Teils**: In `/movie/42` ist Teil 1 `movie` und Teil 2 `42`. Für `?id=42` wähle **Ein ?-Parameter** und schreibe `id` unter **Name des Parameters**.
3. Gib einen **Name** an, etwa `id`, und wähle **Speichern**.

![Blatt Teil der Adresse mit Nummer und Name](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Blatt Teil der Adresse mit Nummer und Name.")

Verwende `{id}` in einem Text oder Link oder wähle das Element in einer [Bedingung](/guides/presence-creator-conditions).

![Liste der Seitenelemente mit dem aus der Adresse gelesenen Element](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Liste der Seitenelemente mit dem aus der Adresse gelesenen Element.")

Um ähnliche Seiten zu unterscheiden, gib jeder Art eine eigene Seite:

| Seite | Übereinstimmungsart | Adresse |
| --- | --- | --- |
| Beiträge eines Nutzers | **Enthält** | `/posts` |
| Profil | **Beginnt mit** | `/user/` |
| Film | **Beginnt mit** | `/movie/` |

- Nowly nimmt die erste passende Seite: Setze die Beitragsseite über die Profilseite.
- **Adresse des aktuellen Tabs verwenden** füllt das Feld aus deinem geöffneten Tab. Der Adressanfang bleibt bis zum ersten Teil, der wie eine Kennung aussieht (eine Zahl oder ein langer Code), und dafür wird ein Element `id` hinzugefügt. Ein lesbarer Teil wie `/user/alice` bleibt in der Adresse, prüfe also das Ergebnis.
- Seiten mit der älteren Mustersyntax (`/movie/[id]`) funktionieren weiter und behalten ihre Übereinstimmungsart.

![Adressfeld mit Beginnt mit und /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Adressfeld mit Beginnt mit und /video/.")

## Einen regulären Ausdruck verwenden

Für eine Form, die der Adressanfang nicht beschreiben kann, stelle die **Übereinstimmungsart** auf **Regulärer Ausdruck**. Er wird auf die Adresse ohne den Teil nach `?` angewendet, Groß- und Kleinschreibung wird ignoriert. Er ist nicht verankert: Beginne ihn mit `^` und beende ihn mit `$`, um die ganze Adresse zu treffen.

Zum Beispiel passt `^/(movie|tv)/\d+$` auf `/movie/42` und `/tv/7`, aber nicht auf `/movie/inception`. Ein ungültiger Ausdruck wird gemeldet, bis du ihn korrigierst.

![Abgleichsart Regulärer Ausdruck mit einer Adresse](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Abgleichsart Regulärer Ausdruck mit einer Adresse.")

Um mehrere Formen mit einer Seite abzudecken, nutze stattdessen **Adresse hinzufügen**: bis zu 10 Adressen mit derselben Art des Abgleichs, eine davon genügt.

## Seiten ordnen

Nowly nimmt die erste passende Seite. Setze die genauesten Seiten nach oben und die allgemeinen ans Ende, wie in [Die Seiten einer Website hinzufügen](/guides/presence-creator-pages) erklärt.

## Tests mit Und und Oder verknüpfen

Manchmal reicht die Adresse nicht, zum Beispiel wenn ein Livestream und seine Aufzeichnung dieselbe Adresse haben. Füge der Seite eine [Bedingung](/guides/presence-creator-conditions) hinzu:

1. Wähle unter **Bedingungen** die Option **Hinzufügen**.
2. Wähle unter **Wenn** ein **Seitenelement**, die **Bedingung** und den Wert, zum Beispiel Titel **enthält** `live`.
3. Wähle **Test hinzufügen** für einen weiteren Test, zum Beispiel Seitenadresse **entspricht dem Muster** `/live/`.
4. Ab dem zweiten Test bietet **Tests verknüpfen** die Optionen **Und** (jeder Test muss stimmen) und **Oder** (einer genügt).
5. Wähle unter **Dann** die Option **Aktion hinzufügen** und danach **Fertig**.

- Eine Auswahl gilt für alle Tests, Gruppen gibt es nicht. Eine Bedingung hat bis zu 4 Tests. Um Und und Oder zu mischen, schreibe zwei Bedingungen: Die letzte, die etwas ändert, gewinnt.
- Verweist ein Test auf ein entferntes Element oder hat einen ungültigen Wert, tut die ganze Bedingung nichts und wird gemeldet.

Prüfe am Ende mit dem [Live-Test](/guides/presence-creator-test-troubleshooting) eine echte Seite jeder Art.
