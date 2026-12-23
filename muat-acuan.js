// Memuat peta acuan per ubin (dibuat oleh acuan/siapkan.py) sesuai lokasi petak.
// Memakai tag <script> supaya tetap jalan bila index.html dibuka langsung dari berkas.
(function (root) {
  const I = root.INDEKS_ACUAN;
  const tersedia = new Set(I.ubin);
  const janji = {};
  root.UBIN_ACUAN = {};

  const bujur = (kolom) => +(I.barat + kolom * I.res).toFixed(6);
  const lintang = (baris) => +(I.utara - baris * I.res).toFixed(6);
  const cincin = (k0, b0, k1, b1) => [[bujur(k0), lintang(b1)], [bujur(k1), lintang(b1)],
    [bujur(k1), lintang(b0)], [bujur(k0), lintang(b0)], [bujur(k0), lintang(b1)]];
  const koleksi = (features) => ({ type: 'FeatureCollection', features });

  function urai(rle) {
    const hasil = new Uint8Array(I.sisi * I.sisi);
    for (let i = 0, p = 0; i < rle.length; p += rle[i + 1], i += 2) hasil.fill(rle[i], p, p + rle[i + 1]);
    return hasil;
  }

  // Gagal dimuat = null, sehingga wilayahnya dianggap tanpa data (tidak pernah "aman")
  function muatUbin(kunci) {
    return janji[kunci] || (janji[kunci] = new Promise((selesai) => {
      const s = document.createElement('script');
      s.src = `acuan-pelalawan/u_${kunci}.js`;
      s.onload = () => {
        const d = root.UBIN_ACUAN[kunci];
        selesai(d ? { h: urai(d.h), t: urai(d.t) } : null);
      };
      s.onerror = () => { delete janji[kunci]; s.remove(); selesai(null); };
      document.head.append(s);
    }));
  }

  // Rentang piksel dan ubin yang disentuh kotak pembatas petak
  function rentang(fitur) {
    const [x0, y0, x1, y1] = turf.bbox(fitur);
    const k0 = Math.floor((x0 - I.barat) / I.res + 1e-6), k1 = Math.ceil((x1 - I.barat) / I.res - 1e-6);
    const b0 = Math.floor((I.utara - y1) / I.res + 1e-6), b1 = Math.ceil((I.utara - y0) / I.res - 1e-6);
    const kunci = [];
    for (let ty = Math.floor(b0 / I.sisi); ty <= Math.floor((b1 - 1) / I.sisi); ty++) {
      for (let tx = Math.floor(k0 / I.sisi); tx <= Math.floor((k1 - 1) / I.sisi); tx++) {
        if (tersedia.has(`${tx}_${ty}`)) kunci.push(`${tx}_${ty}`);
      }
    }
    return { k0, k1, b0, b1, kunci, kotak: [x0, y0, x1, y1] };
  }

  const asal = (kunci) => kunci.split('_').map((n) => n * I.sisi);

  // Kehilangan tutupan di dalam rentang: piksel digabung jadi persegi, satu MultiPolygon per tahun
  function kehilangan(ubin, r) {
    const tahun = {};
    ubin.forEach(([kunci, data]) => {
      const [kx, by] = asal(kunci);
      const k0 = Math.max(r ? r.k0 - kx : 0, 0), k1 = Math.min(r ? r.k1 - kx : I.sisi, I.sisi);
      const b0 = Math.max(r ? r.b0 - by : 0, 0), b1 = Math.min(r ? r.b1 - by : I.sisi, I.sisi);
      let terbuka = {};
      for (let b = b0; b <= b1; b++) {
        const lanjut = {};
        for (let k = k0; b < b1 && k < k1;) {
          const v = data.h[b * I.sisi + k];
          let ujung = k + 1;
          while (ujung < k1 && data.h[b * I.sisi + ujung] === v) ujung++;
          if (v) {
            const id = `${k}_${ujung}_${v}`;
            lanjut[id] = terbuka[id] || { v, k0: k, k1: ujung, b0: b };
            delete terbuka[id];
          }
          k = ujung;
        }
        Object.values(terbuka).forEach((p) => (tahun[p.v] = tahun[p.v] || [])
          .push([cincin(kx + p.k0, by + p.b0, kx + p.k1, by + b)]));
        terbuka = lanjut;
      }
    });
    return koleksi(Object.keys(tahun).map((v) => ({
      type: 'Feature', properties: { tahun: 2000 + Number(v), ubin: true },
      geometry: { type: 'MultiPolygon', coordinates: tahun[v] }
    })));
  }

  // Median tahun tanam piksel di dalam petak; hanya bila minimal separuhnya sawit
  function tahunTanam(fitur, ubin, r) {
    if ((r.k1 - r.k0) * (r.b1 - r.b0) > 200000 || turf.kinks(fitur).features.length) return undefined;
    const peta = new Map(ubin);
    const tahun = [];
    let jumlah = 0;
    for (let b = r.b0; b < r.b1; b++) {
      for (let k = r.k0; k < r.k1; k++) {
        if (!turf.booleanPointInPolygon([I.barat + (k + 0.5) * I.res, I.utara - (b + 0.5) * I.res], fitur)) continue;
        jumlah++;
        const data = peta.get(`${Math.floor(k / I.sisi)}_${Math.floor(b / I.sisi)}`);
        const v = data ? data.t[(b % I.sisi) * I.sisi + (k % I.sisi)] : 0;
        if (v) tahun.push(1900 + v);
      }
    }
    if (!jumlah || tahun.length < jumlah / 2) return undefined;
    tahun.sort((a, b) => a - b);
    return tahun[Math.floor(tahun.length / 2)];
  }

  const hutan = I.hutan.features.map((f) => ({ f, kotak: turf.bbox(f) }));
  const hutanDekat = ([x0, y0, x1, y1]) => koleksi(hutan
    .filter(({ kotak: k }) => k[0] <= x1 && k[2] >= x0 && k[1] <= y1 && k[3] >= y0).map((h) => h.f));
  const cakupan = (ubin) => koleksi(ubin.map(([kunci]) => {
    const [kx, by] = asal(kunci);
    return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [cincin(kx, by, kx + I.sisi, by + I.sisi)] } };
  }));

  async function siapkan(petak) {
    const kunci = [...new Set(petak.features.flatMap((f) => rentang(f).kunci))];
    const data = new Map();
    await Promise.all(kunci.map(async (k) => {
      const d = await muatUbin(k);
      if (d) data.set(k, d);
    }));
    const semua = [...data];
    const tampilanCakupan = cakupan(semua);

    return {
      untuk(fitur) {
        const r = rentang(fitur);
        const ubin = r.kunci.filter((k) => data.has(k)).map((k) => [k, data.get(k)]);
        return {
          cakupan: cakupan(ubin), hutan: hutanDekat(r.kotak), kehilangan: kehilangan(ubin, r),
          tahunTanam: tahunTanam(fitur, ubin, r)
        };
      },
      tampilan: {
        // Ubin bersebelahan digambar sebagai satu bidang, tanpa garis sambungan
        cakupan: semua.length > 1
          ? koleksi([tampilanCakupan.features.reduce((a, b) => turf.union(a, b))])
          : tampilanCakupan,
        hutan: semua.length ? hutanDekat(turf.bbox(tampilanCakupan)) : koleksi([]),
        kehilangan: kehilangan(semua)
      }
    };
  }

  root.AcuanUbin = { siapkan };
})(window);
