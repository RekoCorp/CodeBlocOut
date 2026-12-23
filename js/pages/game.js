/**
 * Écran de jeu, commun aux 18 jeux : titre, niveaux, compteurs, plateau, règles, missions.
 * Chaque jeu ne s'occupe que de son plateau (voir docs/ARCHITECTURE.md).
 */
import { h, fmt } from '../ui/dom.js';
import { renderNavigation } from '../ui/navigation.js';
import { store, day } from '../core/store.js';
import { dailySeed } from '../core/daily.js';
import { createSession } from '../core/session.js';
import { currentPig, recordResult } from '../core/progress.js';
import { goalItems } from './missions.js';
import { showResult } from './result.js';

const BACK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/**
 * Affiche un jeu et démarre une partie.
 * @param view     élément qui reçoit la page
 * @param game     définition du jeu
 * @param isDaily  vrai pour le défi du jour (niveau et hasard imposés)
 * @returns fonction à appeler en quittant la page
 */
export function openGame(view, game, isDaily) {
  // Date figée à l'ouverture : une partie commencée avant minuit compte pour ce jour-là.
  const dailyDate = isDaily ? day() : null;
  const lastLevel = game.levels.length - 1;
  let level = isDaily ? game.daily : Math.min(store.data.levels[game.id] ?? 0, lastLevel);
  let session = null;
  let dialog = null;

  // --- Mise en page --------------------------------------------------------------------------
  const counters = h('dl.stats', { 'aria-label': 'Partie en cours' });
  const field = h('div.field');
  const goals = h('ul.goals');
  const record = h('p.best');

  const levelButtons = game.levels.map((label, index) =>
    h(
      'button',
      {
        type: 'button',
        onclick: () => {
          level = index;
          store.data.levels[game.id] = index;
          store.save();
          start();
        },
      },
      label,
    ),
  );
  const levelPicker = isDaily
    ? h('p.badge', `Défi du jour, niveau ${game.levels[level]}`)
    : h('div.levels', { role: 'group', 'aria-label': 'Niveau' }, levelButtons);

  view.replaceChildren(
    h(
      'div.game',
      h(
        'div.top',
        h('a.back', { href: '#/', 'aria-label': 'Retour aux jeux', svg: BACK_ICON }),
        h('h1', game.name),
        h('button.btn.soft', { type: 'button', onclick: start }, 'Recommencer'),
      ),
      h('div.play', levelPicker, counters, field),
      h(
        'aside',
        h('h2', 'Règles'),
        h(
          'ol',
          game.rules.map(rule => h('li', rule)),
        ),
        h('h2', 'Missions'),
        goals,
        record,
      ),
    ),
  );

  // --- Affichage -----------------------------------------------------------------------------
  function showCounters(values, seconds, clockUsed) {
    const all =
      game.score === 'temps' || clockUsed ? { ...values, Temps: fmt.temps(seconds) } : values;
    counters.replaceChildren(
      ...Object.entries(all).map(([label, value]) =>
        h('div', h('dt', label), h('dd', String(value))),
      ),
    );
  }

  function refreshSidePanel() {
    goals.replaceChildren(...goalItems(game));
    const best = store.game(game.id).best[level];
    record.textContent =
      game.score && best !== undefined
        ? `Ton record (${game.levels[level]}) : ${fmt[game.score](best)}`
        : '';
  }

  // --- Déroulement ---------------------------------------------------------------------------
  function start() {
    close();
    field.replaceChildren();
    levelButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === level)));
    refreshSidePanel();
    session = createSession({
      level,
      pig: currentPig(),
      seed: isDaily ? dailySeed(dailyDate, game) : undefined,
      onStats: showCounters,
      onFinish: finish,
    });
    game.mount(field, session.api);
  }

  function finish(result) {
    const outcome = recordResult(game, result, dailyDate);
    renderNavigation('jeu');
    refreshSidePanel();
    dialog = showResult({ game, result, outcome, isDaily, onReplay: start });
  }

  function close() {
    session?.stop();
    session = null;
    if (dialog?.open) dialog.close();
    dialog = null;
  }

  start();
  return close;
}
