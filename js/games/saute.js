import { h, grid } from '../ui.js';
import { pig } from '../pig.js';
export const N = 7, ok = i => { const r = i / N | 0, c = i % N; return (r > 1 && r < 5) || (c > 1 && c < 5); };
export function hops(p, i) { const o = [], r = i / N | 0, c = i % N; for (const [y, x] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const R = r + 2 * y, C = c + 2 * x; if (R < 0 || C < 0 || R >= N || C >= N) continue; const t = R * N + C, m = (r + y) * N + c + x; if (ok(t) && p[i] && p[m] && !p[t]) o.push([t, m]); } return o; }
/** Niveau construit à rebours depuis un cochon seul : il est donc toujours soluble. */
export function make(k, rng) {
  if (k >= 32) return [...Array(49).keys()].map(i => ok(i) && i !== 24);
  for (;;) {
    const p = Array(49).fill(false); p[24] = true; let n = 1;
    while (n < k) { const mv = []; for (let i = 0; i < 49; i++) if (p[i]) { const r = i / N | 0, c = i % N; for (const [y, x] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const R = r + 2 * y, C = c + 2 * x; if (R < 0 || C < 0 || R >= N || C >= N) continue; const a = R * N + C, b = (r + y) * N + c + x; if (ok(a) && !p[a] && !p[b]) mv.push([i, b, a]); } } if (!mv.length) break; const [i, b, a] = rng.pick(mv); p[i] = false; p[b] = p[a] = true; n++; }
    if (n === k) return p;
  }
}
export default {
  id: 'saute', name: 'Saute-cochon', group: 'cogiter', tag: 'À la fin, il n’en restera qu’un.', daily: 1,
  levels: ['7 cochons', '13 cochons', '20 cochons', 'Grande croix'], score: 'cochons',
  rules: ['Un cochon saute par-dessus son voisin et atterrit dans la case libre juste derrière.', 'Le cochon sauté rentre à la ferme.', 'Touche un cochon, puis sa case d’arrivée. Le but : n’en laisser qu’un.'],
  goals: [['Termine avec un seul cochon', r => r.win], ['Réussis les 20 cochons', r => r.win && r.level >= 2], ['Dompte la Grande croix', r => r.win && r.level === 3]],
  mount(root, api) {
    let p = make([7, 13, 20, 32][api.level], api.rng), sel = -1, over = false; const start = [...p], past = [];
    const b = grid(api, { rows: N, cols: N, cls: 'hop', label: 'Croix de cochons', make: (c, i) => { if (!ok(i)) { c.classList.add('void'); c.disabled = true; } }, onTap: tap });
    const count = () => p.filter(Boolean).length;
    function tap(i) {
      if (over) return; const mv = sel >= 0 && hops(p, sel).find(x => x[0] === i);
      if (mv) { past.push([...p]); p[sel] = p[mv[1]] = false; p[i] = true; sel = -1; api.sfx.oink(); }
      else { const l = p[i] ? hops(p, i) : []; sel = l.length && sel !== i ? i : -1; if (l.length === 1 && sel === i) { draw(); return; } }
      draw(); if (!p.some((x, k) => x && hops(p, k).length)) { const n = count(); if (n === 1 || !past.length) over = true; if (n === 1) api.finish({ win: true, score: 1, text: past.length && p[24] ? 'Un seul cochon, pile au centre. La classe.' : 'Un seul cochon, et il a toute la place.' }); else api.toast(`Plus aucun saut, il reste ${n} cochons. Annule ou recommence.`); }
    }
    function draw() { const t = sel >= 0 ? hops(p, sel).map(x => x[0]) : []; b.cells.forEach((c, i) => { if (!ok(i)) return; if (!!c.firstChild !== p[i]) c.innerHTML = p[i] ? pig(api.pig) : ''; c.classList.toggle('sel', i === sel); c.classList.toggle('target', t.includes(i)); c.setAttribute('aria-label', p[i] ? 'Cochon' : t.includes(i) ? 'Arrivée possible' : 'Libre'); }); api.stats({ Restent: count() }); }
    root.append(b.el, h('div.tools', h('button.btn.soft', { type: 'button', onclick: () => { if (past.length && !over) { p = past.pop(); sel = -1; draw(); } } }, 'Annuler'), h('button.btn.soft', { type: 'button', onclick: () => { if (over) return; p = [...start]; past.length = 0; sel = -1; draw(); } }, 'Reprendre au début'))); draw();
  },
};
