(function () {
  const WARNA = { hijau: '#22c55e', kuning: '#facc15', merah: '#ef4444' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, teks, kelas) => {
    const e = document.createElement(tag);
    if (teks !== undefined) e.textContent = teks; // textContent: isi berkas unggahan tidak dijalankan sebagai HTML
    if (kelas) e.className = kelas;
    return e;
  };

  const sempit = window.matchMedia('(max-width: 700px)').matches;
  const peta = L.map('peta', { zoomControl: false, attributionControl: true });
  peta.attributionControl.setPrefix(false);
  peta.attributionControl.addAttribution('Acuan: Satu Peta BIG · Hansen/UMD dan Descals (CC BY 4.0) · geoBoundaries (CC BY 3.0 IGO)');
  // Di perdesaan citra Esri hanya sampai tingkat 18; di atasnya server mengirim gambar "Map data not yet available".
  // maxNativeZoom membuat Leaflet memperbesar ubin tingkat 18, bukan meminta ubin yang tidak ada.
  const esri = (layanan, opsi) => L.tileLayer(
    `https://server.arcgisonline.com/ArcGIS/rest/services/${layanan}/MapServer/tile/{z}/{y}/{x}`,
    { maxZoom: 19, maxNativeZoom: 18, ...opsi });
  const satelit = esri('World_Imagery', { attribution: 'Citra © Esri, Maxar, Earthstar Geographics' }).addTo(peta);
  const namaTempat = L.layerGroup([esri('Reference/World_Transportation'), esri('Reference/World_Boundaries_and_Places')]).addTo(peta);
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 });
  let sumber = window.DATA_PELALAWAN, antrean = 0;

  const lapisCakupan = L.geoJSON(null, { style: { color: '#fff', weight: 1.5, dashArray: '6 4', fill: false }, interactive: false }).addTo(peta);
  const lapisHutan = L.geoJSON(null, { style: { color: '#2ee6c5', weight: 1.5, fillOpacity: 0.3 }, interactive: false }).addTo(peta);
  // Pane sendiri di bawah petak: kanvasnya tidak menghalangi klik
  peta.createPane('acuan').style.zIndex = 350;
  const kanvasAcuan = L.canvas({ pane: 'acuan' });
  const lapisKehilangan = (saring, warna) => L.geoJSON(null, {
    renderer: kanvasAcuan, filter: (f) => saring(f.properties.tahun), interactive: false,
    style: (f) => ({ color: warna, stroke: !f.properties.ubin, weight: 2, dashArray: '3 3', fillOpacity: f.properties.ubin ? 0.45 : 0.3 })
  });
  const batas = CekKebun.ATURAN.batasTahunDeforestasi;
  const hilangBaru = lapisKehilangan((t) => t > batas, '#e040fb').addTo(peta);
  // Kehilangan lama menutupi hampir seluruh citra, jadi mati sampai dinyalakan lewat pilihan lapisan
  const hilangLama = lapisKehilangan((t) => t <= batas, '#ffa000');
  const lapisPetak = L.featureGroup().addTo(peta);
  const lapisPohon = L.layerGroup().addTo(peta);

  L.control.layers({ 'Citra satelit': satelit, 'OpenStreetMap': osm, 'Tanpa peta dasar': L.layerGroup() }, {
    'Nama tempat dan jalan': namaTempat, 'Petak': lapisPetak, 'Pohon': lapisPohon, 'Kawasan hutan': lapisHutan,
    [`Kehilangan tutupan setelah ${batas}`]: hilangBaru, [`Kehilangan tutupan sampai ${batas}`]: hilangLama,
    'Cakupan data acuan': lapisCakupan
  }, { position: sempit ? 'bottomright' : 'topright' }).addTo(peta);
  if (!sempit) L.control.zoom({ position: 'bottomright' }).addTo(peta);
  L.control.scale({ position: 'bottomleft', imperial: false }).addTo(peta);

  const legenda = L.control({ position: 'bottomright' });
  legenda.onAdd = () => {
    const kotak = el('div', undefined, 'tombol-legenda');
    kotak.append(el('b', 'Legenda'));
    [['border:3px solid ' + WARNA.hijau, 'Petak hijau'], ['border:3px solid ' + WARNA.kuning, 'Petak kuning'],
      ['border:3px solid ' + WARNA.merah, 'Petak merah'], ['background:#2ee6c5', 'Kawasan hutan'],
      ['background:#e040fb', `Kehilangan tutupan setelah ${batas}`], ['background:#ffa000', `Sampai ${batas} (mati bawaan)`],
      ['border:1px dashed #555', 'Batas data acuan']].forEach(([gaya, teks]) => {
      const baris = el('div'), tanda = el('i');
      tanda.style.cssText = gaya;
      baris.append(tanda, teks);
      kotak.append(baris);
    });
    return kotak;
  };
  legenda.addTo(peta);

  // Ruang peta yang tidak tertutup panel
  const tepi = () => ({ paddingTopLeft: sempit ? [20, window.innerHeight * 0.58] : [380, 30], paddingBottomRight: [30, 30] });

  function tampilDaftar() {
    $('rincian').hidden = true;
    $('tampil-daftar').hidden = false;
  }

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
    [[lapisCakupan, tampilan.cakupan], [lapisHutan, tampilan.hutan], [hilangBaru, tampilan.kehilangan], [hilangLama, tampilan.kehilangan]]
      .forEach(([lapis, data]) => lapis.clearLayers().addData(data));
    saringan = null;
    terpilih = null;
    hitungUlang();
    tampilDaftar();
    gambar();
    peta.fitBounds(lapisPetak.getBounds(), tepi());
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
      L.geoJSON(r.fitur, { style: { color: '#fff', weight: r === terpilih ? 9 : 5, fill: false }, interactive: false }).addTo(lapisPetak);
      L.geoJSON(r.fitur, { style: { color: WARNA[h.status], weight: r === terpilih ? 5 : 3, fillOpacity: 0.3 } })
        .bindTooltip(el('span', String(id)), { permanent: true, direction: 'top', offset: [0, -14], className: 'nama-petak' })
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
    peta.fitBounds(L.geoJSON(r.fitur).getBounds(), { ...tepi(), maxZoom: 17 });
    const p = r.fitur.properties, h = r.hasil, kotak = $('rincian');
    const kembali = el('button', '← Semua petak', 'kembali');
    kembali.onclick = () => { terpilih = null; gambar(); tampilDaftar(); };
    kotak.replaceChildren(kembali, el('h2', `${p.id} · ${p.nama || 'tanpa nama'}`), el('span', h.status, 'label ' + h.status));
    const daftar = (judul, isi) => {
      if (!isi.length) return;
      const ul = el('ul');
      isi.forEach((t) => ul.append(el('li', t)));
      kotak.append(el('h3', judul), ul);
    };
    daftar('Alasan status', h.alasan.length ? h.alasan : ['Tidak ada temuan pada data yang diperiksa']);
    daftar('Catatan', Laporan.ringkas(h.catatan));
    daftar('Hitung pohon', !deteksi ? ['Belum ada hasil deteksi'] : !r.pohon ? ['Petak tidak tercakup citra atau batasnya rusak'] : [
      `${r.pohon.hidup} pohon hidup, ${r.pohon.mati} mati`,
      `Kerapatan ${r.pohon.kerapatan.toFixed(0)} pohon/ha` + (r.pohon.jarang ? ` (di bawah ${HitungPohon.KERAPATAN_MINIMUM}, cek titik kosong)` : '')
    ]);
    daftar('Tindak lanjut', h.tindakan);
    const cetak = el('button', 'Cetak laporan', 'btn cetak');
    cetak.onclick = async () => {
      cetak.disabled = true;
      cetak.textContent = 'Menyiapkan citra...';
      await Laporan.cetak({ r, semua: hasil, tampilan: tampilanAktif, contoh: sumber === window.DATA_CONTOH,
        berkas: berkasPetak, deteksi: deteksi && asalDeteksi });
      cetak.disabled = false;
      cetak.textContent = 'Cetak laporan';
    };
    kotak.append(cetak);
    $('tampil-daftar').hidden = true;
    kotak.hidden = false;
    kotak.scrollTop = 0;
    $('panel').classList.remove('terlipat');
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

  $('lipat').onclick = () => {
    const terlipat = $('panel').classList.toggle('terlipat');
    $('lipat').textContent = terlipat ? '+' : '–';
    $('lipat').setAttribute('aria-expanded', String(!terlipat));
    $('lipat').setAttribute('aria-label', terlipat ? 'Tampilkan panel' : 'Sembunyikan panel');
  };

  $('contoh').onclick = () => pakaiSumber(window.DATA_CONTOH);
  $('pelalawan').onclick = () => pakaiSumber(window.DATA_PELALAWAN);

  pakaiSumber(window.DATA_PELALAWAN);
})();
