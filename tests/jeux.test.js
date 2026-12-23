/** Règles des jeux : tout ce qui se vérifie sans écran. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../js/core/rng.js';
import * as truffiere from '../js/games/truffiere.js';
import * as sudoku from '../js/games/sudokochon.js';
import * as enclos from '../js/games/enclos.js';
import * as veillee from '../js/games/veillee.js';
import * as saute from '../js/games/saute.js';
import * as glissade from '../js/games/glissade.js';
import * as bain from '../js/games/bain.js';
import * as pelemele from '../js/games/pelemele.js';
import * as peter from '../js/games/peter.js';
import * as quatre from '../js/games/quatre.js';
import * as retourne from '../js/games/retourne.js';
import * as barrieres from '../js/games/barrieres.js';
import * as alerte from '../js/games/alerte.js';
import * as leuleu from '../js/games/leuleu.js';
import * as labyrinthe from '../js/games/labyrinthe.js';

test('truffière : premier coup sûr, nombre de taupes exact', () => {
  const field = { cols: 9, rows: 9, moles: 10 };
  for (let seed = 0; seed < 60; seed++) {
    for (const first of [0, 40, 80]) {
      const moles = truffiere.hideMoles(field, first, rng(seed));
      assert.equal(moles.size, 10);
      const zone = [first, ...truffiere.neighbours8(first, 9, 9)];
      assert.ok(zone.every(index => !moles.has(index)));
    }
  }
});

test('sudokochon : une seule solution, la bonne', () => {
  for (let seed = 0; seed < 12; seed++) {
    const { puzzle, solution } = sudoku.createPuzzle(rng(seed), [38, 47, 54][seed % 3]);
    assert.equal(sudoku.countSolutions([...puzzle]), 1);
    puzzle.forEach((digit, i) => assert.ok(digit === 0 || digit === solution[i]));
  }
});

test('enclos : une seule solution, enclos d’un seul tenant', () => {
  for (const size of [6, 7, 8]) {
    for (let seed = 0; seed < 15; seed++) {
      const { pens, solution } = enclos.createPuzzle(size, rng(seed));
      assert.deepEqual(enclos.solve(pens, size), [solution]);
      for (let pen = 0; pen < size; pen++) assert.ok(enclos.isConnected(pens, size, pen));
      const pigs = solution.map((col, row) => row * size + col);
      assert.equal(enclos.findConflicts(pigs, pens, size).size, 0);
    }
  }
});

test('veillée : jamais une étable déjà éteinte', () => {
  for (let seed = 0; seed < 80; seed++) {
    assert.ok(veillee.createBarn(4 + (seed % 3), 5, rng(seed)).includes(true));
  }
});

test('saute-cochon : nombre exact de cochons, au moins un saut', () => {
  for (const count of [7, 13, 20, 32]) {
    const pigs = saute.createLevel(count, rng(count));
    assert.equal(pigs.filter(Boolean).length, count);
    assert.ok(pigs.every((pig, i) => !pig || saute.isOnBoard(i)));
    assert.ok(pigs.some((_, i) => saute.possibleJumps(pigs, i).length));
  }
});

test('glissade : l’objectif affiché est le plus court chemin', () => {
  for (let seed = 0; seed < 10; seed++) {
    const pond = glissade.createPond({ size: 8, rocks: 11, minMoves: 7 }, rng(seed));
    assert.ok(pond.target >= 5);
    assert.equal(glissade.distancesFrom(pond.rocks, 8, pond.start).get(pond.goal), pond.target);
  }
});

test('bain de boue : la réserve de seaux suffit', () => {
  const random = rng(4);
  const colours = Array.from({ length: 144 }, () => random.int(6));
  const buckets = bain.greedyBuckets(colours, 12);
  assert.ok(buckets > 5 && buckets < 40);
});

test('pêle-mêle : mélangé, sans morceau perdu', () => {
  for (const size of [3, 4, 5]) {
    const tiles = pelemele.shuffleTiles(size, rng(size));
    assert.equal(new Set(tiles).size, size * size);
    assert.ok(!pelemele.isSolved(tiles));
  }
});

test('ça va péter : réaction en chaîne exacte, réserve suffisante', () => {
  const steps = peter.feed([3, 3, 0, 3], 4, 0);
  assert.deepEqual(
    steps.map(step => step.exploded),
    [[], [0], [1], [3]],
  );
  assert.ok(steps.at(-1).beans.every(count => count === 0));
  for (let seed = 0; seed < 30; seed++) {
    const beans = peter.createYard({ size: 6, holes: 6 }, rng(seed));
    const needed = peter.greedyBeans(beans, 6);
    assert.ok(needed > 0 && needed < 90);
  }
});

test('quatre groins : l’ordinateur gagne et bloque', () => {
  const board = Array(quatre.COLS * quatre.ROWS).fill(0);
  board[35] = board[36] = board[37] = 2;
  assert.equal(quatre.chooseColumn(board, 2, 4, rng(1)), 3); // gagne
  board[35] = board[36] = board[37] = 1;
  assert.equal(quatre.chooseColumn(board, 2, 4, rng(1)), 3); // bloque
  assert.ok(quatre.winningLine(Array(42).fill(1), 1));
});

test('propre ou sale : une partie entière se termine', () => {
  let board = retourne.startingBoard();
  assert.equal(retourne.legalMoves(board, 1).length, 4);
  let player = 1;
  let passes = 0;
  let moves = 0;
  while (passes < 2) {
    if (retourne.legalMoves(board, player).length) {
      board = retourne.play(
        board,
        retourne.chooseMove(board, player, player - 1, rng(moves)),
        player,
      );
      passes = 0;
      moves++;
    } else {
      passes++;
    }
    player = 3 - player;
  }
  assert.ok(moves > 8 && moves <= 60);
});

test('barrières : une partie entière remplit les 25 enclos', () => {
  const fences = Array(barrieres.FENCE_COUNT).fill(0);
  let closed = 0;
  for (let turn = 0; turn < barrieres.FENCE_COUNT; turn++) {
    const fence = barrieres.chooseFence(fences, turn % 3, rng(turn));
    assert.equal(fences[fence], 0);
    closed += barrieres.pensClosedBy(fences, fence).length;
    fences[fence] = 1;
  }
  assert.equal(closed, 25);
});

test('alerte caca : difficulté plafonnée, collisions justes', () => {
  for (const level of [0, 1]) {
    const start = alerte.difficulty(0, level);
    const late = alerte.difficulty(999, level);
    assert.ok(late.speed > start.speed && late.speed < 90);
    assert.ok(late.gap < start.gap && late.gap >= 0.25);
  }
  assert.ok(alerte.touchesPig({ x: 50, y: 85 }, 55));
  assert.ok(!alerte.touchesPig({ x: 50, y: 85 }, 65));
  assert.ok(!alerte.touchesPig({ x: 50, y: 40 }, 50));
});

test('queue leu leu : bords et demi-tours', () => {
  assert.equal(leuleu.nextCell(0, 'gauche'), -1);
  assert.equal(leuleu.nextCell(0, 'droite'), 1);
  assert.equal(leuleu.nextCell(224, 'bas'), -1);
  assert.ok(leuleu.isOpposite('haut', 'bas'));
  assert.ok(!leuleu.isOpposite('haut', 'gauche'));
});

test('champ de maïs : toutes les cases sont reliées', () => {
  const paths = labyrinthe.createMaze(12, rng(2));
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const current = queue.pop();
    for (const direction of paths[current]) {
      const next = labyrinthe.neighbour(current, direction, 12);
      if (!seen.has(next)) queue.push(next);
      seen.add(next);
    }
  }
  assert.equal(seen.size, 144);
});
