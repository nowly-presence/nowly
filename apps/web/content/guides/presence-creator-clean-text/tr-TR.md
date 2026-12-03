---
title: Metni temizleme ve bölme
description: Dağınık bir başlığı hazır bloklarla temiz bir metne çevir, parçalara böl ve blokların sırasını sürükleyerek değiştir, Nowly varlık oluşturucuda (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

Bir sayfa başlığı çoğu zaman göstermek istediğinden fazlasını içerir, örneğin `NARUTO - Episode 12 | Site`. Bir öğeden blok blok yeni bir metin oluşturabilirsin. En az bir [sayfa öğesi](/guides/presence-creator-page-content) gerekir. Özgün öğe değişmez.

> Oluşturucu **beta** aşamasındadır. Ekran görüntüleri Nowly'nin geliştirme önizlemesini İngilizce ve simüle edilmiş verilerle gösterir, gerçek bir Discord bağlantısı değildir.

## Bir öğeyi dönüştür

1. **Sayfa öğeleri** içinde öğenin yanındaki sihirli değneği seç.
2. İlk blok, öğenin adıyla **... ile başla**, sabit kalır. **Örnek** altına denemek için bir değer yaz: **Sonuç** anında güncellenir.
3. **Blok ekle** seçeneğini seç, bir kategori seç ve bir bloğa dokun. Blok sona eklenir.
4. Bloğun cümlesindeki alanları doldur.
5. **Ad** alanını kontrol et, sonra **Oluştur** seçeneğini seç.

Yeni öğe diğerleri gibi kullanılır: adını bir metinde süslü parantez içinde yaz, örneğin `{episode}`.

![Üç bloklu dönüştürme sayfası](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Üç bloklu dönüştürme sayfası.")

## Hazır bloklar

![Hazır blok paleti](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Hazır blok paleti.")

| Kategori | Bloklar |
| --- | --- |
| **Böl** | ... noktasında böl ve ... tut; ... öncesini tut; ... sonrasını tut; ... ile ... arasını tut |
| **Değiştir** | ... yerine ... yaz; Baştaki ... metnini kaldır; Sondaki ... metnini kaldır |
| **Çıkar** | ... desenini bul; Yalnızca rakamları tut |
| **Harf boyutu** | Küçük harfe çevir; BÜYÜK harfe çevir; İlk harfi büyüt |
| **Temizle** | Metnin çevresindeki boşlukları kaldır; Tekrarlanan boşlukları birleştir |
| **Sınırla** | ... karaktere kısalt; İlk ... kelimeyi tut |
| **Varsayılan** | Boşsa ... kullan |

- Bir öğe en fazla 8 blok içerir, her alan en fazla 64 karakterdir.
- Tutulacak bölüm ilk, ikinci, son ya da 1 ile 20 arasında bir numara olabilir.
- **... desenini bul** düzenli ifade alır, büyük küçük harf yok sayılır. Parantez içindeki ilk grubu tutar, grup yoksa eşleşmenin tamamını.
- **... karaktere kısalt** 1 ile 128 arasında değer alır ve keserken üç nokta ekler. **İlk ... kelimeyi tut** 1 ile 32 arasında değer alır.
- Sonuçların baş ve sondaki boşlukları kırpılır, boş sonuç eksik sayılır. Her zaman bir metin olması için **Boşsa ... kullan** bloğunu kullan.
- Boş alanı ya da geçersiz deseni olan blok kırmızı olur ve **Oluştur** düğmesini engeller.

## Örnek

Başlık `NARUTO - Episode 12 | Site` iken:

1. ` | Site` ile **Sondaki ... metnini kaldır** sonucu `NARUTO - Episode 12` olur.
2. ` - ` ve ikinci parça ile **... noktasında böl ve ... tut** sonucu `Episode 12` olur.
3. **Yalnızca rakamları tut** sonucu `12` olur.

![Bir örneğin ve sonucunun canlı önizlemesi](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Bir örneğin ve sonucunun canlı önizlemesi.")

## Sürükleyip bırakarak sırala

Her blok, üstündeki bloğun sonucu üzerinde çalışır. Bir bloğu tutamacından sürükle (**Sıralamak için sürükleyin**) ya da seçip yukarı ve aşağı ok tuşlarını kullan. İlk blok sabit kalır.

Sıra önemlidir. Örnekte **Yalnızca rakamları tut** ilk olursa `12` kalır ve bölme ayırıcısını artık bulamaz: sonuç boş olur.

## Parçalara böl

Bir metin `Naruto - Episode 12 - Site` gibi birden çok parça içeriyorsa hepsini tek seferde oluştur:

1. Dönüştürme sayfasında **Parçalara böl** seçeneğini seç.
2. **Ayırıcı** (varsayılan ` - `) ve 2 ile 6 arasında **Parça sayısı** ayarla. Her parça örnek için değerini gösterir.
3. **3 öğe oluştur** gibi oluşturma düğmesini seç.

Her parça için özgün adı ve parça numarasıyla adlandırılmış bir öğe oluşur. Sayfada bunlara yer olmalıdır. Son olarak [canlı testi](/guides/presence-creator-test-troubleshooting) çalıştır.

![Parça başına bir öğe üreten Parçalara ayır paneli](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Parça başına bir öğe üreten Parçalara ayır paneli.")
