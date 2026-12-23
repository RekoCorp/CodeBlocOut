import { h, grid } from '../ui.js';
import { pig } from '../pig.js';
export const cross = (i, n) => [i, ...(i >= n ? [i - n] : []), ...(i < n * n - n ? [i + n] : []), ...(i % n ? [i - 1] : []), ...(i % n < n - 1 ? [i + 1] : [])];
export function make(n, k, rng) { let on; do { on = Array(n * n).fill(false); for (const i of rng.shuffle([...on.keys()]).slice(0, k)) for (const j of cross(i, n)) on[j] = !on[j]; } while (!on.some(Boolean)); return on; }
export default {
  id: 'veillee', name: 'Extinction des feux', group: 'cogiter', tag: 'Éteins l’étable pour que tout le monde dorme.', daily: 1,
  levels: ['4 × 4', '5 × 5', '6 × 6'], score: 'coups',
  rules: ['Toucher une loge inverse sa lanterne et celles des loges voisines (haut, bas, gauche, droite).', 'Éteins toutes les lanternes.', 'L’objectif affiché est toujours atteignable.'],
  goals: [['Endors une étable 4 × 4', r => r.win], ['Atteins l’objectif en 5 × 5 ou plus', r => r.win && r.level >= 1 && r.score <= r.par], ['Endors une étable 6 × 6', r => r.win && r.level === 2]],
  mount(root, api) {
    const n = 4 + api.level, par = [5, 7, 10][api.level], on = make(n, par, api.rng), start = [...on]; let m = 0, over = false;
    const b = grid(api, { rows: n, cols: n, cls: 'barn', label: 'Loges de l’étable', onTap: i => { if (over) return; for (const j of cross(i, n)) on[j] = !on[j]; m++; api.sfx.tap(); draw(cross(i, n)); if (!on.some(Boolean)) { over = true; api.finish({ win: true, score: m, par, text: m <= par ? 'Objectif tenu. Ça ronfle déjà.' : `Tout le monde dort. L’objectif était de ${par} coups.` }); } } });
    function draw(list = on.keys()) { for (const j of list) { b.cells[j].innerHTML = pig('ouest', { mood: on[j] ? 'calme' : 'dodo' }); b.cells[j].classList.toggle('lit', on[j]); b.cells[j].setAttribute('aria-label', `Loge ${j + 1}, ${on[j] ? 'allumée' : 'éteinte'}`); } api.stats({ Coups: m, Objectif: par }); }
    root.append(b.el, h('div.tools', h('button.btn.soft', { type: 'button', onclick: () => { if (over) return; start.forEach((v, i) => { on[i] = v; }); m = 0; draw(); } }, 'Reprendre au début'))); draw();
  },
};
