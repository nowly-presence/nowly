---
title: Bir sitenin sayfalarını ekleme
description: Nowly varlık oluşturucuda (beta) adres eşleştirme, sayfa sıralama, gezinme ve etkinlik türü seçimi.
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Bir varlık, sayfa türüne göre farklı bir şey gösterir: video, arama, profil. **Algılanan sayfalar** adımında en az bir, en fazla 100 sayfa tanımlarsın.

> Oluşturucu **beta** aşamasında. Ekran görüntüleri Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir Discord bağlantısı değildir.

![Video ve Search sayfaları ile gezinme seçeneği bulunan algılanan sayfalar adımı](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Sayfaların, denendikleri sırayla.")

## Sayfa ekle

**Sayfa ekle** seçeneğini seç, sayfaya bir ad (en fazla 40 karakter), bir adres ve bir etkinlik türü ver.

![Video adı, /watch adresi ve etkinlik türü bulunan sayfa düzenleyicisinin üst kısmı](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Sayfanın adını, adresini ve etkinlik türünü ayarla.")

Adres, alan adından sonraki kısımdır, örneğin `/watch`. `?` işaretinden sonrası karşılaştırılmaz.

| Eşleşme türü | Sayfa, adres şu durumdayken geçerlidir |
| --- | --- |
| Şununla başlar | metninle başlıyorsa |
| Tam olarak | sondaki `/` olsun olmasın metninin aynısıysa |
| İçerir | metnini herhangi bir yerinde içeriyorsa |
| Düzenli ifade | düzenli ifadenle eşleşiyorsa (büyük/küçük harf ayrımı yok) |
| Tüm sayfalar | sitenin herhangi bir adresiyse |

**Şununla başlar** ile `/movie/`, `/movie/42` ve altındaki tüm sayfalarla eşleşir. `/user/42` ile `/user/42/posts` sayfalarını ayırmak için daha özel sayfayı öne koy: Nowly eşleşen ilk sayfayı kullanır. `42` gibi değişen kısım adrese yazılmaz: onu sayfa öğesi olarak al ([Ayrıntı sayfasını profilden ayırma](/guides/presence-creator-detail-vs-profile) bölümüne bak). **Düzenli ifade** seçeneğini yalnızca diğer türlerin anlatamadığı bir biçim için kullan. Geçersiz bir ifade, düzeltene kadar gönderimi engeller. Ayrıntılar için [Sayfa adreslerini eşleştirme](/guides/presence-creator-page-address) bölümüne bak.

- **Adres ekle** ile bir sayfa aynı eşleşme türünde en fazla 10 adresi kapsar, örneğin `/movie/` ve `/tv/`. Birinin uyması yeterlidir.
- **Geçerli sekmenin adresini kullan** alanı açık sekmenden doldurur. Sekme, listendeki ilk web sitesinde olmalıdır. **Şununla başlar** ile, bir sayı gibi kimliğe benzeyen ilk kısma kadar adresin başı korunur ve o kısım sayfa öğesi olarak eklenir.
- Tam bir adres yapıştırırsan yalnızca yolu korunur. Başka bir siteye ait adres bildirilir.

![İle başlar ve /video/ yazılı adres alanı](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "İle başlar ve /video/ yazılı adres alanı.")

## Sayfaları sırala

Nowly sayfaları yukarıdan aşağıya dener ve **ilk eşleşeni** kullanır. En belirgin olanlar önce gelecek şekilde sürükle. Adresi boş olan veya **Tüm sayfalar** olarak ayarlanan sayfa her şeyle eşleşir: sonda olmalıdır.

## Sitenin diğer sayfaları

Sayfalarından hiçbirine uymayan sayfalarda varlık adını "Geziniyor" satırıyla göstermek için **Sitenin diğer sayfaları** seçeneğini aç. Varlığı yükleyenler **Gezinme etkinliğini göster** ayarına sahip olur; bu ayar **varsayılan olarak kapalıdır**.

## Etkinlik türü

| Tür | Uygun olduğu içerik |
| --- | --- |
| İzliyor | Videolar, diziler ve canlı yayınlar |
| Dinliyor | Müzik, podcast ve radyo |
| Oynuyor | Oyunlar ve diğer her şey |
| Yarışıyor | Maçlar ve turnuvalar |

## Kaydet veya iptal et

Bir sayfadaki değişiklikler sen onaylayana kadar ayrı tutulur. **Kaydet ve sonraki adım** kaydeder ve **Kontrol et ve gönder** adımına geçer; sayfalarına dönmek için **Geri** düğmesini kullan. **İptal** değişiklikleri atar. Başka bir yoldan çıkarsan oluşturucu **Kaydet** veya **Vazgeç** seçeneklerini sorar.

Sayfada sorun olduğu sürece, örneğin ilk satır boşken, kaydetme düğmesi devre dışı kalır. Sonra [Discord'un ne göstereceğini seç](/guides/presence-creator-page-content).
