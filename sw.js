// HARMONIC — offline com atualização.
// Navegação: network-first (HTML fresco quando há rede, cache quando não há).
// Assets: stale-while-revalidate (serve do cache na hora, revalida atrás).
// Ao mudar qualquer asset, sobe a versão do CACHE: o activate apaga os antigos.
const CACHE = 'harmonic-v18';
// Núcleo: precache atômico — se um destes faltar, a instalação falha de propósito.
const ASSETS = ['./', 'index.html', 'css/app.css',
  'js/app.js', 'js/theory.js', 'js/audio.js', 'js/store.js', 'js/paths.js',
  'js/cursos.js', 'js/musicas.js',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
// Extras: precache individual tolerante — se ainda não existirem no deploy,
// o SW instala mesmo assim e eles entram no cache no primeiro uso (SWR).
const ASSETS_EXTRAS = ['js/professor.js', 'js/ensaio.js', 'js/musica-real.js',
  'js/ouvido-mic.js', 'js/escola.js', 'js/cursos-escola.js', 'js/jornal.js', 'js/videoaulas.js',
  'js/videoaulas-longas-a.js', 'js/videoaulas-longas-b.js', 'js/videoaulas-longas-c.js',
  'js/capas.js', 'js/cena-videoaula.js', 'js/sincronizacao.js', 'js/voz.js',
  'logo-oficial.png', 'logo-oficial-icone.png',
  // Amostras de piano/violão (síntese física, ~348 KB no total): offline pros
  // timbres "piano real"/"violão real". Tolerante: se faltar, cai no sintetizado.
  ...[33, 39, 45, 51, 57, 63, 69, 75, 81].flatMap(n =>
    [`samples/piano-${n}.ogg`, `samples/violao-${n}.ogg`])];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    await Promise.allSettled(ASSETS_EXTRAS.map(u => cache.add(u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // terceiros: rede direto
  if (url.pathname.endsWith('/version.json')) return; // checagem de versão: nunca do cache

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          const cache = await caches.open(CACHE);
          cache.put('index.html', res.clone());
        }
        return res;
      } catch (_) {
        const cache = await caches.open(CACHE);
        return (await cache.match('index.html')) || (await cache.match('./'))
          || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then(res => {
      if (res.ok) return cache.put(req, res.clone()).then(() => res);
      return res;
    }).catch(() => hit);
    if (hit) e.waitUntil(network.catch(() => {})); // revalida sem travar a resposta
    return hit || network;
  })());
});
