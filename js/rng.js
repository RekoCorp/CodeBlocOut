// Hasard à graine : même graine, même partie. C'est ce qui rend le défi du jour identique pour tous.
export function hash(str) {
  let x = 2166136261;
  for (const c of String(str)) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619); }
  return x >>> 0;
}
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = typeof seed === 'number' ? seed : hash(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = n => Math.floor(next() * n);
  next.pick = list => list[next.int(list.length)];
  next.shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = next.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  return next;
}
