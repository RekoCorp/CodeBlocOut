/** Propre ou sale : encadrer les cochons adverses pour les faire changer de camp. */
import { grid } from '../ui/board.js';
import { pig } from '../art/pig.js';
import { DUEL_GOALS, DUEL_LEVELS, TWO_PLAYERS, opponent, range } from './common.js';

const SIZE = 8;
const MUDDY = 1; // joueur 1
const CLEAN = 2; // joueur 2 ou ordinateur
const SEARCH_DEPTH = [0, 1, 3]; // au niveau 0, l'ordinateur joue au hasard

// --- Règles --------------------------------------------------------------------------------------
// `board[index]` vaut 0 (vide), MUDDY ou CLEAN.

const DIRECTIONS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

export function startingBoard() {
  const board = Array(SIZE * SIZE).fill(0);
  board[27] = board[36] = CLEAN;
  board[28] = board[35] = MUDDY;
  return board;
}

/** Cochons retournés si `player` joue sur cette case. Liste vide : coup interdit. */
export function flippedBy(board, index, player) {
  if (board[index]) return [];
  const flipped = [];
  for (const [dRow, dCol] of DIRECTIONS) {
    const line = [];
    let row = Math.floor(index / SIZE) + dRow;
    let col = (index % SIZE) + dCol;
    while (row >= 0 && row < SIZE && col >= 0 && col < SIZE) {
      const place = row * SIZE + col;
      if (board[place] === player) {
        flipped.push(...line); // la file est bien encadrée
        break;
      }
      if (!board[place]) break;
      line.push(place);
      row += dRow;
      col += dCol;
    }
  }
  return flipped;
}

export const legalMoves = (board, player) =>
  range(board.length).filter(index => flippedBy(board, index, player).length > 0);

export function play(board, index, player) {
  const next = [...board];
  for (const flipped of [index, ...flippedBy(board, index, player)]) next[flipped] = player;
  return next;
}

const count = (board, player) => board.filter(owner => owner === player).length;

// --- Ordinateur ----------------------------------------------------------------------------------

/**
 * Valeur de chaque case. Les coins sont imprenables, donc précieux. Leurs voisines sont
 * dangereuses, car elles offrent le coin à l'adversaire. Un quart suffit : le reste est symétrique.
 */
const QUARTER = [
  [100, -20, 10, 5],
  [-20, -50, -2, -2],
  [10, -2, 1, 1],
  [5, -2, 1, 0],
];
const CELL_VALUES = range(SIZE * SIZE).map(index => {
  const mirror = value => Math.min(value, SIZE - 1 - value);
  return QUARTER[mirror(Math.floor(index / SIZE))][mirror(index % SIZE)];
});

function evaluate(board, player) {
  let score = 0;
  board.forEach((owner, index) => {
    if (owner) score += owner === player ? CELL_VALUES[index] : -CELL_VALUES[index];
  });
  // Avoir plus de choix que l'adversaire est aussi un avantage.
  const mobility = legalMoves(board, player).length - legalMoves(board, opponent(player)).length;
  return score + 4 * mobility;
}

/** Négamax avec coupes alpha-bêta (voir quatre.js pour le principe). */
function search(board, player, depth, alpha, beta, justPassed = false) {
  const moves = legalMoves(board, player);
  if (!moves.length) {
    if (justPassed) return 1000 * (count(board, player) - count(board, opponent(player)));
    return -search(board, opponent(player), depth, -beta, -alpha, true);
  }
  if (depth === 0) return evaluate(board, player);
  for (const move of moves) {
    const next = play(board, move, player);
    alpha = Math.max(alpha, -search(next, opponent(player), depth - 1, -beta, -alpha));
    if (alpha >= beta) break;
  }
  return alpha;
}

export function chooseMove(board, player, strength, rng) {
  const moves = rng.shuffle(legalMoves(board, player));
  if (strength === 0) return moves[0];
  let best = { move: moves[0], value: -Infinity };
  for (const move of moves) {
    const next = play(board, move, player);
    const value = -search(next, opponent(player), SEARCH_DEPTH[strength], -Infinity, Infinity);
    if (value > best.value) best = { move, value };
  }
  return best.move;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'retourne',
  name: 'Propre ou sale',
  group: 'duel',
  tag: 'Salis les cochons d’en face avant d’être lavé.',
  levels: DUEL_LEVELS,
  rules: [
    'Tu joues les cochons boueux. Encadre une file de cochons propres : ils deviennent boueux à leur tour.',
    'Chaque coup doit en retourner au moins un. Sinon, on passe.',
    'À la fin, le camp le plus nombreux gagne. Les coins ne se retournent jamais.',
  ],
  goals: DUEL_GOALS,

  mount(root, api) {
    const twoPlayers = api.level === TWO_PLAYERS;
    let board = startingBoard();
    let drawn = []; // dernier plateau affiché, pour ne redessiner que ce qui change
    let player = MUDDY;
    let thinking = false;
    let over = false;

    const field = grid(api, {
      rows: SIZE,
      cols: SIZE,
      cls: 'flip',
      label: 'Pré',
      onTap(index) {
        if (over || thinking || board[index]) return;
        if (flippedBy(board, index, player).length) playMove(index);
        else api.buzz(20); // coup interdit
      },
    });

    function playMove(index) {
      board = play(board, index, player);
      api.sfx.tap();
      player = opponent(player);

      if (!legalMoves(board, player).length) {
        player = opponent(player);
        if (!legalMoves(board, player).length) {
          finish();
          return;
        }
        api.toast(passMessage());
      }
      draw();
      if (!twoPlayers && player === CLEAN) computerPlays();
    }

    /** `player` est déjà celui qui rejoue : c'est l'autre qui passe. */
    function passMessage() {
      if (twoPlayers) return 'Aucun coup possible : le tour passe.';
      return player === MUDDY
        ? 'Il ne peut pas jouer, encore à toi.'
        : 'Tu ne peux pas jouer, il continue.';
    }

    function computerPlays() {
      thinking = true;
      api.after(550, () => {
        thinking = false;
        playMove(chooseMove(board, CLEAN, api.level, api.rng));
      });
    }

    function finish() {
      over = true;
      draw();
      const muddy = count(board, MUDDY);
      const clean = count(board, CLEAN);
      const win = muddy === clean ? null : muddy > clean;
      const title = twoPlayers && win !== null ? `Les ${win ? 'boueux' : 'propres'} gagnent` : '';
      const text = `${muddy} boueux contre ${clean} propres.`;
      api.finish({ win, duo: twoPlayers, title, text }, 700);
    }

    function draw() {
      const playerCanTap = !over && (twoPlayers || player === MUDDY);
      const targets = playerCanTap ? legalMoves(board, player) : [];
      field.cells.forEach((cell, index) => {
        const owner = board[index];
        if (owner !== drawn[index]) {
          cell.innerHTML = owner ? pig('ouest', { mud: owner === MUDDY }) : '';
          cell.classList.toggle('mud', owner === MUDDY);
          cell.classList.toggle('neat', owner === CLEAN);
        }
        const isTarget = targets.includes(index);
        cell.classList.toggle('target', isTarget);
        const place = `${'ABCDEFGH'[index % SIZE]}${Math.floor(index / SIZE) + 1}`;
        const content = ['vide', 'boueux', 'propre'][owner];
        cell.setAttribute('aria-label', `${place}, ${content}${isTarget ? ', jouable' : ''}`);
      });
      drawn = board;
      api.stats({
        Boueux: count(board, MUDDY),
        Propres: count(board, CLEAN),
        Tour: over ? 'Terminé' : player === MUDDY ? 'Boueux' : 'Propres',
      });
    }

    draw();
    root.append(field.el);
  },
};
