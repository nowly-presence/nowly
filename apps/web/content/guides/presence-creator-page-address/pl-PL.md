---
title: Adres strony w statusie
description: Weź część adresu strony, na przykład identyfikator lub wyszukiwaną frazę, jako element strony i użyj jej w tekstach, linkach i warunkach w kreatorze obecności Nowly (beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Niektóre informacje są tylko w adresie: identyfikator filmu, nazwa użytkownika, wyszukiwana fraza. Kreator odczyta je jak każdy inny [element strony](/guides/presence-creator-page-content).

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują podgląd deweloperski Nowly po angielsku z symulowanymi danymi, a nie prawdziwe połączenie z Discordem.

## Weź część adresu

1. W **Elementy strony** wybierz **Inna informacja**, a potem **Część adresu**.
2. Wybierz **Część ścieżki** i **Numer części** albo **Parametr ?** i jego **Nazwa parametru**.
3. Nadaj **Nazwa** i wybierz **Zapisz**. **Znaleziono na stronie** pokazuje wartość odczytaną z otwartej karty.

Dla `https://site.com/watch/abc123?t=5` część 1 to `watch`, część 2 to `abc123`, a parametr `t` ma wartość `5`. Brakująca część daje pustą wartość, która liczy się jako brak. Możesz ponownie otworzyć element przyciskiem edycji, aby zmienić część.

![Arkusz Część adresu z numerem i nazwą](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Arkusz Część adresu z numerem i nazwą.")

![Lista elementów strony z elementem odczytanym z adresu](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista elementów strony z elementem odczytanym z adresu.")

## Dodaj pełny adres strony

1. W **Elementy strony** wybierz **Inna informacja**.
2. W **Ukryte informacje strony** wybierz **Adres strony**.

![Arkusz ukrytych informacji o stronie](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Arkusz ukrytych informacji o stronie.")

Ten element zawiera pełny adres, także części po `?` i `#`. To co innego niż adres wykrywanej strony, który porównuje tylko ścieżkę i pomija wszystko po `?` (zobacz [Odróżnianie strony szczegółów od profilu](/guides/presence-creator-detail-vs-profile)).

Adres jest odczytywany na twoim urządzeniu. Trafia do Discorda tylko wtedy, gdy umieścisz go w tekście lub linku, więc używaj tylko tego, co chcesz pokazać w swoim profilu.

![Lista elementów strony z adresem strony](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Lista elementów strony z adresem strony.")

## Odczytaj jego część

Wybierz różdżkę obok elementu i dodaj bloki (zobacz [Czyszczenie i dzielenie tekstu](/guides/presence-creator-clean-text)). Weź `https://site.com/watch/abc123?t=5`:

- **Znajdź wzorzec** `/watch/([^/?#]+)` zachowuje `abc123`: część w nawiasach.
- Albo **Zachowaj to, co jest po** `/watch/`, potem **Podziel przy** `?` i zachowaj pierwszą część: również `abc123`.
- **Znajdź wzorzec** `[?&]t=(\d+)` zachowuje `5`, wartość parametru `t`.

**Przykład** zaczyna się od adresu odczytanego przy wybieraniu elementu. Wpisz inny adres, aby wypróbować bloki. Blok, który nic nie znajdzie, daje pusty wynik, który liczy się jako brak.

## Użyj wyniku

- W tekście wpisz nazwę elementu w nawiasach klamrowych, np. `{videoId}`.
- W linku przycisku lub obrazu użyj własnego linku zaczynającego się od `https://`, np. `https://site.com/watch/{videoId}`. Przycisk lub obraz jest pomijany, dopóki brakuje wartości.
- W [warunku](/guides/presence-creator-conditions) wybierz element w **Element strony**, np. adres **zawiera** `/live/`.

Sprawdź wartości [testem na żywo](/guides/presence-creator-test-troubleshooting) na prawdziwej stronie.
