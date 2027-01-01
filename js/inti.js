/**
 * inti.js — penghubung API, penyimpan data, router, dialog, dan pesan.
 * Seluruh data yang boleh dilihat pengguna diambil sekali, lalu semua layar dihitung di browser. Pindah menu tidak menunggu server.
 */
'use strict';
var Aplikasi = {}, Layar = {}, KLIK = {}, KIRIM = {}, UBAH = {};
var URL_API = (window.APP_CONFIG && APP_CONFIG.GAS_URL) || '';

/* ---------- pembuat HTML yang selalu meng-escape isi, sehingga nama apa pun aman ditampilkan */
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function Html(s) { this.s = s; }
function keHtml(v) { return v instanceof Html ? v.s : Array.isArray(v) ? v.map(keHtml).join('') : v === false || v === null || v === undefined ? '' : esc(v); }
function h(p) { var s = p[0]; for (var i = 1; i < p.length; i++) s += keHtml(arguments[i]) + p[i]; return new Html(s); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function pasang(el, html) { el.innerHTML = keHtml(html); return el; }
function uuid() { return crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function ingat(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* penyimpanan penuh atau diblokir: aplikasi tetap berjalan */ } return null; }

/* ---------- API */
function Galat(kode, pesan, data) { this.kode = kode; this.message = pesan; this.data = data; }
Galat.prototype = Object.create(Error.prototype);
var API = {
  token: ingat('token') || '',
  /** Semua permintaan aman diulang: aksi baca tidak mengubah data, aksi tulis membawa ref sehingga server tidak menyimpannya dua kali. */
  kirim: function (action, payload, o) {
    o = o || {};
    if (!/^https?:\/\//.test(URL_API)) return Promise.reject(new Galat('CONFIG', 'Alamat server belum diisi di js/config.js.'));
    var badan = JSON.stringify({ action: action, token: API.token, payload: payload || {}, ref: o.ref }), token = API.token;
    function coba(n) {
      var ctl = new AbortController(), batas = setTimeout(function () { ctl.abort(); }, o.batas || 60000);
      return fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: badan, redirect: 'follow', signal: ctl.signal }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (t) {
        clearTimeout(batas);
        try { return JSON.parse(t); } catch (e) { throw new Error('Balasan server bukan data aplikasi.'); }
      }).then(function (res) {
        if (!res.ok && res.error && res.error.code === 'SIBUK' && n < 3) return jeda(800 * (n + 1)).then(function () { return coba(n + 1); });
        return res;
      }, function (e) {
        clearTimeout(batas);
        if (n < 2 && o.ulang !== false) return jeda(900 * (n + 1)).then(function () { return coba(n + 1); });
        throw new Galat('JARINGAN', navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.');
      });
    }
    return coba(0).then(function (res) {
      if (res.nq > 0) setTimeout(function () { API.kirim('notif.kuras', {}, { diam: true, ulang: false }).catch(function () { }); }, 300);
      if (res.ok) return res;
      var e = res.error || {};
      if (e.code === 'SESI_HABIS' && token && token === API.token) Aplikasi.keluar(e.message);
      if (e.code === 'GANTI_SANDI') Aplikasi.wajibGanti();
      throw new Galat(e.code, e.message, e.data);
    });
  }
};

/* ---------- data */
var D = null;                                   // data siap pakai (lihat Hitung.siapkan)
var Data = {
  v: null, saya: null, mentah: null, waktu: 0, janji: null,
  terima: function (r) {
    if (!r) return false;
    Data.waktu = Date.now();
    if (r.sama) return false;
    Data.v = r.v; Data.saya = r.saya; Data.mentah = r.isi;
    D = Hitung.siapkan(r.isi, r.saya);
    clearTimeout(Data.t); Data.t = setTimeout(function () { if (API.token) ingat('data', JSON.stringify({ v: Data.v, saya: Data.saya, isi: Data.mentah })); }, 200);
    return true;
  },
  pulihkan: function () { try { var x = JSON.parse(ingat('data')); return !!(x && x.isi) && Data.terima(x); } catch (e) { return false; } },
  /** Ambil yang terbaru di latar. Bila tidak ada perubahan, server hanya membalas "sama". */
  segarkan: function (paksa) {
    if (Data.janji) return Data.janji;
    var awal = Data.v;
    Data.janji = API.kirim('data.awal', { v: paksa ? null : Data.v, segar: !!paksa }).then(function (res) {
      Data.janji = null;
      if (Data.v !== awal) return false;        // sudah ada data lebih baru dari hasil simpan
      return Data.terima(res.data);
    }, function (e) { Data.janji = null; throw e; });
    return Data.janji;
  }
};
/** Simpan: hasil dan data terbaru datang dalam satu balasan, lalu layar digambar ulang. */
function simpan(action, payload, o) {
  o = o || {};
  var p = Object.assign({}, payload, { _sesudah: [['data.awal', { v: Data.v }]] });
  return API.kirim(action, p, { ref: o.ref || uuid(), batas: o.batas }).then(function (res) {
    var s = res.sesudah && res.sesudah[0];
    if (s && s.ok) Data.terima(s.data); else Data.segarkan().then(Aplikasi.gambar, function () { });
    Admin.basi = true;
    Aplikasi.gambar();
    return res.data;
  }, function (e) {
    if (e.kode === 'BENTROK') Data.segarkan().then(Aplikasi.gambar, function () { });
    throw e;
  });
}
/** Menjalankan aksi dari tombol: tombol berputar, kesalahan tampil di tempatnya, dan nama yang mirip ditanyakan. */
function kerjakan(tombol, janji, o) {
  o = o || {};
  var wadah = (tombol && (tombol.closest('form') || tombol.closest('.dlg'))) || null, g = wadah && $('.galat', wadah);
  if (g) g.hidden = true;
  if (tombol) { tombol.disabled = true; tombol.setAttribute('data-sibuk', ''); }
  return janji().then(function (r) {
    if (o.sukses) pesan(o.sukses);
    if (o.tutup) Dialog.tutup();
    return r;
  }, function (e) {
    if (e.kode === 'MIRIP' && o.mirip) return o.mirip(e);
    if (e.kode === 'SESI_HABIS') return null;
    if (g && g.isConnected) { g.textContent = e.message; g.hidden = false; g.scrollIntoView({ block: 'nearest' }); } else pesan(e.message, true);
    if (o.gagal) o.gagal(e);
    return null;
  }).finally(function () { if (tombol) { tombol.disabled = false; tombol.removeAttribute('data-sibuk'); } });
}
function pesan(t, lama) { var el = pasang($('#toast'), h`<div>${t}</div>`); clearTimeout(pesan.t); pesan.t = setTimeout(function () { el.innerHTML = ''; }, lama ? 7000 : 3200); }

/* ---------- pekerjaan di latar (unggah): pengguna boleh berpindah menu */
var Tugas = {
  n: 0,
  jalankan: function (judul, janji, sukses) {
    var id = 'tg' + (++Tugas.n), el = document.createElement('div'); el.id = id; $('#tugas').appendChild(el); Tugas.aktif = (Tugas.aktif || 0) + 1;
    pasang(el, h`<span class="tebal">${judul}</span><span class="jalan"></span>`);
    janji().then(function (r) { el.remove(); pesan(typeof sukses === 'function' ? sukses(r) : sukses); }, function (e) {
      pasang(el, h`<span class="tebal">${judul} gagal</span><span>${e.message}</span><span class="baris"><button class="tb kecil" type="button">Coba lagi</button><button class="tb kecil" type="button">Tutup</button></span>`);
      var b = $$('button', el);
      b[0].onclick = function () { el.remove(); Tugas.jalankan(judul, janji, sukses); };
      b[1].onclick = function () { el.remove(); };
    }).finally(function () { Tugas.aktif--; });
  }
};
window.addEventListener('beforeunload', function (e) { if (Tugas.aktif) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- dialog */
var Dialog = {
  buka: function (html, lebar) { var d = $('#dialog'); d.className = lebar ? 'lebar' : ''; pasang(d, h`<div class="dlg">${html}</div>`); if (!d.open) d.showModal(); d.scrollTop = 0; return d; },
  tutup: function () { var d = $('#dialog'); if (d.open) d.close(); },
  /** Konfirmasi; bila perluAlasan, kotak alasan wajib diisi. */
  tanya: function (o) {
    var d = Dialog.buka(h`<h2>${o.judul}</h2>${o.isi}${o.alasan && h`<div class="f"><label for="alasan">${o.alasan}</label><textarea id="alasan" maxlength="300"></textarea></div>`}<p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb ${o.merah ? 'merah' : 'hijau'}" type="button" id="ya">${o.ya}</button></div>`);
    $('#ya', d).onclick = function () {
      var al = $('#alasan', d), b = this, ref = b.ref || (b.ref = uuid());
      kerjakan(b, function () { return o.lakukan(al ? al.value : '', ref); }, { sukses: o.sukses, tutup: true });
    };
  }
};
KLIK.tutup = function () { Dialog.tutup(); };
document.addEventListener('close', function (e) { if (e.target.id === 'dialog') { var s = e.target.sumber; e.target.innerHTML = ''; if (s) { URL.revokeObjectURL(s); e.target.sumber = null; } } }, true);

/* ---------- router & kejadian */
var Rute = { nama: '', arg: '', q: {} }, HST = {};       // HST: isian saringan tiap layar, tetap ada saat kembali ke menu
function status(nama, awal) { return HST[nama] || (HST[nama] = Object.assign({}, awal)); }
function bacaRute() {
  var a = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  return { nama: a[0] || 'dashboard', arg: a.slice(1).join('/') };
}
function pergi(t) { if (location.hash === '#/' + t) Aplikasi.gambar(); else location.hash = '#/' + t; }
Aplikasi.gambar = function (pindah) {
  var app = $('#app');
  if (!API.token || !Data.saya) return;
  if (!D) return;
  var r = bacaRute(), L = Layar[r.nama];
  if (!L || (L.peran && L.peran.indexOf(D.peran) < 0)) { r = { nama: 'dashboard', arg: '' }; L = Layar.dashboard; }
  var ganti = pindah === true && (r.nama !== Rute.nama || r.arg !== Rute.arg); Rute = r;
  if (!$('.rangka', app)) pasang(app, Kerangka.semua());
  Kerangka.menu(r.nama);
  var fokus = document.activeElement, fid = fokus && fokus.id, sel = fokus && 'selectionStart' in fokus ? [fokus.selectionStart, fokus.selectionEnd] : null, y = window.scrollY;
  document.title = L.judul + ' · EAELAB Pro';
  if (!ganti && L.jaga && L.jaga()) { if (L.segarkan) L.segarkan(); return; }              // formulir yang sedang diisi tidak digambar ulang
  pasang($('#isi'), L.gambar(r.arg));
  if (L.sesudah) L.sesudah(r.arg, ganti);
  if (ganti) window.scrollTo(0, 0);
  else {
    window.scrollTo(0, y);
    if (fid && document.activeElement !== fokus) { var b = document.getElementById(fid); if (b) { b.focus({ preventScroll: true }); if (sel) try { b.setSelectionRange(sel[0], sel[1]); } catch (e) { /* jenis isian tanpa posisi kursor */ } } }
  }
};
window.addEventListener('hashchange', function () { Dialog.tutup(); Aplikasi.gambar(true); });
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-klik]');
  if (!b || b.disabled) return;
  var dalam = e.target.closest('a,button,input,label');
  if (b.tagName === 'TR' && dalam && b.contains(dalam)) return;
  var a = b.getAttribute('data-klik').split(':'), f = KLIK[a[0]];
  if (f) { if (b.tagName === 'A') e.preventDefault(); f(a.slice(1).join(':'), b, e); }
});
document.addEventListener('submit', function (e) { var f = KIRIM[e.target.getAttribute('data-kirim')]; e.preventDefault(); if (f) f(e.target, e.submitter || $('[type=submit]', e.target)); });
['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { var n = e.target.getAttribute && e.target.getAttribute('data-' + ev); if (n && UBAH[n]) UBAH[n](e.target); }); });

/* ---------- masuk, keluar, mulai */
var LOGO = '<path d="M31 2h38a6 6 0 0 1 0 12h-4v26l29 50a12 12 0 0 1-10 18H16A12 12 0 0 1 6 90l29-50V14h-4a6 6 0 0 1 0-12z"/><path class="aksen" d="M31 66h38l15 26a4 4 0 0 1-3 6H19a4 4 0 0 1-3-6z"/>';
/** Bingkai halaman masuk: panel merek di kiri (di atas pada HP), formulir di kanan. */
function bingkaiMasuk(form) {
  var logo = function (k) { return new Html('<svg class="' + k + '" viewBox="0 0 100 110" aria-hidden="true">' + LOGO + '</svg>'); };
  return h`<div class="gerbang"><header class="papan">${logo('hias')}<div class="papan-merek">${logo('logo')}<span><b>EAELAB Pro</b><span>Laboratorium Lingkungan</span></span></div><p class="papan-judul">Kerjasama pengujian laboratorium dalam satu tempat.</p></header><main class="masuk">${form}</main></div>`;
}
function layarMasuk(info) {
  pasang($('#app'), bingkaiMasuk(h`<form data-kirim="masuk" autocomplete="on"><div><h1>Masuk</h1><p class="mut">${info || 'Gunakan akun yang diberikan Admin.'}</p></div>
  <div class="f"><label for="username">Username</label><input id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
  <div class="f"><label for="sandi">Sandi</label>${isianSandi('sandi', 'current-password')}</div>
  <p class="galat" hidden></p><button class="tb hijau" type="submit">Masuk</button><p class="mut kaki-masuk">Lupa sandi? Hubungi Admin untuk mengatur ulang.</p></form>`));
  document.title = 'Masuk · EAELAB Pro'; $('#username').focus();
}
function isianSandi(id, ac) { return h`<div class="sandi"><input id="${id}" name="${id}" type="password" autocomplete="${ac}" required><button type="button" data-klik="lihatSandi" aria-label="Tampilkan sandi">Lihat</button></div>`; }
KLIK.lihatSandi = function (a, b) { var i = b.previousElementSibling, t = i.type === 'password'; i.type = t ? 'text' : 'password'; b.textContent = t ? 'Tutup' : 'Lihat'; };
KIRIM.masuk = function (f, b) {
  kerjakan(b, function () {
    return API.kirim('auth.login', { username: f.username.value, sandi: f.sandi.value, _sesudah: [['data.awal', {}]] }).then(function (res) {
      Aplikasi.pakai(res.data);
      if (res.data.saya.wajibGanti) return Aplikasi.wajibGanti();
      var s = res.sesudah && res.sesudah[0];
      if (s && s.ok) { Data.terima(s.data); Aplikasi.gambar(true); return null; }
      return Data.segarkan().then(function () { Aplikasi.gambar(true); });
    });
  });
};
Aplikasi.pakai = function (d) { API.token = d.token; ingat('token', d.token); };
function layarGanti(wajib) {
  return h`<div class="f"><label for="lama">${wajib ? 'Sandi awal' : 'Sandi sekarang'}</label>${isianSandi('lama', 'current-password')}</div>
  <div class="f"><label for="baru">Sandi baru</label>${isianSandi('baru', 'new-password')}<small>Minimal 8 karakter.</small></div>
  <div class="f"><label for="baru2">Ulangi sandi baru</label>${isianSandi('baru2', 'new-password')}</div><p class="galat" hidden></p>`;
}
Aplikasi.wajibGanti = function () {
  if ($('form[data-kirim=gantiSandi]')) return;
  Dialog.tutup();
  pasang($('#app'), bingkaiMasuk(h`<form data-kirim="gantiSandi"><div><h1>Buat sandi baru</h1><p class="mut">Sandi awal hanya dipakai sekali. Setelah ini, hanya Anda yang mengetahui sandi Anda.</p></div>${layarGanti(true)}<button class="tb hijau" type="submit">Simpan dan lanjut</button><button class="tautan" type="button" data-klik="keluar">Keluar</button></form>`));
};
KIRIM.gantiSandi = function (f, b) {
  kerjakan(b, function () {
    if (f.baru.value !== f.baru2.value) return Promise.reject(new Galat('VALIDASI', 'Kedua sandi baru belum sama.'));
    return API.kirim('auth.gantiSandi', { lama: f.lama.value, baru: f.baru.value, _sesudah: [['data.awal', {}]] }).then(function (res) {
      Aplikasi.pakai(res.data); if (res.sesudah && res.sesudah[0].ok) Data.terima(res.sesudah[0].data);
      Dialog.tutup(); $('#app').innerHTML = ''; Aplikasi.gambar(true);
    });
  }, { sukses: 'Sandi sudah diganti.' });
};
KLIK.gantiSandi = function () { Dialog.buka(h`<form data-kirim="gantiSandi" class="dlg" style="padding:0"><h2>Ganti sandi</h2>${layarGanti(false)}<div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan</button></div></form>`); };
KLIK.keluar = function () { if (API.token) API.kirim('auth.logout', {}, { ulang: false }).catch(function () { }); Aplikasi.keluar(); };
Aplikasi.keluar = function (info) {
  API.token = ''; clearTimeout(Data.t); Data.v = Data.saya = Data.mentah = Data.janji = null; D = null; HST = {}; Rute = { nama: '', arg: '' }; Berkas.simpanan = {}; Admin.lupa();
  ingat('token', null); ingat('data', null); Dialog.tutup(); layarMasuk(info);
};
Aplikasi.mulai = function () {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.TANPA_SW) navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn(e); });
  if (!/^https?:\/\//.test(URL_API)) { pasang($('#app'), h`<div class="masuk"><div class="panel"><h2>Alamat server belum diisi</h2><p>Buka <b>js/config.js</b>, lalu tempel URL Web App Google Apps Script yang berakhiran <b>/exec</b>.</p></div></div>`); return; }
  if (!API.token) { layarMasuk(); fetch(URL_API + '?w=1', { mode: 'no-cors' }).catch(function () { }); }          // server mulai bersiap selagi pengguna mengetik
  else if (Data.pulihkan()) { Aplikasi.gambar(true); Data.segarkan().then(function (b) { if (b) Aplikasi.gambar(); }, function () { }); }
  else {
    pasang($('#app'), h`<div class="masuk"><p class="mut">Memuat data…</p></div>`);
    Data.segarkan().then(function () { $('#app').innerHTML = ''; Aplikasi.gambar(true); }, function (e) {
      if (!API.token || e.kode === 'GANTI_SANDI') return;
      pasang($('#app'), h`<div class="masuk"><div class="panel bagian"><h2>Belum bisa memuat data</h2><p>${e.message}</p><button class="tb hijau" type="button" onclick="location.reload()">Coba lagi</button></div></div>`);
    });
  }
  /* data baru dari pihak lain muncul sendiri: diperiksa tiap menit dan saat kembali ke aplikasi, hanya bila layar terlihat */
  function periksa(umur) { if (API.token && D && !document.hidden && Date.now() - Data.waktu > umur) Data.segarkan().then(function (b) { if (b) Aplikasi.gambar(); }, function () { }); }
  setInterval(function () { periksa(55000); }, 60000);
  document.addEventListener('visibilitychange', function () { periksa(15000); });
  window.addEventListener('online', function () { periksa(0); });
};

/* ---------- tema */
function tema() { var t = document.documentElement.getAttribute('data-tema'); return t || 'otomatis'; }
function pilihTema() { return h`<div class="pilih tema" role="group" aria-label="Mode tampilan">${[['terang', 'Terang'], ['gelap', 'Gelap'], ['otomatis', 'Otomatis']].map(function (x) { return h`<button type="button" data-klik="tema:${x[0]}" aria-pressed="${tema() === x[0]}">${x[1]}</button>`; })}</div>`; }
KLIK.tema = function (t) {
  if (t === 'otomatis') document.documentElement.removeAttribute('data-tema'); else document.documentElement.setAttribute('data-tema', t);
  try { if (t === 'otomatis') localStorage.removeItem('tema'); else localStorage.setItem('tema', t); } catch (e) { /* pilihan hanya berlaku sampai halaman ditutup */ }
  $$('[data-klik^="tema:"]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-klik') === 'tema:' + t); });
};

/* ---------- berkas */
var Berkas = {
  simpanan: {},
  MAKS: 5 * 1024 * 1024,
  /** Membaca berkas pilihan. Foto yang lebih dari 5 MB diperkecil dulu di perangkat. */
  baca: function (f) {
    if (!f) return Promise.reject(new Galat('VALIDASI', 'Pilih berkas lebih dulu.'));
    var gambar = /^image\/(png|jpeg)$/.test(f.type);
    if (!gambar && f.type !== 'application/pdf') return Promise.reject(new Galat('VALIDASI', 'Berkas harus PDF, PNG, atau JPG.'));
    if (f.size > Berkas.MAKS && !gambar) return Promise.reject(new Galat('VALIDASI', 'Ukuran PDF ' + (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB. Maksimal 5 MB.'));
    return (f.size > Berkas.MAKS ? Berkas.kecilkan(f) : Promise.resolve(f)).then(Berkas.b64);
  },
  b64: function (blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result.slice(r.result.indexOf(',') + 1)); }; r.onerror = function () { no(new Galat('VALIDASI', 'Berkas tidak dapat dibaca.')); }; r.readAsDataURL(blob); }); },
  kecilkan: function (f) {
    return createImageBitmap(f).then(function (g) {
      var s = Math.min(1, 2400 / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = g.width * s; c.height = g.height * s;
      c.getContext('2d').drawImage(g, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .85); });
    }).then(function (b) { if (!b || b.size > Berkas.MAKS) throw new Galat('VALIDASI', 'Gambar terlalu besar. Maksimal 5 MB.'); return b; }, function () { throw new Galat('VALIDASI', 'Gambar tidak dapat dibaca.'); });
  },
  keBlob: function (b64, mime) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: mime }); },
  /** Membuka berkas di dalam aplikasi. Yang sudah pernah dibuka langsung tampil tanpa mengunduh ulang. */
  buka: function (aksi, id, tombol) {
    var k = aksi + id, ada = Berkas.simpanan[k];
    if (ada) return Berkas.tampil(ada.blob, ada.nama);
    if (tombol) { tombol.disabled = true; tombol.setAttribute('data-sibuk', ''); }
    return API.kirim(aksi, { id: id }).then(function (r) {
      var b = { blob: Berkas.keBlob(r.data.b64, r.data.mime), nama: r.data.nama };
      Berkas.simpanan[k] = b; Berkas.tampil(b.blob, b.nama);
    }).catch(function (e) { if (e.kode !== 'SESI_HABIS') pesan(e.message, true); }).finally(function () { if (tombol) { tombol.disabled = false; tombol.removeAttribute('data-sibuk'); } });
  },
  tampil: function (blob, nama) {
    var url = URL.createObjectURL(blob), pdf = blob.type === 'application/pdf', bisa = !pdf || (window.self === window.top && navigator.pdfViewerEnabled !== false && window.innerWidth > 760);   // di dalam Google Sites, PDF dibuka di tab baru
    var d = Dialog.buka(h`<h2>${nama}</h2>${pdf ? (bisa ? h`<iframe title="${nama}" src="${url}"></iframe>` : h`<p>Berkas siap dibuka.</p>`) : h`<img alt="${nama}" src="${url}">`}<div class="baris"><button class="tb" type="button" data-klik="tutup">Tutup</button>${!bisa && h`<a class="tb" href="${url}" target="_blank" rel="noopener">Buka di tab baru</a>`}<a class="tb hijau" href="${url}" download="${nama}">Unduh</a></div>`, true);
    d.sumber = url;
  }
};
KLIK.buka = function (a, b) { var x = a.split(','); Berkas.buka(x[0], x[1], b); };
/** Memuat pembuat PDF hanya saat diperlukan. */
var Pustaka = {
  janji: null,
  muat: function () {
    function s(u) { return new Promise(function (ok, no) { var e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = function () { no(new Galat('JARINGAN', 'Pembuat PDF gagal dimuat. Periksa koneksi.')); }; document.head.appendChild(e); }); }
    if (window.PDF) return Promise.resolve();
    if (!Pustaka.janji) Pustaka.janji = Promise.all(['js/vendor/jspdf.min.js', 'js/vendor/huruf-pdf.js', 'js/pdf.js'].map(s)).catch(function (e) { Pustaka.janji = null; throw e; });
    return Pustaka.janji;
  }
};
