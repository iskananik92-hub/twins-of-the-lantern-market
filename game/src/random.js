window.Twins = window.Twins || {};
(() => {
// A tiny seeded pseudo-random generator (mulberry32).
//
// Scene decoration (stars, cobblestones, leaves, snowflakes, crowd dots) is
// scattered with a fixed seed per scene. That matters for a spot-the-
// difference game: both panels must receive byte-identical decoration, or
// every random speck would look like a planted difference. Painters create
// a fresh generator with the scene seed for each panel, so left and right
// always agree except where a difference is deliberately applied.

function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convenience wrappers bound to one generator instance.
function scatter(seed) {
  const next = makeRandom(seed);
  return {
    next,
    // Float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Integer in [min, max], both ends included.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // One element of a list.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // True with probability p.
    chance(p) {
      return next() < p;
    },
    // A jittered point inside a rectangle, handy for crowd/stone layouts.
    pointIn(x, y, w, h) {
      return { x: x + next() * w, y: y + next() * h };
    },
  };
}

// Deterministic per-index hash, for decoration that must not depend on how
// many random numbers earlier code consumed (e.g. window lights in a row).
function hash01(n) {
  let t = (n * 2654435761) >>> 0;
  t ^= t >>> 13;
  t = Math.imul(t, 0x5bd1e995);
  t ^= t >>> 15;
  return (t >>> 0) / 4294967296;
}

Object.assign(window.Twins, { makeRandom, scatter, hash01 });
})();
