#!/usr/bin/env node
/**
 * Local assembler for Colab Wan2.2 / Wan2.1 I2V animated anime clips.
 * Takes <project>/clips/<shot_id>.mp4 + <project>/colab_inputs/colab_shots.json + <project>/out/mix.wav
 * + <project>/out/captions.json (+ narration.txt for sentence-clean punctuation),
 * speed-matches each clip to its exact narration beat, upscales cleanly to 1080x1920 @ 30fps,
 * burns in our signature borderless golden word-highlighted anime captions (ASS), and muxes -14 LUFS audio!
 *
 * Usage:
 *   node core/render/assemble-i2v.mjs projects/glorfindel-balrog
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const projDir = path.resolve(process.argv[2] || '');
if (!projDir || !fs.existsSync(projDir)) {
  console.error('Usage: node core/render/assemble-i2v.mjs <project-dir>');
  process.exit(1);
}

const manifestPath = path.join(projDir, 'colab_inputs', 'colab_shots.json');
const clipsDir = path.join(projDir, 'clips');
const audioPath = path.join(projDir, 'out', 'mix.wav');
const captionsJsonPath = path.join(projDir, 'out', 'captions.json');
const narrationPath = path.join(projDir, 'narration.txt');
const srtPath = path.join(projDir, 'out', 'captions.srt');
const assPath = path.join(projDir, 'out', 'captions.ass');
const outMp4 = path.join(projDir, 'out', 'short-9x16-anime-i2v.mp4');

if (!fs.existsSync(manifestPath)) throw new Error(`Missing manifest: ${manifestPath}`);
if (!fs.existsSync(clipsDir)) throw new Error(`Missing clips folder: ${clipsDir} (unzip animated_shots.zip here)`);

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const shots = manifest.shots || [];
if (!shots.length) throw new Error('Manifest has no shots.');

const fmtAssTime = (sec) => {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const whole = Math.floor(r);
  const cs = Math.min(99, Math.floor((r - whole) * 100));
  return `${h}:${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
};

// Build sentence-clean, word-by-word golden-highlighted ASS captions matching our signature Shorts style!
function buildWordHighlightAss() {
  if (!fs.existsSync(captionsJsonPath)) return null;
  const data = JSON.parse(fs.readFileSync(captionsJsonPath, 'utf8'));
  const words = data.words || (data.cues || []).flatMap(c => c.words || []);
  if (!words.length) return null;

  // Align word timestamps to punctuated sentences in narration.txt when available
  const sentenceGroups = [];
  if (fs.existsSync(narrationPath)) {
    const rawLines = fs.readFileSync(narrationPath, 'utf8')
      .split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let idx = 0;
    for (const line of rawLines) {
      const tokens = line.split(/\s+/).filter(Boolean);
      const slice = [];
      for (const tok of tokens) {
        if (idx < words.length) {
          slice.push({ ...words[idx], display: tok });
          idx++;
        }
      }
      if (slice.length) sentenceGroups.push(slice);
    }
    if (idx < words.length) {
      sentenceGroups.push(words.slice(idx).map(w => ({ ...w, display: w.text })));
    }
  } else {
    for (const cue of data.cues || []) {
      const ws = (cue.words || []).map(w => ({ ...w, display: w.text }));
      if (ws.length) sentenceGroups.push(ws);
    }
  }

  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 1080',
    'PlayResY: 1920',
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    // Bold UPPERCASE theatrical dark-fantasy 1-word Active Captions: 108px Georgia Bold, tracked +3, crisp 8px obsidian outline + 5px shadow
    'Style: AnimeCap,Georgia,108,&H00B8EAFF,&H00FFFFFF,&H00080504,&HB0000000,-1,0,0,0,100,100,3,0,1,8,5,2,60,60,370,1',
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const events = [];
  const flatWords = sentenceGroups.flat();
  for (let i = 0; i < flatWords.length; i++) {
    const w = flatWords[i];
    const wStart = w.start;
    const wEnd = i + 1 < flatWords.length ? Math.min(w.end + 0.08, flatWords[i + 1].start) : w.end + 0.10;
    if (wEnd <= wStart) continue;
    const safe = w.display.replace(/\{/g, '(').replace(/\}/g, ')').replace(/[.,;:]+$/g, '').toUpperCase();
    const pop = '{\\fscx92\\fscy92\\t(0,55,\\fscx106\\fscy106)\\t(55,115,\\fscx100\\fscy100)}';
    events.push(`Dialogue: 0,${fmtAssTime(wStart)},${fmtAssTime(wEnd)},AnimeCap,,0,0,0,,${pop}${safe}`);
  }

  fs.writeFileSync(assPath, [...header, ...events].join('\n'), 'utf8');
  return assPath;
}

const probeDur = (file) => {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file,
  ], { encoding: 'utf8' }).trim();
  return parseFloat(out) || 3.0;
};

const enableMaster = !process.argv.includes('--no-master') && manifest.master_grade !== false;

const inputs = [];
const filters = [];
shots.forEach((shot, i) => {
  const mp4 = path.join(clipsDir, `${shot.id}.mp4`);
  if (!fs.existsSync(mp4)) throw new Error(`Missing animated clip: ${mp4}`);
  const srcDur = probeDur(mp4);
  const trimStart = Math.max(0, Number(shot.trim_start || 0));
  const trimEnd = Math.max(0, Number(shot.trim_end || 0));
  const usableSrcDur = Math.max(0.4, srcDur - trimStart - trimEnd);
  const tgtDur = Number(shot.duration);
  const ptsFactor = (tgtDur / usableSrcDur).toFixed(5);
  inputs.push('-i', mp4);
  filters.push(
    `[${i}:v]trim=start=${trimStart.toFixed(3)}:end=${(trimStart + usableSrcDur).toFixed(3)},setpts=PTS-STARTPTS,setpts=${ptsFactor}*PTS,fps=30,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1,trim=duration=${tgtDur.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`
  );
});

const concatInputs = shots.map((_, i) => `[v${i}]`).join('');
let vChain = `${filters.join(';')};${concatInputs}concat=n=${shots.length}:v=1:a=0[vcat]`;

// Broadcast 35mm theatrical anime mastering pass BEFORE captions (keeps text razor-sharp!)
if (enableMaster) {
  vChain += `;[vcat]unsharp=3:3:0.35:3:3:0.0,eq=contrast=1.04:saturation=1.03,noise=alls=4:allf=t+u,vignette=angle=PI/5[vgraded]`;
} else {
  vChain += `;[vcat]copy[vgraded]`;
}

const generatedAss = buildWordHighlightAss();
if (generatedAss && fs.existsSync(generatedAss)) {
  const escAss = generatedAss.replace(/\\/g, '/').replace(/:/g, '\\:');
  vChain += `;[vgraded]ass='${escAss}'[vout]`;
} else if (fs.existsSync(srtPath)) {
  const escSrt = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const style = 'FontName=Segoe UI,FontSize=15,Bold=1,PrimaryColour=&H00F4F7FC,OutlineColour=&H00080A0F,BorderStyle=1,Outline=2.2,Shadow=0,Alignment=2,MarginV=46';
  vChain += `;[vgraded]subtitles='${escSrt}':force_style='${style}'[vout]`;
} else {
  vChain += `;[vgraded]copy[vout]`;
}

const args = [...inputs];
if (fs.existsSync(audioPath)) {
  args.push('-i', audioPath);
}
args.push(
  '-filter_complex', vChain,
  '-map', '[vout]',
  ...(fs.existsSync(audioPath) ? ['-map', `${shots.length}:a`, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-y', outMp4
);

console.log(`Assembling ${shots.length} I2V anime clips with golden word-highlighted captions -> ${outMp4}`);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
console.log(JSON.stringify({ ok: true, outMp4, shots: shots.length }));
