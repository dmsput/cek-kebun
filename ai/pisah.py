"""Bagi ulang dataset "OIL PALM USING UAV" menurut lokasi.

Pembagian bawaan Roboflow acak, sehingga gambar uji bertumpang tindih dengan gambar latih.
Nama berkasnya: <blokA>_<blokB>_<x>_<y>_jpg.rf.<hash>.jpg

    python pisah.py ../Dataset     -> menulis latih.txt, validasi.txt, uji.txt, data_blok.yaml

Uji  : seluruh blok 52000_20000 (tidak pernah dilihat model)
Latih: dua blok lain, x <= 2500
Validasi: dua blok lain, x >= 3200 (diberi jarak agar tidak bertumpang tindih)
"""
import pathlib
import sys

BLOK_UJI = "52000_20000"
BATAS_LATIH, BATAS_VALIDASI = 2500, 3200


def bagian(nama):
    a, b, x = nama.split("_")[:3]
    if f"{a}_{b}" == BLOK_UJI:
        return "uji"
    if int(x) <= BATAS_LATIH:
        return "latih"
    return "validasi" if int(x) >= BATAS_VALIDASI else None


def satukan_kelas(folder):
    """Ubah semua kelas menjadi 0 (sawit). Menimpa berkas label, jadi pakai pada salinan dataset."""
    for f in folder.glob("*/labels/*.txt"):
        baris = [" ".join(["0"] + b.split()[1:]) for b in f.read_text().split("\n") if b.strip()]
        f.write_text("\n".join(baris) + "\n")


def main(folder, satu_kelas=False):
    d = pathlib.Path(folder)
    if satu_kelas:
        satukan_kelas(d)
    daftar = {"latih": [], "validasi": [], "uji": []}
    sudah = set()
    for f in sorted(d.glob("*/images/*.jpg")):
        b = bagian(f.name)
        if b is None:
            continue
        asal = f.name.split(".rf.")[0]
        if b != "latih":  # validasi dan uji cukup satu salinan per gambar asal
            if asal in sudah:
                continue
            sudah.add(asal)
        daftar[b].append("./" + f.relative_to(d).as_posix())
    if not all(daftar.values()):
        raise SystemExit(f"Ada bagian yang kosong, periksa folder: {d}")
    for nama, baris in daftar.items():
        (d / f"{nama}.txt").write_text("\n".join(baris) + "\n", encoding="utf-8")
        print(f"{nama}: {len(baris)} gambar")
    (d / "data_blok.yaml").write_text(
        "train: latih.txt\nval: validasi.txt\ntest: uji.txt\n"
        + ("nc: 1\nnames: ['sawit']\n" if satu_kelas else
           "nc: 5\nnames: ['Dead', 'Grass', 'Healthy', 'Small', 'Yellow']\n"), encoding="utf-8")


if __name__ == "__main__":
    argumen = [a for a in sys.argv[1:] if a != "--satu-kelas"]
    main(argumen[0] if argumen else ".", "--satu-kelas" in sys.argv)
