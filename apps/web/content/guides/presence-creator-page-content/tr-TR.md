---
title: Discord'un ne göstereceğini seçme
description: Nowly varlık oluşturucuda (beta) sayfa öğelerini seç, durum satırlarını yaz, görseli, düğmeleri ve süreyi ayarla.
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Her [sayfa](/guides/presence-creator-pages) için hangi bilginin okunacağını ve Discord'da nasıl görüneceğini sen seçersin.

> Oluşturucu **beta** aşamasında. Ekran görüntüleri Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir Discord bağlantısı değildir.

## Sayfada öğe seç

1. Geçerli sekmede sitenin eşleşen bir sayfasını aç.
2. **Sayfa öğeleri** altında **Seç** seçeneğini seç.
3. İstediğin şeyin üzerine gel. Yukarı ve aşağı ok tuşları seçimi genişletir veya daraltır. Onaylamak için tıkla ya da Enter'a bas, iptal için Escape'e bas. Yüzen çubuk engel olursa taşıyabilirsin.
4. **Bu öğeye ad ver** penceresinde öğeyi **Metin**, **Görsel** veya **Bağlantı** olarak okumayı seç, ad ver ve onayla.

![Öğe seçildikten sonra açılan öğeyi adlandırma paneli](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Kısa bir ad öğeyi değişkene dönüştürür (Name this element).")

Adda yalnızca harf ve rakamlar kalır; Latin dışı karakterler silinir. Metinlerinde süslü ayraç içinde kullan, örneğin `{title}`. Görsel veya bağlantı için çevresindeki bloğu değil, görselin ya da bağlantının kendisini seç. Görsellerin `https` adresi olmalıdır.

Bir şeye tıklamak zorsa **Diğer bilgi** sekme başlığını ve bağlantı önizlemesinin başlığını, açıklamasını veya görselini sunar. Her site bunları sağlamaz. Bir sayfada en fazla 12 öğe olabilir ve gömülü çerçevelerin içeriği seçilemez. **Sayfa adresi**, `?` ve `#` bölümleriyle birlikte sayfanın tam adresini verir. Bilgisayarında okunur ve yalnızca bir metinde ya da bağlantıda kullanırsan Discord'a ulaşır.

Bir metni kullanmadan önce temizlemek için öğede **title öğesini dönüştür** seçeneğini seç (eylem, öğenin adını taşır). **Blok ekle** ile tek tek blok ekleyerek metni bölebilir, değiştirebilir, ayıklayabilir, harf biçimini değiştirebilir veya sınırlayabilirsin; en fazla 8 blok. **Parçalara böl** aynı anda birkaç öğe oluşturur, örneğin **3 öğe oluştur** ile. Bkz. [Metni temizleme](/guides/presence-creator-clean-text).

> Her öğe sayfadan okunan bir **örnek değer** saklar. Bu değer taslağa kaydedilir, eşitleme açıksa eşitlenir ve varlıkla birlikte gönderilir. Kişisel veya özel içerik seçme: adın, e-posta adresin, özel mesajlar.

## İki satırı yaz

![title, channel ve thumbnail öğeleri ile Watching {title} ve by {channel} satırları](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Kendi sözcüklerini sayfa öğeleriyle birleştir.")

**Birinci satır** zorunlu, **İkinci satır** isteğe bağlıdır; en fazla 128 karakter. **Ekle** imlecin olduğu yere öğe ekler. Örneğin `İzliyor: {title}` ve `Kanal: {channel}`.

İlk satırda kullanılan bir öğe sayfada yoksa, bir [koşul](/guides/presence-creator-conditions) o satırın yerini almadıkça o sayfa için **hiçbir etkinlik gösterilmez**.

## Büyük görsel, düğmeler ve süre

![Görsel seçimi, Watch video düğmesi ve gösterilen süre ayarı](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Büyük görseli, düğmeleri ve süreyi ayarla.")

| Büyük görsel | Sonuç |
| --- | --- |
| Logo | Varsayılan olarak seçili logon |
| Sayfada | Sayfada seçilen bir görsel |
| Adres | `{variables}` içerebilen kendi `https` adresin |

Görselin ihtiyaç duyduğu bir değer eksikse logo kullanılır.

En fazla **iki düğme** ekleyebilirsin; her birinin bir adı (en fazla 32 karakter) ve bağlantısı olur: **Geçerli sayfa** (`?` sonrası olmadan), **Sayfada** ile seçilen bir bağlantı veya özel bir `https` adresi. Gereken bir değer eksikken düğme gösterilmez. Kullanıcılar varsayılan olarak açık olan **Düğmeleri göster** ayarını alır.

**Gösterilen süre** altında **Geçirilen süre** sayfada geçen zamanı sayar. **Medya ilerlemesi** sayfadaki ilk video veya ses oynatıcısını izler, oynatıcı yoksa sayfada geçen zamana döner. Discord her zaman bir süre gösterir.

Ardından [sayfayı dene](/guides/presence-creator-test-troubleshooting).
