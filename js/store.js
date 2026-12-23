// Sauvegarde locale. Si le navigateur la refuse, le jeu continue en mémoire.
const KEY = 'grouik.v1';
const blank = () => ({ v: 1, name: '', pig: 'ouest', outfit: '', truffes: 0, done: {}, games: {}, gags: {}, daily: { last: '', streak: 0, best: 0 }, settings: { sound: true, vibrate: true, theme: 'auto' }, levels: {} });
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const num = x => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
/** Toute donnée relue (disque ou fichier importé) passe ici : types forcés, clés inconnues jetées. */
export function clean(raw) {
  const r = obj(raw), b = blank(), key = k => /^[a-z0-9.-]{1,40}$/.test(k) && !['constructor', 'prototype'].includes(k);
  b.name = typeof r.name === 'string' ? r.name.slice(0, 20) : '';
  if (typeof r.pig === 'string' && key(r.pig)) b.pig = r.pig;
  if (['beret', 'toque', 'casque'].includes(r.outfit)) b.outfit = r.outfit;
  b.truffes = Math.min(num(r.truffes), 1e6);
  for (const k of Object.keys(obj(r.done))) if (key(k)) b.done[k] = 1;
  for (const k of Object.keys(obj(r.gags))) if (key(k)) b.gags[k] = 1;
  for (const [k, g] of Object.entries(obj(r.games))) if (key(k)) {
    const best = {};
    for (const [l, s] of Object.entries(obj(obj(g).best))) if (/^\d$/.test(l) && Number.isFinite(s)) best[l] = s;
    b.games[k] = { played: num(g?.played), wins: num(g?.wins), best };
  }
  for (const [k, l] of Object.entries(obj(r.levels))) if (key(k) && Number.isInteger(l) && l >= 0 && l < 10) b.levels[k] = l;
  const d = obj(r.daily);
  b.daily = { last: /^\d{4}-\d\d-\d\d$/.test(d.last) ? d.last : '', streak: num(d.streak), best: num(d.best) };
  const s = obj(r.settings);
  b.settings = { sound: s.sound !== false, vibrate: s.vibrate !== false, theme: ['auto', 'jour', 'nuit'].includes(s.theme) ? s.theme : 'auto' };
  return b;
}
let mem;
export const store = {
  get data() {
    if (!mem) { try { mem = clean(JSON.parse(localStorage.getItem(KEY))); } catch { mem = blank(); } }
    return mem;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); return true; } catch { return false; } },
  replace(raw) { mem = clean(raw); this.save(); },
  reset() { mem = blank(); this.save(); },
  game(id) { return this.data.games[id] ||= { played: 0, wins: 0, best: {} }; },
};
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dayBefore(s) { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d - 1, 12)); }
/** Série en cours : elle vaut encore si le dernier défi date d'aujourd'hui ou d'hier. */
export const liveStreak = (d, today = day()) => d.last === today || d.last === dayBefore(today) ? d.streak : 0;
