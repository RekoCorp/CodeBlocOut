/**
 * Une « session » est une partie en cours. Elle fournit au jeu l'objet `api`,
 * sa seule porte vers le reste de l'application.
 *
 * Règle d'or : un jeu passe toujours par api.on / api.after / api.frame, jamais par
 * addEventListener ou setTimeout sur window. Ainsi stop() nettoie tout d'un coup et aucune
 * partie abandonnée ne continue à tourner en arrière-plan.
 */
import { rng } from './rng.js';
import { sfx, buzz } from './sound.js';
import { toast } from '../ui/dom.js';

/**
 * @param options.level    indice du niveau choisi
 * @param options.pig      cochon du joueur, au format de pig()
 * @param options.seed     graine du hasard, ou undefined pour une partie différente à chaque fois
 * @param options.onStats  reçoit (compteurs, secondes, chronoUtilisé) à chaque changement
 * @param options.onFinish reçoit le résultat de la partie
 */
export function createSession({ level, pig, seed, onStats, onFinish }) {
  const listeners = new AbortController();
  const timers = new Set();
  let animationFrame = 0;
  let counters = {};

  // --- Chronomètre -------------------------------------------------------------------------
  let elapsed = 0; // secondes déjà accumulées
  let startedAt = 0; // instant du dernier départ
  let running = false;
  let pausedByTab = false;

  const seconds = () =>
    Math.floor(elapsed + (running ? (performance.now() - startedAt) / 1000 : 0));
  const refresh = () => onStats(counters, seconds(), running || elapsed > 0);

  const clock = {
    start() {
      if (running) return;
      if (document.hidden) {
        pausedByTab = true; // on partira au retour sur l'onglet
        return;
      }
      running = true;
      startedAt = performance.now();
    },
    stop() {
      if (running) elapsed += (performance.now() - startedAt) / 1000;
      running = false;
      pausedByTab = false;
      refresh();
    },
    /** Ajoute une pénalité en secondes. */
    add(penalty) {
      elapsed += penalty;
      refresh();
    },
    get value() {
      return seconds();
    },
  };

  const api = {
    dead: false, // devient vrai quand la partie est quittée
    level,
    pig,
    rng: rng(seed),
    sfx,
    buzz,
    toast,
    clock,
    /** Met à jour les compteurs affichés : api.stats({ Coups: 3 }). */
    stats(next) {
      counters = next;
      refresh();
    },
    /** addEventListener, retiré automatiquement en fin de partie. */
    on(target, type, handler) {
      target.addEventListener(type, handler, { signal: listeners.signal });
    },
    /** setTimeout, annulé automatiquement en fin de partie. */
    after(delay, callback) {
      const id = setTimeout(() => {
        timers.delete(id);
        callback();
      }, delay);
      timers.add(id);
      return id;
    },
    /** Boucle d'animation : callback reçoit l'heure en millisecondes à chaque image. */
    frame(callback) {
      const loop = time => {
        callback(time);
        if (!api.dead) animationFrame = requestAnimationFrame(loop);
      };
      animationFrame = requestAnimationFrame(loop);
    },
    /** Termine la partie. `delay` laisse finir la dernière animation. */
    finish(result, delay = 300) {
      api.after(delay, () => onFinish({ ...result, level }));
    },
  };

  // Le chrono s'arrête quand on change d'onglet ou qu'on verrouille le téléphone.
  api.on(document, 'visibilitychange', () => {
    if (document.hidden && running) {
      clock.stop();
      pausedByTab = true;
    } else if (!document.hidden && pausedByTab) {
      pausedByTab = false;
      clock.start();
    }
  });
  const ticker = setInterval(() => running && refresh(), 250);

  function stop() {
    api.dead = true;
    listeners.abort();
    clearInterval(ticker);
    cancelAnimationFrame(animationFrame);
    timers.forEach(clearTimeout);
  }

  return { api, stop };
}
