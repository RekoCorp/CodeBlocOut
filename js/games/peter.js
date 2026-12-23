import { grid } from '../ui.js';
import { pig } from '../pig.js';
import { boomAt, shake } from '../fx.js';
export const FULL = 4;
/** Souffle : dans chaque direction, la première case occupée encaisse. */
export function rays(g, w, i) { const o = [], R = i / w | 0, C = i % w, H = g.length / w; for (const [y, x] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { let r = R + y, c = C + x; while (r >= 0 && c >= 0 && r < H && c < w) { if (g[r * w + c]) { o.push(r * w + c); break; } r += y; c += x; } } return o; }
/** Nourrit une case et renvoie les vagues d'explosions successives. */
export function feed(g, w, i) { g = [...g]; const waves = []; g[i]++; let hot = g[i] >= FULL ? [i] : []; while (hot.length) { waves.push(hot); for (const k of hot) g[k] = 0; const hit = new Set(); for (const k of hot) for (const j of rays(g, w, k)) { g[j]++; if (g[j] >= FULL) hit.add(j); } hot = [...hit]; } return { g, waves }; }
export function par(g, w) { let n = 0; while (g.some(Boolean)) { let b; g.forEach((v, i) => { if (!v) return; const x = feed(g, w, i), s = x.waves.flat().length * 100 + v; if (!b || s > b.s) b = { s, g: x.g }; }); g = b.g; n++; } return n; }
export const make = (w, H, holes, rng) => { const out = new Set(rng.shuffle([...Array(w * H).keys()]).slice(0, holes)); return Array.from({ length: w * H }, (_, i) => out.has(i) ? 0 : 1 + rng.int(3)); };
export default {
  id: 'peter', name: 'Ça va péter', group: 'cogiter', tag: 'Des haricots, des cochons, et la physique.', daily: 1, levels: ['Apéro', 'Cassoulet', 'Banquet'], score: 'coups',
  rules: ['Touche un cochon pour lui donner un haricot. Au quatrième, il explose.', 'Chaque explosion envoie un haricot dans les quatre directions, au premier cochon rencontré.', 'Fais tout sauter avant de vider ta réserve. Aucun cochon n’est blessé : ils atterrissent dans la paille.'],
  goals: [['Fais sauter l’Apéro', r => r.win], ['Fais sauter le Cassoulet avec 2 haricots de reste', r => r.win && r.level >= 1 && r.left >= 2], ['Déclenche 8 explosions d’un seul haricot', r => r.win && r.chain >= 8]],
  mount(root, api) {
    const w = [4, 5, 6][api.level]; let g = make(w, w, [2, 4, 6][api.level], api.rng), m = 0, chain = 0, busy = false, over = false; const max = par(g, w) + [3, 3, 2][api.level], old = [];
    const b = grid(api, { rows: w, cols: w, cls: 'beans', label: 'Cochons à nourrir', onTap: i => { if (busy || over || !g[i]) return; m++; api.sfx.tap(); const r = feed(g, w, i); let cur = [...g]; cur[i]++; draw(cur); if (!r.waves.length) { g = r.g; return after(); } busy = true; chain = Math.max(chain, r.waves.flat().length); wave(cur, r, 0); } });
    function wave(cur, r, k) { api.after(k ? 190 : 90, () => { if (k === r.waves.length) { busy = false; g = r.g; draw(g); return after(); } cur = [...cur]; const hot = r.waves[k]; for (const x of hot) { cur[x] = 0; boomAt(b.cells[x], 5, ['face', 'star', 'chili']); } for (const x of hot) for (const j of rays(cur, w, x)) cur[j]++; api.sfx.boom(); shake(); draw(cur); wave(cur, r, k + 1); }); }
    function after() { const left = max - m, win = !g.some(Boolean); if (win || !left) { over = true; const n = g.filter(Boolean).length; api.finish({ win, score: m, left, chain, text: win ? `Plus rien debout. Plus belle réaction : ${chain} explosion${chain > 1 ? 's' : ''} à la chaîne.` : `Plus de haricots. ${n} cochon${n > 1 ? 's digèrent' : ' digère'} en paix.` }, 500); } }
    function draw(a) { a.forEach((v, i) => { v = Math.min(v, FULL); if (old[i] === v) return; old[i] = v; const c = b.cells[i]; c.className = 'cell b' + v; c.innerHTML = v ? pig('ouest', { mood: v > 2 ? 'triste' : v === 2 ? 'calme' : 'joie' }) + `<b>${v}</b>` : ''; c.setAttribute('aria-label', v ? `Cochon, ${v} haricot${v > 1 ? 's' : ''}` : 'Vide'); }); api.stats({ Haricots: max - m, Cochons: a.filter(Boolean).length }); }
    draw(g); root.append(b.el);
  },
};
