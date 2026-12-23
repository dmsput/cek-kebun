(function () {
  const WARNA = { hijau: '#2f8f4e', kuning: '#d9a400', merah: '#c0392b' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, teks, kelas) => {
    const e = document.createElement(tag);
    if (teks !== undefined) e.textContent = teks; // textContent: isi berkas unggahan tidak dijalankan sebagai HTML
    if (kelas) e.className = kelas;
    return e;
  };

  const peta = L.map('peta', { attributionControl: true });
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 });
  let sumber = window.DATA_PELALAWAN, antrean = 0;

  const lapisCakupan = L.geoJSON(null, { style: { color: '#555', weight: 1, dashArray: '6 4', fill: false }, interactive: false }).addTo(peta);
  const lapisHutan = L.geoJSON(null, { style: { color: '#14532d', weight: 1, fillOpacity: 0.35 }, interactive: false }).addTo(peta);
  // Pane sendiri di bawah petak: kanvasnya tidak menghalangi klik
  peta.createPane('acuan').style.zIndex = 350;
  const lapisHilang = L.geoJSON(null, {
    renderer: L.canvas({ pane: 'acuan' }),
    style: (f) => ({ color: f.properties.tahun > 2020 ? '#7b1fa2' : '#888', stroke: !f.properties.ubin,
      weight: 2, dashArray: '3 3', fillOpacity: f.properties.ubin ? 0.4 : 0.25 }),
    interactive: false
  }).addTo(peta);
  const lapisPetak = L.featureGroup().addTo(peta);

  const lapisPohon = L.layerGroup().addTo(peta);

  L.control.layers({ 'Tanpa peta dasar': L.layerGroup().addTo(peta), 'OpenStreetMap': osm }, {
    'Petak': lapisPetak, 'Pohon': lapisPohon, 'Kawasan hutan': lapisHutan, 'Kehilangan tutupan': lapisHilang, 'Cakupan data acuan': lapisCakupan
  }, { collapsed: false }).addTo(peta);

  const kanvas = L.canvas();
  let hasil = [], saringan = null, terpilih = null, deteksi = null;
  let tampilanAktif = null, berkasPetak = null, asalDeteksi = null; // untuk laporan cetak

  function hitungUlang() {
    hasil.forEach((r) => { r.pohon = deteksi ? HitungPohon.hitung(r.fitur, deteksi) : null; });
  }

  function pakaiDeteksi(baru, asal) {
    deteksi = baru;
    asalDeteksi = asal;
    lapisPohon.clearLayers();
    deteksi.features.filter((f) => f.geometry.type === 'Point').forEach((f) => {
      const [x, y] = f.geometry.coordinates;
      L.circleMarker([y, x], { renderer: kanvas, radius: 2, weight: 0, fillOpacity: 0.9,
        fillColor: f.properties.jenis === 'mati' ? '#000' : '#0b5d1e', interactive: false }).addTo(lapisPohon);
    });
    hitungUlang();
    gambar();
  }

  const KETERANGAN = {
    asli: 'Peta acuan asli Pelalawan. Petak dan dokumen pekebun REKAAN. Peta hutan hanya memuat kawasan yang sudah ditetapkan.',
    contoh: 'Data contoh: seluruhnya REKAAN.'
  };

  async function pakaiSumber(baru) {
    sumber = baru;
    // Hasil deteksi milik lokasi lama tidak berlaku lagi
    deteksi = null;
    lapisPohon.clearLayers();
    $('contoh-pohon').disabled = sumber !== window.DATA_CONTOH;
    if (await muat(sumber.petak)) $('pesan').textContent = sumber === window.DATA_CONTOH ? KETERANGAN.contoh : KETERANGAN.asli;
  }

  // Mengembalikan false bila sudah ada permintaan muat yang lebih baru
  async function muat(koleksi, berkas = null) {
    const nomor = ++antrean;
    let acuan = sumber.acuan, tampilan = acuan;
    if (sumber !== window.DATA_CONTOH) {
      $('pesan').textContent = 'Memuat peta acuan...';
      const ubin = await AcuanUbin.siapkan(koleksi);
      if (nomor !== antrean) return false;
      acuan = ubin.untuk;
      tampilan = ubin.tampilan;
    }
    hasil = CekKebun.nilaiSemua(koleksi, acuan);
    tampilanAktif = tampilan;
    berkasPetak = berkas;
    [[lapisCakupan, tampilan.cakupan], [lapisHutan, tampilan.hutan], [lapisHilang, tampilan.kehilangan]]
      .forEach(([lapis, data]) => lapis.clearLayers().addData(data));
    saringan = null;
    terpilih = null;
    hitungUlang();
    $('rincian').textContent = 'Klik petak di peta atau tabel untuk melihat rincian.';
    gambar();
    peta.fitBounds(lapisPetak.getBounds().pad(0.15));
    return true;
  }

  function gambar() {
    lapisPetak.clearLayers();
    $('daftar').replaceChildren();
    $('ringkasan').replaceChildren();

    ['hijau', 'kuning', 'merah'].forEach((s) => {
      const b = el('button', undefined, 'kartu ' + s);
      b.append(el('b', String(hasil.filter((r) => r.hasil.status === s).length)), el('span', s));
      b.setAttribute('aria-pressed', String(saringan === s));
      b.onclick = () => { saringan = saringan === s ? null : s; gambar(); };
      $('ringkasan').append(b);
    });

    hasil.filter((r) => !saringan || r.hasil.status === saringan).forEach((r) => {
      const { id } = r.fitur.properties;
      const h = r.hasil;
      L.geoJSON(r.fitur, { style: { color: WARNA[h.status], weight: r === terpilih ? 5 : 2, fillOpacity: 0.45 } })
        .bindTooltip(el('span', String(id)), { permanent: true, direction: 'top' })
        .on('click', () => pilih(r))
        .addTo(lapisPetak);

      const tr = el('tr', undefined, r === terpilih ? 'pilih' : '');
      const status = el('td');
      status.append(el('span', h.status, 'label ' + h.status));
      tr.append(el('td', String(id)), status,
        el('td', h.luasHa === null ? '?' : h.luasHa.toFixed(2)),
        el('td', h.umur === null ? '?' : h.umur + ' th' + (h.peremajaan ? ' ♻' : '')),
        el('td', r.pohon ? r.pohon.hidup + (r.pohon.jarang ? ' ⚠' : '') : '?'));
      tr.onclick = () => pilih(r);
      $('daftar').append(tr);
    });
  }

  function pilih(r) {
    terpilih = r;
    gambar();
    const p = r.fitur.properties, h = r.hasil, kotak = $('rincian');
    kotak.replaceChildren(el('h2', `${p.id} · ${p.nama || 'tanpa nama'}`), el('span', h.status, 'label ' + h.status));
    const daftar = (judul, isi) => {
      if (!isi.length) return;
      const ul = el('ul');
      isi.forEach((t) => ul.append(el('li', t)));
      kotak.append(el('h3', judul), ul);
    };
    daftar('Alasan status', h.alasan.length ? h.alasan : ['Tidak ada temuan pada data yang diperiksa']);
    daftar('Catatan', h.catatan);
    daftar('Hitung pohon', !deteksi ? ['Belum ada hasil deteksi'] : !r.pohon ? ['Petak tidak tercakup citra atau batasnya rusak'] : [
      `${r.pohon.hidup} pohon hidup, ${r.pohon.mati} mati`,
      `Kerapatan ${r.pohon.kerapatan.toFixed(0)} pohon/ha` + (r.pohon.jarang ? ` (di bawah ${HitungPohon.KERAPATAN_MINIMUM}, cek titik kosong)` : '')
    ]);
    daftar('Tindak lanjut', h.tindakan);
    const cetak = el('button', 'Cetak laporan', 'btn cetak');
    cetak.onclick = () => Laporan.cetak({ r, semua: hasil, tampilan: tampilanAktif, contoh: sumber === window.DATA_CONTOH,
      berkas: berkasPetak, deteksi: deteksi && asalDeteksi });
    kotak.append(cetak);
    kotak.scrollIntoView({ block: 'nearest' });
  }

  // Cegah isi sel dibaca sebagai rumus oleh Excel
  const selCsv = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };

  $('csv').onclick = () => {
    // Excel berlokal Indonesia memisah kolom dengan ';' dan memakai koma desimal
    const koma = (1.5).toLocaleString().includes(',');
    const baris = [['id', 'nama', 'status', 'luas_ha', 'umur', 'calon_peremajaan', 'pohon_hidup', 'pohon_mati', 'pohon_per_ha', 'alasan', 'tindak_lanjut']].concat(
      hasil.map(({ fitur, hasil: h, pohon }) => [fitur.properties.id, fitur.properties.nama, h.status,
        h.luasHa === null ? '' : h.luasHa.toFixed(2).replace('.', koma ? ',' : '.'), h.umur ?? '', h.peremajaan ? 'ya' : 'tidak',
        pohon?.hidup ?? '', pohon?.mati ?? '', pohon ? pohon.kerapatan.toFixed(0) : '',
        h.alasan.join('; '), h.tindakan.join('; ')]));
    const a = el('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + baris.map((b) => b.map(selCsv).join(koma ? ';' : ',')).join('\r\n')], { type: 'text/csv' }));
    a.download = 'cek-kebun.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  function periksaGeojson(g) {
    if (!g || g.type !== 'FeatureCollection' || !Array.isArray(g.features) || !g.features.length) {
      throw new Error('harus berupa FeatureCollection berisi petak');
    }
    g.features.forEach((f, i) => {
      if (!f.geometry || f.geometry.type !== 'Polygon') throw new Error(`fitur ke-${i + 1} bukan Polygon`);
      const sah = f.geometry.coordinates.every((cincin) => cincin.length >= 4 &&
        cincin.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90));
      if (!sah) throw new Error(`fitur ke-${i + 1}: koordinat harus lintang/bujur WGS84 (bukan UTM)`);
      f.properties = f.properties || {};
      f.properties.id = f.properties.id || 'U' + (i + 1);
    });
    return g;
  }

  $('unggah').onchange = async (e) => {
    const berkas = e.target.files[0];
    if (!berkas) return;
    try {
      if (await muat(periksaGeojson(JSON.parse(await berkas.text())), berkas.name)) $('pesan').textContent = `${berkas.name}: dinilai terhadap data acuan ${sumber === window.DATA_CONTOH ? 'REKAAN' : 'Pelalawan (petak di luar kotak bergaris putus dianggap belum ada data)'}. Berkas tidak dikirim ke server.`;
    } catch (err) {
      $('pesan').textContent = 'Berkas ditolak: ' + err.message;
    }
    e.target.value = '';
  };

  function periksaDeteksi(g) {
    const sah = g?.type === 'FeatureCollection' && Array.isArray(g.features) &&
      g.features.every((f) => f.properties && (f.geometry?.type === 'Point' || (f.geometry?.type === 'Polygon' && f.properties.jenis === 'cakupan'))) &&
      g.features.some((f) => f.properties.jenis === 'cakupan');
    if (!sah) throw new Error('bukan keluaran ai/deteksi.py (perlu titik pohon dan poligon cakupan)');
    return g;
  }

  $('unggah-pohon').onchange = async (e) => {
    const berkas = e.target.files[0];
    if (!berkas) return;
    try {
      pakaiDeteksi(periksaDeteksi(JSON.parse(await berkas.text())), { berkas: berkas.name });
      $('pesan').textContent = `${berkas.name}: hasil deteksi dimuat.`;
    } catch (err) {
      $('pesan').textContent = 'Berkas ditolak: ' + err.message;
    }
    e.target.value = '';
  };

  $('contoh-pohon').onclick = () => {
    $('pesan').textContent = 'Titik pohon contoh bersifat REKAAN, bukan keluaran model AI.';
    pakaiDeteksi(window.DATA_CONTOH.deteksi, { rekaan: true });
  };

  $('contoh').onclick = () => pakaiSumber(window.DATA_CONTOH);
  $('pelalawan').onclick = () => pakaiSumber(window.DATA_PELALAWAN);

  pakaiSumber(window.DATA_PELALAWAN);
})();
