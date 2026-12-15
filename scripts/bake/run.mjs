// Baked-lighting pipeline for the home 3D scene.
//   1. export the procedural room from the browser (this script)
//   2. Blender: bevel, lightmap UVs, bake indirect light + AO (scripts/bake/bake.py)
//   3. write public/models/room.glb, room-light.webp, room-ao.webp
// Usage: BLENDER=/path/to/blender node scripts/bake/run.mjs [--samples 256] [--size 2048]
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize, textureCompress } from '@gltf-transform/functions';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : d; };
const BLENDER = process.env.BLENDER || 'blender';
// Playwright is a dev tool, not a site dependency: `npm i -D playwright` or set NODE_PATH to a global install
const { chromium } = createRequire(import.meta.url)('playwright');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mwm-bake-'));

const server = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const url = `http://localhost:${server.config.server.port}/scripts/bake/export.html`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
await page.goto(url);
await page.waitForFunction(() => window.__done, null, { timeout: 120000 });
const err = await page.evaluate(() => window.__err);
if (err) throw new Error(err);
const glbIn = path.join(work, 'room-in.glb');
fs.writeFileSync(glbIn, Buffer.from(await page.evaluate(() => window.__glb), 'base64'));
await browser.close();
await server.close();
console.log('exported', glbIn, (fs.statSync(glbIn).size / 1e6).toFixed(2), 'MB');

// CC0 models from Poly Haven (polyhaven.com), cached between runs
const ASSETS = ['coffee_table_round_01', 'potted_plant_01', 'potted_plant_02', 'ceramic_vase_01', 'brass_vase_01'];
const cache = path.join(ROOT, 'scripts/bake/.cache');
for (const id of ASSETS) {
  const dir = path.join(cache, id);
  if (fs.existsSync(path.join(dir, 'done'))) continue;
  const info = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: { 'User-Agent': 'mwm-bake' } })).json();
  const g = info.gltf['1k'].gltf;
  const files = { [`${id}.gltf`]: g.url, ...Object.fromEntries(Object.entries(g.include).map(([k, v]) => [k, v.url])) };
  for (const [rel, url] of Object.entries(files)) {
    const dest = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await (await fetch(url)).arrayBuffer()));
  }
  fs.writeFileSync(path.join(dir, 'done'), '');
  console.log('downloaded', id);
}

const out = path.join(ROOT, 'public/models');
fs.mkdirSync(out, { recursive: true });
execFileSync(BLENDER, ['-b', '--factory-startup', '-noaudio', '--python', path.join(ROOT, 'scripts/bake/bake.py'), '--',
  '--in', glbIn, '--assets', cache, '--out', out, '--work', work, '--samples', arg('samples', '256'), '--size', arg('size', '2048')], { stdio: 'inherit' });
// smaller download: quantised vertex data (KHR_mesh_quantization, decoded natively by three.js)
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const glbOut = path.join(out, 'room.glb');
const doc = await io.read(glbOut);
const sharp = createRequire(import.meta.url)('sharp');
await doc.transform(
  dedup(),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80 }),
  quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
await io.write(glbOut, doc);
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1e3).toFixed(0), 'kB');
