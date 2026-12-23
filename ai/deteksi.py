"""Hitung pohon sawit pada ortofoto GeoTIFF dan tulis titik GeoJSON untuk Cek Kebun.

python deteksi.py ortofoto.tif --model ../colab/hasil/rfdetr-nano.onnx --keluar pohon.geojson
"""
import argparse
import json
import os

from bantu import buang_ganda, jenis_kelas, posisi_potongan, saring_kecil
from evaluasi import prediksi
from model_onnx import ambang_bawaan, muat_model


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("citra", help="GeoTIFF 8-bit RGB yang punya sistem koordinat")
    ap.add_argument("--model", required=True, help="model .onnx (RF-DETR) atau bobot hasil latih.py")
    ap.add_argument("--keluar", default="pohon.geojson")
    ap.add_argument("--potongan", type=int, default=640, help="ukuran potongan (piksel)")
    ap.add_argument("--tumpang", type=int, default=128, help="tumpang antarpotongan (piksel)")
    ap.add_argument("--yakin", type=float,
                    help="ambang keyakinan; bawaan 0.4 untuk .onnx, 0.2 untuk .pt (setel ulang dengan hitungan manual)")
    ap.add_argument("--min-sisi", type=float, default=0,
                    help="buang kotak yang sisi terpanjangnya di bawah ini (piksel citra); 0 = tanpa saringan")
    args = ap.parse_args()

    # Instalasi ArcGIS/OSGeo4W lama menunjuk ke basis data PROJ yang tidak cocok; pakai milik rasterio.
    for nama in ("PROJ_LIB", "PROJ_DATA", "GDAL_DATA"):
        os.environ.pop(nama, None)

    import rasterio
    from rasterio.warp import transform
    from rasterio.windows import Window

    model = muat_model(args.model)
    if args.yakin is None:
        args.yakin = ambang_bawaan(args.model)
    dipakai = {n for n in model.names.values() if jenis_kelas(n)}
    print("Kelas dihitung:", sorted(dipakai))
    print("Kelas diabaikan:", sorted(set(model.names.values()) - dipakai))
    if not dipakai:
        raise SystemExit("Tidak ada kelas pohon yang dikenali. Sesuaikan KELAS_HIDUP di bantu.py.")

    semua = []
    with rasterio.open(args.citra) as src:
        if src.crs is None:
            raise SystemExit("Citra tidak punya sistem koordinat.")
        if src.count < 3 or src.dtypes[0] != "uint8":
            raise SystemExit("Citra harus RGB 8-bit.")
        for y in posisi_potongan(src.height, args.potongan, args.tumpang):
            for x in posisi_potongan(src.width, args.potongan, args.tumpang):
                data = src.read([1, 2, 3], window=Window(x, y, args.potongan, args.potongan))
                if not data.any():
                    continue
                bgr = data[::-1].transpose(1, 2, 0).copy()  # prediksi() menerima array BGR
                for k, c, i in prediksi(model, bgr, conf=args.yakin, max_det=2000):
                    nama = model.names[int(i)]
                    if jenis_kelas(nama):
                        semua.append(((k[0] + x, k[1] + y, k[2] + x, k[3] + y), c, nama))

        def ke_wgs84(titik_piksel):
            xy = [src.transform * p for p in titik_piksel]
            lon, lat = transform(src.crs, "EPSG:4326", [p[0] for p in xy], [p[1] for p in xy])
            return [[round(a, 7), round(b, 7)] for a, b in zip(lon, lat)]

        pohon = saring_kecil(buang_ganda(semua), args.min_sisi)
        w, h = src.width, src.height
        sudut = ke_wgs84([(0, 0), (w, 0), (w, h), (0, h), (0, 0)])
        titik = ke_wgs84([((k[0] + k[2]) / 2, (k[1] + k[3]) / 2) for k, _, _ in pohon]) if pohon else []

    fitur = [{"type": "Feature", "properties": {"jenis": "cakupan"},
              "geometry": {"type": "Polygon", "coordinates": [sudut]}}]
    for (_, yakin, nama), t in zip(pohon, titik):
        fitur.append({"type": "Feature",
                      "properties": {"jenis": jenis_kelas(nama), "kelas": nama, "keyakinan": round(yakin, 3)},
                      "geometry": {"type": "Point", "coordinates": t}})
    with open(args.keluar, "w", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": fitur}, f)
    print(f"{len(pohon)} pohon ditulis ke {args.keluar}")


if __name__ == "__main__":
    main()
