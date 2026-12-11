// Renders brand-consistent stills of the 3D room into /public/images.
// These are stand-ins until real project photos are added. Usage: npm run stills
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

// Playwright is optional (npm i -D playwright && npx playwright install chromium)
const { chromium } = createRequire(import.meta.url)('playwright');

const SHOTS = [
  // portfolio (portrait 4:5)
  { out: 'projects/cedar', palette: 'signature', p: 0.4, pos: [3.6, 1.5, 4.6], look: [-0.6, 1.0, -1.2] },
  { out: 'projects/olive', palette: 'sage', p: 0.42, pos: [-3.4, 1.45, 4.2], look: [0.8, 1.0, -2.5] },
  { out: 'projects/atelier', palette: 'noir', p: 0.76, pos: [0.4, 1.55, 4.8], look: [0, 1.4, -5] },
  { out: 'projects/verde', palette: 'ivory', p: 0.45, pos: [4.4, 1.9, -1.2], look: [-2, 0.7, 1.2] },
  { out: 'projects/linen', palette: 'ivory', p: 0.42, pos: [-2.4, 1.3, -3.6], look: [2, 0.9, 3] },
  { out: 'projects/amber', palette: 'noir', p: 0.76, pos: [2.8, 1.25, -2.8], look: [-1, 1, 2] },
  // instagram (square)
  { out: 'ig/ig-1', square: true, palette: 'signature', p: 0.76, pos: [0.2, 1.7, 2.4], look: [0, 2.4, 0.3], fov: 45 },
  { out: 'ig/ig-2', square: true, palette: 'signature', p: 0.45, pos: [-3.9, 1.7, -5.2], look: [-3.9, 1.6, -7], fov: 40 },
  { out: 'ig/ig-3', square: true, palette: 'sage', p: 0.45, pos: [-0.6, 1.2, 0.2], look: [-1.9, 0.4, -0.9], fov: 45 },
  { out: 'ig/ig-4', square: true, palette: 'signature', p: 0.45, pos: [0.9, 1.1, 1.6], look: [0, 0.4, 0.35], fov: 40 },
  { out: 'ig/ig-5', square: true, palette: 'signature', p: 0.4, pos: [-3.9, 1.9, 2.6], look: [-6, 1.9, 2.6], fov: 45 },
  { out: 'ig/ig-6', square: true, palette: 'ivory', p: 0.75, pos: [0, 1.6, 0], look: [0, 1.8, -7], fov: 45 },
  { out: 'ig/ig-7', square: true, palette: 'signature', p: 1, pos: [-9, 10.5, 12], look: [0, 0.4, -0.5], fov: 42 },
  { out: 'ig/ig-8', square: true, palette: 'sage', p: 0.7, pos: [-1.2, 1.1, 5.2], look: [1.2, 0.7, 1.2], fov: 45 },
];

const root = path.resolve('src');
const page = path.join(root, '__render.html');
fs.writeFileSync(page, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}</style></head><body><canvas></canvas><script type="module" src="/js/render-entry.js"></script></body></html>`);

const server = await createServer({ root, publicDir: path.resolve('public'), server: { port: 5179, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tmp = fs.mkdtempSync('/tmp/mwm-stills-');
try {
  const only = process.argv[2];
  for (const s of SHOTS.filter((x) => !only || x.out.includes(only))) {
    const [w, h] = s.square ? [1080, 1080] : [1200, 1500];
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const qs = new URLSearchParams({ palette: s.palette, p: s.p, pos: s.pos.join(','), look: s.look.join(','), fov: s.fov || 50 });
    await pg.goto(`http://localhost:5179/__render.html?${qs}`);
    await pg.waitForFunction(() => window.__done, null, { timeout: 120000 });
    const png = path.join(tmp, path.basename(s.out) + '.png');
    await pg.locator('canvas').screenshot({ path: png });
    await pg.close();
    const out = path.resolve('public/images', s.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2] + '.webp', 'WEBP', quality=82, method=6)
s = 800 / im.width
im.resize((800, round(im.height * s)), Image.LANCZOS).save(sys.argv[2] + '-800.webp', 'WEBP', quality=80, method=6)
`, png, out]);
    console.log('✓', s.out);
  }
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(page);
  fs.rmSync(tmp, { recursive: true, force: true });
}
