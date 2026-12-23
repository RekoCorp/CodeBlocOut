/**
 * Entrée du site : le logo tombe, le cochon mange le O en croyant voir un donut,
 * il gonfle, tout explose, puis le slogan s'affiche. Un toucher suffit pour passer.
 */
import { h, prefersCalm } from '../ui/dom.js';
import { boom, boomAt } from '../ui/effects.js';
import { pig } from '../art/pig.js';
import { sfx } from '../core/sound.js';

/** Le cri de ralliement, montré à l'entrée et en titre de l'accueil. */
export const slogan = tagName =>
  h(
    `${tagName}.slogan`,
    h('span', 'Maintenant c’est'),
    ' ',
    h('b', 'CodeBlocOut !'),
    ' ',
    h('em', 'Vive les raloufs !'),
  );

export function playIntro() {
  if (prefersCalm()) return;

  // --- Décor ---
  const letters = [...'GROUIK'].map((letter, i) => h('b', { style: `--i:${i}` }, letter));
  const donut = letters[2]; // le O
  const hero = h('div.runner');
  const bubble = h('div.bubble');
  const stage = h(
    'div.intro',
    { role: 'button', tabindex: 0, 'aria-label': 'Passer l’introduction' },
    h('div.word', { 'aria-hidden': 'true' }, letters),
    h('div.lane', { 'aria-hidden': 'true' }, hero, bubble),
    slogan('div'),
    h('p', 'Touche pour passer'),
  );

  const setMood = mood => {
    hero.innerHTML = pig('bayonne', { mood });
  };
  const say = text => {
    bubble.textContent = text;
    bubble.classList.toggle('on', text !== '');
  };

  // --- Scénario : [moment en millisecondes, action] ---
  const script = [
    [1900, () => say('Oh, un donut.')],
    [
      2700,
      () => {
        say('');
        flyInto(donut, hero);
      },
    ],
    [
      3150,
      () => {
        setMood('joie');
        sfx.oink();
        say('Miam.');
      },
    ],
    [
      3850,
      () => {
        setMood('triste');
        hero.classList.add('swell');
        say('Ce n’était pas un donut.');
      },
    ],
    [
      5050,
      () => {
        say('');
        sfx.boom();
        boomAt(hero, 50);
        boom(innerWidth / 2, innerHeight * 0.35, 40);
        stage.classList.add('blast');
      },
    ],
    [
      5450,
      () => {
        stage.classList.add('cri'); // affiche le slogan
        sfx.fart(1.3);
      },
    ],
    [7600, end],
  ];

  let ended = false;
  const timers = [];
  function end() {
    if (ended) return;
    ended = true;
    timers.forEach(clearTimeout);
    stage.classList.add('gone');
    setTimeout(() => stage.remove(), 350);
  }

  addEventListener('hashchange', end, { once: true }); // on a changé de page entre-temps
  stage.addEventListener('click', end);
  stage.addEventListener('keydown', event => {
    if (!['Enter', ' ', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    end();
  });

  setMood('calme');
  document.body.append(stage);
  stage.focus({ preventScroll: true });
  for (const [moment, action] of script) timers.push(setTimeout(action, moment));
}

/** Envoie un élément vers la bouche du cochon. Le trajet lui-même est animé en CSS. */
function flyInto(element, target) {
  const from = element.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height * 0.7 - from.top - from.height / 2;
  element.style.setProperty('--dx', `${dx}px`);
  element.style.setProperty('--dy', `${dy}px`);
  element.classList.add('eaten');
}
