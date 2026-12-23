import { h, steer, DIRS } from '../ui.js';
import { pig, truffle } from '../pig.js';
const BIT = { haut: 1, droite: 2, bas: 4, gauche: 8 }, OPP = { haut: 'bas', bas: 'haut', gauche: 'droite', droite: 'gauche' };
export const go = (i, d, n) => { const r = (i / n | 0) + DIRS[d][0], c = i % n + DIRS[d][1]; return r < 0 || c < 0 || r >= n || c >= n ? -1 : r * n + c; };
/** Masque des passages ouverts de chaque case (labyrinthe parfait : un seul chemin). */
export function make(n, rng) { const m = Array(n * n).fill(0), s = [0], seen = new Set(s); while (s.length) { const i = s.at(-1), o = Object.keys(DIRS).filter(d => { const j = go(i, d, n); return j >= 0 && !seen.has(j); }); if (!o.length) { s.pop(); continue; } const d = rng.pick(o), j = go(i, d, n); m[i] |= BIT[d]; m[j] |= BIT[OPP[d]]; seen.add(j); s.push(j); } return m; }
export default {
  id: 'labyrinthe', name: 'Champ de maïs', group: 'vif', tag: 'Il y a une truffe à la sortie. Paraît-il.', daily: 1, levels: ['Petit champ', 'Grand champ', 'De nuit'], score: 'temps',
  rules: ['Rejoins la truffe en bas à droite.', 'Flèches ou glissé du doigt : le cochon file jusqu’au prochain croisement.', 'De nuit, ta lanterne n’éclaire que tes environs.'],
  goals: [['Sors du Petit champ', r => r.win], ['Sors du Grand champ en moins d’une minute', r => r.level === 1 && r.score < 60], ['Sors du champ de nuit', r => r.level === 2]],
  mount(root, api) {
    const n = [9, 14, 13][api.level], m = make(n, api.rng), S = 10; let at = 0, over = false, walls = '';
    m.forEach((v, i) => { const x = i % n * S, y = (i / n | 0) * S; if (!(v & 2) && i % n < n - 1) walls += `M${x + S} ${y}v${S}`; if (!(v & 4) && i < n * n - n) walls += `M${x} ${y + S}h${S}`; });
    const p = h('div.sprite', { svg: pig(api.pig), style: `left:0;top:0;width:${100 / n}%;height:${100 / n}%` }), stage = h('div.stage.maze', { tabindex: 0, role: 'application', 'aria-label': 'Champ de maïs' });
    stage.innerHTML = `<svg viewBox="0 0 ${n * S} ${n * S}"><path d="${walls}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`; stage.append(h('div.goal', { svg: truffle(), style: `right:0;bottom:0;width:${100 / n}%;height:${100 / n}%` }), p); const dark = api.level === 2 && h('div.dark'); if (dark) stage.append(dark);
    const draw = () => { const x = at % n, y = at / n | 0; p.style.left = x * 100 / n + '%'; p.style.top = y * 100 / n + '%'; if (dark) { dark.style.setProperty('--x', (x + .5) * 100 / n + '%'); dark.style.setProperty('--y', (y + .5) * 100 / n + '%'); } };
    const pad = steer(api, stage, d => { if (over) return; api.clock.start(); let k = 0; while (m[at] & BIT[d]) { at = go(at, d, n); k++; const side = Object.keys(BIT).filter(x => x !== d && x !== OPP[d] && m[at] & BIT[x]); if (side.length || at === n * n - 1) break; } if (k) { api.sfx.tap(); draw(); } if (at === n * n - 1) { over = true; api.clock.stop(); api.finish({ win: true, score: api.clock.value, text: 'La truffe existait vraiment.' }, 400); } });
    draw(); api.stats({}); root.append(stage, pad);
  },
};
