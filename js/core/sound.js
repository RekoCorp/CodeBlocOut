/**
 * Bruitages, fabriqués à la volée avec Web Audio : aucun fichier son à télécharger.
 * Tout passe par `sfx`, sauf les notes de La chorale qui utilisent tone().
 */
import { store } from './store.js';

const SILENCE = 0.0001; // une rampe exponentielle ne peut pas atteindre zéro
let sharedContext;

/** Contexte audio unique, ou null si le son est coupé ou indisponible. */
function audio() {
  if (!store.data.settings.sound) return null;
  try {
    sharedContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (sharedContext.state === 'suspended') sharedContext.resume();
    return sharedContext;
  } catch {
    return null;
  }
}

/** Note simple. `delay` (en secondes) permet d'enchaîner plusieurs notes. */
export function tone(frequency, duration = 0.12, type = 'triangle', volume = 0.12, delay = 0) {
  const context = audio();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

/** Souffle filtré dont la hauteur glisse de `from` à `to` : base de l'explosion et de la chasse. */
function noise({ duration, filterType, from, to, volume, resonance = 1 }) {
  const context = audio();
  if (!context) return;
  const now = context.currentTime;
  const buffer = context.createBuffer(
    1,
    Math.floor(context.sampleRate * duration),
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = filterType;
  filter.Q.value = resonance;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(SILENCE, now + duration);
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(now);
}

/**
 * Voix rauque : une onde en dents de scie dont la fréquence tremble.
 * Le grouik et le pet partagent la même recette, seuls les réglages changent.
 */
function growl({ delay = 0, duration, pitch, wobble, wobbleShape, filter, volume, hold }) {
  const context = audio();
  if (!context) return;
  const start = context.currentTime + delay;
  const end = start + duration;
  const voice = context.createOscillator();
  const tremor = context.createOscillator();
  const tremorDepth = context.createGain();
  const timbre = context.createBiquadFilter();
  const gain = context.createGain();

  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(pitch[0], start);
  voice.frequency.linearRampToValueAtTime(pitch[1], start + duration * pitch[3]);
  voice.frequency.linearRampToValueAtTime(pitch[2], end);
  tremor.type = wobbleShape;
  tremor.frequency.setValueAtTime(wobble.from, start);
  tremor.frequency.linearRampToValueAtTime(wobble.to, end);
  tremorDepth.gain.value = wobble.depth;
  tremor.connect(tremorDepth).connect(voice.frequency);

  timbre.type = filter.type;
  timbre.frequency.value = filter.frequency;
  timbre.Q.value = filter.resonance;
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.025);
  if (hold) gain.gain.setValueAtTime(volume, start + duration * hold);
  gain.gain.exponentialRampToValueAtTime(SILENCE, end);

  voice.connect(timbre).connect(gain).connect(context.destination);
  for (const oscillator of [voice, tremor]) {
    oscillator.start(start);
    oscillator.stop(end);
  }
}

function oink(delay = 0, pitch = 1) {
  growl({
    delay,
    duration: 0.26,
    pitch: [130 * pitch, 290 * pitch, 110 * pitch, 0.35], // départ, sommet, fin, moment du sommet
    wobble: { from: 38, to: 38, depth: 45 },
    wobbleShape: 'sine',
    filter: { type: 'bandpass', frequency: 850 * pitch, resonance: 1.6 },
    volume: 0.4,
  });
}

function fart(length = 1, volume = 1) {
  const base = 75 + Math.random() * 45; // jamais deux fois le même : c'est important
  growl({
    duration: 0.28 * length + Math.random() * 0.16,
    pitch: [base * 1.2, base * 0.6, base * 1.1, 0.7],
    wobble: { from: 34, to: 17, depth: 24 },
    wobbleShape: 'square',
    filter: { type: 'lowpass', frequency: 620, resonance: 4 },
    volume: 0.26 * volume,
    hold: 0.75,
  });
}

/** Vibration du téléphone, si le joueur l'accepte et que l'appareil sait le faire. */
export function buzz(pattern) {
  if (!store.data.settings.vibrate) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Vibration interdite par le navigateur : sans importance.
  }
}

/** Tous les bruitages du site. */
export const sfx = {
  oink,
  fart,
  tap: () => tone(330, 0.06, 'triangle', 0.08),
  good() {
    tone(523, 0.1);
    tone(784, 0.16, 'triangle', 0.12, 0.08);
  },
  bad() {
    tone(150, 0.22, 'sawtooth', 0.07);
    buzz(60);
  },
  boom() {
    noise({ duration: 0.5, filterType: 'lowpass', from: 1400, to: 90, volume: 0.4 });
    tone(70, 0.3, 'sine', 0.3);
    buzz(35);
  },
  flush() {
    noise({
      duration: 1.7,
      filterType: 'bandpass',
      from: 1800,
      to: 160,
      volume: 0.35,
      resonance: 0.7,
    });
    tone(180, 0.5, 'sine', 0.08, 1.2);
    tone(120, 0.5, 'sine', 0.08, 1.5);
  },
  win() {
    [392, 523, 659, 784].forEach((note, i) => tone(note, 0.2, 'triangle', 0.13, i * 0.1));
    oink(0.42, 1.2);
    buzz([30, 40, 60]);
  },
  lose() {
    oink(0, 0.7);
    oink(0.28, 0.55);
    buzz(120);
  },
};
