#!/usr/bin/env node
/**
 * Temporal Anime Motion QA Sheet Generator (Start · Mid · End per shot)
 * Extracts 3 evenly spaced frames from each animated clip in <project>/clips/
 * (and/or the final assembled MP4) into a labeled 3-column × N-row contact sheet
 * (`<project>/out/qa_i2v_temporal.png`) + computes frame-to-frame motion telemetry
 * so `agents/anime-critic.md` can inspect real temporal stability & motion.
 *
 * Usage:
 *   node core/render/qa-i2v.mjs projects/nine-nazgul
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const projArg = process.argv[2];
if (!projArg) {
  console.error('Usage: node core/render/qa-i2v.mjs <project-dir>');
  process.exit(1);
}

const projDir = path.resolve(projArg);
const manifestPath = path.join(projDir, 'colab_inputs', 'colab_shots.json');
const clipsDir = path.join(projDir, 'clips');
const outDir = path.join(projDir, 'out');
const tmpDir = path.join(outDir, '_qa_frames');
fs.mkdirSync(tmpDir, { recursive: true });

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const shots = manifest.shots || [];

function probeDuration(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    file
  ], { encoding: 'utf8' }).trim();
  return parseFloat(out) || 2.0;
}

function measureDiff(imgA, imgB) {
  // Mean absolute pixel difference (0..100 scale) using ffmpeg blend+signalstats
  try {
    const out = execFileSync('ffmpeg', [
      '-i', imgA, '-i', imgB,
      '-filter_complex', 'blend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
      '-f', 'null', '-'
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const m = out.match(/YAVG=([0-9.]+)/);
    return m ? Number((parseFloat(m[1]) / 2.55).toFixed(2)) : null;
  } catch {
    return null;
  }
}

const rows = [];
const telemetry = [];

for (let i = 0; i < shots.length; i++) {
  const shot = shots[i];
  const clipPath = path.join(clipsDir, `${shot.id}.mp4`);
  if (!fs.existsSync(clipPath)) {
    throw new Error(`Missing clip: ${clipPath}`);
  }
  const dur = probeDuration(clipPath);
  const times = [
    Math.min(0.12, dur * 0.08),
    dur * 0.50,
    Math.max(dur - 0.15, dur * 0.88)
  ];

  const triplet = [];
  for (let k = 0; k < 3; k++) {
    const outPng = path.join(tmpDir, `${shot.id}_${k}.png`);
    execFileSync('ffmpeg', [
      '-y', '-ss', times[k].toFixed(3),
      '-i', clipPath,
      '-vf', 'scale=300:534',
      '-frames:v', '1',
      outPng
    ], { stdio: 'ignore' });
    triplet.push(outPng);
  }

  const diffStartMid = measureDiff(triplet[0], triplet[1]);
  const diffMidEnd = measureDiff(triplet[1], triplet[2]);
  const diffStartEnd = measureDiff(triplet[0], triplet[2]);

  telemetry.push({
    id: shot.id,
    duration: Number(dur.toFixed(2)),
    motionStartMidPct: diffStartMid,
    motionMidEndPct: diffMidEnd,
    motionTotalPct: diffStartEnd,
    flag:
      diffStartEnd !== null && diffStartEnd < 1.8 ? 'TOO_STATIC' :
      diffStartEnd !== null && diffStartEnd > 28 ? 'HEAVY_MORPH_RISK' : 'OK'
  });

  const rowPng = path.join(tmpDir, `${shot.id}_row.png`);
  execFileSync('ffmpeg', [
    '-y',
    '-i', triplet[0], '-i', triplet[1], '-i', triplet[2],
    '-filter_complex', '[0:v][1:v][2:v]hstack=inputs=3',
    '-frames:v', '1',
    rowPng
  ], { stdio: 'ignore' });
  rows.push(rowPng);
}

const sheetOut = path.join(outDir, 'qa_i2v_temporal.png');
const inputs = rows.flatMap(r => ['-i', r]);
const stackFilter = rows.map((_, i) => `[${i}:v]`).join('') + `vstack=inputs=${rows.length}`;
execFileSync('ffmpeg', [
  '-y', ...inputs,
  '-filter_complex', stackFilter,
  '-frames:v', '1',
  sheetOut
], { stdio: 'ignore' });

const reportPath = path.join(outDir, 'qa_i2v_report.json');
fs.writeFileSync(reportPath, JSON.stringify({ project: manifest.project, sheet: sheetOut, telemetry }, null, 2) + '\n');

console.log(`Saved temporal 3x${rows.length} QA sheet -> ${sheetOut}`);
console.log(JSON.stringify(telemetry, null, 2));
