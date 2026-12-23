// La Foire : satire des portails de jeux. Aucun vrai joueur, aucun vrai achat.
import { h, toast } from './ui.js'; import { pig } from './pig.js'; import { store } from './store.js'; import { sfx } from './sound.js'; import { TROPHIES, award, bigOne } from './gags.js'; import { boom, boomAt, shake } from './fx.js';
const RIVALS = [['Jean-Groin', 'tamworth', 99999, 'Score homologué par son cousin'], ['Mamie Lardon', 'mangalica', 4200, 'Joue avec le tracteur allumé'], ['Le Baron Ventru', 'gascon', 950, 'A mangé l’arbitre'], ['Couic', 'duroc', 300, 'S’est assis sur la manette'], ['Une botte de paille', null, 40, 'Fait de son mieux']];
const COOKIES = ['Le cochon a mangé tous les cookies. Rien à accepter.', 'On a vérifié : il reste zéro cookie.', 'Il a aussi mangé le bandeau.'];
const STRAW = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="28" width="80" height="56" rx="10" fill="#f2c230"/><path d="M20 40h24M52 46h28M18 58h20M48 64h30M22 74h26M30 28l-6-14M50 28l2-16M68 28l9-12" stroke="#b48716" stroke-width="4" stroke-linecap="round"/><path d="M32 28v56M68 28v56" stroke="#a32030" stroke-width="5"/></svg>';
const pick = l => l[Math.floor(Math.random() * l.length)];
let n = 0;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function flip() { if (calm()) return toast('Ton appareil préfère rester à l’endroit. Il a raison.'); const v = document.getElementById('vue'); if (v.classList.contains('upside')) return; v.classList.add('upside'); toast('Le monde vu par un cochon qui se roule.'); setTimeout(() => v.classList.remove('upside'), 4000); }
const SHOP = [
  ['Rien', 'Édition limitée. Livré dans un carton vide, sans le carton.', () => { n++; if (n === 3) award('rien'); else toast(n > 1 ? `Tu possèdes maintenant ${n} fois rien.` : 'Merci ! Ton rien est en route.'); }],
  ['Le bouton rouge', 'Le vendeur précise qu’il ne faut pas appuyer dessus.', b => { award('rouge'); sfx.boom(); boomAt(b, 70); shake(); setTimeout(() => { sfx.boom(); boom(undefined, undefined, 90); shake(); }, 450); }],
  ['La Grosse Commission', 'Prévoir un parapluie. Et des excuses.', () => { bigOne(); award('averse'); }],
  ['La sieste sur le dos', 'Quatre secondes de recul sur ta vie.', flip],
  ['Le pack Grouik Ultra Premium', 'Contient un grouik. Le même que le gratuit, mais plus fier.', () => { sfx.oink(); setTimeout(() => sfx.oink(), 260); setTimeout(() => sfx.oink(), 520); toast('GROUIK. Satisfait ou re-grouiké.'); }],
  ['Les cookies', 'Élevés en plein air, sans traceur.', () => toast(pick(COOKIES))],
  ['Le jambon porte-bonheur', 'De Bayonne. Porte surtout bonheur à celui qui le mange.', b => { boomAt(b, 45, ['ham']); sfx.good(); }],
];
const LAW = ['Article 1. Le cochon a toujours raison. En cas de doute, voir l’article 1.', 'Article 2. Tes données restent sur ton appareil. Le cochon ne sait pas lire, ça aide.', 'Article 3. Toute réclamation doit être déposée dans l’auge, avec des épluchures.', 'Article 4. Aucun cochon n’a été blessé. L’un d’eux a été légèrement vexé.', 'Article 5. Tout caca affiché est décoratif. Merci de ne pas essuyer l’écran.', 'Article 6. Ce site est un jeu et une blague. Il fonctionne quand même, et on en est les premiers surpris.'];
export function foire(me) {
  const list = [...RIVALS, [store.data.name || 'Toi', me, store.data.truffes, 'En personne', true]].sort((a, b) => b[2] - a[2]);
  return h('div.wrap', h('h1', 'La Foire'), h('p.lead', 'Tout ce qu’un grand site de jeux se doit d’avoir, en moins utile.'),
    h('section', h('h2', 'Classement mondial de la ferme'), h('p', 'Truqué avec soin. Tes truffes sont vraies, les rivaux sont inventés.'), h('ol.rank', list.map(([name, p, s, why, mine], i) => h('li' + (mine ? '.me' : ''), h('b', String(i + 1)), h('span.who', { svg: p ? pig(p) : STRAW }), h('span', h('strong', name), h('small', why)), h('b', s.toLocaleString('fr-FR')))))),
    h('section', h('h2', 'Boutique'), h('p', 'Tout est à 0 €, et ça les vaut.'), h('div.shop', SHOP.map(([t, d, f]) => h('article', h('strong', t), h('p', d), h('button.btn', { type: 'button', 'aria-label': `Prendre : ${t}`, onclick: e => f(e.currentTarget) }, 'Prendre'))))),
    h('section', h('h2', 'Trophées débiles'), h('p', 'Ils ne rapportent rien. C’est ce qui les rend précieux.'), h('ul.silly', Object.entries(TROPHIES).map(([k, [t, hint]]) => { const ok = store.data.gags[k]; return h('li' + (ok ? '.ok' : ''), h('strong', ok ? t : '???'), h('small', hint)); }))),
    h('section', h('h2', 'Mentions illégales'), h('ul.law', LAW.map(l => h('li', l)))));
}
