"""Fungsi murni untuk deteksi.py, tanpa pustaka tambahan supaya bisa diuji sendiri."""

# Nama kelas mengikuti dataset sawit di Roboflow. Sesuaikan setelah melihat data.yaml.
# "grass" adalah pohon sawit (umumnya di antara gulma), bukan rumput: sudah dicek pada contoh gambar.
KELAS_HIDUP = {"healthy", "yellow", "small", "grass", "mismanaged", "smallish", "yellowish",
               "palm", "palm oil tree", "oil palm tree", "oil-palm-tree", "sawit"}
KELAS_MATI = {"dead"}


def jenis_kelas(nama):
    n = str(nama).strip().lower()
    if n in KELAS_HIDUP:
        return "hidup"
    if n in KELAS_MATI:
        return "mati"
    return None  # mis. rumput: bukan pohon


def posisi_potongan(panjang, ukuran, tumpang):
    """Titik awal potongan sepanjang satu sisi citra; potongan terakhir menempel ke tepi."""
    if not 0 <= tumpang < ukuran:
        raise ValueError("tumpang harus >= 0 dan lebih kecil dari ukuran potongan")
    if panjang <= ukuran:
        return [0]
    awal = list(range(0, panjang - ukuran, ukuran - tumpang))
    awal.append(panjang - ukuran)
    return awal


def iou(a, b):
    lebar = min(a[2], b[2]) - max(a[0], b[0])
    tinggi = min(a[3], b[3]) - max(a[1], b[1])
    if lebar <= 0 or tinggi <= 0:
        return 0.0
    irisan = lebar * tinggi
    luas = lambda k: (k[2] - k[0]) * (k[3] - k[1])
    return irisan / (luas(a) + luas(b) - irisan)


def buang_ganda(deteksi, ambang=0.45):
    """Pohon di daerah tumpang antarpotongan terdeteksi dua kali; simpan yang paling yakin.

    deteksi: daftar (kotak_xyxy, keyakinan, nama_kelas).
    """
    simpan = []
    for d in sorted(deteksi, key=lambda d: -d[1]):
        if all(iou(d[0], s[0]) < ambang for s in simpan):
            simpan.append(d)
    return simpan


def saring_kecil(deteksi, min_sisi):
    """Buang kotak yang sisi terpanjangnya di bawah min_sisi piksel (mis. celah gelap di tajuk hutan).

    Ambang berlaku pada citra yang dipakai mendeteksi, jadi ikut berubah bila skala berubah.
    """
    return [d for d in deteksi if max(d[0][2] - d[0][0], d[0][3] - d[0][1]) >= min_sisi]
