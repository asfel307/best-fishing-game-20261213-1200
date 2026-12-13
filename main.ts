// Dawnline Lake hand-in program (Node 22, standard library only).
// The game is the static site in game/ beside this file: plain HTML, CSS and
// ES modules that run offline in a desktop browser. This program copies
// game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR, or
// /output in the grader) and writes dossier.json there with the vendored
// make.fun library, which is the summary the judge reads.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps the scorer applies: dossier text budget, at most 4 screenshots of at
// most 256 KiB each, and generous limits on the game tree itself.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('dossier.json written to ' + outputDir + ' (' + dossier.length + ' bytes)');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Entry refused, no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
