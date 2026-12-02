// Wordloom's hand-in (Node 22+, standard library only): copy game/ and
// screenshots/ from beside this file to /output and write the dossier the
// judge reads, with the vendored make.fun library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, as the kit's gate.json states them: the dossier
// text is capped at 160 KiB; the rest refuse an entry the scorer would
// refuse (more than 4 screenshots or one over 256 KiB; more than 993
// files in game/ or 48 MiB of game files, or a path under game/ over
// 1000 bytes). game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json, so the caps below leave them room.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${refusalLines(out, caps, err)}`);
  process.exitCode = 1;
}

/**
 * Every reason buildDossier would refuse `out`, one short line each:
 * counts and sizes over the caps, a missing index.html, a screenshot
 * that is not a PNG or JPEG. buildDossier stops at the first refusal,
 * so this lists them all for a local run, where the message is read.
 */
function refusalLines(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (path: string): void => {
    let listing;
    try {
      listing = readdirSync(path, { withFileTypes: true });
    } catch {
      lines.push(`dossier: ${path} cannot be read`);
      return;
    }
    for (const e of listing) {
      const full = join(path, e.name);
      entries += 1;
      if (e.isDirectory()) walk(full);
      else if (e.isFile()) {
        const size = lstatSync(full).size;
        bytes += size;
        if (full === join(gameDir, 'index.html')) indexBytes = size;
      } else lines.push(`dossier: ${full} is a symbolic link or special file`);
    }
  };
  try {
    walk(gameDir);
  } catch {
    lines.push('dossier: game/ is missing or not a directory');
  }
  if (entries > caps.game_max_files) lines.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) lines.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes)})`);
  if (indexBytes === -1) lines.push('dossier: game/index.html is missing');
  else if (indexBytes > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    lines.push('dossier: screenshots/ is missing or not a directory');
  }
  if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)})`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name} has a bad name`);
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > maxShotBytes) lines.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(maxShotBytes)})`);
  }
  if (lines.length === 0) return err.message;
  return `${lines.join('; ')} (buildDossier stopped at: ${err.message})`;
}
