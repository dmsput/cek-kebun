// Aturan status petak. Tidak menyentuh tampilan, supaya bisa diuji terpisah (lihat uji.html).
(function (root) {
  const ATURAN = {
    batasTahunDeforestasi: 2020, // kehilangan tutupan SETELAH tahun ini ditandai merah
    toleransiHa: 0.02,           // selisih kecil akibat galat GPS
    selisihLuasMaks: 0.10,       // 10% antara luas peta dan luas di surat
    umurPeremajaan: 25,
    tahunIni: 2026
  };

  const hektare = (f) => (f ? turf.area(f) / 10000 : 0);
  const irisanHa = (a, b) => hektare(turf.intersect(a, b));

  // sumberAcuan: objek acuan, atau fungsi (petak) => acuan untuk lokasi petak itu
  function nilaiPetak(petak, semuaPetak, sumberAcuan) {
    const acuan = typeof sumberAcuan === 'function' ? sumberAcuan(petak) : sumberAcuan;
    const p = petak.properties || {};
    const merah = [], kuning = [], catatan = [], tindakan = [];
    const stdb = String(p.stdb || '').trim().toLowerCase();
    const bukti = String(p.bukti_lahan || '').trim();
    const luasSurat = Number(p.luas_dokumen_ha);
    const tahunDokumen = Number(p.tahun_tanam);
    const tahunTanam = tahunDokumen || acuan.tahunTanam;

    // Kelengkapan dokumen
    if (!bukti || bukti.toLowerCase() === 'belum ada') {
      kuning.push('Bukti lahan belum ada');
      tindakan.push('Lengkapi bukti penguasaan lahan (SHM, SKT, atau lainnya)');
    }
    if (stdb !== 'ada') {
      kuning.push(stdb === 'proses' ? 'STDB masih diproses' : 'STDB belum ada');
      tindakan.push(stdb === 'proses' ? 'Pantau penerbitan STDB' : 'Ajukan STDB ke dinas perkebunan');
    }

    // Geometri
    const geometriRusak = turf.kinks(petak).features.length > 0;
    let luasHa = null;
    if (geometriRusak) {
      kuning.push('Batas petak memotong dirinya sendiri, tumpang susun belum bisa dihitung');
      tindakan.push('Rekam ulang batas petak');
    } else {
      luasHa = hektare(petak);

      if (!(luasSurat > 0)) {
        kuning.push('Luas menurut surat tidak tersedia');
      } else if (Math.abs(luasHa - luasSurat) / luasSurat > ATURAN.selisihLuasMaks) {
        kuning.push(`Luas peta ${luasHa.toFixed(2)} ha berbeda dari surat ${luasSurat.toFixed(2)} ha`);
        tindakan.push('Cocokkan batas lapangan dengan surat');
      }

      // Cakupan data acuan: data yang tidak ada tidak boleh dianggap aman
      const tercakup = acuan.cakupan.features.reduce((n, c) => n + irisanHa(petak, c), 0);
      if (luasHa - tercakup > ATURAN.toleransiHa) {
        kuning.push('Data acuan tidak tersedia untuk sebagian atau seluruh petak');
        tindakan.push('Cari peta acuan untuk lokasi ini');
      }

      // Kawasan hutan
      const haHutan = acuan.hutan.features.reduce((n, h) => n + irisanHa(petak, h), 0);
      if (haHutan > ATURAN.toleransiHa) {
        merah.push(`Bersinggungan dengan kawasan hutan (${haHutan.toFixed(2)} ha)`);
        tindakan.push('Cek status kawasan ke instansi kehutanan');
      } else if (haHutan > 0.0001) {
        kuning.push('Menyentuh tepi kawasan hutan, perlu dicek');
      }

      // Kehilangan tutupan pohon
      acuan.kehilangan.features.forEach((k) => {
        const ha = irisanHa(petak, k);
        if (ha <= ATURAN.toleransiHa) return;
        const th = k.properties.tahun;
        if (th > ATURAN.batasTahunDeforestasi) {
          merah.push(`Kehilangan tutupan pohon ${th} (${ha.toFixed(2)} ha)`);
          tindakan.push('Verifikasi: pembukaan hutan atau tanam ulang sawit?');
        } else {
          catatan.push(`Kehilangan tutupan pohon ${th}, sebelum batas ${ATURAN.batasTahunDeforestasi}`);
        }
      });

      // Tumpang tindih antarpetak
      semuaPetak.forEach((lain) => {
        if (lain === petak || turf.kinks(lain).features.length) return;
        const ha = irisanHa(petak, lain);
        if (ha > ATURAN.toleransiHa) {
          kuning.push(`Tumpang tindih dengan ${lain.properties.id} (${ha.toFixed(2)} ha)`);
          tindakan.push('Sepakati batas dengan pemilik petak sebelah');
        }
      });
    }

    let umur = null, peremajaan = false;
    if (tahunTanam >= 1950 && tahunTanam <= ATURAN.tahunIni) {
      umur = ATURAN.tahunIni - tahunTanam;
      if (!tahunDokumen) {
        catatan.push(`Tahun tanam ${tahunTanam} perkiraan dari peta, bukan dari dokumen`);
        tindakan.push('Catat tahun tanam');
      }
      peremajaan = umur >= ATURAN.umurPeremajaan;
      if (peremajaan) catatan.push(`Umur tanaman ${umur} tahun, calon peremajaan`);
    } else {
      catatan.push('Tahun tanam belum diketahui');
      tindakan.push('Catat tahun tanam');
    }

    const status = merah.length ? 'merah' : kuning.length ? 'kuning' : 'hijau';
    return {
      status, luasHa, umur, peremajaan,
      alasan: merah.concat(kuning),
      catatan,
      tindakan: [...new Set(tindakan)]
    };
  }

  function nilaiSemua(petak, acuan) {
    return petak.features.map((f) => ({ fitur: f, hasil: nilaiPetak(f, petak.features, acuan) }));
  }

  root.CekKebun = { ATURAN, nilaiSemua };
})(window);
