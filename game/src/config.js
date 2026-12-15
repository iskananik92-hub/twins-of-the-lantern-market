window.Twins = window.Twins || {};
(() => {
// Layout, palette and timing constants for Twins of the Lantern Market.
// Everything visual is measured in the fixed 1280x720 stage; the canvas is
// scaled by CSS to fit the window, so these numbers never change at runtime.

const STAGE = { width: 1280, height: 720 };

// The two picture panels. Scene painters draw in panel-local coordinates
// (0..600, 0..540) and the renderer translates to these origins.
const PANEL = { width: 600, height: 540, top: 104 };
const PANEL_LEFT = { x: 24, y: PANEL.top };
const PANEL_RIGHT = { x: 656, y: PANEL.top };
const PANEL_GAP_CENTRE = 640;

const HUD = {
  top: 0,
  height: 92,
  bottomBarTop: 656,
  bottomBarHeight: 64,
};

// Per-scene countdowns in seconds. Later scenes ask for more finds, so they
// get a little more time, but the differences also get subtler.
const SCENE_TIME = [150, 165, 180, 195, 220];

// Scoring and penalties.
const SCORE = {
  findBase: 100,          // points for a correct mark before combo bonus
  comboStep: 25,          // extra points per streak step, capped below
  comboCap: 8,            // streak steps that still add points
  hintCost: 60,           // score paid for one hint
  wrongTimePenalty: 8,    // seconds removed for a wrong mark
  timeBonusPerSecond: 4,  // points per second left when a scene is cleared
  noMistakeBonus: 250,    // clearing a scene with zero wrong marks
};

// Hints: a small purse per scene, topped up as the hunt goes well so a stuck
// player is never fully stranded near the end.
const HINTS = {
  startPerScene: 3,
  earnEveryFinds: 4,      // +1 hint for every this many finds in a scene
  spotlightSeconds: 2.2,  // how long the hint ring pulses
};

// Magnifier lens.
const LENS = { radius: 92, zoom: 2.1 };

// Marker animation timings, in seconds.
const FX = {
  ringPop: 0.45,          // found-ring scale-in
  sparkleLife: 0.9,
  wrongRipple: 0.7,
  scorePopLife: 1.1,
  edgePulse: 0.55,
  sceneFade: 0.5,
};

// Shared palette. Scene painters keep their own local colours too; these are
// the chrome colours (HUD, markers, overlays) that must stay consistent.
const PALETTE = {
  ink: '#1d1430',
  inkSoft: '#2c1e47',
  paper: '#fff6e3',
  paperDim: '#e8dcc0',
  gold: '#ffb53a',
  goldBright: '#ffd166',
  ember: '#ff7a3c',
  rose: '#ff4d6d',
  mint: '#3ddc97',
  sky: '#57c7e3',
  violet: '#7b5ea7',
  danger: '#ff4757',
  amber: '#ffa502',
  panelFrame: '#0f0a1f',
  panelFrameEdge: '#4a3577',
};

// Font stacks: system fonts only, the game loads nothing from the network.
const FONTS = {
  display: 'Georgia, "Times New Roman", serif',
  ui: '"Segoe UI", Verdana, Geneva, sans-serif',
  sign: 'Georgia, "Times New Roman", serif',
};

const STORAGE_KEY = 'twins-of-the-lantern-market-v1';

Object.assign(window.Twins, { STAGE, PANEL, PANEL_LEFT, PANEL_RIGHT, PANEL_GAP_CENTRE, HUD, SCENE_TIME, SCORE, HINTS, LENS, FX, PALETTE, FONTS, STORAGE_KEY });
})();
