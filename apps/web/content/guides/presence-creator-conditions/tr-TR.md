---
title: Durumu koşullarla değiştirme
description: Nowly varlık oluşturucuda (beta) bir sayfa öğesine göre metinleri, görselleri veya düğmeleri değiştir ya da etkinliği gizle.
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Koşul, durumu sayfada görünene göre değiştirir: canlı yayında başka bir metin, gizlenen bir düğme veya hiç etkinlik olmaması. En az bir [sayfa öğesi](/guides/presence-creator-page-content) gerekir.

> Oluşturucu **beta** aşamasında. Ekran görüntüsü Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir Discord bağlantısı değildir.

![Koşul düzenleyicisi: title lo-fi içeriyorsa ikinci satırı değiştir](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "title lo-fi içeriyorsa ikinci satırı değiştir.")

## Koşul oluştur

1. Sayfa düzenleyicisinde **Koşullar** bölümünü bul ve **Ekle** seçeneğini seç.
2. **Eğer** altında **Sayfa öğesi**, **Değeri şöyle oku**, karşılaştırma ve gerekiyorsa değeri seç.
3. **O zaman** altında **Eylem ekle** seçeneğini seç.
4. Koşul yanlışken de bir şey yapmak için istersen **Değilse** seçeneğini aç.
5. **Tamam** seçeneğini seç.

Birden fazla şeyi aynı anda kontrol etmek için **Test ekle** seçeneğini seç (en fazla 4 test). **Testleri birleştir**, kuralın **Ve** (tüm testler doğru) mu yoksa **Veya** (en az biri doğru) mu gerektirdiğini belirler. Seçim kuralın tüm testleri için geçerlidir, **Bu testi kaldır** ise birini siler.

![Ve ile bağlanmış iki testli koşul](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Ve ile bağlanmış iki testli koşul.")

Kuralın altındaki cümle, kuralı öğeyi seçerken kaydedilen örnek değerle kontrol eder. Geçerli sayfayı kontrol etmek için [canlı testi](/guides/presence-creator-test-troubleshooting) kullan.

Sayfa adresinin bir kısmı, örneğin bir kimlik, aynı zamanda bir sayfa öğesidir: [Sayfa adresini bir durumda kullanma](/guides/presence-creator-page-address) bölümüne bak.

## Karşılaştırmalar

| Okuma türü | Kullanılabilen karşılaştırmalar |
| --- | --- |
| Metin | içerir, içermez, eşittir, eşit değildir, ile başlar, ile biter, kalıpla eşleşir, boştur, boş değildir |
| Sayı | büyüktür, en az, küçüktür, en çok, eşittir, farklıdır, arasındadır |
| Mantıksal | sayfada var, sayfada yok |

- Metin karşılaştırmaları büyük küçük harfi ve baştaki, sondaki boşlukları dikkate almaz. Desen bir düzenli ifadedir; onda da harf büyüklüğü önemsizdir.
- Sayıda yalnızca rakamlar, noktalar ve eksi işaretleri kalır: `1,284` 1284 okunur, `1,5` ise 15, `1.2K` 1.2 okunur.
- Eksik öğe boş metindir ve sayı değildir. **içermez** veya **farklıdır** gibi olumsuz karşılaştırmalar o durumda doğru olur.
- Mantıksal tür yalnızca öğenin bir değeri olup olmadığına bakar.

## Eylemler

| Grup | Değiştirebileceklerin |
| --- | --- |
| Metinler | İlk satır, ikinci satır, etkinlik adı, büyük görselin üzerine gelince görünen metin |
| Görseller | Büyük görsel, küçük görsel (simgen dahil) |
| Etkinlik | Etkinlik türü, gösterilen süre |
| Düğmeler | Düğmeyi gizleme, metnini veya bağlantısını değiştirme |
| Durum | Etkinliği gizleme |

## Sıra ve sınırlar

Koşullar sayfanın normal durumundan sonra yukarıdan aşağıya okunur. İki koşul aynı şeyi değiştirirse **sonuncusu geçerli olur**. **Durumu gizle** eylemi, sonrasında ne gelirse gelsin etkinliği kaldırır.

Bir sayfada 10 koşul, her dalda 8 eylem ve karşılaştırılan değerde 128 karakter olabilir. Eksik bir koşul ya da silinmiş bir öğeye veya düğmeye bağlı koşul, düzeltene kadar göndermeyi engeller.
