// HARMONIC — offline: cache do app shell (áudio é sintetizado, nada pra baixar)
const CACHE = 'harmonic-v3';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/theory.js',
  'js/audio.js', 'js/store.js', 'js/paths.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true })
    .then(hit => hit || fetch(e.request)));
});
