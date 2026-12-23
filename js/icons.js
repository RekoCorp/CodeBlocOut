// Vignettes des jeux : chacune montre une vraie situation de jeu.
import { poop, pig, truffle, mole, fox, apple } from './pig.js';
const at = (s, x, y, w) => s.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w}" `);
const box = (x, y, w, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="4" fill="${f}" ${o}/>`;
const txt = (t, x, y, s = 22, f = '#35151f') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-weight="800" font-family="Bricolage,sans-serif">${t}</text>`;
const g3 = f => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => f(8 + i % 3 * 29, 8 + (i / 3 | 0) * 29, i)).join('');
const D = {
  alerte: () => `<rect x="4" y="4" width="92" height="92" rx="10" fill="#8fa9b8"/><path d="M4 78h92v8a10 10 0 01-10 10H14A10 10 0 014 86z" fill="#5f9e6c"/>` + at(poop(), 6, 10, 30) + at(poop(), 64, 26, 28) + at(poop(), 38, 2, 24) + at(pig('ouest', { mood: 'triste' }), 26, 46, 48),
  peter: () => `<path d="M50 2l10 20 22-12-6 24 22 6-20 14 16 18-24-2-2 24-18-16-18 16-2-24-24 2 16-18L2 40l22-6-6-24 22 12z" fill="#f2c230"/>` + at(pig('ouest', { mood: 'triste' }), 24, 24, 52),
  truffiere: () => g3((x, y, i) => box(x, y, 26, [1, 2, 4, 5].includes(i) ? '#c99a78' : '#7b4633') + (i === 1 ? txt(1, x + 13, y + 21) : i === 4 ? txt(2, x + 13, y + 21) : i === 6 ? at(mole(), x + 1, y + 1, 24) : i === 2 ? at(truffle(), x + 2, y + 2, 22) : '')),
  sudokochon: () => g3((x, y, i) => box(x, y, 26, i === 4 ? '#f5afbd' : '#fff4ee') + (i === 4 ? at(pig('ouest'), x + 1, y + 1, 24) : txt([5, 3, 8, 1, 0, 6, 9, 7, 2][i], x + 13, y + 21))),
  enclos: () => g3((x, y, i) => box(x, y, 26, ['#f2c230', '#f2c230', '#7fb98a', '#8bb8d8', '#8bb8d8', '#7fb98a', '#8bb8d8', '#e58a6a', '#e58a6a'][i]) + ([1, 3, 8].includes(i) ? at(pig(['', 'duroc', '', 'ouest', '', '', '', '', 'gascon'][i]), x + 1, y + 1, 24) : '')),
  veillee: () => g3((x, y, i) => box(x, y, 26, [1, 3, 4, 5, 7].includes(i) ? '#f2c230' : '#3b2a4a') + at(pig('ouest', { mood: [1, 3, 4, 5, 7].includes(i) ? 'calme' : 'dodo' }), x + 3, y + 3, 20)),
  saute: () => `<circle cx="22" cy="68" r="13" fill="#7b4633" opacity=".35"/><circle cx="80" cy="68" r="13" fill="none" stroke="#7b4633" stroke-width="3" stroke-dasharray="5 4"/><path d="M22 50C30 14 70 14 79 50" fill="none" stroke="#7b4633" stroke-width="4" stroke-dasharray="7 6"/>` + at(pig('ouest'), 36, 53, 30) + at(pig('tamworth', { mood: 'joie' }), 33, 6, 34),
  glissade: () => `<rect x="6" y="6" width="88" height="88" rx="10" fill="#d3ebf2"/><path d="M14 72h40M14 80h30" stroke="#8bb8d8" stroke-width="4" stroke-linecap="round"/><path d="M78 92c-8 0-12-22 2-24 12-1 14 20 6 24z" fill="#7d8a90"/>` + at(pig('ouest', { mood: 'joie' }), 40, 56, 34) + at(truffle(), 58, 14, 24),
  bain: () => g3((x, y, i) => `<rect x="${x}" y="${y}" width="29" height="29" fill="${['#7b4633', '#7b4633', '#8bb8d8', '#7b4633', '#7b4633', '#f2c230', '#5f9e6c', '#b8325a', '#fff4ee'][i]}"/>`) + at(pig('ouest', { mud: true, mood: 'joie' }), 12, 12, 48),
  pelemele: () => `<g>${at(pig('ouest'), 8, 8, 84)}</g><path d="M50 4v92M4 50h92" stroke="#ffd6dc" stroke-width="5"/><rect x="52" y="52" width="46" height="46" fill="#ffd6dc"/>`,
  quatre: () => `<rect x="6" y="6" width="88" height="88" rx="10" fill="#2e6b45"/>` + g3((x, y, i) => `<circle cx="${x + 13}" cy="${y + 13}" r="12.500" fill="#1d4a2f"/>` + ([2, 4, 6].includes(i) ? at(pig('ouest', { mood: 'joie' }), x + 1, y + 1, 24) : [3, 7, 8].includes(i) ? at(pig('gascon'), x + 1, y + 1, 24) : '')),
  retourne: () => g3((x, y, i) => box(x, y, 26, '#8cc084') + ([0, 4, 8, 5].includes(i) ? at(pig('ouest', { mud: true }), x + 1, y + 1, 24) : [1, 3].includes(i) ? at(pig('ouest'), x + 1, y + 1, 24) : '')),
  barrieres: () => `<rect x="6" y="6" width="88" height="88" rx="10" fill="#8cc084"/>` + at(pig('ouest', { mood: 'joie' }), 22, 22, 28) + `<path d="M18 18h36v36H18zM54 54h30M54 54v30" fill="none" stroke="#6b3d2a" stroke-width="6" stroke-linejoin="round"/>` + [18, 54, 84].flatMap(x => [18, 54, 84].map(y => `<circle cx="${x}" cy="${y}" r="5" fill="#35151f"/>`)).join(''),
  portraits: () => `<g transform="rotate(-9 32 50)"><rect x="8" y="22" width="44" height="58" rx="6" fill="#fff4ee"/>${at(pig('bayeux'), 12, 30, 36)}</g><g transform="rotate(8 70 50)"><rect x="50" y="22" width="44" height="58" rx="6" fill="#fff4ee"/>${at(pig('bayeux'), 54, 30, 36)}</g>`,
  leuleu: () => at(pig('ouest'), 4, 58, 28) + at(pig('ouest'), 28, 58, 28) + at(pig('ouest'), 28, 34, 28) + at(pig('duroc', { mood: 'joie' }), 46, 24, 36) + at(apple(), 76, 6, 20),
  labyrinthe: () => `<rect x="6" y="6" width="88" height="88" rx="10" fill="#f2c230"/><path d="M8 34h34M42 34v30M66 8v52M66 60h-6M24 58v34M44 78h46" stroke="#5f7d2c" stroke-width="7" stroke-linecap="round" fill="none"/>` + at(pig('ouest'), 8, 8, 24) + at(truffle(), 72, 40, 18),
  refrain: () => at(pig('ouest'), 6, 32, 42) + at(pig('gascon', { mood: 'joie' }), 52, 46, 42) + `<path d="M58 34V10l24-5v24" stroke="#35151f" stroke-width="5" fill="none"/><ellipse cx="52" cy="35" rx="8" ry="6" fill="#35151f"/><ellipse cx="76" cy="30" rx="8" ry="6" fill="#35151f"/>`,
  renards: () => at(fox(), 18, 12, 64) + `<path d="M4 72c14-10 78-10 92 0v24H4z" fill="#7b4633"/>`,
};
export const icon = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${D[id]()}</svg>`;
