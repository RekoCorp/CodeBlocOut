import truffiere from './truffiere.js'; import sudokochon from './sudokochon.js'; import enclos from './enclos.js'; import veillee from './veillee.js'; import saute from './saute.js'; import glissade from './glissade.js'; import bain from './bain.js'; import pelemele from './pelemele.js';
import peter from './peter.js';
import alerte from './alerte.js';
import quatre from './quatre.js'; import retourne from './retourne.js'; import barrieres from './barrieres.js'; import portraits from './portraits.js'; import leuleu from './leuleu.js'; import labyrinthe from './labyrinthe.js'; import refrain from './refrain.js'; import renards from './renards.js';
export const GAMES = [peter, truffiere, sudokochon, enclos, veillee, saute, glissade, bain, pelemele, quatre, retourne, barrieres, alerte, portraits, leuleu, labyrinthe, refrain, renards];
export const GROUPS = { cogiter: 'Pour cogiter', duel: 'Pour se mesurer', vif: 'Pour se dégourdir' };
export const PAY = [10, 20, 30];
export const better = (g, a, b) => b == null || (g.score === 'points' ? a > b : a < b);
