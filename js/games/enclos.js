import { h, grid } from '../ui.js';
import { pig } from '../pig.js';
/** Solutions (max `lim`) : un cochon par ligne, colonne et enclos, jamais collés. */
export function solve(reg, n, lim = 2) {
  const out = [], pos = [];
  (function go(r, cols, regs) {
    if (r === n) { out.push([...pos]); return; }
    for (let c = 0; c < n && out.length < lim; c++) { const k = reg[r * n + c]; if (cols >> c & 1 || regs >> k & 1 || (r && Math.abs(pos[r - 1] - c) < 2)) continue; pos[r] = c; go(r + 1, cols | 1 << c, regs | 1 << k); }
  })(0, 0, 0); return out;
}
const side = (i, n) => { const o = [], c = i % n; if (i >= n) o.push(i - n); if (i < n * n - n) o.push(i + n); if (c) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; };
export function linked(reg, n, k) { const all = reg.flatMap((x, i) => x === k ? [i] : []); if (!all.length) return false; const seen = new Set([all[0]]), q = [all[0]]; while (q.length) for (const j of side(q.pop(), n)) if (reg[j] === k && !seen.has(j)) { seen.add(j); q.push(j); } return seen.size === all.length; }
export function make(n, rng) {
  for (;;) {
    const sol = rng.shuffle([...Array(n).keys()]); if (sol.some((c, r) => r && Math.abs(c - sol[r - 1]) < 2)) continue;
    const reg = Array(n * n).fill(-1); sol.forEach((c, r) => { reg[r * n + c] = r; });
    for (let left = n * n - n; left;) { const i = rng.int(n * n); if (reg[i] < 0) continue; const f = side(i, n).filter(j => reg[j] < 0); if (f.length) { reg[rng.pick(f)] = reg[i]; left--; } }
    // Tant qu'une autre solution existe, on déplace une clôture pour la casser.
    for (let t = 0; t < 90; t++) {
      const alt = solve(reg, n, 2).find(s => s.some((c, r) => c !== sol[r])); if (!alt) return { reg, sol };
      let done = false;
      for (const r of rng.shuffle([...alt.keys()].filter(r => alt[r] !== sol[r]))) { const i = r * n + alt[r], old = reg[i]; for (const k of rng.shuffle([...new Set(side(i, n).map(j => reg[j]))].filter(k => k !== old))) { reg[i] = k; if (linked(reg, n, old)) { done = true; break; } reg[i] = old; } if (done) break; }
      if (!done) break;
    }
  }
}
export default {
  id: 'enclos', name: 'Chacun son enclos', group: 'cogiter', tag: 'Des cochons qui ne supportent aucun voisin.', daily: 1,
  levels: ['6 cochons', '7 cochons', '8 cochons'], score: 'temps',
  rules: ['Place un cochon par ligne, un par colonne et un par enclos de couleur.', 'Deux cochons ne se touchent jamais, même en diagonale.', 'Touche une case une fois pour l’écarter, deux fois pour poser un cochon.', 'Une seule solution existe : on peut toujours la déduire.'],
  goals: [['Loge 6 cochons', r => r.win], ['Loge 7 cochons', r => r.win && r.level >= 1], ['Loge 8 cochons en moins de 4 minutes', r => r.win && r.level === 2 && r.score < 240]],
  mount(root, api) {
    const n = 6 + api.level, { reg } = make(n, api.rng), st = Array(n * n).fill(0); let over = false;
    const b = grid(api, { rows: n, cols: n, cls: 'pens', label: 'Enclos', make: (c, i) => { c.classList.add('r' + reg[i]); if (i % n < n - 1 && reg[i + 1] !== reg[i]) c.classList.add('vr'); if (i < n * n - n && reg[i + n] !== reg[i]) c.classList.add('hr'); }, onTap: i => set(i, (st[i] + 1) % 3), onAlt: i => set(i, st[i] === 2 ? 0 : 2) });
    function set(i, v) { if (over) return; st[i] = v; v === 2 ? api.sfx.oink() : api.sfx.tap(); draw(i); }
    function draw(ch) {
      const p = st.flatMap((v, i) => v === 2 ? [i] : []), bad = new Set();
      for (const a of p) for (const c of p) if (a < c && ((a / n | 0) === (c / n | 0) || a % n === c % n || reg[a] === reg[c] || (Math.abs((a / n | 0) - (c / n | 0)) < 2 && Math.abs(a % n - c % n) < 2))) { bad.add(a); bad.add(c); }
      b.cells.forEach((c, i) => { if (ch === i || ch == null) c.innerHTML = st[i] === 2 ? pig(api.pig) : ''; c.classList.toggle('no', st[i] === 1); c.classList.toggle('err', bad.has(i)); c.setAttribute('aria-label', `Enclos ${reg[i] + 1}, ${['vide', 'écartée', 'cochon'][st[i]]}`); });
      api.stats({ Cochons: `${p.length}/${n}` });
      if (p.length === n && !bad.size) { over = true; api.clock.stop(); api.finish({ win: true, score: api.clock.value, text: 'Tout le monde a son coin. Le silence, enfin.' }); }
    }
    root.append(b.el, h('div.tools', h('button.btn.soft', { type: 'button', onclick: () => { if (!over) { st.fill(0); draw(); } } }, 'Tout effacer'))); draw(); api.clock.start();
  },
};
