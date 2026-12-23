// Les bêtises : caca au toucher, chasse d'eau, cochons de passage, trophées débiles.
import { h, toast } from './ui.js'; import { store } from './store.js'; import { sfx } from './sound.js'; import { boomAt, rain, shake } from './fx.js';
import { poop, pigBody, BREEDS } from './pig.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, pick = l => l[Math.floor(Math.random() * l.length)];
export const TROPHIES = {
  caca: ['Première offrande', 'Touche un endroit vide de l’accueil.'],
  chasse: ['Citoyen modèle', 'Salis assez la page pour devoir la nettoyer.'],
  oeil: ['Doigt dans l’œil', 'Le cochon de l’accueil a deux yeux. Tu as un doigt.'],
  passant: ['Excès de vitesse', 'Attrape un cochon qui traverse.'],
  sieste: ['Berceuse', 'Ne fais rien du tout sur l’accueil. Longtemps.'],
  rien: ['Collectionneur de vide', 'Achète Rien, trois fois.'],
  rouge: ['On t’avait prévenu', 'Un certain bouton de la boutique.'],
  averse: ['Météorologue', 'Déclenche la Grosse Commission.'],
};
export function award(id) {
  if (store.data.gags[id]) return; store.data.gags[id] = 1; store.save(); sfx.good();
  const n = Object.keys(TROPHIES).filter(k => store.data.gags[k]).length, all = Object.keys(TROPHIES).length;
  toast(`Trophée débile : ${TROPHIES[id][0]} (${n}/${all})`); if (n === all) setTimeout(() => { bigOne(); toast('Tous les trophées débiles. Ta famille est au courant ?'); }, 900);
}
export function bigOne() { sfx.fart(1.6); rain(90); shake(); setTimeout(() => sfx.fart(.7), 500); }

const NEWS = ['Un cochon retrouvé dans la boue : « Je vais très bien, laissez-moi. »', 'Météo : averses de caca en soirée, éclaircies possibles vers jeudi.', 'Le coq porte plainte contre le soleil, qui se lève sans le prévenir.', 'Étude : 9 cochons sur 10 aiment les études. Le dixième a mangé le questionnaire.', 'Le tracteur élu employé du mois pour la quarantième fois. Les autres boudent.', 'Bayonne : un piment pris pour une carotte. Le lapin a battu le record du 100 mètres.', 'Disparition d’un tas de fumier. Les voisins parlent d’une bonne nouvelle.', 'La poule nie avoir pondu un cube.', 'Un mouton compte les humains pour s’endormir. Il en est à trois.', 'Grève des taupes : « On nous réveille tout le temps. »', 'Le cochon de l’accueil demande qu’on arrête de lui toucher le nez.', 'Record battu : une sieste de 26 heures en une seule journée.'];
let last = -1;
export function news() { const next = () => { let i; do i = Math.floor(Math.random() * NEWS.length); while (i === last); last = i; return NEWS[i]; }, t = h('span', next()); return h('button.news', { type: 'button', 'aria-label': 'Flash info, touche pour en lire un autre', onclick: () => { t.textContent = next(); sfx.tap(); } }, h('b', 'Flash info'), t); }

const lawn = h('div#splats', { 'aria-hidden': 'true' }); lawn.className = ''; lawn.id = 'splats';
const lane = h('div', { 'aria-hidden': 'true' }); lane.id = 'passage';
const flushBtn = h('button.btn', { type: 'button', hidden: true, onclick: flush }, 'Tirer la chasse'); flushBtn.id = 'chasse';
export function splat(x, y, size = 34 + Math.random() * 22) {
  if (lawn.children.length > 60) lawn.firstChild.remove();
  lawn.append(h('div', { svg: poop(), style: `left:${Math.max(4, Math.min(innerWidth - size - 4, x - size / 2))}px;top:${Math.max(4, y - size * .7)}px;width:${size}px;height:${size}px;--a:${Math.random() * 40 - 20}deg` }));
  flushBtn.hidden = lawn.children.length < 6;
}
function flush() {
  flushBtn.hidden = true; sfx.flush(); const r = { x: innerWidth / 2, y: scrollY + innerHeight * .55 }, all = [...lawn.children];
  if (calm()) lawn.replaceChildren();
  else all.forEach((e, i) => { const x = r.x - e.offsetLeft - e.offsetWidth / 2, y = r.y - e.offsetTop - e.offsetHeight / 2, f = [0, .25, .5, .75, 1].map(t => { const a = t * 7, k = 1 - t, c = Math.cos(a), s = Math.sin(a); return { transform: `translate(${x - (x * c - y * s) * k}px,${y - (x * s + y * c) * k}px) rotate(${t * 900}deg) scale(${k + .02})` }; }); e.animate(f, { duration: 1300, delay: i * 18, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove(); });
  setTimeout(() => toast(pick(['Propre. Enfin, presque.', 'La nappe phréatique te remercie. Ironiquement.', 'Pense à te laver les mains.'])), 1500); award('chasse');
}
let timer = 0;
function pass() {
  clearTimeout(timer); if (calm() || document.hidden || !document.body.classList.contains('home') || document.querySelector('.intro,dialog[open]')) { timer = setTimeout(pass, 4000); return; }
  const left = Math.random() < .5, w = innerWidth, b = h('button', { type: 'button', tabindex: -1, svg: pigBody(pick(BREEDS).id) }), from = left ? -130 : w + 20, to = left ? w + 20 : -130, flip = left ? '' : ' scaleX(-1)';
  lane.append(b); const ms = Math.max(4200, w * 7), a = b.animate([{ transform: `translateX(${from}px)${flip}` }, { transform: `translateX(${to}px)${flip}` }], { duration: ms, fill: 'both' });
  let gone = false; const bye = () => { if (gone) return; gone = true; b.remove(); clearTimeout(timer); timer = setTimeout(pass, 9000 + Math.random() * 9000); };
  a.onfinish = a.oncancel = bye;
  setTimeout(() => { if (gone || !document.body.classList.contains('home')) return; const r = b.getBoundingClientRect(); splat(left ? r.left + 14 : r.right - 14, r.bottom + scrollY - 6, 30); sfx.fart(1.2, .5); }, ms * (.3 + Math.random() * .3));
  b.addEventListener('click', () => { sfx.fart(); sfx.oink(); boomAt(b, 18, ['poop', 'gas', 'star']); award('passant'); a.cancel(); });
}
/** Le cochon de l'accueil : on peut lui toucher l'œil, et il s'endort si on l'ignore. */
export function alive(face, eyes) {
  let pokes = 0, nap = 0; const zzz = h('div.zzz', { 'aria-hidden': 'true' }, 'Z', h('i', 'z'), h('i', 'z'));
  face.append(zzz);
  eyes.forEach(e => e.addEventListener('click', () => { pokes++; e.classList.add('ouch'); sfx.oink(0, 1.5); setTimeout(() => e.classList.remove('ouch'), 700); if (pokes === 5) award('oeil'); else if (pokes === 2) toast('Aïe. C’est mon œil.'); }));
  const ac = new AbortController(), wake = () => { if (!face.isConnected) return ac.abort(); face.classList.remove('asleep'); clearTimeout(nap); nap = setTimeout(() => { if (!face.isConnected || document.hidden) return; face.classList.add('asleep'); award('sieste'); }, 20000); };
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'scroll']) addEventListener(n, wake, { signal: ac.signal, passive: true });
  setTimeout(wake, 0); // la tête doit d'abord être dans la page
}
export function clearGags(home) { document.body.classList.toggle('home', home); lawn.replaceChildren(); flushBtn.hidden = true; for (const b of [...lane.children]) b.getAnimations().forEach(a => a.cancel()); }
export function initGags() {
  document.body.append(lawn, lane, flushBtn); let typed = '';
  document.addEventListener('click', e => { if (!document.body.classList.contains('home') || !e.detail || !e.target.matches('main,.face,.wrap,.wrap>section,.cards,.ear,.pitch,.pitch *,.eyes,.slogan,.slogan *,body')) return; splat(e.pageX, e.pageY); sfx.fart(.8 + Math.random() * .8, .5); award('caca'); });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.key.length !== 1) return; typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'caca') { typed = ''; bigOne(); award('averse'); } });
  timer = setTimeout(pass, 3500);
}
