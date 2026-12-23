/** Outils d'interface de base : créer des éléments, formater, afficher messages et fenêtres. */

/**
 * Crée un élément HTML.
 *
 *   h('button.btn.soft', { type: 'button', onclick: jouer }, 'Jouer')
 *   h('ul', liste.map(texte => h('li', texte)))
 *
 * - Le premier argument est « balise.classe1.classe2 ».
 * - Les attributs sont facultatifs. Ceux qui valent null, undefined ou false sont ignorés.
 * - Les enfants peuvent être des éléments, des textes ou des listes imbriquées.
 *   null, undefined et false sont ignorés, ce qui permet d'écrire : condition && h('p', …)
 *
 * Sécurité : un texte reste du texte, jamais du HTML. Seul l'attribut `svg` insère du HTML.
 * Il est réservé aux dessins du projet : n'y mets jamais une saisie du joueur.
 */
export function h(selector, attributes, ...children) {
  const isAttributes =
    attributes !== null &&
    typeof attributes === 'object' &&
    !Array.isArray(attributes) &&
    !(attributes instanceof Node);
  if (!isAttributes) {
    children.unshift(attributes);
    attributes = {};
  }

  const [tagName, ...classNames] = selector.split('.');
  const element = document.createElement(tagName);
  if (classNames.length) element.className = classNames.join(' ');

  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name === 'svg') element.innerHTML = value;
    else if (name === 'style') element.style.cssText = value;
    else element.setAttribute(name, value === true ? '' : value);
  }

  const visible = child => child !== null && child !== undefined && child !== false;
  element.append(...children.flat(Infinity).filter(visible));
  return element;
}

/** plural(3, 'truffe') → « 3 truffes ». En français, 0 et 1 restent au singulier. */
export const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

/** Mise en forme des scores. La clé correspond au champ `score` d'un jeu. */
export const fmt = {
  temps: seconds =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`,
  coups: count => plural(count, 'coup'),
  points: count => plural(count, 'pt'),
  cochons: count => plural(count, 'cochon'),
};

/** Vrai si l'appareil demande moins d'animations. */
export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Vrai si une fenêtre est ouverte : les raccourcis clavier des jeux doivent alors se taire. */
export const isDialogOpen = () => document.querySelector('dialog[open]') !== null;

/**
 * Chiffre tapé au clavier (1 à 9), ou 0 si la touche n'est pas un chiffre.
 * On regarde la position de la touche : sur un clavier AZERTY, la rangée du haut
 * donne « & é " » sans Maj, alors que `event.code` vaut toujours Digit1, Digit2…
 */
export function digitKey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return 0;
  const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code) ?? /^([1-9])$/.exec(event.key);
  return match ? Number(match[1]) : 0;
}

/**
 * Remet un calque au premier plan, même au-dessus d'une fenêtre ouverte.
 * Le navigateur empile les popovers dans l'ordre d'ouverture : on le ferme puis on le rouvre.
 */
export function bringToFront(layer) {
  if (!('popover' in layer)) return; // ancien navigateur : le z-index du CSS suffit presque partout
  layer.popover = 'manual';
  if (layer.matches(':popover-open')) layer.hidePopover();
  layer.showPopover();
}

/**
 * Petit message en bas de l'écran, effacé après 3 secondes.
 * Avec une action { label, run }, il reste affiché jusqu'au clic.
 */
export function toast(message, action) {
  const layer = document.getElementById('toasts');
  const element = h('div.toast', h('span', message));
  const remove = () => {
    element.remove();
    if (!layer.children.length && 'popover' in layer && layer.matches(':popover-open')) {
      layer.hidePopover();
    }
  };

  if (action) {
    const run = () => {
      remove();
      action.run();
    };
    element.append(h('button.link', { type: 'button', onclick: run }, action.label));
  } else {
    setTimeout(remove, 3200);
  }
  layer.append(element);
  bringToFront(layer);
}

/** Ouvre une fenêtre. Elle se ferme avec Échap ou dialog.close(), puis disparaît de la page. */
export function modal(className, ...children) {
  const dialog = h(`dialog.${className}`, children);
  const heading = dialog.querySelector('h2');
  if (heading) {
    heading.id = 'titre-fenetre';
    dialog.setAttribute('aria-labelledby', heading.id);
  }
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
