"""Jalankan model RF-DETR hasil ekspor ONNX (Apache-2.0). Tidak memerlukan ultralytics maupun torch.

Bobotnya dilatih dengan colab/latih_rfdetr.ipynb.
"""
# Rata-rata dan simpangan ImageNet, urutan RGB.
RATA = (0.485, 0.456, 0.406)
SIMPANGAN = (0.229, 0.224, 0.225)


class ModelOnnx:
    names = {0: "sawit"}  # satu kelas; kolom kedua keluaran model adalah "bukan objek"

    def __init__(self, bobot):
        import onnxruntime as ort

        self.sesi = ort.InferenceSession(str(bobot), providers=["CPUExecutionProvider"])
        self.ukuran = self.sesi.get_inputs()[0].shape[2]

    def prediksi_onnx(self, bgr, yakin, maks=1000):
        """Deteksi pada array BGR; kembalikan [(kotak_xyxy, keyakinan, kelas)] dalam piksel gambar asli."""
        import numpy as np
        from PIL import Image

        n = self.ukuran
        t, l = bgr.shape[:2]
        rgb = bgr[..., ::-1]
        if t <= n and l <= n:  # potongan kecil diberi bingkai hitam, skalanya tidak diubah
            kanvas = np.zeros((n, n, 3), np.uint8)
            kanvas[:t, :l] = rgb
            fx = fy = n
        else:
            kanvas = np.asarray(Image.fromarray(np.ascontiguousarray(rgb)).resize((n, n), Image.BILINEAR))
            fx, fy = l, t
        x = (kanvas.astype(np.float32) / 255 - np.array(RATA, np.float32)) / np.array(SIMPANGAN, np.float32)
        kotak, logit = self.sesi.run(["dets", "labels"], {"input": x.transpose(2, 0, 1)[None]})
        skor = 1 / (1 + np.exp(-logit[0, :, 0]))
        hasil = []
        for i in np.argsort(-skor)[:maks]:
            if skor[i] < yakin:
                break
            cx, cy, w, h = kotak[0, i].tolist()
            xyxy = [(cx - w / 2) * fx, (cy - h / 2) * fy, (cx + w / 2) * fx, (cy + h / 2) * fy]
            batas = (l, t, l, t)
            hasil.append(([min(max(v, 0), batas[j]) for j, v in enumerate(xyxy)], float(skor[i]), 0))
        return hasil


def muat_model(bobot):
    """Berkas .onnx memakai ModelOnnx; selain itu dianggap bobot Ultralytics."""
    if str(bobot).lower().endswith(".onnx"):
        return ModelOnnx(bobot)
    from ultralytics import YOLO

    return YOLO(bobot)


def ambang_bawaan(bobot):
    """Ambang yang dipilih di blok uji untuk tiap jenis model."""
    return 0.4 if str(bobot).lower().endswith(".onnx") else 0.2
