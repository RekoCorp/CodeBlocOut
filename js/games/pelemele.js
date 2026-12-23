import { grid } from '../ui.js';
import { pig } from '../pig.js';
export const near = (a, b, n) => Math.abs((a / n | 0) - (b / n | 0)) + Math.abs(a % n - b % n) === 1;
export function make(n, rng) { const t = [...Array(n * n).keys()]; let e = n * n - 1, last = -1; do { for (let k = 0; k < n ** 4; k++) { const j = rng.pick(t.map((_, i) => i).filter(i => near(i, e, n) && i !== last)); t[e] = t[j]; t[j] = n * n - 1; last = e; e = j; } } while (t.every((v, i) => v === i)); return t; }
export default {
  id: 'pelemele', name: 'Pêle-mêle', group: 'cogiter', tag: 'Recolle le portrait de ton cochon.', daily: 1,
  levels: ['3 × 3', '4 × 4', '5 × 5'], score: 'coups',
  rules: ['Pousse les morceaux vers le trou jusqu’à remettre les numéros dans l’ordre.', 'Touche un morceau aligné avec le trou pour pousser toute la rangée.', 'Au clavier : flèches pour choisir, Entrée pour pousser.'],
  goals: [['Recolle un 3 × 3', r => r.win], ['Recolle un 4 × 4', r => r.win && r.level >= 1], ['Recolle un 4 × 4 en moins de 3 minutes', r => r.win && r.level >= 1 && r.time < 180]],
  mount(root, api) {
    const n = 3 + api.level, t = make(n, api.rng); let m = 0, over = false;
    const img = `url("data:image/svg+xml,${encodeURIComponent(pig(api.pig.split('+')[0], { attrs: 'xmlns="http://www.w3.org/2000/svg"' }))}")`;
    const b = grid(api, { rows: n, cols: n, cls: 'tiles', label: 'Portrait en morceaux', onTap: i => {
      const e = t.indexOf(n * n - 1), row = (i / n | 0) === (e / n | 0); if (over || i === e || (!row && i % n !== e % n)) return;
      const s = row ? Math.sign(i - e) : Math.sign(i - e) * n; for (let k = e; k !== i; k += s) { t[k] = t[k + s]; m++; } t[i] = n * n - 1; api.sfx.tap(); if (m) api.clock.start(); draw();
      if (t.every((v, k) => v === k)) { over = true; api.clock.stop(); b.el.classList.add('whole'); api.finish({ win: true, score: m, time: api.clock.value, text: 'Le portrait est complet. Quel charisme.' }, 700); }
    } });
    function draw() { b.cells.forEach((c, i) => { const v = t[i], hole = v === n * n - 1; c.classList.toggle('hole', hole); c.style.backgroundImage = img; c.style.backgroundSize = `${n * 100}%`; c.style.backgroundPosition = `${v % n * 100 / (n - 1)}% ${(v / n | 0) * 100 / (n - 1)}%`; c.innerHTML = hole ? '' : `<b>${v + 1}</b>`; c.setAttribute('aria-label', hole ? 'Trou' : `Morceau ${v + 1}`); }); api.stats({ Coups: m }); }
    draw(); root.append(b.el);
  },
};
