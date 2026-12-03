---
title: Zmiana statusu za pomocą warunków
description: Zależnie od elementu strony zmieniaj teksty, obrazy lub przyciski albo ukryj aktywność w kreatorze obecności Nowly (beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Warunek zmienia status zależnie od zawartości strony: inny tekst dla transmisji na żywo, ukryty przycisk albo brak aktywności. Potrzebujesz co najmniej jednego [elementu strony](/guides/presence-creator-page-content).

> Kreator jest w wersji **beta**. Zrzut ekranu pokazuje angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe połączenie z Discordem.

![Edytor warunku: gdy title zawiera lo-fi, zmień drugą linię](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Gdy title zawiera lo-fi, zmień drugą linię.")

## Utwórz warunek

1. W edytorze strony znajdź sekcję **Warunki** i wybierz **Dodaj**.
2. W części **Jeśli** wybierz **Element strony**, ustawienie **Czytaj wartość jako**, porównanie i w razie potrzeby wartość.
3. W części **Wtedy** wybierz **Dodaj akcję**.
4. Opcjonalnie włącz **W przeciwnym razie**, aby działać, gdy warunek jest fałszywy.
5. Wybierz **Gotowe**.

Aby sprawdzić kilka rzeczy naraz, wybierz **Dodaj test** (najwyżej 4 testy). **Połącz testy** określa, czy reguła wymaga **I** (wszystkie testy są prawdziwe) czy **Lub** (przynajmniej jeden jest prawdziwy). Wybór dotyczy wszystkich testów reguły, a **Usuń ten test** usuwa jeden.

![Warunek z dwoma testami połączonymi przez I](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Warunek z dwoma testami połączonymi przez I.")

Zdanie pod regułą sprawdza ją na przykładowej wartości zapisanej przy wyborze elementu. Aby sprawdzić bieżącą stronę, użyj [testu na żywo](/guides/presence-creator-test-troubleshooting).

Część adresu strony, na przykład identyfikator, jest też elementem strony: zobacz [Użyj adresu strony w statusie](/guides/presence-creator-page-address).

## Porównania

| Odczyt jako | Dostępne porównania |
| --- | --- |
| Tekst | zawiera, nie zawiera, jest, nie jest, zaczyna się od, kończy się na, pasuje do wzorca, jest pusty, nie jest pusty |
| Liczba | jest większe niż, jest co najmniej, jest mniejsze niż, jest co najwyżej, jest równe, jest różne od, jest pomiędzy |
| Logiczna | jest na stronie, nie ma go na stronie |

- Porównania tekstu ignorują wielkość liter oraz spacje na początku i końcu. Wzorzec to wyrażenie regularne, również bez rozróżniania wielkości liter.
- Liczba zachowuje tylko cyfry, kropki i znaki minus: `1,284` to 1284, ale `1,5` to 15, a `1.2K` to 1.2.
- Brakujący element to pusty tekst i nie jest liczbą. Porównania przeczące, takie jak **nie zawiera** lub **jest różne od**, są wtedy prawdziwe.
- Wartość logiczna sprawdza tylko, czy element ma jakąś wartość.

## Akcje

| Grupa | Co można zmienić |
| --- | --- |
| Teksty | Pierwszą linię, drugą linię, nazwę aktywności, tekst po najechaniu na duży obraz |
| Obrazy | Duży obraz, mały obraz (także twoją ikonę) |
| Aktywność | Typ aktywności, pokazywany czas |
| Przyciski | Ukryć przycisk, zmienić jego tekst lub link |
| Obecność | Ukryć aktywność |

## Kolejność i limity

Warunki są czytane od góry do dołu, po zwykłym statusie strony. Gdy dwa zmieniają to samo, **wygrywa ostatni**. **Ukryj obecność** usuwa aktywność bez względu na to, co następuje później.

Strona może mieć 10 warunków, każda gałąź 8 akcji, a porównywana wartość 128 znaków. Niepełny warunek albo wskazujący usunięty element lub przycisk blokuje wysyłkę, dopóki go nie poprawisz.
