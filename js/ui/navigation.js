/** En-tête : logo, onglets et compteur de truffes. Sur téléphone, le CSS place les onglets en bas. */
import { h, plural } from './dom.js';
import { truffle } from '../art/pig.js';
import { store } from '../core/store.js';

/** [route, libellé, tracé de l'icône dans un carré de 24 × 24] */
const TABS = [
  ['', 'Jouer', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  ['carnet', 'Carnet', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3'],
  [
    'troupeau',
    'Troupeau',
    'M4 13a8 8 0 0116 0 8 6 0 01-16 0zM10 14v1M14 14v1M5 8L4 4l4 2M19 8l1-4-4 2',
  ],
  [
    'foire',
    'La Foire',
    'M4 10l2-6h12l2 6M4 10a2.700 2.700 0 005.300 0 2.700 2.700 0 005.400 0 2.700 2.700 0 005.300 0M6 13v7h12v-7',
  ],
  ['reglages', 'Réglages', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6'],
];

const tabIcon = path =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

/** Redessine l'en-tête. À rappeler dès que la route ou le nombre de truffes change. */
export function renderNavigation(currentRoute) {
  const tab = ([route, label, path]) =>
    h(
      'a',
      { href: `#/${route}`, 'aria-current': route === currentRoute ? 'page' : null },
      h('span', { svg: tabIcon(path) }),
      label,
    );

  document
    .getElementById('barre')
    .replaceChildren(
      h('a.logo', { href: '#/', 'aria-label': 'Grouik, accueil' }, 'Grouik'),
      h('nav', { 'aria-label': 'Navigation' }, TABS.map(tab)),
      h(
        'a.purse',
        { href: '#/troupeau', 'aria-label': plural(store.data.truffes, 'truffe') },
        h('span', { svg: truffle() }),
        String(store.data.truffes),
      ),
    );
}
