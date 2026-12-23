/**
 * Installation sur l'écran d'accueil.
 *
 * Chrome et Edge annoncent qu'ils savent installer le site (événement beforeinstallprompt) :
 * on garde cette invitation et on l'ouvre au clic. Ailleurs, et toujours sur iPhone,
 * seul le menu du navigateur le permet : on affiche alors un guide pas à pas.
 */
import { h, modal, toast } from '../ui/dom.js';
import { boom } from '../ui/effects.js';
import { pig } from '../art/pig.js';
import { sfx } from '../core/sound.js';

let savedPrompt = null; // invitation du navigateur, utilisable une seule fois

/** Vrai si le site tourne déjà comme une application installée. */
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/**
 * Devine l'appareil à partir de ce que dit le navigateur.
 * `embedded` : navigateur intégré à une messagerie, d'où l'on ne peut souvent pas installer.
 */
export function detect(userAgent, platform = '', touchPoints = 0) {
  const isAndroid = /Android/.test(userAgent);
  // Un iPad récent se présente comme un Mac, mais un Mac n'a pas d'écran tactile.
  const isIPad = platform === 'MacIntel' && touchPoints > 1;
  const isApple = /iPad|iPhone|iPod/.test(userAgent) || isIPad;
  const knownApps = /FBAN|FBAV|Instagram|Twitter|Snapchat|Messenger|TikTok|musical_ly|Line\//i;
  const isWebView = isAndroid && /; wv\)/.test(userAgent);

  let os = 'pc';
  if (isApple) os = 'iphone';
  else if (isAndroid) os = 'android';
  return { os, embedded: knownApps.test(userAgent) || isWebView };
}

const currentDevice = () =>
  detect(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);

// --- Guides --------------------------------------------------------------------------------------

const stroke = shapes =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;

const ICONS = {
  share: stroke('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'),
  add: stroke('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  dots: stroke('<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>'),
  ok: stroke('<path d="M5 13l5 5 9-12"/>'),
  web: stroke(
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>',
  ),
  screen: stroke(
    '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10l3 3 3-3M8 21h8"/>',
  ),
};

/** Une étape est [clé de ICONS, consigne]. */
const GUIDES = {
  iphone: {
    device: 'iPhone',
    browser: 'Safari',
    title: 'Sur iPhone et iPad',
    steps: [
      ['web', 'Ouvre cette page dans Safari.'],
      ['share', 'Touche le bouton Partager. S’il est caché, regarde dans le menu ••• de Safari.'],
      ['add', 'Fais défiler et choisis « Sur l’écran d’accueil ».'],
      ['ok', 'Touche « Ajouter ». Le cochon est chez toi.'],
    ],
    note: 'Apple ne permet pas d’installation en un seul bouton : il faut ces quelques gestes.',
  },
  android: {
    device: 'Android',
    browser: 'Chrome',
    title: 'Sur Android',
    steps: [
      ['web', 'Ouvre cette page dans Chrome.'],
      ['dots', 'Touche le menu à trois points, en haut à droite.'],
      ['add', 'Choisis « Ajouter à l’écran d’accueil » ou « Installer l’application ».'],
      ['ok', 'Confirme. Le cochon est chez toi.'],
    ],
    note: 'Avec un autre navigateur, le menu peut être placé ailleurs.',
  },
  pc: {
    device: 'PC',
    browser: 'Chrome ou Edge',
    title: 'Sur ordinateur',
    steps: [
      ['web', 'Ouvre cette page dans Chrome ou Edge.'],
      ['screen', 'Clique sur l’icône d’installation, dans la barre d’adresse.'],
      ['ok', 'Confirme. Grouik s’ouvre dans sa propre fenêtre.'],
    ],
    note: 'Sur Mac avec Safari : Fichier, puis « Ajouter au Dock ».',
  },
};

/** Installe si le navigateur sait le faire, sinon ouvre le guide de l'appareil demandé. */
export async function install(os = currentDevice().os) {
  const isThisDevice = os === currentDevice().os;
  if (savedPrompt && isThisDevice) {
    const prompt = savedPrompt;
    savedPrompt = null;
    try {
      await prompt.prompt();
      return;
    } catch {
      // Invitation expirée : on se rabat sur le guide.
    }
  }
  showGuide(GUIDES[os], isThisDevice && currentDevice().embedded);
}

function showGuide({ title, steps, note, browser }, isEmbedded) {
  const warning = `Tu es dans le navigateur d’une autre appli. Copie le lien et colle-le dans ${browser}, sinon l’installation n’apparaîtra pas.`;
  const dialog = modal(
    'sheet',
    h('div.big', { svg: pig('bayonne', { mood: 'joie' }) }),
    h('h2', title),
    isEmbedded && h('p.fresh', warning),
    h(
      'ol.steps',
      steps.map(([icon, text]) => h('li', h('span', { svg: ICONS[icon] }), h('p', text))),
    ),
    h('p.best', note),
    h(
      'div.tools',
      h('button.btn', { type: 'button', onclick: () => dialog.close() }, 'Compris'),
      h('button.btn.soft', { type: 'button', onclick: copyLink }, 'Copier le lien'),
    ),
  );
}

async function copyLink() {
  const url = location.href.split('#')[0];
  try {
    await navigator.clipboard.writeText(url);
    toast('Lien copié.');
  } catch {
    toast(url); // copie interdite : on montre au moins l'adresse
  }
}

// --- Bloc de l'accueil ---------------------------------------------------------------------------

/** Bloc affiché en haut de l'accueil, ou null si l'app est déjà installée. */
export function installCard() {
  if (isStandalone()) return null;
  const mine = currentDevice().os;
  const others = Object.keys(GUIDES).filter(os => os !== mine);
  const button = (os, className, label) =>
    h(className, { type: 'button', onclick: () => install(os) }, label);

  return h(
    'section.install',
    h('img', { src: 'icons/icone-192.png', alt: '', width: 76, height: 76 }),
    h(
      'div.why',
      h('h2', 'Ajoute l’app à ton écran d’accueil'),
      h('p', 'Gratuite, en plein écran, même sans réseau.'),
    ),
    h(
      'div.tools',
      button(mine, 'button.btn', `Installer sur ${GUIDES[mine].device}`),
      others.map(os => button(os, 'button.btn.soft', `Sur ${GUIDES[os].device}`)),
    ),
  );
}

/** @param refresh redessine la page une fois l'app installée */
export function watchInstall(refresh) {
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); // c'est notre bouton qui l'ouvrira
    savedPrompt = event;
  });
  addEventListener('appinstalled', () => {
    savedPrompt = null;
    sfx.win();
    boom(innerWidth / 2, innerHeight / 2, 50);
    toast('Le cochon est installé. Il ne partira plus.');
    refresh();
  });
}
