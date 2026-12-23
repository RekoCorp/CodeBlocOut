/** Pêle-mêle : un taquin. On remet en ordre le portrait de son cochon. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { pig } from '../art/pig.js';
import { neighbours4, range } from './common.js';

const SIZES = [3, 4, 5];

// --- Règles --------------------------------------------------------------------------------------
// `tiles[place]` donne le numéro du morceau posé là. Le dernier numéro représente le trou.

export const isSolved = tiles => tiles.every((tile, place) => tile === place);

/** Mélange en jouant de vrais coups : le puzzle reste donc toujours soluble. */
export function shuffleTiles(size, rng) {
  const hole = size * size - 1;
  const tiles = range(size * size);
  let holePlace = hole;
  let previous = -1;
  do {
    for (let step = 0; step < size ** 4; step++) {
      // On ne revient pas aussitôt en arrière, sinon le mélange piétine.
      const options = neighbours4(holePlace, size, size).filter(place => place !== previous);
      const from = rng.pick(options);
      tiles[holePlace] = tiles[from];
      tiles[from] = hole;
      previous = holePlace;
      holePlace = from;
    }
  } while (isSolved(tiles));
  return tiles;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'pelemele',
  name: 'Pêle-mêle',
  group: 'cogiter',
  tag: 'Recolle le portrait de ton cochon.',
  daily: 1,
  levels: ['3 × 3', '4 × 4', '5 × 5'],
  score: 'coups',
  rules: [
    'Pousse les morceaux vers le trou jusqu’à remettre les numéros dans l’ordre.',
    'Touche un morceau aligné avec le trou pour pousser toute la rangée.',
    'Au clavier : flèches pour choisir, Entrée pour pousser.',
  ],
  goals: [
    ['Recolle un 3 × 3', result => result.win],
    ['Recolle un 4 × 4', result => result.win && result.level >= 1],
    [
      'Recolle un 4 × 4 en moins de 3 minutes',
      result => result.win && result.level >= 1 && result.time < 180,
    ],
  ],

  mount(root, api) {
    const size = SIZES[api.level];
    const hole = size * size - 1;
    const tiles = shuffleTiles(size, api.rng);
    let moves = 0;
    let over = false;

    // Sans la tenue : un chapeau élargit le dessin, et le portrait serait mal cadré.
    const [breedId] = api.pig.split('+');
    const drawing = pig(breedId, { attrs: 'xmlns="http://www.w3.org/2000/svg"' });
    const portrait = `url("data:image/svg+xml,${encodeURIComponent(drawing)}")`;

    const board = grid(api, {
      rows: size,
      cols: size,
      cls: 'tiles',
      label: 'Portrait en morceaux',
      onTap: push,
    });

    function push(place) {
      const holePlace = tiles.indexOf(hole);
      const sameRow = Math.floor(place / size) === Math.floor(holePlace / size);
      const sameCol = place % size === holePlace % size;
      if (over || place === holePlace || (!sameRow && !sameCol)) return;

      // On rapproche les morceaux un par un, du trou jusqu'à la case touchée.
      const step = Math.sign(place - holePlace) * (sameRow ? 1 : size);
      for (let current = holePlace; current !== place; current += step) {
        tiles[current] = tiles[current + step];
        moves++;
      }
      tiles[place] = hole;
      api.sfx.tap();
      api.clock.start();
      draw();

      if (!isSolved(tiles)) return;
      over = true;
      api.clock.stop();
      board.el.classList.add('whole'); // colle les morceaux et montre le dernier
      api.finish(
        {
          win: true,
          score: moves,
          time: api.clock.value,
          text: 'Le portrait est complet. Quel charisme.',
        },
        700,
      );
    }

    function draw() {
      board.cells.forEach((cell, place) => {
        const tile = tiles[place];
        const isHole = tile === hole;
        const col = tile % size;
        const row = Math.floor(tile / size);
        cell.classList.toggle('hole', isHole);
        cell.style.backgroundImage = portrait;
        cell.style.backgroundSize = `${size * 100}%`;
        cell.style.backgroundPosition = `${(col * 100) / (size - 1)}% ${(row * 100) / (size - 1)}%`;
        cell.replaceChildren(isHole ? '' : h('b', String(tile + 1)));
        cell.setAttribute('aria-label', isHole ? 'Trou' : `Morceau ${tile + 1}`);
      });
      api.stats({ Coups: moves });
    }

    draw();
    root.append(board.el);
  },
};
