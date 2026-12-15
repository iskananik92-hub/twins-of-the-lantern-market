window.Twins = window.Twins || {};
(() => {
const { PANEL_LEFT, PANEL_RIGHT, SCENE_TIME, SCORE, HINTS, STORAGE_KEY, SCENES,
  DIFFERENCES, hitDifference, hitsFound, randomUnfound, draw, panelLocal,
  BUTTONS, NEXT_BUTTON, RETRY_BUTTON, sceneCardRect, attachInput,
  sfx, startPad, stopPad, setMuted, isMuted } = window.Twins;
// Twins of the Lantern Market — game state machine and main loop.
//
// Modes: menu -> playing <-> paused -> complete / failed -> next scene.
// Also implements the deterministic ?shot= modes used for screenshots:
// each one freezes the clock and animation at a flattering, fully dressed
// frame (found markers, streak, counter, timer) with no timing reliance.


const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

// ------------------------------------------------------------- save data

function loadSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode etc: play without saving */ }
  return {};
}

function storeSave() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      starsByScene: state.starsByScene,
      bestByScene: state.bestByScene,
      unlocked: state.unlocked,
      muted: state.muted,
    }));
  } catch { /* saving is best-effort */ }
}

const save = loadSave();

// ----------------------------------------------------------------- state

const state = {
  mode: 'menu',
  sceneIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  baseScore: 0,       // campaign score banked from finished scenes
  sceneScore: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hints: HINTS.startPerScene,
  hintsEarnedAt: 0,
  timeLeft: SCENE_TIME[0],
  timeTotal: SCENE_TIME[0],
  hintSpot: null,
  particles: [],
  pops: [],
  wrongMarks: [],
  edgePulse: 0,
  mouse: { x: -100, y: -100, inside: false },
  crosshair: { x: 300, y: 270, visible: false },
  lensToggle: false,
  lensHeld: false,
  lensOn: false,
  muted: Boolean(save.muted),
  starsByScene: Array.isArray(save.starsByScene) ? save.starsByScene : [0, 0, 0, 0, 0],
  bestByScene: Array.isArray(save.bestByScene) ? save.bestByScene : [0, 0, 0, 0, 0],
  unlocked: Number.isInteger(save.unlocked) ? save.unlocked : 0,
  earnedStars: 0,
  completeAt: 0,
  animTime: 0,
  shot: null,
  lastTickSecond: -1,
};
setMuted(state.muted);

function syncScore() {
  state.score = state.baseScore + state.sceneScore;
}

// ------------------------------------------------------------ scene flow

function startScene(index, keepCampaign = false) {
  state.sceneIndex = index;
  state.mode = 'playing';
  state.found = new Set();
  state.foundAt = new Map();
  state.sceneScore = 0;
  if (!keepCampaign) state.baseScore = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.mistakes = 0;
  state.hints = HINTS.startPerScene;
  state.hintsEarnedAt = 0;
  state.timeTotal = SCENE_TIME[index];
  state.timeLeft = state.timeTotal;
  state.hintSpot = null;
  state.particles = [];
  state.pops = [];
  state.wrongMarks = [];
  state.edgePulse = 0;
  state.crosshair.visible = false;
  state.lastTickSecond = -1;
  syncScore();
  sfx.whoosh();
  startPad();
}

function starsFor(timeLeft, timeTotal, mistakes) {
  const frac = timeLeft / timeTotal;
  if (frac >= 0.22 && mistakes <= 2) return 3;
  if (frac >= 0.08 || mistakes <= 4) return 2;
  return 1;
}

function completeScene() {
  const timeBonus = Math.round(state.timeLeft) * SCORE.timeBonusPerSecond;
  const cleanBonus = state.mistakes === 0 ? SCORE.noMistakeBonus : 0;
  state.sceneScore += timeBonus + cleanBonus;
  syncScore();
  state.earnedStars = starsFor(state.timeLeft, state.timeTotal, state.mistakes);
  state.starsByScene[state.sceneIndex] = Math.max(
    state.starsByScene[state.sceneIndex] || 0, state.earnedStars);
  state.bestByScene[state.sceneIndex] = Math.max(
    state.bestByScene[state.sceneIndex] || 0, state.sceneScore);
  state.unlocked = Math.max(state.unlocked, Math.min(SCENES.length - 1, state.sceneIndex + 1));
  state.mode = 'complete';
  state.completeAt = state.animTime;
  state.hintSpot = null;
  stopPad();
  sfx.fanfare(state.earnedStars);
  storeSave();
}

function failScene() {
  state.mode = 'failed';
  state.hintSpot = null;
  stopPad();
  sfx.fail();
}

function goMenu() {
  state.mode = 'menu';
  state.hintSpot = null;
  stopPad();
}

// --------------------------------------------------------------- marking

function burst(diff) {
  const colours = ['#ffd166', '#ffb53a', '#fff6e3', '#3ddc97', '#ff9eb5'];
  for (const isRight of [false, true]) {
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 42 + Math.random() * 95;
      state.particles.push({
        x: diff.x,
        y: diff.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 26,
        born: state.animTime,
        life: 0.65 + Math.random() * 0.45,
        size: 2.4 + Math.random() * 3.2,
        colour: colours[i % colours.length],
        isRight,
      });
    }
  }
}

function markAt(local) {
  if (state.mode !== 'playing') return;
  const diff = hitDifference(state.sceneIndex, local.x, local.y, state.found);
  if (diff) {
    state.found.add(diff.id);
    state.foundAt.set(diff.id, state.animTime);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = SCORE.findBase
      + Math.min(state.streak - 1, SCORE.comboCap) * SCORE.comboStep;
    state.sceneScore += points;
    syncScore();
    burst(diff);
    const origin = local.isRight ? PANEL_RIGHT : PANEL_LEFT;
    state.pops.push({
      label: `+${points}${state.streak >= 3 ? `  x${state.streak}` : ''}`,
      x: origin.x + diff.x,
      y: origin.y + diff.y - diff.r - 8,
      at: state.animTime,
      colour: '#ffd166',
    });
    if (state.hintSpot && state.hintSpot.diff.id === diff.id) state.hintSpot = null;
    // Earn a hint back every few finds, so the endgame is never hopeless.
    if (state.found.size - state.hintsEarnedAt >= HINTS.earnEveryFinds) {
      state.hintsEarnedAt = state.found.size;
      state.hints += 1;
      state.pops.push({
        label: '+1 hint',
        x: 1190,
        y: 96,
        at: state.animTime,
        colour: '#57c7e3',
      });
    }
    sfx.find(state.streak);
    if (state.found.size >= DIFFERENCES[state.sceneIndex].length) {
      // Let the last ring pop before the overlay arrives.
      window.setTimeout(() => { if (state.mode === 'playing') completeScene(); }, 650);
      state.mode = 'celebrating';
    }
    return;
  }
  if (hitsFound(state.sceneIndex, local.x, local.y, state.found)) {
    return; // re-clicking a found ring: gentle no-op, no penalty
  }
  // Wrong mark: red ripple, time penalty, streak reset, edge pulse.
  state.mistakes += 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - SCORE.wrongTimePenalty);
  state.wrongMarks.push({ x: local.x, y: local.y, isRight: local.isRight, at: state.animTime });
  state.edgePulse = 0.6;
  const origin = local.isRight ? PANEL_RIGHT : PANEL_LEFT;
  state.pops.push({
    label: `-${SCORE.wrongTimePenalty}s`,
    x: origin.x + local.x,
    y: origin.y + local.y - 24,
    at: state.animTime,
    colour: '#ff6b7a',
  });
  sfx.wrong();
  if (state.timeLeft <= 0) failScene();
}

function useHint() {
  if (state.mode !== 'playing' || state.hints <= 0) return;
  const diff = randomUnfound(state.sceneIndex, state.found);
  if (!diff) return;
  state.hints -= 1;
  state.sceneScore = Math.max(0, state.sceneScore - SCORE.hintCost);
  syncScore();
  state.hintSpot = { diff, until: state.animTime + HINTS.spotlightSeconds };
  state.pops.push({
    label: `-${SCORE.hintCost}`,
    x: 640,
    y: 118,
    at: state.animTime,
    colour: '#57c7e3',
  });
  sfx.hint();
}

// ----------------------------------------------------------------- input

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function onPoint(x, y) {
  sfx.unlock();
  if (state.mode === 'menu') {
    for (let i = 0; i < SCENES.length; i++) {
      if (i <= state.unlocked && inRect(x, y, sceneCardRect(i))) {
        sfx.click();
        startScene(i);
        return;
      }
    }
    return;
  }
  if (state.mode === 'complete') {
    if (inRect(x, y, NEXT_BUTTON)) {
      sfx.click();
      if (state.sceneIndex >= SCENES.length - 1) {
        goMenu();
      } else {
        state.baseScore = state.score;
        startScene(state.sceneIndex + 1, true);
      }
    }
    return;
  }
  if (state.mode === 'failed') {
    if (inRect(x, y, RETRY_BUTTON)) {
      sfx.click();
      startScene(state.sceneIndex, state.baseScore > 0);
    }
    return;
  }
  if (state.mode === 'paused') {
    state.mode = 'playing';
    startPad();
    return;
  }
  if (state.mode !== 'playing') return;
  for (const b of BUTTONS) {
    if (!inRect(x, y, b)) continue;
    sfx.click();
    if (b.id === 'hint') useHint();
    if (b.id === 'lens') state.lensToggle = !state.lensToggle;
    if (b.id === 'pause') { state.mode = 'paused'; stopPad(); }
    if (b.id === 'menu') goMenu();
    return;
  }
  const local = panelLocal(x, y);
  if (local) markAt(local);
}

function onKey(action) {
  sfx.unlock();
  if (action === 'mute') {
    state.muted = setMuted(!isMuted());
    storeSave();
    return;
  }
  if (action.startsWith('scene-')) {
    const index = Number(action.slice(6)) - 1;
    if (index <= state.unlocked && state.mode !== 'complete') startScene(index);
    return;
  }
  switch (action) {
    case 'hint':
      useHint();
      break;
    case 'pause':
      if (state.mode === 'playing') { state.mode = 'paused'; stopPad(); }
      else if (state.mode === 'paused') { state.mode = 'playing'; startPad(); }
      break;
    case 'escape':
      if (state.mode === 'playing') { state.mode = 'paused'; stopPad(); }
      else goMenu();
      break;
    case 'restart':
      if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'failed') {
        startScene(state.sceneIndex, state.baseScore > 0);
      }
      break;
    case 'lens-toggle':
      state.lensToggle = !state.lensToggle;
      break;
    case 'mark':
      if (state.mode === 'playing' && state.crosshair.visible) {
        markAt({ x: state.crosshair.x, y: state.crosshair.y, isRight: false });
      } else if (state.mode === 'menu') {
        startScene(Math.min(state.unlocked, SCENES.length - 1));
      }
      break;
    default:
      break;
  }
}

const input = attachInput(canvas, {
  onPoint,
  onMove(x, y, inside) {
    state.mouse.x = x;
    state.mouse.y = y;
    state.mouse.inside = inside;
  },
  onKey,
  onLensKey(held) {
    state.lensHeld = held;
  },
  onCrosshairShow() {
    if (state.mode === 'playing') state.crosshair.visible = true;
  },
});

// ------------------------------------------------------------ shot modes
// Deterministic dressed frames for screenshots: ?shot=play|harbor|menu|complete
// The animation clock is pinned, so rings, streak flame and timer bar render
// exactly the same on every load.

function dressShot(kind) {
  state.shot = kind;
  state.animTime = 12;
  const foundAgo = (ids) => {
    for (const id of ids) {
      state.found.add(id);
      state.foundAt.set(id, state.animTime - 6);
    }
  };
  if (kind === 'menu') {
    state.mode = 'menu';
    state.unlocked = 4;
    state.starsByScene = [3, 2, 3, 1, 0];
    state.bestByScene = [1480, 1210, 1690, 990, 0];
    state.mouse = { x: 150, y: 560, inside: true };
    return;
  }
  // Extra dressed frames for the later scenes (same idea, other twins).
  const extraShots = {
    glass: { scene: 2, found: ['g-sign', 'g-flowers', 'g-pot', 'g-butterfly'], score: 1240, streak: 4, timeLeft: 128 },
    train: { scene: 3, found: ['t-clock', 't-poster', 't-door', 't-pigeon'], score: 1310, streak: 3, timeLeft: 141 },
    snow: { scene: 4, found: ['s-star', 's-scarf', 's-awning', 's-gift', 's-lights'], score: 1620, streak: 5, timeLeft: 156 },
  };
  if (extraShots[kind]) {
    const shot = extraShots[kind];
    state.sceneIndex = shot.scene;
    state.mode = 'playing';
    foundAgo(shot.found);
    state.score = shot.score;
    state.sceneScore = shot.score;
    state.streak = shot.streak;
    state.bestStreak = shot.streak;
    state.hints = 2;
    state.timeTotal = SCENE_TIME[shot.scene];
    state.timeLeft = shot.timeLeft;
    state.starsByScene = [3, 2, 0, 0, 0];
    return;
  }
  if (kind === 'harbor') {
    state.sceneIndex = 1;
    state.mode = 'playing';
    foundAgo(['h-gull', 'h-sail', 'h-sign']);
    state.score = 980;
    state.sceneScore = 980;
    state.streak = 3;
    state.bestStreak = 3;
    state.hints = 3;
    state.timeTotal = SCENE_TIME[1];
    state.timeLeft = 121;
    state.starsByScene = [3, 0, 0, 0, 0];
    return;
  }
  if (kind === 'complete') {
    state.sceneIndex = 0;
    state.mode = 'complete';
    foundAgo(DIFFERENCES[0].map((d) => d.id));
    state.score = 1875;
    state.sceneScore = 1875;
    state.streak = 5;
    state.bestStreak = 5;
    state.mistakes = 1;
    state.hints = 2;
    state.timeTotal = SCENE_TIME[0];
    state.timeLeft = 47;
    state.earnedStars = 3;
    state.completeAt = state.animTime - 3;
    state.starsByScene = [3, 0, 0, 0, 0];
    return;
  }
  // Default 'play': the cover shot. Four found, three still hiding, a hint
  // spotlight breathing around the cat, streak alive, timer mid-flight.
  state.sceneIndex = 0;
  state.mode = 'playing';
  foundAgo(['m-lantern', 'm-awning', 'm-sign', 'm-fruit']);
  state.score = 1450;
  state.sceneScore = 1450;
  state.streak = 4;
  state.bestStreak = 4;
  state.hints = 2;
  state.timeTotal = SCENE_TIME[0];
  state.timeLeft = 94;
  const cat = DIFFERENCES[0].find((d) => d.id === 'm-cat');
  state.hintSpot = { diff: cat, until: state.animTime + 60 };
  state.pops.push({
    label: '+175  x4',
    x: PANEL_RIGHT.x + 452,
    y: PANEL_RIGHT.y + 128,
    at: state.animTime - 0.25,
    colour: '#ffd166',
  });
  // A frozen sparkle halo around the most recent find.
  const sign = DIFFERENCES[0].find((d) => d.id === 'm-sign');
  for (const isRight of [false, true]) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      state.particles.push({
        x: sign.x + Math.cos(angle) * 44,
        y: sign.y + Math.sin(angle) * 44,
        vx: 0,
        vy: 0,
        born: state.animTime - 0.2,
        life: 10,
        size: 3.4,
        colour: i % 3 ? '#ffd166' : '#fff6e3',
        isRight,
      });
    }
  }
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) dressShot(shotParam);

// ------------------------------------------------------------------ loop

let lastStamp = performance.now();

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.shot) {
    state.animTime += dt;
    if (state.mode === 'playing') {
      state.timeLeft -= dt;
      const whole = Math.ceil(state.timeLeft);
      if (state.timeLeft <= 10.5 && whole !== state.lastTickSecond && whole > 0) {
        state.lastTickSecond = whole;
        sfx.tick();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        failScene();
      }
      input.updateCrosshair(state, dt);
    }
    // Particles drift and settle.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 130 * dt;
      p.vx *= (1 - dt * 1.6);
    }
    state.particles = state.particles.filter(
      (p) => state.animTime - p.born < p.life);
    state.wrongMarks = state.wrongMarks.filter(
      (w) => state.animTime - w.at < 0.75);
    state.pops = state.pops.filter((p) => state.animTime - p.at < 1.15);
    state.edgePulse = Math.max(0, state.edgePulse - dt * 1.1);
    if (state.hintSpot && state.animTime >= state.hintSpot.until) state.hintSpot = null;
  }
  state.lensOn = state.lensToggle || state.lensHeld;
  draw(ctx, state);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
})();
