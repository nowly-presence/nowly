---
title: Kod yazmadan Discord varlığı oluşturma
description: Nowly varlık oluşturucu (beta) ile bir siteyi Discord'da göster: gereksinimler, altı adım ve ilk örnek, hiç kod yazmadan.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Varlık, bir siteyi kullanırken Discord'da ne gösterileceğini Nowly'ye söyler. Varlık oluşturucu ile bunu uzantının içinden hazırlarsın: görselleri ve metinleri eklersin, sonra Discord'un göstermesini istediğin şeyi sayfada tıklayarak seçersin. Kodu senin yerine Nowly üretir.

> Varlık oluşturucu **beta** aşamasında: bazı ekranlar ve kurallar hâlâ değişebilir. Ekran görüntüleri, Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir. Uzantı arayüzünü anlatır, gerçek bir Discord bağlantısı değildir.

## Başlamadan önce

- Masaüstü tarayıcıda Nowly **2.6.0 veya daha yeni** bir sürüm kullan: Chrome, başka bir Chromium tarayıcısı veya Firefox. Mobil Firefox uzantıyı çalıştıramaz.
- Taslak oluşturmak ve düzenlemek için hesap gerekmez. [Varlığını göndermek](/guides/presence-creator-submit) için Discord ile giriş yapılmış bir Nowly hesabı gerekir.
- Kendi profilinde denemek için **Nowly Desktop** ve Discord masaüstü uygulamasını aç. Nowly'de yeniysen [Nowly kurulumu](/guides/set-up-nowly) rehberini izle.
- Henüz kitaplıkta olmayan bir site seç: iki varlık aynı adı taşıyamaz.

## Oluşturucuyu aç

![Karşılama kartı ve yeni varlık düğmesi olan oluşturma sekmesi](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Oluştur (Create) sekmesinde New presence ile başla.")

1. Nowly yan panelini, ardından **Oluştur** sekmesini aç. Ekranın başlığı **Varlık oluştur** olur ve üzerinde **Beta** etiketi bulunur.
2. **Yeni varlık** seçeneğini seç.

Kitaplıkta arama sonuç vermediğinde **Varlığı oluştur** düğmesi de oraya götürür. Sekmeyi görmüyorsan **Ayarlar**, **Gezinme** bölümüne bak: gizlenmiş olabilir.

## Altı adım

| Adım | Ne yaparsın | Rehber |
| --- | --- | --- |
| Görseller | Banner, logo ve simge eklersin | [Görseller ve kimlik](/guides/presence-creator-identity) |
| Kimlik | Hizmetin adını, sitelerini, rengini ve kategorisini girersin | [Görseller ve kimlik](/guides/presence-creator-identity) |
| Dil | Yazım dilini ve çeviri yöntemini seçersin | [Diller](/guides/presence-creator-identity) |
| Açıklamalar | Varlığı kitaplık için anlatırsın | [Açıklamalar](/guides/presence-creator-identity) |
| Algılanan sayfalar | Hangi sayfaların sayılacağını ve Discord'un ne göstereceğini belirlersin | [Sayfalar](/guides/presence-creator-pages) |
| Kontrol et ve gönder | Her şeyi kontrol edip gönderirsin | [İnceleme](/guides/presence-creator-submit) |

## İlk örnek

Bir video sitesi düşünelim. Örnek değerleri kendi değerlerinle değiştir.

1. Üç görseli ekle ve banner'ı kullanabileceğini onayla.
2. Hizmet adını ve alan adını gir, örneğin `example-tube.com`.
3. Yalnızca tek dilde yazmak için **Otomatik çevir** seçeneğini koru.
4. Kısa bir açıklama ve en az bir özellik yaz.
5. **Sayfa ekle** seçeneğini seç, sayfaya Video adını ver ve `/watch` adresini gir.
6. Geçerli sekmede bir video aç, **Seç** seçeneğini seç, başlığa tıkla ve ona `title` adını ver. Bu adımı [Sayfa içeriği](/guides/presence-creator-page-content) rehberi anlatır.
7. İlk satıra `İzliyor: {title}` yaz.
8. [Sonucu kontrol etmek](/guides/presence-creator-test-troubleshooting) için **Canlı test** altında **Test et** seçeneğini seç.

## Adımlar arasında gezinme

Geçerli adımda sorun olduğu sürece **Sonraki adım** devre dışı kalır: düğmelerin üstündeki ileti neyi düzeltmen gerektiğini söyler. Üstteki adım seçici **Şuraya git** listesini açar; buradan her adıma veya sayfaya gidebilirsin. **Daha sonra devam et** oluşturucudan çıkar. Taslak, sen ilerledikçe tarayıcıya kaydedilir; sayfa değişiklikleri onayladığında kaydedilir.

Daha sonra [koşullarla](/guides/presence-creator-conditions) durumu sayfaya göre değiştirebilirsin. Kod yazmayı tercih ediyorsan [İlk Nowly varlığını oluştur](/guides/create-your-first-presence) rehberine bak.
