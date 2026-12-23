/** La Foire : satire des grands sites de jeux. Aucun vrai rival, aucun vrai achat. */
import { h, prefersCalm, toast } from '../ui/dom.js';
import { boom, boomAt, shake } from '../ui/effects.js';
import { pig } from '../art/pig.js';
import { sfx } from '../core/sound.js';
import { store } from '../core/store.js';
import { randomOf } from '../core/rng.js';
import { currentPig } from '../core/progress.js';
import { TROPHIES, award, bigCommission } from '../features/trophies.js';

const HAY_BALE =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="28" width="80" height="56" rx="10" fill="#f2c230"/><path d="M20 40h24M52 46h28M18 58h20M48 64h30M22 74h26M30 28l-6-14M50 28l2-16M68 28l9-12" stroke="#b48716" stroke-width="4" stroke-linecap="round"/><path d="M32 28v56M68 28v56" stroke="#a32030" stroke-width="5"/></svg>';

const RIVALS = [
  {
    name: 'Jean-Groin',
    art: pig('tamworth'),
    score: 99999,
    excuse: 'Score homologué par son cousin',
  },
  {
    name: 'Mamie Lardon',
    art: pig('mangalica'),
    score: 4200,
    excuse: 'Joue avec le tracteur allumé',
  },
  { name: 'Le Baron Ventru', art: pig('gascon'), score: 950, excuse: 'A mangé l’arbitre' },
  { name: 'Couic', art: pig('duroc'), score: 300, excuse: 'S’est assis sur la manette' },
  { name: 'Une botte de paille', art: HAY_BALE, score: 40, excuse: 'Fait de son mieux' },
];

let nothingsOwned = 0;

/** Chaque article fait quelque chose d'inutile. `use` reçoit le bouton touché. */
const SHOP = [
  {
    name: 'Rien',
    pitch: 'Édition limitée. Livré dans un carton vide, sans le carton.',
    use() {
      nothingsOwned++;
      if (nothingsOwned === 1) toast('Merci ! Ton rien est en route.');
      else toast(`Tu possèdes maintenant ${nothingsOwned} fois rien.`);
      if (nothingsOwned === 3) award('rien');
    },
  },
  {
    name: 'Le bouton rouge',
    pitch: 'Le vendeur précise qu’il ne faut pas appuyer dessus.',
    use(button) {
      award('rouge');
      sfx.boom();
      boomAt(button, 70);
      shake();
      setTimeout(() => {
        sfx.boom();
        boom(innerWidth / 2, innerHeight / 2, 90);
        shake();
      }, 450);
    },
  },
  {
    name: 'La Grosse Commission',
    pitch: 'Prévoir un parapluie. Et des excuses.',
    use() {
      bigCommission();
      award('averse');
    },
  },
  {
    name: 'La sieste sur le dos',
    pitch: 'Quatre secondes de recul sur ta vie.',
    use: turnUpsideDown,
  },
  {
    name: 'Le pack Grouik Ultra Premium',
    pitch: 'Contient un grouik. Le même que le gratuit, mais plus fier.',
    use() {
      [0, 0.26, 0.52].forEach(delay => sfx.oink(delay));
      toast('GROUIK. Satisfait ou re-grouiké.');
    },
  },
  {
    name: 'Les cookies',
    pitch: 'Élevés en plein air, sans traceur.',
    use: () => toast(randomOf(COOKIE_NEWS)),
  },
  {
    name: 'Le jambon porte-bonheur',
    pitch: 'De Bayonne. Porte surtout bonheur à celui qui le mange.',
    use(button) {
      boomAt(button, 45, ['ham']);
      sfx.good();
    },
  },
];

const COOKIE_NEWS = [
  'Le cochon a mangé tous les cookies. Rien à accepter.',
  'On a vérifié : il reste zéro cookie.',
  'Il a aussi mangé le bandeau.',
];

const LEGAL_NOTICES = [
  'Article 1. Le cochon a toujours raison. En cas de doute, voir l’article 1.',
  'Article 2. Tes données restent sur ton appareil. Le cochon ne sait pas lire, ça aide.',
  'Article 3. Toute réclamation doit être déposée dans l’auge, avec des épluchures.',
  'Article 4. Aucun cochon n’a été blessé. L’un d’eux a été légèrement vexé.',
  'Article 5. Tout caca affiché est décoratif. Merci de ne pas essuyer l’écran.',
  'Article 6. Ce site est un jeu et une blague. Il fonctionne quand même, et on en est les premiers surpris.',
];

export function fairPage() {
  return h(
    'div.wrap',
    h('h1', 'La Foire'),
    h('p.lead', 'Tout ce qu’un grand site de jeux se doit d’avoir, en moins utile.'),
    section(
      'Classement mondial de la ferme',
      'Truqué avec soin. Tes truffes sont vraies, les rivaux sont inventés.',
      ranking(),
    ),
    section('Boutique', 'Tout est à 0 €, et ça les vaut.', h('div.shop', SHOP.map(shopItem))),
    section(
      'Trophées débiles',
      'Ils ne rapportent rien. C’est ce qui les rend précieux.',
      h('ul.silly', Object.entries(TROPHIES).map(trophy)),
    ),
    section(
      'Mentions illégales',
      null,
      h(
        'ul.law',
        LEGAL_NOTICES.map(text => h('li', text)),
      ),
    ),
  );
}

const section = (title, intro, content) =>
  h('section', h('h2', title), intro && h('p', intro), content);

function ranking() {
  const player = {
    name: store.data.name || 'Toi',
    art: pig(currentPig()),
    score: store.data.truffes,
    excuse: 'En personne',
    isPlayer: true,
  };
  const sorted = [...RIVALS, player].sort((a, b) => b.score - a.score);
  return h(
    'ol.rank',
    sorted.map(({ name, art, score, excuse, isPlayer }, index) =>
      h(
        'li' + (isPlayer ? '.me' : ''),
        h('b', String(index + 1)),
        h('span.who', { svg: art }),
        h('span', h('strong', name), h('small', excuse)),
        h('b', score.toLocaleString('fr-FR')),
      ),
    ),
  );
}

const shopItem = ({ name, pitch, use }) =>
  h(
    'article',
    h('strong', name),
    h('p', pitch),
    h(
      'button.btn',
      {
        type: 'button',
        'aria-label': `Prendre : ${name}`,
        onclick: event => use(event.currentTarget),
      },
      'Prendre',
    ),
  );

function trophy([id, [title, hint]]) {
  const owned = store.data.gags[id];
  return h('li' + (owned ? '.ok' : ''), h('strong', owned ? title : '???'), h('small', hint));
}

/** Retourne la page pendant quatre secondes. */
function turnUpsideDown() {
  if (prefersCalm()) {
    toast('Ton appareil préfère rester à l’endroit. Il a raison.');
    return;
  }
  const view = document.getElementById('vue');
  if (view.classList.contains('upside')) return;
  view.classList.add('upside');
  toast('Le monde vu par un cochon qui se roule.');
  setTimeout(() => view.classList.remove('upside'), 4000);
}
