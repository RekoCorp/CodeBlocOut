/** Sudokochon : un sudoku classique, avec notes, annulation et indices. */
import { h, digitKey, isDialogOpen } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { range } from './common.js';

const SIZE = 9;
const CELLS = SIZE * SIZE;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const EMPTY_CELLS = [38, 47, 54]; // cases vides visées, par niveau
const HINT_PENALTY = 30; // secondes

const rowOf = index => Math.floor(index / SIZE);
const colOf = index => index % SIZE;
const boxOf = index => Math.floor(rowOf(index) / 3) * 3 + Math.floor(colOf(index) / 3);

/** Pour chaque case, les 20 cases de sa ligne, de sa colonne et de son carré. */
const PEERS = range(CELLS).map(index =>
  range(CELLS).filter(
    other =>
      other !== index &&
      (rowOf(other) === rowOf(index) ||
        colOf(other) === colOf(index) ||
        boxOf(other) === boxOf(index)),
  ),
);

// --- Règles --------------------------------------------------------------------------------------

/** Chiffres encore possibles dans une case. */
function candidates(cells, index) {
  const used = new Set(PEERS[index].map(peer => cells[peer]));
  return DIGITS.filter(digit => !used.has(digit));
}

/**
 * Compte les solutions, sans dépasser `limit` (2 suffit pour savoir si elle est unique).
 * On remplit toujours la case qui a le moins de possibilités : c'est bien plus rapide.
 *
 * @param order     ordre d'essai des chiffres (mélangé pour créer une grille au hasard)
 * @param onSolved  reçoit chaque grille complète trouvée
 */
export function countSolutions(cells, limit = 2, order = digits => digits, onSolved = () => {}) {
  let target = -1;
  let options = null;
  for (let index = 0; index < CELLS; index++) {
    if (cells[index]) continue;
    const possible = candidates(cells, index);
    if (!options || possible.length < options.length) {
      target = index;
      options = possible;
      if (possible.length < 2) break;
    }
  }
  if (target < 0) {
    onSolved([...cells]);
    return 1;
  }

  let found = 0;
  for (const digit of order(options)) {
    cells[target] = digit;
    found += countSolutions(cells, limit - found, order, onSolved);
    cells[target] = 0;
    if (found >= limit) break;
  }
  return found;
}

/** Crée une grille pleine, puis retire des chiffres tant que la solution reste unique. */
export function createPuzzle(rng, emptyCells) {
  let solution = null;
  countSolutions(Array(CELLS).fill(0), 1, rng.shuffle, cells => {
    solution = cells;
  });

  const puzzle = [...solution];
  let toRemove = emptyCells;
  for (const index of rng.shuffle(range(CELLS))) {
    if (toRemove === 0) break;
    puzzle[index] = 0;
    if (countSolutions([...puzzle]) === 1) toRemove--;
    else puzzle[index] = solution[index];
  }
  return { puzzle, solution };
}

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'sudokochon',
  name: 'Sudokochon',
  group: 'cogiter',
  tag: 'Neuf chiffres, neuf enclos, zéro doublon.',
  daily: 0,
  levels: ['Tranquille', 'Corsé', 'Tête de cochon'],
  score: 'temps',
  rules: [
    'Chaque ligne, colonne et carré de 3 × 3 contient les chiffres de 1 à 9, une seule fois.',
    'Mode Notes : garde plusieurs idées dans une case.',
    'Au clavier : flèches, 1 à 9, Suppr et N pour les notes.',
    'Un indice remplit une case, mais ajoute 30 secondes.',
  ],
  goals: [
    ['Termine une grille', result => result.win],
    [
      'Termine une grille Corsée sans indice',
      result => result.win && result.level >= 1 && result.hints === 0,
    ],
    ['Termine une Tête de cochon', result => result.win && result.level === 2],
  ],

  mount(root, api) {
    const { puzzle: cells, solution } = createPuzzle(api.rng, EMPTY_CELLS[api.level]);
    const locked = cells.map(digit => digit !== 0); // chiffres de départ et indices
    const notes = cells.map(() => new Set());
    const history = []; // { index, digit, notes } avant chaque modification
    let selected = cells.indexOf(0);
    let noteMode = false;
    let hints = 0;
    let over = false;

    const board = grid(api, {
      rows: SIZE,
      cols: SIZE,
      cls: 'sudo',
      label: 'Grille de sudoku',
      setup(cell, index) {
        // Traits épais entre les carrés de 3 × 3.
        if (colOf(index) === 2 || colOf(index) === 5) cell.classList.add('vr');
        if (rowOf(index) === 2 || rowOf(index) === 5) cell.classList.add('hr');
      },
      onTap: select,
    });
    board.el.addEventListener('focusin', event => select(Number(event.target.dataset.i)));

    const digitButtons = DIGITS.map(digit =>
      h('button.key', { type: 'button', onclick: () => write(digit) }, String(digit)),
    );
    const noteButton = h(
      'button.btn.soft',
      { type: 'button', 'aria-pressed': 'false', onclick: toggleNotes },
      'Notes',
    );

    function select(index) {
      selected = index;
      draw();
    }

    function toggleNotes() {
      noteMode = !noteMode;
      noteButton.setAttribute('aria-pressed', String(noteMode));
    }

    /** Écrit un chiffre (0 pour effacer) dans la case choisie. */
    function write(digit) {
      if (over || locked[selected]) return;
      history.push({ index: selected, digit: cells[selected], notes: [...notes[selected]] });
      if (noteMode && digit) {
        cells[selected] = 0;
        if (!notes[selected].delete(digit)) notes[selected].add(digit);
      } else {
        cells[selected] = cells[selected] === digit ? 0 : digit;
        notes[selected].clear();
      }
      api.sfx.tap();
      draw();
      checkVictory();
    }

    function undo() {
      if (over) return;
      let last = history.pop();
      while (last && locked[last.index]) last = history.pop(); // case remplie depuis par un indice
      if (!last) return;
      selected = last.index;
      cells[last.index] = last.digit;
      notes[last.index] = new Set(last.notes);
      draw();
    }

    function giveHint() {
      if (over) return;
      const isWrong = index => cells[index] !== solution[index];
      selected = isWrong(selected) ? selected : cells.findIndex((_, index) => isWrong(index));
      cells[selected] = solution[selected];
      locked[selected] = true;
      notes[selected].clear();
      hints++;
      api.clock.add(HINT_PENALTY);
      draw();
      checkVictory();
    }

    function checkVictory() {
      if (cells.some((digit, index) => digit !== solution[index])) return;
      over = true;
      api.clock.stop();
      api.finish({
        win: true,
        hints,
        score: api.clock.value,
        text: hints
          ? `Grille bouclée avec ${hints} indice${hints > 1 ? 's' : ''}.`
          : 'Grille bouclée sans la moindre aide.',
      });
    }

    function draw() {
      const digit = cells[selected];
      board.cells.forEach((cell, index) => {
        const value = cells[index];
        const conflict = value !== 0 && PEERS[index].some(peer => cells[peer] === value);
        cell.classList.toggle('fixed', locked[index]);
        cell.classList.toggle('sel', index === selected);
        cell.classList.toggle('peer', PEERS[selected].includes(index));
        cell.classList.toggle('same', digit !== 0 && value === digit && index !== selected);
        cell.classList.toggle('err', conflict);
        cell.replaceChildren(value ? String(value) : notesView(notes[index]));
        cell.setAttribute(
          'aria-label',
          `Ligne ${rowOf(index) + 1}, colonne ${colOf(index) + 1} : ${value || 'vide'}${conflict ? ', doublon' : ''}`,
        );
      });
      digitButtons.forEach((button, i) => {
        // Un chiffre posé neuf fois est grisé, sauf en mode Notes où il peut encore servir.
        button.classList.toggle('done', cells.filter(value => value === DIGITS[i]).length >= SIZE);
      });
      api.stats({ Restent: cells.filter(value => value === 0).length });
    }

    function notesView(set) {
      if (!set.size) return '';
      return h(
        'small',
        DIGITS.map(digit => h('i', set.has(digit) ? String(digit) : '')),
      );
    }

    api.on(window, 'keydown', event => {
      if (isDialogOpen()) return;
      const digit = digitKey(event);
      if (digit) write(digit);
      else if (event.key === 'Backspace' || event.key === 'Delete') write(0);
      else if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey) toggleNotes();
    });

    const action = (label, onclick) => h('button.btn.soft', { type: 'button', onclick }, label);
    root.append(
      board.el,
      h('div.keys', digitButtons),
      h(
        'div.tools',
        noteButton,
        action('Effacer', () => write(0)),
        action('Annuler', undo),
        action('Indice', giveHint),
      ),
    );
    draw();
    api.clock.start();
  },
};
