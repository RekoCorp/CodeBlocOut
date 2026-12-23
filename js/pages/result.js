/** Fenêtre de fin de partie : verdict, commentaire du cochon, gains et effets. */
import { h, fmt, modal, plural, toast } from '../ui/dom.js';
import { boom, rain } from '../ui/effects.js';
import { pig, truffle } from '../art/pig.js';
import { sfx } from '../core/sound.js';
import { randomOf } from '../core/rng.js';
import { store } from '../core/store.js';
import { currentPig } from '../core/progress.js';

const QUIPS = {
  win: [
    'Ton cochon exige désormais qu’on le vouvoie.',
    'Un jambon de Bayonne a été ouvert en ton honneur. Par un végétarien, mais l’intention y est.',
    'La ferme entière applaudit. Surtout les canards.',
    'Même le piment d’Espelette te trouve piquant.',
    'On va encadrer ta souris. Ou ton pouce.',
  ],
  lose: [
    'Ton cochon regarde ailleurs, par politesse.',
    'Rien de grave. Le tracteur aussi cale au démarrage.',
    'On dira que c’était le vent.',
    'Le conseil de la ferme a voté : tu peux recommencer.',
    'Même le jambon a sué.',
  ],
};

/** @param outcome valeur renvoyée par recordResult() */
export function showResult({ game, result, outcome, isDaily, onReplay }) {
  const happy = result.duo || outcome.success;
  const score = game.score && outcome.success ? fmt[game.score](result.score) : null;
  const newcomer = outcome.newBreeds[0];

  const dialog = modal(
    'sheet',
    h('div.big', { svg: pig(newcomer?.id ?? currentPig(), { mood: happy ? 'joie' : 'triste' }) }),
    h('h2', title(result)),
    h('p', result.text),
    h('p.quip', `« ${randomOf(happy ? QUIPS.win : QUIPS.lose)} »`),
    score && h('p.score', score),
    h(
      'ul.lines',
      highlights(outcome).map(line => h('li', line)),
    ),
    outcome.earned > 0 &&
      h('p.gain', h('span', { svg: truffle() }), `+${plural(outcome.earned, 'truffe')}`),
    outcome.newBreeds.map(({ name }) => h('p.fresh', `${name} rejoint ton troupeau !`)),
    h(
      'div.tools',
      h(
        'button.btn',
        {
          type: 'button',
          autofocus: true,
          onclick: () => {
            dialog.close();
            onReplay();
          },
        },
        'Rejouer',
      ),
      isDaily &&
        outcome.success &&
        h('button.btn.soft', { type: 'button', onclick: () => share(game, score) }, 'Partager'),
      h(
        'button.btn.soft',
        {
          type: 'button',
          onclick: () => {
            dialog.close();
            location.hash = '#/';
          },
        },
        'Autres jeux',
      ),
    ),
  );

  playEffects(happy, result, highlights(outcome).length > 0);
  return dialog;
}

/** Un jeu peut imposer son titre. Sinon `win` vaut true, false, ou null en cas d'égalité. */
function title({ title: custom, win }) {
  if (custom) return custom;
  if (win === null) return 'Égalité';
  return win ? 'Gagné !' : 'Raté';
}

function highlights({ newRecord, goals, dailyStreak }) {
  return [
    newRecord && 'Nouveau record !',
    ...goals.map(goal => `Mission réussie : ${goal}`),
    dailyStreak > 0 && `Défi du jour réussi, série de ${plural(dailyStreak, 'jour')}`,
  ].filter(Boolean);
}

function playEffects(happy, result, hasHighlights) {
  if (happy) {
    sfx.win();
    sfx.boom();
    boom(innerWidth / 2, innerHeight * 0.4, hasHighlights ? 70 : 40);
    return;
  }
  if (result.win === null) sfx.oink();
  else sfx.lose();
  rain(28);
  setTimeout(() => sfx.fart(1.4), 500);
}

async function share(game, score) {
  const date = new Date().toLocaleDateString('fr-FR');
  const streak = plural(store.data.daily.streak, 'jour');
  const text = `Grouik, défi du ${date} : ${game.name}${score ? `, ${score}` : ''}. Série : ${streak}.`;
  const url = location.href.split('#')[0];
  try {
    if (navigator.share) {
      await navigator.share({ text, url });
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast('Résultat copié.');
    }
  } catch {
    // Partage annulé par le joueur : il n'y a rien à signaler.
  }
}
