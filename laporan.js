// Laporan cetak untuk satu petak. Isi berkas unggahan hanya dipasang lewat textContent.
(function (root) {
  const SVG = 'http://www.w3.org/2000/svg';
  const LEBAR = 600, TINGGI = 240;
  const WARNA = { hijau: '#2f8f4e', kuning: '#d9a400', merah: '#c0392b' };
  const ARTI = {
    hijau: 'Tidak ada temuan pada data yang diperiksa',
    kuning: 'Dokumen atau data belum lengkap, atau ada yang perlu dicocokkan',
    merah: 'Ada temuan yang harus diverifikasi lebih dulu'
  };

  const el = (tag, teks, kelas) => {
    const e = document.createElement(tag);
    if (teks !== undefined) e.textContent = teks;
    if (kelas) e.className = kelas;
    return e;
  };
  const bentuk = (tag, atribut, teks) => {
    const e = document.createElementNS(SVG, tag);
    Object.entries(atribut).forEach(([k, v]) => e.setAttribute(k, v));
    if (teks !== undefined) e.textContent = teks;
    return e;
  };

  const poligon = (f) => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]);

  // Bingkai sketsa memakai proyeksi Web Mercator, sama dengan ubin citra, supaya garis dan citra bertumpuk tepat
  const merkator = (bujur, lintang) => [(bujur + 180) / 360, (1 - Math.asinh(Math.tan(lintang * Math.PI / 180)) / Math.PI) / 2];

  function bingkai(fitur) {
    const [x0, y0, x1, y1] = turf.bbox(fitur);
    const [kiri, atas] = merkator(x0, y1), [kanan, bawah] = merkator(x1, y0);
    const u = Math.min(LEBAR / (kanan - kiri), TINGGI / (bawah - atas)) * 0.55; // satuan sketsa per satuan merkator
    const cx = (kiri + kanan) / 2, cy = (atas + bawah) / 2;
    return {
      u, kiri: cx - LEBAR / 2 / u, atas: cy - TINGGI / 2 / u,
      skala: u / (40075016.686 * Math.cos((y0 + y1) / 2 * Math.PI / 180)) // satuan sketsa per meter
    };
  }

  const muatGambar = (url) => new Promise((selesai, gagal) => {
    const g = new Image();
    const batas = setTimeout(() => gagal(new Error('habis waktu')), 8000);
    g.crossOrigin = 'anonymous'; // supaya boleh disalin ke kanvas
    g.onload = () => { clearTimeout(batas); selesai(g); };
    g.onerror = () => { clearTimeout(batas); gagal(new Error('gagal memuat')); };
    g.src = url;
  });

  // Ubin citra satelit disatukan jadi satu gambar sebelum dicetak. Gagal = null, laporan tetap jadi tanpa citra.
  async function citra(fitur) {
    const { u, kiri, atas } = bingkai(fitur);
    const rapat = 2; // piksel kanvas per satuan sketsa
    const tajam = Math.min(19, Math.ceil(Math.log2(u * 1.6 / 256)));
    // blankTile=false: server menjawab galat, bukan gambar "Map data not yet available", lalu dicoba tingkat di bawahnya
    for (let z = tajam; z >= Math.max(tajam - 4, 0); z--) {
      const n = 2 ** z, kanvas = document.createElement('canvas');
      kanvas.width = LEBAR * rapat;
      kanvas.height = TINGGI * rapat;
      const c = kanvas.getContext('2d'), sisi = u * rapat / n, ubin = [];
      for (let ty = Math.floor(atas * n); ty <= Math.floor((atas + TINGGI / u) * n); ty++) {
        for (let tx = Math.floor(kiri * n); tx <= Math.floor((kiri + LEBAR / u) * n); tx++) {
          ubin.push(muatGambar('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
            `${z}/${ty}/${tx}?blankTile=false`).then((g) =>
            c.drawImage(g, (tx / n - kiri) * u * rapat, (ty / n - atas) * u * rapat, sisi + 0.5, sisi + 0.5)));
        }
      }
      try {
        await Promise.all(ubin);
        const url = kanvas.toDataURL('image/jpeg', 0.85);
        await muatGambar(url);
        return url;
      } catch (e) { /* tingkat ini tidak lengkap */ }
    }
    return null;
  }

  // Sketsa digambar sendiri sebagai SVG: citra satelit (bila termuat) dengan peta acuan di atasnya
  function sketsa(r, semua, tampilan, latar) {
    const { u, kiri, atas, skala } = bingkai(r.fitur);
    const x = (bujur) => +((merkator(bujur, 0)[0] - kiri) * u).toFixed(1);
    const y = (lintang) => +((merkator(0, lintang)[1] - atas) * u).toFixed(1);
    const jalur = (cincin) => cincin.map((c) => 'M' + c.map(([a, b]) => `${x(a)} ${y(b)}`).join('L') + 'Z').join('');
    // Hanya poligon yang kotak pembatasnya masuk bingkai, supaya berkas cetak tidak membengkak
    const terlihat = (cincin) => {
      const a = cincin[0].map((t) => x(t[0])), b = cincin[0].map((t) => y(t[1]));
      return Math.max(...a) >= 0 && Math.min(...a) <= LEBAR && Math.max(...b) >= 0 && Math.min(...b) <= TINGGI;
    };
    const d = (fitur) => poligon(fitur).filter(terlihat).map(jalur).join('');

    const svg = bentuk('svg', { viewBox: `0 0 ${LEBAR} ${TINGGI}`, class: 'sketsa', role: 'img' });
    const gambar = (fitur, gaya, induk = svg) => {
      const garis = d(fitur);
      if (garis) induk.append(bentuk('path', { d: garis, 'fill-rule': 'evenodd', ...gaya }));
    };

    svg.append(bentuk('rect', { width: LEBAR, height: TINGGI, fill: '#fff' }));
    if (latar) svg.append(bentuk('image', { href: latar, width: LEBAR, height: TINGGI }));
    // Abu-abu menutupi daerah di luar cakupan data acuan
    const topeng = bentuk('mask', { id: 'tanpa-data', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: LEBAR, height: TINGGI });
    topeng.append(bentuk('rect', { width: LEBAR, height: TINGGI, fill: '#fff' }));
    tampilan.cakupan.features.forEach((f) => gambar(f, { fill: '#000' }, topeng));
    svg.append(topeng, bentuk('rect', { width: LEBAR, height: TINGGI, fill: '#888', 'fill-opacity': latar ? 0.6 : 0.35, mask: 'url(#tanpa-data)' }));

    tampilan.kehilangan.features.forEach((f) => {
      const baru = f.properties.tahun > CekKebun.ATURAN.batasTahunDeforestasi;
      gambar(f, { fill: baru ? '#e040fb' : '#ffa000', 'fill-opacity': baru ? 0.5 : 0.2 });
    });
    tampilan.hutan.features.forEach((f) => gambar(f, { fill: '#2ee6c5', 'fill-opacity': 0.22, stroke: '#2ee6c5', 'stroke-width': 1.5 }));
    semua.filter((s) => s !== r).forEach((s) => gambar(s.fitur, { fill: 'none', stroke: latar ? '#fff' : '#777', 'stroke-width': 1 }));
    gambar(r.fitur, { fill: 'none', stroke: '#fff', 'stroke-width': 7 });
    gambar(r.fitur, { fill: 'none', stroke: WARNA[r.hasil.status], 'stroke-width': 4 });

    // Skala batang: panjang bulat terbesar yang tidak melebihi seperempat lebar
    const panjang = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5].find((m) => m * skala <= LEBAR / 4) || 5;
    svg.append(
      bentuk('rect', { x: 8, y: TINGGI - 34, width: Math.max(panjang * skala, 60) + 16, height: 28, fill: '#fff' }),
      bentuk('path', { d: `M16 ${TINGGI - 14}v4h${(panjang * skala).toFixed(1)}v-4`, fill: 'none', stroke: '#000', 'stroke-width': 1.5 }),
      bentuk('text', { x: 16, y: TINGGI - 19, 'font-size': 12 }, `${panjang} m`),
      bentuk('rect', { x: LEBAR - 34, y: 8, width: 26, height: 40, fill: '#fff' }),
      bentuk('path', { d: `M${LEBAR - 21} 12l7 16h-14z`, fill: '#000' }),
      bentuk('text', { x: LEBAR - 21, y: 43, 'font-size': 13, 'text-anchor': 'middle' }, 'U'));
    return svg;
  }

  function legenda() {
    const p = el('p', undefined, 'legenda');
    [['garis', 'Petak ini (warna sesuai status)'], ['lain', 'Petak lain'], ['hutan', 'Kawasan hutan'],
      ['baru', `Kehilangan tutupan setelah ${CekKebun.ATURAN.batasTahunDeforestasi}`],
      ['lama', `Kehilangan tutupan sampai ${CekKebun.ATURAN.batasTahunDeforestasi}`], ['kosong', 'Tidak ada data acuan']]
      .forEach(([kelas, teks]) => {
        const s = el('span');
        s.append(el('i', undefined, kelas), teks);
        p.append(s);
      });
    return p;
  }

  function dataPetak(r) {
    const p = r.fitur.properties, h = r.hasil;
    const tengah = turf.centroid(r.fitur).geometry.coordinates;
    const surat = Number(p.luas_dokumen_ha);
    let tanam = 'Belum diketahui';
    if (h.umur !== null) {
      tanam = `${CekKebun.ATURAN.tahunIni - h.umur} (${Number(p.tahun_tanam) ? 'dari dokumen' : 'perkiraan dari peta'}), umur ${h.umur} tahun`;
    }
    const tabel = el('table');
    [['Luas menurut peta', h.luasHa === null ? 'Tidak bisa dihitung' : `${h.luasHa.toFixed(2)} ha`],
      ['Luas menurut surat', surat > 0 ? `${surat.toFixed(2)} ha` : 'Tidak tersedia'],
      ['Bukti lahan', String(p.bukti_lahan || 'Belum ada')],
      ['STDB', String(p.stdb || 'Belum ada').replace(/^./, (c) => c.toUpperCase())],
      ['Tahun tanam', tanam],
      ['Titik tengah (lintang, bujur)', `${tengah[1].toFixed(5)}, ${tengah[0].toFixed(5)}`]]
      .forEach(([k, v]) => {
        const tr = el('tr');
        tr.append(el('th', k), el('td', v));
        tabel.append(tr);
      });
    return tabel;
  }

  function peringatan({ contoh, berkas }) {
    if (berkas) {
      return `Batas petak dan dokumen berasal dari berkas unggahan "${berkas}" dan belum diverifikasi.` +
        (contoh ? ' Peta acuan yang dipakai REKAAN.' : '');
    }
    return contoh ? 'DATA REKAAN: petak, dokumen, dan peta acuan seluruhnya rekaan.'
      : 'DATA REKAAN: petak, nama, dan dokumen pekebun rekaan; hanya peta acuannya yang asli.';
  }

  function pohon(r, deteksi) {
    if (!deteksi) return ['Belum ada hasil deteksi'];
    if (!r.pohon) return ['Petak tidak tercakup citra atau batasnya rusak'];
    return [`${r.pohon.hidup} pohon hidup, ${r.pohon.mati} mati`,
      `Kerapatan ${r.pohon.kerapatan.toFixed(0)} pohon/ha` + (r.pohon.jarang ? ` (di bawah ${HitungPohon.KERAPATAN_MINIMUM}, cek titik kosong)` : ''),
      deteksi.rekaan ? 'Titik pohon contoh bersifat REKAAN, bukan keluaran model AI'
        : `Dari berkas "${deteksi.berkas}", belum dicocokkan dengan hitungan lapangan`];
  }

  const sumber = (contoh) => (contoh ? ['Peta acuan rekaan untuk peragaan'] : [
    'Kawasan hutan: Satu Peta BIG, Penetapan Kawasan Hutan. Hanya kawasan yang sudah ditetapkan.',
    'Kehilangan tutupan pohon: Hansen/UMD Global Forest Change v1.13, sekitar 28 m, CC BY 4.0. Peremajaan sawit juga terbaca sebagai kehilangan.',
    'Tahun tanam: Descals 2024, 30 m, CC BY 4.0. Perkiraan, sampai 2021.'
  ]);

  // Satu baris untuk semua tahun kehilangan lama, supaya laporan tetap satu halaman
  function ringkas(catatan) {
    const pola = /^Kehilangan tutupan pohon (\d{4}), sebelum batas (\d{4})$/;
    const tahun = catatan.map((c) => pola.exec(c)).filter(Boolean);
    if (tahun.length < 2) return catatan;
    return [`Kehilangan tutupan pohon ${tahun.map((t) => t[1]).sort().join(', ')}, sebelum batas ${tahun[0][2]}`]
      .concat(catatan.filter((c) => !pola.test(c)));
  }

  function susun(isi) {
    const { r, semua, tampilan, contoh, deteksi, latar } = isi;
    const p = r.fitur.properties, h = r.hasil, a = CekKebun.ATURAN;
    const kotak = document.getElementById('laporan') || document.body.appendChild(el('section'));
    kotak.id = 'laporan';
    const daftar = (judul, butir, kosong) => {
      const ul = el('ul');
      (butir.length ? butir : [kosong]).forEach((t) => ul.append(el('li', t)));
      return [el('h3', judul), ul];
    };
    const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const status = el('p', undefined, 'status ' + h.status);
    status.append(el('b', 'Status: ' + h.status.toUpperCase()), ` · ${ARTI[h.status]}`);

    kotak.replaceChildren(
      el('p', `Cek Kebun · Laporan pemeriksaan awal petak · dicetak ${tanggal}`, 'kop'),
      el('h2', `${p.id} · ${p.nama || 'tanpa nama'}`),
      status,
      el('p', peringatan(isi) + ' Ini penyaringan awal dari prototipe, bukan penetapan hukum atau sertifikasi.', 'peringatan'),
      sketsa(r, semua, tampilan, latar), legenda(),
      el('p', latar ? 'Citra satelit: Esri, Maxar, Earthstar Geographics. Tanggal citra tidak diketahui; hanya latar, tidak dipakai dalam penilaian.'
        : 'Citra satelit tidak termuat (periksa sambungan internet lalu cetak lagi).', 'kecil'),
      el('h3', 'Data petak'), dataPetak(r),
      ...daftar('Alasan status', h.alasan, 'Tidak ada temuan pada data yang diperiksa'),
      ...daftar('Catatan', ringkas(h.catatan), 'Tidak ada'),
      ...daftar('Tindak lanjut', h.tindakan, 'Tidak ada'),
      ...daftar('Hitung pohon', pohon(r, deteksi)),
      ...daftar('Data yang diperiksa', sumber(contoh)),
      el('p', `Ambang (asumsi awal): selisih luas ${a.selisihLuasMaks * 100}%, toleransi tumpang susun ${a.toleransiHa} ha, ` +
        `batas kehilangan tutupan setelah ${a.batasTahunDeforestasi}, peremajaan mulai umur ${a.umurPeremajaan} tahun.`, 'kecil'),
      el('h3', 'Catatan lapangan'),
      el('p', 'Diperiksa oleh: ______________________     Tanggal: ______________', 'isian'),
      el('div', undefined, 'garis-isian'), el('div', undefined, 'garis-isian'));
    return kotak;
  }

  async function cetak(isi) {
    susun({ ...isi, latar: await citra(isi.r.fitur) });
    const judul = document.title;
    document.title = `Laporan ${isi.r.fitur.properties.id}`; // menjadi nama berkas bawaan saat disimpan sebagai PDF
    document.body.classList.add('cetak-laporan');
    root.addEventListener('afterprint', () => {
      document.body.classList.remove('cetak-laporan');
      document.title = judul;
    }, { once: true });
    root.print();
  }

  root.Laporan = { cetak, ringkas };
})(window);
