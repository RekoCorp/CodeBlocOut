import { h } from '../ui.js';
import { pig, truffle, poop } from '../pig.js';
import { shake, boomAt } from '../fx.js';
/** Rythme : plus on tient, plus ça tombe vite et dru, jusqu'à un plafond jouable. */
export const pace = (t, lv) => ({ speed: Math.min((lv ? 40 : 30) + t * .55, lv ? 88 : 74), gap: Math.max((lv ? .62 : .85) - t * .008, lv ? .25 : .34) });
export const caught = (o, x) => o.y > 78 && o.y < 93 && Math.abs(o.x - x) < 9.5;
const umbrella = '<svg viewBox="0 0 100 100"><path d="M6 54C10 22 30 8 50 8s40 14 44 46q-11-10-22 0-11-10-22 0-11-10-22 0-11-10-22 0z" fill="#d2261f"/><path d="M50 4v80q0 10 10 10t10-10" stroke="#35151f" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
const ART = { poop: poop(), truffe: truffle(), parapluie: umbrella };
export default {
  id: 'alerte', name: 'Alerte caca', group: 'vif', tag: 'Il pleut. Ce n’est pas de l’eau.', levels: ['Bruine', 'Averse'], score: 'points', endless: true,
  rules: ['Glisse le doigt ou la souris pour déplacer ton cochon. Au clavier : flèches gauche et droite.', 'Attrape les truffes : 1 point chacune, plus 1 point toutes les 5 secondes de survie.', 'Trois cacas reçus et c’est fini. Le parapluie protège pendant 5 secondes.'],
  goals: [['Marque 15 points', r => r.score >= 15], ['Marque 35 points', r => r.score >= 35], ['Marque 35 points sous l’Averse', r => r.score >= 35 && r.level === 1]],
  mount(root, api) {
    let x = 50, aim = 50, t = 0, next = .8, pts = 0, lives = 3, shield = 0, safe = 0, over = false, last = 0, bonus = 5; const drops = [], held = new Set();
    const me = h('div.hero', h('div.brolly', { svg: umbrella }), h('div.who', { svg: pig(api.pig) })), note = h('div.note', 'Glisse pour esquiver'), stage = h('div.stage.storm', { tabindex: 0, role: 'application', 'aria-label': 'Ciel menaçant' }, note, me);
    const stat = () => api.stats({ Points: pts, Vies: lives }), face = m => { me.lastChild.innerHTML = pig(api.pig, { mood: m, mud: lives < 3 }); };
    const point = e => { const r = stage.getBoundingClientRect(); aim = Math.max(7, Math.min(93, (e.clientX - r.left) / r.width * 100)); note.hidden = true; };
    stage.style.touchAction = 'none'; stage.addEventListener('pointerdown', e => { try { stage.setPointerCapture(e.pointerId); } catch { /* facultatif */ } point(e); }); stage.addEventListener('pointermove', point);
    const key = e => ({ ArrowLeft: -1, q: -1, a: -1, ArrowRight: 1, d: 1 })[e.key];
    api.on(window, 'keydown', e => { const k = key(e); if (k && !document.querySelector('dialog[open]')) { e.preventDefault(); held.add(k); note.hidden = true; } }); api.on(window, 'keyup', e => { const k = key(e); if (k) held.delete(k); }); api.on(window, 'blur', () => held.clear());
    const kill = o => { o.el.remove(); drops.splice(drops.indexOf(o), 1); };
    function spawn() { const r = api.rng(), k = r < .035 && !shield ? 'parapluie' : r < .3 ? 'truffe' : 'poop', el = h('div.drop', { svg: ART[k] }), o = { k, el, x: 6 + api.rng() * 88, y: -8, v: .85 + api.rng() * .4 }; el.style.left = o.x + '%'; stage.append(el); drops.push(o); }
    api.frame(now => {
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now; if (over) return; t += dt; const p = pace(t, api.level);
      for (const d of held) aim = Math.max(7, Math.min(93, aim + d * 95 * dt)); x += (aim - x) * Math.min(1, dt * 16); me.style.left = x + '%';
      if ((next -= dt) <= 0) { spawn(); next = p.gap; } if (t > bonus) { bonus += 5; pts++; stat(); }
      shield = Math.max(0, shield - dt); safe = Math.max(0, safe - dt); me.classList.toggle('dry', shield > 0); me.classList.toggle('blink', safe > 0);
      for (const o of [...drops]) {
        o.y += p.speed * o.v * dt; o.el.style.top = o.y + '%';
        if (caught(o, x)) {
          if (o.k === 'truffe') { pts++; api.sfx.good(); stat(); kill(o); } else if (o.k === 'parapluie') { shield = 5; api.sfx.good(); kill(o); }
          else if (shield) { api.sfx.tap(); kill(o); } else if (!safe) { lives--; safe = 1.3; api.sfx.fart(); shake(); boomAt(me, 8, ['poop', 'gas']); face('triste'); kill(o); stat(); if (!lives) { over = true; return api.finish({ win: null, score: pts, title: 'Plein la tête', text: `${pts} point${pts > 1 ? 's' : ''} en ${Math.floor(t)} secondes. Une douche s’impose.` }, 700); } }
        } else if (o.y > 95) { if (o.k === 'poop') { const s = h('div.plop'); s.style.left = o.x + '%'; stage.append(s); api.after(1600, () => s.remove()); } kill(o); }
      }
    });
    stat(); root.append(stage);
  },
};
