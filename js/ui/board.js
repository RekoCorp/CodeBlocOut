/** Commandes partagées par les jeux : grille de cases et déplacement dans quatre directions. */
import { h, isDialogOpen } from './dom.js';

/** Directions : [décalage de ligne, décalage de colonne]. */
export const DIRS = { haut: [-1, 0], bas: [1, 0], gauche: [0, -1], droite: [0, 1] };

const LONG_PRESS_MS = 380;
const LONG_PRESS_TOLERANCE = 10; // pixels : au-delà, le doigt fait défiler la page
const SWIPE_DISTANCE = 22; // pixels

const ARROW_KEYS = {
  ArrowUp: 'haut',
  ArrowDown: 'bas',
  ArrowLeft: 'gauche',
  ArrowRight: 'droite',
};
/** Claviers français (ZQSD) et anglais (WASD). */
const LETTER_KEYS = { z: 'haut', w: 'haut', s: 'bas', q: 'gauche', a: 'gauche', d: 'droite' };

/**
 * Grille de boutons, utilisable à la souris, au doigt et au clavier.
 *
 * Les cases sont numérotées ligne par ligne : index = ligne × colonnes + colonne.
 *
 * @param options.setup(cell, index)  prépare chaque case à la création (facultatif)
 * @param options.onTap(index)        clic, toucher, ou Entrée
 * @param options.onAlt(index)        clic droit ou appui long (facultatif)
 * @returns {{ el, cells }} l'élément à afficher et la liste des cases
 */
export function grid(api, { rows, cols, cls = '', label, setup, onTap, onAlt }) {
  const el = h('div.grid', {
    style: `--r:${rows};--c:${cols}`,
    role: 'group',
    'aria-label': label,
  });
  if (cls) el.classList.add(cls);

  const cells = Array.from({ length: rows * cols }, (_, index) => {
    // Une seule case est atteignable avec Tab. Les flèches font le reste.
    const cell = h('button.cell', {
      type: 'button',
      'data-i': index,
      tabindex: index === 0 ? 0 : -1,
    });
    setup?.(cell, index);
    el.append(cell);
    return cell;
  });

  const indexOf = event => {
    const cell = event.target.closest('.cell');
    return cell ? Number(cell.dataset.i) : -1;
  };

  // --- Clic et appui long ---
  let longPressTimer = 0;
  let ignoreNextClick = false; // le clic qui suit un appui long ne compte pas
  let pressX = 0;
  let pressY = 0;

  el.addEventListener('click', event => {
    const fromPointer = event.detail > 0;
    if (ignoreNextClick && fromPointer) {
      ignoreNextClick = false;
      return;
    }
    const index = indexOf(event);
    if (index >= 0) onTap(index);
  });

  if (onAlt) {
    el.addEventListener('contextmenu', event => {
      event.preventDefault();
      // Au doigt, l'appui long ci-dessous s'en est déjà chargé.
      if (event.pointerType === 'touch' || ignoreNextClick) return;
      const index = indexOf(event);
      if (index >= 0) onAlt(index);
    });
    el.addEventListener('pointerdown', event => {
      ignoreNextClick = false;
      if (event.pointerType === 'mouse') return;
      const index = indexOf(event);
      pressX = event.clientX;
      pressY = event.clientY;
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        if (index < 0 || api.dead) return;
        ignoreNextClick = true;
        onAlt(index);
      }, LONG_PRESS_MS);
    });
    el.addEventListener('pointermove', event => {
      const distance = Math.hypot(event.clientX - pressX, event.clientY - pressY);
      if (distance > LONG_PRESS_TOLERANCE) clearTimeout(longPressTimer);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      el.addEventListener(type, () => clearTimeout(longPressTimer));
    }
  }

  // --- Clavier ---
  el.addEventListener('focusin', event => {
    const focused = indexOf(event);
    if (focused < 0) return;
    cells.forEach((cell, index) => {
      cell.tabIndex = index === focused ? 0 : -1;
    });
  });

  el.addEventListener('keydown', event => {
    const direction = DIRS[ARROW_KEYS[event.key]];
    const index = indexOf(event);
    if (!direction || index < 0) return;
    event.preventDefault();

    const inside = (row, col) => row >= 0 && row < rows && col >= 0 && col < cols;
    let row = Math.floor(index / cols);
    let col = index % cols;
    // On enjambe les cases absentes (classe « void »), comme les coins de Saute-cochon.
    do {
      row += direction[0];
      col += direction[1];
    } while (inside(row, col) && cells[row * cols + col].classList.contains('void'));
    if (inside(row, col)) cells[row * cols + col].focus();
  });

  return { el, cells };
}

/**
 * Commande directionnelle : flèches, ZQSD ou WASD, glissé du doigt et croix tactile.
 *
 * @param surface     élément sur lequel on glisse le doigt
 * @param onDirection reçoit 'haut', 'bas', 'gauche' ou 'droite'
 * @returns la croix tactile à ajouter sous le plateau (le CSS la cache sur ordinateur)
 */
export function steer(api, surface, onDirection) {
  api.on(window, 'keydown', event => {
    const direction = ARROW_KEYS[event.key] ?? LETTER_KEYS[event.key.toLowerCase()];
    if (!direction || event.ctrlKey || event.metaKey || event.altKey || isDialogOpen()) return;
    event.preventDefault(); // sinon les flèches font défiler la page
    onDirection(direction);
  });

  let swipeStart = null;
  surface.style.touchAction = 'none';
  surface.addEventListener('pointerdown', event => {
    swipeStart = { x: event.clientX, y: event.clientY };
    capturePointer(surface, event);
  });
  surface.addEventListener('pointermove', event => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) return;
    swipeStart = null; // un seul ordre par glissé
    if (Math.abs(dx) > Math.abs(dy)) onDirection(dx > 0 ? 'droite' : 'gauche');
    else onDirection(dy > 0 ? 'bas' : 'haut');
  });
  for (const type of ['pointerup', 'pointercancel']) {
    surface.addEventListener(type, () => {
      swipeStart = null;
    });
  }

  return directionPad(onDirection);
}

/** Continue de suivre le doigt même s'il sort de l'élément. */
export function capturePointer(element, event) {
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    // Pointeur déjà relâché : sans conséquence.
  }
}

function directionPad(onDirection) {
  const arrows = {
    haut: 'M12 5l8 12H4z',
    bas: 'M12 19L4 7h16z',
    gauche: 'M5 12l12-8v16z',
    droite: 'M19 12L7 20V4z',
  };
  return h(
    'div.dpad',
    Object.entries(arrows).map(([direction, path]) =>
      h(`button.${direction}`, {
        type: 'button',
        'aria-label': direction,
        svg: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg>`,
        // On réagit dès l'appui, sans attendre le clic : c'est plus vif.
        onpointerdown: event => {
          event.preventDefault();
          onDirection(direction);
        },
        // detail vaut 0 pour un clic venu du clavier, qui n'a pas de pointerdown.
        onclick: event => {
          if (event.detail === 0) onDirection(direction);
        },
      }),
    ),
  );
}
