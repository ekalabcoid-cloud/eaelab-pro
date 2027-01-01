/* Menyimpan berkas tampilan supaya aplikasi terbuka seketika. Data dari API tidak pernah disimpan di sini. */
var VERSI = 'ekalab-1.2.2';
var ASET = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/inti.js', 'js/hitung.js', 'js/layar.js', 'js/admin.js', 'js/pdf.js', 'js/vendor/jspdf.min.js', 'js/vendor/huruf-pdf.js', 'fonts/figtree.woff2', 'img/ikon-192.png', 'manifest.json'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('ekalab-') === 0 && n !== VERSI; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var kunci = e.request.mode === 'navigate' ? 'index.html' : e.request;
  if (/\/js\/config\.js$/.test(u.pathname)) {                                         // alamat server: jaringan dulu, salinan hanya saat offline
    e.respondWith(caches.open(VERSI).then(function (c) { return fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return c.match(e.request); }); }));
    return;
  }
  e.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(kunci, { ignoreSearch: true }).then(function (ada) {
      var baru = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(kunci, r.clone()); return r; });
      if (ada) { e.waitUntil(baru.catch(function () { })); return ada; }
      return baru;
    });
  }));
});
