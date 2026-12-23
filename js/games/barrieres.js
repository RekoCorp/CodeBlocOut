import { h } from '../ui.js';
import { pig } from '../pig.js';
export const N = 5, E = 2 * N * (N + 1); // d'abord les barrières horizontales, puis les verticales
export const box = k => { const r = k / N | 0, c = k % N, v = N * (N + 1); return [k, k + N, v + r * (N + 1) + c, v + r * (N + 1) + c + 1]; };
const BOX = Array.from({ length: N * N }, (_, k) => box(k)), OF = Array.from({ length: E }, (_, e) => BOX.flatMap((b, k) => b.includes(e) ? [k] : []));
const deg = (s, k) => BOX[k].filter(e => s[e]).length;
export const closes = (s, e) => OF[e].filter(k => deg(s, k) === 3);
export function greed(s) { s = [...s]; let n = 0; for (;;) { const e = s.findIndex((v, i) => !v && closes(s, i).length); if (e < 0) return n; n += closes(s, e).length; s[e] = 1; } }
export function think(s, lv, rng) {
  const f = rng.shuffle(s.flatMap((v, e) => v ? [] : [e])), take = f.filter(e => closes(s, e).length); if (take.length && (lv || rng() < .6)) return take[0];
  const safe = f.filter(e => OF[e].every(k => deg(s, k) < 2)); if (safe.length && (lv || rng() < .4)) return safe[0]; if (lv < 2) return f[0];
  let best = 1e9, out = f[0]; for (const e of f) { const t = [...s]; t[e] = 1; const v = greed(t); if (v < best) { best = v; out = e; } } return out;
}
export default {
  id: 'barrieres', name: 'Barrières', group: 'duel', tag: 'Qui ferme l’enclos garde le cochon.', levels: ['Porcelet', 'Cochon', 'Sanglier', 'À deux'], duo: 3,
  rules: ['Chacun son tour, on pose une barrière entre deux piquets.', 'Fermer le quatrième côté d’un enclos le rapporte et fait rejouer.', 'Évite de poser la troisième barrière d’un enclos : l’autre n’attend que ça.'],
  goals: [['Bats le Porcelet', r => r.win], ['Bats le Cochon', r => r.win && r.level >= 1], ['Bats le Sanglier', r => r.win && r.level === 2]],
  mount(root, api) {
    const s = Array(E).fill(0), own = Array(N * N).fill(0), duo = api.level === 3, who = ['', api.pig.startsWith('gascon') ? 'ouest' : api.pig, 'gascon']; let turn = 1, over = false, lock = false;
    const pens = own.map((_, k) => h('div.pen', { style: `grid-area:${(k / N | 0) * 2 + 2}/${k % N * 2 + 2}` })), posts = Array.from({ length: (N + 1) ** 2 }, (_, k) => h('i.post', { style: `grid-area:${(k / (N + 1) | 0) * 2 + 1}/${k % (N + 1) * 2 + 1}` }));
    const bars = s.map((_, e) => { const hz = e < N * (N + 1), k = hz ? e : e - N * (N + 1), w = hz ? N : N + 1, r = k / w | 0, c = k % w; return h('button.bar.' + (hz ? 'hz' : 'vt'), { type: 'button', 'aria-label': `Barrière ${hz ? 'horizontale' : 'verticale'}, rangée ${r + 1}, place ${c + 1}`, style: `grid-area:${hz ? r * 2 + 1 : r * 2 + 2}/${hz ? c * 2 + 2 : c * 2 + 1}`, onclick: () => { if (!lock) play(e); } }); });
    const n = p => own.filter(x => x === p).length, stat = () => api.stats({ [duo ? 'Joueur 1' : 'Toi']: n(1), [duo ? 'Joueur 2' : 'Lui']: n(2), Tour: turn === 1 ? (duo ? 'Joueur 1' : 'À toi') : duo ? 'Joueur 2' : 'Il réfléchit' });
    function play(e) {
      if (over || s[e]) return; const got = closes(s, e); s[e] = turn; bars[e].classList.add('p' + turn); bars[e].disabled = true;
      for (const k of got) { own[k] = turn; pens[k].innerHTML = pig(who[turn], { mood: 'joie' }); pens[k].classList.add('p' + turn); } got.length ? api.sfx.oink() : api.sfx.tap(); if (!got.length) turn = 3 - turn; stat();
      if (own.every(Boolean)) { over = true; const win = n(1) > n(2); return api.finish({ win, duo, title: duo ? `Joueur ${win ? 1 : 2} gagne` : '', text: `${n(1)} enclos à ${n(2)}.` }, 600); }
      if (!duo && turn === 2) { lock = true; api.after(450, () => { lock = false; play(think(s, api.level, api.rng)); }); }
    }
    stat(); root.append(h('div.fences', { style: `grid-template:repeat(${N},1fr 5fr) 1fr/repeat(${N},1fr 5fr) 1fr` }, pens, bars, posts));
  },
};
