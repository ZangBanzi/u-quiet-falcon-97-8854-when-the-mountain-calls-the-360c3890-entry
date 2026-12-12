// When the Mountain Calls — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (game/index.html plus its ES
// modules; it plays offline in a desktop browser). This program is only the
// courier: it copies game/ and screenshots/ next to this file into the output
// directory and writes dossier.json there with make.fun's vendored game
// library, unchanged, so the gate can rebuild the same dossier byte for byte.
//
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader the output directory is /output and MAKEFUN_OUTPUT_DIR is unset.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for a game entry. Only text_max_bytes shapes the dossier
// bytes; the rest mirror what the scorer refuses (over 4 screenshots or one
// over 256 KiB, over 993 entries in game/, over 48 MiB of game files, a game
// path over 1000 bytes), so a local run fails the same way the gate would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mustExist(path: string, what: string): void {
  if (!existsSync(path)) {
    console.error(`main.ts: ${what} is missing at ${path}; nothing handed in.`);
    process.exit(1);
  }
}

// Count plain entries under a directory (files, directories and links alike),
// the way the gate counts game/ against its entry cap.
function countEntries(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += 1;
    if (entry.isDirectory()) total += countEntries(join(dir, entry.name));
  }
  return total;
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

// Fail before copying when the entry is already over a gate cap, with
// the measured number beside the cap, instead of handing in a dossier
// the scorer would refuse. Returns the screenshot names in cover order.
function preflight(gameFrom: string, shotsFrom: string): string[] {
  const problems: string[] = [];
  const entries = countEntries(gameFrom);
  if (entries > caps.game_max_files) {
    problems.push(`game/ has ${entries} entries (cap ${caps.game_max_files})`);
  }
  const names = readdirSync(shotsFrom)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (names.length < 3 || names.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${names.length} images (needs 3 to ${caps.screenshots.max})`);
  }
  for (const name of names) {
    const bytes = statSync(join(shotsFrom, name)).size;
    if (bytes > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${name} is ${bytes} bytes (cap ${caps.screenshots.max_bytes})`);
    }
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`main.ts: ${problem}`);
    process.exit(1);
  }
  return names;
}

const gameFrom = join(here, 'game');
const shotsFrom = join(here, 'screenshots');
mustExist(join(gameFrom, 'index.html'), 'game/index.html');
mustExist(shotsFrom, 'screenshots/');
const shotNames = preflight(gameFrom, shotsFrom);

mkdirSync(outDir, { recursive: true });
copyTree(gameFrom, join(outDir, 'game'));
copyTree(shotsFrom, join(outDir, 'screenshots'));

// A quick local sanity note on stderr-free stdout: what was handed in. The
// grader ignores stdout; locally it confirms the copy landed before the
// dossier is built from the copies, not from the sources.
const gameEntries = countEntries(join(outDir, 'game'));
console.log(
  `handing in game/ (${gameEntries} entries) and ${shotNames.length} screenshot(s): ${shotNames.join(', ')}`,
);

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const bytes = statSync(join(outDir, 'dossier.json')).size;
  console.log(`wrote dossier.json (${bytes} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name it plainly and fail, so a
  // local run shows exactly what the gate would refuse.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(
    `check game/ (${gameEntries} entries, cap ${caps.game_max_files}) and ` +
      `screenshots/ (${shotNames.length} images, cap ${caps.screenshots?.max}, ` +
      `${caps.screenshots?.max_bytes} bytes each) against the caps in RULES.txt.`,
  );
  process.exitCode = 1;
}
