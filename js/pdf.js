/**
 * pdf.js — invoice (bentuk mengikuti formulir Frm-Fin_01b), lampiran rekap, dan rekap rekonsiliasi. Selalu A4 berlatar putih.
 */
'use strict';
window.PDF = (function () {
  var H = Hitung, TINTA = [16, 36, 43], RED = [76, 98, 106], HIJAU = [11, 122, 75], BIRU = [11, 95, 165];
  function dokumen() {
    var d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    d.addFileToVFS('n.ttf', HURUF_PDF.normal); d.addFont('n.ttf', 'C', 'normal'); d.addFileToVFS('b.ttf', HURUF_PDF.bold); d.addFont('b.ttf', 'C', 'bold');
    d.setFont('C'); d.setTextColor.apply(d, TINTA); return d;
  }
  function tulis(d, t, x, y, o) { o = o || {}; d.setFont('C', o.b ? 'bold' : 'normal'); d.setFontSize(o.u || 11); d.setTextColor.apply(d, o.w || TINTA); d.text(String(t), x, y, { align: o.r || 'left' }); }
  function pecah(d, t, l, u, b) { d.setFont('C', b ? 'bold' : 'normal'); d.setFontSize(u || 11); return d.splitTextToSize(String(t), l); }
  function garis(d, x1, y1, x2, y2, w) { d.setLineWidth(w || .2); d.setDrawColor(0, 0, 0); d.line(x1, y1, x2, y2); }
  function tipe(u) { return u.indexOf('data:image/png') === 0 ? 'PNG' : 'JPEG'; }

  /* ---------- halaman invoice */
  var K = { no: 10.2, ket: 18.9, qty: 96.5, frek: 113.8, harga: 131, jml: 165.4, akhir: 199.8 };
  function kopInvoice(d, o) {
    if (o.gambar.kop) d.addImage(o.gambar.kop, tipe(o.gambar.kop), 0, 0, 210, 297, 'kop', 'FAST');
    else { tulis(d, o.setelan.eka_nama, 10.2, 22, { b: 1, u: 16 }); tulis(d, 'INVOICE', 105, 40, { b: 1, u: 15, r: 'center' }); garis(d, 10.2, 45, 199.8, 45, .4); }
  }
  function pihak(d, s) {
    var baris = [['Nama Perusahaan', s.eka_nama, s.eco_nama], ['Alamat', s.eka_alamat, s.eco_alamat], ['No. Telepon', s.eka_telp || '---', s.eco_telp || '---']], y = 50.3;
    garis(d, 10.2, y, 199.8, y);
    baris.forEach(function (b) {
      var a = pecah(d, b[1], 62, 11), c = pecah(d, b[2], 80, 11), t = Math.max(a.length, c.length) * 4.6 + 1.3;
      tulis(d, b[0], 10.8, y + 3.9, { b: 1 }); tulis(d, ':', 43.5, y + 3.9, { b: 1 });
      a.forEach(function (x, i) { tulis(d, x, 48.3, y + 3.9 + i * 4.6); }); c.forEach(function (x, i) { tulis(d, x, 117.2, y + 3.9 + i * 4.6); });
      garis(d, 113.8, y, 113.8, y + t); y += t; garis(d, 10.2, y, 199.8, y);
    });
    return y;
  }
  function kepalaTabel(d, y) {
    garis(d, K.no, y, K.akhir, y, .45);
    [['No', (K.no + K.ket) / 2, 'center'], ['Description', K.ket + .8, 'left'], ['Qty', (K.qty + K.frek) / 2, 'center'], ['Freq', (K.frek + K.harga) / 2, 'center'], ['Unit Price', (K.harga + K.jml) / 2, 'center'], ['Amount', (K.jml + K.akhir) / 2, 'center']].forEach(function (k) { tulis(d, k[0], k[1], y + 3.8, { b: 1, r: k[2] }); });
    garis(d, K.no, y + 5.3, K.akhir, y + 5.3, .45); return y + 5.3;
  }
  function tegak(d, y1, y2) { [K.ket, K.qty, K.frek, K.harga, K.jml].forEach(function (x) { garis(d, x, y1, x, y2, x === K.ket || x === K.harga || x === K.jml ? .4 : .2); }); }
  function invoice(o) {
    var d = dokumen(), s = o.setelan, total = H.jumlah(o.trx, 'p1'), T = 5.27, hal = 1;
    kopInvoice(d, o);
    var y = pihak(d, s) + 8.2;
    tulis(d, 'Penagihan pembayaran untuk pekerjaan', 10.8, y);
    [['No. Invoice', o.no], ['Tanggal', ('0' + H.tgl(o.tanggal, true)).replace(/^0(\d\d)/, '$1')]].forEach(function (b, i) { var yy = y + 5.2 * (i + 1); tulis(d, b[0], 10.8, yy); tulis(d, ':', 43.5, yy); tulis(d, b[1], 45.7, yy); });
    y = kepalaTabel(d, y + 18.4); var atas = y - 5.3;
    var n = Math.max(o.trx.length, 9);
    for (var i = 0; i < n; i++) {
      var t = o.trx[i], batas = i < o.trx.length - 1 || !t ? 235 : 190;                     // baris terakhir harus menyisakan ruang untuk total dan tanda tangan
      if (!t && y > 160) break;
      if (y + T > batas) { tegak(d, atas, y); d.addPage(); hal++; kopInvoice(d, o); tulis(d, 'Invoice ' + o.no + ', lanjutan', 10.8, 52); y = kepalaTabel(d, 57); atas = y - 5.3; }
      if (t) {
        var nama = pecah(d, t.id + ' ' + H.namaBalik(t.namaT), K.qty - K.ket - 2, 11); if (nama.length > 1) nama[0] = nama[0].replace(/.{2}$/, '…').replace('…', '...');
        tulis(d, i + 1, (K.no + K.ket) / 2, y + 3.8, { r: 'center' }); tulis(d, nama[0], K.ket + .8, y + 3.8);
        tulis(d, 1, (K.qty + K.frek) / 2, y + 3.8, { r: 'center' }); tulis(d, 1, (K.frek + K.harga) / 2, y + 3.8, { r: 'center' });
        [[K.harga, K.jml], [K.jml, K.akhir]].forEach(function (k) { tulis(d, 'Rp', k[0] + .8, y + 3.8); tulis(d, H.angka(t.p1), k[1] - 3.4, y + 3.8, { r: 'right' }); });
      }
      y += T; garis(d, K.no, y, K.akhir, y);
    }
    tegak(d, atas, y);
    [['Sub Total', total], ['Tax', 0], ['Grand Total', total]].forEach(function (b, k) { tulis(d, b[0], K.jml - 3.4, y + 3.8, { b: 1, r: 'right' }); tulis(d, 'Rp', K.jml + .8, y + 3.8, { b: 1 }); tulis(d, H.angka(b[1]), K.akhir - 3.4, y + 3.8, { b: 1, r: 'right' }); garis(d, K.jml, y, K.jml, y + T, .4); y += T; garis(d, K.no, y, K.akhir, y, k === 2 ? .45 : .2); });
    y += 8;
    tulis(d, 'Pembayaran dapat dilakukan melalui', 13.5, y);
    [['Transfer bank ', s.bank_nama], ['No. Rekening : ', s.bank_rekening], ['a/n ', s.bank_pemilik]].forEach(function (b, k) { var yy = y + 5.2 * (k + 1); tulis(d, b[0], 13.5, yy); var l = d.getTextWidth(b[0]); tulis(d, b[1], 13.5 + l, yy, { b: 1 }); });
    var x = 182.6, yt = Math.max(y + 21, 195);
    tulis(d, 'Hormat kami,', x, yt, { r: 'center' });
    if (o.gambar.ttd && !o.contoh) { var p = d.getImageProperties(o.gambar.ttd), l = 57, tt = Math.min(30, l * p.height / p.width); l = tt * p.width / p.height; d.addImage(o.gambar.ttd, tipe(o.gambar.ttd), x - 32, yt - 2, l, tt, 'ttd', 'FAST'); }
    tulis(d, s.ttd_nama, x, yt + 21, { b: 1, r: 'center' }); garis(d, 165.4, yt + 22.6, 199.8, yt + 22.6); tulis(d, s.ttd_jabatan, x, yt + 26.5, { r: 'center' });
    lampiran(d, o, total);
    if (o.contoh) for (var h = 1; h <= d.getNumberOfPages(); h++) { d.setPage(h); d.setTextColor(200, 205, 205); d.setFont('C', 'bold'); d.setFontSize(54); d.text('PRATINJAU', 105, h === 1 ? 262 : 265, { align: 'center' }); }
    return d.output('blob');
  }

  /* ---------- tabel rekap, dipakai lampiran invoice dan rekonsiliasi */
  var TEPI = 14, LEBAR = 182;
  function kopRekap(d, s) {
    tulis(d, s.eka_nama, TEPI, 20, { b: 1, u: 15 }); tulis(d, s.eka_alamat, TEPI, 25.5, { u: 10.5, w: RED }); if (s.eka_telp) tulis(d, s.eka_telp, TEPI, 30.2, { u: 10.5, w: RED });
    d.setDrawColor.apply(d, HIJAU); d.setLineWidth(.8); d.line(TEPI, 34.5, TEPI + LEBAR, 34.5);
  }
  function tabel(d, y, kolom, baris, total) {
    var x = TEPI; kolom.forEach(function (k) { k.x = x; x += k.l; });
    function kep() { d.setFillColor.apply(d, BIRU); d.rect(TEPI, y, LEBAR, 7.6, 'F'); kolom.forEach(function (k) { tulis(d, k.j, k.r ? k.x + k.l - 2 : k.x + 2, y + 5, { b: 1, u: 9.5, w: [255, 255, 255], r: k.r ? 'right' : 'left' }); }); y += 7.6; }
    kep();
    baris.forEach(function (b) {
      var isi = kolom.map(function (k, i) { return pecah(d, b[i], k.l - 3, 10); }), t = Math.max.apply(null, isi.map(function (z) { return z.length; })) * 4.2 + 3.4;
      if (y + t > 275) { d.addPage(); y = 18; kep(); }
      isi.forEach(function (z, i) { var k = kolom[i]; z.forEach(function (q, n) { tulis(d, q, k.r ? k.x + k.l - 2 : k.x + 2, y + 4.7 + n * 4.2, { u: 10, b: k.b, r: k.r ? 'right' : 'left' }); }); });
      y += t; d.setDrawColor(201, 214, 217); d.setLineWidth(.2); d.line(TEPI, y, TEPI + LEBAR, y);
    });
    if (y + 9 > 275) { d.addPage(); y = 18; }
    d.setFillColor(233, 245, 239); d.rect(TEPI, y, LEBAR, 8, 'F');
    total.forEach(function (v, i) { if (v !== '') tulis(d, v, kolom[i].r ? kolom[i].x + kolom[i].l - 2 : kolom[i].x + 2, y + 5.3, { b: 1, u: 10, r: kolom[i].r ? 'right' : 'left' }); });
    return y + 8;
  }
  function lampiran(d, o, total) {
    var awal = d.getNumberOfPages(); d.addPage(); kopRekap(d, o.setelan);
    tulis(d, 'Lampiran rekapitulasi', TEPI, 46, { b: 1, u: 20 }); tulis(d, 'Invoice ' + o.no + ', ' + H.tgl(o.tanggal, true), TEPI, 53); tulis(d, 'Ditagihkan kepada ' + o.setelan.eco_nama, TEPI, 58.2);
    var a = o.trx, p = a[0].persen, sama = a.every(function (t) { return t.persen === p; });
    var y = tabel(d, 65, [{ j: 'ID transaksi', l: 32, b: 1 }, { j: 'Tanggal', l: 21 }, { j: 'Tenant', l: 41 }, { j: 'Sampel', l: 16, r: 1 }, { j: 'Biaya (Rp)', l: 24, r: 1 }, { j: 'EKALAB' + (sama ? ' ' + p + '%' : ''), l: 24, r: 1, b: 1 }, { j: 'Eco Lab' + (sama ? ' ' + (100 - p) + '%' : ''), l: 24, r: 1 }],
      a.map(function (t) { return [t.id, t.tgl.slice(8, 10) + '/' + t.tgl.slice(5, 7) + '/' + t.tgl.slice(0, 4), t.namaT, H.angka(t.sampel), H.angka(t.biaya), H.angka(t.p1), H.angka(t.p2)]; }),
      ['Total', '', '', H.angka(H.jumlah(a, 'sampel')), H.angka(H.jumlah(a, 'biaya')), H.angka(total), H.angka(H.jumlah(a, 'p2'))]);
    if (y > 235) { d.addPage(); y = 14; }
    y += 8; d.setFillColor.apply(d, HIJAU); d.rect(TEPI + LEBAR - 82, y, 82, 25, 'F'); var x = TEPI + LEBAR - 76, P = [255, 255, 255];
    tulis(d, 'Jumlah yang ditagihkan', x, y + 7, { w: P }); tulis(d, H.rp(total), x, y + 15.5, { b: 1, u: 21, w: P }); tulis(d, 'Sama dengan Grand Total invoice', x, y + 21, { u: 10, w: P });
    kaki(d, awal + 1, 'Lampiran ' + o.no);
  }
  function kaki(d, dari, teks) { var n = d.getNumberOfPages(); for (var i = dari; i <= n; i++) { d.setPage(i); tulis(d, teks, TEPI, 287, { u: 9.5, w: RED }); tulis(d, 'Halaman ' + i + ' dari ' + n, TEPI + LEBAR, 287, { u: 9.5, w: RED, r: 'right' }); } }

  function rekap(o) {
    var d = dokumen(), x = o.data; kopRekap(d, o.setelan);
    tulis(d, 'Rekonsiliasi ' + o.judul, TEPI, 46, { b: 1, u: 20 }); tulis(d, 'Kerjasama ' + o.setelan.eka_nama + ' dan ' + o.setelan.eco_nama, TEPI, 53); tulis(d, 'Periode ' + o.rentang, TEPI, 58.2);
    var y = 65, l = (LEBAR - 6) / 2;
    [[TEPI, [228, 239, 249], 'Belum dibayar ke EKALAB, periode ini', x.belumP1, x.belum.length + ' dari ' + x.isi.length + ' transaksi'], [TEPI + l + 6, [252, 239, 226], 'Piutang periode sebelumnya', x.laluP1, x.lalu.length + ' transaksi']].forEach(function (k) { d.setFillColor.apply(d, k[1]); d.rect(k[0], y, l, 24, 'F'); tulis(d, k[2], k[0] + 5, y + 6.6, { u: 10.5 }); tulis(d, H.rp(k[3]), k[0] + 5, y + 14.6, { b: 1, u: 18 }); tulis(d, k[4], k[0] + 5, y + 20.2, { u: 10, w: RED }); });
    y += 31; tulis(d, 'Total sampai periode ini', TEPI, y); tulis(d, H.rp(x.belumP1 + x.laluP1), TEPI + LEBAR, y, { b: 1, u: 13, r: 'right' }); y += 8;
    function bagian(judul, a) {
      if (y > 250) { d.addPage(); y = 18; }
      tulis(d, judul, TEPI, y + 2, { b: 1, u: 13 });
      y = tabel(d, y + 5, [{ j: 'ID transaksi', l: 31, b: 1 }, { j: 'Tanggal', l: 22 }, { j: 'Tenant', l: 35 }, { j: 'Biaya (Rp)', l: 21, r: 1 }, { j: 'EKALAB', l: 20, r: 1, b: 1 }, { j: 'Eco Lab', l: 20, r: 1 }, { j: 'Invoice', l: 14 }, { j: 'Status', l: 19 }],
        a.map(function (t) { return [t.id, t.tgl.slice(8, 10) + '/' + t.tgl.slice(5, 7) + '/' + t.tgl.slice(0, 4), t.namaT, H.angka(t.biaya), H.angka(t.p1), H.angka(t.p2), t.noInv ? t.noInv.split('/')[0] : '-', { belum: 'Belum', tunggu: 'Menunggu', terima: 'Diterima' }[t.st]]; }),
        ['Total', '', a.length + ' transaksi', H.angka(H.jumlah(a, 'biaya')), H.angka(H.jumlah(a, 'p1')), H.angka(H.jumlah(a, 'p2')), '', '']) + 10;
    }
    if (x.isi.length) bagian('Transaksi periode ini', x.isi);
    if (x.lalu.length) bagian('Piutang periode sebelumnya', x.lalu);
    kaki(d, 1, 'Dicetak ' + H.tgl(H.hariIni(), true) + ' dari aplikasi EKALAB - Wahana Eco Lab');
    return d.output('blob');
  }
  return { invoice: invoice, rekap: rekap };
})();
