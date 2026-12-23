"""Potong data acuan asli di data-acuan/ menjadi ubin se-Pelalawan (acuan-pelalawan/) dan tulis petak demo (data-pelalawan.js).

Petak, nama, dan dokumen pekebun tetap REKAAN; hanya lokasi petak yang dipilih
dari data asli supaya tiap aturan bisa diuji.

Jalankan dari folder proyek:  .venv\\Scripts\\python -I acuan\\siapkan.py
"""
import json
import os
import zipfile
from pathlib import Path

for k in ("PROJ_LIB", "PROJ_DATA", "GDAL_DATA"):  # setelan GIS lama di komputer bisa bentrok
    os.environ.pop(k, None)

import numpy as np
import rasterio
from rasterio import features
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

PROYEK = Path(__file__).resolve().parent.parent
DATA = PROYEK / "data-acuan"
RES = 0.00025                      # piksel Hansen
BARAT, SELATAN, TIMUR, UTARA = 101.50, -0.46, 103.40, 0.74
UBIN = 200                         # sisi ubin dalam piksel (0,05 derajat, sekitar 5,5 km)
SEL = 5                            # petak = 5 x 5 piksel, sekitar 1,9 ha
JENDELA = 14                       # ukuran jendela dalam sel (sekitar 1,9 km)

lebar, tinggi = round((TIMUR - BARAT) / RES), round((UTARA - SELATAN) / RES)
grid = from_origin(BARAT, UTARA, RES, RES)


def tempel(sumber, tujuan):
    reproject(rasterio.band(sumber, 1), tujuan, dst_transform=grid, dst_crs="EPSG:4326",
              resampling=Resampling.nearest, init_dest_nodata=False)


hilang = np.zeros((tinggi, lebar), np.uint8)
for petak_hansen in ("10N_100E", "00N_100E"):
    with rasterio.open(DATA / f"Hansen_GFC-2025-v1.13_lossyear_{petak_hansen}.tif") as r:
        atas, bawah = min(UTARA, r.bounds.top), max(SELATAN, r.bounds.bottom)
        baris = slice(round((UTARA - atas) / RES), round((UTARA - bawah) / RES))
        jendela = r.window(BARAT, bawah, TIMUR, atas).round_offsets().round_lengths()
        hilang[baris] = r.read(1, window=jendela)

tanam = np.zeros((tinggi, lebar), np.uint16)
arsip = (DATA / "GlobalOilPalm_OP-YoP.zip").as_posix()
for n in zipfile.ZipFile(arsip).namelist():
    with rasterio.open(f"/vsizip/{arsip}/{n}") as r:
        b = r.bounds
        if b.left < TIMUR and b.right > BARAT and b.bottom < UTARA and b.top > SELATAN:
            tempel(r, tanam)

adm = json.loads((DATA / "geoBoundaries-IDN-ADM2_simplified.geojson").read_text(encoding="utf-8"))
kab = [f["geometry"] for f in adm["features"] if f["properties"].get("shapeName") == "Pelalawan"]
assert len(kab) == 1, "batas Pelalawan tidak ditemukan"

# Hanya kode 1001xx-1005xx (lindung, konservasi, produksi). Kode 500300 tidak dipakai.
hutan = [f for f in json.loads((DATA / "kawasan_hutan_bbox.geojson").read_text(encoding="utf-8"))["features"]
         if 100100 <= int(f["properties"]["fungsitap"]) < 100600]


def raster(geometri):
    return features.rasterize(geometri, out_shape=(tinggi, lebar), transform=grid, dtype=np.uint8)


dalam = raster(kab)
masuk_hutan = raster([f["geometry"] for f in hutan])


def per_sel(a):
    t, l = a.shape[0] // SEL, a.shape[1] // SEL
    return a[:t * SEL, :l * SEL].reshape(t, SEL, l, SEL).swapaxes(1, 2).reshape(t, l, SEL * SEL)


s_dalam = per_sel(dalam).all(axis=2)
s_hutan = per_sel(masuk_hutan).sum(axis=2)
s_hl = per_sel(hilang)
s_baru = (s_hl > 20).sum(axis=2)          # kehilangan setelah 2020
s_lama = ((s_hl > 0) & (s_hl <= 20)).sum(axis=2)
s_tanam = per_sel(tanam)
s_sawit = (s_tanam > 0).mean(axis=2)
s_th = np.ma.median(np.ma.masked_equal(s_tanam, 0), axis=2).filled(0)

kebun = s_dalam & (s_sawit >= 0.6)
bersih = kebun & (s_hutan == 0) & (s_baru == 0) & (s_lama == 0)
JENIS = {  # nama: (jumlah petak yang diinginkan, sel yang memenuhi)
    "hutan": (2, s_dalam & (s_hutan >= 5) & (s_sawit >= 0.3)),
    "baru": (2, kebun & (s_hutan == 0) & (s_baru >= 3)),
    "lama": (1, kebun & (s_hutan == 0) & (s_baru == 0) & (s_lama >= 3)),
    "tua": (2, bersih & (s_th >= 1990) & (s_th <= 2001)),
    "bersih": (5, bersih & (s_th > 2001)),
}
# sel genap saja, supaya petak tidak saling menempel
genap = np.zeros(kebun.shape, bool)
genap[::2, ::2] = True

terbaik = None
for i in range(0, kebun.shape[0] - JENDELA, JENDELA // 2):
    for j in range(0, kebun.shape[1] - JENDELA, JENDELA // 2):
        potong = (slice(i, i + JENDELA), slice(j, j + JENDELA))
        # petak di kawasan hutan diutamakan: tanpa itu aturan merah hutan tidak teruji
        skor = sum(min(int((m[potong] & genap[potong]).sum()), n) * {"hutan": 5, "baru": 5}.get(nama, 1) for nama, (n, m) in JENIS.items())
        if terbaik is None or skor > terbaik[0]:
            terbaik = (skor, i, j)
skor, i0, j0 = terbaik
print("calon hutan sekabupaten", int((JENIS["hutan"][1] & genap).sum()))

acak = np.random.default_rng(1)
dipakai, pilihan = np.zeros(kebun.shape, bool), []
for nama, (n, m) in JENIS.items():
    calon = np.argwhere(m & genap & ~dipakai)
    calon = [c for c in calon if i0 <= c[0] < i0 + JENDELA and j0 <= c[1] < j0 + JENDELA]
    for k in acak.permutation(len(calon))[:n]:
        i, j = calon[k]
        dipakai[i, j] = True
        pilihan.append((nama, int(i), int(j)))
    print(nama, "tersedia", len(calon), "dipakai", min(n, len(calon)))


def kotak(baris, kolom, t, l, properti):
    x0, y1 = round(BARAT + kolom * RES, 6), round(UTARA - baris * RES, 6)
    x1, y0 = round(x0 + l * RES, 6), round(y1 - t * RES, 6)
    cincin = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]
    return {"type": "Feature", "properties": properti, "geometry": {"type": "Polygon", "coordinates": [cincin]}}


def luas_ha(t, l):
    sisi = RES * 111320
    return round(t * sisi * l * sisi / 10000, 2)


petak = []
for no, (jenis, i, j) in enumerate(sorted(pilihan, key=lambda p: (p[1], p[2])), 1):
    p = {"id": f"R{no:02d}", "nama": f"Pekebun rekaan {no:02d}", "bukti_lahan": "SHM", "stdb": "ada",
         "luas_dokumen_ha": luas_ha(SEL, SEL)}
    if s_th[i, j]:
        p["tahun_tanam"] = int(s_th[i, j])
    petak.append(kotak(i * SEL, j * SEL, SEL, SEL, p))
# Variasi dokumen rekaan pada sebagian petak bersih
polos = [f for f, (_, i, j) in zip(petak, sorted(pilihan, key=lambda p: (p[1], p[2]))) if bersih[i, j]]
for f, ubah in zip(polos[1::2], ({"stdb": "belum"}, {"bukti_lahan": ""}, {"luas_dokumen_ha": 1.4})):
    f["properties"].update(ubah)

def koleksi(f):
    return {"type": "FeatureCollection", "features": f}


def js(nilai):
    return json.dumps(nilai, separators=(",", ":"), ensure_ascii=False)


def rle(a):
    """[nilai, panjang, nilai, panjang, ...] menurut urutan baris."""
    datar = a.ravel()
    awal = np.flatnonzero(np.r_[True, datar[1:] != datar[:-1]])
    panjang = np.diff(np.r_[awal, datar.size])
    return np.column_stack([datar[awal], panjang]).ravel().tolist()


# Semua ubin yang menyentuh kabupaten. Ubin tanpa temuan tetap ditulis:
# ubin yang tidak ada dibaca aplikasi sebagai "data acuan tidak tersedia".
keluar = PROYEK / "acuan-pelalawan"
keluar.mkdir(exist_ok=True)
tahun_1900 = np.where(tanam > 0, tanam.astype(np.int32) - 1900, 0).astype(np.uint8)
daftar = []
for y in range(tinggi // UBIN):
    for x in range(lebar // UBIN):
        potong = (slice(y * UBIN, (y + 1) * UBIN), slice(x * UBIN, (x + 1) * UBIN))
        if not dalam[potong].any():
            continue
        kunci = f"{x}_{y}"
        daftar.append(kunci)
        (keluar / f"u_{kunci}.js").write_text(
            f'UBIN_ACUAN["{kunci}"]={js({"h": rle(hilang[potong]), "t": rle(tahun_1900[potong])})};\n', encoding="utf-8")

kawasan = [{"type": "Feature", "geometry": f["geometry"], "properties": {"nama": f["properties"]["nkws"]}} for f in hutan]
indeks = {"barat": BARAT, "utara": UTARA, "res": RES, "sisi": UBIN, "ubin": daftar, "hutan": koleksi(kawasan)}
(keluar / "indeks.js").write_text("window.INDEKS_ACUAN = " + js(indeks) + ";\n", encoding="utf-8")

(PROYEK / "data-pelalawan.js").write_text(
    "// Dibuat oleh acuan/siapkan.py. Petak dan dokumen REKAAN. Peta acuan ada di acuan-pelalawan/.\n"
    "// Kawasan hutan: Satu Peta BIG (Penetapan Kawasan Hutan). Kehilangan tutupan: Hansen/UMD GFC v1.13 (CC BY 4.0).\n"
    "// Tahun tanam: Descals (2024), CC BY 4.0. Batas kabupaten: geoBoundaries (CC BY 3.0 IGO).\n"
    "window.DATA_PELALAWAN = " + js({"petak": koleksi(petak)}) + ";\n",
    encoding="utf-8")
print("skor", skor, "petak", len(petak), "ubin", len(daftar), "kawasan hutan", len(kawasan))
print("sawit di kabupaten: %.0f%%" % (100 * ((tanam > 0) & (dalam > 0)).sum() / dalam.sum()),
      "| nilai tahun tanam", int(tanam[tanam > 0].min()), int(tanam.max()))
