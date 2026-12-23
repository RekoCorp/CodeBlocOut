import { h, steer, DIRS } from '../ui.js';
import { pig, truffle } from '../pig.js';
export function slide(rock, n, i, d) { const [y, x] = DIRS[d]; let r = i / n | 0, c = i % n; while (r + y >= 0 && r + y < n && c + x >= 0 && c + x < n && !rock.has((r + y) * n + c + x)) { r += y; c += x; } return r * n + c; }
export function dists(rock, n, s) { const d = new Map([[s, 0]]), q = [s]; for (const i of q) for (const k in DIRS) { const j = slide(rock, n, i, k); if (!d.has(j)) { d.set(j, d.get(i) + 1); q.push(j); } } return d; }
export function make(n, rocks, want, rng) {
  let best; for (let t = 0; t < 600; t++) { const all = rng.shuffle([...Array(n * n).keys()]), rock = new Set(all.slice(1, rocks + 1)), start = all[0]; for (const [goal, par] of dists(rock, n, start)) if (!best || par > best.par) best = { rock, start, goal, par }; if (best.par >= want) break; } return best;
}
export default {
  id: 'glissade', name: 'Glissade', group: 'cogiter', tag: 'Mare gelée. Freins non fournis.', daily: 1,
  levels: ['Flaque', 'Mare', 'Étang'], score: 'coups',
  rules: ['Le cochon glisse tout droit jusqu’au premier obstacle.', 'Il doit s’arrêter pile sur la truffe : passer dessus ne compte pas.', 'Glisse le doigt, ou utilise les flèches. L’objectif est le plus court chemin.'],
  goals: [['Attrape une truffe', r => r.win], ['Trouve le plus court chemin sur la Mare', r => r.level >= 1 && r.score === r.par], ['Trouve le plus court chemin sur l’Étang', r => r.level === 2 && r.score === r.par]],
  mount(root, api) {
    const n = [7, 8, 10][api.level], lv = make(n, [9, 11, 17][api.level], [5, 7, 10][api.level], api.rng); let at = lv.start, m = 0, over = false;
    const cell = (i, cls, svg) => h('div.' + cls, { svg, style: `left:${i % n * 100 / n}%;top:${(i / n | 0) * 100 / n}%;width:${100 / n}%;height:${100 / n}%` });
    const p = cell(at, 'sprite', pig(api.pig)), stage = h('div.stage.ice', { tabindex: 0, role: 'application', 'aria-label': 'Mare gelée', style: `--n:${n}` }, [...lv.rock].map(i => cell(i, 'rock')), cell(lv.goal, 'goal', truffle()), p);
    const pad = steer(api, stage, d => { if (over) return; const j = slide(lv.rock, n, at, d); if (j === at) return; at = j; m++; p.style.left = at % n * 100 / n + '%'; p.style.top = (at / n | 0) * 100 / n + '%'; api.sfx.tap(); stat(); if (at === lv.goal) { over = true; api.finish({ win: true, score: m, par: lv.par, text: m === lv.par ? 'Le plus court chemin. Chapeau.' : `Truffe attrapée. On peut le faire en ${lv.par} coups.` }, 500); } });
    const stat = () => api.stats({ Coups: m, Objectif: lv.par }); stat();
    root.append(stage, h('div.tools', h('button.btn.soft', { type: 'button', onclick: () => { if (over) return; at = lv.start; m = 0; p.style.left = at % n * 100 / n + '%'; p.style.top = (at / n | 0) * 100 / n + '%'; stat(); } }, 'Reprendre au début')), pad);
  },
};
