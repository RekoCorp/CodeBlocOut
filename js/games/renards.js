import { h, grid } from '../ui.js';
import { pig, fox } from '../pig.js';
export default {
  id: 'renards', name: 'Au renard !', group: 'vif', tag: 'Chasse les renards, épargne les copains.', levels: ['Calme', 'Agitée'], score: 'points', endless: true,
  rules: ['La nuit dure 40 secondes.', 'Touche les renards qui sortent du terrier : 1 point chacun.', 'Toucher un cochon coûte 2 points. Au clavier : touches 1 à 9.'],
  goals: [['Marque 15 points', r => r.score >= 15], ['Marque 25 points', r => r.score >= 25], ['Marque 35 points en nuit Agitée', r => r.score >= 35 && r.level === 1]],
  mount(root, api) {
    let pts = 0, left = 40, over = false; const hole = Array(9).fill(null), speed = [1, .72][api.level]; const stat = () => api.stats({ Points: pts, Reste: left + ' s' });
    const b = grid(api, { rows: 3, cols: 3, cls: 'holes', label: 'Terriers', onTap: hit });
    const clear = i => { hole[i] = null; b.cells[i].classList.remove('out'); b.cells[i].setAttribute('aria-label', 'Terrier vide'); };
    function hit(i) { if (over || !hole[i]) return; if (hole[i].fox) { pts++; api.sfx.good(); } else { pts = Math.max(0, pts - 2); api.sfx.bad(); } b.cells[i].classList.add(hole[i].fox ? 'got' : 'oops'); api.after(180, () => b.cells[i].classList.remove('got', 'oops')); clear(i); stat(); }
    function spawn() { if (over) return; const f = hole.flatMap((x, i) => x ? [] : [i]); if (f.length > 4) { const i = api.rng.pick(f), t = { fox: api.rng() < .72 }; hole[i] = t; b.cells[i].innerHTML = `<span>${t.fox ? fox() : pig('ouest')}</span>`; b.cells[i].getBoundingClientRect(); b.cells[i].classList.add('out'); b.cells[i].setAttribute('aria-label', t.fox ? 'Renard' : 'Cochon'); api.after((900 + left * 12) * speed, () => { if (hole[i] === t) clear(i); }); } api.after((430 + left * 9) * speed, spawn); }
    function tick() { if (over) return; left--; stat(); if (left <= 0) { over = true; hole.forEach((_, i) => clear(i)); return api.finish({ win: null, score: pts, title: 'Le jour se lève', text: `${pts} point${pts > 1 ? 's' : ''} cette nuit.` }, 300); } api.after(1000, tick); }
    api.on(window, 'keydown', e => { if (/^[1-9]$/.test(e.key) && !document.querySelector('dialog[open]')) hit(e.key - 1); }); stat(); root.append(b.el); api.after(700, spawn); api.after(1000, tick);
  },
};
