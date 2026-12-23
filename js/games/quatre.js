/** Quatre groins : aligner quatre cochons, contre l'ordinateur ou à deux. */
import { h, digitKey, isDialogOpen } from '../ui/dom.js';
import { pig } from '../art/pig.js';
import {
  DUEL_GOALS,
  DUEL_LEVELS,
  TWO_PLAYERS,
  duelPigs,
  opponent,
  range,
  turnLabel,
} from './common.js';

export const COLS = 7;
export const ROWS = 6;
const CELLS = COLS * ROWS;
const SEARCH_DEPTH = [1, 4, 6]; // coups anticipés par l'ordinateur, selon le niveau
const CENTRE_FIRST = [3, 2, 4, 1, 5, 0, 6]; // le centre offre plus d'alignements : on l'essaie d'abord
const VICTORY = 10_000;

// --- Règles --------------------------------------------------------------------------------------
// `board[index]` vaut 0 (vide), 1 ou 2 (joueur). La ligne 0 est en haut.

/** Les 69 alignements possibles de quatre cases, calculés une fois pour toutes. */
const LINES = range(CELLS).flatMap(index => {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  return directions
    .map(([dRow, dCol]) => range(4).map(step => [row + step * dRow, col + step * dCol]))
    .filter(line => line.every(([r, c]) => r < ROWS && c >= 0 && c < COLS))
    .map(line => line.map(([r, c]) => r * COLS + c));
});

/** Case où tombe un cochon lâché dans une colonne, ou -1 si elle est pleine. */
export function landingCell(board, col) {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (!board[row * COLS + col]) return row * COLS + col;
  }
  return -1;
}

export const winningLine = (board, player) =>
  LINES.find(line => line.every(index => board[index] === player));

// --- Ordinateur ----------------------------------------------------------------------------------

/** Note une position : les alignements encore ouverts comptent d'autant plus qu'ils sont remplis. */
function evaluate(board, player) {
  const weights = [0, 1, 5, 25];
  let score = 0;
  for (const line of LINES) {
    let mine = 0;
    let theirs = 0;
    for (const index of line) {
      if (board[index] === player) mine++;
      else if (board[index]) theirs++;
    }
    if (theirs === 0) score += weights[mine];
    else if (mine === 0) score -= weights[theirs];
  }
  return score;
}

/**
 * Recherche négamax avec coupes alpha-bêta : la valeur d'un coup pour moi est l'opposé
 * de la meilleure réponse adverse. `alpha` et `beta` évitent d'explorer les branches inutiles.
 */
function search(board, player, depth, alpha, beta) {
  if (winningLine(board, opponent(player))) return -VICTORY - depth; // perdre tard vaut mieux
  if (depth === 0) return evaluate(board, player);

  let canPlay = false;
  for (const col of CENTRE_FIRST) {
    const cell = landingCell(board, col);
    if (cell < 0) continue;
    canPlay = true;
    board[cell] = player;
    const value = -search(board, opponent(player), depth - 1, -beta, -alpha);
    board[cell] = 0;
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return canPlay ? alpha : 0; // grille pleine : égalité
}

/** Colonne choisie par l'ordinateur. À valeur égale, il tire au sort. */
export function chooseColumn(board, player, depth, rng) {
  let bestValue = -Infinity;
  let bestColumns = [];
  for (const col of CENTRE_FIRST) {
    const cell = landingCell(board, col);
    if (cell < 0) continue;
    board[cell] = player;
    const value = -search(board, opponent(player), depth - 1, -Infinity, Infinity);
    board[cell] = 0;
    if (value > bestValue) {
      bestValue = value;
      bestColumns = [col];
    } else if (value === bestValue) {
      bestColumns.push(col);
    }
  }
  return rng.pick(bestColumns);
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'quatre',
  name: 'Quatre groins',
  group: 'duel',
  tag: 'Empile, aligne, fanfaronne.',
  levels: DUEL_LEVELS,
  rules: [
    'Chacun son tour, on lâche un cochon dans une colonne.',
    'Le premier qui en aligne quatre gagne : en ligne, en colonne ou en diagonale.',
    'Au clavier : touches 1 à 7.',
  ],
  goals: DUEL_GOALS,

  mount(root, api) {
    const twoPlayers = api.level === TWO_PLAYERS;
    const pigs = duelPigs(api.pig);
    const board = Array(CELLS).fill(0);
    let player = 1;
    let thinking = false;
    let over = false;

    const slots = board.map(() => h('span.slot'));
    // Une bande cliquable par colonne, posée par-dessus les cases.
    const columns = range(COLS).map(col =>
      h('button.col', { type: 'button', onclick: () => playerDrops(col) }),
    );

    function playerDrops(col) {
      if (!thinking) drop(col);
    }

    function drop(col) {
      const cell = landingCell(board, col);
      if (over || cell < 0) return;
      board[cell] = player;
      slots[cell].innerHTML = pig(pigs[player]);
      slots[cell].classList.add(`p${player}`, 'fall');
      slots[cell].style.setProperty('--h', Math.floor(cell / COLS) + 1); // hauteur de chute
      api.sfx.tap();

      const line = winningLine(board, player);
      if (line || board.every(Boolean)) {
        finish(line);
        return;
      }
      player = opponent(player);
      draw();
      if (!twoPlayers && player === 2) computerPlays();
    }

    function computerPlays() {
      thinking = true;
      api.after(420, () => {
        thinking = false;
        drop(chooseColumn(board, 2, SEARCH_DEPTH[api.level], api.rng));
      });
    }

    function finish(line) {
      over = true;
      draw();
      line?.forEach(index => slots[index].classList.add('win'));
      const win = line ? player === 1 : null;
      let text = 'Grille pleine, égalité.';
      if (line && twoPlayers) text = 'La revanche est à un bouton d’ici.';
      else if (win) text = 'Quatre groins alignés. Il boude.';
      else if (line) text = 'Il en a aligné quatre avant toi.';
      const title = twoPlayers && line ? `Joueur ${player} gagne` : '';
      api.finish({ win, duo: twoPlayers, title, text }, 1100);
    }

    function draw() {
      api.stats({ Tour: over ? 'Terminé' : turnLabel(player, twoPlayers) });
      columns.forEach((column, col) => {
        const pigsInColumn = range(ROWS).filter(row => board[row * COLS + col]).length;
        column.setAttribute('aria-label', `Colonne ${col + 1}, ${pigsInColumn} sur ${ROWS}`);
      });
    }

    api.on(window, 'keydown', event => {
      const digit = digitKey(event);
      if (digit >= 1 && digit <= COLS && !isDialogOpen()) playerDrops(digit - 1);
    });

    draw();
    root.append(h('div.four', h('div.slots', slots), h('div.cols', columns)));
  },
};
