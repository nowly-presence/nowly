---
title: Obrazy, tożsamość, języki i opisy
description: Rozmiary obrazów, zasady nazwy i domeny, tłumaczenie automatyczne lub ręczne oraz limity opisów w kreatorze obecności (beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

Pierwsze cztery kroki [kreatora obecności](/guides/create-presence-without-code) określają, jak twoja obecność wygląda w bibliotece i na Discordzie.

> Kreator jest w wersji **beta**. Zrzuty ekranu pokazują angielski podgląd deweloperski Nowly z danymi symulowanymi, a nie prawdziwe połączenie z Discordem.

## Grafiki

![Krok grafik z dodanym banerem, logo i ikoną](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "W kroku Visuals dodaj Banner, Logo i Icon.")

| Obraz | Rozmiar końcowy | Zasady |
| --- | --- | --- |
| Baner | 1920 x 1080, JPG | Przycięty tak, by wypełnił ramkę |
| Logo | 300 x 300, PNG | Z tłem, przycięte tak, by wypełniło kwadrat |
| Ikona | 128 x 128, PNG | Przezroczyste tło, dopasowana w kwadracie |

Możesz importować pliki PNG, JPEG, WebP lub SVG o wielkości do **12 MB** każdy. Nowly zmienia ich rozmiar. Jeśli obraz trzeba było powiększyć, ostrzeżenie informuje, że może być rozmyty. Ikona z nieprzezroczystymi krawędziami jest odrzucana.

Musisz też zaznaczyć pole potwierdzające, że baner jest wolny od opłat licencyjnych albo udostępniony przez usługę i że możesz go użyć.

## Tożsamość

![Krok tożsamości z nazwą Example Tube, domeną example-tube.com, kolorem i kategorią](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Podaj nazwę usługi, strony, główny kolor i kategorię.")

- **Nazwa usługi**: od 1 do 40 znaków. Dozwolone są litery, cyfry, spacje i `. + ! & ' -`, a nazwa musi zaczynać się od litery lub cyfry. Nie może jej już używać obecność z biblioteki.
- **Strony internetowe**: dodaj co najmniej jedną domenę, bez `https://` i `www`. Subdomeny są uwzględnione. Przyjmowanych jest maksymalnie 10 domen.
- **Kolor główny**: proponowany na podstawie logo, można go zmienić.
- **Kategoria**: Streaming, Muzyka, Wideo, Społeczności, Gry, Narzędzia, AI, Nauka, Tworzenie lub Inne.

Autora nie wpisujesz: przy wysyłce jako autor widoczne jest twoje konto.

## Język

![Krok języka z językiem pisania i wyborem tłumaczenia](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Wybierz język pisania i sposób uzyskania pozostałych języków.")

Pole **Język pisania** jest wykrywane z przeglądarki. Następnie wybierz opcję:

- **Tłumacz automatycznie**: piszesz tylko w tym języku. Przed publikacją Nowly tłumaczy teksty na wszystkie języki witryny za pomocą Microsoft Azure AI Translator. Nazwy w nawiasach klamrowych, takie jak `{title}`, są zachowywane. Gdy tłumaczenie jest za długie, etykieta przycisku zachowuje tekst oryginalny, a inne teksty są ucinane na słowie.
- **Przetłumaczę sam**: wybierasz języki i sam piszesz każdy z nich. Angielski jest wymagany. Przy opisach i tekstach stron pojawiają się wtedy karty języków.

## Opisy

![Krok opisów z krótkim opisem, długim opisem i funkcjami](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Opisz to, co ludzie przeczytają przed instalacją obecności.")

| Pole | Wymagane | Limit |
| --- | --- | --- |
| Krótki opis | Tak | 120 znaków |
| Długi opis | Nie | 600 znaków |
| Funkcje | Co najmniej jedna | Do 5, po 80 znaków |

Przy tłumaczeniu ręcznym wypełnij wymagane pola w każdym wybranym języku. Napisz konkretnie, co pojawia się na Discordzie.

Dalej: [dodaj strony serwisu](/guides/presence-creator-pages).
