// Saltwind Corsairs — seeded random numbers.
// One clear job: every die roll in the game comes from here, so a fixed
// seed replays the same sea, the same islands and the same fights.

// mulberry32: small, fast, good enough for a game, and fully determined
// by its 32-bit seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tiny helper object so callers write rng.range(lo, hi) instead of
// re-deriving it everywhere.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    int(lo, hi) {
      return Math.floor(lo + next() * (hi - lo + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
  };
}

// The seed a plain play session starts from: fixed, so the opening sea
// is the same every time you load the page. Screenshot staging passes
// its own seed through the URL instead.
export const DEFAULT_SEED = 20261130;
