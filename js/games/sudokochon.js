import { h, grid } from '../ui.js';
const peers = Array.from({ length: 81 }, (_, i) => { const r = i / 9 | 0, c = i % 9, s = new Set(); for (let k = 0; k < 9; k++) { s.add(r * 9 + k); s.add(k * 9 + c); s.add(((r / 3 | 0) * 3 + (k / 3 | 0)) * 9 + (c / 3 | 0) * 3 + k % 3); } s.delete(i); return [...s]; });
const free = (g, i) => { let m = 0; for (const p of peers[i]) m |= 1 << g[p]; return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => !(m >> v & 1)); };
/** Compte les solutions, en s'arrêtant à `max`. Remplit `out` avec la première. */
export function solve(g, max = 2, order = x => x, out) {
  let best = -1, opts; 
  for (let i = 0; i < 81; i++) if (!g[i]) { const f = free(g, i); if (!opts || f.length < opts.length) { best = i; opts = f; if (f.length < 2) break; } }
  if (best < 0) { if (out && !out.length) out.push(...g); return 1; }
  let n = 0; for (const v of order(opts)) { g[best] = v; n += solve(g, max - n, order, out); g[best] = 0; if (n >= max) break; } return n;
}
export function make(rng, holes) {
  const full = []; solve(Array(81).fill(0), 1, rng.shuffle, full);
  const g = [...full]; let left = holes;
  for (const i of rng.shuffle([...Array(81).keys()])) { if (!left) break; const v = g[i]; g[i] = 0; if (solve([...g], 2) !== 1) g[i] = v; else left--; }
  return { full, g };
}
export default {
  id: 'sudokochon', name: 'Sudokochon', group: 'cogiter', tag: 'Neuf chiffres, neuf enclos, zéro doublon.', daily: 0,
  levels: ['Tranquille', 'Corsé', 'Tête de cochon'], score: 'temps',
  rules: ['Chaque ligne, colonne et carré de 3 × 3 contient les chiffres de 1 à 9, une seule fois.', 'Mode Notes : garde plusieurs idées dans une case.', 'Au clavier : flèches, 1 à 9, Suppr et N pour les notes.', 'Un indice remplit une case, mais ajoute 30 secondes.'],
  goals: [['Termine une grille', r => r.win], ['Termine une grille Corsée sans indice', r => r.win && r.level >= 1 && !r.hints], ['Termine une Tête de cochon', r => r.win && r.level === 2]],
  mount(root, api) {
    const { full, g } = make(api.rng, [38, 47, 54][api.level]), fixed = g.map(Boolean), notes = g.map(() => new Set()), past = [];
    let sel = g.indexOf(0), noting = false, hints = 0, over = false;
    const b = grid(api, { rows: 9, cols: 9, cls: 'sudo', label: 'Grille de sudoku', make: (c, i) => { if (i % 3 === 2 && i % 9 < 8) c.classList.add('vr'); if ((i / 9 | 0) % 3 === 2 && i < 72) c.classList.add('hr'); }, onTap: i => { sel = i; draw(); } });
    b.el.addEventListener('focusin', e => { sel = +e.target.dataset.i; draw(); });
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => h('button.key', { type: 'button', onclick: () => put(v) }, String(v)));
    const nb = h('button.btn.soft', { type: 'button', 'aria-pressed': 'false', onclick: note }, 'Notes');
    function note() { noting = !noting; nb.setAttribute('aria-pressed', noting); }
    function draw() {
      const v = g[sel];
      b.cells.forEach((c, i) => {
        c.classList.toggle('fixed', fixed[i]); c.classList.toggle('sel', i === sel); c.classList.toggle('peer', i !== sel && peers[sel].includes(i)); c.classList.toggle('same', !!v && g[i] === v && i !== sel);
        c.classList.toggle('err', !!g[i] && peers[i].some(p => g[p] === g[i]));
        c.replaceChildren(g[i] ? String(g[i]) : notes[i].size ? h('small', [1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => h('i', notes[i].has(x) ? String(x) : ''))) : '');
        c.setAttribute('aria-label', `Ligne ${(i / 9 | 0) + 1}, colonne ${i % 9 + 1} : ${g[i] || 'vide'}`);
      });
      keys.forEach((k, i) => { k.disabled = g.filter(x => x === i + 1).length >= 9 && !b.el.querySelector('.err'); });
      api.stats({ Restent: g.filter(x => !x).length });
    }
    const snap = i => past.push([i, g[i], [...notes[i]]]);
    function put(v) {
      if (over || fixed[sel]) return; snap(sel);
      if (v && noting) { g[sel] = 0; notes[sel].has(v) ? notes[sel].delete(v) : notes[sel].add(v); }
      else { g[sel] = g[sel] === v ? 0 : v; notes[sel].clear(); }
      api.sfx.tap(); draw(); check();
    }
    function check() { if (g.some((x, i) => x !== full[i])) return; over = true; api.clock.stop(); api.finish({ win: true, hints, score: api.clock.value, text: hints ? `Grille bouclée avec ${hints} indice${hints > 1 ? 's' : ''}.` : 'Grille bouclée sans la moindre aide.' }); }
    function undo() { const p = past.pop(); if (!p || over) return;[sel, g[p[0]]] = p; notes[p[0]] = new Set(p[2]); draw(); }
    function hint() { const c = g[sel] !== full[sel] ? sel : g.findIndex((x, i) => x !== full[i]); if (over || c < 0) return; sel = c; g[c] = full[c]; fixed[c] = true; notes[c].clear(); hints++; api.clock.add(30); draw(); check(); }
    api.on(window, 'keydown', e => { if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return; if (/^[1-9]$/.test(e.key)) put(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete') put(0); else if (e.key.toLowerCase() === 'n') note(); });
    root.append(b.el, h('div.keys', keys), h('div.tools', nb, h('button.btn.soft', { type: 'button', onclick: () => put(0) }, 'Effacer'), h('button.btn.soft', { type: 'button', onclick: undo }, 'Annuler'), h('button.btn.soft', { type: 'button', onclick: hint }, 'Indice')));
    draw(); api.clock.start();
  },
};
