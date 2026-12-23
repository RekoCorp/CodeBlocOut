/**
 * Les bêtises de l'accueil : caca au toucher, chasse d'eau, cochons de passage,
 * cochon qui râle ou s'endort, et flash info.
 *
 * Elles ne sont actives que sur l'accueil (classe « home » sur <body>).
 */
import { h, prefersCalm, toast } from '../ui/dom.js';
import { boomAt } from '../ui/effects.js';
import { poop, pigBody, BREEDS } from '../art/pig.js';
import { sfx } from '../core/sound.js';
import { randomOf } from '../core/rng.js';
import { award, bigCommission } from './trophies.js';

const MAX_SPLATS = 60;
const SPLATS_BEFORE_FLUSH = 6;
const NAP_DELAY = 20_000;
const SECRET_WORD = 'caca';

/** Endroits « vides » de l'accueil, où un toucher laisse une trace. */
const BARE_AREAS =
  'body, main, .face, .ear, .eyes, .slogan, .slogan *, .pitch, .pitch *, .wrap, .wrap > section, .cards';

const isHome = () => document.body.classList.contains('home');

// Trois calques créés par initGags() et jamais retirés de la page.
let splatLayer; // les cacas, qui défilent avec la page
let walkerLane; // la piste des cochons de passage, fixe en bas de l'écran
let flushButton;
let walkerTimer = 0;

/** À appeler une fois, au démarrage. */
export function initGags() {
  splatLayer = h('div', { id: 'splats', 'aria-hidden': 'true' });
  walkerLane = h('div', { id: 'passage', 'aria-hidden': 'true' });
  flushButton = h(
    'button.btn',
    { id: 'chasse', type: 'button', hidden: true, onclick: flush },
    'Tirer la chasse',
  );
  document.body.append(splatLayer, walkerLane, flushButton);
  document.addEventListener('click', dropWhereClicked);
  addEventListener('keydown', listenForSecretWord);
  scheduleWalker(3500);
}

/** À appeler à chaque changement de page : on repart d'un écran propre. */
export function resetGags(home) {
  document.body.classList.toggle('home', home);
  splatLayer.replaceChildren();
  flushButton.hidden = true;
  for (const walker of [...walkerLane.children]) {
    walker.getAnimations().forEach(animation => animation.cancel());
  }
}

// --- Caca et chasse d'eau ------------------------------------------------------------------------

function dropWhereClicked(event) {
  const fromKeyboard = event.detail === 0;
  if (!isHome() || fromKeyboard || !event.target.matches(BARE_AREAS)) return;
  splat(event.pageX, event.pageY);
  sfx.fart(0.8 + Math.random() * 0.8, 0.5);
  award('caca');
}

/** Pose un caca. Les coordonnées partent du haut de la page, pas de l'écran. */
function splat(pageX, pageY, size = 34 + Math.random() * 22) {
  if (splatLayer.children.length >= MAX_SPLATS) splatLayer.firstChild.remove();
  // Bornes : un caca trop près du bord élargirait la page.
  const left = Math.max(4, Math.min(innerWidth - size - 4, pageX - size / 2));
  const top = Math.max(4, pageY - size * 0.7);
  const tilt = Math.random() * 40 - 20;
  splatLayer.append(
    h('div', {
      svg: poop(),
      style: `left:${left}px;top:${top}px;width:${size}px;height:${size}px;--a:${tilt}deg`,
    }),
  );
  flushButton.hidden = splatLayer.children.length < SPLATS_BEFORE_FLUSH;
}

function flush() {
  flushButton.hidden = true;
  sfx.flush();
  if (prefersCalm()) {
    splatLayer.replaceChildren();
  } else {
    const drain = { x: innerWidth / 2, y: scrollY + innerHeight * 0.55 };
    [...splatLayer.children].forEach((element, order) => swirlAway(element, drain, order * 18));
  }
  const message = randomOf([
    'Propre. Enfin, presque.',
    'La nappe phréatique te remercie. Ironiquement.',
    'Pense à te laver les mains.',
  ]);
  setTimeout(() => toast(message), 1500);
  award('chasse');
}

/** Aspire un élément en spirale vers le trou d'évacuation. */
function swirlAway(element, drain, delay) {
  const toDrainX = drain.x - element.offsetLeft - element.offsetWidth / 2;
  const toDrainY = drain.y - element.offsetTop - element.offsetHeight / 2;
  const keyframes = [0, 0.25, 0.5, 0.75, 1].map(progress => {
    // Le vecteur vers le trou tourne et raccourcit : à la fin, il ne reste que le trou.
    const angle = progress * 7;
    const remaining = 1 - progress;
    const x = toDrainX - (toDrainX * Math.cos(angle) - toDrainY * Math.sin(angle)) * remaining;
    const y = toDrainY - (toDrainX * Math.sin(angle) + toDrainY * Math.cos(angle)) * remaining;
    return {
      transform: `translate(${x}px, ${y}px) rotate(${progress * 900}deg) scale(${remaining + 0.02})`,
    };
  });
  const animation = element.animate(keyframes, {
    duration: 1300,
    delay,
    easing: 'ease-in',
    fill: 'forwards',
  });
  animation.onfinish = () => element.remove();
}

function listenForSecretWord(event) {
  if (event.target.tagName === 'INPUT' || event.key.length !== 1) return;
  listenForSecretWord.typed = ((listenForSecretWord.typed ?? '') + event.key.toLowerCase()).slice(
    -SECRET_WORD.length,
  );
  if (listenForSecretWord.typed !== SECRET_WORD) return;
  listenForSecretWord.typed = '';
  bigCommission();
  award('averse');
}

// --- Cochons de passage --------------------------------------------------------------------------

function scheduleWalker(delay) {
  clearTimeout(walkerTimer);
  walkerTimer = setTimeout(sendWalker, delay);
}

/** Fait traverser l'écran à un cochon, qui laisse un souvenir en route. */
function sendWalker() {
  const blocked = !isHome() || document.hidden || document.querySelector('.intro, dialog[open]');
  if (prefersCalm() || blocked) {
    scheduleWalker(4000);
    return;
  }

  const goesRight = Math.random() < 0.5;
  const walker = h('button', {
    type: 'button',
    tabindex: -1, // bonus à la souris ou au doigt : il ne gêne pas la navigation au clavier
    svg: pigBody(randomOf(BREEDS).id),
  });
  walkerLane.append(walker);

  const mirror = goesRight ? '' : ' scaleX(-1)';
  const [start, end] = goesRight ? [-130, innerWidth + 20] : [innerWidth + 20, -130];
  const duration = Math.max(4200, innerWidth * 7);
  const crossing = walker.animate(
    [start, end].map(x => ({ transform: `translateX(${x}px)${mirror}` })),
    { duration, fill: 'both' },
  );

  // Fin normale (onfinish) ou cochon attrapé (oncancel) : même ménage.
  crossing.onfinish = crossing.oncancel = () => {
    walker.remove();
    scheduleWalker(9000 + Math.random() * 9000);
  };

  setTimeout(
    () => {
      if (!walker.isConnected || !isHome()) return;
      const box = walker.getBoundingClientRect();
      splat(goesRight ? box.left + 14 : box.right - 14, box.bottom + scrollY - 6, 30);
      sfx.fart(1.2, 0.5);
    },
    duration * (0.3 + Math.random() * 0.3),
  );

  walker.addEventListener('click', () => {
    sfx.fart();
    sfx.oink();
    boomAt(walker, 18, ['poop', 'gas', 'star']);
    award('passant');
    crossing.cancel();
  });
}

// --- Le cochon de l'accueil ----------------------------------------------------------------------

/** On peut lui toucher l'œil, et il s'endort si on l'ignore. */
export function bringFaceToLife(face, eyes) {
  let pokes = 0;
  for (const eye of eyes) {
    eye.addEventListener('click', () => {
      pokes++;
      eye.classList.add('ouch');
      setTimeout(() => eye.classList.remove('ouch'), 700);
      sfx.oink(0, 1.5);
      if (pokes === 2) toast('Aïe. C’est mon œil.');
      if (pokes === 5) award('oeil');
    });
  }

  face.append(h('div.zzz', { 'aria-hidden': 'true' }, 'Z', h('i', 'z'), h('i', 'z')));
  const listeners = new AbortController();
  let napTimer = 0;

  function stayAwake() {
    if (!face.isConnected) {
      listeners.abort(); // on a quitté l'accueil : plus rien à surveiller
      return;
    }
    face.classList.remove('asleep');
    clearTimeout(napTimer);
    napTimer = setTimeout(fallAsleep, NAP_DELAY);
  }
  function fallAsleep() {
    if (!face.isConnected || document.hidden) return;
    face.classList.add('asleep');
    award('sieste');
  }

  for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll']) {
    addEventListener(type, stayAwake, { signal: listeners.signal, passive: true });
  }
  setTimeout(stayAwake, 0); // la tête doit d'abord être dans la page
}

// --- Flash info ----------------------------------------------------------------------------------

const NEWS = [
  'Un cochon retrouvé dans la boue : « Je vais très bien, laissez-moi. »',
  'Météo : averses de caca en soirée, éclaircies possibles vers jeudi.',
  'Le coq porte plainte contre le soleil, qui se lève sans le prévenir.',
  'Étude : 9 cochons sur 10 aiment les études. Le dixième a mangé le questionnaire.',
  'Le tracteur élu employé du mois pour la quarantième fois. Les autres boudent.',
  'Bayonne : un piment pris pour une carotte. Le lapin a battu le record du 100 mètres.',
  'Disparition d’un tas de fumier. Les voisins parlent d’une bonne nouvelle.',
  'La poule nie avoir pondu un cube.',
  'Un mouton compte les humains pour s’endormir. Il en est à trois.',
  'Grève des taupes : « On nous réveille tout le temps. »',
  'Le cochon de l’accueil demande qu’on arrête de lui toucher le nez.',
  'Record battu : une sieste de 26 heures en une seule journée.',
];
let lastNews = '';

function pickNews() {
  lastNews = randomOf(NEWS.filter(item => item !== lastNews)); // jamais deux fois de suite
  return lastNews;
}

export function newsTicker() {
  const text = h('span', { 'aria-live': 'polite' }, pickNews());
  const next = () => {
    text.textContent = pickNews();
    sfx.tap();
  };
  return h('button.news', { type: 'button', onclick: next }, h('b', 'Flash info'), text);
}
