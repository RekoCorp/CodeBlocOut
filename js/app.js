import { h, fmt, toast, modal } from './ui.js';
import { pig, BREEDS, breed, truffle, OUTFITS } from './pig.js';
import { store, day, dayBefore, liveStreak } from './store.js';
import { rng, hash } from './rng.js';
import { sfx, buzz } from './sound.js';
import { boom, boomAt, shake, rain } from './fx.js';
import { foire } from './foire.js';
import { news, alive, clearGags, initGags } from './gags.js';
import { intro, slogan } from './intro.js';
import { icon } from './icons.js';
import { GAMES, GROUPS, PAY, better } from './games/index.js';

const $ = id => document.getElementById(id), view = $('vue');
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const total = GAMES.length * 3, doneCount = () => GAMES.reduce((n, g) => n + g.goals.filter((_, i) => store.data.done[`${g.id}.${i}`]).length, 0);
const has = b => store.data.truffes >= b.at, herd = () => BREEDS.filter(has), nextPig = () => BREEDS.find(b => !has(b));
const myPig = () => has(breed(store.data.pig)) ? store.data.pig : 'ouest';
const dressed = () => myPig() + (store.data.outfit ? '+' + store.data.outfit : '');
const DAILY = GAMES.filter(g => g.daily != null);
/** Le tour des jeux change chaque jour, sans jamais tomber deux fois de suite sur le même. */
export function dailyFor(d = day()) { const [y, m, j] = d.split('-').map(Number), n = Math.floor(Date.UTC(y, m - 1, j) / 864e5); return DAILY[(n * 3) % DAILY.length]; }

const TABS = [['', 'Jouer', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['carnet', 'Carnet', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3'], ['troupeau', 'Troupeau', 'M4 13a8 8 0 0116 0 8 6 0 01-16 0zM10 14v1M14 14v1M5 8L4 4l4 2M19 8l1-4-4 2'], ['foire', 'La Foire', 'M4 10l2-6h12l2 6M4 10a2.700 2.700 0 005.300 0 2.700 2.700 0 005.400 0 2.700 2.700 0 005.300 0M6 13v7h12v-7'], ['reglages', 'Réglages', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6']];
function bar(route) {
  $('barre').replaceChildren(h('a.logo', { href: '#/', 'aria-label': 'Grouik, accueil' }, 'Grouik'),
    h('nav', { 'aria-label': 'Navigation' }, TABS.map(([p, t, d]) => h('a', { href: '#/' + p, 'aria-current': route === p ? 'page' : null }, h('span', { svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>` }), t))),
    h('a.purse', { href: '#/troupeau', 'aria-label': plural(store.data.truffes, 'truffe') }, h('span', { svg: truffle() }), String(store.data.truffes)));
}

let installer;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function install() {
  if (installer) { installer.prompt(); await installer.userChoice; installer = null; route(); return; }
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const d = modal('sheet', h('h2', 'Installer Grouik'), h('p', ios ? 'Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ».' : 'Ouvre le menu de ton navigateur, puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'), h('button.btn', { onclick: () => d.close() }, 'Compris'));
}

const QUIPS = {
  win: ['Ton cochon exige désormais qu’on le vouvoie.', 'Un jambon de Bayonne a été ouvert en ton honneur. Par un végétarien, mais l’intention y est.', 'La ferme entière applaudit. Surtout les canards.', 'Même le piment d’Espelette te trouve piquant.', 'On va encadrer ta souris. Ou ton pouce.'],
  lose: ['Ton cochon regarde ailleurs, par politesse.', 'Rien de grave. Le tracteur aussi cale au démarrage.', 'On dira que c’était le vent.', 'Le conseil de la ferme a voté : tu peux recommencer.', 'Même le jambon a sué.'],
};
const quip = (good, r) => { const l = QUIPS[good ? 'win' : 'lose']; return `« ${l[Math.floor(Math.random() * l.length)]} »`; };
/** Vraies réactions, participants anonymes : ni nom, ni pseudo, ni photo. */
const CHAT = [[0, 'C’est bientôt Noël, mais savez c’est bientôt quoi d’autre ?'], [0, 'C’est CodeBlocOut !'], [1, '😂😂😂', 'rire'], [1, 'Tu t’amuses vien'], [2, 'Mais la dingerie']];
const WHO = [['L’éleveur', 'bayonne'], ['Ralouf anonyme n° 1', 'tamworth'], ['Ralouf anonyme n° 2', 'gascon']];
const chat = () => h('section.chat', h('h2', 'Les premières réactions'), h('ul', CHAT.map(([w, t, c], i) => h('li' + (w ? '' : '.moi') + (c ? '.' + c : ''), h('span.tete', { svg: pig(WHO[w][1], { mood: 'joie' }) }), h('div', (!i || CHAT[i - 1][0] !== w) && h('small', WHO[w][0]), h('p', t))))), h('p.best', 'Conversation authentique. Les raloufs ont souhaité garder l’anonymat.'));
function home() {
  const s = store.data, dg = dailyFor(), did = s.daily.last === day(), streak = liveStreak(s.daily), nb = nextPig();
  let eyes; const pupils = [0, 1].map(() => h('i')), snout = h('button.snout', { type: 'button', 'aria-label': `Lancer le défi du jour : ${dg.name}`, onclick: () => { if (snout.disabled) return; snout.disabled = true; sfx.oink(); snout.classList.add('squish'); setTimeout(() => { sfx.boom(); boomAt(snout, 40); shake(); }, 220); setTimeout(() => { if (snout.isConnected) location.hash = '#/defi'; }, 800); } }, h('i'), h('i'));
  const face = h('section.face', h('div.ear.l'), h('div.ear.r'), slogan('h1'), h('div.eyes', eyes = pupils.map((p, i) => h('button', { type: 'button', 'aria-label': i ? 'Œil droit' : 'Œil gauche' }, p))), snout,
    h('div.pitch', h('h2', 'Appuie sur le groin'), h('p', did ? `Défi du jour réussi : ${dg.name}. Tu peux le rejouer.` : `Défi du jour : ${dg.name}. ${dg.tag}`), h('p.streak', streak ? `Série en cours : ${plural(streak, 'jour')}` : 'Une nouvelle partie chaque matin, la même pour tous.')));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) face.addEventListener('pointermove', e => pupils.forEach(p => { const r = p.parentNode.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); p.style.transform = `translate(${Math.cos(a) * 26}%,${Math.sin(a) * 26}%)`; }));
  alive(face, eyes);
  const card = g => { const n = g.goals.filter((_, i) => s.done[`${g.id}.${i}`]).length; return h('a.card', { href: '#/jeu/' + g.id }, h('span.pic', { svg: icon(g.id) }), h('strong', g.name), h('span.tag', g.tag), h('span.dots', { 'aria-label': `${n} mission${n > 1 ? 's' : ''} sur 3` }, [0, 1, 2].map(i => h('i' + (i < n ? '.on' : ''))))); };
  view.replaceChildren(face, h('div.wrap', news(), chat(), !standalone() && h('div.install', h('p', 'Garde Grouik sur ton écran d’accueil. Il marche aussi sans réseau.'), h('button.btn', { type: 'button', onclick: install }, 'Installer l’app')),
    Object.entries(GROUPS).map(([k, t]) => h('section', h('h2', t), h('div.cards', GAMES.filter(g => g.group === k).map(card)))),
    nb && h('a.next', { href: '#/troupeau' }, h('span.shade', { svg: pig(nb) }), h('span', `Encore ${plural(nb.at - s.truffes, 'truffe')} avant l’arrivée d’un nouveau cochon.`)), h('footer', h('p', h('strong', 'Grouik est un jeu et une blague.'), ' Gratuit, sans pub, sans compte. Aucun vrai cochon, beaucoup de faux caca.'))));
}

function carnet() {
  const s = store.data;
  view.replaceChildren(h('div.wrap', h('h1', 'Carnet de missions'), h('p.lead', `${plural(doneCount(), 'mission')} sur ${total}. Chacune rapporte des truffes, et les truffes attirent de nouveaux cochons.`), h('progress', { max: total, value: doneCount(), 'aria-label': 'Missions réussies' }),
    h('div.notes', GAMES.map(g => { const st = store.game(g.id), best = Object.entries(st.best); return h('article', h('a', { href: '#/jeu/' + g.id }, h('span.pic', { svg: icon(g.id) }), h('h2', g.name)), h('ul', g.goals.map(([t], i) => { const ok = s.done[`${g.id}.${i}`]; return h('li' + (ok ? '.ok' : ''), { 'aria-label': `${t}, ${ok ? 'réussi' : 'à faire'}` }, h('span', t), h('b', ok ? 'Fait' : '+' + PAY[i])); })), h('p.best', best.length ? 'Records : ' + best.map(([l, v]) => `${g.levels[l]} ${fmt[g.score](v)}`).join(', ') : st.played ? `${plural(st.wins, 'victoire')} en ${plural(st.played, 'partie')}` : 'Pas encore joué')); }))));
}

function troupeau() {
  const mine = myPig(), nb = nextPig();
  view.replaceChildren(h('div.wrap', h('h1', 'Ton troupeau'), h('p.lead', nb ? `${plural(herd().length, 'cochon')} sur ${BREEDS.length}. Le prochain arrive à ${nb.at} truffes.` : 'Le troupeau est au complet. Chapeau.'), h('p', 'Le cochon choisi t’accompagne dans les jeux.'),
    h('div.levels', { role: 'group', 'aria-label': 'Tenue' }, Object.entries(OUTFITS).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(store.data.outfit === k), onclick: () => { store.data.outfit = k; store.save(); sfx.oink(); troupeau(); } }, t))),
    h('div.herd', BREEDS.map(b => has(b) ? h('button.pigcard' + (b.id === mine ? '.on' : ''), { type: 'button', 'aria-pressed': String(b.id === mine), onclick: () => { store.data.pig = b.id; store.save(); sfx.oink(); troupeau(); } }, h('span', { svg: pig(b.id === mine ? dressed() : b.id, { mood: b.id === mine ? 'joie' : 'calme' }) }), h('strong', b.name), h('small', b.fact)) : h('div.pigcard.locked', h('span.shade', { svg: pig(b) }), h('strong', 'Mystère'), h('small', `À ${b.at} truffes`))))));
}

function theme() { const t = store.data.settings.theme; document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'nuit' : 'jour') : t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

function reglages() {
  const s0 = store.data, s = s0.settings, sw = (k, t) => h('label.row', h('span', t), h('input', { type: 'checkbox', role: 'switch', checked: s[k], onchange: e => { s[k] = e.target.checked; store.save(); if (s[k]) k === 'sound' ? sfx.oink() : buzz(40); } }));
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 2e5) throw 0; const j = JSON.parse(await f.text()); if (j?.v !== 1) throw 0; store.replace(j); theme(); route(); toast('Sauvegarde restaurée.'); } catch { toast('Ce fichier n’est pas une sauvegarde Grouik.'); } } });
  const save = () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(store.data)], { type: 'application/json' })), download: `grouik-${day()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const wipe = () => { const d = modal('sheet', h('h2', 'Tout effacer ?'), h('p', 'Truffes, records, missions et cochons seront perdus. Exporte une sauvegarde avant, au cas où.'), h('div.tools', h('button.btn.soft', { onclick: () => d.close() }, 'Garder'), h('button.btn.danger', { onclick: () => { d.close(); store.reset(); theme(); route(); toast('Tout est effacé.'); } }, 'Tout effacer'))); };
  view.replaceChildren(h('div.wrap.narrow', h('h1', 'Réglages'), h('label.row', h('span', 'Ton nom au classement'), h('input.name', { maxlength: 20, value: s0.name, placeholder: 'Toi', autocomplete: 'off', onchange: e => { s0.name = e.target.value.trim(); store.save(); } })), sw('sound', 'Sons'), sw('vibrate', 'Vibrations'),
    h('label.row', h('span', 'Apparence'), h('select', { onchange: e => { s.theme = e.target.value; store.save(); theme(); } }, [['auto', 'Comme l’appareil'], ['jour', 'Jour'], ['nuit', 'Nuit']].map(([v, t]) => h('option', { value: v, selected: s.theme === v }, t)))),
    h('h2', 'Sauvegarde'), h('p', 'Ta progression reste sur cet appareil. Exporte-la pour la passer du téléphone au PC.'), h('div.tools', h('button.btn', { type: 'button', onclick: save }, 'Exporter'), h('button.btn.soft', { type: 'button', onclick: () => file.click() }, 'Importer'), file, h('button.btn.soft', { type: 'button', onclick: wipe }, 'Tout effacer')),
    !standalone() && [h('h2', 'Application'), h('button.btn', { type: 'button', onclick: install }, 'Installer l’app')]));
}

let stop = () => {};
function play(g, daily) {
  const s = store.data, levels = g.levels; let level = daily ? g.daily : Math.min(s.levels[g.id] ?? 0, levels.length - 1);
  const stats = h('dl.stats', { 'aria-label': 'Partie en cours' }), field = h('div.field'), record = h('p.best');
  const pick = daily ? h('p.badge', `Défi du jour, niveau ${levels[level]}`) : h('div.levels', { role: 'group', 'aria-label': 'Niveau' }, levels.map((t, i) => h('button', { type: 'button', onclick: () => { level = i; s.levels[g.id] = i; store.save(); start(); } }, t)));
  const goals = h('ul.goals');
  view.replaceChildren(h('div.game', h('div.top', h('a.back', { href: '#/', 'aria-label': 'Retour aux jeux', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>' }), h('h1', g.name), h('button.btn.soft', { type: 'button', onclick: () => start() }, 'Recommencer')),
    h('div.play', pick, stats, field), h('aside', h('h2', 'Règles'), h('ol', g.rules.map(r => h('li', r))), h('h2', 'Missions'), goals, record)));
  function side() { goals.replaceChildren(...g.goals.map(([t], i) => { const ok = s.done[`${g.id}.${i}`]; return h('li' + (ok ? '.ok' : ''), h('span', t), h('b', ok ? 'Fait' : '+' + PAY[i])); })); const b = store.game(g.id).best[level]; record.textContent = g.score && b != null ? `Ton record (${levels[level]}) : ${fmt[g.score](b)}` : ''; }
  function start() {
    stop(); field.replaceChildren(); [...pick.children].forEach((b, i) => b.setAttribute('aria-pressed', i === level)); side();
    const ac = new AbortController(), timers = new Set(); let shown = {}, sec = 0, base = 0, run = false, raf = 0, dialog;
    const now = () => Math.floor(sec + (run ? (performance.now() - base) / 1000 : 0));
    const paint = () => { const o = g.score === 'temps' || run || sec ? { ...shown, Temps: fmt.temps(now()) } : shown; stats.replaceChildren(...Object.entries(o).map(([k, v]) => h('div', h('dt', k), h('dd', String(v))))); };
    const api = {
      dead: false, level, pig: dressed(), sfx, buzz, toast, rng: rng(daily ? hash(day() + g.id) : undefined), stats(o) { shown = o; paint(); },
      on(t, e, f) { t.addEventListener(e, f, { signal: ac.signal }); },
      after(ms, f) { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; },
      frame(f) { const loop = t => { f(t); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); },
      clock: { start() { if (!run && !document.hidden) { run = true; base = performance.now(); } }, stop() { sec += run ? (performance.now() - base) / 1000 : 0; run = false; paint(); }, add(n) { sec += n; paint(); }, get value() { return now(); } },
      finish(r, wait = 300) { api.after(wait, () => { dialog = end({ ...r, level }); }); },
    };
    let held = false; api.on(document, 'visibilitychange', () => { if (document.hidden && run) { api.clock.stop(); held = true; } else if (!document.hidden && held) { held = false; api.clock.start(); } });
    const tick = setInterval(() => run && paint(), 250);
    stop = () => { api.dead = true; ac.abort(); clearInterval(tick); cancelAnimationFrame(raf); timers.forEach(clearTimeout); dialog?.open && dialog.close(); stop = () => {}; };
    g.mount(field, api);
  }
  function end(r) {
    const lines = []; let gain = 0; const before = herd().length, st = store.game(g.id), ok = g.endless ? r.score > 0 : r.win;
    if (!r.duo) {
      st.played++; if (r.win) st.wins++;
      if (g.score && r.score != null && ok && better(g, r.score, st.best[level])) { if (st.best[level] != null) lines.push('Nouveau record !'); st.best[level] = r.score; }
      g.goals.forEach(([t, test], i) => { const k = `${g.id}.${i}`; if (!s.done[k] && (g.endless || r.win) && test(r)) { s.done[k] = 1; gain += PAY[i]; lines.push(`Mission réussie : ${t}`); } });
      if (ok) gain += 2;
      if (daily && ok && s.daily.last !== day()) { s.daily.streak = s.daily.last === dayBefore(day()) ? s.daily.streak + 1 : 1; s.daily.last = day(); s.daily.best = Math.max(s.daily.best, s.daily.streak); gain += 15; lines.push(`Défi du jour réussi, série de ${plural(s.daily.streak, 'jour')}`); }
      s.truffes += gain; store.save(); bar('jeu'); side();
    }
    const fresh = BREEDS.slice(before, herd().length), good = r.duo || ok; good ? sfx.win() : r.win === null ? sfx.oink() : sfx.lose();
    const title = r.title || (r.win ? 'Gagné !' : r.win === null ? 'Égalité' : 'Raté');
    const share = async () => { const t = `Grouik, défi du ${new Date().toLocaleDateString('fr-FR')} : ${g.name}${g.score ? ', ' + fmt[g.score](r.score) : ''}. Série : ${plural(s.daily.streak, 'jour')}.`; try { if (navigator.share) await navigator.share({ text: t, url: location.href.split('#')[0] }); else { await navigator.clipboard.writeText(t); toast('Résultat copié.'); } } catch { /* partage annulé */ } };
    const d = modal('sheet', h('div.big', { svg: pig(fresh[0]?.id || dressed(), { mood: good ? 'joie' : 'triste' }) }), h('h2', title), h('p', r.text), h('p.quip', quip(good, r)), g.score && ok && r.score != null && h('p.score', fmt[g.score](r.score)), lines.length > 0 && h('ul.lines', lines.map(l => h('li', l))), gain > 0 && h('p.gain', h('span', { svg: truffle() }), `+${plural(gain, 'truffe')}`), fresh.map(b => h('p.fresh', `${b.name} rejoint ton troupeau !`)),
      h('div.tools', h('button.btn', { autofocus: true, onclick: () => { d.close(); start(); } }, daily && ok ? 'Refaire' : 'Rejouer'), daily && ok && h('button.btn.soft', { onclick: share }, 'Partager'), h('button.btn.soft', { onclick: () => { d.close(); location.hash = '#/'; } }, 'Autres jeux')));
    if (good) { sfx.boom(); boom(innerWidth / 2, innerHeight * .4, lines.length ? 70 : 40); } else { rain(28); setTimeout(() => sfx.fart(1.4), 500); }
    return d;
  }
  start();
}

function route() {
  stop(); document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const [, p = '', id] = location.hash.split('/'), g = GAMES.find(x => x.id === id);
  clearGags(!p || !['jeu', 'defi', 'carnet', 'troupeau', 'reglages', 'foire'].includes(p)); document.body.classList.toggle('playing', p === 'jeu' || p === 'defi'); bar(p);
  if (p === 'jeu' && g) play(g); else if (p === 'defi') play(dailyFor(), true); else ({ carnet, troupeau, reglages, foire: () => view.replaceChildren(foire(dressed())) }[p] || home)();
  document.title = (p === 'jeu' && g ? g.name + ', ' : '') + 'Grouik'; scrollTo(0, 0); 
}
addEventListener('hashchange', () => { route(); view.focus({ preventScroll: true }); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
addEventListener('appinstalled', () => { installer = null; toast('Grouik est installé.'); route(); });
initGags(); theme(); route(); if (!location.hash || location.hash === '#/') intro();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && document.querySelector('link[rel=manifest]')) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.register('sw.js').then(r => { const offer = w => w && had && toast('Une nouvelle version est prête.', { label: 'Mettre à jour', run: () => { once = true; w.postMessage('go'); } }); offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => w.state === 'installed' && offer(w)); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (once) location.reload(); });
}
