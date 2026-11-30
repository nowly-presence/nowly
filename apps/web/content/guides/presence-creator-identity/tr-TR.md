---
title: Görseller, kimlik, diller ve açıklamalar
description: Varlık oluşturucuda (beta) görsel boyutları, ad ve alan adı kuralları, otomatik veya elle çeviri ve açıklama sınırları.
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

[Varlık oluşturucunun](/guides/create-presence-without-code) ilk dört adımı, varlığının kitaplıkta ve Discord'da nasıl görüneceğini belirler.

> Oluşturucu **beta** aşamasında. Ekran görüntüleri Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir Discord bağlantısı değildir.

## Görseller

![Banner, logo ve simge eklenmiş görsel adımı](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Visuals adımında Banner, Logo ve Icon ekle.")

| Görsel | Son boyut | Kurallar |
| --- | --- | --- |
| Afiş | 1920 x 1080, JPG | Çerçeveyi dolduracak şekilde kırpılır |
| Logo | 300 x 300, PNG | Arka planıyla, kareyi dolduracak şekilde kırpılır |
| Simge | 128 x 128, PNG | Saydam arka plan, karenin içine sığdırılır |

Her biri en fazla **12 MB** olan PNG, JPEG, WebP veya SVG dosyaları içe aktarabilirsin. Nowly boyutlandırır. Bir görselin büyütülmesi gerektiyse, bulanık görünebileceğini bildiren bir uyarı çıkar. Kenarları opak olan simge reddedilir.

Ayrıca banner'ın telifsiz olduğunu veya hizmet tarafından sağlandığını ve kullanabileceğini onaylayan kutuyu işaretlemelisin.

## Kimlik

![Example Tube, example-tube.com, renk ve kategori girilmiş kimlik adımı](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Hizmetin adını, sitelerini, ana rengini ve kategorisini gir.")

- **Hizmet adı**: 1 ile 40 karakter arası. Harf, rakam, boşluk ve `. + ! & ' -` kullanılabilir, ad bir harf veya rakamla başlamalıdır. Kitaplıktaki bir varlık bu adı zaten kullanıyor olmamalı.
- **Web siteleri**: `https://` ve `www` olmadan en az bir alan adı ekle. Alt alan adları dahildir. En fazla 10 alan adı kabul edilir.
- **Ana renk**: logodan önerilir, değiştirebilirsin.
- **Kategori**: Yayın, Müzik, Video, Sosyal, Oyun, Araçlar, Yapay zekâ, Öğrenme, Üretici veya Diğer.

Yazar girmezsin: gönderdiğinde yazar olarak hesabın gösterilir.

## Dil

![Yazım dili ve çeviri seçimi bulunan dil adımı](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Yazım dilini, ardından diğer dillerin nasıl hazırlanacağını seç.")

**Yazım dili** tarayıcından algılanır. Sonra bir seçenek belirle:

- **Otomatik çevir**: yalnızca o dilde yazarsın. Nowly, yayımlamadan önce Microsoft Azure AI Translator ile sitenin tüm dillerine çevirir. `{title}` gibi süslü ayraç içindeki adlar korunur. Çeviri fazla uzunsa düğme etiketi özgün metni korur, diğer metinler bir kelimeden kesilir.
- **Kendim çevireceğim**: dilleri seçer ve her birini kendin yazarsın. İngilizce zorunludur. Bu durumda açıklamalarda ve sayfa metinlerinde dil sekmeleri görünür.

## Açıklamalar

![Kısa açıklama, uzun açıklama ve özellikler bulunan açıklama adımı](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "İnsanların varlığı yüklemeden önce okuyacaklarını yaz.")

| Alan | Zorunlu | Sınır |
| --- | --- | --- |
| Kısa açıklama | Evet | 120 karakter |
| Uzun açıklama | Hayır | 600 karakter |
| Özellikler | En az bir | En fazla 5, her biri 80 karakter |

Elle çeviride zorunlu alanları seçtiğin her dilde doldur. Discord'da tam olarak neyin görüneceğini söyle.

Sırada: [sitenin sayfalarını ekle](/guides/presence-creator-pages).
