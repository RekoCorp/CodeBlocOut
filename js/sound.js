import { store } from './store.js';
let ac;
function ctx() {
  if (!store.data.settings.sound) return null;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; }
}
export function tone(f, d = .12, type = 'triangle', vol = .12, when = 0) {
  const c = ctx(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
}
function oink(when = 0, pitch = 1) {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + when, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(130 * pitch, t); o.frequency.exponentialRampToValueAtTime(290 * pitch, t + .09); o.frequency.exponentialRampToValueAtTime(110 * pitch, t + .24);
  lfo.frequency.value = 38; lg.gain.value = 45; lfo.connect(lg).connect(o.frequency);
  f.type = 'bandpass'; f.frequency.value = 850 * pitch; f.Q.value = 1.6;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.4, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .26);
  o.connect(f).connect(g).connect(c.destination); o.start(t); lfo.start(t); o.stop(t + .27); lfo.stop(t + .27);
}
export const buzz = ms => { if (store.data.settings.vibrate) try { navigator.vibrate?.(ms); } catch { /* non géré */ } };
function hiss(d, f0, f1, vol, q = 1) { const c = ctx(); if (!c) return; const t = c.currentTime, n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(c.destination); s.start(t); }
function fart(len = 1, vol = 1) {
  const c = ctx(); if (!c) return; const t = c.currentTime, d = .28 * len + Math.random() * .16, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), p = 75 + Math.random() * 45;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.2, t); o.frequency.linearRampToValueAtTime(p * .6, t + d * .7); o.frequency.linearRampToValueAtTime(p * 1.1, t + d); l.type = 'square'; l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(17, t + d); lg.gain.value = 24; l.connect(lg).connect(o.frequency);
  f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 4; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.26 * vol, t + .02); g.gain.setValueAtTime(.26 * vol, t + d * .75); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(f).connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d);
}
export const sfx = {
  fart, flush: () => { hiss(1.7, 1800, 160, .35, .7); tone(180, .5, 'sine', .08, 1.2); tone(120, .5, 'sine', .08, 1.5); },
  boom: () => {
    const c = ctx(); buzz(35); if (!c) return; const t = c.currentTime, n = c.sampleRate * .5, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(90, t + .45); g.gain.value = .45; s.connect(f).connect(g).connect(c.destination); s.start(t); tone(70, .3, 'sine', .3);
  },
  tap: () => tone(330, .06, 'triangle', .08), good: () => { tone(523, .1); tone(784, .16, 'triangle', .12, .08); },
  bad: () => { tone(150, .22, 'sawtooth', .07); buzz(60); }, oink,
  win: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, .2, 'triangle', .13, i * .1)); oink(.42, 1.2); buzz([30, 40, 60]); },
  lose: () => { oink(0, .7); oink(.28, .55); buzz(120); },
};
