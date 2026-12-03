---
title: Ayrıntı sayfasını profilden ayırma
description: /movie/42 ile /user/42/posts sayfalarını adresin başı ve adres öğeleriyle ayır, düzenli ifadeler kullan ve Nowly varlık oluşturucusunda (beta) testleri Ve ile Veya ile birleştir.
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Bir sitede çoğu zaman birbirine benzeyen adresler olur: `/watch/42` adresinde bir video, `/user/42` adresinde bir profil ve `/user/42/posts` adresinde gönderilerinin listesi. Discord doğru durumu göstersin diye her sayfa türüne ayrı bir kayıt ver.

> Oluşturucu **beta** aşamasındadır. Nowly'nin geliştirme önizlemesi İngilizce ve simüle edilmiş verilerle gösterilir, gerçek bir Discord bağlantısı değildir.

## Değişen kısmı öğe olarak tut

Adresin yalnızca sabit başını yaz, değişen kısmı sayfa öğesi olarak al. **Algılanan sayfalar** bölümünde bir sayfa aç, **Şununla başlar** seçeneğini bırak ve **Adres** alanına `/movie/` yaz. `42` adresin parçası değildir.

1. **Sayfa öğeleri** bölümünde **Diğer bilgi** seçeneğini, ardından **Adresin bir parçası** seçeneğini seç.
2. **Yolun bir parçası** ve **Parça numarası** seçeneklerini seç: `/movie/42` içinde 1. parça `movie`, 2. parça `42`'dir. `?id=42` için **Bir ? parametresi** seçeneğini seç ve **Parametre adı** alanına `id` yaz.
3. `id` gibi bir **Ad** ver ve **Kaydet** seçeneğini seç.

![Numara ve adla Adresin bir kısmı sayfası](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Numara ve adla Adresin bir kısmı sayfası.")

`{id}` ifadesini bir metinde veya bağlantıda kullan ya da öğeyi bir [koşulda](/guides/presence-creator-conditions) seç.

![Adresten okunan öğeyle sayfa öğeleri listesi](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Adresten okunan öğeyle sayfa öğeleri listesi.")

Benzer sayfaları ayırmak için her türe kendi sayfasını ver:

| Sayfa | Eşleşme türü | Adres |
| --- | --- | --- |
| Bir kullanıcının gönderileri | **İçerir** | `/posts` |
| Profil | **Şununla başlar** | `/user/` |
| Film | **Şununla başlar** | `/movie/` |

- Nowly eşleşen ilk sayfayı kullanır: gönderiler sayfasını profil sayfasının üstüne koy.
- **Geçerli sekmenin adresini kullan** alanı açık sekmenden doldurur. Kimliğe benzeyen ilk kısma (bir sayı veya uzun bir kod) kadar adresin başını korur ve onun için bir `id` öğesi ekler. `/user/alice` gibi okunabilir bir kısım adreste kalır, bu yüzden sonucu kontrol et.
- Eski desen söz dizimiyle (`/movie/[id]`) oluşturulan sayfalar çalışmaya devam eder ve eşleşme türlerini korur.

![İle başlar ve /video/ yazılı adres alanı](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "İle başlar ve /video/ yazılı adres alanı.")

## Düzenli ifade kullan

Adresin başıyla anlatılamayan bir biçim için **Eşleşme türü** seçeneğini **Düzenli ifade** yap. `?` sonrasındaki kısım olmadan adreste denenir ve büyük küçük harf ayrımı yapılmaz. Sabitlenmemiştir: adresin tamamını eşleştirmek için `^` ile başla ve `$` ile bitir.

Örneğin `^/(movie|tv)/\d+$` ifadesi `/movie/42` ve `/tv/7` ile eşleşir, `/movie/inception` ile eşleşmez. Geçersiz bir ifade sen düzeltene kadar bildirilir.

![Eşleşme türü Düzenli ifade ve bir adres](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Eşleşme türü Düzenli ifade ve bir adres.")

Birkaç biçimi tek sayfayla kapsamak için bunun yerine **Adres ekle** seçeneğini kullan: aynı eşleşme türüyle en fazla 10 adres, biri yeterlidir.

## Sayfaları sırala

Nowly eşleşen ilk sayfayı kullanır. En özel sayfaları üste, geniş olanları sona koy; ayrıntısı [Bir sitenin sayfalarını ekleme](/guides/presence-creator-pages) rehberinde.

## Testleri Ve ve Veya ile birleştir

Bazen adres yetmez, örneğin canlı yayın ve tekrarı aynı adresi paylaşıyorsa. Sayfaya bir [koşul](/guides/presence-creator-conditions) ekle:

1. **Koşullar** altında **Ekle** seçeneğini seç.
2. **Eğer** altında bir **Sayfa öğesi**, **Koşul** ve değer seç, örneğin başlık `live` **içerir**.
3. Bir test daha eklemek için **Test ekle** seçeneğini seç, örneğin sayfa adresi `/live/` **kalıpla eşleşir**.
4. İkinci testten itibaren **Testleri birleştir** şu seçenekleri sunar: **Ve** (her test doğru olmalı) ve **Veya** (biri yeter).
5. **O zaman** altında **Eylem ekle** seçeneğini seç, ardından **Tamam**.

- Tek bir seçim tüm testler için geçerlidir, grup yoktur. Bir koşul en fazla 4 test içerir. Ve ile Veya'yı karıştırmak için iki koşul yaz: bir şeyi değiştiren son koşul kazanır.
- Bir test kaldırılmış bir öğeyi gösteriyorsa veya değeri geçersizse koşulun tamamı hiçbir şey yapmaz ve bildirilir.

Son olarak her türden gerçek bir sayfada [canlı testi](/guides/presence-creator-test-troubleshooting) çalıştır.
