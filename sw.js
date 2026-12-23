// Fichier généré par tools/release.mjs. Ne pas modifier à la main.
const CACHE = 'grouik-60c574dc72';
const FILES = [
  "./",
  "css/1-base.css",
  "css/2-pages.css",
  "css/3-games.css",
  "css/4-effects.css",
  "fonts/bricolage.woff2",
  "fonts/chango.woff2",
  "icons/apple-180.png",
  "icons/icone-192.png",
  "icons/icone-512.png",
  "icons/icone.svg",
  "icons/masque-512.png",
  "index.html",
  "js/art/icons.js",
  "js/art/pig.js",
  "js/core/daily.js",
  "js/core/progress.js",
  "js/core/rng.js",
  "js/core/session.js",
  "js/core/sound.js",
  "js/core/store.js",
  "js/features/gags.js",
  "js/features/installer.js",
  "js/features/intro.js",
  "js/features/trophies.js",
  "js/features/updates.js",
  "js/games/alerte.js",
  "js/games/bain.js",
  "js/games/barrieres.js",
  "js/games/common.js",
  "js/games/enclos.js",
  "js/games/glissade.js",
  "js/games/index.js",
  "js/games/labyrinthe.js",
  "js/games/leuleu.js",
  "js/games/pelemele.js",
  "js/games/peter.js",
  "js/games/portraits.js",
  "js/games/quatre.js",
  "js/games/refrain.js",
  "js/games/renards.js",
  "js/games/retourne.js",
  "js/games/saute.js",
  "js/games/sudokochon.js",
  "js/games/truffiere.js",
  "js/games/veillee.js",
  "js/main.js",
  "js/pages/fair.js",
  "js/pages/game.js",
  "js/pages/herd.js",
  "js/pages/home.js",
  "js/pages/missions.js",
  "js/pages/result.js",
  "js/pages/settings.js",
  "js/ui/board.js",
  "js/ui/dom.js",
  "js/ui/effects.js",
  "js/ui/navigation.js",
  "js/ui/theme.js",
  "manifest.webmanifest"
];

// Installation : on télécharge tout, puis on prend la main sans attendre.
self.addEventListener('install', event => {
  const fresh = FILES.map(file => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(fresh))
      .then(() => self.skipWaiting()),
  );
});

// Activation : on supprime les anciennes versions.
self.addEventListener('activate', event => {
  const isOld = name => name.startsWith('grouik-') && name !== CACHE;
  event.waitUntil(
    caches
      .keys()
      .then(names => Promise.all(names.filter(isOld).map(name => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Requêtes : le cache d'abord, le réseau ensuite.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const stored = await cache.match(request, { ignoreSearch: true });
  if (stored) return stored;
  if (request.mode === 'navigate') return (await cache.match('./')) ?? fetch(request);
  return fetch(request);
}
