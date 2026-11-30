---
title: Hantar, ikuti semakan dan urus draf
description: Hantar kehadiran untuk semakan, fahami setiap status dan segerakkan, eksport atau padam draf dalam pencipta kehadiran (beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Apabila semua langkah lengkap, hantar kehadiran anda kepada pasukan Nowly untuk disemak.

> Pencipta ini masih dalam **beta**. Tangkapan skrin menunjukkan pratonton pembangunan Nowly dalam bahasa Inggeris dengan data simulasi, bukan penghantaran atau sambungan Discord sebenar.

## Sambungkan akaun anda

Penghantaran memerlukan akaun Nowly, dengan log masuk melalui Discord sahaja, serta kebenaran untuk menerbitkan.

1. Pada **Semak dan hantar**, cari kad **Log masuk untuk menghantar** atau **Benarkan penerbitan** dan pilih **Teruskan dengan Discord**.
2. Di account.nowly.me, log masuk jika diminta, kemudian pilih **Sambungkan sambungan**.
3. Kembali ke sambungan.

Nama akaun anda dan akaun Discord anda dipaparkan sebagai pengarang kehadiran.

## Hantar

![Langkah semak dan hantar dengan ringkasan](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "Ringkasan menyenaraikan apa yang lengkap dan apa yang perlu dibetulkan.")

Ringkasan menunjukkan setiap langkah. **Hantar untuk semakan** kekal dinyahdayakan selagi ada masalah. Satu akaun boleh menghantar paling banyak **5 kali sejam**.

> Penghantaran bertujuan untuk penerbitan. Imej, teks, definisi halaman, nilai contoh dan nama pengarang anda dihantar kepada Nowly. Jika kehadiran ditambah, kod, teks, imej dan nama pengarangnya berada dalam repositori awam.

## Ikuti semakan

![Garis masa status penghantaran selepas dihantar](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Ikuti status daripada langkah semakan.")

| Status | Maksud |
| --- | --- |
| Draf | Belum dihantar |
| Menunggu semakan | Menunggu pasukan Nowly |
| Perubahan diminta | Sunting kehadiran dan hantar semula |
| Diluluskan | Diterima, belum ditambah |
| Sedang ditambah | Sedang ditambah melalui pull request pada repositori kehadiran |
| Diterbitkan | Tersedia dalam pustaka |
| Ditolak | Tidak diterima; anda boleh menyunting dan menghantar semula |

**Muat semula status** mengemas kini status yang masih menunggu. Komen penyemak, umum atau mengenai medan tertentu, muncul pada langkah semakan dan di account.nowly.me di bawah **Ciptaan anda**, bersama sejarah.

Selepas **Perubahan diminta** atau **Ditolak**, sunting draf: **Hantar semula** diaktifkan setelah ada perubahan. Anda tidak boleh menghantar versi lain semasa ia menunggu, diluluskan atau sedang ditambah. Hanya satu penghantaran terbuka dibenarkan bagi setiap nama kehadiran, dan kehadiran yang tidak dibuat dengan pencipta tidak boleh disunting dengannya.

## Selepas penerbitan

Sesiapa boleh memasang kehadiran anda daripada pustaka. Menghantar kemas kini kehadiran yang telah diterbitkan daripada pencipta **belum boleh dilakukan**, walaupun anda boleh membuka dan menyunting draf. Tanya di [pelayan Discord Nowly](https://discord.gg/MnZap7czgB).

## Urus draf anda

![Tab cipta dengan draf dan baris import](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Draf dikumpulkan mengikut kemajuan.")

Draf disimpan dalam pelayar dan dikumpulkan di bawah **Untuk disiapkan**, **Dalam semakan**, **Diterbitkan** dan **Ditolak**.

- **Penyegerakan**: dengan kebenaran menerbitkan, draf mengikut akaun anda antara peranti. Perubahan terakhir menang. Akaun menyimpan sehingga 20 draf, kira-kira 3 MB setiap satu.
- **Eksport dan import**: **Eksport draf** memuat turun fail JSON. **Import draf** membaca fail sehingga 8 MB dan mencipta draf baharu tanpa status penghantaran.
- **Padam**: hanya draf yang tidak pernah dihantar boleh dipadam. Ia kekal, dan dengan penyegerakan ia turut dipadam daripada akaun anda.

Eksport dan pemadaman akaun Nowly anda turut merangkumi penghantaran anda.

## Untuk pembangun

Pada langkah semakan, **Fail yang dijana** menunjukkan kod yang dijana. Setelah tiada masalah, **Muat turun (.zip)** memuat turun fail sumber dan imej. Arkib ini mengandungi kod sumber: ia tidak boleh dipasang terus dalam sambungan.
