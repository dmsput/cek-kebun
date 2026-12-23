"""Seberapa tepat model MENGHITUNG pohon, tanpa memedulikan kelas.

python evaluasi.py dataset best.pt     (jalankan setelah pisah.py; bisa juga berkas .onnx)

Mencetak hasil blok uji di semua ambang. Ambang dari validasi cenderung terlalu tinggi untuk blok baru.
"""
import pathlib
import sys

AMBANG = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]


def iou(a, b):
    lebar = min(a[2], b[2]) - max(a[0], b[0])
    tinggi = min(a[3], b[3]) - max(a[1], b[1])
    if lebar <= 0 or tinggi <= 0:
        return 0.0
    irisan = lebar * tinggi
    return irisan / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - irisan)


def cocokkan(deteksi, label, ambang_iou=0.5):
    """deteksi: [(kotak, yakin)] ; label: [kotak]. Mengembalikan jumlah deteksi yang cocok."""
    sisa, benar = list(label), 0
    for kotak, _ in sorted(deteksi, key=lambda d: -d[1]):
        terbaik = max(sisa, key=lambda l: iou(kotak, l), default=None)
        if terbaik is not None and iou(kotak, terbaik) >= ambang_iou:
            sisa.remove(terbaik)
            benar += 1
    return benar


def nilai(hasil, ambang):
    """hasil: [(deteksi, label)] per gambar."""
    benar = n_det = n_label = galat = 0
    for deteksi, label in hasil:
        d = [x for x in deteksi if x[1] >= ambang]
        benar += cocokkan(d, label)
        n_det += len(d)
        n_label += len(label)
        galat += abs(len(d) - len(label))
    presisi, recall = benar / max(n_det, 1), benar / max(n_label, 1)
    return {"presisi": presisi, "recall": recall,
            "f1": 2 * presisi * recall / max(presisi + recall, 1e-9),
            "selisih_total_%": 100 * (n_det - n_label) / max(n_label, 1),
            "selisih_per_gambar": galat / max(len(hasil), 1)}


BINGKAI = 16  # piksel abu-abu di tiap sisi, sama seperti validasi Ultralytics (rect=True)


def prediksi(model, bgr, **kw):
    """Deteksi pada array BGR yang diberi bingkai; kotak dikembalikan dalam koordinat gambar asli.

    Sisi gambar dianggap kelipatan 32 (di sini 640).
    """
    if hasattr(model, "prediksi_onnx"):  # RF-DETR: tanpa bingkai dan tanpa NMS, sama seperti di Colab
        return model.prediksi_onnx(bgr, kw.get("conf", 0.25), kw.get("max_det", 1000))
    import numpy as np

    berbingkai = np.pad(bgr, ((BINGKAI, BINGKAI), (BINGKAI, BINGKAI), (0, 0)), constant_values=114)
    r = model.predict(berbingkai, imgsz=max(berbingkai.shape[:2]), verbose=False, **kw)[0]
    t, l = bgr.shape[:2]
    batas = [l, t, l, t]
    kotak = [[min(max(v - BINGKAI, 0), batas[i]) for i, v in enumerate(k)] for k in r.boxes.xyxy.tolist()]
    return list(zip(kotak, r.boxes.conf.tolist(), r.boxes.cls.tolist()))


def jalankan(model, folder, daftar):
    import numpy as np
    from PIL import Image

    hasil = []
    for baris in (folder / daftar).read_text().split("\n"):
        if not baris:
            continue
        gambar = folder / baris
        bgr = np.asarray(Image.open(gambar).convert("RGB"))[..., ::-1]
        temuan = prediksi(model, bgr, conf=min(AMBANG), agnostic_nms=True, iou=0.5, max_det=1000)
        t, l = bgr.shape[:2]
        label = []
        for teks in (gambar.parent.parent / "labels" / (gambar.stem + ".txt")).read_text().split("\n"):
            if teks.strip():
                _, x, y, w, h = map(float, teks.split())
                label.append(((x - w / 2) * l, (y - h / 2) * t, (x + w / 2) * l, (y + h / 2) * t))
        hasil.append(([(k, c) for k, c, _ in temuan], label))
    return hasil


def main(folder, bobot):
    from model_onnx import muat_model

    folder, model = pathlib.Path(folder), muat_model(bobot)
    validasi = jalankan(model, folder, "validasi.txt")
    pilih = max(AMBANG, key=lambda a: nilai(validasi, a)["f1"])
    uji = jalankan(model, folder, "uji.txt")
    print(bobot)
    print(f"  ambang terbaik menurut validasi: {pilih}")
    for a in AMBANG:
        print(f"  uji @{a}: " + "  ".join(f"{k}={v:.3f}" for k, v in nilai(uji, a).items()))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
