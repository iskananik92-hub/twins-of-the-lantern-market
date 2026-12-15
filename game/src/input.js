window.Twins = window.Twins || {};
(() => {
const { STAGE, PANEL } = window.Twins;
// Mouse and keyboard input, translated into game intents.
//
// The canvas is CSS-scaled to fit the window, so every pointer event is
// converted back into the fixed 1280x720 stage coordinates first. This
// module knows nothing about scoring or scenes; it calls the handlers the
// game gives it: onPoint(stageX, stageY), onMove, onKey(action), and
// onLensKey(held) for the hold-Shift magnifier.


const KEY_ACTIONS = {
  h: 'hint',
  p: 'pause',
  r: 'restart',
  m: 'mute',
  z: 'lens-toggle',
  escape: 'escape',
  enter: 'mark',
  ' ': 'mark',
  1: 'scene-1',
  2: 'scene-2',
  3: 'scene-3',
  4: 'scene-4',
  5: 'scene-5',
};

const MOVE_KEYS = {
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
};

function attachInput(canvas, handlers) {
  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toStage(event);
    handlers.onMove(p.x, p.y, true);
  });
  canvas.addEventListener('pointerleave', () => handlers.onMove(-100, -100, false));
  canvas.addEventListener('pointerdown', (event) => {
    const p = toStage(event);
    handlers.onMove(p.x, p.y, true);
    handlers.onPoint(p.x, p.y);
  });
  // Touch should not scroll the page mid-hunt.
  canvas.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });

  const heldMoves = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'shift') {
      handlers.onLensKey(true);
      return;
    }
    if (MOVE_KEYS[key]) {
      event.preventDefault();
      heldMoves.add(key);
      handlers.onCrosshairShow();
      return;
    }
    const action = KEY_ACTIONS[key];
    if (action) {
      if (key === ' ' || key === 'enter') event.preventDefault();
      if (!event.repeat) handlers.onKey(action);
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'shift') handlers.onLensKey(false);
    heldMoves.delete(key);
  });

  window.addEventListener('blur', () => {
    heldMoves.clear();
    handlers.onLensKey(false);
  });

  // Called once per frame by the game loop: smooth crosshair movement from
  // whichever movement keys are currently held, clamped to the panel.
  return {
    updateCrosshair(state, dt) {
      if (!heldMoves.size) return;
      let dx = 0;
      let dy = 0;
      for (const key of heldMoves) {
        dx += MOVE_KEYS[key][0];
        dy += MOVE_KEYS[key][1];
      }
      const speed = 340; // panel pixels per second
      const len = Math.hypot(dx, dy) || 1;
      state.crosshair.x = Math.max(6, Math.min(PANEL.width - 6,
        state.crosshair.x + (dx / len) * speed * dt));
      state.crosshair.y = Math.max(6, Math.min(PANEL.height - 6,
        state.crosshair.y + (dy / len) * speed * dt));
      state.crosshair.visible = true;
    },
  };
}

Object.assign(window.Twins, { attachInput });
})();
