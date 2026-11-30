---
title: Wysyłka, weryfikacja i szkice
description: Wyślij obecność do weryfikacji, poznaj statusy oraz synchronizuj, eksportuj i usuwaj szkice w kreatorze obecności (beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Gdy wszystkie kroki są kompletne, wyślij obecność do weryfikacji przez zespół Nowly.

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe zgłoszenie ani połączenie z Discordem.

## Połącz konto

Do wysyłki potrzebne jest konto Nowly z logowaniem wyłącznie przez Discord oraz zgoda na publikowanie.

1. W kroku **Sprawdź i wyślij** znajdź kartę **Zaloguj się, aby wysłać** lub **Zezwól na publikowanie** i wybierz **Kontynuuj z Discordem**.
2. Na account.nowly.me zaloguj się, jeśli trzeba, i wybierz **Połącz rozszerzenie**.
3. Wróć do rozszerzenia.

Nazwa twojego konta i konto Discord są pokazywane jako autor obecności.

## Wyślij

![Krok sprawdzenia i wysyłki z podsumowaniem](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "Podsumowanie pokazuje, co jest gotowe, a co wymaga poprawy.")

Podsumowanie pokazuje każdy krok. Przycisk **Wyślij do weryfikacji** jest nieaktywny, dopóki są problemy. Jedno konto może wysyłać najwyżej **5 razy na godzinę**.

> Wysyłka ma na celu publikację. Obrazy, teksty, definicje stron, przykładowe wartości i nazwa autora trafiają do Nowly. Jeśli obecność zostanie dodana, jej kod, teksty, obrazy i nazwa autora znajdą się w publicznym repozytorium.

## Śledź weryfikację

![Oś czasu statusu zgłoszenia po wysłaniu](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Śledź status w kroku sprawdzenia.")

| Status | Znaczenie |
| --- | --- |
| Szkic | Jeszcze nie wysłana |
| Czeka na weryfikację | Czeka na zespół Nowly |
| Poproszono o zmiany | Popraw obecność i wyślij ponownie |
| Zatwierdzona | Przyjęta, jeszcze niedodana |
| W trakcie dodawania | Dodawana przez pull request w repozytorium obecności |
| Opublikowana | Dostępna w bibliotece |
| Odrzucona | Nieprzyjęta; można ją poprawić i wysłać ponownie |

**Odśwież status** aktualizuje oczekujący status. Komentarze weryfikujących, ogólne lub dotyczące konkretnego pola, pojawiają się w kroku sprawdzenia i na account.nowly.me w sekcji **Twoje kreacje**, razem z historią.

Po statusie **Poproszono o zmiany** lub **Odrzucona** edytuj szkic: przycisk **Wyślij ponownie** uaktywnia się po wprowadzeniu zmiany. Nie można wysłać kolejnej wersji, gdy obecność czeka, jest zatwierdzona albo dodawana. Dla jednej nazwy obecności może być tylko jedno otwarte zgłoszenie, a obecności niestworzonych w kreatorze nie da się w nim edytować.

## Po publikacji

Każdy może zainstalować twoją obecność z biblioteki. Wysłanie z kreatora aktualizacji opublikowanej obecności **nie jest jeszcze możliwe**, choć możesz otworzyć i edytować szkic. Zapytaj na [serwerze Discord Nowly](https://discord.gg/MnZap7czgB).

## Zarządzaj szkicami

![Karta tworzenia ze szkicami i wierszem importu](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Szkice są pogrupowane według postępu.")

Szkice zapisują się w przeglądarce i są pogrupowane jako **Do dokończenia**, **W weryfikacji**, **Opublikowana** i **Odrzucona**.

- **Synchronizacja**: ze zgodą na publikowanie szkice podążają za kontem między urządzeniami. Wygrywa ostatnia zmiana. Konto przechowuje do 20 szkiców po około 3 MB.
- **Eksport i import**: **Eksportuj szkic** pobiera plik JSON. **Importuj szkic** odczytuje plik do 8 MB i tworzy nowy szkic bez statusu zgłoszenia.
- **Usuwanie**: usunąć można tylko szkic nigdy niewysłany. Jest to nieodwracalne, a przy synchronizacji szkic znika też z konta.

Eksport i usunięcie konta Nowly obejmują również zgłoszenia.

## Dla programistów

W kroku sprawdzenia **Wygenerowane pliki** pokazuje wygenerowany kod. Gdy nie ma już problemów, **Pobierz (.zip)** pobiera pliki źródłowe i obrazy. To archiwum zawiera kod źródłowy: nie można go zainstalować w rozszerzeniu w tej postaci.
