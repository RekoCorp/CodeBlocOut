/**
 * Mode hors ligne et mises à jour, grâce au service worker (sw.js, généré par tools/release.mjs).
 *
 * Le navigateur sert toujours les fichiers en cache, puis cherche une version plus récente.
 * Quand elle prend la main, on recharge l'accueil tout seul, mais jamais une partie en cours.
 */
import { toast } from '../ui/dom.js';

const SKIP_INTRO = 'grouik.sansIntro';

/**
 * Sur l'ordinateur d'un développeur, le cache montrerait d'anciennes versions des fichiers.
 * On le coupe donc en local, sauf si l'adresse contient « ?horsligne » pour tester ce mode.
 */
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const cacheWanted = () => !isLocal || new URLSearchParams(location.search).has('horsligne');

export function watchUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker;
  if (!cacheWanted()) {
    worker
      .getRegistrations()
      .then(registrations => registrations.forEach(registration => registration.unregister()))
      .catch(() => {});
    return;
  }
  const hadVersion = Boolean(worker.controller); // faux à la toute première visite
  let handled = false;

  worker
    .register('sw.js', { updateViaCache: 'none' })
    .then(registration => {
      const check = () => registration.update().catch(() => {}); // hors ligne : tant pis
      check();
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) check();
      });
    })
    .catch(() => {}); // navigation privée ou file:// : le site marche quand même

  worker.addEventListener('controllerchange', () => {
    if (!hadVersion || handled) return;
    handled = true;
    const busy =
      document.body.classList.contains('playing') || document.querySelector('dialog[open]');
    if (busy) toast('Une nouvelle version est prête.', { label: 'Mettre à jour', run: reload });
    else reload();
  });
}

function reload() {
  try {
    sessionStorage.setItem(SKIP_INTRO, '1'); // ne pas rejouer l'intro après un rechargement
  } catch {
    // Stockage refusé : l'intro sera simplement rejouée.
  }
  location.reload();
}

/** Vrai une seule fois, juste après un rechargement automatique. */
export function justUpdated() {
  try {
    const flag = sessionStorage.getItem(SKIP_INTRO);
    sessionStorage.removeItem(SKIP_INTRO);
    return Boolean(flag);
  } catch {
    return false;
  }
}
