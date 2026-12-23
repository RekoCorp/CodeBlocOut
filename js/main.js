/**
 * Point d'entrée de Grouik.
 *
 * Le site tient dans une seule page HTML. L'adresse après « # » dit quoi afficher :
 *   #/            accueil          #/carnet     missions        #/foire      la Foire
 *   #/jeu/<id>    un jeu           #/troupeau   les cochons     #/reglages   réglages
 *   #/defi        défi du jour
 */
import { renderNavigation } from './ui/navigation.js';
import { applyTheme } from './ui/theme.js';
import { day } from './core/store.js';
import { dailyGame } from './core/daily.js';
import { GAMES } from './games/index.js';
import { homePage } from './pages/home.js';
import { missionsPage } from './pages/missions.js';
import { herdPage } from './pages/herd.js';
import { fairPage } from './pages/fair.js';
import { settingsPage } from './pages/settings.js';
import { openGame } from './pages/game.js';
import { initGags, resetGags } from './features/gags.js';
import { watchInstall } from './features/installer.js';
import { playIntro } from './features/intro.js';
import { justUpdated, watchUpdates } from './features/updates.js';

const view = document.getElementById('vue');

/** Pages simples : une fonction qui renvoie un ou plusieurs éléments. */
const PAGES = {
  '': homePage,
  carnet: missionsPage,
  troupeau: herdPage,
  foire: fairPage,
  reglages: settingsPage,
};

/** Arrête la partie en cours. Ne fait rien quand aucun jeu n'est ouvert. */
let leaveGame = () => {};

/** Traduit l'adresse en page. Une adresse inconnue mène à l'accueil. */
function readAddress() {
  const [, page = '', gameId] = location.hash.split('/');
  if (page === 'defi') return { page, game: dailyGame(day()) };
  const game = GAMES.find(({ id }) => id === gameId);
  if (page === 'jeu' && game) return { page, game };
  return { page: Object.hasOwn(PAGES, page) ? page : '', game: null };
}

function render() {
  const { page, game } = readAddress();

  leaveGame();
  leaveGame = () => {};
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  resetGags(page === '');
  document.body.classList.toggle('playing', Boolean(game));
  document.title = game ? `${game.name}, Grouik` : 'Grouik, un jeu et une blague de cochons';
  renderNavigation(page);

  if (game) leaveGame = openGame(view, game, page === 'defi');
  else view.replaceChildren(...[PAGES[page](render)].flat());
}

addEventListener('hashchange', () => {
  render();
  scrollTo(0, 0);
  view.focus({ preventScroll: true }); // le clavier et les lecteurs d'écran suivent la page
});

// Démarrage
initGags();
watchInstall(render);
applyTheme();
render();
if (readAddress().page === '' && !justUpdated()) playIntro();
watchUpdates();
