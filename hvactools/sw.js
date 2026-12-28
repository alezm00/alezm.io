/* Service worker: l'app funziona offline dopo la prima visita.
   Incrementa VERSION quando cambi i file per forzare l'aggiornamento della cache. */
const VERSION = 'hvactools-v3';
const FILES = [
  './', 'index.html', 'caldaie.html', 'idraulica.html', 'condizionatori.html', 'conversioni.html',
  'manifest.webmanifest',
  'assets/css/style.css',
  'assets/js/common.js', 'assets/js/home.js', 'assets/js/caldaie.js', 'assets/js/idraulica.js',
  'assets/js/condizionatori.js', 'assets/js/conversioni.js', 'assets/js/refrigerants.js',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png', 'assets/icons/favicon-48.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* stale-while-revalidate: risposta subito dalla cache, aggiornamento in background */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});
