// Saltwind Corsairs — entry program (main.ts).
// Hands the game in: copies game/ and screenshots/ from this
// repository into the output directory and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts (the kit's copy,
// unchanged). Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Node 22.18+ runs this TypeScript as-is; nothing is installed.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the competition sets on what an entry may hand in.
const ENTRY_CAPS = {
  game: { entries: 993, bytes: 48 * 1024 * 1024 },
  shots: { min: 3, max: 4, bytes: 256 * 1024 },
};

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Count every entry under a directory (files and folders alike) and
// add up the file bytes, without recursing.
function measureTree(root) {
  const tally = { entries: 0, bytes: 0 };
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop();
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const info = statSync(path);
      tally.entries += 1;
      if (info.isDirectory()) pending.push(path);
      else if (info.isFile()) tally.bytes += info.size;
      else throw new Error(`main.ts: ${path} is neither a plain file nor a directory`);
    }
  }
  return tally;
}

// Refuse the entry before copying anything, naming every problem.
function findProblems() {
  const problems = [];
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  } else {
    const { entries, bytes } = measureTree(gameDir);
    if (entries > ENTRY_CAPS.game.entries) {
      problems.push(`game/ holds ${entries} entries (max ${ENTRY_CAPS.game.entries})`);
    }
    if (bytes > ENTRY_CAPS.game.bytes) {
      problems.push(`game/ is ${bytes} bytes (max 48 MiB)`);
    }
  }

  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < ENTRY_CAPS.shots.min || shots.length > ENTRY_CAPS.shots.max) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > ENTRY_CAPS.shots.bytes) {
        problems.push(`screenshots/${name} is ${size} bytes (max 256 KiB)`);
      }
    }
  }
  return problems;
}

// Copy the entry into the output directory, then let the kit's
// buildDossier write the dossier from exactly what was copied.
function handIn() {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

function writeDossierFile() {
  try {
    const dossier = buildDossier(outputDir, DOSSIER_CAPS);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log('main.ts: wrote dossier.json');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}

const problems = findProblems();
if (problems.length > 0) {
  console.error(`main.ts: entry refused before copying:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  handIn();
  writeDossierFile();
  console.log(`main.ts: handed in to ${resolve(outputDir)}`);
}
