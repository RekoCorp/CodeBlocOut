import { grid } from '../ui.js';
import { pig } from '../pig.js';
export const flips = (b, i, p) => { if (b[i]) return []; const o = [], r = i / 8 | 0, c = i % 8; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (x || y) { const l = []; let R = r + y, C = c + x; while (R >= 0 && R < 8 && C >= 0 && C < 8 && b[R * 8 + C] === 3 - p) { l.push(R * 8 + C); R += y; C += x; } if (l.length && R >= 0 && R < 8 && C >= 0 && C < 8 && b[R * 8 + C] === p) o.push(...l); } return o; };
export const moves = (b, p) => b.flatMap((v, i) => !v && flips(b, i, p).length ? [i] : []);
export const put = (b, i, p) => { const n = [...b]; for (const k of flips(b, i, p)) n[k] = p; n[i] = p; return n; };
export const first = () => { const b = Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; return b; };
const Q = [100, -20, 10, 5, -20, -50, -2, -2, 10, -2, 1, 1, 5, -2, 1, 0], P = Array.from({ length: 64 }, (_, i) => { let r = i / 8 | 0, c = i % 8; if (r > 3) r = 7 - r; if (c > 3) c = 7 - c; return Q[r * 4 + c]; });
const count = (b, p) => b.filter(x => x === p).length;
function search(b, p, d, al, be, passed) {
  const m = moves(b, p); if (!m.length) return passed ? 1e3 * (count(b, p) - count(b, 3 - p)) : -search(b, 3 - p, d, -be, -al, true);
  if (d <= 0) { let s = 0; for (let i = 0; i < 64; i++) if (b[i]) s += b[i] === p ? P[i] : -P[i]; return s + 4 * (m.length - moves(b, 3 - p).length); }
  for (const i of m) { const v = -search(put(b, i, p), 3 - p, d - 1, -be, -al, false); if (v > al) al = v; if (al >= be) break; } return al;
}
export function think(b, p, lv, rng) { const m = moves(b, p); if (!lv) return rng.pick(m); let best = -Infinity, out = m[0]; for (const i of rng.shuffle(m)) { const v = -search(put(b, i, p), 3 - p, lv === 1 ? 1 : 3, -1e9, 1e9, false); if (v > best) { best = v; out = i; } } return out; }
export default {
  id: 'retourne', name: 'Propre ou sale', group: 'duel', tag: 'Salis les cochons d’en face avant d’être lavé.', levels: ['Porcelet', 'Cochon', 'Sanglier', 'À deux'], duo: 3,
  rules: ['Tu joues les cochons boueux. Encadre une file de cochons propres : ils deviennent boueux à leur tour.', 'Chaque coup doit en retourner au moins un. Sinon, on passe.', 'À la fin, le camp le plus nombreux gagne. Les coins ne se retournent jamais.'],
  goals: [['Bats le Porcelet', r => r.win], ['Bats le Cochon', r => r.win && r.level >= 1], ['Bats le Sanglier', r => r.win && r.level === 2]],
  mount(root, api) {
    let b = first(), turn = 1, over = false, lock = false, old = []; const duo = api.level === 3;
    const g = grid(api, { rows: 8, cols: 8, cls: 'flip', label: 'Pré', onTap: i => { if (!lock && !over && flips(b, i, turn).length) play(i); else if (!lock && !over && !b[i]) api.buzz(20); } });
    function play(i) { b = put(b, i, turn); api.sfx.tap(); next(); }
    function next() {
      turn = 3 - turn; if (!moves(b, turn).length) { turn = 3 - turn; if (!moves(b, turn).length) return end(); api.toast(duo ? 'Aucun coup possible : le tour passe.' : turn === 1 ? 'Il ne peut pas jouer, encore à toi.' : 'Tu ne peux pas jouer, il continue.'); }
      draw(); if (!duo && turn === 2) { lock = true; api.after(550, () => { lock = false; play(think(b, 2, api.level, api.rng)); }); }
    }
    function end() { over = true; draw(); const a = count(b, 1), c = count(b, 2), win = a === c ? null : a > c; api.finish({ win, duo, title: duo && win !== null ? `Les ${win ? 'boueux' : 'propres'} gagnent` : '', text: `${a} boueux contre ${c} propres.` }, 700); }
    function draw() { const m = over || (!duo && turn === 2) ? [] : moves(b, turn); g.cells.forEach((c, i) => { if (b[i] !== old[i]) { c.innerHTML = b[i] ? pig('ouest', { mud: b[i] === 1 }) : ''; c.classList.toggle('mud', b[i] === 1); c.classList.toggle('neat', b[i] === 2); } c.classList.toggle('target', m.includes(i)); c.setAttribute('aria-label', `${'ABCDEFGH'[i % 8]}${(i / 8 | 0) + 1} ${['vide', 'boueux', 'propre'][b[i]]}`); }); old = b; api.stats({ Boueux: count(b, 1), Propres: count(b, 2), Tour: turn === 1 ? 'Boueux' : 'Propres' }); }
    draw(); root.append(g.el);
  },
};
