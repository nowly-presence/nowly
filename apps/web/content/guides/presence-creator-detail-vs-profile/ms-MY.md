---
title: Bezakan halaman butiran daripada profil
description: Bezakan /movie/42 daripada /user/42/posts dengan permulaan alamat dan elemen alamat, gunakan ungkapan nalar dan gabungkan ujian dengan Dan serta Atau dalam pencipta kehadiran Nowly (beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Sesebuah tapak sering mempunyai alamat yang serupa: video di `/watch/42`, profil di `/user/42` dan senarai catatannya di `/user/42/posts`. Beri setiap jenis halaman entrinya sendiri supaya Discord menunjukkan status yang betul.

> Pencipta ini dalam **beta**. Pratonton pembangunan Nowly dipaparkan dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Simpan bahagian yang berubah sebagai elemen

Tulis hanya permulaan alamat yang tetap, kemudian ambil bahagian yang berubah sebagai elemen halaman. Di **Halaman yang dikesan**, buka halaman, kekalkan **Bermula dengan** dan tulis `/movie/` dalam **Alamat**. `42` bukan sebahagian daripada alamat.

1. Dalam **Elemen halaman**, pilih **Maklumat lain**, kemudian **Sebahagian alamat**.
2. Pilih **Sebahagian laluan** dan **Nombor bahagian**: dalam `/movie/42`, bahagian 1 ialah `movie` dan bahagian 2 ialah `42`. Untuk `?id=42`, pilih **Parameter ?** dan tulis `id` di bawah **Nama parameter**.
3. Beri **Nama**, seperti `id`, kemudian pilih **Simpan**.

![Helaian Bahagian alamat dengan nombor dan nama](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Helaian Bahagian alamat dengan nombor dan nama.")

Gunakan `{id}` dalam teks atau pautan, atau pilih elemen itu dalam [syarat](/guides/presence-creator-conditions).

![Senarai elemen halaman dengan elemen dibaca daripada alamat](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Senarai elemen halaman dengan elemen dibaca daripada alamat.")

Untuk membezakan halaman yang serupa, beri setiap jenis halamannya sendiri:

| Halaman | Jenis padanan | Alamat |
| --- | --- | --- |
| Catatan seorang pengguna | **Mengandungi** | `/posts` |
| Profil | **Bermula dengan** | `/user/` |
| Filem | **Bermula dengan** | `/movie/` |

- Nowly menggunakan halaman pertama yang sepadan: letakkan halaman catatan di atas halaman profil.
- **Guna alamat tab semasa** mengisi ruangan daripada tab yang dibuka. Ia menyimpan permulaan alamat sehingga bahagian pertama yang kelihatan seperti pengecam (nombor atau kod panjang) dan menambah elemen `id` untuknya. Bahagian yang boleh dibaca seperti `/user/alice` kekal dalam alamat, jadi semak hasilnya.
- Halaman yang dibuat dengan sintaks corak lama (`/movie/[id]`) terus berfungsi dan mengekalkan jenis padanannya.

![Medan alamat dengan Bermula dengan dan /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Medan alamat dengan Bermula dengan dan /video/.")

## Guna ungkapan nalar

Untuk bentuk yang tidak dapat diterangkan oleh permulaan alamat, tetapkan **Jenis padanan** kepada **Ungkapan nalar**. Ia diuji pada alamat tanpa bahagian selepas `?` dan huruf besar diabaikan. Ia tidak dikunci: mulakan dengan `^` dan akhiri dengan `$` untuk memadankan seluruh alamat.

Contohnya, `^/(movie|tv)/\d+$` sepadan dengan `/movie/42` dan `/tv/7` tetapi bukan `/movie/inception`. Ungkapan yang tidak sah dilaporkan sehingga anda membetulkannya.

![Jenis padanan Ungkapan nalar dengan satu alamat](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Jenis padanan Ungkapan nalar dengan satu alamat.")

Untuk meliputi beberapa bentuk dengan satu halaman, gunakan **Tambah alamat**: sehingga 10 alamat dengan jenis padanan yang sama, dan satu sahaja sudah cukup.

## Susun halaman

Nowly menggunakan halaman pertama yang sepadan. Letakkan halaman yang paling khusus di atas dan yang luas di bawah, seperti dijelaskan dalam [Tambah halaman sesebuah tapak](/guides/presence-creator-pages).

## Gabungkan ujian dengan Dan serta Atau

Kadangkala alamat tidak mencukupi, contohnya apabila siaran langsung dan ulangannya berkongsi alamat yang sama. Tambah [syarat](/guides/presence-creator-conditions) pada halaman:

1. Di bawah **Syarat**, pilih **Tambah**.
2. Di bawah **Jika**, pilih **Elemen halaman**, **Syarat** dan nilainya, contohnya tajuk **mengandungi** `live`.
3. Pilih **Tambah ujian** untuk menambah satu lagi, contohnya alamat halaman **sepadan dengan corak** `/live/`.
4. Mulai ujian kedua, **Gabungkan ujian** menawarkan **Dan** (semua ujian mesti benar) dan **Atau** (satu sudah cukup).
5. Di bawah **Maka**, pilih **Tambah tindakan**, kemudian **Selesai**.

- Satu pilihan digunakan untuk semua ujian, tiada kumpulan. Satu syarat boleh mempunyai sehingga 4 ujian. Untuk mencampur Dan serta Atau, tulis dua syarat: yang terakhir mengubah sesuatu akan menang.
- Jika ujian menunjuk kepada elemen yang dibuang atau bernilai tidak sah, seluruh syarat tidak melakukan apa-apa dan dilaporkan.

Akhiri dengan [ujian langsung](/guides/presence-creator-test-troubleshooting) pada halaman sebenar bagi setiap jenis.
