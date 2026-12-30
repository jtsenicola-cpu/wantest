#!/usr/bin/env node
/**
 * Generate studio-grade 3-view Anime Character Model Sheets (Front, 3/4, Side Profile)
 * using our Colab Animagine XL 3.1 server (Cell 1) and stitch them into
 * assets/characters/<id>/model_sheet.png.
 *
 * Usage:
 *   node core/render/gen-character-sheets.mjs --characters sauron,nazgul,mortal-king --endpoint https://xxxx.gradio.live --token <TOKEN> [--force]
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
const endpoint = getFlag('--endpoint', process.env.COLAB_I2V_ENDPOINT || '').replace(/\/+$/, '');
const token = getFlag('--token', process.env.COLAB_I2V_TOKEN || '');
const charIds = getFlag('--characters', 'sauron,nazgul,mortal-king')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

if (!endpoint || !token) {
  console.error('Usage: node core/render/gen-character-sheets.mjs --characters sauron,nazgul,mortal-king --endpoint <url> --token <token> [--force]');
  process.exit(1);
}

const indexPath = path.resolve('assets/characters/INDEX.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const style = index.styles['mononoke-castlevania-gouache'];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const SHEET_SPECS = {
  sauron: {
    seed: 1003,
    views: [
      { file: 'view_front.png', copyFrom: 'assets/characters/sauron/anime_gouache_fullbody.png' },
      {
        file: 'view_3q.png',
        prompt: 'solo, anime character model sheet, 3/4 portrait of dark lord Sauron, jagged black iron crown, spiked obsidian gothic shoulder armor, glowing crimson eyes beneath helm, dark crimson cloak, dark emerald studio background'
      },
      {
        file: 'view_side.png',
        prompt: 'solo, anime character model sheet, side profile of dark lord Sauron, jagged black iron crown, spiked black gothic helmet and high collar, glowing red eye, flowing dark crimson mantle, clean dark emerald background'
      }
    ]
  },
  nazgul: {
    seed: 1016,
    views: [
      {
        file: 'view_front.png',
        prompt: 'solo, full body standing front view, dark armored medieval knight Witch-king Ringwraith, heavy black gothic plate armor, spiked pauldrons and iron gauntlets under tattered dark hooded cloak, jagged black iron crown over empty shadowed hood, holding long gleaming steel broadsword, dark emerald mist and crimson glow'
      },
      { file: 'view_3q.png', copyFrom: 'assets/characters/nazgul/anime_gouache_wraith.png' },
      {
        file: 'view_side.png',
        prompt: 'solo, crisp side profile portrait, dark armored medieval knight Witch-king Ringwraith, jagged iron crown atop deep black hood hiding empty void, heavy black gothic plate shoulder armor and armored collar, glowing crimson eyes in shadow, dark emerald background'
      }
    ]
  },
  'mortal-king': {
    seed: 1002,
    views: [
      {
        file: 'view_front.png',
        prompt: 'mature male, solo, anime character model sheet, full body front view of older medieval king of Men, slicked-back wavy dark hair, sharp angular masculine face, stern furrowed brow, glowing red eyes, heavy dark high-collar cloak, emerald and crimson background'
      },
      { file: 'view_3q.png', copyFrom: 'assets/characters/mortal-king/anime_gouache_portrait.png' },
      {
        file: 'view_side.png',
        prompt: 'mature male, solo, anime character model sheet, crisp side profile of older medieval king of Men, slicked-back wavy dark hair, sharp masculine jawline, stern furrowed brow, glowing red eye, heavy dark cloak, emerald and crimson rim light'
      }
    ]
  }
};

async function generateOne(prompt, seed, outPath) {
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('seed', String(seed));
  form.append('style_prefix', style.prefix);
  form.append('negative_prompt', style.negative);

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
  const spec = SHEET_SPECS[id];
  if (!spec) {
    console.warn(`No sheet spec for "${id}", skipping.`);
    continue;
  }
  const dir = path.resolve('assets/characters', id);
  fs.mkdirSync(dir, { recursive: true });
  console.log(`\n=== Building 3-View Model Sheet: ${id} ===`);

  const viewPaths = [];
  for (const v of spec.views) {
    const outPath = path.join(dir, v.file);
    viewPaths.push(outPath);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
      console.log(`  · Keeping existing ${v.file}`);
      continue;
    }
    if (v.copyFrom) {
      fs.copyFileSync(path.resolve(v.copyFrom), outPath);
      console.log(`  ✓ Reused approved plate -> ${v.file}`);
    } else {
      console.log(`  · Generating ${v.file} (seed ${spec.seed})...`);
      await generateOne(v.prompt, spec.seed, outPath);
    }
  }

  const sheetOut = path.join(dir, 'model_sheet.png');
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

  // Register model_sheet.png in INDEX.json if not already listed
  const entry = index.characters.find(c => c.id === id);
  if (entry) {
    const relSheet = `assets/characters/${id}/model_sheet.png`;
    if (!entry.assets.some(a => a.path === relSheet)) {
      entry.assets.unshift({
        style: 'mononoke-castlevania-gouache',
        type: 'model_sheet_3view',
        path: relSheet
      });
    }
  }
}

fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
console.log('\nDone! Updated assets/characters/INDEX.json with 3-view model sheets.');
