// Entry point for the make.fun recorded harness.
//
// Copies the playable game (game/) and the screenshots (screenshots/) into
// the output directory, then writes dossier.json describing them, using the
// kit's own buildDossier so the dossier matches what the scorer computes.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });

// The game itself: static files a desktop browser plays offline.
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

// The screenshots: real renders of the game's own code, cover first.
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

// The dossier, with the bounty's caps: source text budget, at most four
// screenshots of at most 256 KiB each, and the game-tree limits.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json written to ${outputDir} (${dossier.length} bytes)`);
console.log('game/ and screenshots/ copied; entry ready for scoring.');
