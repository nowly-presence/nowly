---
title: Ubah status dengan syarat
description: Mengikut elemen halaman, ubah teks, imej atau butang, atau sembunyikan aktiviti dalam pencipta kehadiran Nowly (beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Syarat mengubah status mengikut kandungan halaman: teks lain untuk siaran langsung, butang tersembunyi, atau tiada aktiviti langsung. Anda memerlukan sekurang-kurangnya satu [elemen halaman](/guides/presence-creator-page-content).

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

![Editor syarat: jika title mengandungi lo-fi, ubah baris kedua](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Jika title mengandungi lo-fi, ubah baris kedua.")

## Cipta syarat

1. Dalam editor halaman, cari **Syarat** dan pilih **Tambah**.
2. Di bawah **Jika**, pilih **Elemen halaman**, **Baca nilai sebagai**, perbandingan dan, jika perlu, nilai.
3. Di bawah **Maka**, pilih **Tambah tindakan**.
4. Jika mahu, hidupkan **Jika tidak** untuk bertindak apabila syarat itu palsu.
5. Pilih **Selesai**.

Untuk menyemak beberapa perkara sekali gus, pilih **Tambah ujian** (maksimum 4 ujian). **Gabungkan ujian** menentukan sama ada peraturan memerlukan **Dan** (semua ujian benar) atau **Atau** (sekurang-kurangnya satu benar). Pilihan ini terpakai pada semua ujian peraturan, dan **Buang ujian ini** memadam satu.

![Syarat dengan dua ujian disambung oleh Dan](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Syarat dengan dua ujian disambung oleh Dan.")

Ayat di bawah peraturan menyemaknya dengan nilai contoh yang disimpan semasa elemen dipilih. Gunakan [ujian langsung](/guides/presence-creator-test-troubleshooting) untuk menyemak halaman semasa.

Sebahagian alamat halaman, seperti pengecam, juga elemen halaman: lihat [Gunakan alamat halaman dalam status](/guides/presence-creator-page-address).

## Perbandingan

| Dibaca sebagai | Perbandingan tersedia |
| --- | --- |
| Teks | mengandungi, tidak mengandungi, ialah, bukan, bermula dengan, berakhir dengan, sepadan dengan corak, kosong, tidak kosong |
| Nombor | lebih besar daripada, sekurang-kurangnya, lebih kecil daripada, paling banyak, sama dengan, berbeza daripada, di antara |
| Boolean | ada pada halaman, tiada pada halaman |

- Perbandingan teks mengabaikan huruf besar serta ruang di awal dan akhir. Corak ialah ungkapan biasa (regular expression), juga tanpa mengira huruf besar.
- Nombor hanya mengekalkan digit, titik dan tanda tolak: `1,284` dibaca 1284, tetapi `1,5` dibaca 15 dan `1.2K` dibaca 1.2.
- Elemen yang tiada ialah teks kosong dan bukan nombor. Perbandingan negatif seperti **tidak mengandungi** atau **berbeza daripada** menjadi benar.
- Jenis boolean hanya menyemak sama ada elemen mempunyai nilai.

## Tindakan

| Kumpulan | Perkara yang boleh diubah |
| --- | --- |
| Teks | Baris pertama, baris kedua, nama aktiviti, teks apabila menuding imej besar |
| Imej | Imej besar, imej kecil (termasuk ikon anda) |
| Aktiviti | Jenis aktiviti, masa dipaparkan |
| Butang | Sembunyikan butang, ubah teks atau pautannya |
| Kehadiran | Sembunyikan aktiviti |

## Susunan dan had

Syarat dibaca dari atas ke bawah, selepas status biasa halaman. Apabila dua syarat mengubah perkara sama, **yang terakhir menang**. **Sembunyikan kehadiran** membuang aktiviti tanpa mengira apa yang menyusul.

Satu halaman boleh mempunyai 10 syarat, setiap cabang 8 tindakan, dan nilai dibandingkan 128 aksara. Syarat yang tidak lengkap, atau merujuk elemen atau butang yang dibuang, menyekat penghantaran sehingga dibetulkan.
