import { h, grid } from '../ui.js';
import { mole, truffle } from '../pig.js';
export const around = (i, w, H) => { const r = Math.floor(i / w), c = i % w, o = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if ((y !== r || x !== c) && y >= 0 && y < H && x >= 0 && x < w) o.push(y * w + x); return o; };
export function bury(w, H, n, safe, rng) {
  const keep = new Set([safe, ...around(safe, w, H)]);
  return new Set(rng.shuffle([...Array(w * H).keys()].filter(i => !keep.has(i))).slice(0, n));
}
const SIZES = [[9, 9, 10], [10, 13, 22], [12, 16, 38]];
export default {
  id: 'truffiere', name: 'Truffière', group: 'cogiter', tag: 'Creuse partout, sauf sur les taupes.', daily: 1,
  levels: ['Jardin', 'Verger', 'Forêt'], score: 'temps',
  rules: ['Le chiffre d’une case creusée dit combien de taupes dorment dans les 8 cases voisines.', 'Appui long, clic droit ou outil Piquet : tu marques une taupe.', 'Touche un chiffre dont tous les piquets sont posés pour creuser autour.', 'Le premier coup de groin est toujours sans danger.'],
  goals: [['Nettoie le Jardin', r => r.win], ['Nettoie le Verger', r => r.win && r.level >= 1], ['Nettoie la Forêt', r => r.win && r.level === 2]],
  mount(root, api) {
    const [w, H, n] = SIZES[api.level], open = new Set(), flags = new Set(); let bad, over = false, flagging = false;
    const g = grid(api, { rows: H, cols: w, cls: 'dig', label: 'Terrain à creuser', make: (b, i) => b.setAttribute('aria-label', `Case ${i + 1}, non creusée`), onTap: i => flagging ? flag(i) : dig(i), onAlt: flag });
    const tool = h('button.btn.soft', { type: 'button', 'aria-pressed': 'false', onclick: () => { flagging = !flagging; tool.setAttribute('aria-pressed', flagging); tool.textContent = flagging ? 'Outil : piquet' : 'Outil : groin'; } }, 'Outil : groin');
    const stat = () => api.stats({ Taupes: n - flags.size });
    function flag(i) {
      if (over || open.has(i)) return;
      flags.has(i) ? flags.delete(i) : flags.add(i); api.sfx.tap(); api.buzz(15);
      g.cells[i].classList.toggle('flag', flags.has(i)); g.cells[i].setAttribute('aria-label', flags.has(i) ? 'Piquet' : 'Non creusée'); stat();
    }
    function dig(i) {
      if (over || flags.has(i)) return;
      if (!bad) { bad = bury(w, H, n, i, api.rng); api.clock.start(); }
      let todo = [i];
      if (open.has(i)) { const a = around(i, w, H); if (a.filter(k => bad.has(k)).length !== a.filter(k => flags.has(k)).length) return; todo = a.filter(k => !flags.has(k)); }
      while (todo.length) {
        const k = todo.pop(); if (open.has(k) || flags.has(k)) continue;
        if (bad.has(k)) return end(false, k);
        open.add(k); const a = around(k, w, H), c = a.filter(x => bad.has(x)).length, b = g.cells[k];
        b.classList.add('open', 'n' + c); b.textContent = c || ''; b.setAttribute('aria-label', c ? `${c} taupe${c > 1 ? 's' : ''} autour` : 'Vide');
        if (!c) todo.push(...a);
      }
      api.sfx.tap(); if (open.size === w * H - n) end(true);
    }
    function end(win, k) {
      over = true; api.clock.stop();
      for (const b of bad) { g.cells[b].innerHTML = win ? truffle() : mole(); g.cells[b].classList.remove('flag'); g.cells[b].classList.add(win ? 'open' : 'mole'); }
      if (k != null) g.cells[k].classList.add('hit');
      api.finish({ win, score: api.clock.value, text: win ? 'Toutes les truffes sont à toi, et les taupes ronflent encore.' : 'Tu as réveillé une taupe. Elle n’est pas du matin.' }, 700);
    }
    stat(); root.append(g.el, h('div.tools', tool));
  },
};
