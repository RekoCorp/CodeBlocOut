/** Cœur du site : hasard, sauvegarde, défi du jour, récompenses, installation. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../js/core/rng.js';
import { clean, dayBefore, liveStreak, store } from '../js/core/store.js';
import { dailyGame, dailySeed } from '../js/core/daily.js';
import { recordResult } from '../js/core/progress.js';
import { BREEDS } from '../js/art/pig.js';
import { GAMES, GROUPS, isBetterScore } from '../js/games/index.js';
import { detect } from '../js/features/installer.js';
import { digitKey, fmt } from '../js/ui/dom.js';

const quatre = GAMES.find(game => game.id === 'quatre');
const truffiere = GAMES.find(game => game.id === 'truffiere');
const leuleu = GAMES.find(game => game.id === 'leuleu');

test('catalogue : 18 jeux complets', () => {
  assert.equal(new Set(GAMES.map(game => game.id)).size, 18);
  for (const game of GAMES) {
    assert.ok(GROUPS[game.group], game.id);
    assert.equal(game.goals.length, 3, game.id);
    assert.ok(game.rules.length > 0 && game.levels.length > 0, game.id);
    assert.ok(!game.score || fmt[game.score], game.id);
    if (game.daily !== undefined) assert.ok(game.levels[game.daily], game.id);
  }
});

test('races : seuils croissants, identifiants uniques', () => {
  assert.equal(BREEDS[0].at, 0);
  assert.equal(new Set(BREEDS.map(breed => breed.id)).size, BREEDS.length);
  BREEDS.slice(1).forEach((breed, i) => assert.ok(breed.at > BREEDS[i].at, breed.id));
});

test('hasard : même graine, même suite', () => {
  const [a, b] = [rng('cochon'), rng('cochon')];
  for (let i = 0; i < 50; i++) assert.equal(a(), b());
});

test('hasard : le mélange garde tous les éléments et laisse la liste intacte', () => {
  const list = [1, 2, 3, 4, 5];
  assert.deepEqual(rng(3).shuffle(list).sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual(list, [1, 2, 3, 4, 5]);
});

test('défi : tous les candidats passent avant une répétition', () => {
  const candidates = GAMES.filter(game => game.daily !== undefined).length;
  const seen = new Set();
  for (let i = 1; i <= candidates; i++) {
    seen.add(dailyGame(`2027-03-${String(i).padStart(2, '0')}`).id);
  }
  assert.equal(seen.size, candidates);
  assert.equal(dailySeed('2027-03-01', quatre), dailySeed('2027-03-01', quatre));
  assert.notEqual(dailySeed('2027-03-01', quatre), dailySeed('2027-03-02', quatre));
});

test('défi : la série tient jusqu’au lendemain', () => {
  assert.equal(dayBefore('2027-01-01'), '2026-12-31');
  assert.equal(dayBefore('2027-03-01'), '2027-02-28');
  assert.equal(liveStreak({ last: '2026-12-22', streak: 4 }, '2026-12-23'), 4);
  assert.equal(liveStreak({ last: '2026-12-20', streak: 4 }, '2026-12-23'), 0);
});

test('sauvegarde : les données piégées sont neutralisées', () => {
  const save = clean({
    name: 'x'.repeat(99),
    truffes: -5,
    outfit: '<img>',
    done: JSON.parse('{"__proto__":{"a":1},"ok.0":1}'),
    games: { quatre: null, bain: { best: { 0: 'texte', 1: 3 } } },
    settings: { theme: '<b>' },
  });
  assert.equal(save.name.length, 20);
  assert.equal(save.truffes, 0);
  assert.equal(save.outfit, '');
  assert.deepEqual(Object.keys(save.done), ['ok.0']);
  assert.deepEqual(save.games.bain.best, { 1: 3 });
  assert.equal(save.settings.theme, 'auto');
  for (const junk of [null, 3, [], 'texte']) assert.equal(clean(junk).truffes, 0);
});

test('sauvegarde : une sauvegarde saine revient à l’identique', () => {
  const save = clean({
    v: 1,
    name: 'Reko',
    truffes: 42,
    done: { 'quatre.0': 1 },
    gags: { caca: 1 },
  });
  assert.deepEqual(clean(JSON.parse(JSON.stringify(save))), save);
});

test('récompenses : mission payée une seule fois', () => {
  store.reset();
  const win = { win: true, level: 0 };
  const first = recordResult(quatre, win);
  assert.equal(first.earned, 12); // 2 pour la victoire, 10 pour la mission
  assert.deepEqual(first.goals, ['Bats le Porcelet']);
  assert.deepEqual(
    first.newBreeds.map(breed => breed.id),
    ['bayonne'],
  );
  assert.equal(recordResult(quatre, win).earned, 2);
});

test('récompenses : rien pour une défaite ni pour une partie à deux', () => {
  store.reset();
  assert.equal(recordResult(quatre, { win: false, level: 0 }).earned, 0);
  assert.equal(recordResult(quatre, { win: true, duo: true, level: 3 }).earned, 0);
  assert.equal(store.game('quatre').played, 1); // la partie à deux n'est pas comptée
});

test('récompenses : jeu sans fin réussi dès le premier point', () => {
  store.reset();
  assert.equal(recordResult(leuleu, { win: null, score: 0, level: 0 }).success, false);
  assert.equal(recordResult(leuleu, { win: null, score: 3, level: 0 }).success, true);
});

test('récompenses : records et défi du jour', () => {
  store.reset();
  const play = (score, date) => recordResult(truffiere, { win: true, score, level: 1 }, date);
  assert.equal(play(90, '2026-12-22').dailyStreak, 1);
  assert.equal(play(80, '2026-12-22').dailyStreak, 0); // déjà réussi ce jour-là
  const next = play(100, '2026-12-23');
  assert.equal(next.dailyStreak, 2);
  assert.equal(next.newRecord, false);
  assert.equal(store.game('truffiere').best[1], 80);
});

test('records : les points montent, le temps descend', () => {
  assert.ok(isBetterScore({ score: 'points' }, 5, 3));
  assert.ok(isBetterScore({ score: 'temps' }, 3, 5));
  assert.ok(isBetterScore({ score: 'temps' }, 3, undefined));
});

test('clavier : les chiffres marchent en AZERTY, sans Maj', () => {
  assert.equal(digitKey({ code: 'Digit1', key: '&' }), 1);
  assert.equal(digitKey({ code: 'Numpad7', key: '7' }), 7);
  assert.equal(digitKey({ code: 'KeyA', key: 'a' }), 0);
  assert.equal(digitKey({ code: 'Digit1', key: '1', ctrlKey: true }), 0);
});

test('installation : appareil et navigateur intégré reconnus', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1';
  const android = 'Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36';
  assert.deepEqual(detect(iphone), { os: 'iphone', embedded: false });
  assert.deepEqual(detect(android), { os: 'android', embedded: false });
  assert.equal(detect('Macintosh', 'MacIntel', 5).os, 'iphone'); // iPad récent
  assert.equal(detect('Macintosh', 'MacIntel', 0).os, 'pc');
  assert.ok(detect(`${iphone} Twitter for iPhone`).embedded);
  assert.ok(detect('Linux; Android 15; Pixel; wv) Chrome/140').embedded);
});
