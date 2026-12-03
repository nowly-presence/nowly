---
title: Odróżnianie strony szczegółów od profilu
description: Odróżnij /movie/42 od /user/42/posts za pomocą początku adresu i elementów adresu, używaj wyrażeń regularnych i łącz testy przez I oraz LUB w kreatorze obecności Nowly (beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Serwis często ma podobne adresy: film pod `/watch/42`, profil pod `/user/42` i listę jego wpisów pod `/user/42/posts`. Daj każdemu rodzajowi strony osobny wpis, aby Discord pokazywał właściwy status.

> Kreator jest w wersji **beta**. Pokazano podgląd deweloperski Nowly po angielsku z symulowanymi danymi, a nie prawdziwe połączenie z Discordem.

## Zachowaj zmienną część jako element

Wpisz tylko stały początek adresu, a zmienną część weź jako element strony. W **Wykrytych stronach** otwórz stronę, zostaw **Zaczyna się od** i wpisz `/movie/` w polu **Adres**. `42` nie jest częścią adresu.

1. W **Elementy strony** wybierz **Inna informacja**, a potem **Część adresu**.
2. Wybierz **Część ścieżki** i **Numer części**: w `/movie/42` część 1 to `movie`, a część 2 to `42`. Dla `?id=42` wybierz **Parametr ?** i wpisz `id` w polu **Nazwa parametru**.
3. Nadaj **Nazwa**, na przykład `id`, i wybierz **Zapisz**.

![Arkusz Część adresu z numerem i nazwą](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Arkusz Część adresu z numerem i nazwą.")

Użyj `{id}` w tekście lub linku albo wybierz element w [warunku](/guides/presence-creator-conditions).

![Lista elementów strony z elementem odczytanym z adresu](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista elementów strony z elementem odczytanym z adresu.")

Aby odróżnić podobne strony, daj każdemu rodzajowi własną stronę:

| Strona | Typ dopasowania | Adres |
| --- | --- | --- |
| Wpisy użytkownika | **Zawiera** | `/posts` |
| Profil | **Zaczyna się od** | `/user/` |
| Film | **Zaczyna się od** | `/movie/` |

- Nowly używa pierwszej pasującej strony: umieść stronę wpisów nad stroną profilu.
- **Użyj adresu bieżącej karty** uzupełnia pole na podstawie otwartej karty. Zachowuje początek adresu do pierwszej części przypominającej identyfikator (liczbę lub długi kod) i dodaje dla niej element `id`. Czytelna część, jak `/user/alice`, zostaje w adresie, więc sprawdź wynik.
- Strony utworzone ze starszą składnią wzorca (`/movie/[id]`) nadal działają i zachowują swój typ dopasowania.

![Pole adresu z Zaczyna się od i /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Pole adresu z Zaczyna się od i /video/.")

## Użyj wyrażenia regularnego

Dla kształtu, którego początek adresu nie opisze, ustaw **Typ dopasowania** na **Wyrażenie regularne**. Jest sprawdzane na adresie bez części po `?`, a wielkość liter jest ignorowana. Nie jest zakotwiczone: zacznij od `^` i zakończ na `$`, aby objąć cały adres.

Na przykład `^/(movie|tv)/\d+$` pasuje do `/movie/42` i `/tv/7`, ale nie do `/movie/inception`. Nieprawidłowe wyrażenie jest zgłaszane, dopóki go nie poprawisz.

![Typ dopasowania Wyrażenie regularne z adresem](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Typ dopasowania Wyrażenie regularne z adresem.")

Aby jedną stroną objąć kilka kształtów, użyj raczej **Dodaj adres**: do 10 adresów z tym samym rodzajem dopasowania, wystarczy jeden.

## Ustaw kolejność stron

Nowly używa pierwszej pasującej strony. Najbardziej szczegółowe umieść na górze, ogólne na końcu, jak opisano w [Dodawanie stron serwisu](/guides/presence-creator-pages).

## Łącz testy przez I i Lub

Czasem adres nie wystarcza, np. gdy transmisja na żywo i jej powtórka mają ten sam adres. Dodaj do strony [warunek](/guides/presence-creator-conditions):

1. W **Warunki** wybierz **Dodaj**.
2. W **Jeśli** wybierz **Element strony**, **Warunek** i wartość, np. tytuł **zawiera** `live`.
3. Wybierz **Dodaj test**, aby dodać kolejny, np. adres strony **pasuje do wzorca** `/live/`.
4. Od drugiego testu **Połącz testy** oferuje **I** (każdy test musi być prawdziwy) i **Lub** (wystarczy jeden).
5. W **Wtedy** wybierz **Dodaj akcję**, a potem **Gotowe**.

- Jeden wybór dotyczy wszystkich testów, nie ma grup. Warunek ma do 4 testów. Aby mieszać I i Lub, napisz dwa warunki: wygrywa ostatni, który coś zmienia.
- Jeśli test wskazuje usunięty element lub ma nieprawidłową wartość, cały warunek nic nie robi i jest zgłaszany.

Na koniec sprawdź to [testem na żywo](/guides/presence-creator-test-troubleshooting) na prawdziwej stronie każdego rodzaju.
