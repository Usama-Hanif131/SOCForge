// Deterministic pseudo-random generation for the centralized Sentinel data
// layer. Every table in src/data/sentinel/tables/*.js is generated once at
// module load time from a fixed numeric seed — never Math.random() or
// Date.now() — so the dataset is byte-identical across reloads, across dev
// and prod builds, and across machines. That stability matters here for a
// reason a normal app wouldn't care about: lesson exercises are graded by
// checking the *query text* a user writes (see lib/lessonEngine.js), but the
// live results preview only feels honest if running a lesson's own solution
// query against this data reliably reproduces the exact result the lesson's
// solutionExplanation describes.

// mulberry32 — small, fast, good-enough statistical quality for fake log
// data (not cryptographic use). Returns a function that yields floats in
// [0, 1) and advances its own closed-over state on every call.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function randFloat(rng, min, max) {
  return rng() * (max - min) + min;
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickWeighted(rng, pairs) {
  const total = pairs.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [item, weight] of pairs) {
    roll -= weight;
    if (roll <= 0) return item;
  }
  return pairs[pairs.length - 1][0];
}

export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sample(rng, arr, n) {
  return shuffle(rng, arr).slice(0, n);
}

// Returns an ISO timestamp uniformly distributed between two ISO timestamps.
export function randomTimestampBetween(rng, startISO, endISO) {
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  const t = start + rng() * (end - start);
  return new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// Returns an ISO timestamp offset from a base ISO timestamp by a random
// number of seconds in [minSeconds, maxSeconds] (can be negative to go back).
export function offsetTimestamp(baseISO, seconds) {
  return new Date(new Date(baseISO).getTime() + seconds * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function randomOffsetTimestamp(rng, baseISO, minSeconds, maxSeconds) {
  return offsetTimestamp(baseISO, randInt(rng, minSeconds, maxSeconds));
}
