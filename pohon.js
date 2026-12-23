// Menghitung titik pohon hasil deteksi (ai/deteksi.py) di dalam tiap petak.
(function (root) {
  const KERAPATAN_MINIMUM = 120; // pohon hidup per ha; asumsi awal, tanam umum sekitar 130-145

  // Mengembalikan null bila petak tidak sepenuhnya tercakup citra: "tidak diperiksa", bukan "nol pohon".
  function hitung(petak, deteksi) {
    if (turf.kinks(petak).features.length) return null;
    const luasHa = turf.area(petak) / 10000;
    const tercakup = deteksi.features
      .filter((f) => f.properties.jenis === 'cakupan')
      .reduce((n, c) => {
        const irisan = turf.intersect(petak, c);
        return n + (irisan ? turf.area(irisan) / 10000 : 0);
      }, 0);
    if (luasHa - tercakup > 0.02) return null;

    let hidup = 0, mati = 0;
    deteksi.features.forEach((f) => {
      if (f.geometry.type !== 'Point' || !turf.booleanPointInPolygon(f, petak)) return;
      if (f.properties.jenis === 'mati') mati++;
      else hidup++;
    });
    const kerapatan = hidup / luasHa;
    return { hidup, mati, kerapatan, jarang: kerapatan < KERAPATAN_MINIMUM };
  }

  root.HitungPohon = { hitung, KERAPATAN_MINIMUM };
})(window);
