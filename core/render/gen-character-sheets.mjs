#!/usr/bin/env node
/**
 * Generate studio-grade 3-view Anime Character Model Sheets (Front, 3/4, Side Profile)
 * in NEUTRAL flat local-color studio lighting (so lighting/color grading can be applied
 * freely per episode/biome), or styled mode with --styled.
 *
 * Usage:
 *   node core/render/gen-character-sheets.mjs --characters sauron,nazgul,mortal-king --endpoint https://xxxx.gradio.live --token <TOKEN> [--force] [--styled]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const getFlag = (name, def = '') => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
};
const force = args.includes('--force');
const styled = args.includes('--styled');
const endpoint = getFlag('--endpoint', process.env.COLAB_I2V_ENDPOINT || '').replace(/\/+$/, '');
const token = getFlag('--token', process.env.COLAB_I2V_TOKEN || '');
const charIds = getFlag('--characters', 'sauron,nazgul,mortal-king')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

if (!endpoint || !token) {
  console.error('Usage: node core/render/gen-character-sheets.mjs --characters sauron,nazgul,mortal-king --endpoint <url> --token <token> [--force] [--styled]');
  process.exit(1);
}

const indexPath = path.resolve('assets/characters/INDEX.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const NEUTRAL_STYLE = {
  prefix: 'masterpiece, best quality, 1997 princess mononoke and castlevania 2d anime character settei, crisp thin dark ink linework, flat neutral cel shading, natural local colors, clean solid dark slate charcoal background, even studio lighting',
  negative: 'nsfw, lowres, bad anatomy, bad hands, chibi, kawaii, cute, cartoon, 3d render, cgi, photorealistic, neon green, green lighting, red lighting, glowing flames, dramatic colored rim light, white background, text, watermark, border, frame, multiple views, grid'
};

const activeStyle = styled ? index.styles['mononoke-castlevania-gouache'] : NEUTRAL_STYLE;
const prefixTag = styled ? 'view' : 'neutral';
const sheetFile = styled ? 'model_sheet.png' : 'model_sheet_neutral.png';
const assetType = styled ? 'model_sheet_3view' : 'model_sheet_neutral_3view';
const assetStyle = styled ? 'mononoke-castlevania-gouache' : 'neutral-cel-anime';

const NEUTRAL_SPECS = {
  sauron: {
    seed: 2003,
    views: [
      {
        file: `${prefixTag}_front.png`,
        prompt: 'solo, full body standing front view of towering dark lord Sauron, matte dark gunmetal iron gothic plate armor, jagged black iron crown, dark charcoal cloak, neutral standing pose, natural metallic gray and black colors'
      },
      {
        file: `${prefixTag}_3q.png`,
        prompt: 'solo, 3/4 hero bust portrait of dark lord Sauron, jagged black iron crown, spiked dark gunmetal gothic helmet and shoulder armor, dark charcoal cloak, sharp cel ink linework, natural metallic iron tones'
      },
      {
        file: `${prefixTag}_side.png`,
        prompt: 'no humans, faceless, armor only, full enclosed spiked dark gunmetal gothic knight helmet in crisp side profile, jagged black iron crown spikes, glowing slit visor, heavy spiked iron shoulder pauldrons, no human face, no hair'
      }
    ]
  },
  nazgul: {
    seed: 2016,
    views: [
      {
        file: `${prefixTag}_front.png`,
        prompt: 'solo, full body standing front view of tall dark medieval knight Witch-king Ringwraith, weathered black iron gothic plate armor, spiked pauldrons and iron gauntlets under tattered charcoal hooded cloak, jagged dark iron crown over empty shadowed hood, silver steel broadsword'
      },
      {
        file: `${prefixTag}_3q.png`,
        prompt: 'no humans, faceless, armor only, 3/4 view of dark medieval knight Witch-king Ringwraith, deep tattered black hood hiding pitch-black empty void, jagged dark iron crown, weathered black iron gothic shoulder armor and armored collar, no human face, no hair'
      },
      {
        file: `${prefixTag}_side.png`,
        prompt: 'no humans, faceless, armor only, crisp side profile of dark medieval knight Witch-king Ringwraith, deep tattered black hood hiding pitch-black empty void, jagged dark iron crown, weathered black iron gothic shoulder armor and collar, no human face, no hair'
      }
    ]
  },
  'mortal-king': {
    seed: 1002,
    views: [
      {
        file: `${prefixTag}_front.png`,
        prompt: 'mature male, solo, full body standing front view of older medieval king of Men, slicked-back wavy black hair, sharp angular masculine face, stern furrowed brow, natural pale skin, heavy dark charcoal wool cloak over dark tunic, leather belt'
      },
      {
        file: `${prefixTag}_3q.png`,
        prompt: 'mature male, solo, 3/4 bust portrait of older medieval king of Men, slicked-back wavy black hair, sharp angular masculine jawline, stern furrowed brow, intense dark eyes, natural pale skin, heavy dark charcoal high-collar cloak'
      },
      {
        file: `${prefixTag}_side.png`,
        prompt: 'mature male, solo, crisp side profile bust of older medieval king of Men, slicked-back wavy black hair, sharp masculine jawline, stern furrowed brow, natural pale skin, heavy dark charcoal high-collar cloak'
      }
    ]
  }
};

async function generateOne(prompt, seed, outPath) {
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('seed', String(seed));
  form.append('style_prefix', activeStyle.prefix);
  form.append('negative_prompt', activeStyle.negative);

  const t0 = Date.now();
  const res = await fetch(`${endpoint}/generate_keyframe`, {
    method: 'POST',
    headers: { 'X-API-Token': token },
    body: form
  });
  if (!res.ok) throw new Error(`POST /generate_keyframe failed (${res.status}): ${await res.text()}`);
  const { job_id } = await res.json();

  let badPolls = 0;
  while (true) {
    await sleep(2500);
    const stRes = await fetch(`${endpoint}/status/${job_id}`, { headers: { 'X-API-Token': token } }).catch(() => null);
    if (!stRes || !stRes.ok || !(stRes.headers.get('content-type') || '').includes('application/json')) {
      badPolls++;
      if (badPolls >= 5) throw new Error(`Colab disconnected while polling ${job_id}`);
      continue;
    }
    badPolls = 0;
    const st = await stRes.json();
    if (st.status === 'done') {
      const r = await fetch(`${endpoint}/result/${job_id}`, { headers: { 'X-API-Token': token } });
      if (!r.ok) throw new Error(`Download failed (${r.status})`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(outPath, buf);
      console.log(`  ✓ Saved ${path.basename(outPath)} (${(buf.length / 1024).toFixed(0)} KB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      return;
    }
    if (st.status === 'error') throw new Error(`Server error: ${st.error}`);
  }
}

for (const id of charIds) {
  const spec = NEUTRAL_SPECS[id];
  if (!spec) {
    console.warn(`No sheet spec for "${id}", skipping.`);
    continue;
  }
  const dir = path.resolve('assets/characters', id);
  fs.mkdirSync(dir, { recursive: true });
  console.log(`\n=== Building Neutral 3-View Model Sheet: ${id} ===`);

  const viewPaths = [];
  for (const v of spec.views) {
    const outPath = path.join(dir, v.file);
    viewPaths.push(outPath);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
      console.log(`  · Keeping existing ${v.file}`);
      continue;
    }
    console.log(`  · Generating ${v.file} (seed ${spec.seed})...`);
    await generateOne(v.prompt, spec.seed, outPath);
  }

  const sheetOut = path.join(dir, sheetFile);
  execFileSync('ffmpeg', [
    '-y',
    '-i', viewPaths[0],
    '-i', viewPaths[1],
    '-i', viewPaths[2],
    '-filter_complex',
    '[0:v]scale=480:840[v0];[1:v]scale=480:840[v1];[2:v]scale=480:840[v2];[v0][v1][v2]hstack=inputs=3',
    '-frames:v', '1',
    sheetOut
  ], { stdio: 'ignore' });
  console.log(`  ★ Stitched 3-view sheet -> ${sheetOut}`);

  const entry = index.characters.find(c => c.id === id);
  if (entry) {
    const relSheet = `assets/characters/${id}/${sheetFile}`;
    if (!entry.assets.some(a => a.path === relSheet)) {
      entry.assets.unshift({
        style: assetStyle,
        type: assetType,
        path: relSheet
      });
    }
  }
}

if (!index.styles['neutral-cel-anime']) {
  index.styles['neutral-cel-anime'] = NEUTRAL_STYLE;
}
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
console.log('\nDone! Updated assets/characters/INDEX.json with neutral 3-view model sheets.');
