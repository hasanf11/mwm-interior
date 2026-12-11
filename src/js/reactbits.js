/*!
 * Vanilla-JS ports of React Bits components, adapted to the MWM brand.
 * Source: https://reactbits.dev (github.com/DavidHDev/react-bits)
 * Copyright (c) 2026 David Haz. MIT + Commons Clause. See THIRD_PARTY_NOTICES.md.
 *
 * Ported: SoftAurora, SpotlightCard, ClickSpark, CircularText,
 *         ShinyText (CSS), GlareHover (CSS), ScrollVelocity.
 */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.replace('#', '').slice(i, i + 2), 16) / 255);

// ─────────────────────────────────────────────────────────────
// SoftAurora: WebGL2 aurora band (React Bits › Backgrounds)
// ─────────────────────────────────────────────────────────────
const AURORA_VS = `#version 300 es
const vec2 c[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
void main(){ gl_Position = vec4(c[gl_VertexID], 0.0, 1.0); }`;

const AURORA_FS = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uFlow;
uniform float uScale;
uniform float uBrightness;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uNoiseFreq;
uniform float uNoiseAmp;
uniform float uBandHeight;
uniform float uBandSpread;
uniform float uOctaveDecay;
uniform float uLayerOffset;
uniform vec2 uShift;
uniform float uIntro;
uniform float uOpacity;
out vec4 fragColor;
#define TAU 6.28318
vec3 gradientHash(vec3 p){
  p = vec3(dot(p, vec3(127.1,311.7,234.6)), dot(p, vec3(269.5,183.3,198.3)), dot(p, vec3(169.5,283.3,156.9)));
  vec3 h = fract(sin(p) * 43758.5453123);
  float phi = acos(2.0 * h.x - 1.0);
  float theta = TAU * h.y;
  return vec3(cos(theta) * sin(phi), sin(theta) * cos(phi), cos(phi));
}
float q(float t){ float t2=t*t; float t3=t*t2; return 6.0*t3*t2 - 15.0*t2*t2 + 10.0*t3; }
float perlin3D(float amp, float freq, float px, float py, float pz){
  float x = px*freq, y = py*freq;
  float fx=floor(x), fy=floor(y), fz=floor(pz), cx=ceil(x), cy=ceil(y), cz=ceil(pz);
  float d000=dot(gradientHash(vec3(fx,fy,fz)), vec3(x-fx,y-fy,pz-fz));
  float d100=dot(gradientHash(vec3(cx,fy,fz)), vec3(x-cx,y-fy,pz-fz));
  float d010=dot(gradientHash(vec3(fx,cy,fz)), vec3(x-fx,y-cy,pz-fz));
  float d110=dot(gradientHash(vec3(cx,cy,fz)), vec3(x-cx,y-cy,pz-fz));
  float d001=dot(gradientHash(vec3(fx,fy,cz)), vec3(x-fx,y-fy,pz-cz));
  float d101=dot(gradientHash(vec3(cx,fy,cz)), vec3(x-cx,y-fy,pz-cz));
  float d011=dot(gradientHash(vec3(fx,cy,cz)), vec3(x-fx,y-cy,pz-cz));
  float d111=dot(gradientHash(vec3(cx,cy,cz)), vec3(x-cx,y-cy,pz-cz));
  float sx=q(x-fx), sy=q(y-fy), sz=q(pz-fz);
  return amp * mix(mix(mix(d000,d100,sx), mix(d010,d110,sx), sy), mix(mix(d001,d101,sx), mix(d011,d111,sx), sy), sz);
}
float auroraGlow(float t, vec2 uv){
  float n = 0.0; float f = uNoiseFreq; float a = uNoiseAmp; vec2 s = uv * uScale;
  for (float i = 0.0; i < 3.0; i += 1.0){ n += perlin3D(a, f, s.x, s.y, t); a *= uOctaveDecay; f *= 2.0; }
  float yBand = uv.y * 10.0 - uBandHeight * 10.0;
  return 0.3 * max(exp(uBandSpread * (1.0 - 1.1 * abs(n + yBand))), 0.0);
}
void main(){
  vec2 field = gl_FragCoord.xy / uResolution.y + uShift;
  float t = 0.4 * uFlow;
  float g1 = auroraGlow(t, field) * uIntro;
  float g2 = auroraGlow(t + uLayerOffset, field) * uIntro;
  vec3 col = (0.99 * g1 * uColor1 + 0.99 * g2 * uColor2) * uBrightness;
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  float alpha = clamp(length(col), 0.0, 1.0);
  fragColor = vec4(clamp(clamp(col, 0.0, 1.0) * alpha + grain, 0.0, alpha) * uOpacity, alpha * uOpacity);
}`;

export function softAurora(container, o = {}) {
  const s = {
    speed: 0.45, scale: 1.4, brightness: 1.0, color1: '#d8a563', color2: '#2f6a50',
    noiseFrequency: 2.2, noiseAmplitude: 1.0, bandHeight: 0.55, bandSpread: 1.0,
    octaveDecay: 0.12, layerOffset: 0.6, influence: 0.18, opacity: 0.9, ...o,
  };
  const canvas = document.createElement('canvas');
  canvas.className = 'rb-aurora';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) { canvas.remove(); return null; }
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
  const vs = sh(gl.VERTEX_SHADER, AURORA_VS), fs = sh(gl.FRAGMENT_SHADER, AURORA_FS);
  if (!vs || !fs) { canvas.remove(); return null; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return null; }
  const U = {};
  for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const info = gl.getActiveUniform(prog, i);
    U[info.name] = gl.getUniformLocation(prog, info.name);
  }
  const vao = gl.createVertexArray();
  const c1 = hex(s.color1), c2 = hex(s.color2);
  const still = reduced();
  const pointer = { x: 0.5, y: 0.5, inside: false }, mouse = { x: 0.5, y: 0.5 };
  let flow = Math.random() * 10, intro = still ? 1 : 0, raf = 0, last = 0, visible = false;

  const resize = () => {
    const r = container.getBoundingClientRect();
    const ratio = 0.5; // render at half resolution: it is a soft glow
    canvas.width = Math.max(1, Math.round(r.width * ratio));
    canvas.height = Math.max(1, Math.round(r.height * ratio));
  };
  const draw = (now) => {
    raf = 0;
    const dt = clamp((now - last) / 1000 || 0, 0, 0.05);
    last = now;
    if (!still) flow += dt * s.speed;
    intro = Math.min(1, intro + dt / 2);
    const k = 1 - Math.exp(-dt / 0.35);
    mouse.x += ((pointer.inside ? pointer.x : 0.5) - mouse.x) * k;
    mouse.y += ((pointer.inside ? pointer.y : 0.5) - mouse.y) * k;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(U.uResolution, canvas.width, canvas.height);
    gl.uniform1f(U.uFlow, flow);
    gl.uniform1f(U.uScale, s.scale);
    gl.uniform1f(U.uBrightness, s.brightness);
    gl.uniform3f(U.uColor1, ...c1);
    gl.uniform3f(U.uColor2, ...c2);
    gl.uniform1f(U.uNoiseFreq, s.noiseFrequency);
    gl.uniform1f(U.uNoiseAmp, s.noiseAmplitude);
    gl.uniform1f(U.uBandHeight, s.bandHeight);
    gl.uniform1f(U.uBandSpread, s.bandSpread);
    gl.uniform1f(U.uOctaveDecay, s.octaveDecay);
    gl.uniform1f(U.uLayerOffset, s.layerOffset);
    gl.uniform2f(U.uShift, (mouse.x - 0.5) * s.influence, (mouse.y - 0.5) * s.influence);
    gl.uniform1f(U.uIntro, 1 - Math.pow(1 - intro, 3));
    gl.uniform1f(U.uOpacity, s.opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && !document.hidden && (!still || intro < 1)) raf = requestAnimationFrame(draw);
  };
  const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(draw); } };

  resize();
  new ResizeObserver(() => { resize(); wake(); }).observe(container);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(container);
  document.addEventListener('visibilitychange', wake);
  container.addEventListener('pointermove', (e) => {
    const r = container.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width;
    pointer.y = 1 - (e.clientY - r.top) / r.height;
    pointer.inside = true;
  });
  container.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); canvas.remove(); });
  return canvas;
}

// ─────────────────────────────────────────────────────────────
// SpotlightCard: cursor-following light + glowing rim (React Bits › Components)
// ─────────────────────────────────────────────────────────────
export function spotlightCard(root, { color = '#d8a563', size = 260, intensity = 0.22, borderGlow = 0.8, proximity = 80, smoothing = 0.3 } = {}) {
  root.classList.add('rb-spot');
  const light = document.createElement('span');
  const edge = document.createElement('span');
  light.className = 'rb-spot__light';
  edge.className = 'rb-spot__edge';
  light.setAttribute('aria-hidden', 'true');
  edge.setAttribute('aria-hidden', 'true');
  root.prepend(light);
  root.append(edge);
  const stops = (c, soft) => `color-mix(in srgb, ${c} 100%, transparent) 0%, color-mix(in srgb, ${c} ${soft ? 35 : 55}%, transparent) 35%, transparent 100%`;
  const state = { x: 0, y: 0, presence: 0, flare: 0, pressed: false };
  const pointer = { x: 0, y: 0, active: false };
  const still = reduced();
  let raf = 0, last = 0;

  const tick = (now) => {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const r = root.getBoundingClientRect();
    let tx = state.x, ty = state.y, target = 0;
    if (pointer.active) {
      tx = pointer.x - r.left; ty = pointer.y - r.top;
      const gap = Math.hypot(Math.max(0, -tx, tx - r.width), Math.max(0, -ty, ty - r.height));
      target = gap === 0 ? 1 : Math.max(0, 1 - gap / proximity) ** 2;
    }
    if (state.presence < 0.02 && target > 0) { state.x = tx; state.y = ty; }
    const follow = still ? 1 : 1 - Math.exp(-dt / (0.015 + smoothing * 0.22));
    state.x += (tx - state.x) * follow;
    state.y += (ty - state.y) * follow;
    state.presence += (target - state.presence) * (still ? 1 : 1 - Math.exp(-dt / (target > state.presence ? 0.1 : 0.32)));
    if (Math.abs(target - state.presence) < 0.002) state.presence = target;
    const press = state.pressed && !still ? 1 : 0;
    state.flare += (press - state.flare) * (1 - Math.exp(-dt / (press ? 0.05 : 0.28)));
    const sz = size * (1 + 0.2 * state.flare), boost = 1 + 0.7 * state.flare;
    light.style.background = `radial-gradient(circle ${sz.toFixed(1)}px at ${state.x.toFixed(1)}px ${state.y.toFixed(1)}px, ${stops(color, true)})`;
    edge.style.background = `radial-gradient(circle ${(sz * 0.6).toFixed(1)}px at ${state.x.toFixed(1)}px ${state.y.toFixed(1)}px, ${stops(color, false)})`;
    light.style.opacity = String(Math.min(1, state.presence * intensity * boost));
    edge.style.opacity = String(Math.min(1, state.presence * borderGlow * boost));
    const settled = Math.abs(tx - state.x) < 0.1 && Math.abs(ty - state.y) < 0.1 && state.presence === target && Math.abs(press - state.flare) < 0.002;
    if (!settled) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; if (state.presence > 0 || root.contains(e.target)) wake(); }, { passive: true });
  root.addEventListener('pointerleave', () => wake());
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) { pointer.active = false; wake(); } });
  root.addEventListener('pointerdown', () => { state.pressed = true; wake(); });
  addEventListener('pointerup', () => { if (state.pressed) { state.pressed = false; wake(); } });
  addEventListener('scroll', () => { if (pointer.active || state.presence > 0) wake(); }, { passive: true });
}

// ─────────────────────────────────────────────────────────────
// ClickSpark: golden sparks on every click (React Bits › Animations)
// ─────────────────────────────────────────────────────────────
export function clickSpark({ colors = ['#d8a563', '#ecc995', '#f2fbf6'], sparkSize = 12, sparkRadius = 26, sparkCount = 8, duration = 520 } = {}) {
  if (reduced()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'rb-spark';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const sparks = [];
  let raf = 0;
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const size = () => { canvas.width = innerWidth * dpr(); canvas.height = innerHeight * dpr(); };
  size();
  addEventListener('resize', size);
  const ease = (t) => t * (2 - t);
  const draw = (now) => {
    ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const p = (now - s.start) / duration;
      if (p >= 1) { sparks.splice(i, 1); continue; }
      const e = ease(p);
      const dist = e * sparkRadius;
      const len = sparkSize * (1 - e);
      const x1 = s.x + dist * Math.cos(s.angle), y1 = s.y + dist * Math.sin(s.angle);
      const x2 = s.x + (dist + len) * Math.cos(s.angle), y2 = s.y + (dist + len) * Math.sin(s.angle);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    raf = sparks.length ? requestAnimationFrame(draw) : 0;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const now = performance.now();
    const offset = Math.random() * Math.PI;
    for (let i = 0; i < sparkCount; i++) {
      sparks.push({ x: e.clientX, y: e.clientY, angle: offset + (2 * Math.PI * i) / sparkCount, start: now, color: colors[i % colors.length] });
    }
    if (!raf) raf = requestAnimationFrame(draw);
  }, { passive: true });
}

// ─────────────────────────────────────────────────────────────
// CircularText: rotating text ring, faster on hover (React Bits › TextAnimations)
// ─────────────────────────────────────────────────────────────
export function circularText(el, { spinDuration = 22, hoverSpeed = 4 } = {}) {
  const text = el.dataset.circular;
  if (!text) return;
  const ring = document.createElement('span');
  ring.className = 'rb-circ__ring';
  ring.setAttribute('aria-hidden', 'true');
  const letters = Array.from(text);
  letters.forEach((ch, i) => {
    const span = document.createElement('span');
    span.className = 'rb-circ__letter';
    span.textContent = ch;
    span.style.transform = `rotate(${(360 / letters.length) * i}deg)`;
    ring.append(span);
  });
  el.classList.add('rb-circ');
  el.prepend(ring);
  if (reduced()) return;
  let angle = 0, speed = 1, target = 1, raf = 0, last = 0, visible = false;
  const spin = (now) => {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    speed += (target - speed) * (1 - Math.exp(-dt / 0.3));
    angle = (angle + (360 / spinDuration) * speed * dt) % 360;
    ring.style.transform = `rotate(${angle}deg)`;
    if (visible) raf = requestAnimationFrame(spin);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(spin); } }).observe(el);
  el.addEventListener('pointerenter', () => { target = hoverSpeed; });
  el.addEventListener('pointerleave', () => { target = 1; });
}

// ─────────────────────────────────────────────────────────────
// ScrollVelocity: marquee that speeds up and skews with scroll speed
// (React Bits › TextAnimations)
// ─────────────────────────────────────────────────────────────
export function scrollVelocity(marquee, { baseVelocity = 40, maxBoost = 5, skew = 6 } = {}) {
  const track = marquee.querySelector('.marquee__track');
  if (!track || reduced()) return;
  marquee.classList.add('is-js');
  const rtl = document.documentElement.dir === 'rtl';
  let x = 0, dir = rtl ? 1 : -1, smoothV = 0, lastY = scrollY, lastT = performance.now(), visible = false, raf = 0, currentSkew = 0;
  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    const v = (scrollY - lastY) / Math.max(dt, 0.001); // px/s
    lastY = scrollY;
    smoothV += (v - smoothV) * (1 - Math.exp(-dt / 0.12));
    const factor = clamp(Math.abs(smoothV) / 1000 * maxBoost, 0, maxBoost);
    if (Math.abs(smoothV) > 30) dir = (smoothV > 0 ? -1 : 1) * (rtl ? -1 : 1);
    x += dir * baseVelocity * (1 + factor) * dt;
    const half = track.scrollWidth / 2;
    if (half > 0) x = ((x % half) - half) % half; // wrap into [-half, 0)
    const targetSkew = clamp(-smoothV / 1000 * skew, -skew, skew);
    currentSkew += (targetSkew - currentSkew) * (1 - Math.exp(-dt / 0.15));
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${currentSkew.toFixed(2)}deg)`;
    if (visible) raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { lastT = performance.now(); lastY = scrollY; raf = requestAnimationFrame(loop); }
  }).observe(marquee);
}

// ─────────────────────────────────────────────────────────────
// boot
// ─────────────────────────────────────────────────────────────
export function initReactBits() {
  const canHover = fine();
  // backgrounds: page heroes, CTA bands, 404
  document.querySelectorAll('.phero__bg, .cta, .nf').forEach((el) => {
    softAurora(el, el.classList.contains('cta') ? { bandHeight: 0.35, color2: '#3f7a5f', opacity: 0.75 } : {});
  });
  if (canHover) {
    document.querySelectorAll('.scard, .value, .form, .pillar, .acc').forEach((el) => spotlightCard(el, el.classList.contains('pillar') ? { color: '#a87a3c', intensity: 0.12 } : {}));
  }
  document.querySelectorAll('[data-circular]').forEach((el) => circularText(el));
  document.querySelectorAll('.marquee').forEach((el) => scrollVelocity(el));
  clickSpark();
}
