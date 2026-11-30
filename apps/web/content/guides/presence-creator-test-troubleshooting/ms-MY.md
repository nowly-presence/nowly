---
title: Uji dan selesaikan masalah
description: Gunakan ujian langsung, paparkan hasil di Discord anda dan betulkan elemen atau alamat dalam pencipta kehadiran Nowly (beta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Uji setiap halaman pada laman sebenar sebelum [menghantar kehadiran anda](/guides/presence-creator-submit).

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Jalankan ujian langsung

![Ujian langsung sesebuah halaman dengan pratonton Discord](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "Pratonton mengikut apa yang dipaparkan oleh tab semasa.")

1. Buka halaman laman itu dalam tab semasa.
2. Dalam editor halaman, di bawah **Ujian langsung**, pilih **Uji**.
3. Pencipta membaca tab kira-kira setiap 3 saat dan mengemas kini pratonton.
4. Pilih **Henti** apabila selesai.

Hidupkan **Paparkan di Discord saya** untuk melihatnya pada profil anda. **Nowly Desktop** mesti disambungkan dan perkongsian tidak boleh dijeda. Paparan ini hanya semasa ujian, kemudian aktiviti biasa anda kembali. Logo dan ikon tidak dihantar dalam ujian ini kerana belum berada dalam talian.

## Perkara yang tidak diliputi ujian

- Ia hanya menguji halaman yang sedang disunting. Ia tidak memberitahu sama ada halaman yang lebih atas juga sepadan.
- Ia tidak menunjukkan status untuk [halaman lain di laman itu](/guides/presence-creator-pages).
- Pratonton mungkin muncul walaupun elemen pada baris pertama tiada. Kehadiran yang diterbitkan tidak memaparkan apa-apa dalam keadaan itu, kecuali syarat menggantikan baris tersebut.

## Amaran

| Mesej | Apa yang perlu dilakukan |
| --- | --- |
| Tab semasa tidak sepadan dengan alamat halaman ini. | Semak alamat dan jenis padanan, atau buka halaman yang betul |
| {title} tidak ditemui pada halaman. | Buka halaman yang mempunyainya, atau pilih semula elemen itu |
| Buka laman itu dalam tab semasa dahulu. | Beralih ke tab laman itu |
| Nowly tidak dapat mencapai tab ini. Muat semula halaman dan cuba lagi. | Muat semula halaman |
| Perkongsian dijeda. Sambung semula untuk menguji di Discord. | Sambung semula perkongsian |
| Nowly Desktop tidak disambungkan. | Buka Nowly Desktop dan semak sambungan |

## Masalah biasa

- **Tab sudah dibuka sebelum Nowly dipasang atau dikemas kini.** Muat semula tab itu.
- **Elemen tidak lagi ditemui.** Ia dicari berdasarkan HTML laman. Selepas susun atur berubah, buang dan pilih semula.
- **Elemen tidak boleh dipilih.** Kandungan dalam bingkai terbenam (iframe) tidak boleh dibaca. Tajuk tab atau pratonton pautan mungkin membantu.
- **Kemajuan media salah.** Hanya pemain video atau audio pertama pada halaman utama dibaca.
- **Imej atau pautan kosong.** Pilih imej atau pautan itu sendiri. Imej mesti menggunakan `https`.
- **Tiada apa-apa muncul.** Semak baris pertama dan mana-mana [syarat](/guides/presence-creator-conditions) yang menyembunyikan aktiviti.
- **Langkah seterusnya dinyahdayakan.** Betulkan mesej yang dipaparkan di atas butang.

Jika pencipta berfungsi tetapi Discord kekal kosong, ikuti [panduan menyelesaikan masalah Rich Presence](/guides/rich-presence-not-showing).
