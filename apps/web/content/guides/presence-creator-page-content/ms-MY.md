---
title: Pilih paparan Discord
description: Pilih elemen halaman, tulis baris status serta tetapkan imej, butang dan masa dalam pencipta kehadiran Nowly (beta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Bagi setiap [halaman](/guides/presence-creator-pages), anda memilih maklumat yang dibaca dan cara ia muncul di Discord.

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Pilih elemen pada halaman

1. Buka halaman laman yang sepadan dalam tab semasa.
2. Di bawah **Elemen halaman**, pilih **Pilih**.
3. Halakan pada perkara yang anda mahu. Kekunci anak panah atas dan bawah meluaskan atau menyempitkan pilihan. Klik atau tekan Enter untuk mengesahkan, atau Escape untuk membatalkan. Bar terapung boleh dialihkan jika menghalang.
4. Dalam **Namakan elemen ini**, pilih untuk membacanya sebagai **Teks**, **Imej** atau **Pautan**, namakannya, kemudian sahkan.

![Panel menamakan elemen selepas elemen dipilih](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Nama pendek menjadikan elemen sebagai pemboleh ubah (Name this element).")

Nama hanya mengekalkan huruf dan digit; aksara bukan Latin dibuang. Gunakannya dalam kurungan kerinting pada teks anda, seperti `{title}`. Untuk imej atau pautan, pilih imej atau pautan itu sendiri, bukan blok di sekelilingnya. Imej mesti mempunyai alamat `https`.

Jika sesuatu sukar diklik, **Maklumat lain** menawarkan tajuk tab serta tajuk, penerangan atau imej pratonton pautan. Bukan semua laman menyediakannya. Satu halaman boleh mempunyai sehingga 12 elemen, dan kandungan dalam bingkai terbenam tidak boleh dipilih. **Alamat halaman** memberikan alamat penuh halaman, termasuk bahagian `?` dan `#`. Ia dibaca pada komputer anda dan hanya sampai ke Discord jika anda menggunakannya dalam teks atau pautan.

Untuk membersihkan teks sebelum digunakan, pilih **Ubah title** pada elemen (tindakan itu membawa nama elemen). **Tambah blok** satu demi satu untuk memecah, menggantikan, mengekstrak, menukar huruf besar kecil atau menghadkan teks, sehingga 8 blok. **Pecah kepada bahagian** mencipta beberapa elemen sekali gus, contohnya dengan **Cipta 3 elemen**. Lihat [Membersihkan teks](/guides/presence-creator-clean-text).

> Setiap elemen menyimpan **nilai contoh** yang dibaca daripada halaman. Ia disimpan dalam draf, disegerakkan jika penyegerakan aktif, dan dihantar bersama kehadiran. Jangan pilih kandungan peribadi: nama anda, alamat e-mel, mesej peribadi.

## Tulis dua baris

![Elemen title, channel dan thumbnail dengan baris Watching {title} dan by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Gabungkan perkataan anda dengan elemen halaman.")

**Baris pertama** wajib dan **Baris kedua** pilihan, maksimum 128 aksara. **Masukkan** menambah elemen pada kursor. Contohnya `Menonton {title}` kemudian `oleh {channel}`.

Jika elemen yang digunakan pada baris pertama tiada di halaman, **tiada aktiviti dipaparkan** bagi halaman itu, kecuali [syarat](/guides/presence-creator-conditions) menggantikan baris tersebut.

## Imej besar, butang dan masa

![Pilihan imej, butang Watch video dan tetapan masa dipaparkan](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Tetapkan imej besar, butang dan masa.")

| Imej besar | Hasil |
| --- | --- |
| Logo | Logo anda, dipilih secara lalai |
| Pada halaman | Imej yang dipilih pada halaman |
| Alamat | Alamat `https` anda sendiri, yang boleh mengandungi `{variables}` |

Jika nilai yang diperlukan oleh imej tiada, logo digunakan.

Anda boleh menambah sehingga **dua butang**, setiap satu dengan nama (maksimum 32 aksara) dan pautan: **Halaman semasa** (tanpa bahagian selepas `?`), pautan yang dipilih melalui **Pada halaman**, atau alamat `https` tersuai. Butang ditinggalkan selagi nilai yang diperlukannya tiada. Pengguna mendapat tetapan **Tunjukkan butang**, dihidupkan secara lalai.

Di bawah **Masa dipaparkan**, **Masa dihabiskan** mengira masa pada halaman. **Kemajuan media** mengikut pemain video atau audio pertama pada halaman dan kembali kepada masa pada halaman jika tiada. Discord sentiasa memaparkan masa.

Kemudian [uji halaman](/guides/presence-creator-test-troubleshooting).
