---
title: Imej, identiti, bahasa dan penerangan
description: Saiz imej, peraturan nama dan domain, terjemahan automatik atau manual serta had penerangan dalam pencipta kehadiran (beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

Empat langkah pertama [pencipta kehadiran](/guides/create-presence-without-code) menentukan rupa kehadiran anda dalam pustaka dan di Discord.

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

## Visual

![Langkah visual dengan sepanduk, logo dan ikon telah ditambah](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Tambah Banner, Logo dan Icon pada langkah Visuals.")

| Imej | Saiz akhir | Peraturan |
| --- | --- | --- |
| Sepanduk | 1920 x 1080, JPG | Dipangkas untuk memenuhi bingkai |
| Logo | 300 x 300, PNG | Bersama latar belakang, dipangkas untuk memenuhi segi empat |
| Ikon | 128 x 128, PNG | Latar lutsinar, dimuatkan dalam segi empat |

Anda boleh mengimport fail PNG, JPEG, WebP atau SVG sehingga **12 MB** setiap satu. Nowly mengubah saiznya. Jika imej terpaksa dibesarkan, amaran memberitahu bahawa ia mungkin kelihatan kabur. Ikon dengan tepi legap ditolak.

Anda juga mesti menanda kotak yang mengesahkan sepanduk itu bebas royalti atau disediakan oleh perkhidmatan, dan anda boleh menggunakannya.

## Identiti

![Langkah identiti diisi dengan Example Tube, example-tube.com, warna dan kategori](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Nyatakan nama perkhidmatan, laman web, warna utama dan kategori.")

- **Nama perkhidmatan**: 1 hingga 40 aksara. Huruf, digit, ruang dan `. + ! & ' -` dibenarkan, dan ia mesti bermula dengan huruf atau digit. Nama itu belum digunakan oleh kehadiran dalam pustaka.
- **Laman web**: tambah sekurang-kurangnya satu domain, tanpa `https://` atau `www`. Subdomain disertakan. Sehingga 10 domain diterima.
- **Warna utama**: dicadangkan daripada logo, dan boleh diubah.
- **Kategori**: Penstriman, Muzik, Video, Sosial, Permainan, Alatan, AI, Pembelajaran, Pencipta atau Lain-lain.

Anda tidak memasukkan pengarang: akaun anda dipaparkan sebagai pengarang semasa dihantar.

## Bahasa

![Langkah bahasa dengan bahasa penulisan dan pilihan terjemahan](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Pilih bahasa penulisan, kemudian cara bahasa lain dihasilkan.")

Medan **Bahasa penulisan** dikesan daripada pelayar anda. Kemudian pilih satu pilihan:

- **Terjemah secara automatik**: anda menulis dalam bahasa itu sahaja. Sebelum penerbitan, Nowly menterjemahkannya ke semua bahasa laman dengan Microsoft Azure AI Translator. Nama dalam kurungan kerinting seperti `{title}` dikekalkan. Jika terjemahan terlalu panjang, label butang mengekalkan teks asal dan teks lain dipotong pada perkataan.
- **Saya terjemah sendiri**: anda memilih bahasa dan menulis setiap satu. Bahasa Inggeris wajib. Tab bahasa kemudian muncul pada penerangan dan teks halaman.

## Penerangan

![Langkah penerangan dengan penerangan pendek, penerangan panjang dan ciri](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Terangkan apa yang orang baca sebelum memasang kehadiran.")

| Medan | Wajib | Had |
| --- | --- | --- |
| Penerangan ringkas | Ya | 120 aksara |
| Penerangan panjang | Tidak | 600 aksara |
| Ciri | Sekurang-kurangnya satu | Sehingga 5, 80 aksara setiap satu |

Dengan terjemahan manual, isi medan wajib dalam setiap bahasa yang dipilih. Nyatakan dengan jelas apa yang muncul di Discord.

Seterusnya: [tambah halaman laman web](/guides/presence-creator-pages).
