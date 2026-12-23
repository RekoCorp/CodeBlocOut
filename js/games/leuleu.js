/** À la queue leu leu : un serpent de cochons qui s'allonge à chaque pomme. */
import { h, plural } from '../ui/dom.js';
import { steer, DIRS } from '../ui/board.js';
import { apple, pig } from '../art/pig.js';
import { range } from './common.js';

const SIZE = 15;
const STEP_TIME = [190, 135, 95]; // millisecondes par case, selon le niveau
const MAX_QUEUED_TURNS = 3;

/** Vrai si les deux directions sont opposées : un demi-tour ferait foncer dans la file. */
export const isOpposite = (a, b) => DIRS[a][0] + DIRS[b][0] === 0 && DIRS[a][1] + DIRS[b][1] === 0;

/** Case suivante, ou -1 si l'on sort du pré. */
export function nextCell(index, direction) {
  const row = Math.floor(index / SIZE) + DIRS[direction][0];
  const col = (index % SIZE) + DIRS[direction][1];
  const inside = row >= 0 && row < SIZE && col >= 0 && col < SIZE;
  return inside ? row * SIZE + col : -1;
}

export default {
  id: 'leuleu',
  name: 'À la queue leu leu',
  group: 'vif',
  tag: 'Une pomme, un porcelet de plus à traîner.',
  levels: ['Balade', 'Trot', 'Galop'],
  score: 'points',
  endless: true,
  rules: [
    'Guide la file avec les flèches, ou glisse le doigt dans la direction voulue.',
    'Chaque pomme attire un porcelet de plus.',
    'Ne fonce ni dans la clôture, ni dans ta propre file. Espace met en pause.',
  ],
  goals: [
    ['Croque 10 pommes', result => result.score >= 10],
    ['Croque 20 pommes au Trot', result => result.score >= 20 && result.level >= 1],
    ['Croque 30 pommes au Galop', result => result.score >= 30 && result.level === 2],
  ],

  mount(root, api) {
    const stepTime = STEP_TIME[api.level];
    const body = [112, 111, 110]; // cases occupées, tête en premier
    let food = 116;
    let direction = 'droite';
    let queuedTurns = []; // virages demandés mais pas encore joués
    let apples = 0;
    let state = 'waiting'; // waiting → running ⇄ paused → over
    let lastFrame = 0;
    let pending = 0; // temps écoulé depuis le dernier pas

    // --- Affichage ---
    const message = h('div.note', 'Choisis une direction pour partir');
    const stage = h(
      'div.stage.meadow',
      {
        tabindex: 0,
        role: 'application',
        'aria-label': 'Pré',
        style: `--n:${SIZE};--gap:${stepTime}ms`,
      },
      message,
    );
    const moveTo = (element, index) => {
      element.style.transform = `translate(${(index % SIZE) * 100}%,${Math.floor(index / SIZE) * 100}%)`;
    };
    const addSprite = (svg, index) => {
      const element = h('div.link', { svg });
      moveTo(element, index);
      stage.append(element);
      return element;
    };
    const foodSprite = addSprite(apple(), food);
    const pigSprites = body.map((index, i) => addSprite(pig(i === 0 ? api.pig : 'ouest'), index));
    pigSprites[0].classList.add('head');

    // --- Commandes ---
    const pad = steer(api, stage, wanted => {
      if (state === 'over') return;
      if (state !== 'running') {
        if (!isOpposite(wanted, direction)) resume(wanted);
        return;
      }
      // Le virage se compare au dernier demandé, pour permettre deux virages rapides.
      const reference = queuedTurns.at(-1) ?? direction;
      if (wanted === reference || isOpposite(wanted, reference)) return;
      if (queuedTurns.length < MAX_QUEUED_TURNS) queuedTurns.push(wanted);
    });

    function resume(firstTurn) {
      queuedTurns = [firstTurn];
      state = 'running';
      pending = 0;
      message.hidden = true;
    }

    function pause() {
      if (state !== 'running') return;
      state = 'paused';
      message.textContent = 'Pause. Choisis une direction pour repartir';
      message.hidden = false;
    }

    api.on(window, 'keydown', event => {
      if (event.key !== ' ' || event.target.tagName === 'BUTTON') return;
      event.preventDefault();
      pause();
    });
    api.on(document, 'visibilitychange', () => {
      if (document.hidden) pause();
    });

    // --- Déroulement ---
    function step() {
      direction = queuedTurns.shift() ?? direction;
      const target = nextCell(body[0], direction);
      const eats = target === food;
      // La queue avance aussi : sa case se libère, sauf si l'on vient de manger.
      const obstacles = eats ? body : body.slice(0, -1);
      if (target < 0 || obstacles.includes(target)) {
        finish();
        return;
      }

      body.unshift(target);
      if (eats) grow();
      else body.pop();
      body.forEach((index, i) => moveTo(pigSprites[i], index));
    }

    function grow() {
      apples++;
      api.sfx.oink();
      api.stats({ Pommes: apples });
      pigSprites.push(addSprite(pig('ouest'), body.at(-1)));
      const free = range(SIZE * SIZE).filter(index => !body.includes(index));
      if (!free.length) {
        finish(); // le pré est entièrement rempli
        return;
      }
      food = api.rng.pick(free);
      moveTo(foodSprite, food);
    }

    function finish() {
      if (state === 'over') return;
      state = 'over';
      pigSprites[0].innerHTML = pig(api.pig, { mood: 'triste' });
      api.finish(
        {
          win: null,
          score: apples,
          title: 'Fin de la balade',
          text: `${plural(apples, 'pomme')}, et une file de ${body.length} cochons.`,
        },
        600,
      );
    }

    api.frame(time => {
      const elapsed = Math.min(time - lastFrame, 250); // borné, après un ralentissement
      lastFrame = time;
      if (state !== 'running') return;
      pending += elapsed;
      while (pending >= stepTime && state === 'running') {
        pending -= stepTime;
        step();
      }
    });

    api.stats({ Pommes: 0 });
    root.append(stage, pad);
  },
};
