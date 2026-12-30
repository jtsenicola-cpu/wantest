import assert from 'node:assert/strict';
import { anticipate, arcPath, clothTrail, slashArc, beatSync } from '../runtime/rough-moves.js';
import { loadPlate, waitPlates, drawPlate, chromaPlate, getChromaCanvas, chromaSpriteSheet, animeStepIndex } from '../runtime/rough-plate.js';
import { punchZoom, waveMeshPlate, flameTongues, windStreaks, whipCut } from '../runtime/anime-motion.js';
import * as light from '../runtime/rough-light.js';
import * as angles from '../characters/rough-angles.js';
import * as horse from '../characters/rough-horse.js';
import * as balrog from '../characters/rough-balrog.js';
import * as wolf from '../characters/rough-wolf.js';
import * as maiden from '../characters/rough-maiden.js';
import * as scene from '../runtime/rough-scene.js';

// 1. anticipate() & beatSync()
assert.equal(anticipate(0), 0);
assert.ok(anticipate(0.14) < 0, 'anticipate should dip below 0 during wind-up');
assert.ok(anticipate(0.62) > 1, 'anticipate should overshoot above 1 at snapAt');
assert.equal(anticipate(1), 1);
assert.equal(beatSync(0.40, 52, 0.32), 0);
assert.equal(beatSync(0.52, 52, 0.32), 0);
assert.ok(Math.abs(beatSync(0.68, 52, 0.32) - 0.5) < 1e-6);
assert.equal(beatSync(0.95, 52, 0.32), 1);

// 2. arcPath()
const start = arcPath([0, 100], [50, 0], [100, 100], 0);
const mid = arcPath([0, 100], [50, 0], [100, 100], 0.5);
const end = arcPath([0, 100], [50, 0], [100, 100], 1);
assert.deepEqual([start.x, start.y], [0, 100]);
assert.deepEqual([mid.x, mid.y], [50, 50]);
assert.deepEqual([end.x, end.y], [100, 100]);
assert.ok(Math.abs(mid.a) < 1e-6);

// 3. clothTrail()
const pts = [[10, 20], [50, 20], [90, 20], [130, 20]];
const trailed = clothTrail(pts, 1.25, { wind: 1.5, amp: 20, freq: 5, lag: 1.5, dir: [0, 1] });
assert.deepEqual(trailed[0], [10, 20]);
assert.notEqual(trailed[3][1], 20);
assert.deepEqual(trailed, clothTrail(pts, 1.25, { wind: 1.5, amp: 20, freq: 5, lag: 1.5, dir: [0, 1] }));

// 4. loadPlate() / waitPlates() / drawPlate() / chromaSpriteSheet() / animeStepIndex()
const h1 = loadPlate('./demo.png');
const h2 = loadPlate('./demo.png');
assert.strictEqual(h1, h2);
await waitPlates();
assert.equal(drawPlate({}, h1), false);
assert.equal(chromaPlate({}, h1), false);
assert.equal(chromaSpriteSheet({}, h1), false);
assert.equal(animeStepIndex(0, 6), 0);
assert.equal(animeStepIndex(0.5, 6), 3);
assert.equal(animeStepIndex(1, 6), 5);
const timings = [0, 0.25, 0.40, 0.50, 0.65, 0.82];
assert.equal(animeStepIndex(0.20, 6, timings), 0);
assert.equal(animeStepIndex(0.30, 6, timings), 1);
assert.equal(animeStepIndex(0.52, 6, timings), 3);
assert.equal(animeStepIndex(0.95, 6, timings), 5);
assert.equal(typeof getChromaCanvas, 'function');
assert.equal(typeof waveMeshPlate, 'function');
assert.equal(typeof flameTongues, 'function');
assert.equal(typeof windStreaks, 'function');
assert.equal(typeof whipCut, 'function');
assert.ok(punchZoom(0.25, { from: 1, peak: 1.2, to: 1.1 }) > 1.19);

// 5. All new character, lighting, and runtime exports present
for (const [mod, fns] of [
  [angles, ['morgoth34', 'warriorOverhead', 'eyeCloseUp', 'handGripCloseUp', 'dragonOverhead', 'dragon34Head']],
  [horse, ['horseSide', 'horseFront']],
  [balrog, ['balrog', 'balrogFace']],
  [wolf, ['wolfSide', 'wolfJaws']],
  [maiden, ['maiden']],
  [light, ['groundContact', 'volumetricBeam', 'rimLight', 'castShadow']],
]) {
  for (const fn of fns) {
    assert.equal(typeof mod[fn], 'function', `module must export ${fn}`);
    assert.equal(typeof scene[fn], 'function', `rough-scene.js must re-export ${fn}`);
  }
}
for (const fn of ['anticipate', 'arcPath', 'clothTrail', 'slashArc', 'beatSync', 'loadPlate', 'waitPlates', 'drawPlate', 'chromaPlate', 'chromaSpriteSheet', 'animeStepIndex', 'cachedLayer']) {
  assert.equal(typeof scene[fn], 'function', `rough-scene.js must export ${fn}`);
}

console.log('✓ rough-upgrades tests passed (all multi-angle poses, cast archetypes, lighting pass, beatSync, plate compositor)');
