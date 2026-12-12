// Deterministic randomness. One seed is one mountain: the same seed
// always builds the same pass, so a run can be retried, shared and
// screenshot-staged exactly. The generator is mulberry32 — tiny,
// fast, and plenty for pillars and marmots.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    // Whole number in [0, n).
    int: (n) => Math.floor(next() * n),
    // Whole number in [lo, hi], both ends included.
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (p) => next() < p,
    shuffle: (items) => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

// ?seed=123 picks a mountain; anything unusable falls back to seed 7,
// the one the screenshots were staged on.
export function seedFromUrl(search) {
  const raw = new URLSearchParams(search || '').get('seed');
  const value = raw === null ? NaN : Number(raw);
  if (!Number.isFinite(value)) return 7;
  return Math.floor(Math.abs(value)) % 100000;
}
