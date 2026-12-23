# Uji model hitung pohon pada foto drone Palangka Raya

## Model baru: RF-DETR Nano (23 Desember 2026)

Model `colab/hasil/rfdetr-nano.onnx`, skala foto 0,2, ambang keyakinan 0,4, tanpa saringan ukuran. Gambar bertanda dan hitungan ada di folder `rfdetr/`.

```
.venv\Scripts\python ai\uji_foto.py data-acuan\drone-palangkaraya --model colab\hasil\rfdetr-nano.onnx --skala 0.2 --keluar uji-foto\rfdetr
```

Empat potongan tengah yang sama dengan model lama:

| Potongan | Lama: terdeteksi | Baru: terdeteksi | Baru: terlewat (perkiraan) | Baru: salah deteksi |
|---|---|---|---|---|
| DJI_12, tajuk rapi | 32 | 32 | sekitar 2 | 0 |
| DJI_8, ada pohon muda | 26 | 30 | sekitar 4 | 0 |
| DJI_20, bergulma dan menguning | 31 | 34 | sekitar 9 | 0 |
| DJI_27, tajuk gelap | 30 | 40 | sekitar 3 | 0 |

Gabungan: kira-kira **9 dari 10 pohon** ditemukan (136 dari sekitar 154), sebelumnya sekitar 3 dari 4. Sama seperti di bawah, ini dihitung oleh Claude dari gambar, bukan hitungan lapangan.

- Kotak palsu di hutan lebat pada `DJI_14` dan `DJI_5` tidak muncul lagi, jadi saringan ukuran dimatikan untuk model ini. Saringan 33 piksel justru membuang sawit muda (12 kotak di `DJI_29`).
- Sawit sangat muda di antara semak masih banyak terlewat (kanan bawah `DJI_30`, kiri atas `DJI_29`).
- Pohon di tepi foto kadang terlewat.
- Masih ada salah deteksi pada pohon berdaun lebar yang tajuknya bulat (dekat gubuk di `DJI_29`).
- Jumlah di 29 foto naik dari 1.803 menjadi 2.418 kotak (foto saling tumpang tindih, jadi ini bukan jumlah pohon).

## Model lama: YOLOv8n

Dijalankan 23 Desember 2026. Model `best-satu.pt`, skala foto 0,2, ambang keyakinan 0,2.

Sumber foto: OilPalm_Dataset.id, Mendeley Data, DOI 10.17632/xj4rs77c4j.1, CC BY 4.0. Gambar di folder ini adalah turunannya (diperkecil dan diberi tanda).

```
.venv\Scripts\python ai\uji_foto.py data-acuan\drone-palangkaraya --model best-satu.pt --skala 0.2 --keluar uji-foto
```

## Hasil pemeriksaan visual

Empat potongan tengah (`periksa_8`, `12`, `20`, `27`), titik merah muda = pohon terdeteksi.

| Potongan | Terdeteksi | Terlewat (perkiraan) | Salah deteksi |
|---|---|---|---|
| DJI_12, tajuk rapi | 32 | sekitar 2 | 0 |
| DJI_8, ada pohon muda | 26 | sekitar 8 | 0 |
| DJI_20, bergulma dan menguning | 31 | sekitar 12 | 0 |
| DJI_27, tajuk gelap | 30 | sekitar 12 | 0 |

Gabungan: kira-kira **3 dari 4 pohon atau sedikit lebih** ditemukan (119 dari sekitar 153). Pada data uji publik angkanya 85%.

**Batasan angka ini:** pohon terlewat dihitung oleh Claude dari gambar, bukan hitungan lapangan, termasuk pohon yang terpotong di tepi. Anggap sebagai indikasi, bukan ukuran akurasi.

## Temuan lain

- **Salah deteksi di luar kebun.** Pada hutan lebat muncul kotak-kotak kecil, jauh lebih kecil daripada tajuk sawit. Sekarang disaring lewat ukuran (`--min-sisi`, bawaan 33 piksel setelah diskala): 109 dari 1.912 kotak terbuang, `DJI_14` turun dari 33 ke 23 dan `DJI_5` dari 29 ke 13. Jumlah pada empat potongan pemeriksaan tidak berubah.
  - Batas 40 sempat dicoba dan ditolak karena membuang sawit muda (mulai terlihat di 34 piksel).
  - Masih tersisa: kotak pipih di tepi foto (contoh dua di tepi atas `DJI_14`) dan sebagian kotak di hutan yang berukuran 33 piksel ke atas.
  - Batas ini dipilih dengan melihat foto-foto ini sendiri. Pada sumber foto lain harus dicek lagi.
  - `ai/deteksi.py` (ortofoto) juga punya `--min-sisi`, tetapi bawaannya 0 (mati) karena ukuran pikselnya berbeda.
- **Skala berpengaruh besar.** Pada skala 0,5 keyakinan jatuh dan hitungan kacau. Skala harus disetel untuk tiap sumber foto: tajuk di foto sekitar 60 piksel.
- Keterangan dataset menyebut 16,9 cm per piksel, tetapi lebar lahan (154 m) dibagi lebar foto (4056 px) memberi sekitar 3,8 cm. Jangan pakai angka 16,9 tanpa dicek.
- Foto saling tumpang tindih, jadi jumlah antarfoto tidak boleh dijumlahkan.
- Anotasi dataset berupa area tutupan, bukan kotak per pohon, sehingga tidak dipakai di sini.

## Kemungkinan perbaikan

Latih ulang dengan sebagian foto ini yang diberi kotak per pohon, terutama pohon muda, menguning, dan bertajuk gelap.
