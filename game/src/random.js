// A small seeded random source, so a seed always deals the same board.
// mulberry32: a tiny 32-bit generator with a good spread for our sizes.

/** Make a generator from any integer seed. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [0, n). */
    int(n) {
      return Math.floor(this.next() * n);
    },
    /** Pick one element of an array. */
    pick(list) {
      return list[this.int(list.length)];
    },
  };
}

/** Shuffle a copy of an array in place order, using the given generator. */
export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
