/**
 * Hasard « à graine » : la même graine redonne toujours la même suite de nombres.
 * C'est ce qui rend le défi du jour identique pour tous, et les tests reproductibles.
 */

/** Transforme un texte en nombre entier (algorithme FNV-1a). */
export function hash(text) {
  let value = 2166136261;
  for (const character of String(text)) {
    value ^= character.codePointAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/**
 * Crée un générateur (algorithme mulberry32). random() renvoie un nombre entre 0 et 1.
 * Il porte aussi random.int(n), random.pick(liste) et random.shuffle(liste).
 */
export function rng(seed = Math.floor(Math.random() * 2 ** 32)) {
  let state = typeof seed === 'number' ? seed : hash(seed);

  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** Entier entre 0 et max - 1. */
  random.int = max => Math.floor(random() * max);
  random.pick = list => list[random.int(list.length)];
  /** Copie mélangée (Fisher-Yates) : la liste d'origine n'est pas modifiée. */
  random.shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = random.int(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return random;
}

/** Tirage sans graine, pour les blagues et les décors. */
export const randomOf = list => list[Math.floor(Math.random() * list.length)];
