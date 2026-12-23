/** Mode jour ou nuit. Les couleurs elles-mêmes sont dans css/1-base.css. */
import { store } from '../core/store.js';

const systemDark = matchMedia('(prefers-color-scheme: dark)');

export function applyTheme() {
  const choice = store.data.settings.theme;
  const automatic = systemDark.matches ? 'nuit' : 'jour';
  const root = document.documentElement;
  root.dataset.theme = choice === 'auto' ? automatic : choice;

  // La barre du navigateur ou du téléphone prend la couleur du fond.
  const background = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', background);
}

systemDark.addEventListener('change', applyTheme);
