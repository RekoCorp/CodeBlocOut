// Fichier généré par tools/release.mjs. Ne pas modifier à la main.
const CACHE = 'grouik-766b40d764';
const FILES = ["./","css/style.css","fonts/bricolage.woff2","fonts/chango.woff2","icons/apple-180.png","icons/icone-192.png","icons/icone-512.png","icons/icone.svg","icons/masque-512.png","index.html","js/app.js","js/foire.js","js/fx.js","js/gags.js","js/games/alerte.js","js/games/bain.js","js/games/barrieres.js","js/games/enclos.js","js/games/glissade.js","js/games/index.js","js/games/labyrinthe.js","js/games/leuleu.js","js/games/pelemele.js","js/games/peter.js","js/games/portraits.js","js/games/quatre.js","js/games/refrain.js","js/games/renards.js","js/games/retourne.js","js/games/saute.js","js/games/sudokochon.js","js/games/truffiere.js","js/games/veillee.js","js/icons.js","js/installer.js","js/intro.js","js/pig.js","js/rng.js","js/sound.js","js/store.js","js/ui.js","manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('grouik-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
