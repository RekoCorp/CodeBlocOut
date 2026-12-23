/**
 * Vignettes de l'accueil et du carnet. Chacune montre une vraie situation de jeu.
 * Toutes sont dessinées dans un carré de 100 × 100. Une entrée de DRAWINGS par jeu, sous son `id`.
 */
import { poop, pig, truffle, mole, fox, apple } from './pig.js';
/** Pose un dessin de pig.js à une position et une taille données. */
const place = (svg, x, y, size) =>
  svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
const square = (x, y, size, colour) =>
  `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="${colour}"/>`;
const label = (text, x, y) =>
  `<text x="${x}" y="${y}" font-size="22" fill="#35151f" text-anchor="middle" font-weight="800" font-family="Bricolage,sans-serif">${text}</text>`;
/** Répète un dessin sur une grille de 3 × 3 : drawCell(x, y, numéro de case). */
const miniGrid = drawCell =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map(i => drawCell(8 + (i % 3) * 29, 8 + ((i / 3) | 0) * 29, i))
    .join('');
const DRAWINGS = {
  alerte: () =>
    `<rect x="4" y="4" width="92" height="92" rx="10" fill="#8fa9b8"/><path d="M4 78h92v8a10 10 0 01-10 10H14A10 10 0 014 86z" fill="#5f9e6c"/>` +
    place(poop(), 6, 10, 30) +
    place(poop(), 64, 26, 28) +
    place(poop(), 38, 2, 24) +
    place(pig('ouest', { mood: 'triste' }), 26, 46, 48),
  peter: () =>
    `<path d="M50 2l10 20 22-12-6 24 22 6-20 14 16 18-24-2-2 24-18-16-18 16-2-24-24 2 16-18L2 40l22-6-6-24 22 12z" fill="#f2c230"/>` +
    place(pig('ouest', { mood: 'triste' }), 24, 24, 52),
  truffiere: () =>
    miniGrid(
      (x, y, i) =>
        square(x, y, 26, [1, 2, 4, 5].includes(i) ? '#c99a78' : '#7b4633') +
        (i === 1
          ? label(1, x + 13, y + 21)
          : i === 4
            ? label(2, x + 13, y + 21)
            : i === 6
              ? place(mole(), x + 1, y + 1, 24)
              : i === 2
                ? place(truffle(), x + 2, y + 2, 22)
                : ''),
    ),
  sudokochon: () =>
    miniGrid(
      (x, y, i) =>
        square(x, y, 26, i === 4 ? '#f5afbd' : '#fff4ee') +
        (i === 4
          ? place(pig('ouest'), x + 1, y + 1, 24)
          : label([5, 3, 8, 1, 0, 6, 9, 7, 2][i], x + 13, y + 21)),
    ),
  enclos: () =>
    miniGrid(
      (x, y, i) =>
        square(
          x,
          y,
          26,
          [
            '#f2c230',
            '#f2c230',
            '#7fb98a',
            '#8bb8d8',
            '#8bb8d8',
            '#7fb98a',
            '#8bb8d8',
            '#e58a6a',
            '#e58a6a',
          ][i],
        ) +
        ([1, 3, 8].includes(i)
          ? place(pig(['', 'duroc', '', 'ouest', '', '', '', '', 'gascon'][i]), x + 1, y + 1, 24)
          : ''),
    ),
  veillee: () =>
    miniGrid(
      (x, y, i) =>
        square(x, y, 26, [1, 3, 4, 5, 7].includes(i) ? '#f2c230' : '#3b2a4a') +
        place(
          pig('ouest', { mood: [1, 3, 4, 5, 7].includes(i) ? 'calme' : 'dodo' }),
          x + 3,
          y + 3,
          20,
        ),
    ),
  saute: () =>
    `<circle cx="22" cy="68" r="13" fill="#7b4633" opacity=".35"/><circle cx="80" cy="68" r="13" fill="none" stroke="#7b4633" stroke-width="3" stroke-dasharray="5 4"/><path d="M22 50C30 14 70 14 79 50" fill="none" stroke="#7b4633" stroke-width="4" stroke-dasharray="7 6"/>` +
    place(pig('ouest'), 36, 53, 30) +
    place(pig('tamworth', { mood: 'joie' }), 33, 6, 34),
  glissade: () =>
    `<rect x="6" y="6" width="88" height="88" rx="10" fill="#d3ebf2"/><path d="M14 72h40M14 80h30" stroke="#8bb8d8" stroke-width="4" stroke-linecap="round"/><path d="M78 92c-8 0-12-22 2-24 12-1 14 20 6 24z" fill="#7d8a90"/>` +
    place(pig('ouest', { mood: 'joie' }), 40, 56, 34) +
    place(truffle(), 58, 14, 24),
  bain: () =>
    miniGrid(
      (x, y, i) =>
        `<rect x="${x}" y="${y}" width="29" height="29" fill="${['#7b4633', '#7b4633', '#8bb8d8', '#7b4633', '#7b4633', '#f2c230', '#5f9e6c', '#b8325a', '#fff4ee'][i]}"/>`,
    ) + place(pig('ouest', { mud: true, mood: 'joie' }), 12, 12, 48),
  pelemele: () =>
    `<g>${place(pig('ouest'), 8, 8, 84)}</g><path d="M50 4v92M4 50h92" stroke="#ffd6dc" stroke-width="5"/><rect x="52" y="52" width="46" height="46" fill="#ffd6dc"/>`,
  quatre: () =>
    `<rect x="6" y="6" width="88" height="88" rx="10" fill="#2e6b45"/>` +
    miniGrid(
      (x, y, i) =>
        `<circle cx="${x + 13}" cy="${y + 13}" r="12.500" fill="#1d4a2f"/>` +
        ([2, 4, 6].includes(i)
          ? place(pig('ouest', { mood: 'joie' }), x + 1, y + 1, 24)
          : [3, 7, 8].includes(i)
            ? place(pig('gascon'), x + 1, y + 1, 24)
            : ''),
    ),
  retourne: () =>
    miniGrid(
      (x, y, i) =>
        square(x, y, 26, '#8cc084') +
        ([0, 4, 8, 5].includes(i)
          ? place(pig('ouest', { mud: true }), x + 1, y + 1, 24)
          : [1, 3].includes(i)
            ? place(pig('ouest'), x + 1, y + 1, 24)
            : ''),
    ),
  barrieres: () =>
    `<rect x="6" y="6" width="88" height="88" rx="10" fill="#8cc084"/>` +
    place(pig('ouest', { mood: 'joie' }), 22, 22, 28) +
    `<path d="M18 18h36v36H18zM54 54h30M54 54v30" fill="none" stroke="#6b3d2a" stroke-width="6" stroke-linejoin="round"/>` +
    [18, 54, 84]
      .flatMap(x => [18, 54, 84].map(y => `<circle cx="${x}" cy="${y}" r="5" fill="#35151f"/>`))
      .join(''),
  portraits: () =>
    `<g transform="rotate(-9 32 50)"><rect x="8" y="22" width="44" height="58" rx="6" fill="#fff4ee"/>${place(pig('bayeux'), 12, 30, 36)}</g><g transform="rotate(8 70 50)"><rect x="50" y="22" width="44" height="58" rx="6" fill="#fff4ee"/>${place(pig('bayeux'), 54, 30, 36)}</g>`,
  leuleu: () =>
    place(pig('ouest'), 4, 58, 28) +
    place(pig('ouest'), 28, 58, 28) +
    place(pig('ouest'), 28, 34, 28) +
    place(pig('duroc', { mood: 'joie' }), 46, 24, 36) +
    place(apple(), 76, 6, 20),
  labyrinthe: () =>
    `<rect x="6" y="6" width="88" height="88" rx="10" fill="#f2c230"/><path d="M8 34h34M42 34v30M66 8v52M66 60h-6M24 58v34M44 78h46" stroke="#5f7d2c" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    place(pig('ouest'), 8, 8, 24) +
    place(truffle(), 72, 40, 18),
  refrain: () =>
    place(pig('ouest'), 6, 32, 42) +
    place(pig('gascon', { mood: 'joie' }), 52, 46, 42) +
    `<path d="M58 34V10l24-5v24" stroke="#35151f" stroke-width="5" fill="none"/><ellipse cx="52" cy="35" rx="8" ry="6" fill="#35151f"/><ellipse cx="76" cy="30" rx="8" ry="6" fill="#35151f"/>`,
  renards: () =>
    place(fox(), 18, 12, 64) + `<path d="M4 72c14-10 78-10 92 0v24H4z" fill="#7b4633"/>`,
};
/** Vignette d'un jeu, en SVG. */
export const icon = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${DRAWINGS[id]()}</svg>`;
