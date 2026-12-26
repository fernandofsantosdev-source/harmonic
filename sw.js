// HARMONIC — offline com atualização: serve do cache e revalida em segundo plano
const CACHE = 'harmonic-v12';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/theory.js',
  'js/audio.js', 'js/store.js', 'js/paths.js', 'js/cursos.js', 'js/musicas.js', 'icon.svg', 'icon-192.png',
  'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => hit);
    return hit || network; // rápido do cache, fresco na próxima abertura
  }));
});
