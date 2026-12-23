import { h, grid } from '../ui.js';
import { pig, BREEDS } from '../pig.js';
export default {
  id: 'portraits', name: 'Portraits de famille', group: 'vif', tag: 'Retrouve les cochons qui vont par deux.', daily: 1,
  levels: ['6 paires', '8 paires', '12 paires'], score: 'coups',
  rules: ['Retourne deux portraits par coup.', 'Deux cochons de la même race restent visibles.', 'Moins tu fais de coups, meilleur est ton record.'],
  goals: [['Réunis 6 paires', r => r.win], ['Réunis 8 paires en 16 coups ou moins', r => r.level === 1 && r.score <= 16], ['Réunis 12 paires en 28 coups ou moins', r => r.level === 2 && r.score <= 28]],
  mount(root, api) {
    const [rows, cols] = [[4, 3], [4, 4], [6, 4]][api.level], n = rows * cols / 2, d = api.rng.shuffle(api.rng.shuffle(BREEDS).slice(0, n).flatMap(b => [b, b])), seen = new Set(); let up = [], m = 0, t;
    const show = (i, on) => { const c = b.cells[i]; c.classList.toggle('up', on); c.innerHTML = on ? pig(d[i]) : '<span class="back"></span>'; if (on) c.append(h('small', d[i].name)); c.setAttribute('aria-label', on ? d[i].name : `Portrait ${i + 1}, caché`); };
    const hide = () => { up.forEach(i => show(i, false)); up = []; };
    const b = grid(api, { rows, cols, cls: 'cards', label: 'Portraits', onTap: i => {
      if (seen.has(i) || (up.length === 1 && up[0] === i)) return; if (up.length === 2) { clearTimeout(t); hide(); } show(i, true); up.push(i); api.sfx.tap(); if (up.length < 2) return; m++;
      if (d[up[0]] === d[up[1]]) { up.forEach(k => { seen.add(k); b.cells[k].classList.add('ok'); }); up = []; api.sfx.good(); if (seen.size === d.length) api.finish({ win: true, score: m, text: 'La photo de famille est au complet.' }, 600); } else t = api.after(950, hide); stat();
    } });
    const stat = () => api.stats({ Coups: m, Paires: `${seen.size / 2}/${n}` }); d.forEach((_, i) => show(i, false)); stat(); root.append(b.el);
  },
};
