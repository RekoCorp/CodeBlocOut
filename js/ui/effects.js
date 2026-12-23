/**
 * Explosions et averses.
 *
 * Un seul canvas transparent couvre l'écran. Chaque morceau qui vole est une « particule »
 * avec une position, une vitesse et une durée de vie. La boucle s'arrête dès que tout est
 * retombé : au repos, les effets ne consomment rien.
 */
import { pig, poop } from '../art/pig.js';
import { bringToFront, prefersCalm } from './dom.js';

const MAX_PARTICLES = 260; // au-delà, les plus anciennes disparaissent
const GRAVITY = 1300; // pixels par seconde, par seconde
const SVG_SIZE = 'xmlns="http://www.w3.org/2000/svg" width="96" height="96"';

// --- Dessins ---------------------------------------------------------------------------------
export const ham =
  '<path d="M66 60l18 18" stroke="#fff4ee" stroke-width="11" stroke-linecap="round"/><circle cx="83" cy="86" r="7" fill="#fff4ee"/><circle cx="90" cy="78" r="7" fill="#fff4ee"/><path d="M12 38C12 16 34 6 52 14c18 8 28 28 20 46-8 14-24 14-38 8C20 62 12 54 12 38z" fill="#b5473f"/><path d="M20 38c0-14 14-20 26-15 13 5 21 19 16 31-6 9-17 8-26 4-9-3-16-9-16-20z" fill="#ef9a94"/><circle cx="40" cy="38" r="7" fill="#fff4ee"/>';
const chili =
  '<path d="M30 22c30 0 50 24 56 62-34-4-66-22-66-48 0-8 4-14 10-14z" fill="#d2261f"/><path d="M28 26C22 20 20 14 22 8" stroke="#2e6b45" stroke-width="9" stroke-linecap="round" fill="none"/>';
const cloud =
  '<g fill="#fff4ee"><circle cx="34" cy="56" r="24"/><circle cx="62" cy="44" r="26"/><circle cx="68" cy="66" r="20"/></g>';
const star =
  '<path d="M50 4l11 28 30-6-18 24 18 24-30-6-11 28-11-28-30 6 18-24L9 26l30 6z" fill="#f2c230"/>';

let canvas = null;
let context = null;
let images = {};
let particles = [];
let frameId = 0;
let previousTime = 0;

/** Les nuages flottent et s'étalent. Tout le reste retombe. */
const isGas = kind => kind === 'cloud' || kind === 'gas';

/** Prépare le canvas et les images, à la première explosion seulement. */
function setup() {
  canvas = document.createElement('canvas');
  canvas.id = 'boum';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  context = canvas.getContext('2d');

  const toImage = markup => {
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(markup)}`;
    return image;
  };
  const wrap = shapes => `<svg ${SVG_SIZE} viewBox="0 0 100 100">${shapes}</svg>`;
  images = {
    ham: toImage(wrap(ham)),
    chili: toImage(wrap(chili)),
    star: toImage(wrap(star)),
    cloud: toImage(wrap(cloud)),
    gas: toImage(wrap(cloud.replace('#fff4ee', '#b9cf5a'))), // le même nuage, en moins frais
    poop: toImage(poop(SVG_SIZE)),
    face: toImage(pig('ouest', { mood: 'joie', attrs: SVG_SIZE })),
  };
}

/** Lance les particules et réveille la boucle si elle dormait. */
function launch(newParticles) {
  if (!canvas) setup();
  const ratio = Math.min(devicePixelRatio || 1, 2); // net sur écran fin, sans excès de calcul
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  bringToFront(canvas);

  particles = [...particles, ...newParticles].slice(-MAX_PARTICLES);
  if (!frameId) {
    previousTime = performance.now();
    frameId = requestAnimationFrame(animate);
  }
}

function animate(time) {
  // Durée bornée : après une pause, rien ne fait un bond à travers l'écran.
  const seconds = Math.max(0, Math.min((time - previousTime) / 1000, 0.04));
  previousTime = time;
  context.clearRect(0, 0, innerWidth, innerHeight);

  for (const particle of particles) {
    move(particle, seconds);
    draw(particle);
  }
  particles = particles.filter(({ life, y }) => life > 0 && y < innerHeight + 80);

  if (particles.length) {
    frameId = requestAnimationFrame(animate);
  } else {
    frameId = 0;
    if ('popover' in canvas && canvas.matches(':popover-open')) canvas.hidePopover();
  }
}

function move(particle, seconds) {
  particle.life -= seconds;
  if (isGas(particle.kind)) {
    particle.speedX *= 0.92;
    particle.speedY *= 0.92;
    particle.size *= 1 + seconds;
  } else {
    particle.speedX *= 0.995;
    particle.speedY += GRAVITY * seconds;
  }
  particle.x += particle.speedX * seconds;
  particle.y += particle.speedY * seconds;
  particle.angle += particle.spin * seconds;
}

function draw({ kind, x, y, angle, size, life }) {
  const image = images[kind];
  if (life <= 0 || !image.complete || !image.naturalWidth) return;
  context.save();
  context.globalAlpha = Math.min(1, life * (isGas(kind) ? 1.6 : 3)); // fondu en fin de vie
  context.translate(x, y);
  context.rotate(angle);
  context.drawImage(image, -size / 2, -size / 2, size, size);
  context.restore();
}

const between = (min, max) => min + Math.random() * (max - min);

/** Explosion au point (x, y). `kinds` : ham, chili, star, face, poop, gas. */
export function boom(
  x = innerWidth / 2,
  y = innerHeight / 2,
  count = 26,
  kinds = ['ham', 'chili', 'star', 'face'],
) {
  if (prefersCalm() || document.hidden) return;

  const debris = Array.from({ length: count }, (_, i) => {
    const angle = between(0, Math.PI * 2);
    const speed = between(200, 820);
    return {
      kind: kinds[i % kinds.length],
      x,
      y,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed - 320, // un peu plus vers le haut : la gerbe est plus belle
      angle,
      spin: between(-7, 7),
      size: between(24, 54),
      life: 2.4,
    };
  });
  const smoke = Array.from({ length: 6 }, () => {
    const angle = between(0, Math.PI * 2);
    const speed = between(60, 320);
    return {
      kind: kinds.includes('gas') ? 'gas' : 'cloud',
      x,
      y,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
      angle,
      spin: between(-7, 7),
      size: 60,
      life: 0.8,
    };
  });
  launch([...debris, ...smoke]);
}

/** Explosion au centre d'un élément. */
export function boomAt(element, count, kinds) {
  const box = element.getBoundingClientRect();
  boom(box.left + box.width / 2, box.top + box.height / 2, count, kinds);
}

/** Averse depuis le haut de l'écran. */
export function rain(count = 40) {
  if (prefersCalm() || document.hidden) return;
  launch(
    Array.from({ length: count }, () => ({
      kind: 'poop',
      x: between(0, innerWidth),
      y: between(-40 - innerHeight * 0.9, -40), // départs étalés, pour que ça dure
      speedX: between(-30, 30),
      speedY: between(60, 220),
      angle: between(0, 6),
      spin: between(-4, 4),
      size: between(30, 68),
      life: 4,
    })),
  );
}

/** Fait trembler la page. */
export function shake() {
  if (prefersCalm()) return;
  const view = document.getElementById('vue');
  view.classList.remove('shake');
  void view.offsetWidth; // force le navigateur à relancer l'animation
  view.classList.add('shake');
  setTimeout(() => view.classList.remove('shake'), 450);
}
