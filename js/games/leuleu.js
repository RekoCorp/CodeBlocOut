import { h, steer, DIRS } from '../ui.js';
import { pig, apple } from '../pig.js';
const N = 15;
export default {
  id: 'leuleu', name: 'À la queue leu leu', group: 'vif', tag: 'Une pomme, un porcelet de plus à traîner.', levels: ['Balade', 'Trot', 'Galop'], score: 'points', endless: true,
  rules: ['Guide la file avec les flèches, ou glisse le doigt dans la direction voulue.', 'Chaque pomme attire un porcelet de plus.', 'Ne fonce ni dans la clôture, ni dans ta propre file. Espace met en pause.'],
  goals: [['Croque 10 pommes', r => r.score >= 10], ['Croque 20 pommes au Trot', r => r.score >= 20 && r.level >= 1], ['Croque 30 pommes au Galop', r => r.score >= 30 && r.level === 2]],
  mount(root, api) {
    let b = [112, 111, 110], dir = 'droite', q = [], food = 116, pts = 0, state = 'wait', acc = 0, last = 0; const gap = [190, 135, 95][api.level];
    const place = (e, i) => { e.style.transform = `translate(${i % N * 100}%,${(i / N | 0) * 100}%)`; }, mk = (svg, i) => { const e = h('div.link', { svg }); place(e, i); stage.append(e); return e; };
    const note = h('div.note', 'Choisis une direction pour partir'), stage = h('div.stage.meadow', { tabindex: 0, role: 'application', 'aria-label': 'Pré', style: `--n:${N}` }, note);
    const f = mk(apple(), food), segs = b.map((i, k) => mk(pig(k ? 'ouest' : api.pig), i)); segs[0].classList.add('head'); stage.style.setProperty('--gap', gap + 'ms');
    const pause = on => { if (state === 'run' && on) { state = 'pause'; note.textContent = 'Pause. Choisis une direction pour repartir'; note.hidden = false; } };
    const pad = steer(api, stage, d => { if (state === 'over') return; const p = q.at(-1) || dir; if (state !== 'run') { if (DIRS[d][0] + DIRS[dir][0] || DIRS[d][1] + DIRS[dir][1]) { q = d === dir ? [] : [d]; state = 'run'; note.hidden = true; acc = 0; } return; } if (d !== p && (DIRS[d][0] + DIRS[p][0] || DIRS[d][1] + DIRS[p][1]) && q.length < 3) q.push(d); });
    api.on(window, 'keydown', e => { if (e.key === ' ') { e.preventDefault(); pause(true); } }); api.on(document, 'visibilitychange', () => pause(document.hidden));
    function step() {
      dir = q.shift() || dir; const r = (b[0] / N | 0) + DIRS[dir][0], c = b[0] % N + DIRS[dir][1], j = r * N + c, eat = j === food;
      if (r < 0 || c < 0 || r >= N || c >= N || (eat ? b : b.slice(0, -1)).includes(j)) { state = 'over'; segs[0].innerHTML = pig(api.pig, { mood: 'triste' }); return api.finish({ win: null, score: pts, title: 'Fin de la balade', text: `${pts} pomme${pts > 1 ? 's' : ''}, et une file de ${b.length} cochons.` }, 600); }
      b.unshift(j); if (eat) { pts++; api.sfx.oink(); segs.push(mk(pig('ouest'), b.at(-1))); const free = [...Array(N * N).keys()].filter(i => !b.includes(i)); food = api.rng.pick(free) ?? 0; place(f, food); api.stats({ Pommes: pts }); } else b.pop(); b.forEach((i, k) => place(segs[k], i));
    }
    api.frame(t => { const dt = Math.min(t - last, 250); last = t; if (state !== 'run') return; acc += dt; while (acc >= gap && state === 'run') { acc -= gap; step(); } });
    api.stats({ Pommes: 0 }); root.append(stage, pad);
  },
};
