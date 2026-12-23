// SEMUA DATA DI BERKAS INI REKAAN. Lokasi, nama, dan batas tidak mewakili kebun nyata.
(function () {
  const LON = 101.5000, LAT = 0.5000, S = 0.0013; // S derajat kira-kira 145 m

  const kotak = (x, y, w, h, properties) => ({
    type: 'Feature',
    properties,
    geometry: {
      type: 'Polygon',
      coordinates: [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(
        ([i, j]) => [+(LON + i * S).toFixed(6), +(LAT + j * S).toFixed(6)])]
    }
  });
  const koleksi = (features) => ({ type: 'FeatureCollection', features });

  const data = (id, extra) => Object.assign(
    { id, nama: 'Pekebun contoh ' + id.slice(1), bukti_lahan: 'SHM', stdb: 'ada', luas_dokumen_ha: 2.09, tahun_tanam: 2012 }, extra);

  const petak = [
    kotak(0, 0, 1, 1, data('P01')),
    kotak(1.3, 0, 1, 1, data('P02', { tahun_tanam: 1998 })),
    kotak(2.6, 0, 1, 1, data('P03')),
    kotak(3.9, 0, 1, 1, data('P04', { tahun_tanam: 2023 })),
    kotak(0, 1.3, 1, 1, data('P05', { tahun_tanam: 2019 })),
    kotak(1.3, 1.3, 1, 1, data('P06', { stdb: 'belum' })),
    kotak(2.6, 1.3, 1, 1, data('P07', { bukti_lahan: '' })),
    kotak(3.9, 1.3, 1, 1, data('P08', { luas_dokumen_ha: 1.5 })),
    kotak(0, 2.6, 1, 1, data('P09')),
    kotak(0.8, 2.6, 1, 1, data('P10', { tahun_tanam: 2000 })),
    kotak(6.5, 2.6, 1, 1, data('P11', { bukti_lahan: 'SKT' })),
    kotak(2.6, 2.6, 1, 1, data('P12', { stdb: 'proses' }))
  ];
  // P12 sengaja dibuat rusak (garis batas bersilangan)
  const c = petak[11].geometry.coordinates[0];
  [c[1], c[2]] = [c[2], c[1]];

  // Titik pohon REKAAN (bukan keluaran model). P11 sengaja di luar cakupan citra; P06 dibuat jarang.
  const titik = [];
  petak.forEach((p, n) => {
    if (n === 10 || n === 11) return;
    const [x0, y0] = p.geometry.coordinates[0][0];
    const sisi = n === 5 ? 14 : 17;
    for (let i = 0; i < sisi; i++) {
      for (let j = 0; j < sisi; j++) {
        // Area tumpang P10 dengan P09 sudah berisi pohon dari P09; jangan digandakan
        if (n === 9 && x0 + (i + 0.5) / sisi * S < petak[8].geometry.coordinates[0][1][0]) continue;
        titik.push({
          type: 'Feature',
          properties: { jenis: n === 5 && i === j ? 'mati' : 'hidup' },
          geometry: { type: 'Point', coordinates: [x0 + (i + 0.5) / sisi * S, y0 + (j + 0.5) / sisi * S] }
        });
      }
    }
  });
  const cakupanCitra = kotak(-0.2, -0.2, 5.3, 4.1, { jenis: 'cakupan' });

  window.DATA_CONTOH = {
    deteksi: koleksi([cakupanCitra, ...titik]),
    petak: koleksi(petak),
    acuan: {
      cakupan: koleksi([kotak(-0.5, -0.5, 6, 4.8, { nama: 'Cakupan data acuan (rekaan)' })]),
      hutan: koleksi([kotak(3.0, -0.5, 0.75, 1.1, { nama: 'Kawasan hutan (rekaan)' })]),
      kehilangan: koleksi([
        kotak(4.2, 0.2, 0.9, 0.6, { tahun: 2022 }),
        kotak(0.2, 1.5, 0.6, 0.5, { tahun: 2018 })
      ])
    }
  };
})();
