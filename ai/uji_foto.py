"""Uji model pada foto drone biasa (tanpa koordinat): tandai pohon di atas foto dan hitung.

python uji_foto.py folder_foto --model ../colab/hasil/rfdetr-nano.onnx --skala 0.25 --keluar ../uji-foto
"""
import argparse
import statistics
from pathlib import Path

from bantu import buang_ganda, posisi_potongan, saring_kecil
from evaluasi import prediksi
from model_onnx import ambang_bawaan, muat_model


def deteksi(model, gambar, yakin, ukuran=640, tumpang=128):
    """Deteksi per potongan pada gambar PIL; kembalikan daftar (kotak, keyakinan, kelas)."""
    import numpy as np

    bgr = np.asarray(gambar)[..., ::-1]
    semua = []
    for y in posisi_potongan(bgr.shape[0], ukuran, tumpang):
        for x in posisi_potongan(bgr.shape[1], ukuran, tumpang):
            potongan = np.zeros((ukuran, ukuran, 3), np.uint8)
            isi = bgr[y:y + ukuran, x:x + ukuran]
            potongan[:isi.shape[0], :isi.shape[1]] = isi
            for k, c, i in prediksi(model, potongan, conf=yakin, max_det=2000):
                semua.append(((k[0] + x, k[1] + y, k[2] + x, k[3] + y), c, int(i)))
    return buang_ganda(semua)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("foto", nargs="+", help="berkas JPG/PNG atau folder berisi foto")
    ap.add_argument("--model", required=True)
    ap.add_argument("--skala", type=float, default=0.25, help="perkecil foto; samakan ukuran tajuk dengan data latih")
    ap.add_argument("--yakin", type=float, help="ambang keyakinan; bawaan 0.4 untuk .onnx, 0.2 untuk .pt")
    ap.add_argument("--min-sisi", type=float,
                    help="buang kotak yang lebih kecil dari ini (piksel, setelah diskala); "
                         "bawaan 33 untuk .pt, 0 (tanpa saringan) untuk .onnx")
    ap.add_argument("--keluar", help="folder untuk foto bertanda dan hitungan.csv")
    args = ap.parse_args()

    from PIL import Image, ImageDraw

    berkas = []
    for f in map(Path, args.foto):
        berkas += sorted(f.glob("*.jpg"), key=lambda p: (len(p.name), p.name)) if f.is_dir() else [f]
    model = muat_model(args.model)
    if args.yakin is None:
        args.yakin = ambang_bawaan(args.model)
    if args.min_sisi is None:  # saringan ukuran dibuat untuk kotak palsu model lama di hutan
        args.min_sisi = 0 if args.model.lower().endswith(".onnx") else 33
    keluar = Path(args.keluar) if args.keluar else None
    if keluar:
        keluar.mkdir(parents=True, exist_ok=True)
    baris = ["foto,pohon,keyakinan_median,sisi_kotak_median_px"]
    for p in berkas:
        g = Image.open(p).convert("RGB")
        g = g.resize((round(g.width * args.skala), round(g.height * args.skala)))
        hasil = saring_kecil(deteksi(model, g, args.yakin), args.min_sisi)
        yakin = statistics.median(c for _, c, _ in hasil) if hasil else 0
        sisi = statistics.median(max(k[2] - k[0], k[3] - k[1]) for k, _, _ in hasil) if hasil else 0
        baris.append(f"{p.name},{len(hasil)},{yakin:.2f},{sisi:.0f}")
        print(baris[-1], flush=True)
        if keluar:
            d = ImageDraw.Draw(g)
            for k, _, _ in hasil:
                d.rectangle(k, outline=(255, 230, 0), width=2)
            g.save(keluar / p.name, quality=88)
    if keluar:
        (keluar / "hitungan.csv").write_text("\n".join(baris) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
