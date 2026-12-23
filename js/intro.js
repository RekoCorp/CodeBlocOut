// Entrée, à chaque arrivée : le logo tombe, le cochon mange le O, gonfle, et boum.
import { h } from './ui.js'; import { pig } from './pig.js'; import { boom, boomAt } from './fx.js'; import { sfx } from './sound.js';
/** Le cri de ralliement, affiché en grand à l'entrée et en titre de l'accueil. */
export const slogan = tag => h(tag + '.slogan', h('span', 'Maintenant c’est'), ' ', h('b', 'CodeBlocOut !'), ' ', h('em', 'Vive les raloufs !'));
export function intro(done) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done?.();
  let over = false; const T = [], at = (ms, f) => T.push(setTimeout(f, ms));
  const face = mood => pig('bayonne', { mood }), runner = h('div.runner', { svg: face('calme') }), line = h('div.bubble', { 'aria-hidden': 'true' });
  const word = h('div.word', { 'aria-hidden': 'true' }, [...'GROUIK'].map((c, i) => h('b', { style: `--i:${i}` }, c)));
  const el = h('div.intro', { role: 'button', tabindex: 0, 'aria-label': 'Passer l’introduction' }, word, h('div.lane', runner, line), slogan('div'), h('p', 'Touche pour passer'));
  const end = () => { if (over) return; over = true; T.forEach(clearTimeout); el.classList.add('gone'); setTimeout(() => el.remove(), 350); done?.(); };
  el.addEventListener('click', end); el.addEventListener('keydown', e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); end(); } });
  document.body.append(el); el.focus({ preventScroll: true });
  const say = t => { line.textContent = t; line.classList.toggle('on', !!t); };
  at(1900, () => say('Oh, un donut.'));
  at(2700, () => { say(''); const o = word.children[2], a = o.getBoundingClientRect(), b = runner.getBoundingClientRect(); o.style.setProperty('--dx', b.left + b.width / 2 - a.left - a.width / 2 + 'px'); o.style.setProperty('--dy', b.top + b.height * .7 - a.top - a.height / 2 + 'px'); o.classList.add('eaten'); });
  at(3150, () => { runner.innerHTML = face('joie'); sfx.oink(); say('Miam.'); });
  at(3850, () => { runner.innerHTML = face('triste'); runner.classList.add('swell'); say('Ce n’était pas un donut.'); });
  at(5050, () => { say(''); sfx.boom(); boomAt(runner, 50); boom(innerWidth / 2, innerHeight * .35, 40); el.classList.add('blast'); });
  at(5450, () => { el.classList.add('cri'); sfx.fart(1.3); });
  at(7600, end);
}
