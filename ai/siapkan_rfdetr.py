"""Susun paket data latih RF-DETR dari pembagian yang sama dengan model lama.

python siapkan_rfdetr.py ../Dataset ../colab/sawit-rfdetr.zip     (jalankan setelah pisah.py)

Isi zip: data.yaml, {train,valid,test}/{images,labels}, evaluasi.py. Semua kelas disatukan
menjadi 0 (sawit) di dalam zip; folder dataset asli tidak diubah.
"""
import sys
import zipfile
from pathlib import Path

BAGIAN = {"latih": "train", "validasi": "valid", "uji": "test"}


def label_satu_kelas(teks):
    return "".join(" ".join(["0"] + b.split()[1:]) + "\n" for b in teks.splitlines() if b.strip())


def main(dataset, keluar):
    d, keluar = Path(dataset), Path(keluar)
    keluar.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(keluar, "w", zipfile.ZIP_STORED) as z:  # JPG tidak bisa dimampatkan lagi
        z.writestr("data.yaml", "train: train/images\nval: valid/images\ntest: test/images\nnc: 1\nnames: ['sawit']\n")
        z.write(Path(__file__).with_name("evaluasi.py"), "evaluasi.py")
        for nama, folder in BAGIAN.items():
            gambar = [d / b for b in (d / f"{nama}.txt").read_text(encoding="utf-8").split("\n") if b]
            terbanyak = 0
            for g in gambar:
                label = label_satu_kelas((g.parent.parent / "labels" / f"{g.stem}.txt").read_text())
                terbanyak = max(terbanyak, label.count("\n"))
                z.write(g, f"{folder}/images/{g.name}")
                z.writestr(f"{folder}/labels/{g.stem}.txt", label)
            print(f"{folder}: {len(gambar)} gambar, paling banyak {terbanyak} pohon per gambar")
        if len(z.namelist()) != len(set(z.namelist())):
            raise SystemExit("Ada nama berkas ganda di dalam zip.")
    print(f"{keluar}: {keluar.stat().st_size / 1e6:.0f} MB")


if __name__ == "__main__":
    main(*sys.argv[1:3])
