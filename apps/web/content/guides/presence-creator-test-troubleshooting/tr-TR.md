---
title: Deneme ve sorun giderme
description: Nowly varlık oluşturucuda (beta) canlı testi kullan, sonucu Discord'unda göster, eksik öğe veya adres sorunlarını çöz.
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

[Varlığını göndermeden](/guides/presence-creator-submit) önce her sayfayı gerçek sitede dene.

> Oluşturucu **beta** aşamasında. Ekran görüntüsü Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir Discord bağlantısı değildir.

## Canlı test yap

![Discord önizlemesi ile bir sayfanın canlı testi](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "Önizleme geçerli sekmede görüneni izler.")

1. Sitenin sayfasını geçerli sekmede aç.
2. Sayfa düzenleyicisinde **Canlı test** altında **Test et** seçeneğini seç.
3. Oluşturucu sekmeyi yaklaşık 3 saniyede bir okur ve önizlemeyi günceller.
4. Bitirince **Durdur** seçeneğini seç.

Sonucu profilinde görmek için **Discord'umda göster** seçeneğini aç. **Nowly Desktop** bağlı olmalı ve paylaşım duraklatılmamış olmalı. Bu yalnızca test sürerken geçerlidir, sonra normal etkinliğin geri gelir. Logo ve simge henüz çevrimiçi olmadığı için bu testte gönderilmez.

## Testin kapsamadıkları

- Yalnızca düzenlediğin sayfayı dener. Listede daha üstteki bir sayfanın da eşleşip eşleşmediğini söylemez.
- [Sitenin diğer sayfaları](/guides/presence-creator-pages) için durumu göstermez.
- İlk satırdaki bir öğe eksikken önizleme yine de görünebilir. Bir koşul o satırın yerini almadıkça yayımlanan varlık bu durumda hiçbir şey göstermez.

## Uyarılar

| İleti | Ne yapmalı |
| --- | --- |
| Geçerli sekme bu sayfanın adresiyle eşleşmiyor. | Adresi ve eşleşme türünü kontrol et veya doğru sayfayı aç |
| {title} sayfada bulunamadı. | Öğenin bulunduğu bir sayfa aç ya da öğeyi yeniden seç |
| Önce siteyi geçerli sekmede aç. | Sitenin sekmesine geç |
| Nowly bu sekmeye ulaşamıyor. Sayfayı yenileyip tekrar dene. | Sayfayı yeniden yükle |
| Paylaşım duraklatıldı. Discord'da test etmek için devam ettir. | Paylaşımı sürdür |
| Nowly Desktop bağlı değil. | Nowly Desktop uygulamasını aç ve bağlantıyı kontrol et |

## Sık karşılaşılan sorunlar

- **Sekme, Nowly yüklenmeden veya güncellenmeden önce açılmıştı.** Yeniden yükle.
- **Bir öğe artık bulunamıyor.** Öğe sitenin HTML yapısından bulunur. Tasarım değiştiyse öğeyi kaldırıp yeniden seç.
- **Bir öğe seçilemiyor.** Gömülü çerçevenin (iframe) içeriği okunamaz. Sekme başlığı veya bağlantı önizlemesi yardımcı olabilir.
- **Medya ilerlemesi yanlış.** Yalnızca ana sayfadaki ilk video veya ses oynatıcısı okunur.
- **Görsel veya bağlantı boş geliyor.** Görselin ya da bağlantının kendisini seç. Görseller `https` kullanmalıdır.
- **Hiçbir şey görünmüyor.** İlk satırı ve etkinliği gizleyen [koşulları](/guides/presence-creator-conditions) kontrol et.
- **Sonraki adım devre dışı.** Düğmelerin üstünde gösterilen iletileri düzelt.

Oluşturucu çalışıyor ama Discord boş kalıyorsa [Rich Presence sorun giderme rehberini](/guides/rich-presence-not-showing) izle.
