/**
 * layar.js — kerangka aplikasi dan layar kerja sehari-hari. Setiap layar: { judul, peran?, gambar(arg) → html, sesudah?, jaga? }.
 */
'use strict';
var H = Hitung, STATUS = { belum: ['belum', 'Belum dibayar'], tunggu: ['proses', 'Menunggu konfirmasi'], terima: ['lunas', 'Dana diterima'], batal: ['', 'Dibatalkan'] };
var TAHAP = { 'Menunggu LHU': '', 'Draft LHU': 'proses', 'Perlu revisi': 'belum', 'Draft disetujui': 'lunas', 'Siap dikirim': 'proses', 'LHU perlu revisi': 'belum', Final: 'lunas' };
function namaTahap(k) { return k === 'Draft LHU' ? 'Menunggu persetujuan draft' : k === 'Perlu revisi' ? 'Draft perlu revisi' : k; }
function perluRevisi() { return D.trx.filter(function (t) { return t.revisi; }); }
function menungguDraft() { return D.trx.filter(function (t) { return t.dok === 'Draft LHU' && t.draft; }); }
var ST_INV = { Draft: '', Terbit: 'belum', 'Menunggu konfirmasi': 'proses', Lunas: 'lunas', Dibatalkan: '' };
function stBayar(t) { var s = STATUS[t.st]; return h`<span class="st ${s[0]}">${s[1]}</span>`; }
function stDok(t) { return h`<span class="st ${TAHAP[t.dok] || ''}">${namaTahap(t.dok)}</span>`; }
function stInv(v) { return h`<span class="st ${ST_INV[v.status]}">${v.status === 'Terbit' ? 'Menunggu pembayaran' : v.status}</span>`; }
function admin() { return D.peran === 'ADMIN'; }
function pihak1() { return D.peran !== 'ECOLAB'; }
function pihak2() { return D.peran !== 'EKALAB'; }
function kosong(t) { return h`<div class="panel kosong">${t}</div>`; }
function opsi(daftar, nilai) { return daftar.map(function (x) { return h`<option value="${x[0]}" ${new Html(String(x[0]) === String(nilai) ? 'selected' : '')}>${x[1]}</option>`; }); }
function kepala(judul, kanan) { return h`<div class="kepala"><h1>${judul}</h1>${kanan && h`<div class="baris">${kanan}</div>`}</div>`; }
var RENDER_AWAL = 100;

/* ---------- kerangka */
var IKON = {
  dashboard: '<path d="M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z"/>', data: '<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>', pesanan: '<path d="M12 5v14M5 12h14"/>', unggah: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', lainnya: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
var Kerangka = {
  daftar: function () {
    var siap = pihak1() ? D.trx.filter(function (t) { return t.dok === 'Siap dikirim'; }).length : 0, inv = D.invoice.filter(function (v) { return v.status === (pihak1() ? 'Menunggu konfirmasi' : 'Terbit'); }).length;
    return [['dashboard', 'Dashboard'], ['data', 'Data Kerjasama'], pihak2() && ['pesanan', 'Input Pesanan'], ['unggah', 'Upload Dokumen'], pihak2() && ['draft', 'Persetujuan Draft', menungguDraft().length], pihak1() && ['revisi', 'Permintaan Revisi', perluRevisi().length], pihak1() && ['kirim', 'LHU Siap Dikirim', siap], ['invoice', 'Invoice', inv], ['piutang', 'Piutang'], ['rekonsiliasi', 'Rekonsiliasi'], admin() && ['audit', 'Audit Log'], admin() && ['master', 'Pengaturan']].filter(Boolean);
  },
  tautan: function (x, kini) { return h`<a href="#/${x[0]}" ${new Html(x[0] === kini ? 'aria-current="page"' : '')}><span>${x[1]}</span>${x[2] > 0 && h`<span class="lencana">${x[2]}</span>`}</a>`; },
  semua: function () {
    return h`<div class="atas"><b>EAELAB Pro</b><span class="mut">${D.saya.nama}</span></div><div class="rangka"><aside class="sisi"><div class="merek"><b>EAELAB Pro</b><span class="mut">Laboratorium Lingkungan</span></div><nav class="menu" id="menu" aria-label="Menu utama"></nav>${Kerangka.akun()}</aside><main class="utama"><div class="isi" id="isi"></div></main></div><nav class="bawah" id="bawah" aria-label="Menu cepat"></nav>`;
  },
  akun: function () { return h`<div class="akun"><div><div class="tebal">${D.saya.nama}</div><div class="mut">${{ ADMIN: 'Admin', EKALAB: 'EKALAB', ECOLAB: 'Wahana Eco Lab' }[D.peran]}</div></div>${pilihTema()}<div class="baris" style="gap:16px"><button class="tautan" type="button" data-klik="gantiSandi">Ganti sandi</button><button class="tautan" type="button" data-klik="keluar">Keluar</button></div></div>`; },
  menu: function (nama) {
    var kini = { transaksi: 'data', buatinvoice: 'invoice' }[nama] || nama, l = Kerangka.daftar(), hp = ['dashboard', 'data', pihak2() ? 'pesanan' : 'unggah', 'invoice'];
    pasang($('#menu'), l.map(function (x) { return Kerangka.tautan(x, kini); }));
    var lain = l.filter(function (x) { return hp.indexOf(x[0]) < 0; }), n = lain.reduce(function (s, x) { return s + (x[2] || 0); }, 0);
    pasang($('#bawah'), h`${hp.map(function (k) { var x = l.find(function (y) { return y[0] === k; }); return h`<a href="#/${k}" ${new Html(k === kini ? 'aria-current="page"' : '')}><svg viewBox="0 0 24 24" aria-hidden="true">${new Html(IKON[k])}</svg>${{ data: 'Data', pesanan: 'Pesanan', unggah: 'Upload' }[k] || x[1]}${x[2] > 0 && h`<span class="lencana">${x[2]}</span>`}</a>`; })}<button type="button" data-klik="lainnya"><svg viewBox="0 0 24 24" aria-hidden="true">${new Html(IKON.lainnya)}</svg>Lainnya${n > 0 && h`<span class="lencana">${n}</span>`}</button>`);
  }
};
KLIK.lainnya = function () { Dialog.buka(h`<nav class="menu" aria-label="Menu lainnya">${Kerangka.daftar().map(function (x) { return Kerangka.tautan(x, Rute.nama); })}</nav>${Kerangka.akun()}`); };
$('#dialog') && $('#dialog').addEventListener('click', function (e) { if (e.target === this || e.target.closest('.menu a')) Dialog.tutup(); });

/* ---------- dashboard */
Layar.dashboard = {
  judul: 'Dashboard',
  gambar: function () {
    var s = status('dashboard', { per: 'semua' }), k = H.kolomPorsi(D.peran), t = s.per === 'semua' ? D.trx : D.trx.filter(function (x) { return x.per === s.per; }), p = H.pisah(t), J = H.jumlah;
    var belumSemua = D.trx.filter(function (x) { return !x.lunas; }), eco = D.peran === 'ECOLAB', kb = 'p1', nama = s.per === 'semua' ? 'semua periode' : H.namaPeriode(s.per);
    var utama = eco ? ['Porsi Wahana Eco Lab, ' + nama, J(t, 'p2')] : D.peran === 'EKALAB' ? ['Porsi EKALAB sudah diterima, ' + nama, J(p.terima, 'p1')] : ['Total kerjasama, ' + nama, J(t, 'biaya')];
    var isi = eco ? [['Total kerjasama', J(t, 'biaya')], ['Sudah dibayar ke EKALAB', J(p.terima, kb)], ['Bukti bayar menunggu konfirmasi', J(p.tunggu, kb)]]
      : D.peran === 'EKALAB' ? [['Bukti bayar masuk, menunggu konfirmasi', J(p.tunggu, kb)], ['Belum dibayar', J(p.belum, kb)], ['Total porsi EKALAB', J(t, kb)]]
        : [['Porsi EKALAB', J(t, 'p1')], ['Porsi Wahana Eco Lab', J(t, 'p2')], ['Diterima EKALAB', J(p.terima, kb)], ['Menunggu konfirmasi', J(p.tunggu, kb)]];
    var tren = H.tren(D, window.innerWidth < 760 ? 6 : 12);
    return h`${kepala('Dashboard', h`<div class="f"><label class="sr" for="per">Periode</label><select id="per" data-change="dashPer">${opsi([['semua', 'Semua periode']].concat(D.periode.map(function (x) { return [x, H.namaPeriode(x)]; })), s.per)}</select></div>`)}
    <section class="sorot"><div class="kiri"><div class="judul">${utama[0]}</div><div class="besar">${H.rp(utama[1])}</div><div class="mut">${t.length} transaksi, ${H.angka(J(t, 'sampel'))} sampel</div><dl class="rincian" style="margin-top:14px">${isi.map(function (x) { return h`<div><dt>${x[0]}</dt><dd class="angka">${H.rp(x[1])}</dd></div>`; })}</dl></div>
    <div class="kananan ${belumSemua.length ? '' : 'aman'}"><div><div class="judul">${eco ? 'Belum dibayar ke EKALAB' : 'Porsi EKALAB belum dibayar'}</div><div class="sedang">${H.rp(J(belumSemua, 'p1'))}</div><div>${belumSemua.length ? belumSemua.length + ' transaksi dari semua periode' : 'Semua sudah dibayar'}</div></div>${belumSemua.length > 0 && h`<a class="tb" href="#/piutang">Lihat piutang</a>`}</div></section>
    ${Layar.dashboard.pekerjaan()}
    <div class="kolom2"><section class="panel bagian grafik">${grafik('g1', eco ? 'Porsi Eco Lab per periode' : D.peran === 'EKALAB' ? 'Porsi EKALAB per periode' : 'Nilai kerjasama per periode', tren, [['lunas', 'Sudah dibayar', 'var(--g1)'], ['belum', 'Belum dibayar', 'var(--g2)']], H.rp, H.ringkas)}</section>
    <section class="panel bagian grafik">${grafik('g2', 'Jumlah pekerjaan per periode', tren, [['n', 'Transaksi', 'var(--g3)']], function (n) { return n + ' transaksi'; }, String)}</section></div>
    <p class="mut">Periode berjalan dari tanggal 26 sampai tanggal 25 bulan berikutnya.</p>`;
  },
  pekerjaan: function () {
    var a = [], n = function (f) { return D.trx.filter(f).length; }, i = function (s) { return D.invoice.filter(function (v) { return v.status === s; }).length; };
    if (pihak1()) {
      a.push([n(function (t) { return t.dok === 'Menunggu LHU'; }), 'transaksi menunggu LHU', 'data', { dok: 'Menunggu LHU' }], [n(function (t) { return t.dok === 'Perlu revisi'; }), 'draft LHU diminta revisi oleh Eco Lab', 'revisi'], [n(function (t) { return t.dok === 'LHU perlu revisi'; }), 'LHU terkirim diminta revisi oleh Eco Lab', 'revisi'], [menungguDraft().length, 'draft LHU belum ditanggapi Eco Lab', 'data', { dok: 'Draft LHU' }], [n(function (t) { return t.dok === 'Draft disetujui'; }), 'draft sudah disetujui, siapkan LHU ber-ttd', 'data', { dok: 'Draft disetujui' }], [n(function (t) { return t.dok === 'Siap dikirim'; }), 'LHU siap dikirim ke Eco Lab', 'kirim'],
        [n(function (t) { return t.st === 'tunggu'; }), 'transaksi menunggu konfirmasi dana diterima', 'data', { bayar: 'tunggu' }], [n(function (t) { return !t.lunas && !t.inv; }), 'transaksi belum ditagih', 'buatinvoice'], [i('Draft'), 'draft invoice belum diterbitkan', 'invoice']);
    }
    if (pihak2()) a.push([!admin() && menungguDraft().length, 'draft LHU menunggu persetujuan Eco Lab', 'draft'], [i('Terbit'), 'invoice menunggu pembayaran', 'invoice'], [n(function (t) { return !(D.dokTrx[t.id] || []).some(function (d) { return d.jenis === 'LHUS'; }); }), 'transaksi belum punya LHUS', 'unggah'], [D.konsep.length, 'konsep pesanan belum dikirim', 'pesanan']);
    a = a.filter(function (x) { return x[0]; });
    return a.length > 0 && h`<section class="bagian"><h2>Perlu dikerjakan</h2><div class="tugas-daftar">${a.map(function (x) { return h`<a href="#/${x[2]}" data-klik="kerja:${x[2]}|${x[3] ? JSON.stringify(x[3]) : ''}"><span>${x[0]} ${x[1]}</span><span class="tebal" style="color:var(--blue)">Buka</span></a>`; })}</div></section>`;
  }
};
UBAH.dashPer = function (el) { status('dashboard').per = el.value; Aplikasi.gambar(); };
KLIK.kerja = function (a) { var i = a.indexOf('|'), s = a.slice(i + 1); if (s) HST.data = Object.assign({ q: '', dok: '', bayar: '', per: '' }, JSON.parse(s)); pergi(a.slice(0, i)); };

/** Grafik batang bertumpuk. Setiap batang dapat disentuh, disorot, atau dipilih dengan keyboard; angkanya tampil di bawah judul. */
function grafik(id, judul, data, seri, penuh, ringkas) {
  var W = 560, T = 210, bawah = 26, atas = 22, lebar = W / data.length, total = data.map(function (x) { return seri.reduce(function (n, s) { return n + x[s[0]]; }, 0); }), maks = Math.max.apply(null, total) || 1, y = function (v) { return (T - bawah - atas) * v / maks; }, puncak = total.indexOf(Math.max.apply(null, total));
  return h`<h2>${judul}</h2>${seri.length > 1 && h`<div class="legenda">${seri.map(function (s) { return h`<span><i style="background:${s[2]}"></i>${s[1]}</span>`; })}</div>`}
  <div class="info-grafik" id="${id}" aria-live="polite">${total.some(Boolean) ? 'Sentuh batang untuk melihat angkanya.' : 'Belum ada data.'}</div>
  <svg viewBox="0 0 ${W} ${T}" role="group" aria-label="${judul}"><line class="garis" x1="0" x2="${W}" y1="${T - bawah}" y2="${T - bawah}"/>${data.map(function (x, i) {
    var alas = T - bawah, l = Math.min(34, lebar * .62), kiri = i * lebar + (lebar - l) / 2, ket = H.namaPeriode(x.per) + ': ' + (seri.length > 1 ? seri.map(function (s) { return s[1].toLowerCase() + ' ' + penuh(x[s[0]]); }).join(', ') : penuh(x[seri[0][0]]));
    var b = seri.map(function (s, j) { var t = y(x[s[0]]); if (!t) return ''; var a = alas - t, akhir = !seri.slice(j + 1).some(function (q) { return x[q[0]]; }), r = akhir ? Math.min(4, t) : 0, dasar = alas; alas = a - 2; return h`<path fill="${s[2]}" d="M${kiri} ${dasar}V${a + r}q0 ${-r} ${r} ${-r}h${l - 2 * r}q${r} 0 ${r} ${r}V${dasar}z"/>`; });
    return h`<g tabindex="0" role="img" aria-label="${ket}" data-info="${id}">${b}<rect class="kena" x="${i * lebar + 1}" y="0" width="${lebar - 2}" height="${T - bawah}" fill="transparent"/>${total[i] > 0 && (i === puncak || i === data.length - 1) && h`<text class="nilai" x="${i * lebar + lebar / 2}" y="${alas - 5}" text-anchor="middle">${ringkas(total[i])}</text>`}<text x="${i * lebar + lebar / 2}" y="${T - 6}" text-anchor="middle">${BLN[+x.per.slice(5, 7) - 1]}</text></g>`;
  })}</svg>`;
}
['pointerover', 'focusin', 'click'].forEach(function (ev) { document.addEventListener(ev, function (e) { var g = e.target.closest && e.target.closest('g[data-info]'); if (g) $('#' + g.getAttribute('data-info')).textContent = g.getAttribute('aria-label'); }); });

/* ---------- data kerjasama */
function saringData(s) {
  var q = s.q.trim().toLowerCase().split(/\s+/).filter(String);
  return D.semua.filter(function (t) { return (!s.per || t.per === s.per) && (!s.dok || (t.dok === s.dok && !t.batal)) && (s.bayar ? t.st === s.bayar : true) && q.every(function (k) { return t.cari.indexOf(k) >= 0; }); });
}
function judulPorsi() { return D.peran === 'ADMIN' ? [['p1', 'EKALAB'], ['p2', 'Eco Lab']] : D.peran === 'EKALAB' ? [['p1', 'Porsi EKALAB']] : [['p2', 'Porsi Eco Lab']]; }
Layar.data = {
  judul: 'Data Kerjasama',
  gambar: function () {
    var s = status('data', { q: '', per: '', dok: '', bayar: '' });
    return h`${kepala('Data Kerjasama', pihak2() && h`<a class="tb hijau" href="#/pesanan">Input pesanan</a>`)}
    <div class="saring"><input id="cari" type="search" placeholder="Cari ID, tenant, atau nomor invoice" aria-label="Cari" value="${s.q}" data-input="dataQ">
    <select id="fper" aria-label="Periode" data-change="dataS">${opsi([['', 'Semua periode']].concat(D.periode.map(function (p) { return [p, H.namaPeriode(p)]; })), s.per)}</select>
    <select id="fdok" aria-label="Status dokumen" data-change="dataS">${opsi([['', 'Semua dokumen']].concat(Object.keys(TAHAP).filter(function (k) { return pihak1() || k !== 'Siap dikirim'; }).map(function (k) { return [k, namaTahap(k)]; })), s.dok)}</select>
    <select id="fbayar" aria-label="Status pembayaran" data-change="dataS">${opsi([['', 'Semua pembayaran']].concat(Object.keys(STATUS).map(function (k) { return [k, STATUS[k][1]]; })), s.bayar)}</select></div>
    <div id="hasil" class="bagian">${Layar.data.tabel()}</div>`;
  },
  tabel: function () {
    var s = status('data'), a = saringData(s), hidup = a.filter(function (t) { return !t.batal; }), por = judulPorsi(), batas = s.batas || RENDER_AWAL;
    if (!a.length) return kosong(D.semua.length ? 'Tidak ada transaksi yang cocok dengan saringan ini.' : 'Belum ada transaksi.');
    return h`<div class="bungkus kartu"><table><thead><tr><th>Transaksi</th><th>Tenant</th><th class="kanan">Sampel</th><th class="kanan">Biaya (Rp)</th>${por.map(function (p) { return h`<th class="kanan">${p[1]} (Rp)</th>`; })}<th>Dokumen</th><th>Pembayaran</th></tr></thead><tbody>${a.slice(0, batas).map(function (t) {
      return h`<tr data-klik="ke:transaksi/${t.id}" class="${t.batal ? 'mati' : ''}"><th scope="row"><a href="#/transaksi/${t.id}">${t.id}</a><div class="mut">${H.tgl(t.tgl)}</div></th><td data-l="Tenant"><span>${t.namaT}</span></td><td class="kanan angka" data-l="Sampel">${H.angka(t.sampel)}</td><td class="kanan angka" data-l="Biaya">${H.angka(t.biaya)}</td>${por.map(function (p) { return h`<td class="kanan angka tebal" data-l="${p[1]}">${H.angka(t[p[0]])}</td>`; })}<td data-l="Dokumen">${stDok(t)}</td><td data-l="Pembayaran">${stBayar(t)}</td></tr>`;
    })}</tbody><tfoot><tr><th scope="row">${hidup.length} transaksi</th><td class="hp-tidak"></td><td class="kanan angka" data-l="Sampel">${H.angka(H.jumlah(hidup, 'sampel'))}</td><td class="kanan angka" data-l="Biaya">${H.angka(H.jumlah(hidup, 'biaya'))}</td>${por.map(function (p) { return h`<td class="kanan angka" data-l="${p[1]}">${H.angka(H.jumlah(hidup, p[0]))}</td>`; })}<td class="hp-tidak"></td><td class="hp-tidak"></td></tr></tfoot></table></div>
    ${a.length > batas && h`<button class="tb" type="button" data-klik="lebih">Tampilkan ${Math.min(RENDER_AWAL, a.length - batas)} lagi dari ${a.length}</button>`}`;
  }
};
UBAH.dataQ = function (el) { var s = status('data'); s.q = el.value; s.batas = 0; pasang($('#hasil'), Layar.data.tabel()); };
UBAH.dataS = function (el) { var s = status('data'); s[el.id.slice(1)] = el.value; s.batas = 0; pasang($('#hasil'), Layar.data.tabel()); };
KLIK.lebih = function () { var s = status('data'); s.batas = (s.batas || RENDER_AWAL) + RENDER_AWAL; pasang($('#hasil'), Layar.data.tabel()); };
KLIK.ke = function (a) { pergi(a); };

/* ---------- detail transaksi */
var Riwayat = {};
Layar.transaksi = {
  judul: 'Detail Transaksi',
  gambar: function (id) {
    var t = D.trxId[id];
    if (!t) return h`${kepala('Transaksi tidak ditemukan')}<a class="tb" href="#/data">Kembali ke Data Kerjasama</a>`;
    var v = t.inv ? D.invId[t.inv] : null, boleh = pihak2() && !t.batal && !v && (admin() || !t.lunas), dok = (D.dokTrx[id] || []).filter(function (d) { return d.jenis !== 'Bukti tanggapan' || D.dokTrx[id].every(function (x) { return !x.tanggap || x.tanggap.bukti !== d.id || x.tanggap.setuju; }); }).reverse(), bukti = (D.dokBayar[t.bayar] || []).slice().reverse(), sama = t.bayar ? D.trx.filter(function (x) { return x.bayar === t.bayar; }) : [];
    return h`<a href="#/data" class="tebal">Kembali ke Data Kerjasama</a>${kepala(t.id, h`${t.batal ? stBayar(t) : h`${stDok(t)}${stBayar(t)}`}`)}
    ${t.batal && h`<p class="galat">Dibatalkan ${H.jam(t.batal.pada)} oleh ${t.batal.oleh}. Alasan: ${t.batal.alasan}</p>`}
    <div class="kolom2"><section class="panel bagian"><h2>Pesanan</h2><dl class="rincian">
      <div><dt>Tanggal</dt><dd>${H.jam(t.tgl)}</dd></div><div><dt>Periode tutup buku</dt><dd>${H.namaPeriode(t.per)}</dd></div><div><dt>Customer</dt><dd>${t.namaC}</dd></div><div><dt>Tenant</dt><dd>${t.namaT}</dd></div><div><dt>Jumlah sampel</dt><dd>${H.angka(t.sampel)}</dd></div>
      <div><dt>Biaya total</dt><dd class="angka">${H.rp(t.biaya)}</dd></div><div><dt>EKALAB ${t.persen}%</dt><dd class="angka">${H.rp(t.p1)}</dd></div><div><dt>Eco Lab ${100 - t.persen}%</dt><dd class="angka">${H.rp(t.p2)}</dd></div><div><dt>Diinput oleh</dt><dd>${t.oleh}</dd></div></dl>
      ${boleh && h`<div class="baris"><button class="tb" type="button" data-klik="edit:${id}">Edit</button><button class="tb merah" type="button" data-klik="batalTrx:${id}">Batalkan pesanan</button></div>`}
      ${pihak2() && !t.batal && !boleh && h`<p class="mut">${v ? 'Biaya terkunci karena sudah masuk invoice.' : 'Sudah dibayar, jadi tidak dapat diubah.'}</p>`}</section>
    <div class="bagian" style="gap:22px"><section class="panel bagian"><h2>Dokumen</h2>${dok.length ? h`<ul class="lini">${dok.map(function (d) { return Layar.transaksi.berkas(d); })}</ul>` : h`<p class="mut">Belum ada dokumen.</p>`}
      ${!t.batal && !t.terkirim && t.tanggap && t.tanggap.setuju && h`<p class="mut">Draft disetujui ${sumberTanggapan(t.tanggap)}.${t.tanggap.catatan && ' ' + t.tanggap.catatan}</p>`}
      ${catatanRevisi(id).map(function (d) { return kotakRevisi(d, t.revisi === d); })}
      ${tombolTanggap(t)}
      ${!t.batal && h`<div class="baris"><button class="tb kecil" type="button" data-klik="unggahUntuk:${id}">Unggah dokumen</button>${pihak1() && t.dok === 'Siap dikirim' && h`<button class="tb kecil hijau" type="button" data-klik="kirimLhu:${id}">Kirimkan LHU</button>`}</div>`}</section>
    <section class="panel bagian"><h2>Pembayaran</h2>${v && h`<div class="kepala"><span>Invoice <span class="tebal">${v.no}</span></span><button class="tb kecil" type="button" data-klik="lihatInv:${v.id}">Lihat invoice</button></div>`}
      ${t.lunas ? h`<p>${t.terima ? 'Dana diterima EKALAB ' + H.tgl(t.terima, true) + '.' : 'Bukti bayar sudah masuk, menunggu konfirmasi EKALAB.'}${sama.length > 1 && ' Satu pembayaran untuk ' + sama.length + ' transaksi, porsi EKALAB ' + H.rp(H.jumlah(sama, 'p1')) + '.'}</p>${bukti.length > 0 && h`<ul class="lini">${bukti.map(function (d) { return Layar.transaksi.berkas(d); })}</ul>`}
      <div class="baris">${pihak1() && h`<button class="tb kecil ${t.terima ? '' : 'hijau'}" type="button" data-klik="terima:${t.bayar}">${t.terima ? 'Koreksi tanggal' : 'Catat dana diterima'}</button>`}${pihak2() && !t.terima && h`<button class="tb kecil" type="button" data-klik="gantiBukti:${t.bayar}">Ganti bukti</button>`}${admin() && h`<button class="tb kecil merah" type="button" data-klik="batalBayar:${t.bayar}">Batalkan pembayaran</button>`}</div>` : h`<p class="mut">Belum dibayar.</p>`}</section></div></div>
    <section class="panel bagian"><h2>Riwayat</h2><div id="riwayat">${Layar.transaksi.riwayat(id)}</div></section>`;
  },
  berkas: function (d) { return h`<li><div class="kepala"><span><span class="tebal">${d.jenis}${d.rev > 1 && ' revisi ' + d.rev}</span><br><span class="mut">${H.jam(d.kirim || d.pada)}, ${d.oleh}${d.jenis === 'LHU ber-ttd' && !d.kirim && (d.aktif ? '. Belum dikirim' : '. Diganti sebelum dikirim')}</span></span><button class="tb kecil" type="button" data-klik="buka:dokumen.ambil,${d.id}">Buka</button></div></li>`; },
  riwayat: function (id) {
    var r = Riwayat[id]; if (!r) return h`<p class="mut">Memuat riwayat…</p>`;
    return r.isi.length ? h`<ul class="lini">${r.isi.map(function (a) { return h`<li><div class="tebal">${a.aksi}</div><div>${a.detail}${perubahan(a)}</div><div class="mut">${H.jam(a.waktu)}, ${a.user}</div></li>`; })}</ul>` : h`<p class="mut">Belum ada riwayat.</p>`;
  },
  sesudah: function (id) {
    if (!D.trxId[id] || (Riwayat[id] && Riwayat[id].v === Data.v)) return;
    var v = Data.v;
    API.kirim('transaksi.riwayat', { id: id }).then(function (r) { Riwayat[id] = { v: v, isi: r.data }; if (Rute.nama === 'transaksi' && Rute.arg === id && $('#riwayat')) pasang($('#riwayat'), Layar.transaksi.riwayat(id)); }, function (e) { if ($('#riwayat') && !Riwayat[id]) pasang($('#riwayat'), h`<p class="mut">${e.message}</p>`); });
  }
};
var NAMA_KOLOM = { Biaya_Total: 'Biaya', Jumlah_Sampel: 'Sampel', Customer: 'Customer', Tenant: 'Tenant', Profit_Pihak1: 'Porsi EKALAB', Profit_Pihak2: 'Porsi Eco Lab', Tgl_Terima: 'Tanggal terima' };
function perubahan(a) {
  if (!a.lama || !a.baru) return '';
  try { var l = JSON.parse(a.lama), b = JSON.parse(a.baru), f = function (k, v) { return /Biaya|Profit/.test(k) ? H.rp(v) : v === '' ? 'kosong' : v; }; return h`${Object.keys(b).filter(function (k) { return k.indexOf('ID_') !== 0; }).map(function (k) { return h`<br><span class="mut">${NAMA_KOLOM[k] || k.replace(/_/g, ' ')}: ${f(k, l[k])} menjadi ${f(k, b[k])}</span>`; })}`; } catch (e) { return ''; }
}
KLIK.batalTrx = function (id) { Dialog.tanya({ judul: 'Batalkan ' + id + '?', isi: h`<p>Pesanan tetap tersimpan dengan tanda Dibatalkan, dan tidak dihitung lagi di laporan.</p>`, alasan: 'Alasan pembatalan', ya: 'Batalkan pesanan', merah: true, sukses: 'Pesanan dibatalkan.', lakukan: function (al, ref) { return simpan('transaksi.batal', { id: id, alasan: al }, { ref: ref }); } }); };
KLIK.batalBayar = function (id) { var n = D.trx.filter(function (t) { return t.bayar === id; }).length; Dialog.tanya({ judul: 'Batalkan pembayaran?', isi: h`<p>${n} transaksi akan kembali menjadi Belum dibayar. Pakai ini bila bukti bayar salah sasaran.</p>`, alasan: 'Alasan', ya: 'Batalkan pembayaran', merah: true, sukses: 'Pembayaran dibatalkan.', lakukan: function (al, ref) { return simpan('pembayaran.batal', { id: id, alasan: al }, { ref: ref }); } }); };
KLIK.terima = function (id) {
  var a = D.trx.filter(function (t) { return t.bayar === id; }), kini = H.hariIni();
  Dialog.buka(h`<form data-kirim="terima" class="dlg" style="padding:0"><h2>Dana diterima</h2><p>Porsi EKALAB <span class="tebal">${H.rp(H.jumlah(a, 'p1'))}</span> untuk ${a.length} transaksi. Tanggal ini berlaku untuk semuanya.</p><div class="f"><label for="tanggal">Tanggal dana masuk</label><input id="tanggal" name="tanggal" type="date" max="${kini}" value="${a[0] && a[0].terima || kini}" required></div><input type="hidden" name="idBayar" value="${id}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan</button></div></form>`);
};
KIRIM.terima = function (f, b) { kerjakan(b, function () { return simpan('pembayaran.catatTerima', { id: f.idBayar.value, tanggal: f.tanggal.value }); }, { sukses: 'Dana diterima tercatat.', tutup: true }); };

/* ---------- input dan edit pesanan */
function isianPesanan(x) {
  var min = Number(D.setelan.biaya_min), daftar = function (j) { return D.perusahaan.filter(function (p) { return p.jenis === j; }).map(function (p) { return p.nama; }).sort(); };
  return h`<div class="f"><label for="customer">Customer</label><input id="customer" name="customer" list="dc" autocomplete="off" maxlength="120" value="${x.customer}" required><datalist id="dc">${daftar('customer').map(function (n) { return h`<option value="${n}">`; })}</datalist></div>
  <div class="f"><label for="tenant">Tenant</label><input id="tenant" name="tenant" list="dt" autocomplete="off" maxlength="120" value="${x.tenant}" required><datalist id="dt">${daftar('tenant').map(function (n) { return h`<option value="${n}">`; })}</datalist><small>Pilih dari daftar, atau ketik nama baru.</small></div>
  <div class="dua"><div class="f"><label for="sampel">Jumlah sampel</label><input id="sampel" name="sampel" inputmode="numeric" autocomplete="off" value="${x.sampel || ''}" data-input="angka" aria-describedby="ketsampel" required><small id="ketsampel">Banyaknya sampel, contoh: 5.</small></div>
  <div class="f"><label for="biaya">Biaya total (Rp)</label><input id="biaya" name="biaya" inputmode="numeric" autocomplete="off" value="${x.biaya ? H.angka(x.biaya) : ''}" data-input="biaya" aria-describedby="ketbiaya" required><small id="ketbiaya">Minimal ${H.rp(min)}.</small><small id="porsi" aria-live="polite">${infoPorsi(x.biaya, x.persen)}</small></div></div>`;
}
function infoPorsi(b, persen) { var p = Number(persen || D.setelan.persen_pihak1), p1 = Math.round((b || 0) * p / 100); return b ? 'EKALAB ' + H.rp(p1) + ', Eco Lab ' + H.rp(b - p1) : 'Porsi kedua pihak dihitung otomatis.'; }
function keAngka(s) { return Number(String(s).replace(/\D/g, '')) || 0; }
UBAH.angka = function (el) { el.value = el.value.replace(/\D/g, ''); };
UBAH.biaya = function (el) {
  var kanan = el.value.slice(el.selectionStart).replace(/\D/g, '').length, n = keAngka(el.value), s = n ? H.angka(n) : '', i = s.length;
  for (var k = kanan; k > 0 && i > 0; i--) if (/\d/.test(s.charAt(i - 1))) k--;
  el.value = s; el.setSelectionRange(i, i);                                    // posisi kursor tetap walau titik ribuan bertambah
  $('#porsi').textContent = infoPorsi(n, el.form.getAttribute('data-persen'));
};
function isiPesanan(f) { return { customer: f.customer.value.trim(), tenant: f.tenant.value.trim(), sampel: keAngka(f.sampel.value), biaya: keAngka(f.biaya.value) }; }
/** Menyimpan pesanan. Bila namanya mirip dengan yang sudah ada, pengguna memilih salah satunya. */
function simpanPesanan(f, b, aksi, tambahan, selesai) {
  var ref = f.ref || (f.ref = uuid());
  return kerjakan(b, function () { return simpan(aksi, Object.assign(isiPesanan(f), tambahan, { yakin: f.getAttribute('data-yakin') === f.customer.value + '|' + f.tenant.value }), { ref: ref }).then(function (r) { f.ref = null; selesai(r); return r; }); }, {
    gagal: function (e) { if (e.kode !== 'JARINGAN') f.ref = null; },
    mirip: function (e) {
      f.ref = null;
      var g = $('.galat', f); g.hidden = false;
      pasang(g, h`<p>Nama "${e.data.nama}" mirip dengan "${e.data.mirip}" yang sudah ada.</p><div class="baris" style="margin-top:10px;justify-content:flex-start"><button class="tb kecil" type="button">Pakai ${e.data.mirip}</button><button class="tb kecil" type="button">Ini perusahaan lain</button></div>`);
      var t = $$('button', g);
      t[0].onclick = function () { f[e.data.jenis].value = e.data.mirip; f.requestSubmit(b); };
      t[1].onclick = function () { f.setAttribute('data-yakin', f.customer.value + '|' + f.tenant.value); f.requestSubmit(b); };
      return null;
    }
  });
}
function customerUtama() { var n = {}, a = ''; D.trx.forEach(function (t) { n[t.namaC] = (n[t.namaC] || 0) + 1; if (!a || n[t.namaC] > n[a]) a = t.namaC; }); return a; }
Layar.pesanan = {
  judul: 'Input Pesanan', peran: ['ADMIN', 'ECOLAB'],
  gambar: function () {
    var s = status('pesanan', { konsep: '' }), k = D.konsep.find(function (x) { return x.id === s.konsep; });
    return h`${kepala('Input Pesanan')}<div class="kolom2"><form class="panel borang" data-kirim="pesanan" novalidate>${k && h`<p class="mut">Melanjutkan konsep ${k.tenant}.</p>`}${isianPesanan(k || { customer: customerUtama(), tenant: '' })}<p class="galat" hidden></p>
    <div class="baris"><button class="tb hijau" type="submit" name="aksi" value="simpan">Simpan pesanan</button><button class="tb" type="submit" name="aksi" value="konsep">Simpan sebagai konsep</button>${k && h`<button class="tautan" type="button" data-klik="konsep:">Buat pesanan baru</button>`}</div><p class="mut">Tanggal pesanan tercatat otomatis hari ini. LHUS dapat diunggah setelah disimpan.</p></form>
    <section class="bagian" id="konsep">${Layar.pesanan.konsep()}</section></div>`;
  },
  konsep: function () { return D.konsep.length > 0 && h`<h2>Konsep</h2><p class="mut">Biaya belum pasti. Belum terlihat oleh EKALAB.</p><div class="panel" style="padding:4px 18px"><ul class="lini">${D.konsep.map(function (k) { return h`<li><div class="kepala"><span><span class="tebal">${k.tenant}</span><br><span class="mut">${k.biaya ? H.rp(k.biaya) : 'Biaya belum diisi'}, ${H.tgl(k.pada)}</span></span><span class="baris"><button class="tb kecil" type="button" data-klik="konsep:${k.id}">Lanjutkan</button><button class="tb kecil merah" type="button" data-klik="hapusKonsep:${k.id}">Hapus</button></span></div></li>`; })}</ul></div>`; },
  jaga: function () { var f = $('form[data-kirim=pesanan]'); return !!f && (f.tenant.value !== f.tenant.defaultValue || f.biaya.value !== f.biaya.defaultValue || f.sampel.value !== f.sampel.defaultValue); },
  segarkan: function () { pasang($('#konsep'), Layar.pesanan.konsep()); }
};
KLIK.konsep = function (id) { status('pesanan').konsep = id; var f = $('form[data-kirim=pesanan]'); if (f) f.reset(); Aplikasi.gambar(); };
KLIK.hapusKonsep = function (id, b) { kerjakan(b, function () { return simpan('konsep.hapus', { id: id }); }, { sukses: 'Konsep dihapus.' }); };
KIRIM.pesanan = function (f, b) {
  var s = status('pesanan'), x = isiPesanan(f), min = Number(D.setelan.biaya_min);
  function bersih() { s.konsep = ''; f.reset(); }
  if (b.value === 'konsep') { kerjakan(b, function () { return simpan('konsep.simpan', Object.assign(x, { id: s.konsep || undefined })).then(function () { bersih(); Aplikasi.gambar(); }); }, { sukses: 'Konsep disimpan.' }); return; }
  var salah = !x.customer ? ['customer', 'Isi nama customer.'] : !x.tenant ? ['tenant', 'Isi nama tenant.'] : x.sampel < 1 ? ['sampel', 'Jumlah sampel minimal 1.'] : x.biaya < min ? ['biaya', x.biaya ? 'Biaya minimal ' + H.rp(min) + '. Periksa jumlah nolnya, atau simpan sebagai konsep.' : 'Biaya wajib diisi. Bila belum pasti, simpan sebagai konsep.'] : null;
  if (salah) { var g = $('.galat', f); g.textContent = salah[1]; g.hidden = false; f[salah[0]].focus(); return; }
  simpanPesanan(f, b, 'transaksi.simpan', { konsep: s.konsep }, function (r) { bersih(); HST.unggah = { jenis: 'LHUS', pilih: [r.id] }; pergi('transaksi/' + r.id); pesan('Pesanan ' + r.id + ' tersimpan.'); });
};
KLIK.edit = function (id) { var t = D.trxId[id]; Dialog.buka(h`<form data-kirim="edit" data-persen="${t.persen}" class="dlg" style="padding:0" novalidate><h2>Edit ${id}</h2>${isianPesanan({ customer: t.namaC, tenant: t.namaT, sampel: t.sampel, biaya: t.biaya, persen: t.persen })}<input type="hidden" name="idTrx" value="${id}"><input type="hidden" name="versi" value="${t.versi}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan perubahan</button></div></form>`); };
KIRIM.edit = function (f, b) { simpanPesanan(f, b, 'transaksi.ubah', { id: f.idTrx.value, versi: f.versi.value }, function (r) { Dialog.tutup(); pesan(r.tetap ? 'Tidak ada yang berubah.' : 'Perubahan tersimpan.'); }); };

/* ---------- upload dokumen */
function jenisBoleh() { return [pihak2() && 'LHUS', pihak1() && 'Draft LHU', pihak1() && 'LHU ber-ttd', pihak2() && 'Bukti Bayar'].filter(Boolean); }
function kandidat(jenis) {
  var ada = function (t, j) { return (D.dokTrx[t.id] || []).some(function (d) { return d.jenis === j; }); };
  if (jenis === 'Bukti Bayar') return D.trx.filter(function (t) { return !t.lunas && !t.inv; }).slice().reverse().map(function (t) { return { t: t, info: H.rp(t.p1) }; });
  return D.trx.filter(function (t) { return !(jenis === 'Draft LHU' && (D.dokTrx[t.id] || []).some(function (d) { return d.jenis === 'LHU ber-ttd' && d.kirim; })); }).map(function (t) { var a = ada(t, jenis); return { t: t, ada: a, info: a ? 'Sudah ada' : 'Belum ada' }; }).sort(function (a, b) { return a.ada - b.ada; });
}
Layar.unggah = {
  judul: 'Upload Dokumen',
  gambar: function () {
    var s = status('unggah', { jenis: jenisBoleh()[0], pilih: [], q: '' }); if (jenisBoleh().indexOf(s.jenis) < 0) s.jenis = jenisBoleh()[0]; s.q = s.q || ''; s.pilih = s.pilih || [];
    var bukti = s.jenis === 'Bukti Bayar', inv = bukti ? D.invoice.filter(function (v) { return v.status === 'Terbit'; }) : [];
    return h`${kepala('Upload Dokumen')}<div class="pilih" role="group" aria-label="Jenis dokumen" style="justify-self:start">${jenisBoleh().map(function (j) { return h`<button type="button" data-klik="jenis:${j}" aria-pressed="${j === s.jenis}">${j}</button>`; })}</div>
    ${s.jenis === 'LHU ber-ttd' && h`<p>Berkas ini belum terlihat oleh Eco Lab sampai Anda menekan Kirimkan di menu LHU Siap Dikirim.</p>`}${s.jenis === 'Draft LHU' && h`<p>Draft langsung terlihat oleh Eco Lab untuk disetujui atau diminta revisinya.</p>`}
    ${bukti && inv.length > 0 && h`<section class="bagian"><h2>Bayar invoice</h2><div class="daftar-pilih" role="radiogroup" aria-label="Invoice">${inv.map(function (v) { return h`<label><input type="radio" name="inv" value="${v.id}" data-change="pilihInv" ${new Html(s.inv === v.id ? 'checked' : '')}><span><span class="tebal">${v.no}</span><br><span class="mut">${v.item.length} transaksi, ${H.tgl(v.tgl)}</span></span><span class="angka tebal">${H.rp(v.total)}</span></label>`; })}</div></section>`}
    <section class="bagian"><h2>${bukti ? (inv.length ? 'Atau pilih transaksi yang belum ditagih' : 'Pilih transaksi yang dibayar') : 'Pilih transaksi'}</h2><input id="cariu" type="search" placeholder="Cari ID atau tenant" aria-label="Cari transaksi" value="${s.q}" data-input="unggahQ"><div class="daftar-pilih" id="kandidat">${Layar.unggah.daftar()}</div></section>
    <form class="bagian" data-kirim="unggah"><h2>Pilih berkas</h2><label class="jatuh" id="jatuh"><input type="file" name="berkas" accept="application/pdf,image/png,image/jpeg" data-change="berkas"><span class="tebal" id="namaBerkas">${s.berkas ? s.berkas.name : 'Pilih atau seret berkas ke sini'}</span><span class="mut">PDF, PNG, atau JPG, maksimal 5 MB</span></label><p class="galat" hidden></p>
    <div class="kaki-lengket"><span id="ringkas">${Layar.unggah.ringkas()}</span><button class="tb hijau" type="submit">Unggah</button></div></form>`;
  },
  daftar: function () {
    var s = status('unggah'), q = s.q.trim().toLowerCase(), a = kandidat(s.jenis).filter(function (k) { return s.pilih.indexOf(k.t.id) >= 0 || k.t.cari.indexOf(q) >= 0; });
    return a.length ? a.slice(0, 150).map(function (k) { return h`<label><input type="checkbox" value="${k.t.id}" data-change="pilihTrx" ${new Html(s.pilih.indexOf(k.t.id) >= 0 ? 'checked' : '')}><span><span class="tebal">${k.t.id}</span><br><span class="mut">${k.t.namaT}</span></span><span class="angka ${k.ada ? 'mut' : ''}">${k.info}</span></label>`; }) : h`<div class="kosong">${s.jenis === 'Bukti Bayar' ? 'Tidak ada transaksi yang menunggu pembayaran di luar invoice.' : 'Tidak ada transaksi yang cocok.'}</div>`;
  },
  ringkas: function () {
    var s = status('unggah'); if (s.inv && s.jenis === 'Bukti Bayar' && D.invId[s.inv]) return h`Untuk <span class="tebal">${D.invId[s.inv].no}</span>, ${H.rp(D.invId[s.inv].total)}`;
    var a = s.pilih.map(function (id) { return D.trxId[id]; }).filter(Boolean); if (!a.length) return 'Belum ada transaksi yang dipilih';
    return h`<span class="tebal">${a.length} transaksi</span>${s.jenis === 'Bukti Bayar' && ', porsi EKALAB ' + H.rp(H.jumlah(a, 'p1'))}${a.length > 1 && s.jenis !== 'Bukti Bayar' && ', satu berkas untuk semuanya'}`;
  },
  jaga: function () { return !!status('unggah').berkas; },
  segarkan: function () { pasang($('#kandidat'), Layar.unggah.daftar()); }
};
KLIK.jenis = function (j) { var s = status('unggah'); s.jenis = j; s.pilih = []; s.inv = ''; s.berkas = null; Aplikasi.gambar(); };
KLIK.unggahUntuk = function (id) { var t = D.trxId[id]; HST.unggah = { jenis: pihak1() && !(admin() && !(D.dokTrx[id] || []).length) ? (['Menunggu LHU', 'Draft LHU', 'Perlu revisi'].indexOf(t.dok) >= 0 ? 'Draft LHU' : 'LHU ber-ttd') : 'LHUS', pilih: [id], q: id }; pergi('unggah'); };
KLIK.bayarInv = function (id) { Dialog.tutup(); HST.unggah = { jenis: 'Bukti Bayar', pilih: [], inv: id }; pergi('unggah'); };
UBAH.unggahQ = function (el) { status('unggah').q = el.value; pasang($('#kandidat'), Layar.unggah.daftar()); };
UBAH.pilihTrx = function (el) { var s = status('unggah'); s.pilih = s.pilih.filter(function (x) { return x !== el.value; }); if (el.checked) s.pilih.push(el.value); if (s.inv) { s.inv = ''; $$('input[name=inv]').forEach(function (r) { r.checked = false; }); } pasang($('#ringkas'), Layar.unggah.ringkas()); };
UBAH.pilihInv = function (el) { var s = status('unggah'); s.inv = el.value; s.pilih = []; $$('#kandidat input').forEach(function (c) { c.checked = false; }); pasang($('#ringkas'), Layar.unggah.ringkas()); };
UBAH.berkas = function (el) { var f = el.files[0], s = status('unggah'); if (f) { s.berkas = f; $('#namaBerkas').textContent = f.name + ' (' + (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB)'; $('.galat', el.form).hidden = true; } };
['dragover', 'dragleave', 'drop'].forEach(function (ev) { document.addEventListener(ev, function (e) { var j = e.target.closest && e.target.closest('#jatuh'); if (!j) return; e.preventDefault(); j.classList.toggle('atasnya', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files[0]) UBAH.berkas({ files: e.dataTransfer.files, form: j.closest('form') }); }); });
KIRIM.unggah = function (f, b) {
  var s = status('unggah'), pilih = s.pilih.filter(function (id) { return D.trxId[id]; }), jenis = s.jenis, inv = jenis === 'Bukti Bayar' ? s.inv : '';
  if (!pilih.length && !inv) { var g = $('.galat', f); g.textContent = 'Pilih transaksinya dulu.'; g.hidden = false; return; }
  kerjakan(b, function () {
    return Berkas.baca(s.berkas).then(function (b64) {
      var ref = uuid(), untuk = inv ? D.invId[inv].no : pilih.length > 1 ? pilih.length + ' transaksi' : pilih[0];
      Tugas.jalankan('Mengunggah ' + jenis + ' untuk ' + untuk, function () {
        return jenis === 'Bukti Bayar' ? simpan('pembayaran.unggahBukti', { trx: pilih, invoice: inv, b64: b64 }, { ref: ref, batas: 180000 }) : simpan('dokumen.unggah', { trx: pilih, jenis: jenis, b64: b64 }, { ref: ref, batas: 180000 });
      }, jenis + ' untuk ' + untuk + ' sudah diunggah.');
      HST.unggah = { jenis: jenis, pilih: [], q: '' }; Aplikasi.gambar();
    });
  });
};
KLIK.gantiBukti = function (id) { Dialog.buka(h`<form data-kirim="gantiBukti" class="dlg" style="padding:0"><h2>Ganti bukti bayar</h2><p>Bukti lama tetap tersimpan sebagai riwayat.</p><input type="file" name="berkas" accept="application/pdf,image/png,image/jpeg" aria-label="Berkas" required><input type="hidden" name="idBayar" value="${id}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Unggah</button></div></form>`); };
KIRIM.gantiBukti = function (f, b) { kerjakan(b, function () { return Berkas.baca(f.berkas.files[0]).then(function (b64) { return simpan('pembayaran.unggahBukti', { pembayaran: f.idBayar.value, b64: b64 }, { batas: 180000 }); }); }, { sukses: 'Bukti bayar diganti.', tutup: true }); };

/* ---------- persetujuan draft LHU */
function ketDraft(t) { return t.draft && (t.tanggap ? h`<span class="st ${t.tanggap.setuju ? 'lunas' : 'belum'}">${t.tanggap.setuju ? 'Draft disetujui' : 'Revisi diminta'}</span>` : h`<span class="st">Draft belum disetujui</span>`); }
Layar.draft = {
  judul: 'Persetujuan Draft', peran: ['ADMIN', 'ECOLAB'],
  gambar: function () {
    var a = menungguDraft(), s = status('draft', { pilih: [] });
    if (!a.length) return h`${kepala('Persetujuan Draft')}${kosong('Tidak ada draft LHU yang menunggu persetujuan.')}`;
    return h`${kepala('Persetujuan Draft')}<p>Setelah draft disetujui, EKALAB menyiapkan LHU bertanda tangan.</p><div class="daftar-pilih aksi" style="max-height:none">${a.map(function (t) {
      return h`<label><input type="checkbox" name="draft" value="${t.draft.id}" data-change="pilihDraft" ${new Html(s.pilih.indexOf(t.draft.id) >= 0 ? 'checked' : '')}><span><span class="tebal">${t.id}</span>, ${t.namaT}<br><span class="mut">Draft${t.draft.rev > 1 && ' revisi ' + t.draft.rev}, diunggah ${H.jam(t.draft.pada)}</span></span><span class="baris"><button class="tb kecil" type="button" data-klik="buka:dokumen.ambil,${t.draft.id}">Buka</button><button class="tb kecil" type="button" data-klik="revisi:${t.draft.id}">Minta revisi</button></span></label>`;
    })}</div><div class="kaki-lengket"><span id="ndraft" class="tebal"></span><button class="tb hijau" type="button" data-klik="setuju:">Setujui</button></div>`;
  },
  sesudah: function () { var n = $$('input[name=draft]:checked').length, b = $('.kaki-lengket button'); if (b) { $('#ndraft').textContent = n ? n + ' draft dipilih' : 'Centang draft yang sudah sesuai'; b.disabled = !n; } }
};
UBAH.pilihDraft = function (el) { var s = status('draft'); s.pilih = s.pilih.filter(function (x) { return x !== el.value; }); if (el.checked) s.pilih.push(el.value); Layar.draft.sesudah(); };
function trxDraft(id) { return (D.trx.find(function (t) { return (t.draft && t.draft.id === id) || (t.lhu && t.lhu.id === id); }) || {}).id || ''; }
KLIK.setuju = function (id) {
  var ids = id ? [id] : $$('input[name=draft]:checked').map(function (x) { return x.value; }); if (!ids.length) return;
  Dialog.tanya({ judul: 'Setujui ' + (ids.length === 1 ? 'draft ' + trxDraft(ids[0]) : ids.length + ' draft') + '?', isi: h`<p>EKALAB menerima email dan menyiapkan LHU bertanda tangan.</p>`, ya: 'Setujui', sukses: 'Draft disetujui.', lakukan: function (a, ref) { return simpan('dokumen.tanggapi', { dok: ids, setuju: true }, { ref: ref }); } });
};
KLIK.revisi = function (id) { Dialog.tanya({ judul: 'Minta revisi ' + trxDraft(id) + '?', isi: h`<p>Tulis juga saran perbaikannya supaya EKALAB bisa langsung mengerjakan.</p>`, alasan: 'Bagian yang perlu direvisi', ya: 'Kirim ke EKALAB', sukses: 'Permintaan revisi dikirim.', lakukan: function (al, ref) { return simpan('dokumen.tanggapi', { dok: [id], setuju: false, catatan: al }, { ref: ref }); } }); };

/* ---------- permintaan revisi & tanggapan via WA */
function sumberTanggapan(q) { return q.dari ? H.jam(q.pada) + ' oleh ' + q.dari + ' lewat WA, dicatat ' + q.oleh : H.jam(q.pada) + ' oleh ' + q.oleh; }
function catatanRevisi(id) { return (D.dokTrx[id] || []).filter(function (d) { return d.tanggap && !d.tanggap.setuju; }).sort(function (a, b) { return a.tanggap.pada < b.tanggap.pada ? 1 : -1; }); }
function kotakRevisi(d, aktif) {
  var q = d.tanggap;
  return h`<div class="revisi ${aktif ? 'aktif' : ''}"><p class="tebal">${aktif ? 'Perlu direvisi' : 'Catatan revisi sebelumnya'}: ${d.jenis}${d.rev > 1 && ' revisi ' + d.rev}</p><p class="isi">${q.catatan}</p><p class="mut">${sumberTanggapan(q)}</p>${q.bukti && h`<button class="tb kecil" type="button" data-klik="buka:dokumen.ambil,${q.bukti}">Lihat tangkapan layar WA</button>`}</div>`;
}
function tombolTanggap(t) {
  var d = t.bisaTanggap; if (!d) return '';
  return h`<div class="baris">${pihak2() && !t.terkirim && !(t.tanggap && t.tanggap.setuju) && h`<button class="tb kecil hijau" type="button" data-klik="setuju:${d.id}">Setujui draft</button>`}${pihak2() && h`<button class="tb kecil" type="button" data-klik="revisi:${d.id}">Minta revisi${t.terkirim && ' LHU'}</button>`}${pihak1() && h`<button class="tb kecil" type="button" data-klik="catatWa:${t.id}">Catat tanggapan via WA</button>`}</div>`;
}
Layar.revisi = {
  judul: 'Permintaan Revisi', peran: ['ADMIN', 'EKALAB'],
  gambar: function () {
    var a = perluRevisi().sort(function (x, y) { return x.revisi.tanggap.pada < y.revisi.tanggap.pada ? -1 : 1; });
    if (!a.length) return h`${kepala('Permintaan Revisi')}${kosong('Tidak ada draft atau LHU yang perlu direvisi.')}`;
    return h`${kepala('Permintaan Revisi')}<p>Permintaan hilang dari daftar ini setelah berkas yang diperbaiki diunggah.</p>${a.map(function (t) {
      var draft = t.revisi === t.draft;
      return h`<section class="panel bagian"><div class="kepala"><span><a class="tebal" href="#/transaksi/${t.id}">${t.id}</a>, ${t.namaT}</span>${stDok(t)}</div>${kotakRevisi(t.revisi, true)}
      ${draft && t.tertahan && h`<p class="mut">LHU ber-ttd yang sudah diunggah tertahan. Unggah draft baru dulu, lalu unggah ulang LHU ber-ttd-nya.</p>`}
      <div class="baris"><button class="tb kecil hijau" type="button" data-klik="unggahUntuk:${t.id}">${draft ? 'Unggah draft baru' : 'Unggah LHU ber-ttd baru'}</button><button class="tb kecil" type="button" data-klik="buka:dokumen.ambil,${t.revisi.id}">Buka berkas lama</button></div></section>`;
    })}`;
  }
};
KLIK.catatWa = function (id) {
  var t = D.trxId[id], d = t.bisaTanggap; if (!d) return;
  Dialog.buka(h`<form data-kirim="catatWa" class="dlg" style="padding:0"><h2>Catat tanggapan via WA</h2><p>${t.id}, ${t.namaT}. Eco Lab menerima email bahwa tanggapan ini Anda catat atas nama mereka.</p>
  ${t.terkirim ? h`<p class="tebal">Permintaan revisi LHU yang sudah dikirim</p><input type="hidden" name="hasil" value="revisi">` : h`<div class="daftar-pilih" role="radiogroup" aria-label="Tanggapan"><label><input type="radio" name="hasil" value="setuju" data-change="hasilWa" required><span>Draft disetujui</span></label><label><input type="radio" name="hasil" value="revisi" data-change="hasilWa"><span>Minta revisi</span></label></div>`}
  <div class="f"><label for="wadari">Nama pemberi tanggapan</label><input id="wadari" name="dari" maxlength="80" autocomplete="off" required></div>
  <div class="f"><label for="wacat" id="lwacat">${t.terkirim ? 'Bagian yang perlu direvisi' : 'Catatan'}</label><textarea id="wacat" name="catatan" maxlength="500" ${new Html(t.terkirim ? 'required' : '')}></textarea></div>
  <div class="f"><label for="wafoto">Tangkapan layar WA (bila ada)</label><input id="wafoto" type="file" name="berkas" accept="image/png,image/jpeg"></div>
  <input type="hidden" name="dok" value="${d.id}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan</button></div></form>`);
};
UBAH.hasilWa = function (el) { var r = el.value === 'revisi'; $('#lwacat').textContent = r ? 'Bagian yang perlu direvisi' : 'Catatan'; $('#wacat').required = r; };
KIRIM.catatWa = function (f, b) {
  var foto = f.berkas.files[0], ref = f.ref2 || (f.ref2 = uuid());
  kerjakan(b, function () {
    return (foto ? Berkas.baca(foto) : Promise.resolve('')).then(function (b64) {
      return simpan('dokumen.tanggapi', { dok: [f.dok.value], via: 'WA', setuju: f.hasil.value === 'setuju', dari: f.dari.value, catatan: f.catatan.value, b64: b64 }, { ref: ref, batas: 180000 });
    });
  }, { sukses: 'Tanggapan dicatat.', tutup: true });
};

/* ---------- LHU siap dikirim */
Layar.kirim = {
  judul: 'LHU Siap Dikirim', peran: ['ADMIN', 'EKALAB'],
  gambar: function () {
    var a = D.trx.filter(function (t) { return t.dok === 'Siap dikirim'; }), s = status('kirim', { lepas: [] });
    if (!a.length) return h`${kepala('LHU Siap Dikirim')}<div class="panel kosong"><p>Tidak ada LHU yang menunggu dikirim.</p><p style="margin-top:14px"><button class="tb" type="button" data-klik="jenisKe:LHU ber-ttd">Unggah LHU ber-ttd</button></p></div>`;
    return h`${kepala('LHU Siap Dikirim')}<p>Eco Lab baru dapat membuka LHU ini setelah Anda menekan Kirimkan.</p><div class="daftar-pilih aksi" style="max-height:none">${a.map(function (t) {
      var d = (D.dokTrx[t.id] || []).filter(function (x) { return x.jenis === 'LHU ber-ttd' && x.aktif && !x.kirim; }).pop();
      return h`<label><input type="checkbox" name="kirim" value="${t.id}" data-change="pilihKirim" ${new Html(s.lepas.indexOf(t.id) < 0 ? 'checked' : '')}><span><span class="tebal">${t.id}</span>, ${t.namaT}<br><span class="mut">Diunggah ${d && H.jam(d.pada)}</span> ${!t.terkirim && ketDraft(t)}</span><span class="baris">${d && h`<button class="tb kecil" type="button" data-klik="buka:dokumen.ambil,${d.id}">Periksa</button>`}${!t.terkirim && t.draft && !t.tanggap && h`<button class="tb kecil" type="button" data-klik="catatWa:${t.id}">Catat tanggapan via WA</button>`}</span></label>`;
    })}</div><div class="kaki-lengket"><span id="nkirim" class="tebal"></span><button class="tb hijau" type="button" data-klik="kirimLhu:">Kirimkan ke Eco Lab</button></div>`;
  },
  sesudah: function () { var n = $$('input[name=kirim]:checked').length, b = $('.kaki-lengket button'); if (b) { $('#nkirim').textContent = n + ' LHU dipilih'; b.disabled = !n; } }
};
UBAH.pilihKirim = function (el) { var s = status('kirim'); s.lepas = s.lepas.filter(function (x) { return x !== el.value; }); if (!el.checked) s.lepas.push(el.value); Layar.kirim.sesudah(); };
KLIK.jenisKe = function (j) { HST.unggah = { jenis: j, pilih: [], q: '' }; pergi('unggah'); };
KLIK.kirimLhu = function (id) {
  var ids = id ? [id] : $$('input[name=kirim]:checked').map(function (x) { return x.value; }), belum = ids.filter(function (x) { var t = D.trxId[x]; return !t.terkirim && t.draft && !t.tanggap; }).length;
  if (!ids.length) return;
  Dialog.tanya({ judul: 'Kirimkan ' + (ids.length === 1 ? 'LHU ' + ids[0] : ids.length + ' LHU') + '?', isi: h`<p>Eco Lab langsung dapat membuka berkasnya dan menerima email.</p>${belum > 0 && h`<p class="galat">${ids.length === 1 ? 'Draft-nya' : belum + ' draft'} belum disetujui Eco Lab.</p>`}`, ya: 'Kirimkan', sukses: 'LHU sudah dikirim ke Eco Lab.', lakukan: function (a, ref) { return simpan('dokumen.kirim', { trx: ids }, { ref: ref }); } });
};

/* ---------- invoice */
Layar.invoice = {
  judul: 'Invoice',
  gambar: function () {
    var s = status('invoice', { st: '' }), a = D.invoice.filter(function (v) { return !s.st || v.status === s.st; });
    return h`${kepala('Invoice', pihak1() && h`<a class="tb hijau" href="#/buatinvoice">Buat invoice</a>`)}
    ${D.invoice.length > 0 && h`<div class="f" style="max-width:280px"><select id="finv" aria-label="Status invoice" data-change="invSt">${opsi([['', 'Semua status']].concat(Object.keys(ST_INV).filter(function (k) { return pihak1() || k !== 'Draft'; }).map(function (k) { return [k, k === 'Terbit' ? 'Menunggu pembayaran' : k]; })), s.st)}</select></div>`}
    ${a.length ? h`<div class="bungkus kartu"><table><thead><tr><th>Nomor</th><th class="kanan">Transaksi</th><th class="kanan">Total (Rp)</th><th>Status</th></tr></thead><tbody>${a.map(function (v) { return h`<tr data-klik="lihatInv:${v.id}"><th scope="row"><button class="tautan" type="button" data-klik="lihatInv:${v.id}">${v.no}</button><div class="mut">${H.tgl(v.tgl)}</div></th><td class="kanan" data-l="Transaksi">${v.item.length}</td><td class="kanan angka tebal" data-l="Total">${H.angka(v.total)}</td><td data-l="Status">${stInv(v)}</td></tr>`; })}</tbody></table></div>` : kosong(pihak1() ? 'Belum ada invoice. Pilih transaksi yang akan ditagih lewat tombol Buat invoice.' : 'Belum ada invoice dari EKALAB.')}`;
  }
};
UBAH.invSt = function (el) { status('invoice').st = el.value; Aplikasi.gambar(); };
KLIK.lihatInv = function (id) {
  var v = D.invId[id]; if (!v) return; var draft = v.status === 'Draft';
  Dialog.buka(h`<div class="kepala"><h2>${v.no}</h2>${stInv(v)}</div><dl class="rincian"><div><dt>Tanggal</dt><dd>${H.tgl(v.tgl, true)}</dd></div>${v.alasan && h`<div><dt>Alasan batal</dt><dd>${v.alasan}</dd></div>`}${v.item.map(function (x) { var t = D.trxId[x]; return h`<div><dt>${x}, ${t.namaT}</dt><dd class="angka">${H.rp(t.p1)}</dd></div>`; })}<div><dt class="tebal">Total</dt><dd class="angka">${H.rp(v.total)}</dd></div></dl><div class="baris"><button class="tb" type="button" data-klik="tutup">Tutup</button>
  ${pihak1() && (draft || v.status === 'Terbit') && h`<button class="tb merah" type="button" data-klik="batalInv:${id}">${draft ? 'Hapus draft' : 'Batalkan invoice'}</button>`}${draft ? h`<button class="tb hijau" type="button" data-klik="lanjutInv:${id}">Lanjutkan draft</button>` : h`<button class="tb" type="button" data-klik="buka:invoice.ambil,${id}">Buka PDF</button>`}
  ${pihak1() && v.status === 'Menunggu konfirmasi' && h`<button class="tb" type="button" data-klik="buktiInv:${v.bayar}">Lihat bukti</button><button class="tb hijau" type="button" data-klik="terima:${v.bayar}">Catat dana diterima</button>`}${pihak2() && v.status === 'Terbit' && h`<button class="tb hijau" type="button" data-klik="bayarInv:${id}">Unggah bukti bayar</button>`}</div>`);
};
KLIK.buktiInv = function (id, b) { var d = (D.dokBayar[id] || []).filter(function (x) { return x.aktif; })[0]; if (d) Berkas.buka('dokumen.ambil', d.id, b); };
KLIK.batalInv = function (id) { var v = D.invId[id], d = v.status === 'Draft'; Dialog.tanya({ judul: (d ? 'Hapus draft ' : 'Batalkan ') + v.no + '?', isi: h`<p>${d ? 'Transaksinya kembali ke daftar belum ditagih.' : 'Transaksinya dapat ditagih lagi dengan nomor baru. Nomor ini tidak dipakai lagi, dan Eco Lab menerima email.'}</p>`, alasan: d ? '' : 'Alasan pembatalan', ya: d ? 'Hapus draft' : 'Batalkan invoice', merah: true, sukses: d ? 'Draft dihapus.' : 'Invoice dibatalkan.', lakukan: function (al, ref) { return simpan('invoice.batal', { id: id, alasan: al }, { ref: ref }); } }); };
KLIK.lanjutInv = function (id) { var v = D.invId[id]; Dialog.tutup(); HST.buatinvoice = { id: id, pilih: v.item.slice(), no: v.no, tgl: v.tgl, ubahNo: true }; pergi('buatinvoice'); };

Layar.buatinvoice = {
  judul: 'Buat Invoice', peran: ['ADMIN', 'EKALAB'],
  st: function () { var k = H.hariIni(), s = status('buatinvoice', { pilih: [], tgl: k, id: '' }); if (!s.ubahNo) s.no = H.nomorInvoice(D.nomorQ, s.tgl); s.pilih = s.pilih.filter(function (id) { var t = D.trxId[id]; return t && !t.batal && !t.lunas && (!t.inv || t.inv === s.id); }); return s; },
  gambar: function () {
    var s = Layar.buatinvoice.st(), a = D.trx.filter(function (t) { return !t.lunas && (!t.inv || t.inv === s.id); }).slice().reverse();
    return h`<a href="#/invoice" class="tebal">Kembali ke Invoice</a>${kepala(s.id ? 'Lanjutkan Draft Invoice' : 'Buat Invoice')}
    ${Layar.buatinvoice.kurang()}
    <div class="dua" style="max-width:640px"><div class="f"><label for="noinv">Nomor invoice</label><input id="noinv" value="${s.no}" data-input="invNo" autocomplete="off" spellcheck="false"></div><div class="f"><label for="tglinv">Tanggal</label><input id="tglinv" type="date" value="${s.tgl}" data-change="invTgl"></div></div>
    <section class="bagian"><div class="kepala"><h2>Transaksi yang ditagih</h2>${a.length > 1 && h`<button class="tautan" type="button" data-klik="semuaInv">${s.pilih.length === a.length ? 'Lepas semua' : 'Pilih semua'}</button>`}</div>
    ${a.length ? h`<div class="daftar-pilih" style="max-height:none">${a.map(function (t) { return h`<label><input type="checkbox" value="${t.id}" data-change="pilihItem" ${new Html(s.pilih.indexOf(t.id) >= 0 ? 'checked' : '')}><span><span class="tebal">${t.id}</span>, ${t.namaT}<br><span class="mut">${H.tgl(t.tgl)}, biaya ${H.rp(t.biaya)}</span> ${t.dok !== 'Final' && stDok(t)}</span><span class="angka tebal">${H.rp(t.p1)}</span></label>`; })}</div>` : kosong('Semua transaksi sudah ditagih atau dibayar.')}</section><p class="galat" id="galatInv" hidden></p>
    ${a.length > 0 && h`<div class="kaki-lengket"><div id="totalInv"></div><div class="baris"><button class="tb" type="button" data-klik="lihatPdf">Pratinjau</button><button class="tb" type="button" data-klik="simpanInv">Simpan draft</button><button class="tb hijau" type="button" data-klik="terbitInv">Terbitkan</button></div></div>`}`;
  },
  kurang: function () { var s = D.setelan, k = [!s.bank_rekening && 'rekening tujuan', !s.ttd_nama && 'nama penanda tangan'].filter(Boolean); return k.length > 0 && h`<p class="galat">${k.join(' dan ')} belum diisi. ${admin() ? h`<a href="#/master/tagihan">Isi di Pengaturan</a>` : 'Minta Admin mengisinya di Pengaturan.'}</p>`; },
  sesudah: function () { var s = status('buatinvoice'), a = s.pilih.map(function (x) { return D.trxId[x]; }), el = $('#totalInv'); if (el) { pasang(el, h`<div class="mut">${a.length} transaksi</div><div class="sedang">${H.rp(H.jumlah(a, 'p1'))}</div>`); $$('.kaki-lengket button').forEach(function (b) { b.disabled = !a.length; }); } }
};
UBAH.invNo = function (el) { var s = status('buatinvoice'); s.no = el.value.trim(); s.ubahNo = true; };
UBAH.invTgl = function (el) { var s = status('buatinvoice'); if (!el.value) return; s.tgl = el.value; if (!s.ubahNo) { s.no = H.nomorInvoice(D.nomorQ, s.tgl); $('#noinv').value = s.no; } };
UBAH.pilihItem = function (el) { var s = status('buatinvoice'); s.pilih = s.pilih.filter(function (x) { return x !== el.value; }); if (el.checked) s.pilih.push(el.value); Layar.buatinvoice.sesudah(); };
KLIK.semuaInv = function () { var s = status('buatinvoice'), c = $$('.daftar-pilih input'); s.pilih = s.pilih.length === c.length ? [] : c.map(function (x) { return x.value; }); Aplikasi.gambar(); };
var Gambar = { isi: null };
function isiInvoice() { var s = status('buatinvoice'); return { id: s.id || undefined, no: s.no, tanggal: s.tgl, trx: s.pilih.slice().sort() }; }
function pdfInvoice(p, contoh) {
  var g = Gambar.isi ? Promise.resolve(Gambar.isi) : API.kirim('invoice.gambar', {}).then(function (r) { return (Gambar.isi = r.data); });
  return Promise.all([Pustaka.muat(), g]).then(function (x) { return PDF.invoice({ no: p.no, tanggal: p.tanggal, trx: p.trx.map(function (i) { return D.trxId[i]; }), setelan: D.setelan, gambar: x[1], contoh: contoh }); });
}
KLIK.lihatPdf = function (a, b) { var p = isiInvoice(); kerjakan(b, function () { return pdfInvoice(p, true).then(function (blob) { Berkas.tampil(blob, 'Pratinjau ' + p.no.replace(/\//g, '-') + '.pdf'); }); }); };
function selesaiInv(teks) { delete HST.buatinvoice; pergi('invoice'); pesan(teks); }
KLIK.simpanInv = function (a, b) { kerjakan(b, function () { return simpan('invoice.simpan', isiInvoice()).then(function () { selesaiInv('Draft invoice disimpan.'); }); }); };
KLIK.terbitInv = function () {
  var p = isiInvoice(), t = p.trx.map(function (i) { return D.trxId[i]; }), total = H.jumlah(t, 'p1'), belum = t.filter(function (x) { return !x.terkirim; }).length;
  if (Layar.buatinvoice.kurang()) { pesan('Lengkapi data rekening dan penanda tangan dulu.', true); return; }
  Dialog.tanya({ judul: 'Terbitkan ' + p.no + '?', isi: h`<p>Tagihan <span class="tebal">${H.rp(total)}</span> untuk ${t.length} transaksi. Eco Lab langsung dapat melihatnya dan menerima email. Biaya transaksinya terkunci.</p>${belum > 0 && h`<p class="galat">${belum} transaksi belum punya LHU Final.</p>`}`, ya: 'Terbitkan', lakukan: function (x, ref) { return pdfInvoice(p).then(Berkas.b64).then(function (b64) { return simpan('invoice.kirim', Object.assign({ b64: b64, total: total }, p), { ref: ref, batas: 180000 }); }).then(function () { selesaiInv('Invoice ' + p.no + ' sudah terbit.'); }); } });
};

/* ---------- piutang */
Layar.piutang = {
  judul: 'Piutang',
  gambar: function () {
    var a = H.piutang(D), eco = D.peran === 'ECOLAB', s = status('piutang', { umur: -1 }), total = H.jumlah(a.map(function (x) { return x.t; }), 'p1');
    var kel = H.UMUR.map(function (u) { var x = a.filter(function (y) { return y.umur >= u[1] && y.umur <= u[2]; }); return { nama: u[0], n: x.length, rp: H.jumlah(x.map(function (y) { return y.t; }), 'p1') }; });
    if (!a.length) return h`${kepala('Piutang')}${kosong('Tidak ada tagihan yang belum dibayar.')}`;
    var tampil = s.umur < 0 ? a : a.filter(function (y) { return y.umur >= H.UMUR[s.umur][1] && y.umur <= H.UMUR[s.umur][2]; });
    return h`${kepala('Piutang')}<section class="sorot"><div class="kiri"><div class="judul">${eco ? 'Belum dibayar ke EKALAB' : 'Belum diterima dari Eco Lab'}</div><div class="besar">${H.rp(total)}</div><div class="mut">${a.length} transaksi dari semua periode. Tertua ${a[0].umur} hari.</div></div>
    <div class="kiri" style="flex:2 1 300px"><dl class="rincian">${kel.map(function (k) { return h`<div><dt>${k.nama} (${k.n})</dt><dd class="angka">${H.rp(k.rp)}</dd></div>`; })}</dl></div></section>
    <div class="f" style="max-width:280px"><select id="fumur" aria-label="Umur tagihan" data-change="umur">${opsi([[-1, 'Semua umur']].concat(H.UMUR.map(function (u, i) { return [i, u[0]]; })), s.umur)}</select></div>
    ${tampil.length ? h`<div class="bungkus kartu"><table><thead><tr><th>Transaksi</th><th>Tenant</th><th class="kanan">Umur</th><th>Invoice</th><th class="kanan">Biaya (Rp)</th><th class="kanan">EKALAB (Rp)</th></tr></thead><tbody>${tampil.map(function (x) { return h`<tr data-klik="ke:transaksi/${x.t.id}"><th scope="row"><a href="#/transaksi/${x.t.id}">${x.t.id}</a><div class="mut">${H.tgl(x.t.tgl)}</div></th><td data-l="Tenant"><span>${x.t.namaT}</span></td><td class="kanan angka" data-l="Umur">${x.umur} hari</td><td data-l="Invoice"><span>${x.inv ? x.inv.no : 'Belum ditagih'}</span></td><td class="kanan angka" data-l="Biaya">${H.angka(x.t.biaya)}</td><td class="kanan angka tebal" data-l="EKALAB">${H.angka(x.t.p1)}</td></tr>`; })}</tbody></table></div>` : kosong('Tidak ada tagihan di kelompok umur ini.')}`;
  }
};
UBAH.umur = function (el) { status('piutang').umur = +el.value; Aplikasi.gambar(); };

/* ---------- rekonsiliasi */
function rentangPilih(s) { return s.per === 'bebas' ? { dari: s.dari, sampai: s.sampai } : H.rentang(s.per); }
Layar.rekonsiliasi = {
  judul: 'Rekonsiliasi',
  gambar: function () {
    var kini = D.trx.some(function (t) { return t.per === D.periodeKini; }) ? D.periodeKini : D.periode[1] || D.periodeKini, s = status('rekon', { per: kini, dari: H.rentang(kini).dari, sampai: H.rentang(kini).sampai }), r = rentangPilih(s), x = H.rekonsiliasi(D, r), eco = D.peran === 'ECOLAB', semuaP = x.isi.length ? x.isi[0].persen : Number(D.setelan.persen_pihak1), pr = x.total ? Math.round(x.p1 / x.total * 100) : semuaP;
    return h`<div class="kepala"><h1>Rekonsiliasi</h1></div><div class="kepala" style="align-items:end"><div class="baris" style="align-items:end"><div class="f"><label for="periode">Periode tutup buku</label><select id="periode" data-change="rekPer">${opsi(D.periode.map(function (p) { return [p, H.namaPeriode(p) + ' (' + H.tglRentang(H.rentang(p)) + ')']; }).concat(admin() ? [['bebas', 'Pilih tanggal sendiri']] : []), s.per)}</select></div>
    ${s.per === 'bebas' && h`<div class="f"><label for="rdari">Dari</label><input id="rdari" type="date" value="${s.dari}" data-change="rekTgl"></div><div class="f"><label for="rsampai">Sampai</label><input id="rsampai" type="date" value="${s.sampai}" data-change="rekTgl"></div>`}</div><button class="tb hijau" type="button" data-klik="cetakRekap" ${new Html(x.isi.length || x.lalu.length ? '' : 'disabled')}>Cetak rekap</button></div>
    <section class="sorot"><div class="kiri"><div class="judul">${eco ? 'Harus dibayar ke EKALAB untuk periode ini' : 'Belum diterima dari Eco Lab untuk periode ini'}</div><div class="besar">${H.rp(x.belumP1)}</div><div class="mut">${x.isi.length ? x.isi.length + ' transaksi, ' + (x.belum.length === x.isi.length ? 'semuanya belum dibayar' : x.belum.length ? x.belum.length + ' belum dibayar' : 'semuanya sudah dibayar') : 'Belum ada transaksi di periode ini'}</div>
    ${x.total > 0 && h`<div class="porsi" style="grid-template-columns:${pr}fr ${100 - pr}fr"><i>${pr}%</i><i>${100 - pr}%</i><span>EKALAB<br><span class="angka">${H.rp(x.p1)}</span></span><span>Wahana Eco Lab<br><span class="angka">${H.rp(x.p2)}</span></span></div><dl class="rincian"><div><dt>Total kerjasama</dt><dd class="angka">${H.rp(x.total)}</dd></div><div><dt>Porsi EKALAB sudah dibayar</dt><dd class="angka">${H.rp(x.lunasP1)}</dd></div></dl>`}</div>
    <div class="kananan ${x.lalu.length ? '' : 'aman'}"><div><div class="judul">Belum dibayar dari periode sebelumnya</div><div class="sedang">${H.rp(x.laluP1)}</div><div>${x.lalu.length ? x.lalu.length + ' transaksi, ' + H.tgl(x.lalu[0].tgl, true) + (x.lalu.length > 1 ? ' sampai ' + H.tgl(x.lalu[x.lalu.length - 1].tgl, true) : '') : 'Tidak ada tunggakan'}</div></div><div style="border-top:1px solid currentColor;padding-top:14px"><div>Total sampai periode ini</div><div class="sedang" style="font-size:22px">${H.rp(x.belumP1 + x.laluP1)}</div></div></div></section>
    <section class="bagian"><h2>Rincian transaksi</h2>${x.isi.length ? tabelRekap(x.isi, x) : kosong('Belum ada transaksi di periode ini.')}</section>
    ${x.lalu.length > 0 && h`<section class="bagian"><h2>Piutang periode sebelumnya</h2>${tabelRekap(x.lalu)}</section>`}`;
  }
};
function tabelRekap(a, x) {
  x = x || { sampel: H.jumlah(a, 'sampel'), total: H.jumlah(a, 'biaya'), p1: H.jumlah(a, 'p1'), p2: H.jumlah(a, 'p2') };
  return h`<div class="bungkus kartu"><table><thead><tr><th>Transaksi</th><th>Tenant</th><th class="kanan">Biaya (Rp)</th><th class="kanan">EKALAB (Rp)</th><th class="kanan">Eco Lab (Rp)</th><th>Invoice</th><th>Status</th></tr></thead><tbody>${a.map(function (t) { return h`<tr data-klik="ke:transaksi/${t.id}"><th scope="row"><a href="#/transaksi/${t.id}">${t.id}</a><div class="mut">${H.tgl(t.tgl)}</div></th><td data-l="Tenant"><span>${t.namaT}</span></td><td class="kanan angka" data-l="Biaya">${H.angka(t.biaya)}</td><td class="kanan angka tebal" data-l="EKALAB">${H.angka(t.p1)}</td><td class="kanan angka" data-l="Eco Lab">${H.angka(t.p2)}</td><td data-l="Invoice">${t.noInv ? t.noInv.split('/')[0] : h`<span class="mut">Belum ada</span>`}</td><td data-l="Status">${stBayar(t)}</td></tr>`; })}</tbody><tfoot><tr><th scope="row">Total</th><td class="hp-tidak"></td><td class="kanan angka" data-l="Biaya">${H.angka(x.total)}</td><td class="kanan angka" data-l="EKALAB">${H.angka(x.p1)}</td><td class="kanan angka" data-l="Eco Lab">${H.angka(x.p2)}</td><td class="hp-tidak"></td><td class="hp-tidak"></td></tr></tfoot></table></div>`;
}
UBAH.rekPer = function (el) { status('rekon').per = el.value; Aplikasi.gambar(); };
UBAH.rekTgl = function (el) { var s = status('rekon'); if (!el.value) return; s[el.id.slice(1)] = el.value; if (s.dari > s.sampai) s[el.id === 'rdari' ? 'sampai' : 'dari'] = el.value; Aplikasi.gambar(); };
KLIK.cetakRekap = function (a, b) {
  var s = status('rekon'), r = rentangPilih(s), x = H.rekonsiliasi(D, r), judul = s.per === 'bebas' ? H.tglRentang(r) : H.namaPeriode(s.per);
  kerjakan(b, function () { return Pustaka.muat().then(function () { Berkas.tampil(PDF.rekap({ judul: judul, rentang: H.tglRentang(r), data: x, setelan: D.setelan }), 'Rekap ' + judul + '.pdf'); }); });
};
