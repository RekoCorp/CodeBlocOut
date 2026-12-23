/** Chacun son enclos : un cochon par ligne, par colonne et par enclos, sans aucun contact. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { pig } from '../art/pig.js';
import { neighbours4, range } from './common.js';

const SMALLEST = 6; // taille du premier niveau, puis 7 et 8
const MAX_REPAIRS = 90;

// États d'une case, dans l'ordre où un toucher les fait défiler.
const EMPTY = 0;
const CROSSED = 1; // écartée par le joueur
const PIG = 2;

// --- Règles --------------------------------------------------------------------------------------
// `pens` donne le numéro d'enclos de chaque case. Une solution est la liste des colonnes,
// ligne par ligne : [2, 0, 3, 1] veut dire « ligne 0 : colonne 2 ; ligne 1 : colonne 0 ; … ».

/** Cherche jusqu'à `limit` solutions, ligne après ligne. */
export function solve(pens, size, limit = 2) {
  const solutions = [];
  const columns = [];
  const usedPens = new Set();

  (function placeInRow(row) {
    if (row === size) {
      solutions.push([...columns]);
      return;
    }
    for (let col = 0; col < size && solutions.length < limit; col++) {
      const pen = pens[row * size + col];
      const touchesPrevious = row > 0 && Math.abs(columns[row - 1] - col) < 2;
      if (columns.includes(col) || usedPens.has(pen) || touchesPrevious) continue;
      columns.push(col);
      usedPens.add(pen);
      placeInRow(row + 1);
      columns.pop();
      usedPens.delete(pen);
    }
  })(0);
  return solutions;
}

/** Vrai si l'enclos existe et tient d'un seul morceau. */
export function isConnected(pens, size, pen) {
  const cells = range(size * size).filter(index => pens[index] === pen);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const queue = [cells[0]];
  while (queue.length) {
    for (const next of neighbours4(queue.pop(), size, size)) {
      if (pens[next] !== pen || seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen.size === cells.length;
}

/** Crée une grille à solution unique. */
export function createPuzzle(size, rng) {
  for (;;) {
    const solution = rng.shuffle(range(size));
    const touching = solution.some((col, row) => row > 0 && Math.abs(col - solution[row - 1]) < 2);
    if (touching) continue;

    const pens = growPens(solution, size, rng);
    if (makeUnique(pens, solution, size, rng)) return { pens, solution };
    // Échec rare : on repart d'une autre disposition.
  }
}

/** Fait pousser un enclos autour de chaque cochon, case après case, jusqu'à tout remplir. */
function growPens(solution, size, rng) {
  const pens = Array(size * size).fill(-1);
  solution.forEach((col, row) => {
    pens[row * size + col] = row;
  });
  let remaining = size * size - size;
  while (remaining > 0) {
    const index = rng.int(size * size);
    if (pens[index] < 0) continue;
    const free = neighbours4(index, size, size).filter(next => pens[next] < 0);
    if (!free.length) continue;
    pens[rng.pick(free)] = pens[index];
    remaining--;
  }
  return pens;
}

/**
 * Tant qu'une autre solution existe, on déplace une clôture pour la casser :
 * une de ses cases passe dans un enclos voisin. Modifie `pens` sur place.
 */
function makeUnique(pens, solution, size, rng) {
  for (let attempt = 0; attempt < MAX_REPAIRS; attempt++) {
    const other = solve(pens, size).find(found => found.some((col, row) => col !== solution[row]));
    if (!other) return true;
    if (!breakSolution(pens, other, solution, size, rng)) return false;
  }
  return false;
}

function breakSolution(pens, other, solution, size, rng) {
  const rows = range(size).filter(row => other[row] !== solution[row]);
  for (const row of rng.shuffle(rows)) {
    const index = row * size + other[row];
    const previousPen = pens[index];
    const nearbyPens = new Set(neighbours4(index, size, size).map(next => pens[next]));
    nearbyPens.delete(previousPen);
    for (const pen of rng.shuffle([...nearbyPens])) {
      pens[index] = pen;
      if (isConnected(pens, size, previousPen)) return true;
      pens[index] = previousPen; // l'enclos serait coupé en deux : on annule
    }
  }
  return false;
}

/** Cochons en faute : même ligne, même colonne, même enclos, ou collés. */
export function findConflicts(pigs, pens, size) {
  const conflicts = new Set();
  for (const a of pigs) {
    for (const b of pigs) {
      if (a >= b) continue;
      const rowGap = Math.abs(Math.floor(a / size) - Math.floor(b / size));
      const colGap = Math.abs((a % size) - (b % size));
      const touching = rowGap < 2 && colGap < 2;
      if (rowGap === 0 || colGap === 0 || touching || pens[a] === pens[b]) {
        conflicts.add(a).add(b);
      }
    }
  }
  return conflicts;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'enclos',
  name: 'Chacun son enclos',
  group: 'cogiter',
  tag: 'Des cochons qui ne supportent aucun voisin.',
  daily: 1,
  levels: ['6 cochons', '7 cochons', '8 cochons'],
  score: 'temps',
  rules: [
    'Place un cochon par ligne, un par colonne et un par enclos de couleur.',
    'Deux cochons ne se touchent jamais, même en diagonale.',
    'Touche une case une fois pour l’écarter, deux fois pour poser un cochon.',
    'Une seule solution existe : on peut toujours la déduire.',
  ],
  goals: [
    ['Loge 6 cochons', result => result.win],
    ['Loge 7 cochons', result => result.win && result.level >= 1],
    [
      'Loge 8 cochons en moins de 4 minutes',
      result => result.win && result.level === 2 && result.score < 240,
    ],
  ],

  mount(root, api) {
    const size = SMALLEST + api.level;
    const { pens } = createPuzzle(size, api.rng);
    const states = Array(size * size).fill(EMPTY);
    let over = false;

    const board = grid(api, {
      rows: size,
      cols: size,
      cls: 'pens',
      label: 'Enclos',
      setup(cell, index) {
        cell.classList.add(`r${pens[index]}`); // couleur de l'enclos
        const isLastCol = index % size === size - 1;
        const isLastRow = index >= size * (size - 1);
        if (!isLastCol && pens[index + 1] !== pens[index]) cell.classList.add('vr');
        if (!isLastRow && pens[index + size] !== pens[index]) cell.classList.add('hr');
      },
      onTap: index => change(index, (states[index] + 1) % 3),
      onAlt: index => change(index, states[index] === PIG ? EMPTY : PIG), // raccourci
    });

    function change(index, state) {
      if (over) return;
      states[index] = state;
      if (state === PIG) api.sfx.oink();
      else api.sfx.tap();
      draw([index]);
    }

    /** Redessine les cases modifiées, puis vérifie les conflits et la victoire. */
    function draw(changed) {
      for (const index of changed) {
        board.cells[index].innerHTML = states[index] === PIG ? pig(api.pig) : '';
        board.cells[index].classList.toggle('no', states[index] === CROSSED);
      }
      const pigs = range(states.length).filter(index => states[index] === PIG);
      const conflicts = findConflicts(pigs, pens, size);
      board.cells.forEach((cell, index) => {
        cell.classList.toggle('err', conflicts.has(index));
        const state = ['vide', 'écartée', 'cochon'][states[index]];
        const warning = conflicts.has(index) ? ', en conflit' : '';
        cell.setAttribute('aria-label', `Enclos ${pens[index] + 1}, ${state}${warning}`);
      });
      api.stats({ Cochons: `${pigs.length}/${size}` });

      if (pigs.length === size && conflicts.size === 0) {
        over = true;
        api.clock.stop();
        api.finish({
          win: true,
          score: api.clock.value,
          text: 'Tout le monde a son coin. Le silence, enfin.',
        });
      }
    }

    function clearAll() {
      if (over) return;
      states.fill(EMPTY);
      draw(range(states.length));
    }

    root.append(
      board.el,
      h('div.tools', h('button.btn.soft', { type: 'button', onclick: clearAll }, 'Tout effacer')),
    );
    draw(range(states.length));
    api.clock.start();
  },
};
