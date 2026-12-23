import { h } from '../ui.js';
import { pig } from '../pig.js';
export const W = 7, H = 6;
export const LINES = (() => { const o = []; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(k => [r + k * y, c + k * x]); if (l.every(([a, b]) => a >= 0 && a < H && b >= 0 && b < W)) o.push(l.map(([a, b]) => a * W + b)); } return o; })();
export const drop = (b, c) => { for (let r = H - 1; r >= 0; r--) if (!b[r * W + c]) return r * W + c; return -1; };
export const won = (b, p) => LINES.find(l => l.every(i => b[i] === p));
function value(b, p) { let s = 0; for (const l of LINES) { let a = 0, o = 0; for (const i of l) b[i] === p ? a++ : b[i] && o++; if (!o) s += [0, 1, 5, 25][a]; else if (!a) s -= [0, 1, 5, 25][o]; } return s; }
function search(b, p, d, al, be) {
  if (won(b, 3 - p)) return -1e4 - d; if (!d) return value(b, p); let any = false;
  for (const c of [3, 2, 4, 1, 5, 0, 6]) { const i = drop(b, c); if (i < 0) continue; any = true; b[i] = p; const v = -search(b, 3 - p, d - 1, -be, -al); b[i] = 0; if (v > al) al = v; if (al >= be) break; } return any ? al : 0;
}
export function think(b, p, depth, rng) { let best = -Infinity, out = []; for (const c of [3, 2, 4, 1, 5, 0, 6]) { const i = drop(b, c); if (i < 0) continue; b[i] = p; const v = -search(b, 3 - p, depth - 1, -1e9, 1e9); b[i] = 0; if (v > best) { best = v; out = [c]; } else if (v === best) out.push(c); } return rng.pick(out); }
export default {
  id: 'quatre', name: 'Quatre groins', group: 'duel', tag: 'Empile, aligne, fanfaronne.', levels: ['Porcelet', 'Cochon', 'Sanglier', 'À deux'], duo: 3,
  rules: ['Chacun son tour, on lâche un cochon dans une colonne.', 'Le premier qui en aligne quatre gagne : en ligne, en colonne ou en diagonale.', 'Au clavier : touches 1 à 7.'],
  goals: [['Bats le Porcelet', r => r.win], ['Bats le Cochon', r => r.win && r.level >= 1], ['Bats le Sanglier', r => r.win && r.level === 2]],
  mount(root, api) {
    const b = Array(W * H).fill(0), duo = api.level === 3, who = ['', api.pig.startsWith('gascon') ? 'ouest' : api.pig, 'gascon']; let turn = 1, over = false, lock = false, n = 0;
    const cells = b.map(() => h('span.slot')), cols = Array.from({ length: W }, (_, c) => h('button.col', { type: 'button', 'aria-label': `Colonne ${c + 1}`, onclick: () => { if (!lock) play(c); } }));
    const board = h('div.four', h('div.slots', cells), h('div.cols', cols));
    const say = () => api.stats({ Tour: duo ? (turn === 1 ? 'Joueur 1' : 'Joueur 2') : turn === 1 ? 'À toi' : 'Il réfléchit' });
    function play(c) {
      const i = drop(b, c); if (over || i < 0) return; b[i] = turn; n++; cells[i].innerHTML = pig(who[turn]); cells[i].classList.add('p' + turn, 'fall'); cells[i].style.setProperty('--h', (i / W | 0) + 1); api.sfx.tap();
      const l = won(b, turn); if (l || n === W * H) { over = true; l?.forEach(k => cells[k].classList.add('win')); const win = l ? turn === 1 : null; return api.finish({ win, duo, title: duo && l ? `Joueur ${turn} gagne` : '', text: !l ? 'Grille pleine, égalité.' : duo ? 'La revanche est à un bouton d’ici.' : win ? 'Quatre groins alignés. Il boude.' : 'Il en a aligné quatre avant toi.' }, 1100); }
      turn = 3 - turn; say(); if (!duo && turn === 2) { lock = true; api.after(420, () => { lock = false; play(think(b, 2, [1, 4, 6][api.level], api.rng)); }); }
    }
    api.on(window, 'keydown', e => { if (/^[1-7]$/.test(e.key) && !lock && !document.querySelector('dialog[open]')) play(e.key - 1); }); say(); root.append(board);
  },
};
