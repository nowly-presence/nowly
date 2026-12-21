---
title: Tambah halaman sesebuah laman
description: Padankan alamat, susun halaman, urus aktiviti melayari dan pilih jenis aktiviti dalam pencipta kehadiran Nowly (beta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Kehadiran memaparkan sesuatu yang berbeza pada setiap jenis halaman: video, carian, profil. Pada langkah **Halaman yang dikesan**, anda menerangkan sekurang-kurangnya satu halaman dan sehingga 100.

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan sambungan Discord sebenar.

![Langkah halaman dikesan dengan halaman Video dan Search serta pilihan melayari](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Halaman anda mengikut susunan ia dicuba.")

## Tambah halaman

Pilih **Tambah halaman**, kemudian berikan nama (maksimum 40 aksara), alamat dan jenis aktiviti.

![Bahagian atas editor halaman dengan nama Video, alamat /watch dan jenis aktiviti](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Tetapkan nama halaman, alamat dan jenis aktiviti.")

Alamat ialah bahagian selepas domain, seperti `/watch`. Bahagian selepas `?` tidak dibandingkan.

| Jenis padanan | Halaman digunakan apabila alamat |
| --- | --- |
| Bermula dengan | bermula dengan teks anda |
| Tepat sama | sama dengan teks anda, dengan atau tanpa `/` di hujung |
| Mengandungi | mengandungi teks anda di mana-mana |
| Ungkapan nalar | sepadan dengan ungkapan nalar anda, tanpa membezakan huruf besar dan kecil |
| Semua halaman | ialah sebarang alamat laman itu |

`/movie/` dengan **Bermula dengan** sepadan dengan `/movie/42` dan semua halaman di bawahnya. Untuk membezakan `/user/42` daripada `/user/42/posts`, letakkan halaman yang lebih tepat dahulu: Nowly menggunakan halaman pertama yang sepadan. Bahagian yang berubah, seperti `42`, tidak ditulis dalam alamat: ambil ia sebagai elemen halaman (lihat [Bezakan halaman butiran daripada profil](/guides/presence-creator-detail-vs-profile)). Gunakan **Ungkapan nalar** hanya untuk bentuk yang tidak dapat diterangkan oleh jenis lain. Ungkapan yang tidak sah menghalang penghantaran sehingga anda membetulkannya. Lagi di [Padankan alamat halaman](/guides/presence-creator-page-address).

- **Tambah alamat** membolehkan satu halaman merangkumi sehingga 10 alamat dengan jenis padanan yang sama, seperti `/movie/` dan `/tv/`. Mana-mana satu sudah mencukupi.
- **Guna alamat tab semasa** mengisi ruangan daripada tab yang dibuka. Tab mesti berada pada laman web pertama dalam senarai anda. Dengan **Bermula dengan**, permulaan alamat disimpan sehingga bahagian pertama yang kelihatan seperti pengecam, contohnya nombor, dan bahagian itu ditambah sebagai elemen halaman.
- Jika anda menampal alamat penuh, hanya laluannya disimpan. Alamat daripada laman lain dilaporkan.

![Medan alamat dengan Bermula dengan dan /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Medan alamat dengan Bermula dengan dan /video/.")

## Susun halaman

Nowly mencuba halaman dari atas ke bawah dan menggunakan **yang pertama sepadan**. Seret supaya yang paling khusus berada dahulu. Halaman dengan alamat kosong, atau ditetapkan kepada **Semua halaman**, sepadan dengan semua: ia mesti terakhir.

## Halaman lain di laman itu

Hidupkan **Halaman lain laman** untuk memaparkan nama kehadiran bersama baris "Melayari" pada halaman yang tidak sepadan dengan mana-mana halaman anda. Orang yang memasang kehadiran mendapat tetapan **Tunjukkan aktiviti melayari**, yang **dimatikan secara lalai**.

## Jenis aktiviti

| Jenis | Sesuai untuk |
| --- | --- |
| Menonton | Video, siri dan siaran langsung |
| Mendengar | Muzik, podcast dan radio |
| Bermain | Permainan dan semua yang lain |
| Bertanding | Perlawanan dan kejohanan |

## Simpan atau batalkan

Perubahan pada halaman diasingkan sehingga anda mengesahkannya. **Simpan dan langkah seterusnya** menyimpan dan beralih ke **Semak dan hantar**; gunakan **Kembali** untuk kembali ke halaman anda. **Batal** membuang perubahan. Jika anda keluar dengan cara lain, pencipta bertanya sama ada mahu **Simpan** atau **Buang**.

Butang simpan kekal dinyahdayakan selagi halaman mempunyai masalah, contohnya baris pertama kosong. Selepas itu, [pilih apa yang Discord paparkan](/guides/presence-creator-page-content).
