#!/usr/bin/env node
/**
 * Fully automated Colab GPU I2V -> Local 1080p Studio Anime Short runner (Async Job Queue — zero 504 timeouts!).
 * Submits each keyframe in <project>/colab_inputs/colab_shots.json to your live Colab GPU bridge,
 * polls until done, downloads the fluid animated MP4 clips into <project>/clips/, and runs assemble-i2v.mjs!
 *
 * Usage:
 *   node core/render/i2v-pipeline.mjs projects/glorfindel-balrog --endpoint https://xxxx.gradio.live --token <TOKEN>
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const projArg = args.find(a => !a.startsWith('--'));
const getFlag = (name, def = '') => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
};
const force = args.includes('--force');
const endpoint = getFlag('--endpoint', process.env.COLAB_I2V_ENDPOINT || '').replace(/\/+$/, '');
const token = getFlag('--token', process.env.COLAB_I2V_TOKEN || '');
const steps = getFlag('--steps', '20');
const guidance = getFlag('--guidance', '3.8');

if (!projArg || !endpoint || !token) {
  console.error('Usage: node core/render/i2v-pipeline.mjs <project-dir> --endpoint <url> --token <token> [--steps 28] [--force]');
  process.exit(1);
}

const projDir = path.resolve(projArg);
const inputsDir = path.join(projDir, 'colab_inputs');
const manifestPath = path.join(inputsDir, 'colab_shots.json');
const clipsDir = path.join(projDir, 'clips');
fs.mkdirSync(clipsDir, { recursive: true });

if (!fs.existsSync(manifestPath)) {
  throw new Error(`Missing manifest: ${manifestPath}`);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// 1. Verify Colab GPU bridge health
console.log(`Checking Colab GPU bridge: ${endpoint}/health`);
const healthRes = await fetch(`${endpoint}/health`);
if (!healthRes.ok) throw new Error(`Colab bridge health check failed (${healthRes.status})`);
const health = await healthRes.json();
console.log(`Connected: ${health.gpu} (${health.vram_gb} GB) | ${health.model} @ ${health.width}x${health.height}`);

// 2. Submit & poll each shot sequentially (resumable: skips already-downloaded clips unless --force)
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const shots = manifest.shots || [];
for (let i = 0; i < shots.length; i++) {
  const shot = shots[i];
  const outClip = path.join(clipsDir, `${shot.id}.mp4`);
  if (!force && fs.existsSync(outClip) && fs.statSync(outClip).size > 20000) {
    console.log(`[${i + 1}/${shots.length}] Skipping existing ${shot.id}.mp4`);
    continue;
  }

  const imgPath = path.join(inputsDir, shot.image);
  if (!fs.existsSync(imgPath)) throw new Error(`Missing keyframe: ${imgPath}`);

  console.log(`[${i + 1}/${shots.length}] Submitting ${shot.id} (${shot.duration}s) to Colab GPU...`);
  const form = new FormData();
  const imgBuf = fs.readFileSync(imgPath);
  const mime = imgPath.endsWith('.jpg') || imgPath.endsWith('.jpeg') ? 'image/jpeg' : 'image/png';
  form.append('image', new Blob([imgBuf], { type: mime }), path.basename(imgPath));
  form.append('prompt', shot.prompt);
  form.append('duration', String(shot.duration || 3.5));
  form.append('seed', String(shot.seed || 100 + i));
  form.append('steps', String(steps));
  form.append('guidance', String(shot.guidance ?? guidance));

  const t0 = Date.now();
  const startRes = await fetch(`${endpoint}/animate`, {
    method: 'POST',
    headers: { 'X-API-Token': token },
    body: form,
  });
  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => '');
    throw new Error(`Shot ${shot.id} submit failed (${startRes.status}): ${errText}`);
  }
  const { job_id } = await startRes.json();

  // Poll /status/<job_id> every 4s until done (bails cleanly if Colab disconnects!)
  let badPolls = 0;
  while (true) {
    await sleep(4000);
    let stRes;
    try {
      stRes = await fetch(`${endpoint}/status/${job_id}`, {
        headers: { 'X-API-Token': token },
      });
    } catch {
      badPolls++;
      if (badPolls >= 8) throw new Error(`Colab bridge disconnected while animating ${shot.id}`);
      continue;
    }
    const ctype = stRes.headers.get('content-type') || '';
    if (!stRes.ok || !ctype.includes('application/json')) {
      badPolls++;
      if (badPolls >= 8) throw new Error(`Colab bridge went offline while animating ${shot.id} (HTTP ${stRes.status})`);
      continue;
    }
    badPolls = 0;
    const st = await stRes.json();
    if (st.status === 'error') {
      throw new Error(`Shot ${shot.id} GPU error: ${st.error}`);
    }
    if (st.status === 'done') break;
  }

  const dlRes = await fetch(`${endpoint}/result/${job_id}`, {
    headers: { 'X-API-Token': token },
  });
  if (!dlRes.ok) {
    throw new Error(`Shot ${shot.id} download failed (${dlRes.status})`);
  }
  const mp4Buf = Buffer.from(await dlRes.arrayBuffer());
  if (mp4Buf.length < 10000) {
    throw new Error(`Shot ${shot.id} returned invalid/empty MP4 (${mp4Buf.length} bytes)`);
  }
  fs.writeFileSync(outClip, mp4Buf);
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`  ✓ Saved ${outClip} (${(mp4Buf.length / 1024 / 1024).toFixed(2)} MB in ${sec}s)`);
}

// 3. Assemble final 1080x1920 @ 30fps narrated MP4 with captions + -14 LUFS audio
console.log('\nAssembling final 1080p narrated anime Short...');
const scriptDir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const assembler = path.resolve(scriptDir, 'assemble-i2v.mjs');
execFileSync('node', [assembler, projDir], { stdio: 'inherit' });

// 4. Automatically generate 18-frame Start/Mid/End temporal QA sheet + motion telemetry
console.log('\nGenerating temporal motion QA sheet (qa_i2v_temporal.png)...');
const qaScript = path.resolve(scriptDir, 'qa-i2v.mjs');
execFileSync('node', [qaScript, projDir], { stdio: 'inherit' });
