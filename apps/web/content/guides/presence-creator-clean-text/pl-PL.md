---
title: Czyszczenie i dzielenie tekstu
description: Zamień nieuporządkowany tytuł w czysty tekst gotowymi blokami, podziel go na części i zmień kolejność bloków przeciąganiem w kreatorze obecności Nowly (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

Tytuł strony często zawiera więcej, niż chcesz pokazać, np. `NARUTO - Episode 12 | Site`. Z elementu możesz zbudować nowy tekst, blok po bloku. Potrzebujesz co najmniej jednego [elementu strony](/guides/presence-creator-page-content). Oryginalny element się nie zmienia.

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują podgląd deweloperski Nowly po angielsku z symulowanymi danymi, a nie prawdziwe połączenie z Discordem.

## Przekształć element

1. W **Elementy strony** wybierz różdżkę obok elementu.
2. Pierwszy blok, **Zacznij od** twojego elementu, jest stały. W **Przykład** wpisz wartość do wypróbowania: **Wynik** odświeża się na bieżąco.
3. Wybierz **Dodaj blok**, kategorię i dotknij bloku. Zostanie dodany na końcu.
4. Wypełnij pola w zdaniu bloku.
5. Sprawdź **Nazwa**, potem wybierz **Utwórz**.

Nowego elementu używasz jak każdego innego: wpisz jego nazwę w nawiasach klamrowych, np. `{episode}`, w tekście.

![Arkusz przekształcania z trzema blokami](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Arkusz przekształcania z trzema blokami.")

## Gotowe bloki

![Paleta gotowych bloków](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Paleta gotowych bloków.")

| Kategoria | Bloki |
| --- | --- |
| **Podziel** | Podziel przy ... i zachowaj ...; Zachowaj to, co jest przed ...; Zachowaj to, co jest po ...; Zachowaj to, co jest między ... a ... |
| **Zamień** | Zamień ... na ...; Usuń ... na początku; Usuń ... na końcu |
| **Wyodrębnij** | Znajdź wzorzec ...; Zachowaj tylko cyfry |
| **Wielkość liter** | Zamień na małe litery; Zamień na WIELKIE litery; Zamień pierwszą literę na wielką |
| **Wyczyść** | Usuń spacje wokół tekstu; Scal powtarzające się spacje |
| **Ogranicz** | Skróć do ... znaków; Zachowaj pierwsze słowa: ... |
| **Domyślne** | Jeśli puste, użyj ... |

- Element ma do 8 bloków, a każde pole do 64 znaków.
- Zachowywaną częścią może być pierwsza, druga, ostatnia albo numer od 1 do 20.
- **Znajdź wzorzec** przyjmuje wyrażenie regularne, bez rozróżniania wielkości liter. Zachowuje pierwszą grupę w nawiasach, a bez grupy całe dopasowanie.
- **Skróć do ... znaków** przyjmuje od 1 do 128 znaków i dodaje wielokropek przy skracaniu. **Zachowaj pierwsze słowa** przyjmuje od 1 do 32.
- Wyniki są przycinane z brzegów, a pusty wynik liczy się jako brak. Użyj **Jeśli puste, użyj**, aby zawsze mieć tekst.
- Blok z pustym polem lub nieprawidłowym wzorcem robi się czerwony i blokuje **Utwórz**.

## Przykład

Dla tytułu `NARUTO - Episode 12 | Site`:

1. **Usuń ... na końcu** z ` | Site` daje `NARUTO - Episode 12`.
2. **Podziel przy ... i zachowaj ...** z ` - ` i drugą częścią daje `Episode 12`.
3. **Zachowaj tylko cyfry** daje `12`.

![Podgląd na żywo przykładu i jego wyniku](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Podgląd na żywo przykładu i jego wyniku.")

## Kolejność przez przeciąganie

Każdy blok działa na wyniku bloku powyżej. Przeciągnij blok za uchwyt (**Przeciągnij, aby zmienić kolejność**) albo zaznacz go i użyj strzałek w górę i w dół. Pierwszy blok jest stały.

Kolejność ma znaczenie. Jeśli w przykładzie **Zachowaj tylko cyfry** stoi pierwszy, zostaje `12`, a podział nie znajduje już separatora: wynik jest pusty.

## Podziel na części

Gdy tekst ma kilka fragmentów, np. `Naruto - Episode 12 - Site`, utwórz je wszystkie naraz:

1. W arkuszu przekształcania wybierz **Podziel na części**.
2. Ustaw **Separator** (domyślnie ` - `) i **Liczba części**, od 2 do 6. Każda część pokazuje swoją wartość dla przykładu.
3. Wybierz przycisk tworzenia, np. **Utwórz elementy: 3**.

Dostajesz jeden element na część, nazwany od oryginału i numeru części. Na stronie musi być na nie miejsce. Na koniec użyj [testu na żywo](/guides/presence-creator-test-troubleshooting).

![Panel Podziel na części z jednym elementem na część](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Panel Podziel na części z jednym elementem na część.")
