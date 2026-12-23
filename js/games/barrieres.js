/** Barrières : fermer le quatrième côté d'un enclos le rapporte et fait rejouer. */
import { h } from '../ui/dom.js';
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

const SIZE = 5; // enclos par côté
const HORIZONTAL_COUNT = SIZE * (SIZE + 1);
export const FENCE_COUNT = 2 * HORIZONTAL_COUNT;

// --- Règles --------------------------------------------------------------------------------------
// Les barrières horizontales sont numérotées d'abord (5 par rangée), puis les verticales
// (6 par rangée). `fences[numéro]` vaut 0 si elle est absente, sinon le joueur qui l'a posée.

/** Les quatre barrières de chaque enclos : haut, bas, gauche, droite. */
const FENCES_OF_PEN = range(SIZE * SIZE).map(pen => {
  const row = Math.floor(pen / SIZE);
  const col = pen % SIZE;
  const left = HORIZONTAL_COUNT + row * (SIZE + 1) + col;
  return [pen, pen + SIZE, left, left + 1];
});
/** L'inverse : les enclos (un ou deux) que touche chaque barrière. */
const PENS_OF_FENCE = range(FENCE_COUNT).map(fence =>
  range(SIZE * SIZE).filter(pen => FENCES_OF_PEN[pen].includes(fence)),
);

const sidesClosed = (fences, pen) => FENCES_OF_PEN[pen].filter(fence => fences[fence]).length;

/** Enclos que l'on fermerait en posant cette barrière. */
export const pensClosedBy = (fences, fence) =>
  PENS_OF_FENCE[fence].filter(pen => sidesClosed(fences, pen) === 3);

// --- Ordinateur ----------------------------------------------------------------------------------

/** Nombre d'enclos que l'adversaire raflerait à la suite sur ce plateau. */
function pensOffered(fences) {
  const board = [...fences];
  let offered = 0;
  for (;;) {
    const next = board.findIndex((owner, fence) => !owner && pensClosedBy(board, fence).length > 0);
    if (next < 0) return offered;
    offered += pensClosedBy(board, next).length;
    board[next] = 1;
  }
}

/**
 * 1. Fermer un enclos si possible.
 * 2. Sinon, jouer une barrière sans danger (jamais la troisième d'un enclos).
 * 3. Sinon, le Sanglier sacrifie le moins d'enclos possible. Les autres jouent au hasard.
 * Le Porcelet oublie parfois les deux premières règles.
 */
export function chooseFence(fences, strength, rng) {
  const free = rng.shuffle(range(FENCE_COUNT).filter(fence => !fences[fence]));
  const isDistracted = chance => strength === 0 && rng() >= chance;

  const closing = free.filter(fence => pensClosedBy(fences, fence).length > 0);
  if (closing.length && !isDistracted(0.6)) return closing[0];

  const isSafe = fence => PENS_OF_FENCE[fence].every(pen => sidesClosed(fences, pen) < 2);
  const safe = free.filter(isSafe);
  if (safe.length && !isDistracted(0.4)) return safe[0];

  if (strength < 2) return free[0];
  let best = { fence: free[0], cost: Infinity };
  for (const fence of free) {
    const next = [...fences];
    next[fence] = 1;
    const cost = pensOffered(next);
    if (cost < best.cost) best = { fence, cost };
  }
  return best.fence;
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'barrieres',
  name: 'Barrières',
  group: 'duel',
  tag: 'Qui ferme l’enclos garde le cochon.',
  levels: DUEL_LEVELS,
  rules: [
    'Chacun son tour, on pose une barrière entre deux piquets.',
    'Fermer le quatrième côté d’un enclos le rapporte et fait rejouer.',
    'Évite de poser la troisième barrière d’un enclos : l’autre n’attend que ça.',
  ],
  goals: DUEL_GOALS,

  mount(root, api) {
    const twoPlayers = api.level === TWO_PLAYERS;
    const pigs = duelPigs(api.pig);
    const fences = Array(FENCE_COUNT).fill(0);
    const owners = Array(SIZE * SIZE).fill(0);
    let player = 1;
    let thinking = false;
    let over = false;

    // La grille CSS alterne piquets (rangées impaires) et enclos (rangées paires).
    const at = (gridRow, gridCol) => `grid-area:${gridRow}/${gridCol}`;
    const penElements = owners.map((_, pen) =>
      h('div.pen', { style: at(Math.floor(pen / SIZE) * 2 + 2, (pen % SIZE) * 2 + 2) }),
    );
    const posts = range((SIZE + 1) ** 2).map(post =>
      h('i.post', {
        style: at(Math.floor(post / (SIZE + 1)) * 2 + 1, (post % (SIZE + 1)) * 2 + 1),
      }),
    );
    const fenceButtons = fences.map((_, fence) => fenceButton(fence));

    function fenceButton(fence) {
      const horizontal = fence < HORIZONTAL_COUNT;
      const number = horizontal ? fence : fence - HORIZONTAL_COUNT;
      const perRow = horizontal ? SIZE : SIZE + 1;
      const row = Math.floor(number / perRow);
      const col = number % perRow;
      return h(`button.bar.${horizontal ? 'hz' : 'vt'}`, {
        type: 'button',
        'aria-label': `Barrière ${horizontal ? 'horizontale' : 'verticale'}, rangée ${row + 1}, place ${col + 1}`,
        style: horizontal ? at(row * 2 + 1, col * 2 + 2) : at(row * 2 + 2, col * 2 + 1),
        onclick: () => {
          if (!thinking) place(fence);
        },
      });
    }

    const pensOf = who => owners.filter(owner => owner === who).length;

    function place(fence) {
      if (over || fences[fence]) return;
      const closed = pensClosedBy(fences, fence);
      fences[fence] = player;
      fenceButtons[fence].classList.add(`p${player}`);
      fenceButtons[fence].disabled = true;
      for (const pen of closed) {
        owners[pen] = player;
        penElements[pen].innerHTML = pig(pigs[player], { mood: 'joie' });
        penElements[pen].classList.add(`p${player}`);
      }

      if (closed.length) {
        api.sfx.oink(); // même joueur : il rejoue
      } else {
        api.sfx.tap();
        player = opponent(player);
      }

      over = owners.every(Boolean);
      draw();
      if (over) finish();
      else if (!twoPlayers && player === 2) computerPlays();
    }

    function computerPlays() {
      thinking = true;
      api.after(450, () => {
        thinking = false;
        place(chooseFence(fences, api.level, api.rng));
      });
    }

    function finish() {
      // 25 enclos, un nombre impair : pas d'égalité possible.
      const win = pensOf(1) > pensOf(2);
      const title = twoPlayers ? `Joueur ${win ? 1 : 2} gagne` : '';
      const text = `${pensOf(1)} enclos à ${pensOf(2)}.`;
      api.finish({ win, duo: twoPlayers, title, text }, 600);
    }

    function draw() {
      api.stats({
        [twoPlayers ? 'Joueur 1' : 'Toi']: pensOf(1),
        [twoPlayers ? 'Joueur 2' : 'Lui']: pensOf(2),
        Tour: over ? 'Terminé' : turnLabel(player, twoPlayers),
      });
    }

    draw();
    const tracks = `repeat(${SIZE}, 1fr 5fr) 1fr`;
    root.append(
      h(
        'div.fences',
        {
          style: `grid-template:${tracks}/${tracks}`,
          role: 'group',
          'aria-label': 'Enclos à fermer',
        },
        penElements,
        fenceButtons,
        posts,
      ),
    );
  },
};
