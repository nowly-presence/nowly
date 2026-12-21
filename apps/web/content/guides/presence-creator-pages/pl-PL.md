---
title: Dodawanie stron serwisu
description: Dopasowywanie adresów, kolejność stron, przeglądanie i wybór typu aktywności w kreatorze obecności Nowly (beta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Obecność pokazuje co innego na różnych typach stron: filmie, wyszukiwaniu, profilu. W kroku **Wykrywane strony** opisujesz co najmniej jedną stronę, a maksymalnie 100.

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe połączenie z Discordem.

![Krok wykrytych stron ze stronami Video i Search oraz opcją przeglądania](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Twoje strony w kolejności, w jakiej są sprawdzane.")

## Dodaj stronę

Wybierz **Dodaj stronę** i nadaj stronie nazwę (maksymalnie 40 znaków), adres i typ aktywności.

![Górna część edytora strony z nazwą Video, adresem /watch i typem aktywności](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Ustaw nazwę strony, adres i typ aktywności.")

Adres to część po domenie, na przykład `/watch`. Część po `?` nie jest porównywana.

| Sposób dopasowania | Strona pasuje, gdy adres |
| --- | --- |
| Zaczyna się od | zaczyna się od twojego tekstu |
| Dokładnie | jest twoim tekstem, z końcowym `/` lub bez |
| Zawiera | zawiera twój tekst w dowolnym miejscu |
| Wyrażenie regularne | pasuje do twojego wyrażenia regularnego, bez rozróżniania wielkości liter |
| Wszystkie strony | jest dowolnym adresem serwisu |

`/movie/` z opcją **Zaczyna się od** pasuje do `/movie/42` i do wszystkich stron pod nią. Aby odróżnić `/user/42` od `/user/42/posts`, umieść dokładniejszą stronę wyżej: Nowly używa pierwszej pasującej strony. Część, która się zmienia, na przykład `42`, nie jest wpisywana w adresie: weź ją jako element strony (zobacz [Odróżnianie strony szczegółów od profilu](/guides/presence-creator-detail-vs-profile)). Używaj **Wyrażenie regularne** tylko dla kształtu, którego inne typy nie opiszą. Nieprawidłowe wyrażenie blokuje wysyłanie, dopóki go nie poprawisz. Więcej w [Dopasowywanie adresów stron](/guides/presence-creator-page-address).

- **Dodaj adres** pozwala jednej stronie obejmować do 10 adresów z tym samym sposobem dopasowania, na przykład `/movie/` i `/tv/`. Wystarczy jeden z nich.
- **Użyj adresu bieżącej karty** uzupełnia pole na podstawie otwartej karty. Karta musi być na pierwszej witrynie z Twojej listy. Przy **Zaczyna się od** zachowany zostaje początek adresu do pierwszej części przypominającej identyfikator, na przykład liczby, a ta część jest dodawana jako element strony.
- Po wklejeniu pełnego adresu zostaje tylko ścieżka. Adres z innego serwisu jest zgłaszany.

![Pole adresu z Zaczyna się od i /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Pole adresu z Zaczyna się od i /video/.")

## Ustal kolejność stron

Nowly sprawdza strony od góry do dołu i używa **pierwszej pasującej**. Przeciągnij je tak, by najdokładniejsze były na początku. Strona z pustym adresem albo ustawiona na **Wszystkie strony** pasuje do wszystkiego: musi być ostatnia.

## Pozostałe strony serwisu

Włącz **Inne strony serwisu**, aby na stronach niepasujących do żadnej z twoich pokazywać nazwę obecności z linią „Przegląda”. Osoby instalujące obecność dostają ustawienie **Pokaż aktywność przeglądania**, **domyślnie wyłączone**.

## Typ aktywności

| Typ | Pasuje do |
| --- | --- |
| Ogląda | Filmów, seriali i transmisji |
| Słucha | Muzyki, podcastów i radia |
| Gra | Gier i całej reszty |
| Rywalizuje | Meczów i turniejów |

## Zapisz lub anuluj

Zmiany na stronie czekają osobno, aż je zatwierdzisz. **Zapisz i przejdź dalej** zapisuje i przechodzi do **Sprawdź i wyślij**; przyciskiem **Wstecz** wrócisz do stron. **Anuluj** odrzuca zmiany. Gdy wychodzisz inną drogą, kreator daje wybór: **Zapisz** lub **Odrzuć**.

Przycisk zapisu jest nieaktywny, dopóki strona ma problem, na przykład pustą pierwszą linię. Następnie [wybierz, co pokazuje Discord](/guides/presence-creator-page-content).
