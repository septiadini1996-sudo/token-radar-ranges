// Token Radar — net edition (Node 22, standard library only).
//
// The program reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>), fits the
// value and odds models in lib/model.ts, writes the ranked board to /output/board.json, and copies
// this repository's dashboard/ and screenshots/ to /output. It writes /output/data.js, the dashboard's
// dataset, and /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// The integrity strip on the dashboard is earned, not printed: the whole build runs twice in this
// process — the board is rebuilt from the snapshot and the dossier is rebuilt from the written
// dashboard and screenshots — and the two runs must agree byte for byte. If they do not, the program
// exits non-zero and writes no checkmark anywhere. The hashes the page shows are the SHA-256 of the
// board and dossier bytes this run actually wrote.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps (reference/gate.json): the text cap shapes the bytes, the rest refuse. */
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** --name <value> out of the arguments, or the fallback. */
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));

/** Copy one directory's regular files into `to`, skipping names that start with a dot. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

// First build: the board, the dashboard's data, the copied page and screenshots, the dossier.
const first = buildRadar(snapshot);
const issue = boardIssue(first.board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const boardBytes = `${JSON.stringify({ rows: first.board })}\n`;
writeFileSync(join(out, 'board.json'), boardBytes);
copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3 or 4, the board, a detail view, a filtered view and the evidence\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

/** A screenshot's pixel dimensions, from its PNG IHDR or JPEG SOF marker; null when unreadable. */
function imageSize(bytes: Buffer): { w: number; h: number } | null {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) return null;
      const marker = bytes[at + 1]!;
      const len = bytes.readUInt16BE(at + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { h: bytes.readUInt16BE(at + 5), w: bytes.readUInt16BE(at + 7) };
      at += 2 + len;
    }
  }
  return null;
}

// The gate's screenshot caps, checked here so a bad capture fails with a readable reason:
// at most 512 KiB each, a long side of at most 1440 px and a short side of at least 800 px.
for (const name of shots) {
  const bytes = readFileSync(join(out, 'screenshots', name));
  const size = imageSize(bytes);
  if (bytes.length > SCREENSHOT_CAPS.max_bytes || size === null || Math.max(size.w, size.h) > 1440 || Math.min(size.w, size.h) < 800) {
    process.stderr.write(
      `token radar: screenshots/${name}: ${bytes.length} bytes, ${size === null ? 'dimensions unreadable' : `${size.w}x${size.h}`}: the gate takes at most ${SCREENSHOT_CAPS.max_bytes} bytes, a long side of at most 1440 and a short side of at least 800\n`,
    );
    process.exit(1);
  }
}
const dossierCaps = { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } };
const dossierBytes = buildDossier(out, dossierCaps);

// Second build, independent of the first: same snapshot in, and the bytes must match exactly.
const second = buildRadar(snapshot);
const boardBytes2 = `${JSON.stringify({ rows: second.board })}\n`;
const dossierBytes2 = buildDossier(out, dossierCaps);
if (boardBytes2 !== boardBytes || Buffer.compare(Buffer.from(dossierBytes2), Buffer.from(dossierBytes)) !== 0) {
  process.stderr.write('token radar: the in-process rebuild did not reproduce the board and dossier byte for byte: refusing to print an integrity strip\n');
  process.exit(1);
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
writeFileSync(join(out, 'dossier.json'), dossierBytes);
first.radar.integrity = { board_sha256: sha256(Buffer.from(boardBytes)), dossier_sha256: sha256(dossierBytes) };
writeFileSync(join(out, 'data.js'), dataScript(first.radar));

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols (${first.radar.ledger.ranked} ranked, ${first.radar.ledger.already_token} already token, ${first.radar.ledger.excluded} excluded by class), ${snapshot.watchlist.length} on the watchlist, ${first.board.length} rows scored\n` +
    `token radar: value model beta ${first.radar.value.beta} on ${first.radar.value.fit_n} traded comps, LOO ${first.radar.value.loo.toFixed(4)}; token-odds LOO Brier ${first.radar.odds.brier.toFixed(4)}; verdicts Farm ${first.radar.verdict_counts.Farm} / Thin ${first.radar.verdict_counts.Thin} / Skip ${first.radar.verdict_counts.Skip}\n` +
    `token radar: integrity rebuilt in-process, byte-identical (board sha256 ${first.radar.integrity.board_sha256.slice(0, 16)}…, dossier sha256 ${first.radar.integrity.dossier_sha256.slice(0, 16)}…)\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')}, ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`,
);
