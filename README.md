# Cek Kebun

Alat penyaringan awal petak kebun sawit: **mana yang siap, mana yang perlu dilengkapi, dan mana yang harus dicek di lapangan.**

**Coba langsung: <https://dmsput.github.io/cek-kebun/>**

![Tampilan WebGIS Cek Kebun: delapan petak di atas citra satelit dengan status hijau, kuning, dan merah](ringkasan/tampilan-web.jpg)

> Tahap prototipe. Peta acuan di Pelalawan (Riau) asli, tetapi **petak, nama, dan dokumen pekebun rekaan**. Hasilnya bukan penetapan hukum atau sertifikasi.

## Masalah

Pembeli dan pasar semakin sering meminta bukti **dari kebun mana** sawit berasal dan apakah lahannya bermasalah. Aturan Uni Eropa tentang produk bebas deforestasi (EUDR) meminta lokasi kebun serta bukti bahwa lahannya tidak dibuka dari hutan setelah 31 Desember 2020. Aturan ini berlaku mulai **30 Desember 2026** untuk usaha menengah dan besar, dan **30 Juni 2027** untuk usaha mikro dan kecil ([Komisi Eropa](https://environment.ec.europa.eu/topics/forests/deforestation/regulation-deforestation-free-products_en)).

Di kebun rakyat, informasi itu sering belum siap:

| Masalah | Akibatnya |
|---|---|
| Batas petak, surat lahan, dan STDB tercatat terpisah atau belum ada | Sulit tahu petak mana yang sudah lengkap |
| Tidak jelas apakah petak bersinggungan dengan kawasan hutan | Risiko baru ketahuan saat mengajukan program atau menjual |
| Riwayat pembukaan lahan tidak diperiksa | Pembeli tidak bisa memastikan hasil panen bebas deforestasi |
| Umur tanaman tidak tercatat | Peremajaan sulit direncanakan |
| Menghitung pohon di lapangan memakan waktu | Kerapatan tanam dan titik kosong jarang diketahui |
| Memeriksa semua petak satu per satu mahal | Tenaga lapangan tidak tahu harus mulai dari mana |

## Solusi

Cek Kebun menggabungkan data petak dengan peta acuan, lalu memberi tiap petak satu status beserta **alasan** dan **tindak lanjutnya**.

| Masalah | Yang dilakukan Cek Kebun |
|---|---|
| Dokumen tercecer | Memeriksa bukti lahan, STDB, dan selisih luas peta dengan luas di surat |
| Kawasan hutan | Menumpang-susunkan petak dengan peta penetapan kawasan hutan |
| Pembukaan lahan | Mencari kehilangan tutupan pohon setelah 2020 di dalam petak |
| Umur tanaman | Memakai tahun tanam dari dokumen, atau perkiraan dari peta, lalu menandai calon peremajaan (25 tahun ke atas) |
| Hitung pohon | Model AI menghitung pohon dari ortofoto drone |
| Prioritas lapangan | Peta dan daftar berwarna, laporan per petak, dan unduhan CSV |

### Arti status

| Status | Artinya | Contoh temuan |
|---|---|---|
| 🟢 **Hijau** | Tidak ada temuan pada data yang diperiksa | |
| 🟡 **Kuning** | Ada yang perlu dilengkapi atau dicocokkan | STDB belum ada, luas berbeda lebih dari 10%, batas tumpang tindih, data acuan tidak tersedia |
| 🔴 **Merah** | Harus diverifikasi lebih dulu | Bersinggungan dengan kawasan hutan, ada kehilangan tutupan pohon setelah 2020 |

Hijau tidak berarti petak sudah pasti sah: artinya tidak ditemukan masalah pada data yang tersedia. Data yang tidak ada tidak pernah dianggap aman.

## Cara kerja

```mermaid
flowchart LR
  A["Batas petak dan status dokumen"] --> C["Cek Kebun"]
  B["Peta acuan: kawasan hutan, kehilangan tutupan, tahun tanam"] --> C
  D["Ortofoto drone"] --> E["Model AI hitung pohon"] --> C
  C --> S["Status hijau, kuning, merah"]
  S --> T["Tindak lanjut, laporan per petak, CSV"]
```

1. **Kumpulkan batas petak** (berkas GeoJSON) beserta status dokumennya.
2. **Unggah** ke aplikasi. Berkas diproses di browser dan tidak dikirim ke server.
3. **Baca status dan alasannya**, lalu dahulukan petak merah dan kuning.
4. **Cetak laporan** petak sebagai bekal ke lapangan, dan catat hasil pengecekan di lembar itu.
5. **Perbaiki data**, lalu unggah lagi.

Hitung pohon bersifat tambahan: aplikasi tetap bisa dipakai tanpa foto drone.

## Penerapan

Gambaran pemakaian berikut **belum diuji bersama pengguna**:

| Pengguna | Contoh pemakaian |
|---|---|
| Koperasi, KUD, atau pendamping pekebun | Menyaring petak anggota sebelum mengurus STDB, peremajaan (PSR), atau sertifikasi ISPO |
| Pabrik kelapa sawit atau pembeli buah | Menyaring petak pemasok dan menyiapkan daftar yang perlu diverifikasi |
| Dinas perkebunan atau pendamping program | Menentukan petak yang didahulukan untuk kunjungan lapangan |

**Contoh:** sebuah koperasi mengunggah batas petak anggotanya. Petak merah dicek dulu status kawasannya. Petak kuning dibagi menurut yang kurang, misalnya STDB atau surat lahan. Petak hijau berumur 25 tahun ke atas masuk daftar calon peremajaan.

### Coba dalam satu menit

1. Buka <https://dmsput.github.io/cek-kebun/>.
2. Klik petak **R02** di daftar: statusnya merah, lengkap dengan alasannya.
3. Klik **Cetak laporan**.
4. Buka **Muat dan unduh data**, pilih **Data contoh**, lalu **Contoh pohon (rekaan)** untuk melihat hitungan pohon per petak.

## Batasan

- Peta kawasan hutan hanya memuat kawasan yang sudah ditetapkan. Tidak bersinggungan belum tentu di luar kawasan hutan.
- Kehilangan tutupan pohon bisa berupa peremajaan sawit, bukan pembukaan hutan.
- Peta acuan asli baru ada untuk Pelalawan. HGU dan gambut belum diperiksa.
- Akurasi hitung pohon baru diuji pada data publik, belum terhadap hitungan lapangan.
- Ambang aturan masih asumsi awal dan perlu disepakati dengan pengguna.
- Belum ada penyimpanan data, akun, atau pembatasan akses.

---

# Dokumentasi teknis

## Menjalankan
Versi web: <https://dmsput.github.io/cek-kebun/>

Dari komputer sendiri, klik dua kali `index.html`. Perlu internet (pustaka Leaflet dan Turf dari unpkg.com, peta dasar dari Esri atau OpenStreetMap). Uji aturan: buka `uji.html`.

Peta memenuhi layar; daftar petak, rincian, dan tombol data ada di panel melayang (bisa dilipat). Pilihan peta dasar dan lapisan ada di ikon kanan atas (di ponsel kanan bawah).

Citra satelit (Esri World Imagery) hanya latar: tanggalnya tidak diketahui dan tidak dipakai dalam penilaian. Periksa syarat pakai Esri sebelum dipakai komersial.

## Berkas
| Berkas | Isi |
|---|---|
| `aturan.js` | Aturan status dan ambang batas (`ATURAN`) |
| `data-contoh.js` | Petak dan peta acuan rekaan |
| `app.js`, `index.html`, `gaya.css` | Peta dan dasbor |
| `laporan.js` | Laporan cetak per petak |
| `contoh-unggah.geojson` | Contoh berkas unggahan |

## Laporan per petak
Klik petak, lalu **Cetak laporan** di bawah rinciannya. Pilih "Simpan sebagai PDF" di dialog cetak untuk mendapat berkas. Isinya status dan alasannya, sketsa petak terhadap peta acuan, data dokumen, hitung pohon (bila ada), sumber data, dan baris catatan lapangan. Contoh: `ringkasan/contoh-laporan.pdf`.

## Format unggahan
GeoJSON `FeatureCollection` berisi `Polygon` (WGS84), dengan properti:
`id`, `nama`, `bukti_lahan`, `stdb` (`ada` / `proses` / `belum`), `luas_dokumen_ha`, `tahun_tanam`.

Unggahan hanya mengganti petak. Peta acuan mengikuti tombol yang terakhir dipilih (Pelalawan atau data contoh); petak di luar wilayahnya berstatus kuning atau merah karena data acuan tidak tersedia.

## Model AI hitung pohon
Model satu kelas, RF-DETR Nano (`colab/hasil/rfdetr-nano.onnx`, Apache-2.0). Blok uji, ambang 0.4: presisi 0.93, recall 0.91, total hitungan -1%, selisih rata-rata 3 pohon per gambar. Belum diuji terhadap hitungan lapangan.

Model lama (`best-satu.pt`, YOLOv8n, ambang 0.2: presisi 0.89, recall 0.85, total -4%) masih bisa dipakai dengan memberi `--model best-satu.pt`.

1. Unduh dataset (ekspor "YOLOv8") dari Roboflow Universe dengan akun sendiri.
2. Siapkan paket latih: `.venv\Scripts\python ai\siapkan_rfdetr.py`, unggah `colab/sawit-rfdetr.zip` ke Google Drive, jalankan `colab/latih_rfdetr.ipynb` di Colab (GPU), lalu simpan hasilnya di `colab/hasil`.
3. Di komputer ini: `.venv\Scripts\python -m pip install -r ai\requirements.txt`
4. `.venv\Scripts\python ai\deteksi.py ortofoto.tif --model colab\hasil\rfdetr-nano.onnx --keluar pohon.geojson`
5. Di aplikasi: **Unggah hasil deteksi pohon**.

Foto drone biasa (tanpa koordinat) bisa diuji dengan `.venv\Scripts\python ai\uji_foto.py folder_foto --model colab\hasil\rfdetr-nano.onnx --skala 0.2 --keluar uji-foto`. Skala disetel sampai tajuk sekitar 60 piksel. Contoh hasil ada di `uji-foto/CATATAN.md`.

Uji fungsi bantu: `py -m unittest discover -s ai -p "uji_*.py"`

Catatan:
- RF-DETR Nano berlisensi Apache-2.0. Model lama (Ultralytics YOLO) berlisensi AGPL-3.0; pemakaian komersial tertutup perlu lisensi berbayar.
- Cek lisensi dataset (yang disarankan CC BY 4.0, wajib menyebut sumber).
- Model dari citra orang lain harus diuji pada citra lokal yang dihitung manual sebelum angkanya dipakai.
- Daerah kosong (tanpa data) di dalam bingkai GeoTIFF masih dianggap tercakup.

Ukur ketepatan hitungan (tanpa kelas): `.venv\Scripts\python ai\evaluasi.py dataset colab\hasil\rfdetr-nano.onnx` (bisa juga berkas `.pt`)
Latih model lama (YOLOv8n) satu kelas: `python ai/pisah.py dataset --satu-kelas`, hapus `dataset/*/labels.cache`, lalu latih ulang.

## Data acuan asli (Pelalawan, Riau)

Berkas mentah ada di `data-acuan/`. Peta acuan seluruh kabupaten dipotong menjadi ubin di `acuan-pelalawan/`; aplikasi hanya memuat ubin di lokasi petak (`muat-acuan.js`). Petak di luar wilayah itu dianggap belum punya data acuan. Bila petak tidak mencantumkan `tahun_tanam`, dipakai perkiraan dari peta (kalau minimal separuh petak terbaca sawit).

Ubin dan `data-pelalawan.js` dibuat ulang dengan:

    .venv\Scripts\python -I acuan\siapkan.py

| Lapisan | Sumber | Batasan |
|---|---|---|
| Kawasan hutan | Satu Peta BIG, Penetapan Kawasan Hutan | Hanya kawasan yang sudah ditetapkan; tidak bersinggungan belum tentu di luar kawasan hutan. Syarat pakai komersial belum diperiksa. |
| Kehilangan tutupan pohon | Hansen/UMD GFC v1.13, sekitar 28 m, CC BY 4.0 | Peremajaan sawit juga terbaca sebagai kehilangan. |
| Tahun tanam | Descals 2024, 30 m, CC BY 4.0 | Perkiraan, sampai 2021. |
| Batas kabupaten | geoBoundaries, CC BY 3.0 IGO | Versi disederhanakan. |

Petak, nama, dan dokumen pekebun REKAAN. Lokasinya sengaja dipilih agar tiap aturan teruji, jadi proporsi hijau/kuning/merah tidak menggambarkan Pelalawan.

## Yang tidak ada di repositori
- `colab/hasil/rfdetr-nano.onnx` dan `checkpoint_best_total.pth` (di atas batas ukuran GitHub). `rfdetr-nano.onnx` bisa diunduh dari [Release model-v1](https://github.com/dmsput/cek-kebun/releases/tag/model-v1); simpan di `colab/hasil/`. Berkas `.pth` tidak disertakan; latih ulang dengan `colab/latih_rfdetr.ipynb` bila perlu.
- `Dataset/` (dataset pohon dari Roboflow) dan `data-acuan/` (berkas mentah peta dan foto drone): unduh dari sumbernya.
- `.venv/`: buat dengan `py -m venv .venv`, lalu `.venv\Scripts\python -m pip install -r ai\requirements.txt`.

## Sumber data latih dan uji
- Model hitung pohon dilatih dengan dataset [OIL PALM USING UAV](https://universe.roboflow.com/palm-oil-d5b7f/oil-palm-using-uav/dataset/1) (Roboflow Universe, CC BY 4.0). Berkas di `contoh-deteksi/` juga diturunkan untuk peragaan.
- Foto uji di `uji-foto/`: OilPalm_Dataset.id, Mendeley Data, DOI [10.17632/xj4rs77c4j.1](https://doi.org/10.17632/xj4rs77c4j.1), CC BY 4.0. Gambar sudah diperkecil dan diberi tanda.

## Lisensi
Kode proyek ini berlisensi [Apache-2.0](LICENSE). Model lama `best-satu.pt` (AGPL-3.0) dan data pihak ketiga tidak termasuk; rinciannya di [NOTICE](NOTICE).
