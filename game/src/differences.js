window.Twins = window.Twins || {};
(() => {
// The planted differences, as data.
//
// Coordinates are panel-local (the panel is 600x540). Each scene painter in
// scenes.js receives a Set of the difference ids that are "active" for the
// panel it is painting: the left panel always gets an empty set, the right
// panel gets every id of the scene. A painter checks `on('m-lantern')` at
// the exact spot where that difference lives and paints the variant.
//
// Kinds used across the five scenes: colour swap, item missing, item added,
// pattern change, sign change, size change, flipped flag, lit/unlit.
// Difficulty ramps by count (7, 8, 9, 10, 12) and by radius: early scenes
// use generous rings, later scenes ask for a steadier eye.

const DIFFERENCES = [
  // ---- Scene 1: Lantern Market at Dusk (7) -------------------------------
  [
    { id: 'm-lantern', x: 96, y: 80, r: 36, kind: 'colour', label: 'the third lantern on the string turns teal' },
    { id: 'm-awning', x: 148, y: 202, r: 52, kind: 'pattern', label: 'the left awning swaps stripes for dots' },
    { id: 'm-sign', x: 452, y: 186, r: 36, kind: 'sign', label: 'stall number 7 becomes 9' },
    { id: 'm-lamp', x: 308, y: 150, r: 36, kind: 'lit', label: 'the hanging lamp over the middle stall goes out' },
    { id: 'm-fruit', x: 205, y: 408, r: 44, kind: 'colour', label: 'the apples in the front crate turn green' },
    { id: 'm-cat', x: 492, y: 392, r: 44, kind: 'missing', label: 'the cat on the crates is gone' },
    { id: 'm-banner', x: 552, y: 90, r: 36, kind: 'flipped', label: 'the pennant by the roof flips direction' },
  ],
  // ---- Scene 2: Harbor Dawn (8) ------------------------------------------
  [
    { id: 'h-gull', x: 104, y: 92, r: 34, kind: 'missing', label: 'one gull leaves the morning sky' },
    { id: 'h-lighthouse', x: 506, y: 168, r: 46, kind: 'colour', label: 'the lighthouse band turns from red to blue' },
    { id: 'h-flag', x: 302, y: 172, r: 36, kind: 'flipped', label: 'the harbour flag flies the other way' },
    { id: 'h-sail', x: 186, y: 322, r: 54, kind: 'colour', label: 'the big sail turns from cream to coral' },
    { id: 'h-window', x: 428, y: 356, r: 36, kind: 'lit', label: 'the boathouse window lights up' },
    { id: 'h-sign', x: 258, y: 428, r: 36, kind: 'sign', label: 'pier 3 becomes pier 8' },
    { id: 'h-barrel', x: 392, y: 448, r: 38, kind: 'added', label: 'an extra barrel joins the stack' },
    { id: 'h-buoy', x: 92, y: 458, r: 36, kind: 'colour', label: 'the buoy turns from orange to mint' },
  ],
  // ---- Scene 3: The Glasshouse (9) ---------------------------------------
  [
    { id: 'g-butterfly', x: 148, y: 128, r: 34, kind: 'missing', label: 'the orange butterfly is gone' },
    { id: 'g-sign', x: 300, y: 104, r: 44, kind: 'sign', label: 'the FERNS sign now reads HERBS' },
    { id: 'g-hanging', x: 518, y: 118, r: 38, kind: 'missing', label: 'a hanging fern disappears' },
    { id: 'g-pane', x: 432, y: 196, r: 38, kind: 'pattern', label: 'a vine climbs across one glass pane' },
    { id: 'g-bee', x: 382, y: 252, r: 32, kind: 'colour', label: 'the butterfly by the orchids turns violet' },
    { id: 'g-flowers', x: 298, y: 342, r: 48, kind: 'colour', label: 'the centre flower bed turns from pink to gold' },
    { id: 'g-pot', x: 118, y: 434, r: 42, kind: 'pattern', label: 'the big terracotta pot gains white stripes' },
    { id: 'g-mushroom', x: 214, y: 466, r: 34, kind: 'added', label: 'a toadstool pops up by the path' },
    { id: 'g-can', x: 466, y: 458, r: 42, kind: 'size', label: 'the watering can grows noticeably' },
  ],
  // ---- Scene 4: Night Train Platform (10) --------------------------------
  [
    { id: 't-clock', x: 300, y: 92, r: 40, kind: 'sign', label: 'the station clock jumps an hour' },
    { id: 't-banner', x: 104, y: 128, r: 38, kind: 'pattern', label: 'the bunting loses its stripes' },
    { id: 't-platform', x: 474, y: 112, r: 36, kind: 'sign', label: 'platform 2 becomes platform 5' },
    { id: 't-poster', x: 88, y: 250, r: 42, kind: 'colour', label: 'the travel poster turns from teal to plum' },
    { id: 't-lamp', x: 522, y: 196, r: 36, kind: 'lit', label: 'the far platform lamp goes out' },
    { id: 't-window', x: 384, y: 302, r: 40, kind: 'added', label: 'a passenger appears in the train window' },
    { id: 't-door', x: 204, y: 338, r: 42, kind: 'colour', label: 'the carriage door turns from green to red' },
    { id: 't-suitcase', x: 146, y: 448, r: 40, kind: 'missing', label: 'the striped suitcase vanishes' },
    { id: 't-hat', x: 434, y: 442, r: 38, kind: 'colour', label: 'the hat on the bench turns yellow' },
    { id: 't-pigeon', x: 262, y: 478, r: 34, kind: 'missing', label: 'one pigeon leaves the platform edge' },
  ],
  // ---- Scene 5: Snow Village Fair (12) -----------------------------------
  [
    { id: 's-lights', x: 298, y: 100, r: 36, kind: 'missing', label: 'one bulb on the string lights goes dark' },
    { id: 's-cabin', x: 432, y: 118, r: 38, kind: 'colour', label: 'a ferris-wheel cabin turns from red to teal' },
    { id: 's-smoke', x: 182, y: 146, r: 36, kind: 'added', label: 'an extra puff of chimney smoke appears' },
    { id: 's-window', x: 61, y: 264, r: 36, kind: 'lit', label: 'a cottage window lights up' },
    { id: 's-star', x: 242, y: 222, r: 36, kind: 'missing', label: 'the star leaves the top of the tree' },
    { id: 's-wreath', x: 522, y: 256, r: 36, kind: 'colour', label: 'the wreath bow turns from red to gold' },
    { id: 's-sign', x: 342, y: 326, r: 36, kind: 'sign', label: 'the cocoa stall price changes from 4 to 6' },
    { id: 's-awning', x: 490, y: 350, r: 46, kind: 'pattern', label: 'the fair stall awning swaps dots for stripes' },
    { id: 's-scarf', x: 140, y: 402, r: 40, kind: 'colour', label: "the snowman's scarf turns from red to blue" },
    { id: 's-gift', x: 262, y: 458, r: 38, kind: 'colour', label: 'the big gift box turns from green to purple' },
    { id: 's-sled', x: 518, y: 478, r: 40, kind: 'missing', label: 'the wooden sled is gone' },
    { id: 's-rabbit', x: 382, y: 474, r: 34, kind: 'added', label: 'a snow rabbit appears by the path' },
  ],
];

// Total hunt across the campaign, shown on the menu and finale screens.
const TOTAL_DIFFERENCES = DIFFERENCES.reduce((sum, list) => sum + list.length, 0);

// The set of active difference ids for a panel. Left: none. Right: all.
function activeSet(sceneIndex, isRightPanel) {
  if (!isRightPanel) return new Set();
  return new Set(DIFFERENCES[sceneIndex].map((d) => d.id));
}

// Nearest unfound difference within its radius of a panel-local point,
// or null. Already-found differences are ignored so re-clicking a ring is
// a gentle no-op rather than a penalty (the caller decides that policy).
function hitDifference(sceneIndex, x, y, foundIds) {
  let best = null;
  let bestDist = Infinity;
  for (const d of DIFFERENCES[sceneIndex]) {
    if (foundIds.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

// True when the point lands on an already-found difference.
function hitsFound(sceneIndex, x, y, foundIds) {
  return DIFFERENCES[sceneIndex].some(
    (d) => foundIds.has(d.id) && Math.hypot(x - d.x, y - d.y) <= d.r,
  );
}

// A random unfound difference for the hint spotlight, or null when done.
function randomUnfound(sceneIndex, foundIds, rng = Math.random) {
  const left = DIFFERENCES[sceneIndex].filter((d) => !foundIds.has(d.id));
  if (!left.length) return null;
  return left[Math.floor(rng() * left.length)];
}

Object.assign(window.Twins, { DIFFERENCES, TOTAL_DIFFERENCES, activeSet, hitDifference, hitsFound, randomUnfound });
})();
