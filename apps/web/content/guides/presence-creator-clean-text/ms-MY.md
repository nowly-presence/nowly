---
title: Bersihkan dan pecahkan teks
description: Ubah tajuk yang bersepah menjadi teks bersih dengan blok sedia ada, pecahkan kepada bahagian dan susun semula blok dengan seret dan lepas dalam pencipta kehadiran Nowly (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

Tajuk halaman sering mengandungi lebih daripada yang anda mahu tunjukkan, seperti `NARUTO - Episode 12 | Site`. Anda boleh membina teks baharu daripada sesuatu elemen, satu blok demi satu blok. Anda memerlukan sekurang-kurangnya satu [elemen halaman](/guides/presence-creator-page-content). Elemen asal tidak berubah.

> Pencipta ini dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Ubah sesuatu elemen

1. Dalam **Elemen halaman**, pilih tongkat ajaib di sebelah elemen.
2. Blok pertama, **Mulakan dengan** elemen anda, kekal tetap. Di bawah **Contoh**, taip nilai untuk dicuba: **Hasil** dikemas kini serta-merta.
3. Pilih **Tambah blok**, pilih kategori dan ketik sebuah blok. Ia ditambah di hujung.
4. Isi medan dalam ayat blok itu.
5. Semak **Nama**, kemudian pilih **Cipta**.

Elemen baharu digunakan seperti elemen lain: tulis namanya dalam kurungan kerinting, seperti `{episode}`, dalam teks.

![Helaian ubah dengan tiga blok](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Helaian ubah dengan tiga blok.")

## Blok sedia ada

![Palet blok siap pakai](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Palet blok siap pakai.")

| Kategori | Blok |
| --- | --- |
| **Pecah** | Pecah pada ... dan simpan ...; Simpan apa yang sebelum ...; Simpan apa yang selepas ...; Simpan apa yang antara ... dan ... |
| **Ganti** | Ganti ... dengan ...; Buang ... di permulaan; Buang ... di hujung |
| **Ekstrak** | Cari corak ...; Simpan digit sahaja |
| **Huruf** | Tukar kepada huruf kecil; Tukar kepada HURUF BESAR; Besarkan huruf pertama |
| **Bersih** | Buang ruang di sekeliling teks; Gabungkan ruang berulang |
| **Hadkan** | Potong kepada ... aksara; Simpan ... perkataan pertama |
| **Lalai** | Jika kosong, guna ... |

- Satu elemen boleh mempunyai sehingga 8 blok, dan setiap medan sehingga 64 aksara.
- Bahagian yang disimpan boleh jadi yang pertama, kedua, terakhir, atau nombor dari 1 hingga 20.
- **Cari corak** menggunakan ungkapan nalar, huruf besar kecil diabaikan. Ia menyimpan kumpulan pertama dalam kurungan, atau seluruh padanan jika tiada kumpulan.
- **Potong kepada ... aksara** menerima 1 hingga 128 dan menambah tiga titik apabila memotong. **Simpan ... perkataan pertama** menerima 1 hingga 32.
- Hasil dibuang ruang di hujungnya, dan hasil kosong dianggap tiada. Guna **Jika kosong, guna** supaya sentiasa ada teks.
- Blok dengan medan kosong atau corak tidak sah bertukar merah dan menghalang **Cipta**.

## Contoh

Dengan tajuk `NARUTO - Episode 12 | Site`:

1. **Buang ... di hujung** dengan ` | Site` memberi `NARUTO - Episode 12`.
2. **Pecah pada ... dan simpan ...** dengan ` - ` dan bahagian kedua memberi `Episode 12`.
3. **Simpan digit sahaja** memberi `12`.

![Pratonton langsung contoh dan hasilnya](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Pratonton langsung contoh dan hasilnya.")

## Susun dengan seret dan lepas

Setiap blok bekerja pada hasil blok di atasnya. Seret blok pada pemegangnya (**Seret untuk menyusun semula**), atau pilihnya dan guna kekunci anak panah atas dan bawah. Blok pertama kekal tetap.

Susunan penting. Dalam contoh, jika **Simpan digit sahaja** diletakkan dahulu, tinggal `12` dan pemecahan tidak menemui pemisahnya lagi: hasilnya kosong.

## Pecah kepada bahagian

Apabila satu teks mengandungi beberapa kepingan, seperti `Naruto - Episode 12 - Site`, cipta semuanya sekali gus:

1. Dalam helaian ubah, pilih **Pecah kepada bahagian**.
2. Tetapkan **Pemisah** (` - ` secara lalai) dan **Bilangan bahagian**, dari 2 hingga 6. Setiap bahagian menunjukkan nilainya untuk contoh.
3. Pilih butang mencipta, seperti **Cipta 3 elemen**.

Anda mendapat satu elemen bagi setiap bahagian, dinamakan berdasarkan elemen asal dan nombor bahagian. Halaman mesti mempunyai ruang untuknya. Akhiri dengan [ujian langsung](/guides/presence-creator-test-troubleshooting).

![Panel Pisahkan kepada bahagian dengan satu elemen setiap bahagian](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Panel Pisahkan kepada bahagian dengan satu elemen setiap bahagian.")
