/**
 * admin.js — layar khusus Admin: Pengaturan (pengguna, perusahaan, tagihan, email, migrasi) dan Audit Log.
 */
'use strict';
var Admin = {
  isi: null, basi: true, audit: null,
  lupa: function () { Admin.isi = Admin.audit = null; Admin.basi = true; Gambar.isi = null; Riwayat = {}; },
  muat: function () { Admin.basi = false; return API.kirim('master.daftar', {}).then(function (r) { Admin.isi = r.data; if (Rute.nama === 'master') Aplikasi.gambar(); }, function (e) { Admin.basi = true; if ($('#master')) pasang($('#master'), h`<p class="galat">${e.message}</p>`); }); }
};
var PERAN = { ADMIN: 'Admin', EKALAB: 'EKALAB', ECOLAB: 'Wahana Eco Lab' };
var TAB = [['pengguna', 'Pengguna'], ['perusahaan', 'Perusahaan'], ['tagihan', 'Tagihan dan invoice'], ['email', 'Email'], ['migrasi', 'Pindah data lama']];
Layar.master = {
  judul: 'Pengaturan', peran: ['ADMIN'],
  gambar: function (tab) { tab = TAB.some(function (t) { return t[0] === tab; }) ? tab : 'pengguna'; return h`${kepala('Pengaturan')}<div class="pilih" style="justify-self:start">${TAB.map(function (t) { return h`<button type="button" data-klik="ke:master/${t[0]}" aria-pressed="${t[0] === tab}">${t[1]}</button>`; })}</div><div id="master" class="bagian">${Admin.isi ? Tab[tab](Admin.isi) : h`<div class="tulang"><i style="height:64px"></i><i style="height:220px"></i></div>`}</div>`; },
  sesudah: function () { if (Admin.basi) Admin.muat(); },
  jaga: function () { var f = $('#master form'); return !!f && f.hasAttribute('data-diubah'); }
};
document.addEventListener('input', function (e) { var f = e.target.closest && e.target.closest('#master form'); if (f) f.setAttribute('data-diubah', ''); });
var Tab = {
  pengguna: function (m) {
    return h`<div class="kepala"><p>Buat akun untuk setiap orang, lalu berikan username dan sandi awalnya langsung.</p><button class="tb hijau" type="button" data-klik="akun:">Tambah akun</button></div>
    <div class="bungkus kartu"><table><thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Email</th><th>Status</th></tr></thead><tbody>${m.pengguna.map(function (u) { return h`<tr data-klik="akun:${u.username}"><th scope="row"><button class="tautan" type="button" data-klik="akun:${u.username}">${u.username}</button></th><td data-l="Nama">${u.nama}</td><td data-l="Peran">${PERAN[u.peran]}</td><td data-l="Email"><span>${u.email || h`<span class="mut">Belum diisi</span>`}${u.email && !u.terimaEmail && h`<br><span class="mut">Tidak menerima pemberitahuan</span>`}</span></td><td data-l="Status">${!u.aktif ? h`<span class="st">Nonaktif</span>` : u.wajibGanti ? h`<span class="st proses">Belum ganti sandi awal</span>` : h`<span class="st lunas">Aktif</span>`}</td></tr>`; })}</tbody></table></div>`;
  },
  perusahaan: function (m) {
    return h`<p>Gabungkan nama yang sama tetapi ditulis berbeda, supaya laporan rapi. Tulisan asli di spreadsheet tetap tersimpan.</p>${['tenant', 'customer'].map(function (j) {
      var a = m.perusahaan.filter(function (p) { return p.jenis === j; }).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
      return h`<h2>${j === 'tenant' ? 'Tenant' : 'Customer'}</h2><div class="bungkus kartu"><table><thead><tr><th>Nama resmi</th><th>Tulisan lain</th><th class="kanan">Transaksi</th></tr></thead><tbody>${a.map(function (p) { return h`<tr data-klik="usaha:${p.id}"><th scope="row" style="white-space:normal"><button class="tautan" type="button" data-klik="usaha:${p.id}">${p.nama}</button></th><td data-l="Tulisan lain"><span>${p.alias.join(', ')}</span></td><td class="kanan" data-l="Transaksi">${D.semua.filter(function (t) { return t.idT === p.id || t.idC === p.id; }).length}</td></tr>`; })}</tbody></table></div>`;
    })}`;
  },
  tagihan: function (m) {
    var s = D.setelan, f = function (k, l, o) { o = o || {}; return h`<div class="f"><label for="s_${k}">${l}</label><input id="s_${k}" name="${k}" value="${s[k]}" ${new Html(o.a || '')} autocomplete="off">${o.k && h`<small>${o.k}</small>`}</div>`; };
    return h`<form class="bagian" data-kirim="setelan" style="gap:22px"><div class="kolom2"><section class="panel bagian"><h2>Aturan</h2>${f('biaya_min', 'Biaya minimum pesanan (Rp)', { a: 'inputmode="numeric"' })}${f('persen_pihak1', 'Porsi EKALAB (%)', { a: 'inputmode="numeric"', k: 'Hanya berlaku untuk pesanan baru.' })}${f('nomor_q_terakhir', 'Nomor Q terakhir di luar aplikasi', { a: 'inputmode="numeric"', k: 'Nomor berikutnya diusulkan mulai Q' + D.nomorQ + '.' })}${f('url_aplikasi', 'Alamat aplikasi', { k: 'Dipakai untuk tombol di email. Contoh: https://sites.google.com/view/nama/halaman' })}</section>
    <section class="panel bagian"><h2>Rekening dan penanda tangan</h2>${f('bank_nama', 'Bank')}${f('bank_rekening', 'Nomor rekening')}${f('bank_pemilik', 'Atas nama')}${f('ttd_nama', 'Nama penanda tangan')}${f('ttd_jabatan', 'Jabatan')}</section>
    <section class="panel bagian"><h2>EKALAB</h2>${f('eka_nama', 'Nama perusahaan')}${f('eka_alamat', 'Alamat')}${f('eka_telp', 'Telepon')}</section><section class="panel bagian"><h2>Penerima tagihan</h2>${f('eco_nama', 'Nama')}${f('eco_alamat', 'Alamat')}${f('eco_telp', 'Telepon')}</section></div><p class="galat" hidden></p><div><button class="tb hijau" type="submit">Simpan pengaturan</button></div></form>
    <section class="panel bagian"><h2>Gambar invoice</h2><p>Disimpan privat di Google Drive. Tanda tangan dan stempel hanya dipakai saat menerbitkan invoice.</p><div class="kolom2">${[['kop', 'Kop dan hiasan halaman', 'Satu gambar selebar halaman A4.'], ['ttd', 'Tanda tangan dan stempel', 'PNG berlatar transparan.']].map(function (g) { return h`<div class="f"><span class="label">${g[1]}</span><small>${g[2]} ${m.gambar[g[0]] ? 'Sudah terpasang.' : 'Belum ada.'}</small><input type="file" aria-label="${g[1]}" accept="image/png,image/jpeg" data-change="gambarInv" data-jenis="${g[0]}"></div>`; })}</div></section>`;
  },
  email: function (m) {
    return h`<p>Email dikirim otomatis beberapa detik setelah kejadian. Yang gagal dicoba lagi sampai 5 kali.</p>${m.email.length ? h`<div class="bungkus kartu"><table><thead><tr><th>Waktu</th><th>Isi</th><th>Penerima</th><th>Status</th></tr></thead><tbody>${m.email.map(function (e) { return h`<tr><td data-l="Waktu" class="angka">${H.jam(e.waktu)}</td><td data-l="Isi"><span>${e.subjek}</span></td><td data-l="Penerima"><span>${e.penerima.split(',').join(', ')}</span></td><td data-l="Status"><span><span class="st ${e.status === 'Terkirim' ? 'lunas' : e.status === 'Gagal' ? 'belum' : ''}">${e.status}</span>${e.galat && h`<br><span class="mut">${e.galat}</span>`}${e.status === 'Gagal' && h`<br><button class="tautan" type="button" data-klik="ulangEmail:${e.id}">Kirim ulang</button>`}</span></td></tr>`; })}</tbody></table></div>` : kosong('Belum ada email.')}`;
  },
  migrasi: function (m) {
    return h`<div class="panel borang"><p>Menyalin transaksi, tautan dokumen, dan Audit Log dari spreadsheet aplikasi lama. Spreadsheet lama hanya dibaca, tidak diubah. Boleh dijalankan lagi untuk mengambil data susulan.</p>${m.migrasi && h`<p class="tebal">Terakhir dijalankan ${H.jam(m.migrasi)}.</p>`}
    <form class="bagian" data-kirim="migrasi"><div class="f"><label for="sumber">Tautan spreadsheet lama</label><input id="sumber" name="sumber" placeholder="https://docs.google.com/spreadsheets/d/…" autocomplete="off" required></div><p class="galat" hidden></p><div class="baris"><button class="tb" type="submit" value="pindai">Periksa dulu</button><button class="tb hijau" type="submit" value="jalankan" disabled id="jalankan">Salin sekarang</button></div></form><div id="hasilMigrasi"></div></div>
    <div class="panel borang"><h2>Setelah mengubah spreadsheet secara langsung</h2><p>Aplikasi menyimpan salinan data supaya cepat. Tekan tombol ini agar perubahan di spreadsheet langsung terbaca.</p><div><button class="tb" type="button" data-klik="segarkanSistem">Baca ulang spreadsheet</button></div></div>`;
  }
};
KLIK.akun = function (n) {
  var u = n ? Admin.isi.pengguna.find(function (x) { return x.username === n; }) : { peran: 'ECOLAB', terimaEmail: true, aktif: true }, sendiri = n === D.saya.username;
  Dialog.buka(h`<form data-kirim="akun" data-baru="${n ? '' : '1'}" class="dlg" style="padding:0" autocomplete="off"><h2>${n ? 'Akun ' + n : 'Akun baru'}</h2><div class="dua"><div class="f"><label for="a_user">Username</label><input id="a_user" name="username" value="${n}" ${new Html(n ? 'readonly' : 'autocapitalize="none" spellcheck="false"')} required></div><div class="f"><label for="a_nama">Nama lengkap</label><input id="a_nama" name="nama" value="${u.nama}" required></div>
  <div class="f"><label for="a_peran">Peran</label><select id="a_peran" name="peran" ${new Html(sendiri ? 'disabled' : '')}>${opsi(Object.keys(PERAN).map(function (k) { return [k, PERAN[k]]; }), u.peran)}</select></div><div class="f"><label for="a_wa">No. WhatsApp</label><input id="a_wa" name="wa" inputmode="tel" value="${u.wa}"></div></div>
  <div class="f"><label for="a_email">Email</label><input id="a_email" name="email" type="email" value="${u.email}"></div><label class="cek"><input type="checkbox" name="terima" ${new Html(u.terimaEmail ? 'checked' : '')}> Terima email pemberitahuan</label>
  ${n ? !sendiri && h`<label class="cek"><input type="checkbox" name="aktif" ${new Html(u.aktif ? 'checked' : '')}> Akun aktif</label>` : h`<div class="f"><label for="a_sandi">Sandi awal</label><input id="a_sandi" name="sandi" value="${sandiAcak()}" autocomplete="off" spellcheck="false" required><small>Catat dan berikan ke orangnya. Wajib diganti saat login pertama.</small></div>`}
  <p class="galat" hidden></p><div class="baris">${n && !sendiri && h`<button class="tb" type="button" data-klik="resetSandi:${n}">Atur ulang sandi</button>`}<button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan</button></div></form>`);
};
function sandiAcak() { var a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint32Array(10)), s = ''; r.forEach(function (x, i) { s += (i === 5 ? '-' : '') + a.charAt(x % a.length); }); return s; }
KIRIM.akun = function (f, b) { var baru = !!f.getAttribute('data-baru'); kerjakan(b, function () { return simpan('pengguna.simpan', { baru: baru, username: f.username.value.trim(), nama: f.nama.value, peran: f.peran.value, wa: f.wa.value, email: f.email.value, terimaEmail: f.terima.checked, aktif: f.aktif ? f.aktif.checked : true, sandi: baru ? f.sandi.value : undefined }); }, { sukses: baru ? 'Akun dibuat.' : 'Akun disimpan.', tutup: true }); };
KLIK.resetSandi = function (n) { Dialog.buka(h`<form data-kirim="resetSandi" class="dlg" style="padding:0"><h2>Atur ulang sandi ${n}</h2><div class="f"><label for="r_sandi">Sandi awal baru</label><input id="r_sandi" name="sandi" value="${sandiAcak()}" autocomplete="off" spellcheck="false" required><small>Catat dulu. Orangnya langsung keluar dari aplikasi dan wajib mengganti sandi saat masuk lagi.</small></div><input type="hidden" name="username" value="${n}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Atur ulang</button></div></form>`); };
KIRIM.resetSandi = function (f, b) { kerjakan(b, function () { return simpan('pengguna.resetSandi', { username: f.username.value, sandi: f.sandi.value }); }, { sukses: 'Sandi diatur ulang.', tutup: true }); };
KLIK.usaha = function (id) {
  var p = Admin.isi.perusahaan.find(function (x) { return x.id === id; }), lain = Admin.isi.perusahaan.filter(function (x) { return x.jenis === p.jenis && x.id !== id; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
  Dialog.buka(h`<form data-kirim="usaha" class="dlg" style="padding:0"><h2>${p.nama}</h2><div class="f"><label for="u_nama">Nama resmi</label><input id="u_nama" name="nama" value="${p.nama}" required><small>Nama ini tampil di semua layar dan di invoice berikutnya.</small></div><div class="f"><label for="u_alamat">Alamat</label><input id="u_alamat" name="alamat" value="${p.alamat}"></div><div class="f"><label for="u_email">Email</label><input id="u_email" name="email" type="email" value="${p.email}"></div><input type="hidden" name="idUsaha" value="${id}"><p class="galat" hidden></p><div class="baris"><button class="tb" type="button" data-klik="tutup">Tidak jadi</button><button class="tb hijau" type="submit">Simpan</button></div></form>
  ${lain.length > 0 && h`<form data-kirim="gabung" class="bagian" style="border-top:1px solid var(--line);padding-top:18px"><h2>Gabungkan</h2><div class="f"><label for="u_ke">Pindahkan semua transaksi ${p.nama} ke</label><select id="u_ke" name="ke">${opsi(lain.map(function (x) { return [x.id, x.nama]; }))}</select></div><input type="hidden" name="dari" value="${id}"><p class="galat" hidden></p><div class="baris"><button class="tb merah" type="submit">Gabungkan</button></div></form>`}`);
};
KIRIM.usaha = function (f, b) { kerjakan(b, function () { return simpan('perusahaan.simpan', { id: f.idUsaha.value, nama: f.nama.value, alamat: f.alamat.value, email: f.email.value }); }, { sukses: 'Perusahaan disimpan.', tutup: true }); };
KIRIM.gabung = function (f, b) { kerjakan(b, function () { return simpan('perusahaan.gabung', { dari: f.dari.value, ke: f.ke.value }); }, { sukses: 'Perusahaan digabungkan.', tutup: true }); };
KIRIM.setelan = function (f, b) { var isi = {}; $$('input[name]', f).forEach(function (i) { isi[i.name] = i.value.trim(); }); isi.biaya_min = isi.biaya_min.replace(/\./g, ''); kerjakan(b, function () { return simpan('pengaturan.simpan', { isi: isi }).then(function () { f.removeAttribute('data-diubah'); Aplikasi.gambar(); }); }, { sukses: 'Pengaturan disimpan.' }); };
UBAH.gambarInv = function (el) { var j = el.getAttribute('data-jenis'), f = el.files[0]; if (!f) return; el.disabled = true; Berkas.baca(f).then(function (b64) { return simpan('invoice.simpanGambar', { jenis: j, b64: b64 }, { batas: 180000 }); }).then(function () { Gambar.isi = null; pesan('Gambar terpasang.'); }, function (e) { pesan(e.message, true); }).finally(function () { el.disabled = false; el.value = ''; }); };
KLIK.ulangEmail = function (id, b) { kerjakan(b, function () { return simpan('notif.ulang', { id: id }); }, { sukses: 'Email dikirim ulang.' }); };
KLIK.segarkanSistem = function (a, b) { kerjakan(b, function () { return simpan('sistem.segarkan', {}); }, { sukses: 'Data dibaca ulang dari spreadsheet.' }); };
KIRIM.migrasi = function (f, b) {
  var jalan = b.value === 'jalankan', p = { sumber: f.sumber.value.trim() };
  kerjakan(b, function () {
    return (jalan ? simpan('migrasi.jalankan', p, { batas: 300000 }) : API.kirim('migrasi.pindai', p, { batas: 120000 }).then(function (r) { return r.data; })).then(function (r) {
      var L = r.lama, S = r.sesudah, baris = [['Transaksi', 'transaksi'], ['Sampel', 'sampel'], ['Total biaya', 'biaya', 1], ['Porsi EKALAB', 'p1', 1], ['Porsi Eco Lab', 'p2', 1], ['Dokumen Final', 'final'], ['Sudah dibayar', 'paid'], ['Berkas bukti bayar', 'bukti']], n = function (o, x) { return x[2] ? H.rp(o[x[1]]) : H.angka(o[x[1]]); };
      pasang($('#hasilMigrasi'), h`<div class="bagian"><p class="tebal">${jalan ? (r.cocok ? 'Selesai. Semua angka cocok dengan data lama.' : r.dilewati.length ? 'Selesai. Selisih berasal dari transaksi yang sudah diubah di aplikasi baru.' : 'Selesai, tetapi ada angka yang berbeda. Periksa sebelum dipakai.') : 'Hasil pemeriksaan. Belum ada yang disalin.'}</p><p>${r.baru} transaksi baru, ${r.diperbarui} diperbarui, ${r.tetap} tidak berubah.${r.dilewati.length > 0 && ' Dilewati karena sudah diubah di aplikasi baru: ' + r.dilewati.join(', ') + '.'}${r.ganda.length > 0 && ' ID ganda di data lama: ' + r.ganda.join(', ') + '.'}</p>
      <div class="bungkus"><table><thead><tr><th>Pemeriksaan</th><th class="kanan">Data lama</th>${S && h`<th class="kanan">Aplikasi baru</th>`}</tr></thead><tbody>${baris.map(function (x) { return h`<tr><td>${x[0]}</td><td class="kanan angka">${n(L, x)}</td>${S && h`<td class="kanan angka" ${new Html(S[x[1]] === L[x[1]] ? '' : 'style="color:var(--warn);font-weight:700"')}>${n(S, x)}</td>`}</tr>`; })}</tbody></table></div></div>`);
      $('#jalankan').disabled = jalan;
      f.setAttribute('data-diubah', '');
    });
  });
};

/* ---------- audit log */
Layar.audit = {
  judul: 'Audit Log', peran: ['ADMIN'],
  gambar: function () {
    var s = status('audit', { q: '', dari: '', sampai: '' });
    return h`${kepala('Audit Log')}<div class="saring" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))"><div class="f"><label for="aq">Cari</label><input id="aq" type="search" placeholder="Pengguna, aksi, atau ID" value="${s.q}" data-input="audit"></div><div class="f"><label for="adari">Dari</label><input id="adari" type="date" value="${s.dari}" data-change="audit"></div><div class="f"><label for="asampai">Sampai</label><input id="asampai" type="date" value="${s.sampai}" data-change="audit"></div></div><div id="audit" class="bagian">${Layar.audit.tabel()}</div>`;
  },
  tabel: function () {
    var a = Admin.audit; if (!a) return h`<div class="tulang"><i style="height:260px"></i></div>`;
    return a.baris.length ? h`<p class="mut">${H.angka(a.total)} aktivitas${a.total > a.baris.length && ', menampilkan ' + a.baris.length + ' terbaru. Persempit tanggal untuk melihat yang lebih lama'}.</p><div class="bungkus kartu"><table><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Rincian</th></tr></thead><tbody>${a.baris.map(function (x) { return h`<tr><td class="angka" data-l="Waktu">${H.jam(x.waktu)}</td><td data-l="Pengguna">${x.user}</td><td data-l="Aksi" class="tebal">${x.aksi}</td><td data-l="Rincian"><span>${x.detail}${perubahan(x)}</span></td></tr>`; })}</tbody></table></div>` : kosong('Tidak ada aktivitas yang cocok.');
  },
  sesudah: function (a, baru) { if (baru || Layar.audit.v !== Data.v) Layar.audit.muat(); },
  muat: function () { var s = status('audit'), n = Layar.audit.n = (Layar.audit.n || 0) + 1; Layar.audit.v = Data.v; API.kirim('audit.daftar', s).then(function (r) { if (n !== Layar.audit.n) return; Admin.audit = r.data; if ($('#audit')) pasang($('#audit'), Layar.audit.tabel()); }, function (e) { if ($('#audit')) pasang($('#audit'), h`<p class="galat">${e.message}</p>`); }); }
};
UBAH.audit = function (el) { status('audit')[el.id.slice(1)] = el.value; clearTimeout(Layar.audit.t); Layar.audit.t = setTimeout(Layar.audit.muat, 300); };
