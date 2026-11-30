---
title: Gönderme, inceleme ve taslaklar
description: Varlık oluşturucuda (beta) varlığını incelemeye gönder, durumları öğren, taslakları eşitle, dışa aktar veya sil.
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Tüm adımlar tamamlanınca varlığını incelenmesi için Nowly ekibine gönder.

> Oluşturucu **beta** aşamasında. Ekran görüntüleri Nowly'nin İngilizce geliştirme önizlemesini örnek verilerle gösterir, gerçek bir gönderim veya Discord bağlantısı değildir.

## Hesabını bağla

Göndermek için yalnızca Discord ile giriş yapılan bir Nowly hesabı ve yayımlama izni gerekir.

1. **Kontrol et ve gönder** adımında **Göndermek için giriş yap** veya **Yayınlamaya izin ver** kartını bul ve **Discord ile devam et** seçeneğini seç.
2. account.nowly.me sitesinde istenirse giriş yap, sonra **Uzantıyı bağla** seçeneğini seç.
3. Uzantıya dön.

Hesap adın ve Discord hesabın varlığın yazarı olarak gösterilir.

## Gönder

![Özetin bulunduğu kontrol ve gönderme adımı](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "Özet, neyin tamam olduğunu ve neyin düzeltilmesi gerektiğini gösterir.")

Özet her adımı gösterir. Sorun kaldığı sürece **İncelemeye gönder** devre dışıdır. Bir hesap saatte en fazla **5 kez** gönderebilir.

> Göndermenin amacı yayımlamaktır. Görseller, metinler, sayfa tanımları, örnek değerler ve yazar adın Nowly'ye gönderilir. Varlık eklenirse kodu, metinleri, görselleri ve yazar adı herkese açık bir depoda yer alır.

## İncelemeyi takip et

![Gönderimden sonraki durum zaman çizelgesi](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Durumu kontrol adımından takip et.")

| Durum | Anlamı |
| --- | --- |
| Taslak | Henüz gönderilmedi |
| İnceleme bekliyor | Nowly ekibini bekliyor |
| Değişiklik istendi | Varlığı düzenleyip yeniden gönder |
| Onaylandı | Kabul edildi, henüz eklenmedi |
| Ekleniyor | Varlık deposunda bir pull request ile ekleniyor |
| Yayınlandı | Kitaplıkta kullanılabilir |
| Reddedildi | Kabul edilmedi; düzenleyip yeniden gönderebilirsin |

**Durumu yenile** bekleyen durumu günceller. Genel ya da belirli bir alanla ilgili inceleme yorumları kontrol adımında ve account.nowly.me sitesindeki **Oluşturduklarım** bölümünde, geçmişle birlikte görünür.

**Değişiklik istendi** veya **Reddedildi** durumundan sonra taslağı düzenle: bir şey değiştiğinde **Yeniden gönder** etkinleşir. Varlık beklerken, onaylıyken veya eklenirken başka sürüm gönderemezsin. Her varlık adı için yalnızca bir açık gönderim olabilir ve oluşturucuyla yapılmamış varlıklar onunla düzenlenemez.

## Yayımlandıktan sonra

Herkes varlığını kitaplıktan yükleyebilir. Taslağı açıp düzenleyebilsen bile, yayımlanmış bir varlığın güncellemesini oluşturucudan göndermek **henüz mümkün değil**. [Nowly Discord sunucusunda](https://discord.gg/MnZap7czgB) sor.

## Taslaklarını yönet

![Taslaklar ve içe aktarma satırı bulunan oluşturma sekmesi](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Taslaklar ilerleme durumuna göre gruplanır.")

Taslaklar tarayıcına kaydedilir ve **Tamamlanacaklar**, **İncelemede**, **Yayınlandı** ve **Reddedildi** başlıkları altında gruplanır.

- **Eşitleme**: yayımlama izniyle taslaklar cihazlar arasında hesabını izler. Son değişiklik geçerli olur. Hesap, her biri yaklaşık 3 MB olan en fazla 20 taslak saklar.
- **Dışa ve içe aktarma**: **Taslağı dışa aktar** bir JSON dosyası indirir. **Taslağı içe aktar** en fazla 8 MB bir dosya okur ve gönderim durumu olmayan yeni bir taslak oluşturur.
- **Silme**: yalnızca hiç gönderilmemiş taslak silinebilir. Bu işlem kalıcıdır; eşitleme açıksa taslak hesabından da silinir.

Nowly hesabını dışa aktarma ve silme işlemleri gönderimlerini de kapsar.

## Geliştiriciler için

Kontrol adımında **Oluşturulan dosyalar** üretilen kodu gösterir. Hiç sorun kalmadığında **İndir (.zip)** kaynak dosyalarını ve görselleri indirir. Bu arşiv kaynak kodu içerir: uzantıya olduğu gibi yüklenemez.
