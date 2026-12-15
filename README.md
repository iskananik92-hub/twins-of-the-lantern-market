# twins-of-the-lantern-market

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/iskananik92-hub/twins-of-the-lantern-market/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/iskananik92-hub/twins-of-the-lantern-market/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400/leaderboard)

**Twins of the Lantern Market** is a spot-the-difference hunt across five
hand-drawn-by-code painted scenes. Every scene is rendered twice, side by
side — the original and its twin — with a set of differences planted only in
the twin: a lantern changes colour, a cat vanishes from its crates, a stall
number quietly becomes another number. Find them all before the timer bar
burns down.

## The scenes

1. **Lantern Market at Dusk** — 7 differences among fruit stalls, paper
   lanterns and one very sleepy cat.
2. **Harbor Dawn** — 8 differences: fishing boats, gulls and a lighthouse
   waking up.
3. **The Glasshouse** — 9 differences among orchids, butterflies and a
   watering can with ideas.
4. **Night Train Platform** — 10 differences in steam, pigeons and the
   9:08 to somewhere warm.
5. **Snow Village Fair** — 12 differences around a ferris wheel, cocoa and
   a snowman.

46 differences in total, with difficulty ramping by count and subtlety:
early rings are generous, later differences are smaller and sneakier
(colour swaps, pattern changes, flipped flags, lit/unlit windows, sign
changes, items added or missing, one growing watering can).

## How to play

- **Click either picture** to mark a difference. A correct mark rings both
  twins with gold, sparkles, chimes higher as your streak climbs, and pops
  the points. A wrong mark ripples red, costs **8 seconds** and resets the
  streak.
- The big counter always shows how many differences remain, with
  found/total pips; the timer bar turns amber, then red and pulsing, under
  30 seconds.
- **Hints** (button or `H`): 3 per scene, +1 earned every 4 finds. A hint
  pulses a soft spotlight around a random unfound difference and costs
  score.
- **Magnifier**: hold `Shift` or toggle with `Z` — a circular zoom lens
  that mirrors onto both panels at once, so you compare the same spot in
  both twins without moving your eyes.
- **Keyboard**: arrows/WASD move a mirrored crosshair, `Enter`/`Space`
  marks, `P` pauses, `R` restarts, `M` mutes, `1`–`5` jump to unlocked
  scenes, `Esc` goes back.
- Clear a scene to earn up to **3 stars** (time to spare and few wrong
  marks), unlock the next scene, and bank your score. Best scores and stars
  persist in `localStorage`.
- Sound is fully synthesised with WebAudio — chimes, thuds, hint shimmer,
  fanfare and a soft ambient pad. No audio files, no images, no network:
  every pixel is canvas code.

## Run it

Open `game/index.html` in desktop Chrome — it plays offline, straight from
the file. Or serve it:

```sh
node serve.ts
# Twins of the Lantern Market at http://localhost:8080/
```

## How it is built

Static files under `game/`, one clear job per source file. They load as
classic scripts in dependency order (sharing a `window.Twins` namespace)
rather than ES modules, so the game plays offline straight from a
`file://` URL with no server and no network requests:

- `game/index.html` — canvas and minimal CSS.
- `game/src/config.js` — layout, palette, timing and scoring constants.
- `game/src/random.js` — seeded RNG so both twins get identical decoration.
- `game/src/scenes.js` — the five scene painters, parameterised by variant.
- `game/src/differences.js` — the 46 planted differences as data, plus
  hit-testing.
- `game/src/render.js` — panels, HUD, markers, particles, lens, menu and
  overlays (scene panels are cached offscreen).
- `game/src/input.js` — mouse, keyboard and magnifier intents.
- `game/src/audio.js` — WebAudio-synthesised sound and ambient pad.
- `game/src/main.js` — state machine, main loop, and the deterministic
  `?shot=` modes used for screenshots (`play`, `harbor`, `menu`,
  `complete`).

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` via the kit's `buildDossier`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real 1280×720 renders of the game's own
code in headless Chrome; `shots.json` lists what each one shows.
