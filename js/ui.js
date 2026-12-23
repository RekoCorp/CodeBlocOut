/** h('button.btn', {onclick}, 'texte', noeud). Les chaînes deviennent du texte, jamais du HTML. */
export function h(sel, props, ...kids) {
  if (props instanceof Node || Array.isArray(props) || typeof props !== 'object' || props === null) { kids.unshift(props); props = {}; }
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'svg') e.innerHTML = v; // réservé aux dessins internes
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return e;
}
export const fmt = {
  temps: s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  coups: n => `${n} coup${n > 1 ? 's' : ''}`, points: n => `${n} pt${n > 1 ? 's' : ''}`, cochons: n => `${n} cochon${n > 1 ? 's' : ''}`,
};
export function toast(msg, action) {
  const box = document.getElementById('toasts');
  const t = h('div.toast', h('span', msg), action && h('button.link', { onclick: () => { t.remove(); action.run(); } }, action.label));
  box.append(t); if (!action) setTimeout(() => t.remove(), 3200);
}
export function modal(cls, ...kids) {
  const d = h('dialog.' + cls, kids); document.body.append(d);
  d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
/** Grille de boutons : clic, clic droit ou appui long (onAlt), flèches du clavier. */
export function grid(api, { rows, cols, cls = '', label, make, onTap, onAlt }) {
  const g = h('div.grid', { style: `--r:${rows};--c:${cols}`, role: 'group', 'aria-label': label });
  if (cls) g.classList.add(...cls.split(' '));
  const cells = Array.from({ length: rows * cols }, (_, i) => { const b = h('button.cell', { type: 'button', 'data-i': i, tabindex: i ? -1 : 0 }); make?.(b, i); g.append(b); return b; });
  const at = e => { const b = e.target.closest('.cell'); return b && g.contains(b) ? +b.dataset.i : -1; };
  let press = 0, mute = false, x0, y0;
  g.addEventListener('click', e => { if (mute) { mute = false; return; } const i = at(e); if (i >= 0) onTap(i); });
  if (onAlt) {
    g.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType !== 'touch' && !mute) { const i = at(e); if (i >= 0) onAlt(i); } });
    g.addEventListener('pointerdown', e => { mute = false; if (e.pointerType === 'mouse') return; const i = at(e); x0 = e.clientX; y0 = e.clientY; clearTimeout(press); press = setTimeout(() => { mute = true; if (i >= 0 && !api.dead) onAlt(i); }, 380); });
    g.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(press); });
    for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => clearTimeout(press));
  }
  g.addEventListener('focusin', e => { const i = at(e); if (i >= 0) cells.forEach((c, j) => { c.tabIndex = i === j ? 0 : -1; }); });
  g.addEventListener('keydown', e => {
    const i = at(e), d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (i < 0 || !d) return; e.preventDefault();
    let r = Math.floor(i / cols), c = i % cols;
    do { r += d[0]; c += d[1]; } while (r >= 0 && r < rows && c >= 0 && c < cols && cells[r * cols + c].classList.contains('void'));
    if (r >= 0 && r < rows && c >= 0 && c < cols) cells[r * cols + c].focus();
  });
  return { el: g, cells };
}
export const DIRS = { haut: [-1, 0], bas: [1, 0], gauche: [0, -1], droite: [0, 1] };
/** Une direction, quel que soit l'appareil : flèches, ZQSD/WASD, glissé du doigt ou croix tactile. */
export function steer(api, el, cb) {
  const keys = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', z: 'haut', w: 'haut', s: 'bas', q: 'gauche', a: 'gauche', d: 'droite' };
  api.on(window, 'keydown', e => { const k = keys[e.key]; if (k && !e.ctrlKey && !e.metaKey && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); cb(k); } });
  let p = null; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; try { el.setPointerCapture(e.pointerId); } catch { /* facultatif */ } });
  el.addEventListener('pointermove', e => {
    if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'droite' : 'gauche') : (dy > 0 ? 'bas' : 'haut')); p = null;
  });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { p = null; });
  const arrow = { haut: 'M12 5l8 12H4z', bas: 'M12 19L4 7h16z', gauche: 'M5 12l12-8v16z', droite: 'M19 12L7 20V4z' };
  return h('div.dpad', Object.keys(DIRS).map(k => h('button.' + k, { type: 'button', 'aria-label': k, svg: `<svg viewBox="0 0 24 24"><path d="${arrow[k]}" fill="currentColor"/></svg>`, onpointerdown: e => { e.preventDefault(); cb(k); }, onclick: e => { if (!e.detail) cb(k); } })));
}
