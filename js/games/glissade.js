/** Glissade : le cochon file tout droit sur la glace et doit s'arrêter pile sur la truffe. */
import { h } from '../ui/dom.js';
import { steer, DIRS } from '../ui/board.js';
import { pig, truffle } from '../art/pig.js';
import { range } from './common.js';

/** `minMoves` : longueur visée pour le plus court chemin. */
const PONDS = [
  { size: 7, rocks: 9, minMoves: 5 },
  { size: 8, rocks: 11, minMoves: 7 },
  { size: 10, rocks: 17, minMoves: 10 },
];
const MAX_TRIES = 600;

// --- Règles --------------------------------------------------------------------------------------

/** Case d'arrêt en glissant depuis `from`, contre un rocher ou un bord. */
export function slide(rocks, size, from, direction) {
  const [dRow, dCol] = DIRS[direction];
  let row = Math.floor(from / size);
  let col = from % size;
  for (;;) {
    const nextRow = row + dRow;
    const nextCol = col + dCol;
    const outside = nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size;
    if (outside || rocks.has(nextRow * size + nextCol)) return row * size + col;
    row = nextRow;
    col = nextCol;
  }
}

/** Nombre minimal de glissades vers chaque case d'arrêt (parcours en largeur). */
export function distancesFrom(rocks, size, start) {
  const distances = new Map([[start, 0]]);
  const queue = [start];
  for (const current of queue) {
    for (const direction in DIRS) {
      const next = slide(rocks, size, current, direction);
      if (distances.has(next)) continue;
      distances.set(next, distances.get(current) + 1);
      queue.push(next);
    }
  }
  return distances;
}

/** Tire des mares au hasard et garde la plus longue, ou la première assez difficile. */
export function createPond({ size, rocks: rockCount, minMoves }, rng) {
  let best = null;
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const [start, ...others] = rng.shuffle(range(size * size));
    const rocks = new Set(others.slice(0, rockCount));
    for (const [goal, moves] of distancesFrom(rocks, size, start)) {
      if (!best || moves > best.target) best = { rocks, start, goal, target: moves };
    }
    if (best.target >= minMoves) break;
  }
  return best;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'glissade',
  name: 'Glissade',
  group: 'cogiter',
  tag: 'Mare gelée. Freins non fournis.',
  daily: 1,
  levels: ['Flaque', 'Mare', 'Étang'],
  score: 'coups',
  rules: [
    'Le cochon glisse tout droit jusqu’au premier obstacle.',
    'Il doit s’arrêter pile sur la truffe : passer dessus ne compte pas.',
    'Glisse le doigt, ou utilise les flèches. L’objectif est le plus court chemin.',
  ],
  goals: [
    ['Attrape une truffe', result => result.win],
    [
      'Trouve le plus court chemin sur la Mare',
      result => result.level >= 1 && result.score === result.target,
    ],
    [
      'Trouve le plus court chemin sur l’Étang',
      result => result.level === 2 && result.score === result.target,
    ],
  ],

  mount(root, api) {
    const { size } = PONDS[api.level];
    const { rocks, start, goal, target } = createPond(PONDS[api.level], api.rng);
    let position = start;
    let moves = 0;
    let over = false;

    /** Place un élément sur une case, en pourcentage du plateau. */
    const place = (element, index) => {
      element.style.left = `${((index % size) * 100) / size}%`;
      element.style.top = `${(Math.floor(index / size) * 100) / size}%`;
    };
    const tile = (className, index, svg = '') => {
      const side = `${100 / size}%`;
      const element = h(`div.${className}`, { svg, style: `width:${side};height:${side}` });
      place(element, index);
      return element;
    };

    const hero = tile('sprite', start, pig(api.pig));
    const stage = h(
      'div.stage.ice',
      { tabindex: 0, role: 'application', 'aria-label': 'Mare gelée', style: `--n:${size}` },
      [...rocks].map(index => tile('rock', index)),
      tile('goal', goal, truffle()),
      hero,
    );
    const showStats = () => api.stats({ Coups: moves, Objectif: target });

    const pad = steer(api, stage, direction => {
      if (over) return;
      const next = slide(rocks, size, position, direction);
      if (next === position) return; // déjà contre l'obstacle : le coup ne compte pas
      position = next;
      moves++;
      place(hero, position);
      api.sfx.tap();
      showStats();
      if (position !== goal) return;
      over = true;
      api.finish(
        {
          win: true,
          score: moves,
          target,
          text:
            moves === target
              ? 'Le plus court chemin. Chapeau.'
              : `Truffe attrapée. On peut le faire en ${target} coups.`,
        },
        500,
      );
    });

    function restart() {
      if (over) return;
      position = start;
      moves = 0;
      place(hero, start);
      showStats();
    }

    showStats();
    root.append(
      stage,
      h(
        'div.tools',
        h('button.btn.soft', { type: 'button', onclick: restart }, 'Reprendre au début'),
      ),
      pad,
    );
  },
};
