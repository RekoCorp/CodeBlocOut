/** Au renard ! : toucher les renards qui sortent des terriers, sans déranger les cochons. */
import { digitKey, isDialogOpen, plural } from '../ui/dom.js';
import { grid } from '../ui/board.js';
import { fox, pig } from '../art/pig.js';
import { range } from './common.js';

const BURROWS = 9;
const NIGHT_LENGTH = 40; // secondes
const PACE = [1, 0.72]; // multiplie toutes les durées : plus petit, plus rapide
const FOX_CHANCE = 0.72;
const MIN_FREE_BURROWS = 5; // jamais plus de quatre têtes dehors à la fois

export default {
  id: 'renards',
  name: 'Au renard !',
  group: 'vif',
  tag: 'Chasse les renards, épargne les copains.',
  levels: ['Calme', 'Agitée'],
  score: 'points',
  endless: true,
  rules: [
    'La nuit dure 40 secondes.',
    'Touche les renards qui sortent du terrier : 1 point chacun.',
    'Toucher un cochon coûte 2 points. Au clavier : touches 1 à 9.',
  ],
  goals: [
    ['Marque 15 points', result => result.score >= 15],
    ['Marque 25 points', result => result.score >= 25],
    ['Marque 35 points en nuit Agitée', result => result.score >= 35 && result.level === 1],
  ],

  mount(root, api) {
    const pace = PACE[api.level];
    const visitors = Array(BURROWS).fill(null); // null, ou { isFox } si une tête dépasse
    let points = 0;
    let secondsLeft = NIGHT_LENGTH;
    let over = false;

    const board = grid(api, { rows: 3, cols: 3, cls: 'holes', label: 'Terriers', onTap: hit });
    const showStats = () => api.stats({ Points: points, Reste: `${secondsLeft} s` });

    function spawn() {
      if (over) return;
      const free = range(BURROWS).filter(index => !visitors[index]);
      if (free.length >= MIN_FREE_BURROWS) popOut(api.rng.pick(free));
      // La cadence s'accélère à mesure que la nuit avance.
      api.after((430 + secondsLeft * 9) * pace, spawn);
    }

    function popOut(index) {
      const visitor = { isFox: api.rng() < FOX_CHANCE };
      const cell = board.cells[index];
      visitors[index] = visitor;
      cell.innerHTML = `<span>${visitor.isFox ? fox() : pig('ouest')}</span>`;
      cell.getBoundingClientRect(); // oblige le navigateur à animer la sortie
      cell.classList.add('out');
      cell.setAttribute('aria-label', visitor.isFox ? 'Renard' : 'Cochon');
      api.after((900 + secondsLeft * 12) * pace, () => {
        // Le terrier a pu changer d'occupant entre-temps.
        if (visitors[index] === visitor) hide(index);
      });
    }

    function hide(index) {
      visitors[index] = null;
      board.cells[index].classList.remove('out');
      board.cells[index].setAttribute('aria-label', 'Terrier vide');
    }

    function hit(index) {
      const visitor = visitors[index];
      if (over || !visitor) return;
      if (visitor.isFox) {
        points++;
        api.sfx.good();
      } else {
        points = Math.max(0, points - 2);
        api.sfx.bad();
      }
      const cell = board.cells[index];
      cell.classList.add(visitor.isFox ? 'got' : 'oops');
      api.after(180, () => cell.classList.remove('got', 'oops'));
      hide(index);
      showStats();
    }

    function tick() {
      secondsLeft--;
      showStats();
      if (secondsLeft > 0) {
        api.after(1000, tick);
        return;
      }
      over = true;
      range(BURROWS).forEach(hide);
      api.finish({
        win: null,
        score: points,
        title: 'Le jour se lève',
        text: `${plural(points, 'point')} cette nuit.`,
      });
    }

    api.on(window, 'keydown', event => {
      const digit = digitKey(event);
      if (digit && !isDialogOpen()) hit(digit - 1);
    });

    range(BURROWS).forEach(hide);
    showStats();
    root.append(board.el);
    api.after(700, spawn);
    api.after(1000, tick);
  },
};
