---
title: Sayfa adresini durumda kullanma
description: Sayfa adresinin bir kısmını, örneğin bir kimliği veya arama terimini, sayfa öğesi olarak al ve Nowly varlık oluşturucusunda (beta) metinlerde, bağlantılarda ve koşullarda kullan.
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Bazı bilgiler yalnızca adreste bulunur: bir video tanımlayıcısı, bir kullanıcı adı, bir arama terimi. Oluşturucu bunu diğer her [sayfa öğesi](/guides/presence-creator-page-content) gibi okuyabilir.

> Oluşturucu **beta** aşamasındadır. Ekran görüntüleri Nowly'nin geliştirme önizlemesini İngilizce ve simüle edilmiş verilerle gösterir, gerçek bir Discord bağlantısı değildir.

## Adresin bir kısmını al

1. **Sayfa öğeleri** bölümünde **Diğer bilgi** seçeneğini, ardından **Adresin bir parçası** seçeneğini seç.
2. **Yolun bir parçası** ve **Parça numarası** seçeneklerini ya da **Bir ? parametresi** ve **Parametre adı** seçeneklerini seç.
3. Bir **Ad** ver ve **Kaydet** seçeneğini seç. **Sayfada bulundu** alanı, açık sekmede okunan değeri gösterir.

`https://site.com/watch/abc123?t=5` için 1. parça `watch`, 2. parça `abc123`, `t` parametresi ise `5`'tir. Eksik bir kısım boş bir değer verir ve eksik sayılır. Kısmı değiştirmek için öğeyi düzenleme düğmesiyle yeniden açabilirsin.

![Numara ve adla Adresin bir kısmı sayfası](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Numara ve adla Adresin bir kısmı sayfası.")

![Adresten okunan öğeyle sayfa öğeleri listesi](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Adresten okunan öğeyle sayfa öğeleri listesi.")

## Sayfanın tam adresini ekle

1. **Sayfa öğeleri** içinde **Diğer bilgi** seçeneğini seç.
2. **Sayfanın gizli bilgileri** içinde **Sayfa adresi** seçeneğini seç.

![Gizli sayfa bilgileri sayfası](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Gizli sayfa bilgileri sayfası.")

Bu öğe, `?` ve `#` sonrası bölümler dahil tam adresi tutar. Bu, yalnızca yolu karşılaştıran ve `?` sonrasını yok sayan algılanan sayfa adresinden farklıdır ([Ayrıntı sayfasını profilden ayırma](/guides/presence-creator-detail-vs-profile) rehberine bak).

Adres cihazında okunur. Discord'a yalnızca bir metne veya bağlantıya koyarsan ulaşır, bu yüzden yalnızca profilinde göstermekten çekinmeyeceğin şeyleri kullan.

![Sayfa adresi öğesiyle sayfa öğeleri listesi](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Sayfa adresi öğesiyle sayfa öğeleri listesi.")

## Bir bölümünü oku

Öğenin yanındaki sihirli değneği seç ve blok ekle ([Metni temizleme ve bölme](/guides/presence-creator-clean-text) rehberine bak). `https://site.com/watch/abc123?t=5` adresini ele alalım:

- `/watch/([^/?#]+)` ile **... desenini bul**, `abc123` değerini tutar: parantez içindeki bölüm.
- Ya da `/watch/` için **... sonrasını tut**, sonra `?` için **... noktasında böl** ve ilk parçayı tut: yine `abc123`.
- `[?&]t=(\d+)` ile **... desenini bul**, `t` parametresinin değeri olan `5` değerini tutar.

**Örnek**, öğeyi seçtiğinde okunan adresle başlar. Bloklarını denemek için başka bir adres yaz. Hiçbir şey bulamayan blok boş sonuç verir, bu da eksik sayılır.

## Sonucu kullan

- Bir metinde öğenin adını süslü parantez içinde yaz, örneğin `{videoId}`.
- Bir düğme veya görsel bağlantısında `https://` ile başlayan özel bir bağlantı kullan, örneğin `https://site.com/watch/{videoId}`. Değer eksik olduğu sürece düğme veya görsel atlanır.
- Bir [koşulda](/guides/presence-creator-conditions) öğeyi **Sayfa öğesi** altında seç, örneğin adres `/live/` **içerir**.

Değerleri gerçek bir sayfada [canlı testle](/guides/presence-creator-test-troubleshooting) kontrol et.
