/** Saute-cochon : un solitaire. On saute par-dessus un voisin, qui rentre à la ferme. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { pig } from '../art/pig.js';
import { range } from './common.js';

const SIZE = 7;
const CELLS = SIZE * SIZE;
const CENTRE = 24;
const PIG_COUNTS = [7, 13, 20, 32];

// --- Règles --------------------------------------------------------------------------------------

/** Le plateau est une croix : les quatre coins de 2 × 2 cases n'existent pas. */
export function isOnBoard(index) {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const inMiddle = value => value >= 2 && value <= 4;
  return inMiddle(row) || inMiddle(col);
}

/** Alignements depuis une case : { over: case voisine, to: case deux pas plus loin }. */
function leapsFrom(index) {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const leaps = [];
  for (const [dRow, dCol] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const toRow = row + 2 * dRow;
    const toCol = col + 2 * dCol;
    if (toRow < 0 || toRow >= SIZE || toCol < 0 || toCol >= SIZE) continue;
    const to = toRow * SIZE + toCol;
    if (isOnBoard(to)) leaps.push({ over: (row + dRow) * SIZE + col + dCol, to });
  }
  return leaps;
}

/** Sauts permis pour le cochon d'une case. `pigs` vaut vrai là où il y a un cochon. */
export const possibleJumps = (pigs, index) =>
  pigs[index] ? leapsFrom(index).filter(({ over, to }) => pigs[over] && !pigs[to]) : [];

/**
 * Crée un niveau à rebours : on part d'un seul cochon au centre et on défait des sauts.
 * Rejouer ces sauts à l'endroit donne une solution, donc le niveau est toujours faisable.
 */
export function createLevel(count, rng) {
  if (count === 32) return range(CELLS).map(index => isOnBoard(index) && index !== CENTRE);

  for (;;) {
    const pigs = Array(CELLS).fill(false);
    pigs[CENTRE] = true;
    let placed = 1;
    while (placed < count) {
      const undoable = range(CELLS)
        .filter(index => pigs[index])
        .flatMap(from =>
          leapsFrom(from)
            .filter(({ over, to }) => !pigs[over] && !pigs[to])
            .map(leap => ({ from, ...leap })),
        );
      if (!undoable.length) break; // impasse : on recommence
      const { from, over, to } = rng.pick(undoable);
      pigs[from] = false;
      pigs[over] = true;
      pigs[to] = true;
      placed++;
    }
    if (placed === count) return pigs;
  }
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'saute',
  name: 'Saute-cochon',
  group: 'cogiter',
  tag: 'À la fin, il n’en restera qu’un.',
  daily: 1,
  levels: ['7 cochons', '13 cochons', '20 cochons', 'Grande croix'],
  score: 'cochons',
  rules: [
    'Un cochon saute par-dessus son voisin et atterrit dans la case libre juste derrière.',
    'Le cochon sauté rentre à la ferme.',
    'Touche un cochon, puis sa case d’arrivée. Le but : n’en laisser qu’un.',
  ],
  goals: [
    ['Termine avec un seul cochon', result => result.win],
    ['Réussis les 20 cochons', result => result.win && result.level >= 2],
    ['Dompte la Grande croix', result => result.win && result.level === 3],
  ],

  mount(root, api) {
    const initial = createLevel(PIG_COUNTS[api.level], api.rng);
    let pigs = [...initial];
    let selected = -1;
    let over = false;
    const history = [];

    const board = grid(api, {
      rows: SIZE,
      cols: SIZE,
      cls: 'hop',
      label: 'Croix de cochons',
      setup(cell, index) {
        if (isOnBoard(index)) return;
        cell.classList.add('void');
        cell.disabled = true;
      },
      onTap: tap,
    });

    const countPigs = () => pigs.filter(Boolean).length;

    function tap(index) {
      if (over) return;
      const jump = possibleJumps(pigs, selected).find(({ to }) => to === index);
      if (jump) {
        play(jump);
        return;
      }
      const canMove = possibleJumps(pigs, index).length > 0;
      selected = canMove && index !== selected ? index : -1;
      draw();
    }

    function play({ over: jumped, to }) {
      history.push([...pigs]);
      pigs[selected] = false;
      pigs[jumped] = false;
      pigs[to] = true;
      selected = -1;
      api.sfx.oink();
      draw();

      const remaining = countPigs();
      if (remaining === 1) {
        over = true;
        api.finish({
          win: true,
          score: 1,
          text: pigs[CENTRE]
            ? 'Un seul cochon, pile au centre. La classe.'
            : 'Un seul cochon, et il a toute la place.',
        });
      } else if (!pigs.some((_, index) => possibleJumps(pigs, index).length)) {
        api.toast(`Plus aucun saut, il reste ${remaining} cochons. Annule ou recommence.`);
      }
    }

    function undo() {
      if (over || !history.length) return;
      pigs = history.pop();
      selected = -1;
      draw();
    }

    function restart() {
      if (over) return;
      pigs = [...initial];
      history.length = 0;
      selected = -1;
      draw();
    }

    function draw() {
      const targets = possibleJumps(pigs, selected).map(({ to }) => to);
      board.cells.forEach((cell, index) => {
        if (!isOnBoard(index)) return;
        const isDrawn = cell.firstChild !== null;
        if (isDrawn !== pigs[index]) cell.innerHTML = pigs[index] ? pig(api.pig) : '';
        cell.classList.toggle('sel', index === selected);
        cell.classList.toggle('target', targets.includes(index));
        const place = `Ligne ${Math.floor(index / SIZE) + 1}, colonne ${(index % SIZE) + 1}`;
        const content = pigs[index]
          ? 'cochon'
          : targets.includes(index)
            ? 'arrivée possible'
            : 'libre';
        cell.setAttribute('aria-label', `${place}, ${content}`);
      });
      api.stats({ Restent: countPigs() });
    }

    root.append(
      board.el,
      h(
        'div.tools',
        h('button.btn.soft', { type: 'button', onclick: undo }, 'Annuler'),
        h('button.btn.soft', { type: 'button', onclick: restart }, 'Reprendre au début'),
      ),
    );
    draw();
  },
};
