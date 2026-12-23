import { h } from '../ui.js';
import { pig } from '../pig.js';
import { tone } from '../sound.js';
const WHO = ['ouest', 'gascon', 'tamworth', 'mangalica'], NOTE = [262, 330, 392, 523];
export default {
  id: 'refrain', name: 'La chorale', group: 'vif', tag: 'Écoute les choristes, puis reprends.', levels: ['Tranquille', 'Pressée'], score: 'points', endless: true,
  rules: ['Les cochons chantent une suite. Répète-la dans le même ordre.', 'À chaque manche réussie, la suite s’allonge d’une note.', 'Au clavier : touches 1 à 4. Le jeu marche aussi sans le son.'],
  goals: [['Répète 5 notes', r => r.score >= 5], ['Répète 9 notes', r => r.score >= 9], ['Répète 9 notes en version Pressée', r => r.score >= 9 && r.level === 1]],
  mount(root, api) {
    const seq = [], gap = [620, 360][api.level]; let k = 0, open = false, over = false; const say = h('p.say', { role: 'status' }, 'Prêt ?');
    const pads = WHO.map((w, i) => h('button.pad.s' + i, { type: 'button', 'aria-label': `Choriste ${i + 1}`, svg: pig(w), onclick: () => hit(i) }));
    const sing = (i, ms) => { pads[i].classList.add('on'); pads[i].innerHTML = pig(WHO[i], { mood: 'joie' }); tone(NOTE[i], ms / 1000, 'triangle', .16); api.after(ms, () => { pads[i].classList.remove('on'); pads[i].innerHTML = pig(WHO[i]); }); };
    function round() { open = false; k = 0; seq.push(api.rng.int(4)); say.textContent = 'Écoute…'; api.stats({ Notes: seq.length - 1 }); seq.forEach((s, i) => api.after(600 + i * gap, () => sing(s, gap * .7))); api.after(600 + seq.length * gap, () => { open = true; say.textContent = 'À toi'; }); }
    function hit(i) { if (!open || over) return; sing(i, 200); if (i !== seq[k]) { over = true; open = false; const s = seq.length - 1; return api.finish({ win: null, score: s, title: 'Fausse note', text: `Tu as tenu ${s} note${s > 1 ? 's' : ''}.` }, 700); } if (++k === seq.length) { open = false; say.textContent = 'Bravo'; api.after(500, round); } }
    api.on(window, 'keydown', e => { if (/^[1-4]$/.test(e.key) && !document.querySelector('dialog[open]')) hit(e.key - 1); }); root.append(say, h('div.choir', pads)); api.after(400, round);
  },
};
