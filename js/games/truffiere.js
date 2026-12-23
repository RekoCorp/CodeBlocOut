/** Truffière : un démineur. On creuse partout sans réveiller les taupes. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { mole, truffle } from '../art/pig.js';
import { range } from './common.js';

const FIELDS = [
  { cols: 9, rows: 9, moles: 10 },
  { cols: 10, rows: 13, moles: 22 },
  { cols: 12, rows: 16, moles: 38 },
];

// --- Règles --------------------------------------------------------------------------------------

/** Les 8 cases autour d'une case (moins sur les bords). */
export function neighbours8(index, cols, rows) {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const found = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
      if (r !== row || c !== col) found.push(r * cols + c);
    }
  }
  return found;
}

/** Cache les taupes en épargnant la première case creusée et ses voisines. */
export function hideMoles({ cols, rows, moles }, firstDig, rng) {
  const safe = new Set([firstDig, ...neighbours8(firstDig, cols, rows)]);
  const candidates = range(cols * rows).filter(index => !safe.has(index));
  return new Set(rng.shuffle(candidates).slice(0, moles));
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'truffiere',
  name: 'Truffière',
  group: 'cogiter',
  tag: 'Creuse partout, sauf sur les taupes.',
  daily: 1,
  levels: ['Jardin', 'Verger', 'Forêt'],
  score: 'temps',
  rules: [
    'Le chiffre d’une case creusée dit combien de taupes dorment dans les 8 cases voisines.',
    'Appui long, clic droit ou outil Piquet : tu marques une taupe.',
    'Touche un chiffre dont tous les piquets sont posés pour creuser autour.',
    'Le premier coup de groin est toujours sans danger.',
  ],
  goals: [
    ['Nettoie le Jardin', result => result.win],
    ['Nettoie le Verger', result => result.win && result.level >= 1],
    ['Nettoie la Forêt', result => result.win && result.level === 2],
  ],

  mount(root, api) {
    const field = FIELDS[api.level];
    const { cols, rows } = field;
    const around = index => neighbours8(index, cols, rows);

    const dug = new Set();
    const stakes = new Set(); // piquets posés par le joueur
    let moles = null; // cachées au premier coup seulement
    let over = false;
    let stakeMode = false;

    const board = grid(api, {
      rows,
      cols,
      cls: 'dig',
      label: 'Terrain à creuser',
      setup: (cell, index) => cell.setAttribute('aria-label', cellLabel(index, 'non creusée')),
      onTap: index => (stakeMode ? toggleStake(index) : dig(index)),
      onAlt: toggleStake,
    });

    const tool = h('button.btn.soft', { type: 'button', 'aria-pressed': 'false' }, 'Outil : groin');
    tool.addEventListener('click', () => {
      stakeMode = !stakeMode;
      tool.setAttribute('aria-pressed', String(stakeMode));
      tool.textContent = stakeMode ? 'Outil : piquet' : 'Outil : groin';
    });

    function cellLabel(index, state) {
      return `Ligne ${Math.floor(index / cols) + 1}, colonne ${(index % cols) + 1}, ${state}`;
    }

    const showCount = () => api.stats({ Taupes: field.moles - stakes.size });

    function toggleStake(index) {
      if (over || dug.has(index)) return;
      const planted = !stakes.has(index);
      if (planted) stakes.add(index);
      else stakes.delete(index);
      board.cells[index].classList.toggle('flag', planted);
      board.cells[index].setAttribute(
        'aria-label',
        cellLabel(index, planted ? 'piquet' : 'non creusée'),
      );
      api.sfx.tap();
      api.buzz(15);
      showCount();
    }

    function dig(index) {
      if (over || stakes.has(index)) return;
      if (!moles) {
        moles = hideMoles(field, index, api.rng);
        api.clock.start();
      }

      let toDig = [index];
      if (dug.has(index)) {
        // Toucher un chiffre : on creuse autour, si le compte de piquets est bon.
        const near = around(index);
        const molesNear = near.filter(i => moles.has(i)).length;
        const stakesNear = near.filter(i => stakes.has(i)).length;
        if (molesNear !== stakesNear) return;
        toDig = near;
      }

      while (toDig.length) {
        const current = toDig.pop();
        if (dug.has(current) || stakes.has(current)) continue;
        if (moles.has(current)) {
          finish(false, current);
          return;
        }
        // Aucune taupe autour : on ouvre aussi les voisines, de proche en proche.
        if (open(current) === 0) toDig.push(...around(current));
      }
      api.sfx.tap();
      if (dug.size === cols * rows - field.moles) finish(true);
    }

    /** Ouvre une case et renvoie le nombre de taupes voisines. */
    function open(index) {
      dug.add(index);
      const count = around(index).filter(i => moles.has(i)).length;
      const cell = board.cells[index];
      cell.classList.add('open', `n${count}`);
      cell.textContent = count || '';
      cell.setAttribute('aria-label', cellLabel(index, `${count || 'aucune'} taupe autour`));
      return count;
    }

    function finish(win, wokenMole) {
      over = true;
      api.clock.stop();
      for (const index of moles) {
        const cell = board.cells[index];
        cell.classList.remove('flag');
        cell.classList.add(win ? 'open' : 'mole');
        cell.innerHTML = win ? truffle() : mole();
      }
      if (!win) board.cells[wokenMole].classList.add('hit');
      api.finish(
        {
          win,
          score: api.clock.value,
          text: win
            ? 'Toutes les truffes sont à toi, et les taupes ronflent encore.'
            : 'Tu as réveillé une taupe. Elle n’est pas du matin.',
        },
        700,
      );
    }

    showCount();
    root.append(board.el, h('div.tools', tool));
  },
};
