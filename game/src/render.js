window.Twins = window.Twins || {};
(() => {
const { STAGE, PANEL, PANEL_LEFT, PANEL_RIGHT, PALETTE, FONTS, LENS, SCENES, DIFFERENCES, TOTAL_DIFFERENCES, activeSet } = window.Twins;
// All drawing that is not a scene: stage backdrop, HUD, panel frames,
// found markers, particles, magnifier lens, menu and overlays.
//
// Scene panels are painted once into offscreen canvases and blitted each
// frame; the painters are detailed and there is no reason to re-run them
// sixty times a second. The cache also feeds the magnifier lens.


// Clickable regions, shared with input handling in main.js.
const BUTTONS = [
  { id: 'hint', label: 'Hint (H)', x: 742, y: 666, w: 118, h: 42 },
  { id: 'lens', label: 'Lens (Z)', x: 870, y: 666, w: 118, h: 42 },
  { id: 'pause', label: 'Pause (P)', x: 998, y: 666, w: 118, h: 42 },
  { id: 'menu', label: 'Menu (Esc)', x: 1126, y: 666, w: 130, h: 42 },
];
const NEXT_BUTTON = { id: 'next', x: 520, y: 512, w: 240, h: 56 };
const RETRY_BUTTON = { id: 'retry', x: 520, y: 512, w: 240, h: 56 };

function sceneCardRect(i) {
  return { x: 36 + i * 248, y: 452, w: 228, h: 228 };
}

// ------------------------------------------------------------- panel cache

const panelCache = new Map();

function panelCanvas(sceneIndex, isRight) {
  const key = `${sceneIndex}:${isRight ? 'R' : 'L'}`;
  let canvas = panelCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = PANEL.width;
    canvas.height = PANEL.height;
    const pctx = canvas.getContext('2d');
    const active = activeSet(sceneIndex, isRight);
    SCENES[sceneIndex].paint(pctx, (id) => active.has(id));
    panelCache.set(key, canvas);
  }
  return canvas;
}

// ---------------------------------------------------------------- helpers

function rr(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, colour, align = 'center', weight = 'bold', family = FONTS.ui) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function star(ctx, x, y, r, filled, colour = PALETTE.goldBright) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? r * 0.46 : r;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? colour : 'rgba(255,246,227,0.18)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#c47f17' : 'rgba(255,246,227,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Stage backdrop: deep plum with a soft radial glow and drifting motes.
function drawBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  g.addColorStop(0, '#241238');
  g.addColorStop(0.55, '#1d1430');
  g.addColorStop(1, '#120b22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const glowG = ctx.createRadialGradient(640, 330, 60, 640, 330, 760);
  glowG.addColorStop(0, 'rgba(255,170,80,0.13)');
  glowG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowG;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  // Firefly motes, deterministic from index + time so shot mode is stable.
  for (let i = 0; i < 42; i++) {
    const seedX = ((i * 173) % 1240) + 20;
    const seedY = ((i * 269) % 680) + 16;
    const drift = Math.sin(state.animTime * 0.5 + i * 1.7) * 9;
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.13 * (0.5 + 0.5 * Math.sin(state.animTime * 1.3 + i * 2.3));
    ctx.beginPath();
    ctx.arc(seedX + drift, seedY + Math.cos(state.animTime * 0.4 + i) * 6, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();
  }
}

// --------------------------------------------------------------- markers

// The satisfying found ring: double gold ring, white core line, check badge.
function drawFoundRing(ctx, x, y, r, popScale, pulse) {
  const rad = r * popScale * (1 + pulse * 0.03);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(x, y, rad - 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff6e3';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, rad + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,181,58,0.45)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Check badge at the ring's upper right.
  const bx = x + rad * 0.72;
  const by = y - rad * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.mint;
  ctx.fill();
  ctx.strokeStyle = '#0d5c3a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 6, by + 0.5);
  ctx.lineTo(bx - 1.5, by + 5);
  ctx.lineTo(bx + 6.5, by - 5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawWrongMark(ctx, x, y, age) {
  const t = Math.min(1, age / 0.7);
  const alpha = 1 - t * t;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, 12 + t * 30, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const s = 11;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s);
  ctx.lineTo(x + s, y + s);
  ctx.moveTo(x + s, y - s);
  ctx.lineTo(x - s, y + s);
  ctx.strokeStyle = '#ff6b7a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

// Hint spotlight: a soft breathing dashed ring, clearly not a found marker.
function drawHintSpot(ctx, x, y, r, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 6);
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.7);
  g.addColorStop(0, 'rgba(255,240,190,0.30)');
  g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
  ctx.beginPath();
  ctx.arc(x, y, r * (1.08 + pulse * 0.14), 0, Math.PI * 2);
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 34;
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- panels

function drawPanel(ctx, state, origin, isRight, label) {
  const { x, y } = origin;
  // Frame with a soft drop shadow and gold inner edge.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  rr(ctx, x - 5, y - 5, PANEL.width + 10, PANEL.height + 10, 16, PALETTE.panelFrame);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, PANEL.width, PANEL.height, 11);
  ctx.clip();
  ctx.drawImage(panelCanvas(state.sceneIndex, isRight), x, y);
  // Found rings on both twins.
  for (const d of DIFFERENCES[state.sceneIndex]) {
    if (!state.found.has(d.id)) continue;
    const age = state.animTime - (state.foundAt.get(d.id) ?? -10);
    const pop = age < 0.45 ? 0.55 + 0.62 * (1 - Math.pow(1 - age / 0.45, 3)) : 1.06 - 0.06 * Math.min(1, (age - 0.45) / 0.3);
    drawFoundRing(ctx, x + d.x, y + d.y, Math.max(26, d.r * 0.82), pop, Math.sin(state.animTime * 2.4 + d.x));
  }
  // Hint spotlight on both panels.
  if (state.hintSpot && state.animTime < state.hintSpot.until) {
    const d = state.hintSpot.diff;
    drawHintSpot(ctx, x + d.x, y + d.y, d.r, state.animTime);
  }
  // Wrong marks only where clicked.
  for (const w of state.wrongMarks) {
    if (w.isRight !== isRight) continue;
    drawWrongMark(ctx, x + w.x, y + w.y, state.animTime - w.at);
  }
  // Sparkle particles belonging to this panel.
  for (const p of state.particles) {
    if (p.isRight !== isRight) continue;
    const t = (state.animTime - p.born) / p.life;
    if (t < 0 || t > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    ctx.arc(x + p.x, y + p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fillStyle = p.colour;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  rr(ctx, x - 5, y - 5, PANEL.width + 10, PANEL.height + 10, 16, null, PALETTE.panelFrameEdge, 2.5);
  // Panel label tag.
  const tagW = 118;
  rr(ctx, x + 14, y + 12, tagW, 30, 15, 'rgba(18,10,34,0.78)', 'rgba(255,209,102,0.55)', 1.6);
  text(ctx, label, x + 14 + tagW / 2, y + 28, 15, PALETTE.goldBright, 'center', 'bold', FONTS.ui);
}

// Magnifier: a circular zoom that mirrors onto both panels at once, so the
// eye can compare the same spot in the two twins without moving.
function drawLens(ctx, state) {
  if (!state.lensOn || !state.mouse.inside) return;
  const local = panelLocal(state.mouse.x, state.mouse.y);
  if (!local) return;
  for (const [origin, isRight] of [[PANEL_LEFT, false], [PANEL_RIGHT, true]]) {
    const cx = origin.x + local.x;
    const cy = origin.y + local.y;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, LENS.radius, 0, Math.PI * 2);
    ctx.clip();
    const src = panelCanvas(state.sceneIndex, isRight);
    const half = LENS.radius / LENS.zoom;
    ctx.drawImage(src, local.x - half, local.y - half, half * 2, half * 2,
      cx - LENS.radius, cy - LENS.radius, LENS.radius * 2, LENS.radius * 2);
    // Re-draw found rings inside the lens at zoom scale.
    for (const d of DIFFERENCES[state.sceneIndex]) {
      if (!state.found.has(d.id)) continue;
      const dx = (d.x - local.x) * LENS.zoom;
      const dy = (d.y - local.y) * LENS.zoom;
      if (Math.hypot(dx, dy) > LENS.radius + d.r) continue;
      drawFoundRing(ctx, cx + dx, cy + dy, Math.max(26, d.r * 0.82) * LENS.zoom, 1, 0);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, LENS.radius, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, LENS.radius + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,181,58,0.4)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Crosshair centre dot.
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

// Which panel (if any) a stage point is in, and its panel-local coords.
function panelLocal(stageX, stageY) {
  for (const [origin, isRight] of [[PANEL_LEFT, false], [PANEL_RIGHT, true]]) {
    const x = stageX - origin.x;
    const y = stageY - origin.y;
    if (x >= 0 && x <= PANEL.width && y >= 0 && y <= PANEL.height) {
      return { x, y, isRight };
    }
  }
  return null;
}

// Keyboard crosshair, mirrored on both panels like the lens.
function drawCrosshair(ctx, state) {
  if (!state.crosshair.visible || state.mode !== 'playing') return;
  for (const origin of [PANEL_LEFT, PANEL_RIGHT]) {
    const cx = origin.x + state.crosshair.x;
    const cy = origin.y + state.crosshair.y;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.stroke();
    for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.65, cy + dy * 0.65);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------- HUD

function drawHud(ctx, state) {
  const scene = SCENES[state.sceneIndex];
  const total = DIFFERENCES[state.sceneIndex].length;
  const foundCount = state.found.size;
  const remain = total - foundCount;

  // Left: scene name and progress dots.
  text(ctx, `Scene ${state.sceneIndex + 1} of 5`, 28, 24, 15, PALETTE.paperDim, 'left');
  text(ctx, scene.name, 28, 52, 27, PALETTE.paper, 'left', 'bold', FONTS.display);
  for (let i = 0; i < 5; i++) {
    const dx = 34 + i * 26;
    ctx.beginPath();
    ctx.arc(dx, 80, 7, 0, Math.PI * 2);
    ctx.fillStyle = i === state.sceneIndex ? scene.accent
      : (state.starsByScene[i] > 0 ? PALETTE.gold : 'rgba(255,246,227,0.22)');
    ctx.fill();
    if (i === state.sceneIndex) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Centre: the big remain counter — the number the whole game is about.
  const counter = remain === 1 ? '1 difference remains' : `${remain} differences remain`;
  ctx.save();
  ctx.shadowColor = 'rgba(255,150,50,0.45)';
  ctx.shadowBlur = 16;
  text(ctx, counter, 640, 38, 40, PALETTE.goldBright, 'center', 'bold', FONTS.display);
  ctx.restore();
  // Found/total pips under the counter.
  const pipGap = 26;
  const pipStart = 640 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i++) {
    const px = pipStart + i * pipGap;
    ctx.beginPath();
    ctx.arc(px, 72, 8.5, 0, Math.PI * 2);
    if (i < foundCount) {
      ctx.fillStyle = PALETTE.mint;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px - 4, 72);
      ctx.lineTo(px - 1, 75.5);
      ctx.lineTo(px + 4.5, 68.5);
      ctx.strokeStyle = '#0d3d28';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,246,227,0.55)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  // Right: score, streak flame, hints.
  text(ctx, 'SCORE', 1252, 22, 13, PALETTE.paperDim, 'right');
  text(ctx, String(state.score), 1252, 48, 30, PALETTE.paper, 'right');
  // Streak flame.
  const flameX = 1010;
  const flameY = 44;
  const flicker = 1 + Math.sin(state.animTime * 9) * 0.08;
  ctx.save();
  ctx.translate(flameX, flameY);
  ctx.scale(flicker, flicker);
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.bezierCurveTo(11, -4, 13, 6, 7, 14);
  ctx.bezierCurveTo(3, 19, -3, 19, -7, 14);
  ctx.bezierCurveTo(-13, 6, -9, -5, 0, -17);
  ctx.fillStyle = state.streak >= 2 ? PALETTE.ember : 'rgba(255,246,227,0.25)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.bezierCurveTo(6, 1, 6, 8, 3, 12);
  ctx.bezierCurveTo(0, 15, -4, 12, -5, 7);
  ctx.bezierCurveTo(-6, 1, -3, -3, 0, -6);
  ctx.fillStyle = state.streak >= 2 ? PALETTE.goldBright : 'rgba(255,246,227,0.18)';
  ctx.fill();
  ctx.restore();
  text(ctx, state.streak >= 2 ? `x${state.streak} streak` : 'streak', flameX + 20, 44, 17,
    state.streak >= 2 ? PALETTE.goldBright : PALETTE.paperDim, 'left');
  // Hint purse.
  text(ctx, `Hints: ${state.hints}`, 1152, 78, 17, state.hints > 0 ? PALETTE.sky : PALETTE.rose, 'right');

  // Timer bar across the stage, amber then red and pulsing under 30s.
  const frac = Math.max(0, Math.min(1, state.timeLeft / state.timeTotal));
  const low = state.timeLeft <= 30;
  const pulse = low ? 0.72 + 0.28 * Math.sin(state.animTime * 7) : 1;
  rr(ctx, 24, 92, 1232, 9, 4.5, 'rgba(255,246,227,0.14)');
  const barColour = state.timeLeft <= 15 ? PALETTE.danger
    : low ? PALETTE.amber : PALETTE.mint;
  ctx.save();
  ctx.globalAlpha = pulse;
  if (frac > 0) rr(ctx, 24, 92, Math.max(9, 1232 * frac), 9, 4.5, barColour);
  ctx.restore();
  // Clock readout at the bar's right end.
  rr(ctx, 1168, 58, 88, 30, 15, low ? 'rgba(255,71,87,0.85)' : 'rgba(18,10,34,0.75)',
    'rgba(255,209,102,0.5)', 1.6);
  text(ctx, formatTime(state.timeLeft), 1212, 74, 19, '#ffffff');
}

function drawBottomBar(ctx, state) {
  rr(ctx, 16, 656, 1248, 56, 14, 'rgba(18,10,34,0.72)', 'rgba(123,94,167,0.5)', 1.6);
  text(ctx, 'Click either picture to mark  ·  Shift/Z lens  ·  Arrows+Enter keys  ·  M mute',
    36, 684, 16.5, 'rgba(255,246,227,0.82)', 'left', 'normal');
  for (const b of BUTTONS) {
    const active = (b.id === 'lens' && state.lensOn) || (b.id === 'hint' && state.hints > 0);
    const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w
      && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
    rr(ctx, b.x, b.y, b.w, b.h, 11,
      hover ? '#4a3577' : active ? '#38265c' : '#2a1c47',
      active ? PALETTE.gold : 'rgba(160,140,200,0.55)', active ? 2.4 : 1.6);
    const label = b.id === 'hint' ? `Hint ×${state.hints} (H)` : b.label;
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 16.5,
      b.id === 'hint' && state.hints === 0 ? 'rgba(255,246,227,0.4)' : PALETTE.paper);
  }
  if (state.muted) text(ctx, 'muted', 700, 684, 14, PALETTE.rose, 'right');
}

// Score popups rising from a find.
function drawPops(ctx, state) {
  for (const pop of state.pops) {
    const age = state.animTime - pop.at;
    if (age < 0 || age > 1.1) continue;
    const t = age / 1.1;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 6;
    text(ctx, pop.label, pop.x, pop.y - t * 54, 26, pop.colour, 'center', 'bold', FONTS.display);
    ctx.restore();
  }
}

// Red edge pulse after a wrong mark.
function drawEdgePulse(ctx, state) {
  if (state.edgePulse <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.55, state.edgePulse);
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, STAGE.width, STAGE.height);
  ctx.restore();
}

// ------------------------------------------------------------------ menu

function drawMenu(ctx, state) {
  // Title with lantern dots either side.
  text(ctx, 'Twins of the Lantern Market', 640, 66, 58, PALETTE.paper, 'center', 'bold', FONTS.display);
  text(ctx, `Five painted scenes, ${TOTAL_DIFFERENCES} differences hiding in plain sight. Spot them before the lanterns burn down.`,
    640, 112, 19, PALETTE.paperDim, 'center', 'normal');
  for (const lx of [212, 1068]) {
    ctx.save();
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.ellipse(lx, 66, 17, 23, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8a5c';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5a3220';
    ctx.fillRect(lx - 7, 40, 14, 6);
    ctx.fillRect(lx - 7, 86, 14, 6);
  }

  // Twin preview of the market, with a few rings already found.
  const preview = { w: 372, h: 335, y: 138 };
  const leftX = 640 - preview.w - 26;
  const rightX = 640 + 26;
  for (const [px, isRight] of [[leftX, false], [rightX, true]]) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    rr(ctx, px - 4, preview.y - 4, preview.w + 8, preview.h + 8, 13, PALETTE.panelFrame);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, preview.y, preview.w, preview.h, 9);
    ctx.clip();
    ctx.drawImage(panelCanvas(0, isRight), px, preview.y, preview.w, preview.h);
    const scale = preview.w / PANEL.width;
    for (const id of ['m-lantern', 'm-awning', 'm-fruit']) {
      const d = DIFFERENCES[0].find((dd) => dd.id === id);
      drawFoundRing(ctx, px + d.x * scale, preview.y + d.y * scale, Math.max(20, d.r * 0.82 * scale), 1, 0);
    }
    ctx.restore();
  }
  // VS medallion between the twins.
  ctx.beginPath();
  ctx.arc(640, preview.y + preview.h / 2, 31, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.strokeStyle = '#8a5a10';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'vs', 640, preview.y + preview.h / 2 + 1, 27, '#4a2c08', 'center', 'bold', FONTS.display);
  text(ctx, 'Click a scene card to start hunting', 640, 430, 18, PALETTE.goldBright);

  // Scene-select cards with thumbnails, diff counts and stars earned.
  SCENES.forEach((scene, i) => {
    const card = sceneCardRect(i);
    const locked = i > state.unlocked;
    const hover = !locked && state.mouse.x >= card.x && state.mouse.x <= card.x + card.w
      && state.mouse.y >= card.y && state.mouse.y <= card.y + card.h;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = hover ? 22 : 12;
    rr(ctx, card.x, card.y, card.w, card.h, 15, '#2a1c47',
      hover ? PALETTE.goldBright : 'rgba(160,140,200,0.5)', hover ? 3 : 1.8);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(card.x + 10, card.y + 10, card.w - 20, 118, 9);
    ctx.clip();
    ctx.drawImage(panelCanvas(i, false), card.x + 10, card.y + 10, card.w - 20, 118);
    if (locked) {
      ctx.fillStyle = 'rgba(14,8,28,0.72)';
      ctx.fillRect(card.x + 10, card.y + 10, card.w - 20, 118);
    }
    ctx.restore();
    text(ctx, `${i + 1}. ${scene.short}`, card.x + card.w / 2, card.y + 148, 19,
      locked ? 'rgba(255,246,227,0.45)' : PALETTE.paper, 'center', 'bold', FONTS.display);
    if (locked) {
      text(ctx, 'Clear the scene before', card.x + card.w / 2, card.y + 176, 14.5, 'rgba(255,246,227,0.5)', 'center', 'normal');
      text(ctx, 'to unlock', card.x + card.w / 2, card.y + 196, 14.5, 'rgba(255,246,227,0.5)', 'center', 'normal');
    } else {
      text(ctx, `${DIFFERENCES[i].length} differences`, card.x + card.w / 2, card.y + 176, 15, scene.accent);
      for (let s = 0; s < 3; s++) {
        star(ctx, card.x + 52 + s * 34, card.y + 206, 14, s < (state.starsByScene[i] || 0));
      }
      if (state.bestByScene[i]) {
        text(ctx, `best ${state.bestByScene[i]}`, card.x + card.w - 14, card.y + 207, 13.5,
          'rgba(255,246,227,0.6)', 'right', 'normal');
      }
    }
  });
}

// -------------------------------------------------------------- overlays

function overlayCard(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,5,22,0.62)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const x = (STAGE.width - w) / 2;
  const y = (STAGE.height - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 34;
  rr(ctx, x, y, w, h, 22, '#2c1e47', PALETTE.gold, 2.6);
  ctx.restore();
  return { x, y };
}

function bigButton(ctx, rect, label, state) {
  const hover = state.mouse.x >= rect.x && state.mouse.x <= rect.x + rect.w
    && state.mouse.y >= rect.y && state.mouse.y <= rect.y + rect.h;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 15, hover ? '#ffc65c' : PALETTE.gold, '#8a5a10', 2.6);
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 22, '#4a2c08', 'center', 'bold', FONTS.display);
}

function drawComplete(ctx, state) {
  const scene = SCENES[state.sceneIndex];
  const last = state.sceneIndex === SCENES.length - 1;
  const { x, y } = overlayCard(ctx, 560, 470);
  text(ctx, last ? 'The fair is yours!' : 'Scene complete!', 640, y + 58, 40, PALETTE.paper, 'center', 'bold', FONTS.display);
  text(ctx, scene.name, 640, y + 98, 19, scene.accent);
  // Stars, popping in one by one.
  for (let s = 0; s < 3; s++) {
    const age = state.animTime - state.completeAt - 0.25 - s * 0.3;
    const scale = age <= 0 ? 0.001 : Math.min(1, age / 0.35);
    const bounce = 1 + Math.sin(Math.min(1, Math.max(0, age / 0.35)) * Math.PI) * 0.35;
    star(ctx, 640 - 84 + s * 84, y + 160, 40 * scale * bounce, s < state.earnedStars);
  }
  const lines = [
    ['Differences found', `${state.found.size} / ${DIFFERENCES[state.sceneIndex].length}`],
    ['Time to spare', formatTime(state.timeLeft)],
    ['Wrong marks', String(state.mistakes)],
    ['Best streak', `x${state.bestStreak}`],
    ['Scene score', String(state.sceneScore)],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 222 + i * 35;
    text(ctx, label, x + 92, ly, 19, PALETTE.paperDim, 'left', 'normal');
    text(ctx, value, x + 468, ly, 20, PALETTE.paper, 'right');
    if (i < lines.length - 1) {
      ctx.beginPath();
      ctx.moveTo(x + 92, ly + 17);
      ctx.lineTo(x + 468, ly + 17);
      ctx.strokeStyle = 'rgba(255,246,227,0.14)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  });
  if (last) {
    const totalStars = state.starsByScene.reduce((a, b) => a + b, 0);
    text(ctx, `Campaign: ${totalStars} of 15 stars · total score ${state.score}`,
      640, y + 434 - 38, 18, PALETTE.goldBright);
  }
  bigButton(ctx, NEXT_BUTTON, last ? 'Back to menu' : 'Next scene  →', state);
}

function drawFailed(ctx, state) {
  const { y } = overlayCard(ctx, 540, 400);
  text(ctx, 'The lanterns burned down…', 640, y + 70, 36, PALETTE.paper, 'center', 'bold', FONTS.display);
  const remain = DIFFERENCES[state.sceneIndex].length - state.found.size;
  text(ctx, `${remain} ${remain === 1 ? 'difference was' : 'differences were'} still hiding in ${SCENES[state.sceneIndex].short}.`,
    640, y + 124, 19, PALETTE.paperDim, 'center', 'normal');
  text(ctx, 'The twins are patient. Look again — slower, corner by corner.',
    640, y + 158, 17, PALETTE.paperDim, 'center', 'normal');
  for (let s = 0; s < 3; s++) star(ctx, 640 - 70 + s * 70, y + 220, 32, false);
  text(ctx, `Found ${state.found.size} of ${DIFFERENCES[state.sceneIndex].length} · score ${state.sceneScore}`,
    640, y + 282, 19, PALETTE.goldBright);
  bigButton(ctx, RETRY_BUTTON, 'Try again', state);
}

function drawPaused(ctx, state) {
  const { y } = overlayCard(ctx, 480, 340);
  text(ctx, 'Paused', 640, y + 76, 44, PALETTE.paper, 'center', 'bold', FONTS.display);
  text(ctx, 'The twins hold still. The clock too.', 640, y + 124, 18, PALETTE.paperDim, 'center', 'normal');
  const rows = [
    'P / Esc — resume or menu',
    'H — hint spotlight',
    'Shift or Z — magnifier lens',
    'Arrows + Enter — keyboard hunt',
    'R — restart scene · M — mute',
  ];
  rows.forEach((row, i) => text(ctx, row, 640, y + 176 + i * 32, 17.5, PALETTE.paper, 'center', 'normal'));
}

// ------------------------------------------------------------------ main

function draw(ctx, state) {
  drawBackdrop(ctx, state);
  if (state.mode === 'menu') {
    drawMenu(ctx, state);
    drawPops(ctx, state);
    return;
  }
  drawHud(ctx, state);
  drawPanel(ctx, state, PANEL_LEFT, false, 'ORIGINAL');
  drawPanel(ctx, state, PANEL_RIGHT, true, 'THE TWIN');
  // Centre divider ornament between the panels.
  ctx.save();
  ctx.translate(640, 374);
  ctx.rotate(Math.PI / 4);
  rr(ctx, -13, -13, 26, 26, 5, '#38265c', PALETTE.gold, 2.2);
  ctx.restore();
  text(ctx, '◆', 640, 375, 13, PALETTE.goldBright);
  drawLens(ctx, state);
  drawCrosshair(ctx, state);
  drawBottomBar(ctx, state);
  drawPops(ctx, state);
  drawEdgePulse(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx, state);
  if (state.mode === 'complete') drawComplete(ctx, state);
  if (state.mode === 'failed') drawFailed(ctx, state);
}

Object.assign(window.Twins, { draw, panelLocal, panelCanvas, BUTTONS, NEXT_BUTTON, RETRY_BUTTON, sceneCardRect });
})();
