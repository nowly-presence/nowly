---
title: Guna alamat halaman dalam status
description: Ambil sebahagian alamat halaman, seperti pengecam atau istilah carian, sebagai elemen halaman dan gunakannya dalam teks, pautan dan syarat dalam pencipta kehadiran Nowly (beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Sesetengah maklumat hanya ada dalam alamat: pengecam video, nama pengguna, kata carian. Pencipta boleh membacanya seperti [elemen halaman](/guides/presence-creator-page-content) yang lain.

> Pencipta ini dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Ambil sebahagian alamat

1. Dalam **Elemen halaman**, pilih **Maklumat lain**, kemudian **Sebahagian alamat**.
2. Pilih **Sebahagian laluan** dan **Nombor bahagian**, atau **Parameter ?** dan **Nama parameter**.
3. Beri **Nama**, kemudian pilih **Simpan**. **Ditemui pada halaman** menunjukkan nilai yang dibaca pada tab yang dibuka.

Untuk `https://site.com/watch/abc123?t=5`: bahagian 1 ialah `watch`, bahagian 2 ialah `abc123` dan parameter `t` ialah `5`. Bahagian yang tiada memberi nilai kosong, yang dikira tiada. Anda boleh membuka semula elemen dengan butang sunting untuk menukar bahagian.

![Helaian Bahagian alamat dengan nombor dan nama](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Helaian Bahagian alamat dengan nombor dan nama.")

![Senarai elemen halaman dengan elemen dibaca daripada alamat](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Senarai elemen halaman dengan elemen dibaca daripada alamat.")

## Tambah alamat penuh halaman

1. Dalam **Elemen halaman**, pilih **Maklumat lain**.
2. Dalam **Maklumat tersembunyi halaman**, pilih **Alamat halaman**.

![Helaian maklumat tersembunyi halaman](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Helaian maklumat tersembunyi halaman.")

Elemen ini menyimpan alamat penuh, termasuk bahagian selepas `?` dan `#`. Ini berbeza daripada alamat halaman yang dikesan, yang hanya membandingkan laluan dan mengabaikan apa yang mengikuti `?` (lihat [Bezakan halaman butiran daripada profil](/guides/presence-creator-detail-vs-profile)).

Alamat dibaca pada peranti anda. Ia hanya sampai ke Discord jika anda meletakkannya dalam teks atau pautan, jadi gunakan hanya apa yang anda sanggup tunjukkan pada profil anda.

![Senarai elemen halaman dengan alamat halaman](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Senarai elemen halaman dengan alamat halaman.")

## Baca sebahagiannya

Pilih tongkat ajaib di sebelah elemen, kemudian tambah blok (lihat [Bersihkan dan pecahkan teks](/guides/presence-creator-clean-text)). Ambil `https://site.com/watch/abc123?t=5`:

- **Cari corak** `/watch/([^/?#]+)` menyimpan `abc123`: bahagian dalam kurungan.
- Atau **Simpan apa yang selepas** `/watch/`, kemudian **Pecah pada** `?` dan simpan bahagian pertama: juga `abc123`.
- **Cari corak** `[?&]t=(\d+)` menyimpan `5`, nilai parameter `t`.

**Contoh** bermula dengan alamat yang dibaca semasa anda memilih elemen. Taip alamat lain untuk mencuba blok anda. Blok yang tidak menemui apa-apa memberi hasil kosong, yang dianggap tiada.

## Guna hasilnya

- Dalam teks, tulis nama elemen dalam kurungan kerinting, seperti `{videoId}`.
- Dalam pautan butang atau imej, guna pautan tersuai yang bermula dengan `https://`, seperti `https://site.com/watch/{videoId}`. Butang atau imej dilangkau selagi nilai tiada.
- Dalam [syarat](/guides/presence-creator-conditions), pilih elemen di bawah **Elemen halaman**, contohnya alamat **mengandungi** `/live/`.

Semak nilai dengan [ujian langsung](/guides/presence-creator-test-troubleshooting) pada halaman sebenar.
