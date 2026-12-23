/** Portraits de famille : un memory avec les races de cochons. */
import { h } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { BREEDS, pig } from '../art/pig.js';

const LAYOUTS = [
  { rows: 4, cols: 3 },
  { rows: 4, cols: 4 },
  { rows: 6, cols: 4 },
];
const LOOK_TIME = 950; // durée d'affichage d'une paire ratée, en millisecondes

export default {
  id: 'portraits',
  name: 'Portraits de famille',
  group: 'vif',
  tag: 'Retrouve les cochons qui vont par deux.',
  daily: 1,
  levels: ['6 paires', '8 paires', '12 paires'],
  score: 'coups',
  rules: [
    'Retourne deux portraits par coup.',
    'Deux cochons de la même race restent visibles.',
    'Moins tu fais de coups, meilleur est ton record.',
  ],
  goals: [
    ['Réunis 6 paires', result => result.win],
    ['Réunis 8 paires en 16 coups ou moins', result => result.level === 1 && result.score <= 16],
    ['Réunis 12 paires en 28 coups ou moins', result => result.level === 2 && result.score <= 28],
  ],

  mount(root, api) {
    const { rows, cols } = LAYOUTS[api.level];
    const pairCount = (rows * cols) / 2;
    const breeds = api.rng.shuffle(BREEDS).slice(0, pairCount);
    const cards = api.rng.shuffle([...breeds, ...breeds]);
    const found = new Set();
    let faceUp = []; // une ou deux cartes retournées
    let moves = 0;
    let hideTimer = 0;

    const board = grid(api, { rows, cols, cls: 'cards', label: 'Portraits', onTap: reveal });

    function reveal(index) {
      if (found.has(index)) return;
      if (faceUp.length === 1 && faceUp[0] === index) return;
      if (faceUp.length === 2) hidePair(); // le joueur va plus vite que le minuteur

      showCard(index, true);
      faceUp.push(index);
      api.sfx.tap();
      if (faceUp.length < 2) return;

      moves++;
      const [first, second] = faceUp;
      if (cards[first] === cards[second]) keepPair();
      else hideTimer = api.after(LOOK_TIME, hidePair);
      showStats();
    }

    function hidePair() {
      clearTimeout(hideTimer);
      faceUp.forEach(index => showCard(index, false));
      faceUp = [];
    }

    function keepPair() {
      for (const index of faceUp) {
        found.add(index);
        board.cells[index].classList.add('ok');
      }
      faceUp = [];
      api.sfx.good();
      if (found.size < cards.length) return;
      api.finish({ win: true, score: moves, text: 'La photo de famille est au complet.' }, 600);
    }

    function showCard(index, visible) {
      const cell = board.cells[index];
      cell.classList.toggle('up', visible);
      cell.innerHTML = visible ? pig(cards[index]) : '<span class="back"></span>';
      if (visible) cell.append(h('small', cards[index].name));
      cell.setAttribute('aria-label', visible ? cards[index].name : `Portrait ${index + 1}, caché`);
    }

    const showStats = () => api.stats({ Coups: moves, Paires: `${found.size / 2}/${pairCount}` });

    cards.forEach((_, index) => showCard(index, false));
    showStats();
    root.append(board.el);
  },
};
