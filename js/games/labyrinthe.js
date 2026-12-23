/** Champ de maïs : rejoindre la truffe dans un labyrinthe, parfois de nuit. */
import { h } from '../ui/dom.js';
import { steer, DIRS } from '../ui/board.js';
import { pig, truffle } from '../art/pig.js';

const SIZES = [9, 14, 13];
const NIGHT_LEVEL = 2;
const OPPOSITE = { haut: 'bas', bas: 'haut', gauche: 'droite', droite: 'gauche' };

// --- Règles --------------------------------------------------------------------------------------

/** Case voisine dans une direction, ou -1 au bord du champ. */
export function neighbour(index, direction, size) {
  const row = Math.floor(index / size) + DIRS[direction][0];
  const col = (index % size) + DIRS[direction][1];
  const inside = row >= 0 && row < size && col >= 0 && col < size;
  return inside ? row * size + col : -1;
}

/**
 * Crée un labyrinthe « parfait » : un seul chemin relie deux cases quelconques.
 * On avance au hasard vers une case neuve et on revient sur ses pas dans les impasses.
 * @returns pour chaque case, l'ensemble des directions ouvertes
 */
export function createMaze(size, rng) {
  const paths = Array.from({ length: size * size }, () => new Set());
  const visited = new Set([0]);
  const trail = [0];
  while (trail.length) {
    const current = trail.at(-1);
    const options = Object.keys(DIRS).filter(direction => {
      const next = neighbour(current, direction, size);
      return next >= 0 && !visited.has(next);
    });
    if (!options.length) {
      trail.pop();
      continue;
    }
    const direction = rng.pick(options);
    const next = neighbour(current, direction, size);
    paths[current].add(direction);
    paths[next].add(OPPOSITE[direction]);
    visited.add(next);
    trail.push(next);
  }
  return paths;
}

/** Avance jusqu'au prochain croisement, à un mur ou à la sortie. */
export function run(paths, size, from, direction) {
  const exit = size * size - 1;
  let position = from;
  while (paths[position].has(direction)) {
    position = neighbour(position, direction, size);
    const sideways = [...paths[position]].some(
      open => open !== direction && open !== OPPOSITE[direction],
    );
    if (sideways || position === exit) break;
  }
  return position;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'labyrinthe',
  name: 'Champ de maïs',
  group: 'vif',
  tag: 'Il y a une truffe à la sortie. Paraît-il.',
  daily: 1,
  levels: ['Petit champ', 'Grand champ', 'De nuit'],
  score: 'temps',
  rules: [
    'Rejoins la truffe en bas à droite.',
    'Flèches ou glissé du doigt : le cochon file jusqu’au prochain croisement.',
    'De nuit, ta lanterne n’éclaire que tes environs.',
  ],
  goals: [
    ['Sors du Petit champ', result => result.win],
    [
      'Sors du Grand champ en moins d’une minute',
      result => result.level === 1 && result.score < 60,
    ],
    ['Sors du champ de nuit', result => result.level === NIGHT_LEVEL],
  ],

  mount(root, api) {
    const size = SIZES[api.level];
    const exit = size * size - 1;
    const paths = createMaze(size, api.rng);
    let position = 0;
    let over = false;

    const side = `${100 / size}%`;
    const hero = h('div.sprite', { svg: pig(api.pig), style: `width:${side};height:${side}` });
    const goal = h('div.goal', {
      svg: truffle(),
      style: `right:0;bottom:0;width:${side};height:${side}`,
    });
    const night = api.level === NIGHT_LEVEL ? h('div.dark') : null;
    const stage = h(
      'div.stage.maze',
      { tabindex: 0, role: 'application', 'aria-label': 'Champ de maïs' },
      h('div.walls', { svg: drawWalls(paths, size) }),
      goal,
      hero,
      night,
    );

    const pad = steer(api, stage, direction => {
      if (over) return;
      api.clock.start(); // le chrono part au premier mouvement
      const next = run(paths, size, position, direction);
      if (next === position) return;
      position = next;
      api.sfx.tap();
      draw();
      if (position !== exit) return;
      over = true;
      api.clock.stop();
      api.finish({ win: true, score: api.clock.value, text: 'La truffe existait vraiment.' }, 400);
    });

    function draw() {
      const col = position % size;
      const row = Math.floor(position / size);
      hero.style.left = `${(col * 100) / size}%`;
      hero.style.top = `${(row * 100) / size}%`;
      // Centre du halo de lumière.
      night?.style.setProperty('--x', `${((col + 0.5) * 100) / size}%`);
      night?.style.setProperty('--y', `${((row + 0.5) * 100) / size}%`);
    }

    draw();
    api.stats({});
    root.append(stage, pad);
  },
};

/** Trace les murs en un seul chemin SVG. Le contour du champ vient du CSS. */
function drawWalls(paths, size) {
  const unit = 10;
  let walls = '';
  paths.forEach((open, index) => {
    const x = (index % size) * unit;
    const y = Math.floor(index / size) * unit;
    const isLastCol = index % size === size - 1;
    const isLastRow = index >= size * (size - 1);
    if (!isLastCol && !open.has('droite')) walls += `M${x + unit} ${y}v${unit}`;
    if (!isLastRow && !open.has('bas')) walls += `M${x} ${y + unit}h${unit}`;
  });
  const total = size * unit;
  return `<svg viewBox="0 0 ${total} ${total}" aria-hidden="true"><path d="${walls}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}
