// Entrée : les lettres tombent, un festayre déboule avec une mèche allumée, et boum.
import { h } from './ui.js'; import { pig } from './pig.js'; import { boom } from './fx.js'; import { sfx } from './sound.js';
export function intro(done) {
  let seen; try { seen = sessionStorage.getItem('grouik.intro'); sessionStorage.setItem('grouik.intro', '1'); } catch { /* tant pis */ }
  if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return done?.();
  let over = false; const T = [];
  const el = h('div.intro', { role: 'button', tabindex: 0, 'aria-label': 'Passer l’introduction' }, h('div.word', { 'aria-hidden': 'true' }, [...'GROUIK'].map((c, i) => h('b', { style: `--i:${i}` }, c))), h('div.runner', { svg: pig('bayonne', { mood: 'joie' }) }), h('p', 'Touche pour passer'));
  const end = () => { if (over) return; over = true; T.forEach(clearTimeout); el.classList.add('gone'); setTimeout(() => el.remove(), 350); done?.(); };
  el.addEventListener('click', end); el.addEventListener('keydown', e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); end(); } });
  document.body.append(el); el.focus({ preventScroll: true });
  T.push(setTimeout(() => { sfx.boom(); boom(innerWidth / 2, innerHeight * .5, 60); el.classList.add('blast'); }, 1950), setTimeout(end, 2350));
}
