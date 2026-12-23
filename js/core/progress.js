/**
 * Progression du joueur : truffes, missions, cochons débloqués, récompenses de fin de partie.
 * Ce fichier ne dessine rien : il lit et modifie la sauvegarde.
 */
import { BREEDS, breed } from '../art/pig.js';
import { GAMES, GOAL_REWARDS, isBetterScore } from '../games/index.js';
import { store, dayBefore } from './store.js';

const WIN_REWARD = 2;
const DAILY_REWARD = 15;

/** Clé d'une mission dans la sauvegarde, par exemple « quatre.0 ». */
const goalKey = (game, index) => `${game.id}.${index}`;

export const isGoalDone = (game, index) => Boolean(store.data.done[goalKey(game, index)]);
export const countGoalsDone = game => game.goals.filter((_, i) => isGoalDone(game, i)).length;
export const allGoalsDone = () => GAMES.reduce((sum, game) => sum + countGoalsDone(game), 0);
export const allGoalsTotal = GAMES.reduce((sum, game) => sum + game.goals.length, 0);

/** Un cochon rejoint le troupeau dès que le total de truffes atteint son seuil `at`. */
export const isUnlocked = pigBreed => store.data.truffes >= pigBreed.at;
export const unlockedBreeds = () => BREEDS.filter(isUnlocked);
export const nextBreed = () => BREEDS.find(pigBreed => !isUnlocked(pigBreed));

/** Race choisie. Si elle n'est pas (ou plus) débloquée, on revient au premier cochon. */
export const currentBreedId = () =>
  isUnlocked(breed(store.data.pig)) ? store.data.pig : BREEDS[0].id;

/** Race et tenue réunies, par exemple « duroc+beret ». Le format est compris par pig(). */
export const currentPig = () =>
  currentBreedId() + (store.data.outfit ? `+${store.data.outfit}` : '');

/**
 * Enregistre une partie terminée et calcule ce qu'elle rapporte.
 *
 * @param game   le jeu joué
 * @param result ce que le jeu a transmis à api.finish(), avec `level` en plus
 * @param dailyDate date du défi (« AAAA-MM-JJ »), ou null hors défi
 * @returns {{ success, earned, newRecord, goals, dailyStreak, newBreeds }}
 */
export function recordResult(game, result, dailyDate = null) {
  // Un jeu sans fin (`endless`) n'a pas de victoire : marquer au moins un point suffit.
  const success = game.endless ? result.score > 0 : result.win === true;
  const outcome = {
    success,
    earned: 0,
    newRecord: false,
    goals: [],
    dailyStreak: 0,
    newBreeds: [],
  };
  if (result.duo) return outcome; // à deux sur le même écran, rien n'est compté

  const save = store.data;
  const stats = store.game(game.id);
  const breedsBefore = unlockedBreeds().length;

  stats.played++;
  if (result.win) stats.wins++;

  if (success && game.score && isBetterScore(game, result.score, stats.best[result.level])) {
    outcome.newRecord = stats.best[result.level] !== undefined;
    stats.best[result.level] = result.score;
  }

  if (success) {
    outcome.earned += WIN_REWARD;
    game.goals.forEach(([label, isReached], index) => {
      if (isGoalDone(game, index) || !isReached(result)) return;
      save.done[goalKey(game, index)] = 1;
      outcome.earned += GOAL_REWARDS[index];
      outcome.goals.push(label);
    });
  }

  const { daily } = save;
  if (success && dailyDate && daily.last !== dailyDate) {
    // La série continue seulement si le défi précédent date de la veille.
    daily.streak = daily.last === dayBefore(dailyDate) ? daily.streak + 1 : 1;
    daily.best = Math.max(daily.best, daily.streak);
    daily.last = dailyDate;
    outcome.earned += DAILY_REWARD;
    outcome.dailyStreak = daily.streak;
  }

  save.truffes += outcome.earned;
  store.save();
  outcome.newBreeds = unlockedBreeds().slice(breedsBefore);
  return outcome;
}
