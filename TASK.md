# Daftar tugas Cek Kebun

Keadaan per 23 Desember 2026. Centang `[x]` berarti sudah.

## Sudah

### Aplikasi
- [x] Prototipe web: peta, tabel, rincian petak
- [x] WebGIS satu layar penuh dengan citra satelit, tayang di https://dmsput.github.io/cek-kebun/
- [x] Unggah batas petak (GeoJSON)
- [x] Aturan status hijau, kuning, merah beserta alasan dan tindak lanjut
- [x] Unduh CSV (isinya sudah diperiksa di Excel, termasuk format angka Indonesia)
- [x] Laporan per petak yang bisa dicetak atau disimpan sebagai PDF (`ringkasan/contoh-laporan.pdf`)
- [x] 22 uji aturan dan data acuan lulus (`uji.html`)

### Hitung pohon (AI)
- [x] Cari dan unduh dataset publik
- [x] Skrip deteksi dari ortofoto GeoTIFF (`ai/deteksi.py`)
- [x] Unggah hasil deteksi ke aplikasi
- [x] Skrip uji untuk foto drone tanpa koordinat (`ai/uji_foto.py`)

Model lama, YOLOv8n (AGPL-3.0):
- [x] Latih dan uji pada data publik: presisi 0,89, recall 0,85, selisih total sekitar 4%
- [x] Uji pada 29 foto drone Palangka Raya: sekitar 78% pohon ditemukan di empat potongan yang diperiksa visual
- [x] Saringan ukuran untuk mengurangi salah deteksi di hutan

Model baru, RF-DETR Nano (Apache-2.0):
- [x] Latih di Colab, hasil diunduh ke `colab/hasil`
- [x] Uji pada data publik (ambang 0,4): presisi 0,93, recall 0,91, selisih total sekitar 1%
- [x] Skrip deteksi bisa memakai `colab/hasil/rfdetr-nano.onnx`
- [x] Angka di laptop (ONNX) sama dengan hasil Colab
- [x] Uji pada foto Palangka Raya: sekitar 88% pohon ditemukan di empat potongan yang sama (`uji-foto/CATATAN.md`)

### Data acuan
- [x] Kawasan hutan, kehilangan tutupan pohon, dan tahun tanam untuk seluruh Pelalawan
- [x] Aplikasi memuat peta acuan sesuai lokasi petak
- [x] Cari data publik batas petak pekebun dan dokumennya: tidak ditemukan

### Bahan mitra
- [x] Ringkasan satu halaman, gambar versi terbaru (`ringkasan/Cek-Kebun-ringkasan.pdf`)
- [x] Cek tanggal EUDR ke sumber resmi Uni Eropa
- [x] Daftar awal calon mitra di Pelalawan (`catatan/pra-mitra.md`)
- [x] Cari syarat pakai data Satu Peta: tidak ditemukan, draf pertanyaan sudah dibuat
- [x] Rangkum pilihan lisensi model
- [x] Kode diunggah ke GitHub (publik, Apache-2.0): https://github.com/dmsput/cek-kebun

## Belum

### 1. Bisa dikerjakan sekarang (bagian Anda)
- [ ] Pilih wilayah mitra: Pelalawan, atau daerah tempat Anda punya kenalan
- [ ] Isi baris kontak di ringkasan
- [ ] Hubungi satu calon mitra
- [ ] Kirim pertanyaan ke Sekretariat Satu Peta
- [ ] Putuskan apakah model lama (AGPL-3.0) ditinggalkan; model RF-DETR (Apache-2.0) sudah siap
- [ ] Klik "Unduh CSV" dan buka berkasnya sekali
- [ ] Klik "Cetak laporan" di satu petak dan lihat hasilnya di dialog cetak
- [ ] Opsional: hapus zip hasil Colab (1,3 GB) di folder `colab` bila salinan di Drive masih ada

### 2. Menunggu mitra
- [ ] Wawancara calon pengguna
- [ ] Batas petak dan dokumen pekebun asli
- [ ] Foto drone kebun mitra
- [ ] Ukur akurasi hitung pohon terhadap hitungan manual di lapangan (yang ada baru perkiraan dari gambar)
- [ ] Latih ulang dengan foto lokal, terutama sawit sangat muda di antara semak, pohon menguning, dan pohon di tepi foto
- [ ] Sepakati ambang aturan (selisih luas, umur peremajaan, toleransi)

### 3. Fitur, setelah kebutuhan jelas
- [ ] Formulir atau alat rekam batas petak di lapangan
- [ ] Catat hasil cek lapangan dan perbarui status
- [ ] Laporan gabungan per pemasok untuk pembeli
- [ ] Deteksi pohon langsung dari aplikasi (sekarang lewat perintah terpisah)
- [ ] Bedakan pohon sakit atau mati
- [ ] Server, basis data, dan login (wajib sebelum menyimpan NIK atau surat lahan)
- [ ] Peta kawasan hutan yang lebih lengkap (sekarang hanya yang sudah ditetapkan)
- [ ] Data acuan untuk kabupaten lain
