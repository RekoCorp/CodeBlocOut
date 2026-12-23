/** Bain de boue : agrandir la flaque du coin jusqu'à n'avoir plus qu'une couleur. */
import { h, digitKey, isDialogOpen } from '../ui/dom.js';
import { neighbours4 } from './common.js';

/** Couleurs du bassin. Le symbole aide les personnes qui distinguent mal les teintes. */
const COLOURS = [
  { name: 'Boue', symbol: '●' },
  { name: 'Trèfle', symbol: '▲' },
  { name: 'Betterave', symbol: '■' },
  { name: 'Paille', symbol: '◆' },
  { name: 'Mare', symbol: '≈' },
  { name: 'Lait', symbol: '+' },
];
const SIZES = [9, 12, 15];
const SPARE_BUCKETS = [3, 2, 1]; // seaux offerts en plus de la solution de l'ordinateur

// --- Règles --------------------------------------------------------------------------------------

/** Cases de la flaque : celles reliées au coin en haut à gauche par la même couleur. */
export function puddle(colours, size) {
  const cells = new Set([0]);
  const queue = [0];
  while (queue.length) {
    for (const next of neighbours4(queue.pop(), size, size)) {
      if (cells.has(next) || colours[next] !== colours[0]) continue;
      cells.add(next);
      queue.push(next);
    }
  }
  return cells;
}

/** Bassin obtenu en versant une couleur dans la flaque. */
export function pour(colours, size, colour) {
  const wet = puddle(colours, size);
  return colours.map((current, index) => (wet.has(index) ? colour : current));
}

/**
 * Nombre de seaux d'une solution simple : prendre à chaque fois la couleur qui
 * agrandit le plus la flaque. Ce n'est pas forcément le minimum, mais c'est toujours faisable.
 */
export function greedyBuckets(colours, size) {
  let buckets = 0;
  while (puddle(colours, size).size < size * size) {
    let best = null;
    COLOURS.forEach((_, colour) => {
      if (colour === colours[0]) return;
      const next = pour(colours, size, colour);
      const covered = puddle(next, size).size;
      if (!best || covered > best.covered) best = { next, covered };
    });
    colours = best.next;
    buckets++;
  }
  return buckets;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'bain',
  name: 'Bain de boue',
  group: 'cogiter',
  tag: 'Une seule couleur doit rester.',
  daily: 1,
  levels: ['Bassine', 'Baignoire', 'Marécage'],
  score: 'coups',
  rules: [
    'La flaque part du coin en haut à gauche.',
    'Choisis une couleur : la flaque la prend et avale les cases voisines de cette teinte.',
    'Recouvre tout avant d’épuiser tes seaux.',
  ],
  goals: [
    ['Recouvre une Bassine', result => result.win],
    [
      'Recouvre une Baignoire avec 2 seaux d’avance',
      result => result.win && result.level >= 1 && result.left >= 2,
    ],
    ['Recouvre un Marécage', result => result.win && result.level === 2],
  ],

  mount(root, api) {
    const size = SIZES[api.level];
    const total = size * size;
    let colours = Array.from({ length: total }, () => api.rng.int(COLOURS.length));
    const maxBuckets = greedyBuckets(colours, size) + SPARE_BUCKETS[api.level];
    let used = 0;
    let over = false;

    const cells = colours.map(() => h('i'));
    const basin = h('div.flood', { style: `--c:${size};--r:${size}`, role: 'img' }, cells);
    const buttons = COLOURS.map(({ name, symbol }, colour) =>
      h(
        `button.paint.f${colour}`,
        { type: 'button', 'aria-label': name, title: name, onclick: () => choose(colour) },
        symbol,
      ),
    );

    function choose(colour) {
      if (over || colour === colours[0]) return;
      colours = pour(colours, size, colour);
      used++;
      api.sfx.tap();
      draw();

      const covered = puddle(colours, size).size;
      const win = covered === total;
      if (!win && used < maxBuckets) return;
      over = true;
      api.finish(
        {
          win,
          score: used,
          left: maxBuckets - used,
          text: win
            ? 'Une seule couleur, un seul bonheur.'
            : `Plus de seaux. Il restait ${total - covered} cases.`,
        },
        400,
      );
    }

    function draw() {
      cells.forEach((cell, index) => {
        cell.className = `f${colours[index]}`;
        cell.textContent = COLOURS[colours[index]].symbol;
      });
      buttons.forEach((button, colour) => {
        button.disabled = colour === colours[0];
      });
      const covered = puddle(colours, size).size;
      basin.setAttribute('aria-label', `Bassin : ${covered} cases recouvertes sur ${total}`);
      api.stats({ Seaux: maxBuckets - used });
    }

    api.on(window, 'keydown', event => {
      const digit = digitKey(event);
      if (digit >= 1 && digit <= COLOURS.length && !isDialogOpen()) choose(digit - 1);
    });

    draw();
    root.append(basin, h('div.keys.six', buttons));
  },
};
