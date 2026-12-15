// Builds the live room exactly as the site does and exports it as GLB for Blender.
// Run through scripts/bake/run.mjs (Vite dev server + headless Chromium).
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createScene } from '../../src/js/scene/scene.js';

const api = createScene(document.getElementById('c'), { quality: 'high', bake: false });
const room = api.scene.getObjectByName('room');
room.updateMatrixWorld(true);

// lights and sprites are recreated in Blender; drop them from the export copy
const copy = room.clone(true);
const drop = [];
copy.traverse((o) => { if (o.isLight || o.isSprite || o.isPoints || o.name === '' && o.isMesh) drop.push(o); });
drop.forEach((o) => o.parent.remove(o));

new GLTFExporter().parse(
  copy,
  (glb) => {
    const b = new Uint8Array(glb);
    let bin = '';
    for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
    window.__glb = btoa(bin);
    window.__done = true;
  },
  (err) => { window.__err = String(err); window.__done = true; },
  { binary: true, onlyVisible: false, maxTextureSize: 1024 },
);
