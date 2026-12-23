import unittest

from bantu import buang_ganda, iou, jenis_kelas, posisi_potongan, saring_kecil


class Uji(unittest.TestCase):
    def test_potongan_menutup_seluruh_citra(self):
        awal = posisi_potongan(1500, 640, 128)
        self.assertEqual(awal, [0, 512, 860])
        self.assertEqual(awal[-1] + 640, 1500)
        self.assertEqual(posisi_potongan(500, 640, 128), [0])
        with self.assertRaises(ValueError):
            posisi_potongan(1000, 640, 640)

    def test_iou(self):
        self.assertEqual(iou((0, 0, 10, 10), (20, 20, 30, 30)), 0.0)
        self.assertEqual(iou((0, 0, 10, 10), (0, 0, 10, 10)), 1.0)

    def test_buang_ganda(self):
        d = [((0, 0, 10, 10), 0.6, "Healthy"), ((1, 0, 11, 10), 0.9, "Yellow"),
             ((30, 0, 40, 10), 0.5, "Healthy")]
        self.assertEqual([x[1] for x in buang_ganda(d)], [0.9, 0.5])

    def test_saring_kecil(self):
        d = [((0, 0, 20, 20), 0.9, "sawit"), ((0, 0, 20, 34), 0.3, "sawit"), ((0, 0, 33, 33), 0.3, "sawit")]
        self.assertEqual(saring_kecil(d, 33), d[1:])
        self.assertEqual(saring_kecil(d, 0), d)

    def test_jenis_kelas(self):
        self.assertEqual(jenis_kelas(" Healthy "), "hidup")
        self.assertEqual(jenis_kelas("Dead"), "mati")
        self.assertEqual(jenis_kelas("Grass"), "hidup")
        self.assertIsNone(jenis_kelas("car"))


if __name__ == "__main__":
    unittest.main()
