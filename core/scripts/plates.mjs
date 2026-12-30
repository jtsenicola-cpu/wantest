#!/usr/bin/env node
/* Lists painted/AI matte plates in projects/<name>/plates/ and prints ready-to-paste loadPlate/drawPlate/add.plate snippets.
 * Usage: node core/scripts/plates.mjs <project-name> */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.log('Usage: node core/scripts/plates.mjs <project-name>');
  process.exit(1);
}
const platesDir = path.join(root, 'projects', name, 'plates');
fs.mkdirSync(platesDir, { recursive: true });
const files = fs.readdirSync(platesDir).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort();
if (!files.length) {
  console.log(`No plates found in ${platesDir}`);
  console.log('Drop painted or AI-generated PNG/WebP matte plates there (e.g. bg_gates.png), then re-run.');
  process.exit(0);
}
console.log(`Found ${files.length} plate(s) in ${platesDir}:\n`);
for (const f of files) {
  const varName = f.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]+/g, '_');
  console.log(`const ${varName} = loadPlate(new URL('./plates/${f}', import.meta.url).href);`);
  console.log(`// 2D: drawPlate(c, ${varName}, { x: 540, y: 960, w: 1200, vignette: 0.45 });`);
  console.log(`// 3D: add.plate(${varName}, 4600, 3400, -1600, { q: 0.5, vignette: 0.35 });\n`);
}
