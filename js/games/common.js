/** Petits outils partagés par plusieurs jeux. */

/** [0, 1, …, count - 1] */
export const range = count => Array.from({ length: count }, (_, i) => i);

/** Indices des cases voisines (haut, bas, gauche, droite) dans une grille. */
export function neighbours4(index, cols, rows) {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const found = [];
  if (row > 0) found.push(index - cols);
  if (row < rows - 1) found.push(index + cols);
  if (col > 0) found.push(index - 1);
  if (col < cols - 1) found.push(index + 1);
  return found;
}

// --- Duels : joueur 1 contre joueur 2 ou contre l'ordinateur -------------------------------------

/** Le numéro du niveau sert aussi de force à l'ordinateur : 0, 1 ou 2. */
export const DUEL_LEVELS = ['Porcelet', 'Cochon', 'Sanglier', 'À deux'];
export const TWO_PLAYERS = 3;
export const DUEL_GOALS = [
  ['Bats le Porcelet', result => result.win],
  ['Bats le Cochon', result => result.win && result.level >= 1],
  ['Bats le Sanglier', result => result.win && result.level === 2],
];

/** Les joueurs sont numérotés 1 et 2. */
export const opponent = player => 3 - player;

/** Cochon de chaque joueur (indice 0 inutilisé). Le joueur 2 est noir, donc jamais le joueur 1. */
export const duelPigs = playerPig => [
  null,
  playerPig.startsWith('gascon') ? 'ouest' : playerPig,
  'gascon',
];

export function turnLabel(player, twoPlayers) {
  if (twoPlayers) return `Joueur ${player}`;
  return player === 1 ? 'À toi' : 'Il réfléchit';
}
