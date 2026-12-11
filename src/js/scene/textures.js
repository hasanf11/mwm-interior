// Procedural canvas textures: no external image requests.
import * as THREE from 'three';

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

// small deterministic PRNG so every visitor sees the same stone
function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function finish(c, { repeat = [1, 1], srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function travertine(size = 1024) {
  const [c, x] = canvas(size);
  const r = rng(11);
  x.fillStyle = '#d6c4a4';
  x.fillRect(0, 0, size, size);
  // soft tonal clouds
  for (let i = 0; i < 90; i++) {
    const g = x.createRadialGradient(r() * size, r() * size, 0, r() * size, r() * size, 60 + r() * 220);
    const a = 0.04 + r() * 0.06;
    g.addColorStop(0, r() > 0.5 ? `rgba(255,248,232,${a})` : `rgba(160,130,90,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
  }
  // horizontal travertine veins
  for (let i = 0; i < 160; i++) {
    const y = r() * size;
    x.strokeStyle = `rgba(${120 + r() * 40},${95 + r() * 30},${60 + r() * 20},${0.05 + r() * 0.12})`;
    x.lineWidth = 0.5 + r() * 2.5;
    x.beginPath();
    x.moveTo(0, y);
    for (let px = 0; px <= size; px += 32) x.lineTo(px, y + Math.sin(px * 0.01 + i) * 3 + (r() - 0.5) * 3);
    x.stroke();
  }
  // small pores
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = `rgba(110,85,55,${0.08 + r() * 0.18})`;
    x.fillRect(r() * size, r() * size, 1 + r() * 4, 1 + r() * 1.5);
  }
  // tile joints (2 x 2 tiles per texture)
  x.strokeStyle = 'rgba(120,98,70,.45)';
  x.lineWidth = 2;
  for (let k = 0; k <= 2; k++) {
    x.beginPath(); x.moveTo(0, (k * size) / 2); x.lineTo(size, (k * size) / 2); x.stroke();
    x.beginPath(); x.moveTo((k * size) / 2, 0); x.lineTo((k * size) / 2, size); x.stroke();
  }
  return finish(c, { repeat: [3, 3.5] });
}

export function plaster(base = '#2b4a3e', size = 512, repeat = [2, 1]) {
  const [c, x] = canvas(size);
  const r = rng(5);
  x.fillStyle = base;
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const px = r() * size, py = r() * size, rad = 20 + r() * 120;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const light = r() > 0.5;
    g.addColorStop(0, light ? `rgba(255,255,240,${0.02 + r() * 0.04})` : `rgba(0,10,5,${0.03 + r() * 0.05})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
  }
  return finish(c, { repeat });
}

export function walnut(size = 512) {
  const [c, x] = canvas(size);
  const r = rng(3);
  x.fillStyle = '#4a3020';
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i++) {
    const px = r() * size;
    x.strokeStyle = r() > 0.5 ? `rgba(30,18,10,${0.1 + r() * 0.25})` : `rgba(140,95,60,${0.05 + r() * 0.15})`;
    x.lineWidth = 0.5 + r() * 2;
    x.beginPath();
    x.moveTo(px, 0);
    for (let py = 0; py <= size; py += 16) x.lineTo(px + Math.sin(py * 0.02 + i) * 4, py);
    x.stroke();
  }
  return finish(c);
}

export function rug(size = 1024) {
  const [c, x] = canvas(size);
  const r = rng(9);
  const cx = size / 2;
  x.fillStyle = '#e9e0cf';
  x.fillRect(0, 0, size, size);
  // fibre noise
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(120,100,70,.08)';
    x.fillRect(r() * size, r() * size, 1, 2 + r() * 3);
  }
  const ring = (rad, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(cx, cx, rad, 0, Math.PI * 2); x.stroke(); };
  ring(size * 0.47, size * 0.025, '#0f3326');
  ring(size * 0.43, 3, '#c99a5a');
  ring(size * 0.32, 2, 'rgba(201,154,90,.7)');
  // arch motifs on the border
  x.strokeStyle = 'rgba(201,154,90,.8)';
  x.lineWidth = 2;
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    x.save();
    x.translate(cx + Math.cos(ang) * size * 0.375, cx + Math.sin(ang) * size * 0.375);
    x.rotate(ang + Math.PI / 2);
    x.beginPath();
    x.moveTo(-14, 18); x.lineTo(-14, 0); x.arc(0, 0, 14, Math.PI, 0); x.lineTo(14, 18);
    x.stroke();
    x.restore();
  }
  return finish(c);
}

export function sky(size = 512) {
  const [c, x] = canvas(16, size);
  const g = x.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#f6dcb4');
  g.addColorStop(0.45, '#fbf0dc');
  g.addColorStop(0.8, '#dfe6d6');
  g.addColorStop(1, '#b9c8b4');
  x.fillStyle = g;
  x.fillRect(0, 0, 16, size);
  const t = finish(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function glow(size = 128) {
  const [c, x] = canvas(size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,236,200,1)');
  g.addColorStop(0.2, 'rgba(255,205,140,.55)');
  g.addColorStop(0.5, 'rgba(255,180,100,.12)');
  g.addColorStop(1, 'rgba(255,170,90,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dust(size = 64) {
  const [c, x] = canvas(size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,240,210,1)');
  g.addColorStop(0.4, 'rgba(236,201,149,.4)');
  g.addColorStop(1, 'rgba(236,201,149,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function boucle(size = 256) {
  const [c, x] = canvas(size);
  const r = rng(21);
  x.fillStyle = '#808080';
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + r() * 90;
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.beginPath();
    x.arc(r() * size, r() * size, 1 + r() * 2.2, 0, Math.PI * 2);
    x.fill();
  }
  return finish(c, { repeat: [4, 4], srgb: false });
}
