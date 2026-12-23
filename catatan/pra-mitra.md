# Catatan sebelum mendekati mitra

Dicek 23 Desember 2026.

## 1. Tanggal EUDR (sumber resmi)

| Berlaku untuk | Mulai |
|---|---|
| Usaha menengah dan besar | 30 Desember 2026 |
| Usaha mikro dan kecil | 30 Juni 2027 |

Sumber: [halaman Komisi Eropa](https://environment.ec.europa.eu/topics/forests/deforestation/regulation-deforestation-free-products_en) dan [Regulasi (EU) 2025/2650](https://eur-lex.europa.eu/eli/reg/2025/2650/oj/eng). Tidak ada penundaan baru yang diumumkan di kedua halaman itu.

Untuk usaha mikro dan kecil, teks regulasi tampaknya mensyaratkan usaha tersebut sudah berdiri per 31 Desember 2024. Bagian ini belum saya baca kata per kata.

## 2. Syarat pakai data Satu Peta

**Belum ditemukan.** Metadata layanan [Kehutanan](https://kspservices.big.go.id/satupeta/rest/services/PUBLIK/KEHUTANAN/MapServer) tidak memuat lisensi; hanya menyebut "Sekretariat Kebijakan Satupeta". Situs satupeta.go.id tidak bisa saya buka (galat sertifikat).

Sebelum dipakai komersial, tanyakan ke Sekretariat Kebijakan Satu Peta. Draf pertanyaan (belum dikirim):

> Kami mengembangkan prototipe penyaringan awal petak sawit pekebun. Kami memakai layer "Penetapan Kawasan Hutan" dari layanan publik KEHUTANAN di kspservices.big.go.id. Mohon penjelasan:
> 1. Bolehkah data tersebut dipakai dalam layanan berbayar?
> 2. Bolehkah salinan potongannya disimpan di aplikasi kami?
> 3. Atribusi apa yang harus dicantumkan?
> 4. Bagaimana mendapatkan versi terbaru secara resmi?

## 3. Lisensi model hitung pohon

- Model sekarang dibuat dengan Ultralytics YOLOv8. Menurut [Ultralytics](https://www.ultralytics.com/license), kode **dan model hasil latihannya** berlisensi AGPL-3.0, termasuk bila dilatih dengan data sendiri.
- Untuk produk, layanan, atau alat internal perusahaan yang tidak dibuka sumbernya, mereka mewajibkan lisensi Enterprise (harga lewat penawaran).

| Pilihan | Biaya | Konsekuensi |
|---|---|---|
| Buka seluruh kode di bawah AGPL-3.0 | Gratis | Orang lain boleh memakai dan mengubahnya |
| Beli lisensi Ultralytics Enterprise | Berbayar | Model sekarang tetap dipakai |
| Latih ulang dengan model Apache-2.0 (YOLOX, RT-DETR asli, atau D-FINE) | Waktu latih | Kode deteksi perlu disesuaikan, akurasi diukur ulang |

**Saran:** latih ulang dengan model Apache-2.0 sebelum mitra mulai memakainya. Periksa lisensi di repositori resmi model yang dipilih. Ini bukan nasihat hukum.

## 4. Calon mitra di Pelalawan

Kelompok pekebun bersertifikat ISPO menurut [data Ditjenbun per Agustus 2024](https://ditjenbun.pertanian.go.id/template/uploads/2024/09/Data-ISPO-Indonesia-for-publish-Triwulan-II-2024-Agustus-2024.pdf):

| Organisasi | Lokasi | Luas (ha) | Sertifikat berlaku sampai |
|---|---|---|---|
| Asosiasi Pekebun Swadaya Kelapa Sawit Pelalawan Siak | Bandar Sei Kijang dan sekitarnya | 1.303 | Oktober 2026 (cek perpanjangan) |
| KUD Sawit Subur | Kampung Baru, Ukui | 532 | Desember 2027 |
| KUD Bukit Potalo | Ukui | 494 | Desember 2028 |
| KUD Bina Usaha Baru | Bukit Jaya, Ukui | 420 | Desember 2027 |
| KUD Sumber Bahagia | Silikuan Hulu, Ukui | 412 | Desember 2027 |
| KUD Karya Bersama | Air Emas | 284 | Desember 2028 |

Selain itu, Asosiasi Amanah (Ukui) disebut memegang ISPO dan RSPO ([Myelaeis, April 2024](https://www.myelaeis.com/berita/535/24-sertifikasi-ispo-di-riau-dari-asosiasi-amanah-sampai-kud-kebun-sawit-harapan)).

**Cara memakai daftar ini**
- Kelompok bersertifikat kemungkinan sudah punya peta petak: cocok untuk belajar cara kerja mereka dan menguji alat.
- Kelompok yang **belum** bersertifikat kemungkinan lebih membutuhkan alatnya. Dinas perkebunan Pelalawan bisa ditanya.
- Data ini dari 2024; pastikan organisasinya masih aktif.
