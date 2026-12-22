/* LOGI SMART - Service Worker
   Guarda somente os arquivos da interface (lista abaixo), para abrir offline.
   NUNCA guarda dados de pacotes, endereços ou backups: esses ficam no armazenamento local do navegador (IndexedDB), fora do cache.
   Para publicar uma versão nova: mude VERSION (ex.: 1.0.1) e publique sw.js junto com os demais arquivos. */
var VERSION = '1.0.0';
var CACHE = 'logi-smart-' + VERSION;
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-48.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })); }));
  }));
  /* sem skipWaiting automático: a nova versão espera o usuário tocar em "Atualizar" (mensagem SKIP_WAITING) */
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('logi-smart-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'GET_VERSION' && e.source) e.source.postMessage({ type: 'VERSION', version: VERSION });
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            /* geocodificação, mapas etc.: nunca passam pelo cache */
  var path = url.pathname, base = self.location.pathname.replace(/sw\.js$/, '');
  var rel = './' + path.slice(base.length);
  var isShell = SHELL.indexOf(rel) >= 0 || (req.mode === 'navigate' && (rel === './' || rel === './index.html'));
  if (!isShell) return;                                        /* o que não está na lista não é guardado */
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req).catch(function () { return c.match('./index.html'); });
    });
  }));
});
