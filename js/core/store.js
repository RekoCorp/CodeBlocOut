/**
 * Sauvegarde du joueur, dans le localStorage du navigateur.
 * Si le navigateur la refuse (navigation privée stricte), le jeu continue en mémoire.
 */
const STORAGE_KEY = 'grouik.v1';
const THEMES = ['auto', 'jour', 'nuit'];
const OUTFIT_IDS = ['', 'beret', 'toque', 'casque'];
const MAX_TRUFFES = 1_000_000;

/** Forme d'une sauvegarde neuve. C'est aussi la référence de tous les champs qui existent. */
const emptySave = () => ({
  v: 1, // version du format
  name: '', // nom affiché dans le classement de la Foire
  pig: 'ouest', // race choisie (voir BREEDS)
  outfit: '', // tenue choisie (voir OUTFITS)
  truffes: 0, // total gagné, jamais dépensé
  done: {}, // missions réussies : { 'quatre.0': 1 }
  games: {}, // statistiques par jeu : { quatre: { played, wins, best: { niveau: score } } }
  levels: {}, // dernier niveau choisi par jeu
  gags: {}, // trophées débiles obtenus
  daily: { last: '', streak: 0, best: 0 }, // défi du jour : dernière date réussie et séries
  settings: { sound: true, vibrate: true, theme: 'auto' },
});

// --- Contrôle des données relues ---------------------------------------------------------------

const asObject = value =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const asCount = value => (Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);
const oneOf = (allowed, value) => (allowed.includes(value) ? value : allowed[0]);
/** Refuse les clés piégées comme « __proto__ » ou « constructor ». */
const isSafeKey = key =>
  /^[a-z0-9.-]{1,40}$/.test(key) && key !== 'constructor' && key !== 'prototype';
const safeEntries = value => Object.entries(asObject(value)).filter(([key]) => isSafeKey(key));

/**
 * Reconstruit une sauvegarde saine à partir de données quelconques.
 * Un fichier importé peut contenir n'importe quoi : on ne garde que les champs connus,
 * avec le bon type. Tout le reste est jeté.
 */
export function clean(raw) {
  const input = asObject(raw);
  const save = emptySave();

  if (typeof input.name === 'string') save.name = input.name.slice(0, 20);
  if (typeof input.pig === 'string' && isSafeKey(input.pig)) save.pig = input.pig;
  save.outfit = oneOf(OUTFIT_IDS, input.outfit);
  save.truffes = Math.min(asCount(input.truffes), MAX_TRUFFES);

  for (const [key] of safeEntries(input.done)) save.done[key] = 1;
  for (const [key] of safeEntries(input.gags)) save.gags[key] = 1;
  for (const [key, level] of safeEntries(input.levels)) {
    if (Number.isInteger(level) && level >= 0 && level < 10) save.levels[key] = level;
  }
  for (const [key, stats] of safeEntries(input.games)) {
    const best = {};
    for (const [level, score] of Object.entries(asObject(asObject(stats).best))) {
      if (/^\d$/.test(level) && Number.isFinite(score)) best[level] = score;
    }
    save.games[key] = { played: asCount(stats?.played), wins: asCount(stats?.wins), best };
  }

  const daily = asObject(input.daily);
  save.daily = {
    last: /^\d{4}-\d\d-\d\d$/.test(daily.last) ? daily.last : '',
    streak: asCount(daily.streak),
    best: asCount(daily.best),
  };

  const settings = asObject(input.settings);
  save.settings = {
    sound: settings.sound !== false,
    vibrate: settings.vibrate !== false,
    theme: oneOf(THEMES, settings.theme),
  };
  return save;
}

// --- Accès à la sauvegarde -----------------------------------------------------------------------

let current = null;

export const store = {
  /** La sauvegarde, lue une seule fois. On la modifie directement, puis on appelle save(). */
  get data() {
    if (!current) {
      try {
        current = clean(JSON.parse(localStorage.getItem(STORAGE_KEY)));
      } catch {
        current = emptySave();
      }
    }
    return current;
  },
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Stockage plein ou interdit : la partie continue, sans sauvegarde.
    }
  },
  replace(raw) {
    current = clean(raw);
    this.save();
  },
  reset() {
    current = emptySave();
    this.save();
  },
  /** Statistiques d'un jeu, créées à la première demande. */
  game(id) {
    return (this.data.games[id] ||= { played: 0, wins: 0, best: {} });
  },
};

// --- Dates du défi -------------------------------------------------------------------------------

/** Date locale au format « AAAA-MM-JJ ». */
export function day(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayOfMonth = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${dayOfMonth}`;
}

export function dayBefore(text) {
  const [year, month, dayOfMonth] = text.split('-').map(Number);
  // Midi, pour qu'un changement d'heure ne fasse pas sauter un jour.
  return day(new Date(year, month - 1, dayOfMonth - 1, 12));
}

/** Série en cours. Elle tient encore si le dernier défi réussi date d'aujourd'hui ou d'hier. */
export function liveStreak(daily, today = day()) {
  const alive = daily.last === today || daily.last === dayBefore(today);
  return alive ? daily.streak : 0;
}
