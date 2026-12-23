/** Carnet : les missions de chaque jeu et les records du joueur. */
import { h, fmt, plural } from '../ui/dom.js';
import { icon } from '../art/icons.js';
import { store } from '../core/store.js';
import { allGoalsDone, allGoalsTotal, isGoalDone } from '../core/progress.js';
import { GAMES, GOAL_REWARDS } from '../games/index.js';

export function missionsPage() {
  const done = allGoalsDone();
  return h(
    'div.wrap',
    h('h1', 'Carnet de missions'),
    h(
      'p.lead',
      `${plural(done, 'mission')} sur ${allGoalsTotal}. Chacune rapporte des truffes, et les truffes attirent de nouveaux cochons.`,
    ),
    h('progress', { max: allGoalsTotal, value: done, 'aria-label': 'Missions réussies' }),
    h('div.notes', GAMES.map(gameSheet)),
  );
}

function gameSheet(game) {
  return h(
    'article',
    h('a', { href: `#/jeu/${game.id}` }, h('span.pic', { svg: icon(game.id) }), h('h2', game.name)),
    h('ul', goalItems(game)),
    h('p.best', summary(game)),
  );
}

/** Lignes de missions, partagées avec le panneau latéral de l'écran de jeu. */
export function goalItems(game) {
  return game.goals.map(([label], index) => {
    const done = isGoalDone(game, index);
    return h(
      'li' + (done ? '.ok' : ''),
      h('span', label),
      h('b', done ? 'Fait' : `+${GOAL_REWARDS[index]}`),
    );
  });
}

function summary(game) {
  const stats = store.game(game.id);
  const records = Object.entries(stats.best).filter(([level]) => game.levels[level]);
  if (records.length) {
    const list = records.map(([level, score]) => `${game.levels[level]} ${fmt[game.score](score)}`);
    return `Records : ${list.join(', ')}`;
  }
  if (stats.played) {
    return `${plural(stats.wins, 'victoire')} en ${plural(stats.played, 'partie')}`;
  }
  return 'Pas encore joué';
}
