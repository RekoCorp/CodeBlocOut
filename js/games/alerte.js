/** Alerte caca : esquiver ce qui tombe, attraper les truffes. */
import { h, isDialogOpen, plural } from '../ui/dom.js';
import { capturePointer } from '../ui/board.js';
import { boomAt, shake } from '../ui/effects.js';
import { pig, poop, truffle } from '../art/pig.js';

const LIVES = 3;
const UMBRELLA_TIME = 5; // secondes de protection
const RECOVERY_TIME = 1.3; // secondes d'invincibilité après un caca reçu
const SURVIVAL_BONUS_EVERY = 5; // secondes
const KEYBOARD_SPEED = 95; // pourcentage de la largeur par seconde
const EDGE = 7; // le cochon reste entre 7 % et 93 % de la largeur

const UMBRELLA =
  '<svg viewBox="0 0 100 100"><path d="M6 54C10 22 30 8 50 8s40 14 44 46q-11-10-22 0-11-10-22 0-11-10-22 0-11-10-22 0z" fill="#d2261f"/><path d="M50 4v80q0 10 10 10t10-10" stroke="#35151f" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
const DRAWINGS = { poop: poop(), truffle: truffle(), umbrella: UMBRELLA };

// --- Règles --------------------------------------------------------------------------------------
// Toutes les positions sont en pourcentage du plateau : le jeu est identique sur tout écran.

/** Difficulté après `seconds` : plus on tient, plus ça tombe vite et dru, jusqu'à un plafond. */
export function difficulty(seconds, level) {
  const [startSpeed, maxSpeed, startGap, minGap] =
    level === 0 ? [30, 74, 0.85, 0.34] : [40, 88, 0.62, 0.25];
  return {
    speed: Math.min(startSpeed + seconds * 0.55, maxSpeed),
    gap: Math.max(startGap - seconds * 0.008, minGap), // secondes entre deux chutes
  };
}

export const touchesPig = (drop, pigX) =>
  drop.y > 78 && drop.y < 93 && Math.abs(drop.x - pigX) < 9.5;

const clampToField = x => Math.max(EDGE, Math.min(100 - EDGE, x));

// --- Jeu -----------------------------------------------------------------------------------------

export default {
  id: 'alerte',
  name: 'Alerte caca',
  group: 'vif',
  tag: 'Il pleut. Ce n’est pas de l’eau.',
  levels: ['Bruine', 'Averse'],
  score: 'points',
  endless: true,
  rules: [
    'Glisse le doigt ou la souris pour déplacer ton cochon. Au clavier : flèches gauche et droite.',
    'Attrape les truffes : 1 point chacune, plus 1 point toutes les 5 secondes de survie.',
    'Trois cacas reçus et c’est fini. Le parapluie protège pendant 5 secondes.',
  ],
  goals: [
    ['Marque 15 points', result => result.score >= 15],
    ['Marque 35 points', result => result.score >= 35],
    ['Marque 35 points sous l’Averse', result => result.score >= 35 && result.level === 1],
  ],

  mount(root, api) {
    let pigX = 50;
    let targetX = 50; // là où le joueur veut aller : le cochon s'en approche en douceur
    let points = 0;
    let lives = LIVES;
    let over = false;
    // Minuteries, en secondes de jeu.
    let elapsed = 0;
    let untilNextDrop = 0.8;
    let nextBonusAt = SURVIVAL_BONUS_EVERY;
    let umbrellaLeft = 0;
    let recoveryLeft = 0;
    let lastFrame = 0;
    const drops = []; // { kind, x, y, speed, element }

    // --- Affichage ---
    const face = h('div.who', { svg: pig(api.pig) });
    const hero = h('div.hero', h('div.brolly', { svg: UMBRELLA }), face);
    const message = h('div.note', 'Glisse pour esquiver');
    const stage = h(
      'div.stage.storm',
      { tabindex: 0, role: 'application', 'aria-label': 'Ciel menaçant' },
      message,
      hero,
    );
    const showStats = () => api.stats({ Points: points, Vies: lives });

    // --- Commandes ---
    function follow(event) {
      const box = stage.getBoundingClientRect();
      targetX = clampToField(((event.clientX - box.left) / box.width) * 100);
      message.hidden = true;
    }
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', event => {
      capturePointer(stage, event);
      follow(event);
    });
    stage.addEventListener('pointermove', follow);

    const keyDirection = event =>
      ({ arrowleft: -1, q: -1, a: -1, arrowright: 1, d: 1 })[event.key.toLowerCase()];
    const heldDirections = new Set();
    api.on(window, 'keydown', event => {
      const direction = keyDirection(event);
      if (!direction || event.ctrlKey || event.metaKey || isDialogOpen()) return;
      event.preventDefault();
      heldDirections.add(direction);
      message.hidden = true;
    });
    api.on(window, 'keyup', event => heldDirections.delete(keyDirection(event)));
    api.on(window, 'blur', () => heldDirections.clear());

    // --- Chutes ---
    function addDrop() {
      const chance = api.rng();
      let kind = 'poop';
      if (chance < 0.035 && umbrellaLeft === 0) kind = 'umbrella';
      else if (chance < 0.3) kind = 'truffle';
      const drop = {
        kind,
        x: 6 + api.rng() * 88,
        y: -8,
        speed: 0.85 + api.rng() * 0.4,
        element: h('div.drop', { svg: DRAWINGS[kind] }),
      };
      drop.element.style.left = `${drop.x}%`;
      stage.append(drop.element);
      drops.push(drop);
    }

    function removeDrop(drop) {
      drop.element.remove();
      drops.splice(drops.indexOf(drop), 1);
    }

    function receive(drop) {
      if (drop.kind === 'truffle') {
        points++;
        api.sfx.good();
        showStats();
      } else if (drop.kind === 'umbrella') {
        umbrellaLeft = UMBRELLA_TIME;
        api.sfx.good();
      } else if (umbrellaLeft > 0) {
        api.sfx.tap(); // rebondit sur le parapluie
      } else {
        if (recoveryLeft > 0) return; // invincible : le caca le traverse
        takeHit();
      }
      removeDrop(drop);
    }

    function takeHit() {
      lives--;
      recoveryLeft = RECOVERY_TIME;
      api.sfx.fart();
      shake();
      boomAt(hero, 8, ['poop', 'gas']);
      face.innerHTML = pig(api.pig, { mood: 'triste', mud: true });
      showStats();
      if (lives > 0) return;
      over = true;
      api.finish(
        {
          win: null,
          score: points,
          title: 'Plein la tête',
          text: `${plural(points, 'point')} en ${Math.floor(elapsed)} secondes. Une douche s’impose.`,
        },
        700,
      );
    }

    function splashOnGround(x) {
      const puddle = h('div.plop', { style: `left:${x}%` });
      stage.append(puddle);
      api.after(1600, () => puddle.remove());
    }

    // --- Boucle de jeu, appelée à chaque image ---
    api.frame(time => {
      const seconds = Math.min((time - (lastFrame || time)) / 1000, 0.05);
      lastFrame = time;
      if (over) return;

      elapsed += seconds;
      umbrellaLeft = Math.max(0, umbrellaLeft - seconds);
      recoveryLeft = Math.max(0, recoveryLeft - seconds);
      hero.classList.toggle('dry', umbrellaLeft > 0);
      hero.classList.toggle('blink', recoveryLeft > 0);

      for (const direction of heldDirections) {
        targetX = clampToField(targetX + direction * KEYBOARD_SPEED * seconds);
      }
      pigX += (targetX - pigX) * Math.min(1, seconds * 16);
      hero.style.left = `${pigX}%`;

      const { speed, gap } = difficulty(elapsed, api.level);
      untilNextDrop -= seconds;
      if (untilNextDrop <= 0) {
        addDrop();
        untilNextDrop = gap;
      }
      if (elapsed >= nextBonusAt) {
        nextBonusAt += SURVIVAL_BONUS_EVERY;
        points++;
        showStats();
      }

      for (const drop of [...drops]) {
        drop.y += speed * drop.speed * seconds;
        drop.element.style.top = `${drop.y}%`;
        if (touchesPig(drop, pigX)) {
          receive(drop);
        } else if (drop.y > 95) {
          if (drop.kind === 'poop') splashOnGround(drop.x);
          removeDrop(drop);
        }
        if (over) return;
      }
    });

    showStats();
    root.append(stage);
  },
};
