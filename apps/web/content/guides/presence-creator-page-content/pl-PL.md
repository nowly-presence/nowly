---
title: Wybierz, co pokazuje Discord
description: Wybieranie elementów strony, pisanie linii statusu oraz obraz, przyciski i czas w kreatorze obecności Nowly (beta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Dla każdej [strony](/guides/presence-creator-pages) wybierasz, jakie informacje odczytać i jak mają wyglądać na Discordzie.

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe połączenie z Discordem.

## Wybierz elementy na stronie

1. Otwórz w bieżącej karcie pasującą stronę serwisu.
2. W sekcji **Elementy strony** wybierz **Wybierz**.
3. Wskaż to, czego potrzebujesz. Strzałki w górę i w dół poszerzają lub zawężają zaznaczenie. Kliknij albo naciśnij Enter, aby zatwierdzić, lub Escape, aby anulować. Pływający pasek można przesunąć, gdy przeszkadza.
4. W oknie **Nazwij ten element** wybierz odczyt jako **Tekst**, **Obraz** lub **Link**, nadaj nazwę i zatwierdź.

![Panel nazywania elementu po jego wybraniu](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Krótka nazwa zamienia element w zmienną (Name this element).")

W nazwie zostają tylko litery i cyfry; znaki spoza alfabetu łacińskiego są usuwane. Używaj jej w tekstach w nawiasach klamrowych, np. `{title}`. W przypadku obrazu lub linku zaznacz sam obraz lub link, a nie otaczający go blok. Obrazy muszą mieć adres `https`.

Gdy coś trudno kliknąć, **Inna informacja** proponuje tytuł karty oraz tytuł, opis lub obraz podglądu linku. Nie każda strona je udostępnia. Strona może mieć do 12 elementów, a zawartości osadzonej ramki nie da się wybrać. **Adres strony** podaje pełny adres strony wraz z częściami po `?` i `#`. Jest odczytywany na twoim komputerze i trafia do Discorda tylko wtedy, gdy użyjesz go w tekście lub linku.

Aby oczyścić tekst przed użyciem, wybierz **Przekształć title** przy elemencie (akcja nosi nazwę elementu). **Dodaj blok** po kolei, by podzielić, zamienić, wyodrębnić, zmienić wielkość liter lub ograniczyć tekst, do 8 bloków. **Podziel na części** tworzy kilka elementów naraz, na przykład przez **Utwórz elementy: 3**. Zobacz [Oczyszczanie tekstu](/guides/presence-creator-clean-text).

> Każdy element zachowuje **przykładową wartość** odczytaną ze strony. Jest zapisywana w szkicu, synchronizowana, jeśli synchronizacja działa, i wysyłana razem z obecnością. Nie wybieraj treści osobistych ani prywatnych: imienia i nazwiska, adresu e-mail, prywatnych wiadomości.

## Napisz dwie linie

![Elementy title, channel i thumbnail oraz linie Watching {title} i by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Łącz własne słowa z elementami strony.")

Pole **Pierwsza linia** jest wymagane, a **Druga linia** opcjonalne, maksymalnie po 128 znaków. **Wstaw** wstawia element w miejscu kursora. Na przykład `Ogląda {title}`, a potem `autor: {channel}`.

Jeśli na stronie brakuje elementu użytego w pierwszej linii, dla tej strony **nie pokazuje się żadna aktywność**, chyba że [warunek](/guides/presence-creator-conditions) zastępuje tę linię.

## Duży obraz, przyciski i czas

![Wybór obrazu, przycisk Watch video i ustawienie pokazywanego czasu](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Ustaw duży obraz, przyciski i czas.")

| Duży obraz | Efekt |
| --- | --- |
| Logo | Twoje logo, wybrane domyślnie |
| Na stronie | Obraz wybrany na stronie |
| Adres | Własny adres `https`, który może zawierać `{variables}` |

Jeśli brakuje wartości potrzebnej obrazowi, używane jest logo.

Możesz dodać do **dwóch przycisków**, każdy z nazwą (maksymalnie 32 znaki) i linkiem: **Bieżąca strona** (bez części po `?`), link wybrany przez **Na stronie** lub własny adres `https`. Przycisk jest pomijany, dopóki brakuje potrzebnej mu wartości. Użytkownicy dostają ustawienie **Pokaż przyciski**, domyślnie włączone.

W sekcji **Wyświetlany czas** opcja **Czas na stronie** liczy czas spędzony na stronie. **Postęp mediów** śledzi pierwszy odtwarzacz wideo lub audio na stronie, a bez odtwarzacza liczy czas na stronie. Discord zawsze pokazuje czas.

Potem [przetestuj stronę](/guides/presence-creator-test-troubleshooting).
