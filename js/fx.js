// Explosions : un seul canvas, au-dessus de tout, éteint dès que le dernier jambon est retombé.
import { pig, poop } from './pig.js';
const svg = (b, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="${vb}">${b}</svg>`;
export const ham = '<path d="M66 60l18 18" stroke="#fff4ee" stroke-width="11" stroke-linecap="round"/><circle cx="83" cy="86" r="7" fill="#fff4ee"/><circle cx="90" cy="78" r="7" fill="#fff4ee"/><path d="M12 38C12 16 34 6 52 14c18 8 28 28 20 46-8 14-24 14-38 8C20 62 12 54 12 38z" fill="#b5473f"/><path d="M20 38c0-14 14-20 26-15 13 5 21 19 16 31-6 9-17 8-26 4-9-3-16-9-16-20z" fill="#ef9a94"/><circle cx="40" cy="38" r="7" fill="#fff4ee"/>';
const chili = '<path d="M30 22c30 0 50 24 56 62-34-4-66-22-66-48 0-8 4-14 10-14z" fill="#d2261f"/><path d="M28 26C22 20 20 14 22 8" stroke="#2e6b45" stroke-width="9" stroke-linecap="round" fill="none"/>';
const cloud = '<g fill="#fff4ee"><circle cx="34" cy="56" r="24"/><circle cx="62" cy="44" r="26"/><circle cx="68" cy="66" r="20"/></g>', star = '<path d="M50 4l11 28 30-6-18 24 18 24-30-6-11 28-11-28-30 6 18-24L9 26l30 6z" fill="#f2c230"/>';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let cv, g, imgs, bits = [], raf = 0, last = 0;
function setup() {
  if (cv) return; cv = document.createElement('canvas'); cv.id = 'boum'; cv.setAttribute('aria-hidden', 'true'); if ('popover' in cv) cv.popover = 'manual'; document.body.append(cv); g = cv.getContext('2d');
  const face = pig('ouest', { mood: 'joie', attrs: 'xmlns="http://www.w3.org/2000/svg" width="96" height="96"' });
  imgs = Object.fromEntries(Object.entries({ ham: svg(ham), chili: svg(chili), cloud: svg(cloud), star: svg(star), gas: svg(cloud.replace('#fff4ee', '#b9cf5a')), poop: poop('xmlns="http://www.w3.org/2000/svg" width="96" height="96"'), face }).map(([k, s]) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(s); return [k, i]; }));
}
function loop(t) {
  const dt = Math.min((t - last) / 1000, .04); last = t; g.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 80);
  for (const b of bits) { b.vy += soft(b.k) ? 0 : 1300 * dt; b.vx *= soft(b.k) ? .92 : .995; if (soft(b.k)) { b.vy *= .92; b.s *= 1 + dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const i = imgs[b.k]; if (!i.complete || !i.naturalWidth) continue; g.save(); g.globalAlpha = Math.min(1, b.life * (soft(b.k) ? 1.6 : 3)); g.translate(b.x, b.y); g.rotate(b.a); g.drawImage(i, -b.s / 2, -b.s / 2, b.s, b.s); g.restore(); }
  if (bits.length) raf = requestAnimationFrame(loop); else { raf = 0; try { cv.hidePopover?.(); } catch { /* déjà fermé */ } }
}
const soft = k => k === 'cloud' || k === 'gas';
function open() {
  setup(); const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0);
  try { if (cv.matches(':popover-open')) cv.hidePopover(); cv.showPopover?.(); } catch { /* vieux navigateur : simple calque */ }
}
const go = () => { bits = bits.slice(-260); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
/** Averse depuis le haut de l'écran. */
export function rain(n = 40, kinds = ['poop']) { if (calm() || document.hidden) return; open(); for (let i = 0; i < n; i++) bits.push({ k: kinds[i % kinds.length], x: Math.random() * innerWidth, y: -40 - Math.random() * innerHeight * .9, vx: (Math.random() - .5) * 60, vy: 60 + Math.random() * 160, a: Math.random() * 6, va: (Math.random() - .5) * 8, s: 30 + Math.random() * 38, life: 4 }); go(); }
export function boom(x = innerWidth / 2, y = innerHeight / 2, n = 26, kinds = ['ham', 'chili', 'star', 'face']) {
  if (calm() || document.hidden) return; open();
  for (let i = 0; i < n + 6; i++) { const c = i >= n, a = Math.random() * 6.283, v = c ? 60 + Math.random() * 260 : 200 + Math.random() * 620; bits.push({ k: c ? (kinds.includes('gas') ? 'gas' : 'cloud') : kinds[i % kinds.length], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (c ? 0 : 320), a, va: (Math.random() - .5) * 14, s: c ? 60 : 24 + Math.random() * 30, life: c ? .8 : 2.4 }); }
  go();
}
export const boomAt = (el, n, k) => { const r = el.getBoundingClientRect(); boom(r.left + r.width / 2, r.top + r.height / 2, n, k); };
export function shake() { if (calm()) return; const v = document.getElementById('vue'); v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake'); setTimeout(() => v.classList.remove('shake'), 450); }
