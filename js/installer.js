// Installation : invite native si le navigateur la propose, sinon un guide pas à pas par appareil.
import { h, modal, toast } from './ui.js'; import { pig } from './pig.js'; import { sfx } from './sound.js'; import { boom } from './fx.js';
let prompt = null;
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** Devine l'appareil. `embedded` : navigateur intégré à une messagerie, d'où l'on ne peut souvent pas installer. */
export function detect(ua, platform = '', touch = 0) {
  const ios = /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && touch > 1), android = /Android/.test(ua);
  return { os: ios ? 'iphone' : android ? 'android' : 'pc', embedded: /FBAN|FBAV|Instagram|Twitter|Snapchat|Messenger|TikTok|musical_ly|Line\//i.test(ua) || (android && /; wv\)/.test(ua)) };
}
const here = () => detect(navigator.userAgent, navigator.platform, navigator.maxTouchPoints), S = b => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const I = { share: S('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'), add: S('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'), dots: S('<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>'), ok: S('<path d="M5 13l5 5 9-12"/>'), web: S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>'), screen: S('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10l3 3 3-3M8 21h8"/>') };
const GUIDE = {
  iphone: ['Sur iPhone et iPad', [['web', 'Ouvre cette page dans Safari.'], ['share', 'Touche le bouton Partager. S’il est caché, regarde dans le menu ••• de Safari.'], ['add', 'Fais défiler et choisis « Sur l’écran d’accueil ».'], ['ok', 'Touche « Ajouter ». Le cochon est chez toi.']], 'Apple ne permet pas d’installation en un seul bouton : il faut ces quelques gestes.'],
  android: ['Sur Android', [['web', 'Ouvre cette page dans Chrome.'], ['dots', 'Touche le menu à trois points, en haut à droite.'], ['add', 'Choisis « Ajouter à l’écran d’accueil » ou « Installer l’application ».'], ['ok', 'Confirme. Le cochon est chez toi.']], 'Avec un autre navigateur, le menu peut être placé ailleurs.'],
  pc: ['Sur ordinateur', [['web', 'Ouvre cette page dans Chrome ou Edge.'], ['screen', 'Clique sur l’icône d’installation, dans la barre d’adresse.'], ['ok', 'Confirme. Grouik s’ouvre dans sa propre fenêtre.']], 'Sur Mac avec Safari : Fichier, puis « Ajouter au Dock ».'],
};
async function copy() { try { await navigator.clipboard.writeText(location.href.split('#')[0]); toast('Lien copié.'); } catch { toast(location.href.split('#')[0]); } }
export async function install(os) {
  const me = here(); os ||= me.os;
  if (prompt && os === me.os) { const p = prompt; prompt = null; try { await p.prompt(); await p.userChoice; } catch { /* invite expirée */ } return; }
  const [title, steps, note] = GUIDE[os], d = modal('sheet', h('div.big', { svg: pig('bayonne', { mood: 'joie' }) }), h('h2', title),
    me.embedded && os === me.os && h('p.fresh', `Tu es dans le navigateur d’une autre appli. Copie le lien et colle-le dans ${os === 'iphone' ? 'Safari' : 'Chrome'}, sinon l’installation n’apparaîtra pas.`),
    h('ol.steps', steps.map(([i, t]) => h('li', h('span', { svg: I[i] }), h('p', t)))), h('p.best', note),
    h('div.tools', h('button.btn', { type: 'button', onclick: () => d.close() }, 'Compris'), h('button.btn.soft', { type: 'button', onclick: copy }, 'Copier le lien')));
}
export function installCard() {
  if (standalone()) return null; const me = here().os, names = { android: 'Sur Android', iphone: 'Sur iPhone', pc: 'Sur PC' }, order = [me, ...Object.keys(names).filter(k => k !== me)];
  return h('section.install', h('img', { src: 'icons/icone-192.png', alt: '', width: 76, height: 76 }), h('div.why', h('h2', 'Mets le cochon sur ton écran d’accueil'), h('p', 'Une vraie icône, en plein écran, même sans réseau. Et sans passer par un magasin d’applications.')),
    h('div.tools', order.map(k => h('button.btn' + (k === me ? '' : '.soft'), { type: 'button', onclick: () => install(k) }, k === me ? `Installer ${names[k].toLowerCase().replace('iphone', 'iPhone').replace('android', 'Android').replace('pc', 'PC')}` : names[k]))));
}
export function watchInstall(refresh) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { prompt = null; sfx.win(); boom(innerWidth / 2, innerHeight / 2, 50); toast('Le cochon est installé. Il ne partira plus.'); refresh(); });
}
