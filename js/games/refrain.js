/** La chorale : répéter une suite de notes qui s'allonge à chaque manche. */
import { h, digitKey, isDialogOpen, plural } from '../ui/dom.js';
import { pig } from '../art/pig.js';
import { tone } from '../core/sound.js';

/** Notes de l'accord de do majeur : n'importe quelle suite sonne juste. */
const SINGERS = [
  { breed: 'ouest', note: 262 },
  { breed: 'gascon', note: 330 },
  { breed: 'tamworth', note: 392 },
  { breed: 'mangalica', note: 523 },
];
const NOTE_GAP = [620, 360]; // millisecondes entre deux notes, selon le niveau
const PAUSE_BEFORE_SONG = 600;

export default {
  id: 'refrain',
  name: 'La chorale',
  group: 'vif',
  tag: 'Écoute les choristes, puis reprends.',
  levels: ['Tranquille', 'Pressée'],
  score: 'points',
  endless: true,
  rules: [
    'Les cochons chantent une suite. Répète-la dans le même ordre.',
    'À chaque manche réussie, la suite s’allonge d’une note.',
    'Au clavier : touches 1 à 4. Le jeu marche aussi sans le son.',
  ],
  goals: [
    ['Répète 5 notes', result => result.score >= 5],
    ['Répète 9 notes', result => result.score >= 9],
    ['Répète 9 notes en version Pressée', result => result.score >= 9 && result.level === 1],
  ],

  mount(root, api) {
    const gap = NOTE_GAP[api.level];
    const melody = []; // numéros des choristes, dans l'ordre
    const mouthTimers = []; // une minuterie par choriste, pour refermer la bouche
    let progress = 0; // notes déjà répétées dans la manche
    let listening = false; // vrai quand c'est au joueur de chanter

    const status = h('p.say', { role: 'status' }, 'Prêt ?');
    const pads = SINGERS.map(({ breed }, singer) =>
      h(`button.pad.s${singer}`, {
        type: 'button',
        'aria-label': `Choriste ${singer + 1}`,
        svg: pig(breed),
        onclick: () => repeat(singer),
      }),
    );

    function sing(singer, duration) {
      const { breed, note } = SINGERS[singer];
      clearTimeout(mouthTimers[singer]); // même choriste deux fois de suite
      pads[singer].classList.add('on');
      pads[singer].innerHTML = pig(breed, { mood: 'joie' });
      tone(note, duration / 1000, 'triangle', 0.16);
      mouthTimers[singer] = api.after(duration, () => {
        pads[singer].classList.remove('on');
        pads[singer].innerHTML = pig(breed);
      });
    }

    function nextRound() {
      listening = false;
      progress = 0;
      api.stats({ Notes: melody.length });
      melody.push(api.rng.int(SINGERS.length));
      status.textContent = 'Écoute…';
      melody.forEach((singer, i) => {
        api.after(PAUSE_BEFORE_SONG + i * gap, () => sing(singer, gap * 0.7));
      });
      api.after(PAUSE_BEFORE_SONG + melody.length * gap, () => {
        listening = true;
        status.textContent = 'À toi';
      });
    }

    function repeat(singer) {
      if (!listening) return;
      sing(singer, 200);
      if (singer !== melody[progress]) {
        finish();
        return;
      }
      progress++;
      if (progress < melody.length) return;
      listening = false;
      status.textContent = 'Bravo';
      api.after(500, nextRound);
    }

    function finish() {
      listening = false;
      const score = melody.length - 1; // la dernière manche n'est pas réussie
      api.finish(
        { win: null, score, title: 'Fausse note', text: `Tu as tenu ${plural(score, 'note')}.` },
        700,
      );
    }

    api.on(window, 'keydown', event => {
      const digit = digitKey(event);
      if (digit >= 1 && digit <= SINGERS.length && !isDialogOpen()) repeat(digit - 1);
    });

    root.append(status, h('div.choir', pads));
    api.stats({ Notes: 0 });
    api.after(400, nextRound);
  },
};
