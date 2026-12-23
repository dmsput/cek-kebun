"""Latih model hitung pohon dari dataset berformat YOLOv8 (ekspor Roboflow).

Komputer tanpa GPU NVIDIA sangat lambat; jalankan di Google Colab (runtime GPU):
    !pip install ultralytics
    !python pisah.py /content/dataset
    !python latih.py /content/dataset/data_blok.yaml
Ambil hasilnya: runs/detect/sawit/weights/best.pt
"""
import argparse


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("data", help="path data.yaml")
    ap.add_argument("--epoch", type=int, default=80)
    args = ap.parse_args()

    from ultralytics import YOLO

    model = YOLO("yolov8n.pt")  # diunduh otomatis saat pertama kali
    model.train(data=args.data, epochs=args.epoch, imgsz=640, patience=20, name="sawit",
                flipud=0.5, degrees=15)  # foto dari atas: arah tidak bermakna
    hasil = model.val(split="test")  # angka dari blok yang tidak dipakai melatih
    print(f"mAP50 {hasil.box.map50:.3f}  presisi {hasil.box.mp:.3f}  recall {hasil.box.mr:.3f}")


if __name__ == "__main__":
    main()
