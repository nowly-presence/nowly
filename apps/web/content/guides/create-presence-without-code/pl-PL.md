---
title: Tworzenie obecności na Discordzie bez programowania
description: Pokaż stronę na Discordzie w kreatorze obecności Nowly (beta): wymagania, sześć kroków i pierwszy przykład, bez pisania kodu.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Obecność mówi Nowly, co pokazywać na Discordzie, gdy korzystasz ze strony. W kreatorze obecności zbudujesz ją w samym rozszerzeniu: dodajesz obrazy i teksty, a potem klikasz na stronie to, co ma wyświetlać Discord. Kod generuje za ciebie Nowly.

> Kreator obecności jest w wersji **beta**: niektóre ekrany i zasady mogą się jeszcze zmienić. Zrzuty ekranu pokazują angielski podgląd deweloperski Nowly z danymi symulowanymi. Przedstawiają interfejs rozszerzenia, a nie prawdziwe połączenie z Discordem.

## Zanim zaczniesz

- Używaj Nowly **2.6.0 lub nowszego** w przeglądarce na komputerze: Chrome, innej przeglądarce Chromium albo Firefoksie. Firefox na telefony nie obsłuży rozszerzenia.
- Do tworzenia i edycji szkiców konto nie jest potrzebne. Aby [wysłać obecność](/guides/presence-creator-submit), potrzebujesz konta Nowly połączonego przez Discord.
- Do testów na swoim profilu otwórz **Nowly Desktop** i aplikację Discord na komputer. Pierwszy raz z Nowly? Przejdź przez [konfigurację Nowly](/guides/set-up-nowly).
- Wybierz stronę, której nie ma jeszcze w bibliotece: dwie obecności nie mogą mieć tej samej nazwy.

## Otwórz kreator

![Karta tworzenia z kartą powitalną i przyciskiem nowej obecności](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Zacznij na karcie Twórz (Create) od przycisku New presence.")

1. Otwórz panel boczny Nowly, a potem kartę **Twórz**. Ekran nosi tytuł **Utwórz obecność** i ma oznaczenie **Beta**.
2. Wybierz **Nowa obecność**.

Gdy wyszukiwanie w bibliotece nic nie znajdzie, prowadzi tam też przycisk **Utwórz obecność**. Jeśli nie widzisz karty, sprawdź **Ustawienia**, **Nawigacja**: można ją ukryć.

## Sześć kroków

| Krok | Co robisz | Poradnik |
| --- | --- | --- |
| Grafiki | Dodajesz baner, logo i ikonę | [Obrazy i tożsamość](/guides/presence-creator-identity) |
| Tożsamość | Nazywasz usługę, podajesz strony, kolor i kategorię | [Obrazy i tożsamość](/guides/presence-creator-identity) |
| Język | Wybierasz język pisania i tłumaczenie | [Języki](/guides/presence-creator-identity) |
| Opisy | Opisujesz obecność dla biblioteki | [Opisy](/guides/presence-creator-identity) |
| Wykrywane strony | Wskazujesz, które strony się liczą i co pokazuje Discord | [Strony](/guides/presence-creator-pages) |
| Sprawdź i wyślij | Sprawdzasz wszystko i wysyłasz | [Weryfikacja](/guides/presence-creator-submit) |

## Pierwszy przykład

Weźmy serwis z filmami. Przykładowe wartości zastąp swoimi.

1. Dodaj trzy obrazy i potwierdź, że możesz użyć banera.
2. Wpisz nazwę usługi i jej domenę, na przykład `example-tube.com`.
3. Zostaw opcję **Tłumacz automatycznie**, aby pisać tylko w jednym języku.
4. Napisz krótki opis i co najmniej jedną funkcję.
5. Wybierz **Dodaj stronę**, nazwij stronę Film i wpisz adres `/watch`.
6. Otwórz film w bieżącej karcie, wybierz **Wybierz**, kliknij tytuł i nazwij go `title`. Ten krok wyjaśnia poradnik [Zawartość strony](/guides/presence-creator-page-content).
7. Jako pierwszą linię wpisz `Ogląda {title}`.
8. W sekcji **Test na żywo** wybierz **Testuj**, aby [sprawdzić efekt](/guides/presence-creator-test-troubleshooting).

## Przechodzenie między krokami

Przycisk **Następny krok** jest nieaktywny, dopóki bieżący krok ma problem: komunikat nad przyciskami mówi, co poprawić. Selektor kroków u góry otwiera **Przejdź do**, skąd przejdziesz do dowolnego kroku lub strony. **Dokończ później** zamyka kreator. Szkic zapisuje się w przeglądarce w trakcie pracy; zmiany na stronie zapisują się po ich zatwierdzeniu.

Później możesz zmieniać status zależnie od strony za pomocą [warunków](/guides/presence-creator-conditions). Jeśli wolisz pisać kod, zobacz [Stwórz swoją pierwszą obecność Nowly](/guides/create-your-first-presence).
