import { h } from '../ui.js';
export const zone = (g, n) => { const c = g[0], s = new Set([0]), q = [0]; while (q.length) { const i = q.pop(), x = i % n; for (const j of [i - n, i + n, x ? i - 1 : -1, x < n - 1 ? i + 1 : -1]) if (j >= 0 && j < n * n && g[j] === c && !s.has(j)) { s.add(j); q.push(j); } } return s; };
export const pour = (g, n, k) => { const z = zone(g, n); return g.map((v, i) => z.has(i) ? k : v); };
export function budget(g, n) { let m = 0; while (zone(g, n).size < n * n) { let b; for (let k = 0; k < 6; k++) if (k !== g[0]) { const x = pour(g, n, k), s = zone(x, n).size; if (!b || s > b.s) b = { s, x }; } g = b.x; m++; } return m; }
const NAMES = ['Boue', 'Trèfle', 'Betterave', 'Paille', 'Mare', 'Lait'], MARK = ['●', '▲', '■', '◆', '≈', '+'];
export default {
  id: 'bain', name: 'Bain de boue', group: 'cogiter', tag: 'Une seule couleur doit rester.', daily: 1,
  levels: ['Bassine', 'Baignoire', 'Marécage'], score: 'coups',
  rules: ['La flaque part du coin en haut à gauche.', 'Choisis une couleur : la flaque la prend et avale les cases voisines de cette teinte.', 'Recouvre tout avant d’épuiser tes seaux.'],
  goals: [['Recouvre une Bassine', r => r.win], ['Recouvre une Baignoire avec 2 seaux d’avance', r => r.win && r.level >= 1 && r.left >= 2], ['Recouvre un Marécage', r => r.win && r.level === 2]],
  mount(root, api) {
    const n = [9, 12, 15][api.level]; let g = Array.from({ length: n * n }, () => api.rng.int(6)), m = 0, over = false; const max = budget(g, n) + [3, 2, 1][api.level];
    const cells = g.map(() => h('i')), board = h('div.flood', { style: `--c:${n};--r:${n}`, role: 'img', 'aria-label': 'Bassin' }, cells);
    const btn = NAMES.map((t, k) => h('button.paint.f' + k, { type: 'button', 'aria-label': t, title: t, onclick: () => go(k) }, MARK[k]));
    function go(k) { if (over || k === g[0]) return; g = pour(g, n, k); m++; api.sfx.tap(); draw(); const s = zone(g, n).size; if (s === n * n || m >= max) { over = true; const win = s === n * n; api.finish({ win, score: m, left: max - m, text: win ? 'Une seule couleur, un seul bonheur.' : `Plus de seaux. Il restait ${n * n - s} cases.` }, 400); } }
    function draw() { cells.forEach((c, i) => { c.className = 'f' + g[i]; c.textContent = MARK[g[i]]; }); btn.forEach((b, k) => { b.disabled = k === g[0]; }); api.stats({ Seaux: max - m }); }
    api.on(window, 'keydown', e => { if (/^[1-6]$/.test(e.key) && !document.querySelector('dialog[open]')) go(e.key - 1); });
    draw(); root.append(board, h('div.keys.six', btn));
  },
};
