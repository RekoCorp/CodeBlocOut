/**
 * Défi du jour : quel jeu, et avec quelle graine de hasard.
 * Aucun serveur : tout le monde obtient la même partie car tout se déduit de la date.
 */
import { GAMES } from '../games/index.js';
import { hash } from './rng.js';

const MS_PER_DAY = 86_400_000;

/** Seuls les jeux qui déclarent un niveau `daily` peuvent sortir au défi. */
const CANDIDATES = GAMES.filter(game => game.daily !== undefined);

/**
 * Jeu du jour pour une date « AAAA-MM-JJ ».
 * On avance de 3 en 3 dans la liste. Comme 3 ne divise pas le nombre de candidats,
 * tous passent avant qu'un jeu revienne (un test le vérifie).
 */
export function dailyGame(date) {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(year, month - 1, dayOfMonth) / MS_PER_DAY);
  return CANDIDATES[(dayNumber * 3) % CANDIDATES.length];
}

/** Graine du hasard : même date et même jeu donnent la même grille. */
export const dailySeed = (date, game) => hash(date + game.id);
