/**
 * Prépare une mise en ligne : écrit sw.js, le service worker qui rend le site jouable hors ligne.
 * À lancer avant chaque envoi : npm run release
 *
 * Le numéro de version est une empreinte du contenu des fichiers. Il change dès qu'un seul
 * caractère change, ce qui prévient les navigateurs qu'une nouvelle version existe.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const FOLDERS = ['css', 'js', 'fonts', 'icons'];
const SERVED = /\.(html|webmanifest|css|js|woff2|png|svg)$/;

const files = [
  'index.html',
  'manifest.webmanifest',
  ...FOLDERS.flatMap(folder =>
    readdirSync(folder, { recursive: true }).map(name => `${folder}/${name.replaceAll('\\', '/')}`),
  ),
]
  .filter(file => SERVED.test(file))
  .sort();

const fingerprint = createHash('sha256');
for (const file of files) fingerprint.update(file).update(readFileSync(file));
const version = fingerprint.digest('hex').slice(0, 10);

const worker = `// Fichier généré par tools/release.mjs. Ne pas modifier à la main.
const CACHE = 'grouik-${version}';
const FILES = ${JSON.stringify(['./', ...files], null, 2)};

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
`;

writeFileSync('sw.js', worker);
console.log(`sw.js : ${files.length} fichiers, version ${version}`);
