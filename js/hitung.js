/**
 * hitung.js — semua perhitungan: periode tutup buku, porsi, piutang, saringan, dan format angka. Tanpa akses layar atau server.
 */
'use strict';
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var Hitung = {
  rp: function (n) { return 'Rp ' + Hitung.angka(n); },
  angka: function (n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  ringkas: function (n) { return n >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n); },
  /** Hari ini menurut WIB, apa pun zona waktu perangkatnya. */
  hariIni: function () { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); },
  tgl: function (s, panjang) { if (!s) return ''; var a = String(s).slice(0, 10).split('-'); return +a[2] + ' ' + (panjang ? BULAN : BLN)[a[1] - 1] + ' ' + a[0]; },
  jam: function (s) { return Hitung.tgl(s) + (String(s).length > 10 ? ', ' + String(s).slice(11, 16).replace(':', '.') : ''); },
  selisih: function (a, b) { return Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000); },
  /** Periode tutup buku: tanggal 26 ke atas masuk bulan berikutnya. */
  periode: function (tgl) { var y = +tgl.slice(0, 4), m = +tgl.slice(5, 7); if (+tgl.slice(8, 10) >= 26 && ++m > 12) { m = 1; y++; } return y + '-' + ('0' + m).slice(-2); },
  rentang: function (p) { var y = +p.slice(0, 4), m = +p.slice(5, 7), yy = m === 1 ? y - 1 : y, mm = m === 1 ? 12 : m - 1; return { dari: yy + '-' + ('0' + mm).slice(-2) + '-26', sampai: p + '-25' }; },
  namaPeriode: function (p) { return BULAN[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4); },
  tglRentang: function (r) { var a = r.dari.split('-'), b = r.sampai.split('-'); return +a[2] + ' ' + BULAN[a[1] - 1] + (a[0] === b[0] ? '' : ' ' + a[0]) + ' sampai ' + Hitung.tgl(r.sampai, true); },
  jumlah: function (daftar, k) { return daftar.reduce(function (n, t) { return n + (Number(t[k]) || 0); }, 0); },
  bayar: function (t) { return t.batal ? 'batal' : !t.lunas ? 'belum' : t.terima ? 'terima' : 'tunggu'; },

  /** Menyusun data mentah dari server menjadi indeks yang siap dipakai semua layar. */
  siapkan: function (isi, saya) {
    var d = { peran: saya.peran, saya: saya, setelan: isi.setelan, perusahaan: isi.perusahaan, konsep: isi.konsep, invoice: isi.invoice.slice().reverse(), nomorQ: isi.nomorQ, dokTrx: {}, dokBayar: {}, trxId: {}, invId: {} };
    var resmi = {}; isi.perusahaan.forEach(function (p) { resmi[p.id] = p.nama; });
    isi.invoice.forEach(function (v) { d.invId[v.id] = v; });
    d.semua = isi.trx.map(function (t) {
      t = Object.assign({}, t); t.namaT = resmi[t.idT] || t.tenant; t.namaC = resmi[t.idC] || t.customer; t.per = Hitung.periode(t.tgl); t.st = Hitung.bayar(t);
      t.noInv = t.inv && d.invId[t.inv] ? d.invId[t.inv].no : ''; t.cari = (t.id + ' ' + t.namaT + ' ' + t.tenant + ' ' + t.namaC + ' ' + t.customer + ' ' + t.noInv).toLowerCase();
      d.trxId[t.id] = t; return t;
    }).sort(function (a, b) { return a.tgl < b.tgl ? 1 : a.tgl > b.tgl ? -1 : a.id < b.id ? 1 : -1; });
    d.trx = d.semua.filter(function (t) { return !t.batal; });                       // yang ikut dihitung
    isi.dok.forEach(function (x) { var m = x.trx ? d.dokTrx : d.dokBayar, k = x.trx || x.bayar; (m[k] = m[k] || []).push(x); });
    // tanggapan Eco Lab menempel pada draft yang aktif; statusnya ditampilkan sebagai tahap tersendiri
    d.semua.forEach(function (t) {
      t.draft = (d.dokTrx[t.id] || []).filter(function (x) { return x.jenis === 'Draft LHU' && x.aktif; }).pop() || null; t.tanggap = t.draft && t.draft.tanggap || null;
      var ttd = (d.dokTrx[t.id] || []).filter(function (x) { return x.jenis === 'LHU ber-ttd'; }), siap = ttd.filter(function (x) { return x.aktif && !x.kirim; }).pop();
      t.terkirim = ttd.some(function (x) { return x.kirim; }); t.lhu = ttd.filter(function (x) { return x.aktif && x.kirim; }).pop() || null;
      if (!t.terkirim && t.tanggap && !t.tanggap.setuju) t.dok = 'Perlu revisi';                 // juga bila LHU ber-ttd sudah terlanjur diunggah
      else if (t.dok === 'Draft LHU' && t.tanggap) t.dok = 'Draft disetujui';
      var q = t.lhu && t.lhu.tanggap; if (q && !q.setuju && (!siap || q.pada > siap.pada)) t.dok = 'LHU perlu revisi';
      t.tertahan = !!siap; t.revisi = t.dok === 'Perlu revisi' ? t.draft : t.dok === 'LHU perlu revisi' ? t.lhu : null;
      t.bisaTanggap = t.batal ? null : t.terkirim ? t.lhu : t.draft;
    });
    var kini = Hitung.periode(Hitung.hariIni()), ada = {}; ada[kini] = 1; d.semua.forEach(function (t) { ada[t.per] = 1; });
    d.periode = Object.keys(ada).sort().reverse(); d.periodeKini = kini;
    return d;
  },
  /** Porsi yang relevan untuk suatu peran: EKALAB 40%, Eco Lab 60%, Admin seluruhnya. */
  kolomPorsi: function (peran) { return peran === 'EKALAB' ? 'p1' : peran === 'ECOLAB' ? 'p2' : 'biaya'; },
  pisah: function (daftar) { var o = { terima: [], tunggu: [], belum: [] }; daftar.forEach(function (t) { if (o[t.st]) o[t.st].push(t); }); return o; },
  tren: function (d, n) {
    var p = [], y = +d.periodeKini.slice(0, 4), m = +d.periodeKini.slice(5, 7), terbaru = d.periode[0];
    if (terbaru > d.periodeKini) { y = +terbaru.slice(0, 4); m = +terbaru.slice(5, 7); }
    for (var i = 0; i < n; i++) { p.unshift(y + '-' + ('0' + m).slice(-2)); if (--m < 1) { m = 12; y--; } }
    var k = Hitung.kolomPorsi(d.peran);
    return p.map(function (x) { var t = d.trx.filter(function (q) { return q.per === x; }); return { per: x, n: t.length, lunas: Hitung.jumlah(t.filter(function (q) { return q.lunas; }), k), belum: Hitung.jumlah(t.filter(function (q) { return !q.lunas; }), k) }; });
  },
  /** Semua yang belum dibayar, tanpa batas bulan atau tahun; yang tertua di atas. */
  piutang: function (d) {
    var kini = Hitung.hariIni();
    return d.trx.filter(function (t) { return !t.lunas; }).map(function (t) {
      var v = t.inv ? d.invId[t.inv] : null;
      return { t: t, umur: Math.max(0, Hitung.selisih(t.tgl, kini)), inv: v && v.status !== 'Draft' ? v : null };
    }).sort(function (a, b) { return b.umur - a.umur || (a.t.id < b.t.id ? -1 : 1); });
  },
  UMUR: [['0 sampai 30 hari', 0, 30], ['31 sampai 60 hari', 31, 60], ['61 sampai 90 hari', 61, 90], ['Lebih dari 90 hari', 91, 1e9]],
  rekonsiliasi: function (d, r) {
    var isi = d.trx.filter(function (t) { var h = t.tgl.slice(0, 10); return h >= r.dari && h <= r.sampai; }).slice().reverse();
    var lalu = d.trx.filter(function (t) { return !t.lunas && t.tgl.slice(0, 10) < r.dari; }).slice().reverse(), belum = isi.filter(function (t) { return !t.lunas; }), J = Hitung.jumlah;
    return { isi: isi, belum: belum, lalu: lalu, total: J(isi, 'biaya'), p1: J(isi, 'p1'), p2: J(isi, 'p2'), sampel: J(isi, 'sampel'), belumP1: J(belum, 'p1'), lunasP1: J(isi, 'p1') - J(belum, 'p1'), laluP1: J(lalu, 'p1') };
  },
  nomorInvoice: function (q, tgl) { return 'Q' + q + '/inv-eka/' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][+tgl.slice(5, 7) - 1] + '/' + tgl.slice(0, 4); },
  namaBalik: function (n) { var m = /^\s*(PT|CV|UD)\b\.?\s*(.+)$/i.exec(n); return m ? m[2].trim() + ', ' + m[1].toUpperCase() : n; }
};
if (typeof module !== 'undefined') module.exports = Hitung;
