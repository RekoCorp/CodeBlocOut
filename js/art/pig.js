/**
 * Tous les dessins de cochons, générés en SVG : aucune image à télécharger.
 * Une seule fonction, pig(), dessine toutes les races à partir des réglages de BREEDS.
 */

const BLACK = '#2b2026';

/**
 * Les races, de la première débloquée à la dernière.
 * L'ordre compte : `at` doit être croissant (un test le vérifie).
 *
 *   at       truffes nécessaires pour la débloquer
 *   skin, ear, snout, eye   couleurs
 *   flop     oreilles tombantes au lieu de dressées
 *   patches  taches : [centre x, centre y, rayon x, rayon y, couleur (noir par défaut)]
 *   band     couleur de la ceinture verticale
 *   wool     toison bouclée    wattles  pendeloques    gold  reflet    hat  chapeau permanent
 */
export const BREEDS = [
  {
    id: 'ouest',
    name: "Blanc de l'Ouest",
    at: 0,
    skin: '#f8c3c8',
    ear: '#ee9fac',
    snout: '#ee94a4',
    flop: true,
    fact: "Grand cochon rose aux oreilles tombantes, venu de l'ouest de la France.",
  },
  {
    id: 'bayonne',
    name: 'Festayre de Bayonne',
    at: 10,
    skin: '#f9b9ae',
    ear: '#e58d86',
    snout: '#ea8c84',
    flop: true,
    hat: 'beret',
    fact: 'Il a commencé la fête en juillet. Personne n’a osé lui dire qu’elle était finie.',
  },
  {
    id: 'culnoir',
    name: 'Cul noir limousin',
    at: 20,
    skin: '#f6cfc9',
    ear: BLACK,
    snout: '#e9a0a2',
    patches: [[50, 8, 46, 26]],
    fact: 'Tête et arrière-train noirs, le reste clair. Impossible de le confondre.',
  },
  {
    id: 'duroc',
    name: 'Duroc',
    at: 50,
    skin: '#b4532f',
    ear: '#8d3a20',
    snout: '#d77e58',
    fact: 'Robe rousse, né aux États-Unis.',
  },
  {
    id: 'bayeux',
    name: 'Bayeux',
    at: 90,
    skin: '#fbdcd9',
    ear: '#efb0b4',
    snout: '#eea2ab',
    patches: [
      [24, 40, 11, 12],
      [70, 24, 10, 9],
      [80, 66, 9, 10],
    ],
    flop: true,
    fact: 'Un Normand clair semé de taches noires bien rondes.',
  },
  {
    id: 'gascon',
    name: 'Gascon',
    at: 140,
    skin: '#4a3a42',
    ear: BLACK,
    snout: '#7b6068',
    eye: '#fff',
    fact: 'Entièrement noir, à son aise dehors dans le Sud-Ouest.',
  },
  {
    id: 'tamworth',
    name: 'Tamworth',
    at: 200,
    skin: '#e58a3c',
    ear: '#c96c22',
    snout: '#f4b27a',
    fact: 'Roux doré, oreilles bien droites, venu d’Angleterre.',
  },
  {
    id: 'hampshire',
    name: 'Hampshire',
    at: 270,
    skin: '#3d3138',
    ear: BLACK,
    snout: '#8a6a72',
    eye: '#fff',
    band: '#fbe9e6',
    fact: 'Noir, avec une ceinture blanche.',
  },
  {
    id: 'pietrain',
    name: 'Piétrain',
    at: 350,
    skin: '#e9dcd8',
    ear: '#7c6a6c',
    snout: '#e3a5ab',
    patches: [
      [72, 40, 17, 19, '#85757a'],
      [22, 72, 12, 10, '#85757a'],
      [36, 18, 9, 7, '#85757a'],
    ],
    fact: "Tacheté de gris, il porte le nom d'un village belge.",
  },
  {
    id: 'basque',
    name: 'Pie noir du Pays basque',
    at: 440,
    skin: '#f7c9cc',
    ear: BLACK,
    snout: '#574049',
    flop: true,
    patches: [
      [50, 74, 60, 26],
      [14, 34, 18, 30],
      [86, 34, 18, 30],
    ],
    fact: 'Une race basque, noire à la tête et à la croupe.',
  },
  {
    id: 'kunekune',
    name: 'Kunekune',
    at: 540,
    skin: '#d9b48a',
    ear: '#8d6540',
    snout: '#c08a68',
    wattles: true,
    patches: [[74, 28, 16, 16, '#6b4a33']],
    fact: 'Son nom maori veut dire « gros et rond ». Il porte des pendeloques sous le menton.',
  },
  {
    id: 'mangalica',
    name: 'Mangalica',
    at: 650,
    skin: '#efdcae',
    ear: '#cfae72',
    snout: '#8d6a5e',
    wool: true,
    fact: 'Le cochon frisé de Hongrie, avec une vraie toison.',
  },
  {
    id: 'or',
    name: "Cochon d'or",
    at: 800,
    skin: '#f3bd2e',
    ear: '#d1901a',
    snout: '#fbdc7a',
    gold: true,
    fact: "Aucun éleveur n'en a jamais vu. Toi, si.",
  },
];
/** Race correspondant à un identifiant, avec ou sans tenue. À défaut, la première. */
export const breed = id => BREEDS.find(b => b.id === String(id).split('+')[0]) || BREEDS[0];
/** Tenues au choix. La clé vide veut dire « sans tenue ». */
export const OUTFITS = { '': 'Au naturel', beret: 'Festayre', toque: 'Chef', casque: 'Artificier' };
const HATS = {
  beret:
    '<path d="M22 86q28 14 56 0l4 8q-32 14-64 0z" fill="#d2261f"/><path d="M62 92l12 10-14 0z" fill="#a81712"/><path d="M12 26C2 8 34-8 62-5c28 2 42 14 34 26-6 8-26 5-46 5s-32 4-38 0z" fill="#d2261f"/><path d="M20 24q30-9 60 0l-2 6q-28-8-56 0z" fill="#a81712"/><path d="M58-4l4-8" stroke="#a81712" stroke-width="5" stroke-linecap="round"/>',
  toque:
    '<path d="M26 24C8 20 12-4 30-2 36-16 64-16 70-2c18-2 22 22 4 26l-2 6H28z" fill="#fff"/><path d="M28 24q22-6 44 0v7q-22-6-44 0z" fill="#d9d2d4"/>',
  casque:
    '<path d="M16 28C16 4 32-6 50-6s34 10 34 34z" fill="#f2c230"/><path d="M8 27q42-10 84 0v7q-42-9-84 0z" fill="#d1901a"/><path d="M45-6h10v30H45z" fill="#d1901a"/>',
};
let clipPathCount = 0;

/**
 * Dessine une tête de cochon et renvoie son SVG sous forme de texte.
 *
 * @param who  une race (objet de BREEDS), son identifiant, ou « race+tenue » comme « duroc+beret »
 * @param options.mood   calme, joie, triste ou dodo
 * @param options.mud    vrai pour le couvrir de boue
 * @param options.attrs  attributs ajoutés à la balise <svg>
 */
export function pig(who = 'ouest', { mood = 'calme', mud = false, attrs = '' } = {}) {
  const race = typeof who === 'object' ? who : breed(who);
  const outfit = typeof who === 'string' ? who.split('+')[1] : '';
  const hat = HATS[outfit || race.hat] ?? '';
  const ink = race.eye ?? '#2a1119'; // yeux et bouche, clairs sur les races noires
  // Chaque dessin a besoin d'un identifiant de découpe unique dans la page.
  const clipId = `cochon-${++clipPathCount}`;
  const eyesNeedWhite = mud || race.id === 'basque'; // sinon ils se perdent sur le noir
  const viewBox = hat ? '-7 -14 114 114' : '0 0 100 100'; // de la place pour le chapeau

  const spots = (race.patches ?? [])
    .map(
      ([x, y, rx, ry, colour = BLACK]) =>
        `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${colour}"/>`,
    )
    .join('');

  return `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false" ${attrs}>
    <clipPath id="${clipId}"><path d="${HEAD}"/></clipPath>
    <g fill="${race.ear}">${race.flop ? FLOPPY_EARS : UPRIGHT_EARS}</g>
    <path d="${HEAD}" fill="${race.skin}"/>
    <g clip-path="url(#${clipId})">
      ${race.band ? `<rect x="41" y="0" width="18" height="100" fill="${race.band}"/>` : ''}
      ${spots}
      ${mud ? MUD : ''}
    </g>
    ${race.wool ? WOOL : ''}
    ${race.wattles ? wattles(race.ear) : ''}
    ${eyesNeedWhite ? '<circle cx="31" cy="45" r="9" fill="#fbe9e6"/><circle cx="69" cy="45" r="9" fill="#fbe9e6"/>' : ''}
    ${eyes(mood, ink)}
    <path d="${mood === 'triste' ? 'M40 86q10-6 20 0' : 'M38 82q12 8 24 0'}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="50" cy="65" rx="20" ry="14.5" fill="${race.snout}"/>
    <g fill="#2a1119" opacity=".78"><ellipse cx="43" cy="65" rx="3.6" ry="5.6"/><ellipse cx="57" cy="65" rx="3.6" ry="5.6"/></g>
    ${race.gold ? '<path d="M24 28l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff6cf"/>' : ''}
    ${hat}
  </svg>`;
}

// --- Morceaux de la tête, dans un carré de 100 × 100 ---------------------------------------------

const HEAD = 'M50 14C76 14 92 32 92 55C92 78 74 92 50 92C26 92 8 78 8 55C8 32 24 14 50 14Z';
const FLOPPY_EARS =
  '<path d="M30 17C16 8 3 18 4 42C15 45 28 36 33 24Z"/><path d="M70 17C84 8 97 18 96 42C85 45 72 36 67 24Z"/>';
const UPRIGHT_EARS =
  '<path d="M14 36C6 20 8 6 13 3C24 5 36 13 39 21Z"/><path d="M86 36C94 20 92 6 87 3C76 5 64 13 61 21Z"/>';
const MUD =
  '<g fill="#6d3f2c"><path d="M0 0H100V36Q90 30 84 44T66 34T48 40T30 32T14 46T0 38Z"/><circle cx="80" cy="74" r="7"/><circle cx="18" cy="72" r="5"/></g>';
const WOOL =
  '<g fill="#f7ebcb" stroke="#d8c08a" stroke-width="2"><circle cx="18" cy="31" r="11"/><circle cx="34" cy="18" r="11"/><circle cx="50" cy="14" r="11"/><circle cx="66" cy="18" r="11"/><circle cx="82" cy="31" r="11"/></g>';

/** Les petites pendeloques du Kunekune, sous le menton. */
const wattles = colour =>
  `<g fill="${colour}"><ellipse cx="33" cy="93" rx="4" ry="7"/><ellipse cx="67" cy="93" rx="4" ry="7"/></g>`;

function eyes(mood, ink) {
  const line = (path, width) =>
    `<path d="${path}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linecap="round"/>`;
  if (mood === 'dodo') return line('M25 47q6 6 12 0M63 47q6 6 12 0', 4);
  if (mood === 'joie') return line('M25 48q6-9 12 0M63 48q6-9 12 0', 4.5);
  const open = `<circle cx="31" cy="45" r="5" fill="${ink}"/><circle cx="69" cy="45" r="5" fill="${ink}"/>`;
  return mood === 'triste' ? open + line('M23 36l12-4M77 36l-12-4', 3.5) : open;
}

/** Cochon entier, de profil, pour les traversées de l'accueil. */
export function pigBody(id) {
  const race = breed(id);
  // Les classes l0 et l1 font bouger les pattes en alternance (voir css/4-effects.css).
  const leg = (x, phase) =>
    `<rect class="leg l${phase}" x="${x}" y="84" width="13" height="30" rx="6" fill="${race.ear}"/>`;
  return `<svg viewBox="0 0 170 120" aria-hidden="true">
    <path d="M20 58C4 60 2 42 12 42s10 14 0 14" fill="none" stroke="${race.ear}" stroke-width="5" stroke-linecap="round"/>
    ${leg(34, 0)}${leg(56, 1)}${leg(92, 1)}${leg(112, 0)}
    <ellipse cx="76" cy="66" rx="58" ry="35" fill="${race.skin}"/>
    ${race.band ? `<path d="M84 31h20v69H84z" fill="${race.band}"/>` : ''}
    ${race.patches ? '<ellipse cx="50" cy="54" rx="16" ry="12" fill="#2b2026" opacity=".85"/>' : ''}
    ${pig(id, { mood: 'joie', attrs: 'x="92" y="10" width="74" height="74"' })}
  </svg>`;
}

// --- Autres dessins ------------------------------------------------------------------------------

export const truffle = (attrs = '') =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" ${attrs}><path d="M12 2.5c3 0 4 1.6 6 2.6s3.6 3.2 3.2 6.4.3 4.400-2.200 6.800-4.200 3.200-7.200 3.200-5.700-.6-7.500-3.100S2 14 2.700 11s1.100-4.700 3.300-6S9 2.500 12 2.500z" fill="#4b2f27"/><g fill="#8a6350"><circle cx="9" cy="8" r="1.500"/><circle cx="15" cy="9.500" r="1.300"/><circle cx="11" cy="13.500" r="1.500"/><circle cx="16.500" cy="15" r="1.200"/><circle cx="7" cy="15" r="1.100"/></g></svg>`;
/** Notre caca maison : un tas affaissé, un brin de paille et sa mouche attitrée. */
export const poop = (attrs = '') =>
  `<svg viewBox="0 0 100 100" aria-hidden="true" ${attrs}><path d="M8 80c-2-13 9-20 19-19-6-13 5-22 16-20-3-11 5-19 15-24 1 9 15 12 13 26 12 0 18 10 13 19 11 1 14 12 9 19-4 10-81 11-85-1z" fill="#6b3f22"/><path d="M20 78c12 5 34 6 50 2M34 60c10 4 24 4 34 0M47 40c6 2 12 2 17 0" stroke="#9a6438" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M76 60L92 40" stroke="#f2c230" stroke-width="4" stroke-linecap="round"/><ellipse cx="22" cy="24" rx="8" ry="4.500" transform="rotate(-28 22 24)" fill="#cfe6ee"/><ellipse cx="33" cy="23" rx="8" ry="4.500" transform="rotate(28 33 23)" fill="#cfe6ee"/><ellipse cx="27.500" cy="30" rx="5" ry="6.500" fill="#2a1119"/></svg>`;
export const mole = () =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16c24 0 34 24 34 50 0 14-14 20-34 20s-34-6-34-20c0-26 10-50 34-50z" fill="#4a3f4c"/><path d="M34 42h10M56 42h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="56" rx="11" ry="8" fill="#ef9aa8"/><g fill="#efb3b0"><ellipse cx="22" cy="74" rx="11" ry="8"/><ellipse cx="78" cy="74" rx="11" ry="8"/></g></svg>`;
export const fox = () =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 8l26 18h24L88 8l2 40C88 70 66 92 50 92S12 70 10 48z" fill="#d9601f"/><path d="M10 50c14 0 26 8 40 42C30 90 12 70 10 50zM90 50C76 50 64 58 50 92c20-2 38-22 40-42z" fill="#fff0e2"/><path d="M18 18l12 10-10 8zM82 18L70 28l10 8z" fill="#5b2410"/><path d="M27 48l14 5M73 48l-14 5" stroke="#2a1119" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="86" r="7" fill="#2a1119"/></svg>`;
export const apple = () =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 32c10-10 36-8 36 20 0 22-16 38-26 38-5 0-6-2-10-2s-5 2-10 2c-10 0-26-16-26-38 0-28 26-30 36-20z" fill="#c8322f"/><path d="M50 32c0-10 2-16 8-22" stroke="#4b2f27" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M58 18c8-10 20-8 24-6-4 10-16 14-24 6z" fill="#2e6b45"/></svg>`;
