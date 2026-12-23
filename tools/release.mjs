// Recense les fichiers de l'app et écrit sw.js. À lancer avant chaque mise en ligne : npm run release
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'fonts', 'icons'].flatMap(d => readdirSync(d, { recursive: true }).map(f => `${d}/${f}`))].filter(f => /\.(html|webmanifest|css|js|woff2|png|svg)$/.test(f)).sort();
const v = createHash('sha256'); files.forEach(f => v.update(f).update(readFileSync(f)));
const id = v.digest('hex').slice(0, 10);
writeFileSync('sw.js', `// Fichier généré par tools/release.mjs. Ne pas modifier à la main.
const CACHE = 'grouik-${id}';
const FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('grouik-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
`);
console.log(`sw.js : ${files.length} fichiers, version ${id}`);
