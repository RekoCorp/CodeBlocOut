/** Ça va péter : nourrir les cochons de haricots pour déclencher des explosions en chaîne. */
import { grid } from '../ui/board.js';
import { plural } from '../ui/dom.js';
import { boomAt, shake } from '../ui/effects.js';
import { pig } from '../art/pig.js';
import { DIRS } from '../ui/board.js';
import { range } from './common.js';

const BEANS_TO_EXPLODE = 4;
const YARDS = [
  { size: 4, holes: 2, spareBeans: 3 },
  { size: 5, holes: 4, spareBeans: 3 },
  { size: 6, holes: 6, spareBeans: 2 },
];

// --- Règles --------------------------------------------------------------------------------------
// `beans[index]` donne le nombre de haricots avalés, ou 0 si la case est vide.

/** Dans chaque direction, le premier cochon rencontré reçoit un haricot. */
export function hitBy(beans, size, index) {
  const targets = [];
  for (const [dRow, dCol] of Object.values(DIRS)) {
    let row = Math.floor(index / size) + dRow;
    let col = (index % size) + dCol;
    while (row >= 0 && row < size && col >= 0 && col < size) {
      const place = row * size + col;
      if (beans[place]) {
        targets.push(place);
        break;
      }
      row += dRow;
      col += dCol;
    }
  }
  return targets;
}

/**
 * Nourrit un cochon et calcule toute la réaction.
 * @returns liste d'étapes { beans, exploded } : l'état après chaque vague et ses explosions.
 *          La première étape est le repas lui-même, sans explosion.
 */
export function feed(beans, size, index) {
  let current = [...beans];
  current[index]++;
  const steps = [{ beans: current, exploded: [] }];
  let ready = current[index] >= BEANS_TO_EXPLODE ? [index] : [];

  while (ready.length) {
    current = [...current];
    for (const place of ready) current[place] = 0;
    const overfed = new Set();
    for (const place of ready) {
      for (const target of hitBy(current, size, place)) {
        current[target]++;
        if (current[target] >= BEANS_TO_EXPLODE) overfed.add(target);
      }
    }
    steps.push({ beans: current, exploded: ready });
    ready = [...overfed];
  }
  return steps;
}

const countExplosions = steps => steps.reduce((sum, step) => sum + step.exploded.length, 0);

/** Haricots nécessaires en choisissant toujours la plus grosse réaction : c'est donc faisable. */
export function greedyBeans(beans, size) {
  let used = 0;
  while (beans.some(Boolean)) {
    let best = null;
    beans.forEach((count, index) => {
      if (!count) return;
      const steps = feed(beans, size, index);
      // À explosions égales, on préfère le cochon le plus plein.
      const value = countExplosions(steps) * 100 + count;
      if (!best || value > best.value) best = { value, next: steps.at(-1).beans };
    });
    beans = best.next;
    used++;
  }
  return used;
}

export function createYard({ size, holes }, rng) {
  const empty = new Set(rng.shuffle(range(size * size)).slice(0, holes));
  return range(size * size).map(index => (empty.has(index) ? 0 : 1 + rng.int(3)));
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'peter',
  name: 'Ça va péter',
  group: 'cogiter',
  tag: 'Des haricots, des cochons, et la physique.',
  daily: 1,
  levels: ['Apéro', 'Cassoulet', 'Banquet'],
  score: 'coups',
  rules: [
    'Touche un cochon pour lui donner un haricot. Au quatrième, il explose.',
    'Chaque explosion envoie un haricot dans les quatre directions, au premier cochon rencontré.',
    'Fais tout sauter avant de vider ta réserve. Aucun cochon n’est blessé : ils atterrissent dans la paille.',
  ],
  goals: [
    ['Fais sauter l’Apéro', result => result.win],
    [
      'Fais sauter le Cassoulet avec 2 haricots de reste',
      result => result.win && result.level >= 1 && result.left >= 2,
    ],
    ['Déclenche 8 explosions d’un seul haricot', result => result.win && result.longestChain >= 8],
  ],

  mount(root, api) {
    const { size, spareBeans } = YARDS[api.level];
    let beans = createYard(YARDS[api.level], api.rng);
    const reserve = greedyBeans(beans, size) + spareBeans;
    const drawn = []; // dernier état affiché de chaque case, pour ne redessiner que le nécessaire
    let used = 0;
    let longestChain = 0;
    let busy = false; // vrai pendant une réaction en chaîne
    let over = false;

    const board = grid(api, {
      rows: size,
      cols: size,
      cls: 'beans',
      label: 'Cochons à nourrir',
      onTap(index) {
        if (busy || over || !beans[index]) return;
        used++;
        api.sfx.tap();
        const steps = feed(beans, size, index);
        longestChain = Math.max(longestChain, countExplosions(steps));
        beans = steps.at(-1).beans;
        busy = true;
        showStep(steps, 0);
      },
    });

    /** Affiche les vagues l'une après l'autre. */
    function showStep(steps, number) {
      const { beans: state, exploded } = steps[number];
      for (const index of exploded) boomAt(board.cells[index], 5, ['face', 'poop', 'gas']);
      if (exploded.length) {
        api.sfx.boom();
        shake();
      }
      draw(state);
      if (number + 1 < steps.length) {
        api.after(number ? 190 : 90, () => showStep(steps, number + 1));
        return;
      }
      busy = false;
      checkEnd();
    }

    function checkEnd() {
      const standing = beans.filter(Boolean).length;
      const left = reserve - used;
      const win = standing === 0;
      if (!win && left > 0) return;
      over = true;
      api.finish(
        {
          win,
          score: used,
          left,
          longestChain,
          text: win
            ? `Plus rien debout. Plus belle réaction : ${plural(longestChain, 'explosion')} à la chaîne.`
            : `Plus de haricots. ${standing > 1 ? `${standing} cochons digèrent` : '1 cochon digère'} en paix.`,
        },
        500,
      );
    }

    function draw(state) {
      state.forEach((count, index) => {
        const shown = Math.min(count, BEANS_TO_EXPLODE);
        if (drawn[index] === shown) return;
        drawn[index] = shown;
        const cell = board.cells[index];
        const mood = ['', 'joie', 'calme', 'triste', 'triste'][shown];
        cell.className = `cell b${shown}`;
        cell.innerHTML = shown ? `${pig('ouest', { mood })}<b>${shown}</b>` : '';
        cell.setAttribute('aria-label', shown ? `Cochon, ${plural(shown, 'haricot')}` : 'Vide');
      });
      api.stats({ Haricots: reserve - used, Cochons: state.filter(Boolean).length });
    }

    draw(beans);
    root.append(board.el);
  },
};
