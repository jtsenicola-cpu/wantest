#!/usr/bin/env node
/**
 * Automated Studio Ghibli Keyframe Generator client (Async Job Queue — zero 504 timeouts!).
 * Reads <project>/colab_inputs/colab_shots.json (using `keyframe_prompt` or `prompt`) and saves
 * unified hand-painted Studio Ghibli (Princess Mononoke / Howl's Moving Castle) 9:16 keyframes!
 *
 * Usage:
 *   node core/render/gen-ghibli-keyframes.mjs projects/glorfindel-balrog --endpoint https://xxxx.gradio.live --token <TOKEN> [--force]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const projArg = args.find(a => !a.startsWith('--'));
const getFlag = (name, def = '') => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
};
const force = args.includes('--force');
const endpoint = getFlag('--endpoint', process.env.COLAB_I2V_ENDPOINT || '').replace(/\/+$/, '');
const token = getFlag('--token', process.env.COLAB_I2V_TOKEN || '');

if (!projArg || !endpoint || !token) {
  console.error('Usage: node core/render/gen-ghibli-keyframes.mjs <project-dir> --endpoint <url> --token <token> [--force]');
  process.exit(1);
}

const projDir = path.resolve(projArg);
const inputsDir = path.join(projDir, 'colab_inputs');
const manifestPath = path.join(inputsDir, 'colab_shots.json');
if (!fs.existsSync(manifestPath)) throw new Error(`Missing manifest: ${manifestPath}`);

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const shots = manifest.shots || [];
const stylePrefix = manifest.style_prefix || '';
const negativePrompt = manifest.negative_prompt || '';
const styleRefRel = manifest.style_ref_image || '';
const styleScale = String(manifest.style_scale ?? 0.65);
const styleRefAbs = styleRefRel ? path.resolve(process.cwd(), styleRefRel) : '';
const styleRefBuf = styleRefAbs && fs.existsSync(styleRefAbs) ? fs.readFileSync(styleRefAbs) : null;
if (styleRefBuf) {
  console.log(`Using IP-Adapter style reference: ${styleRefRel} (scale=${styleScale})`);
}

for (let i = 0; i < shots.length; i++) {
  const shot = shots[i];
  const outImg = path.join(inputsDir, shot.image);
  if (!force && fs.existsSync(outImg) && fs.statSync(outImg).size > 20000) {
    console.log(`[${i + 1}/${shots.length}] Keeping existing ${shot.image} (pass --force to regenerate)`);
    continue;
  }
  const prompt = shot.keyframe_prompt || shot.prompt;
  // Support in-episode chaining (e.g. "shot_2.png" inside colab_inputs/) AND asset-bible paths,
  // plus manifest.style_anchor fallback so every shot shares one unified anime film look!
  const shotRefRel = shot.ref_image || styleRefRel || (manifest.style_anchor && manifest.style_anchor !== shot.image ? manifest.style_anchor : '');
  const defaultScale = shot.ref_image ? 0.35 : (styleRefRel ? styleScale : 0.15);
  const shotRefScale = String(shot.ref_scale ?? defaultScale);
  const resolveRefPath = (rel) => {
    if (!rel) return '';
    const inInputs = path.join(inputsDir, rel);
    if (fs.existsSync(inInputs)) return inInputs;
    return path.resolve(process.cwd(), rel);
  };
  const shotRefAbs = resolveRefPath(shotRefRel);
  const shotRefBuf = shotRefAbs && fs.existsSync(shotRefAbs) ? fs.readFileSync(shotRefAbs) : null;
  const shotRefCrop = shot.ref_crop || 'none';
  const shotInitAbs = resolveRefPath(shot.init_image || '');
  const shotInitBuf = shotInitAbs && fs.existsSync(shotInitAbs) ? fs.readFileSync(shotInitAbs) : null;
  const shotInitStrength = String(shot.init_strength ?? 0.35);
  const notes = [];
  if (shotRefBuf) notes.push(`ref: ${path.basename(shotRefAbs)} @ ${shotRefScale}${shotRefCrop !== 'none' ? ` (${shotRefCrop})` : ''}`);
  if (shotInitBuf) notes.push(`img2img: ${path.basename(shotInitAbs)} @ ${shotInitStrength}`);
  const refNote = notes.length ? ` [${notes.join(' | ')}]` : '';
  console.log(`[${i + 1}/${shots.length}] Generating keyframe ${shot.image}${refNote} on Colab GPU...`);
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('seed', String(shot.seed || 200 + i));
  if (stylePrefix) form.append('style_prefix', stylePrefix);
  if (negativePrompt) form.append('negative_prompt', negativePrompt);
  if (shotRefBuf) {
    const ext = path.extname(shotRefAbs).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
    form.append('ref_image', new Blob([shotRefBuf], { type: mime }), path.basename(shotRefAbs));
    form.append('ref_scale', shotRefScale);
    form.append('ref_crop', shotRefCrop);
  }
  if (shotInitBuf) {
    const ext = path.extname(shotInitAbs).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
    form.append('init_image', new Blob([shotInitBuf], { type: mime }), path.basename(shotInitAbs));
    form.append('init_strength', shotInitStrength);
  }

  const t0 = Date.now();
  const res = await fetch(`${endpoint}/generate_keyframe`, {
    method: 'POST',
    headers: { 'X-API-Token': token },
    body: form,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Keyframe ${shot.image} failed (${res.status}): ${errText}`);
  }

  let buf;
  const ctype = res.headers.get('content-type') || '';
  if (ctype.includes('application/json')) {
    const { job_id } = await res.json();
    let badPolls = 0;
    while (true) {
      await sleep(3000);
      const stRes = await fetch(`${endpoint}/status/${job_id}`, { headers: { 'X-API-Token': token } }).catch(() => null);
      if (!stRes || !stRes.ok || !(stRes.headers.get('content-type') || '').includes('application/json')) {
        badPolls++;
        if (badPolls >= 10) throw new Error(`Colab bridge offline while generating ${shot.image}`);
        continue;
      }
      badPolls = 0;
      const st = await stRes.json();
      if (st.status === 'error') throw new Error(`Keyframe ${shot.image} GPU error: ${st.error}`);
      if (st.status === 'done') break;
    }
    const dlRes = await fetch(`${endpoint}/result/${job_id}`, { headers: { 'X-API-Token': token } });
    if (!dlRes.ok) throw new Error(`Keyframe ${shot.image} download failed (${dlRes.status})`);
    buf = Buffer.from(await dlRes.arrayBuffer());
  } else {
    buf = Buffer.from(await res.arrayBuffer());
  }

  fs.writeFileSync(outImg, buf);
  console.log(`  ✓ Saved ${outImg} (${(buf.length / 1024).toFixed(0)} KB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
console.log('Done! All Studio Ghibli keyframes generated.');
