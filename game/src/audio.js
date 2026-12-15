window.Twins = window.Twins || {};
(() => {
// Synthesised sound: no audio files, everything is WebAudio oscillators.
// The context is created lazily on the first user gesture (browser policy)
// and a soft ambient pad loops underneath while a scene is being hunted.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}

// One enveloped oscillator note. `when` is seconds from now.
function tone(freq, { type = 'sine', dur = 0.25, gain = 0.2, when = 0, glideTo = null } = {}) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Short filtered-noise burst, used for the wrong-mark thud and sparkles.
function noise({ dur = 0.18, gain = 0.15, when = 0, freq = 800 } = {}) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// Pentatonic ladder so a growing streak literally climbs in pitch.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

const sfx = {
  unlock() {
    ensureContext();
  },
  // Correct mark: a bright two-note chime, higher with the streak.
  find(streak = 1) {
    const base = LADDER[Math.min(streak - 1, LADDER.length - 1)];
    tone(base, { type: 'triangle', dur: 0.32, gain: 0.24 });
    tone(base * 1.5, { type: 'sine', dur: 0.42, gain: 0.18, when: 0.07 });
    noise({ dur: 0.12, gain: 0.05, freq: 5200, when: 0.02 });
  },
  // Wrong mark: a dull thud that slides down.
  wrong() {
    tone(160, { type: 'sine', dur: 0.3, gain: 0.3, glideTo: 82 });
    noise({ dur: 0.16, gain: 0.14, freq: 420 });
  },
  // Hint: a soft shimmer arpeggio.
  hint() {
    [880, 1108.7, 1318.5, 1760].forEach((f, i) =>
      tone(f, { type: 'sine', dur: 0.5, gain: 0.1, when: i * 0.09 }));
  },
  // UI clicks and scene changes.
  click() {
    tone(660, { type: 'triangle', dur: 0.08, gain: 0.12 });
  },
  whoosh() {
    noise({ dur: 0.35, gain: 0.08, freq: 1400 });
  },
  // Last-ten-seconds tick.
  tick() {
    tone(1180, { type: 'square', dur: 0.05, gain: 0.05 });
  },
  // Scene cleared: a small fanfare, bigger when three stars were earned.
  fanfare(stars = 1) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, { type: 'triangle', dur: 0.55, gain: 0.2, when: i * 0.13 }));
    if (stars >= 3) {
      [1318.5, 1567.98, 2093].forEach((f, i) =>
        tone(f, { type: 'sine', dur: 0.7, gain: 0.14, when: 0.55 + i * 0.12 }));
    }
    tone(261.63, { type: 'sine', dur: 1.1, gain: 0.12, when: 0.1 });
  },
  // Time ran out.
  fail() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.4, gain: 0.18, when: i * 0.18 }));
  },
};

// --- Ambient pad ---------------------------------------------------------
// Two detuned triangles through a slow filter LFO: quiet enough to hunt by,
// warm enough to make the market feel like dusk. Started/stopped with play.

function startPad() {
  if (!ensureContext() || padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 640;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(filter.frequency);
  const oscs = [130.81, 196.0, 261.63].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = i * 4 - 4;
    o.connect(filter);
    o.start();
    return o;
  });
  filter.connect(gain).connect(master);
  lfo.start();
  padNodes = { gain, oscs, lfo };
}

function stopPad() {
  if (!padNodes || !ctx) return;
  const { gain, oscs, lfo } = padNodes;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  const stopAt = ctx.currentTime + 0.9;
  oscs.forEach((o) => o.stop(stopAt));
  lfo.stop(stopAt);
  padNodes = null;
}

function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.linearRampToValueAtTime(muted ? 0 : 0.55, ctx.currentTime + 0.1);
  return muted;
}

function isMuted() {
  return muted;
}

Object.assign(window.Twins, { sfx, startPad, stopPad, setMuted, isMuted });
})();
