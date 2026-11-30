---
title: Testowanie i rozwiązywanie problemów
description: Test na żywo, pokazanie efektu na swoim Discordzie oraz naprawa brakujących elementów i adresów w kreatorze obecności Nowly (beta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Przed [wysłaniem obecności](/guides/presence-creator-submit) przetestuj każdą stronę na prawdziwym serwisie.

> Kreator jest w wersji **beta**. Zrzut ekranu pokazuje angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe połączenie z Discordem.

## Uruchom test na żywo

![Test na żywo strony z podglądem Discorda](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "Podgląd podąża za zawartością bieżącej karty.")

1. Otwórz stronę serwisu w bieżącej karcie.
2. W edytorze strony, w sekcji **Test na żywo**, wybierz **Testuj**.
3. Kreator odczytuje kartę mniej więcej co 3 sekundy i odświeża podgląd.
4. Po zakończeniu wybierz **Zatrzymaj**.

Włącz **Pokaż na moim Discordzie**, aby zobaczyć efekt na profilu. **Nowly Desktop** musi być połączony, a udostępnianie nie może być wstrzymane. Działa to tylko podczas testu, potem wraca zwykła aktywność. Logo i ikona nie są wysyłane w tym teście, bo nie są jeszcze w sieci.

## Czego test nie obejmuje

- Sprawdza tylko edytowaną stronę. Nie powie, czy pasuje też strona stojąca wyżej na liście.
- Nie pokazuje statusu dla [pozostałych stron serwisu](/guides/presence-creator-pages).
- Podgląd może się pojawić, choć brakuje elementu z pierwszej linii. Opublikowana obecność nie pokaże wtedy niczego, chyba że warunek zastępuje tę linię.

## Ostrzeżenia

| Komunikat | Co zrobić |
| --- | --- |
| Bieżąca karta nie pasuje do adresu tej strony. | Sprawdź adres i sposób dopasowania albo otwórz właściwą stronę |
| Nie znaleziono {title} na stronie. | Otwórz stronę, która go ma, albo wybierz element ponownie |
| Najpierw otwórz stronę w bieżącej karcie. | Przejdź na kartę serwisu |
| Nowly nie może połączyć się z tą kartą. Odśwież stronę i spróbuj ponownie. | Odśwież stronę |
| Udostępnianie jest wstrzymane. Wznów je, aby testować na Discordzie. | Wznów udostępnianie |
| Nowly Desktop nie jest połączony. | Otwórz Nowly Desktop i sprawdź połączenie |

## Częste problemy

- **Karta była otwarta przed instalacją lub aktualizacją Nowly.** Odśwież ją.
- **Element nie jest już znajdowany.** Jest wyszukiwany na podstawie HTML serwisu. Po zmianie układu usuń go i wybierz ponownie.
- **Nie da się wybrać elementu.** Zawartości osadzonej ramki (iframe) nie można odczytać. Pomóc może tytuł karty lub podgląd linku.
- **Postęp multimediów jest błędny.** Odczytywany jest tylko pierwszy odtwarzacz wideo lub audio na stronie głównej dokumentu.
- **Obraz lub link jest pusty.** Wybierz sam obraz lub link. Obrazy muszą używać `https`.
- **Nic się nie pojawia.** Sprawdź pierwszą linię i każdy [warunek](/guides/presence-creator-conditions) ukrywający aktywność.
- **Przycisk Następny krok jest nieaktywny.** Popraw komunikaty widoczne nad przyciskami.

Jeśli kreator działa, a Discord pozostaje pusty, skorzystaj z [poradnika rozwiązywania problemów z Rich Presence](/guides/rich-presence-not-showing).
