/** Accueil : la page est une tête de cochon, et son groin lance le défi du jour. */
import { h, plural } from '../ui/dom.js';
import { pig } from '../art/pig.js';
import { icon } from '../art/icons.js';
import { boomAt, shake } from '../ui/effects.js';
import { sfx } from '../core/sound.js';
import { store, day, liveStreak } from '../core/store.js';
import { dailyGame } from '../core/daily.js';
import { countGoalsDone, nextBreed } from '../core/progress.js';
import { GAMES, GROUPS } from '../games/index.js';
import { newsTicker, bringFaceToLife } from '../features/gags.js';
import { installCard } from '../features/installer.js';
import { slogan } from '../features/intro.js';

/** Vraies réactions, participants anonymes : ni nom, ni pseudo, ni photo. */
const CHAT_AUTHORS = {
  me: { name: 'L’éleveur', pig: 'bayonne' },
  friend1: { name: 'Ralouf anonyme n° 1', pig: 'tamworth' },
  friend2: { name: 'Ralouf anonyme n° 2', pig: 'gascon' },
};
const CHAT_MESSAGES = [
  { from: 'me', text: 'C’est bientôt Noël, mais savez c’est bientôt quoi d’autre ?' },
  { from: 'me', text: 'C’est CodeBlocOut !' },
  { from: 'friend1', text: '😂😂😂', big: true },
  { from: 'friend1', text: 'Tu t’amuses vien' },
  { from: 'friend2', text: 'Mais la dingerie' },
];

export function homePage() {
  return [
    face(),
    h(
      'div.wrap',
      newsTicker(),
      chat(),
      Object.entries(GROUPS).map(([group, title]) =>
        h(
          'section',
          h('h2', title),
          h('div.cards', GAMES.filter(game => game.group === group).map(gameCard)),
        ),
      ),
      nextPigTeaser(),
      h(
        'footer',
        h(
          'p',
          h('strong', 'Grouik est un jeu et une blague.'),
          ' Gratuit, sans pub, sans compte. Aucun vrai cochon, beaucoup de faux caca.',
        ),
      ),
    ),
  ];
}

/** La grande tête : installation, slogan, yeux, groin et défi du jour. */
function face() {
  const today = day();
  const game = dailyGame(today);
  const { daily } = store.data;
  const streak = liveStreak(daily, today);

  const pupils = [h('i'), h('i')];
  const eyes = pupils.map((pupil, i) =>
    h('button', { type: 'button', 'aria-label': i ? 'Œil droit' : 'Œil gauche' }, pupil),
  );

  const element = h(
    'section.face',
    h('div.ear.l'),
    h('div.ear.r'),
    installCard(),
    slogan('h1'),
    h('div.eyes', eyes),
    snout(game),
    h(
      'div.pitch',
      h('h2', 'Appuie sur le groin'),
      h(
        'p',
        daily.last === today
          ? `Défi du jour réussi : ${game.name}. Tu peux le rejouer.`
          : `Défi du jour : ${game.name}. ${game.tag}`,
      ),
      h(
        'p.streak',
        streak
          ? `Série en cours : ${plural(streak, 'jour')}`
          : 'Une nouvelle partie chaque matin, la même pour tous.',
      ),
    ),
  );

  followPointer(element, pupils);
  bringFaceToLife(element, eyes);
  return element;
}

/** Le groin : il s'écrase, explose, puis ouvre le défi. */
function snout(game) {
  const button = h(
    'button.snout',
    { type: 'button', 'aria-label': `Lancer le défi du jour : ${game.name}` },
    h('i'),
    h('i'),
  );
  button.addEventListener('click', () => {
    button.disabled = true; // un seul départ, même si on tapote
    button.classList.add('squish');
    sfx.oink();
    setTimeout(() => {
      sfx.boom();
      boomAt(button, 40);
      shake();
    }, 220);
    setTimeout(() => {
      if (button.isConnected) location.hash = '#/defi';
    }, 800);
  });
  return button;
}

/** Les pupilles suivent la souris ou le doigt. */
function followPointer(element, pupils) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.addEventListener('pointermove', event => {
    for (const pupil of pupils) {
      const eye = pupil.parentNode.getBoundingClientRect();
      const angle = Math.atan2(
        event.clientY - eye.top - eye.height / 2,
        event.clientX - eye.left - eye.width / 2,
      );
      pupil.style.transform = `translate(${Math.cos(angle) * 26}%,${Math.sin(angle) * 26}%)`;
    }
  });
}

function chat() {
  const bubble = ({ from, text, big }, index) => {
    const author = CHAT_AUTHORS[from];
    const isFirstOfGroup = CHAT_MESSAGES[index - 1]?.from !== from;
    return h(
      'li' + (from === 'me' ? '.moi' : '') + (big ? '.rire' : ''),
      h('span.tete', { svg: pig(author.pig, { mood: 'joie' }) }),
      h('div', isFirstOfGroup && h('small', author.name), h('p', text)),
    );
  };
  return h(
    'section.chat',
    h('h2', 'Les premières réactions'),
    h('ul', CHAT_MESSAGES.map(bubble)),
    h('p.best', 'Conversation authentique. Les raloufs ont souhaité garder l’anonymat.'),
  );
}

function gameCard(game) {
  const done = countGoalsDone(game);
  return h(
    'a.card',
    { href: `#/jeu/${game.id}` },
    h('span.pic', { svg: icon(game.id) }),
    h('strong', game.name),
    h('span.tag', game.tag),
    h(
      'span.dots',
      { role: 'img', 'aria-label': `${plural(done, 'mission')} sur ${game.goals.length}` },
      game.goals.map((_, i) => h('i' + (i < done ? '.on' : ''))),
    ),
  );
}

/** Silhouette du prochain cochon. Rien si le troupeau est complet. */
function nextPigTeaser() {
  const next = nextBreed();
  if (!next) return null;
  const missing = plural(next.at - store.data.truffes, 'truffe');
  return h(
    'a.next',
    { href: '#/troupeau' },
    h('span.shade', { svg: pig(next) }),
    h('span', `Encore ${missing} avant l’arrivée d’un nouveau cochon.`),
  );
}
