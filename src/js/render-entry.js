// Dev-only helper used by scripts/render-stills.mjs (not shipped in the site).
import { createScene } from './scene/scene.js';

const q = new URLSearchParams(location.search);
const num = (k) => q.get(k).split(',').map(Number);
const canvas = document.querySelector('canvas');
const api = createScene(canvas, { quality: 'high', palette: q.get('palette') || 'signature', still: true });
api.resize(canvas.clientWidth, canvas.clientHeight);
api.camera.fov = Number(q.get('fov') || 50);
api.camera.updateProjectionMatrix();
for (let i = 0; i < 3; i++) api.shot({ pos: num('pos'), look: num('look'), p: Number(q.get('p') || 0.5), t: 2 });
window.__done = true;
