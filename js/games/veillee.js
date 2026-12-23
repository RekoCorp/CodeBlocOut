/** Extinction des feux : toucher une loge inverse sa lanterne et celles des voisines. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { pig } from '../art/pig.js';
import { neighbours4, range } from './common.js';

const SIZES = [4, 5, 6];
const PRESSES = [5, 7, 10]; // touches utilisées pour créer le niveau, donc nombre suffisant

// --- Règles --------------------------------------------------------------------------------------

/** Loges inversées par un toucher : elle-même et ses voisines. */
export const affected = (index, size) => [index, ...neighbours4(index, size, size)];

/** On part d'une étable éteinte et on touche au hasard : refaire ces touches la rééteint. */
export function createBarn(size, presses, rng) {
  let lit;
  do {
    lit = Array(size * size).fill(false);
    for (const pressed of rng.shuffle(range(size * size)).slice(0, presses)) {
      for (const index of affected(pressed, size)) lit[index] = !lit[index];
    }
  } while (!lit.includes(true)); // certaines touches s'annulent entre elles
  return lit;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'veillee',
  name: 'Extinction des feux',
  group: 'cogiter',
  tag: 'Éteins l’étable pour que tout le monde dorme.',
  daily: 1,
  levels: ['4 × 4', '5 × 5', '6 × 6'],
  score: 'coups',
  rules: [
    'Toucher une loge inverse sa lanterne et celles des loges voisines (haut, bas, gauche, droite).',
    'Éteins toutes les lanternes.',
    'L’objectif affiché est toujours atteignable.',
  ],
  goals: [
    ['Endors une étable 4 × 4', result => result.win],
    [
      'Atteins l’objectif en 5 × 5 ou plus',
      result => result.win && result.level >= 1 && result.score <= result.target,
    ],
    ['Endors une étable 6 × 6', result => result.win && result.level === 2],
  ],

  mount(root, api) {
    const size = SIZES[api.level];
    const target = PRESSES[api.level];
    const initial = createBarn(size, target, api.rng);
    let lit = [...initial];
    let moves = 0;
    let over = false;

    const board = grid(api, {
      rows: size,
      cols: size,
      cls: 'barn',
      label: 'Loges de l’étable',
      onTap: press,
    });

    function press(index) {
      if (over) return;
      const changed = affected(index, size);
      for (const i of changed) lit[i] = !lit[i];
      moves++;
      api.sfx.tap();
      draw(changed);
      if (lit.includes(true)) return;
      over = true;
      api.finish({
        win: true,
        score: moves,
        target,
        text:
          moves <= target
            ? 'Objectif tenu. Ça ronfle déjà.'
            : `Tout le monde dort. L’objectif était de ${target} coups.`,
      });
    }

    function restart() {
      if (over) return;
      lit = [...initial];
      moves = 0;
      draw(range(lit.length));
    }

    function draw(changed) {
      for (const index of changed) {
        const cell = board.cells[index];
        cell.innerHTML = pig('ouest', { mood: lit[index] ? 'calme' : 'dodo' });
        cell.classList.toggle('lit', lit[index]);
        cell.setAttribute('aria-label', `Loge ${index + 1}, ${lit[index] ? 'allumée' : 'éteinte'}`);
      }
      api.stats({ Coups: moves, Objectif: target });
    }

    root.append(
      board.el,
      h(
        'div.tools',
        h('button.btn.soft', { type: 'button', onclick: restart }, 'Reprendre au début'),
      ),
    );
    draw(range(lit.length));
  },
};
