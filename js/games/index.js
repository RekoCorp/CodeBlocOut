/**
 * Catalogue des jeux. L'ordre de GAMES est celui de l'accueil et du carnet.
 *
 * Chaque jeu exporte un objet (exemple complet dans docs/ARCHITECTURE.md) :
 *   id       identifiant court, utilisé dans l'adresse et la sauvegarde : ne jamais le changer
 *   name     nom affiché                    tag     phrase d'accroche
 *   group    clé de GROUPS                  levels  noms des niveaux
 *   score    'temps', 'coups', 'points', ou 'cochons'. Absent : pas de record
 *   endless  vrai si le jeu n'a pas de victoire (on marque des points jusqu'à perdre)
 *   daily    niveau imposé au défi du jour. Absent : le jeu n'y participe pas
 *   rules    règles, une phrase par ligne
 *   goals    trois missions [libellé, fonction qui dit si le résultat la réussit]
 *   mount    (root, api) => construit le plateau dans root et lance la partie
 */
import alerte from './alerte.js';
import bain from './bain.js';
import barrieres from './barrieres.js';
import enclos from './enclos.js';
import glissade from './glissade.js';
import labyrinthe from './labyrinthe.js';
import leuleu from './leuleu.js';
import pelemele from './pelemele.js';
import peter from './peter.js';
import portraits from './portraits.js';
import quatre from './quatre.js';
import refrain from './refrain.js';
import renards from './renards.js';
import retourne from './retourne.js';
import saute from './saute.js';
import sudokochon from './sudokochon.js';
import truffiere from './truffiere.js';
import veillee from './veillee.js';

export const GAMES = [
  peter,
  truffiere,
  sudokochon,
  enclos,
  veillee,
  saute,
  glissade,
  bain,
  pelemele,
  quatre,
  retourne,
  barrieres,
  alerte,
  portraits,
  leuleu,
  labyrinthe,
  refrain,
  renards,
];

export const GROUPS = {
  cogiter: 'Pour cogiter',
  duel: 'Pour se mesurer',
  vif: 'Pour se dégourdir',
};

/** Truffes gagnées pour la 1re, la 2e et la 3e mission d'un jeu. */
export const GOAL_REWARDS = [10, 20, 30];

/** Les points se comptent vers le haut. Le temps et les coups, vers le bas. */
export function isBetterScore(game, score, best) {
  if (best === undefined) return true;
  return game.score === 'points' ? score > best : score < best;
}
