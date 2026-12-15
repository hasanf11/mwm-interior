// MWM: scroll-driven 3D interior.
// Chapter 0: the monogram floats in the dark. Chapter 1: the letters part and
// the camera glides through the arch. Chapters 2–3: the living room, from day to dusk.
// Chapter 4: the camera rises to a dollhouse view of the whole room.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LETTERS, LOGO_WIDTH } from '../logo-shapes.js';
import * as TX from './textures.js';

const C = {
  green: 0x0a241b,
  deep: 0x061510,
  gold: 0xd8a563,
  mint: 0xf2fbf6,
  sage: 0x3a564d,
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Baked lighting assets (made by scripts/bake, see README) and how strongly they apply.
const BAKE = { url: '/models/room.glb', lightUrl: '/models/room-light.webp', aoUrl: '/models/room-ao.webp', light: 3, hemi: 0.15, env: 0.45, metalEnv: 2.2, aoStrength: 1 };

// Room dimensions (metres)
const RW = 12, RD = 14, RH = 4.4;
const FRONT = RD / 2, BACK = -RD / 2, LEFT = -RW / 2, RIGHT = RW / 2;
const LOGO_Z = FRONT + 7.5;
const LOGO_Y = 1.75;

export const PALETTES = {
  signature: { wall: '#2b4a3e', sofa: 0xefe8da, chair: 0x0f3a2a, accent: C.gold, rug: true },
  sage: { wall: '#7d9483', sofa: 0xf3efe6, chair: 0x2c4a3e, accent: C.gold, rug: true },
  ivory: { wall: '#d9cfbd', sofa: 0x1a4434, chair: 0xb5843f, accent: C.gold, rug: true },
  noir: { wall: '#1a2622', sofa: 0x8a6a48, chair: 0x0c2a1f, accent: C.gold, rug: false },
};

export function createScene(canvas, { quality = 'high', palette = 'signature', still = false, bake = true } = {}) {
  const high = quality === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 1.75 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.deep);
  scene.fog = new THREE.Fog(C.deep, 9, 26);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 120);

  const P = PALETTES[palette] || PALETTES.signature;
  const disposables = [];
  const track = (o) => (disposables.push(o), o);

  // ── materials ──────────────────────────────────────────────
  const M = {
    floor: track(new THREE.MeshStandardMaterial({ map: TX.travertine(), roughness: 0.55, metalness: 0 })),
    wall: track(new THREE.MeshStandardMaterial({ map: TX.plaster(P.wall, 512, [0.12, 0.22]), roughness: 0.92 })),
    wallPlane: track(new THREE.MeshStandardMaterial({ map: TX.plaster(P.wall, 512, [1.6, 0.6]), roughness: 0.92 })),
    // outside faces match the background exactly so the monogram floats on one
    // seamless deep green, whatever the lighting mode
    wallOuter: track(new THREE.MeshBasicMaterial({ color: C.deep, transparent: true, toneMapped: false })),
    ceiling: track(new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 1 })),
    walnut: track(new THREE.MeshStandardMaterial({ map: TX.walnut(), roughness: 0.55 })),
    brass: track(new THREE.MeshStandardMaterial({ color: P.accent, metalness: 1, roughness: 0.28 })),
    brassMatte: track(new THREE.MeshStandardMaterial({ color: 0xb58a4e, metalness: 0.9, roughness: 0.45 })),
    boucle: track(new THREE.MeshStandardMaterial({ color: P.sofa, roughness: 0.95, bumpMap: TX.boucle(), bumpScale: 1.2 })),
    velvet: track(new THREE.MeshPhysicalMaterial({ color: P.chair, roughness: 0.8, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x4f8f70) })),
    stone: track(new THREE.MeshStandardMaterial({ map: TX.travertine(512), roughness: 0.35 })),
    marble: track(new THREE.MeshPhysicalMaterial({ color: 0xf1ede4, roughness: 0.18, clearcoat: 0.6 })),
    terracotta: track(new THREE.MeshStandardMaterial({ color: 0xb98563, roughness: 0.9 })),
    leaf: track(new THREE.MeshStandardMaterial({ color: 0x4d6b45, roughness: 0.75, flatShading: true })),
    trunk: track(new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 1 })),
    rug: track(new THREE.MeshStandardMaterial({ map: TX.rug(), roughness: 1 })),
    sky: track(new THREE.MeshBasicMaterial({ map: TX.sky(), color: 0xfff2dc, fog: false })),
    bulb: track(new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: 0.4, roughness: 0.2, transparent: true, opacity: 0.95 })),
    cove: track(new THREE.MeshBasicMaterial({ color: 0xffc98a, fog: false })),
    voidFloor: track(new THREE.MeshStandardMaterial({ color: 0x07170f, roughness: 0.28, metalness: 0.3 })),
    art: track(new THREE.MeshStandardMaterial({ color: 0xc9b393, roughness: 0.9 })),
    artInk: track(new THREE.MeshStandardMaterial({ color: 0x163a2e, roughness: 0.9 })),
    glass: track(new THREE.MeshPhysicalMaterial({ color: 0xd6a25c, roughness: 0.05, transmission: 0, metalness: 0.1, transparent: true, opacity: 0.55 })),
  };

  const castAll = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = high; m.receiveShadow = high; } }); return o; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(track(geo), mat); m.position.set(x, y, z); return m; };

  // ── room shell ─────────────────────────────────────────────
  const room = new THREE.Group();
  scene.add(room);

  const floor = mesh(new THREE.PlaneGeometry(RW, RD), M.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  // outside "void" floor (subtle reflections under the logo)
  const voidFloor = mesh(new THREE.PlaneGeometry(80, 60), M.voidFloor, 0, -0.002, FRONT + 30);
  voidFloor.rotation.x = -Math.PI / 2;
  scene.add(voidFloor);

  const ceiling = mesh(new THREE.PlaneGeometry(RW, RD), M.ceiling, 0, RH, 0);
  ceiling.rotation.x = Math.PI / 2;
  room.add(ceiling);

  // cove light strip around the ceiling edge
  const coveGeo = new THREE.BoxGeometry(RW - 0.6, 0.03, 0.03);
  const coves = [BACK + 0.3, FRONT - 0.3].map((z) => { const m = mesh(coveGeo.clone(), M.cove, 0, RH - 0.25, z); m.userData.bake = 'cove'; room.add(m); return m; });

  /** Wall panel with arched openings. Openings: [{x, w, h, y0}] */
  function archWall(width, height, openings, depth = 0.3) {
    const s = new THREE.Shape();
    s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(width / 2, height); s.lineTo(-width / 2, height); s.closePath();
    openings.forEach(({ x, w, h, y0 = 0 }) => {
      const r = w / 2;
      const hole = new THREE.Path();
      hole.moveTo(x - r, y0);
      hole.lineTo(x - r, y0 + h - r);
      hole.absarc(x, y0 + h - r, r, Math.PI, 0, true);
      hole.lineTo(x + r, y0);
      hole.lineTo(x - r, y0);
      s.holes.push(hole);
    });
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 });
    g.translate(0, 0, -depth / 2);
    return track(g);
  }

  function archTrim(w, h, y0 = 0, t = 0.04) {
    // thin brass outline following an arch
    const r = w / 2;
    const pts = [];
    pts.push(new THREE.Vector3(-r, y0, 0));
    pts.push(new THREE.Vector3(-r, y0 + h - r, 0));
    for (let i = 0; i <= 32; i++) {
      const a = Math.PI - (i / 32) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y0 + h - r + Math.sin(a) * r, 0));
    }
    pts.push(new THREE.Vector3(r, y0, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01);
    return track(new THREE.TubeGeometry(curve, 160, t, 8, false));
  }

  // back wall: big central arch window + two niches
  const back = new THREE.Mesh(archWall(RW, RH, [{ x: 0, w: 3, h: 3.7 }]), M.wall);
  back.position.set(0, 0, BACK);
  room.add(back);
  const backTrim = mesh(archTrim(3, 3.7, 0, 0.025), M.brass, 0, 0, BACK + 0.16);
  room.add(backTrim);
  // niches (recessed panels with warm uplight)
  const nicheGlow = [];
  [-3.9, 3.9].forEach((x) => {
    const niche = new THREE.Group();
    const shape = new THREE.Shape();
    const w = 1.5, h = 2.6, r = w / 2;
    shape.moveTo(-r, 0); shape.lineTo(-r, h - r); shape.absarc(0, h - r, r, Math.PI, 0, true); shape.lineTo(r, 0); shape.closePath();
    const panel = mesh(new THREE.ShapeGeometry(shape, 32), track(new THREE.MeshStandardMaterial({ color: 0x173b2f, roughness: 0.9, emissive: 0xd8a563, emissiveIntensity: 0.0 })), 0, 0.9, 0);
    nicheGlow.push(panel.material);
    niche.add(panel);
    niche.add(mesh(archTrim(w, h, 0.9, 0.018), M.brass, 0, 0, 0.02));
    // shelf + vase
    niche.add(mesh(new THREE.BoxGeometry(1.3, 0.04, 0.32), M.walnut, 0, 1.75, 0.16));
    const vase = mesh(new THREE.LatheGeometry([0, 0.08, 0.12, 0.1, 0.05, 0.06].map((r2, i) => new THREE.Vector2(r2 || 0.001, i * 0.07)), 24), x < 0 ? M.terracotta : M.marble, -0.2, 1.77, 0.16);
    niche.add(vase);
    niche.add(mesh(new THREE.SphereGeometry(0.09, 20, 14), M.brass, 0.3, 1.86, 0.16));
    niche.position.set(x, 0, BACK + 0.16);
    room.add(niche);
  });

  // sky behind the back window
  const skyPlane = mesh(new THREE.PlaneGeometry(5, 5), M.sky, 0, 2.2, BACK - 0.9);
  skyPlane.userData.bake = 'sky';
  room.add(skyPlane);
  // distant cypress silhouettes in the window
  const cypressMat = track(new THREE.MeshStandardMaterial({ color: 0x2a4636, roughness: 1, flatShading: true }));
  [[-0.9, 1.6], [0.6, 2.2], [1.1, 1.4]].forEach(([x, h]) => {
    const cy = mesh(new THREE.ConeGeometry(0.2, h, 7, 3), cypressMat, x, h / 2 + 0.2, BACK - 0.8);
    cy.userData.bake = 'occluder';
    room.add(cy);
  });

  // right wall with tall arched window
  const right = new THREE.Mesh(archWall(RD, RH, [{ x: -1.5, w: 2.4, h: 3.5, y0: 0.35 }, { x: 2.2, w: 2.4, h: 3.5, y0: 0.35 }]), M.wall);
  right.rotation.y = -Math.PI / 2;
  right.position.set(RIGHT, 0, 0);
  room.add(right);
  [-1.5, 2.2].forEach((z) => {
    const tr = mesh(archTrim(2.4, 3.5, 0.35, 0.025), M.brass, RIGHT - 0.16, 0, z);
    tr.rotation.y = -Math.PI / 2;
    room.add(tr);
    const s2 = mesh(new THREE.PlaneGeometry(3.5, 4.5), M.sky, RIGHT + 0.8, 2.2, z);
    s2.rotation.y = -Math.PI / 2;
    s2.userData.bake = 'sky';
    room.add(s2);
    // window mullions
    const mull = mesh(new THREE.BoxGeometry(0.025, 3.3, 0.025), M.brassMatte, RIGHT - 0.02, 2.0, z);
    room.add(mull);
  });

  // left wall: fluted walnut panelling with a framed artwork
  const left = mesh(new THREE.PlaneGeometry(RD, RH), M.wallPlane, LEFT, RH / 2, 0);
  left.rotation.y = Math.PI / 2;
  room.add(left);
  const fluteGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 3.2, 10, 1, false, 0, Math.PI));
  const flutes = new THREE.InstancedMesh(fluteGeo, track(M.walnut.clone()), 64); // own material: not lightmapped
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 64; i++) {
    dummy.position.set(LEFT + 0.02, 1.6, -5.6 + i * 0.09);
    dummy.updateMatrix();
    flutes.setMatrixAt(i, dummy.matrix);
  }
  flutes.castShadow = high; flutes.receiveShadow = high;
  room.add(flutes);
  // brass cap over the flutes
  room.add(mesh(new THREE.BoxGeometry(0.08, 0.03, 64 * 0.09 + 0.05), M.brass, LEFT + 0.04, 3.21, -5.6 + 63 * 0.045));
  // artwork
  const art = new THREE.Group();
  art.add(mesh(new THREE.BoxGeometry(0.04, 1.4, 1.1), M.brass));
  art.add(mesh(new THREE.BoxGeometry(0.02, 1.3, 1.0), M.art, 0.015, 0, 0));
  const arcArt = mesh(new THREE.CircleGeometry(0.32, 32, 0, Math.PI), M.artInk, 0.03, -0.05, 0);
  arcArt.rotation.y = Math.PI / 2;
  art.add(arcArt);
  const sun = mesh(new THREE.CircleGeometry(0.1, 24), M.brass, 0.03, 0.28, 0.18);
  sun.rotation.y = Math.PI / 2;
  art.add(sun);
  art.position.set(LEFT + 0.05, 1.9, 2.6);
  room.add(art);

  // front wall with the entrance arch (camera passes through it)
  const front = new THREE.Mesh(archWall(RW, RH, [{ x: 0, w: 3.4, h: 3.6 }]), M.wallOuter);
  front.position.set(0, 0, FRONT);
  front.userData.bake = 'occluder';
  room.add(front);
  const frontTrim = mesh(archTrim(3.4, 3.6, 0, 0.035), M.brass, 0, 0, FRONT + 0.16);
  room.add(frontTrim);

  // dark veil filling the entrance arch at the start, so the monogram reads
  // against deep green instead of the bright room; it lifts as we approach.
  const veilShape = new THREE.Shape();
  veilShape.moveTo(-1.7, 0);
  veilShape.lineTo(1.7, 0);
  veilShape.lineTo(1.7, 3.6 - 1.7);
  veilShape.absarc(0, 3.6 - 1.7, 1.7, 0, Math.PI, false);
  veilShape.lineTo(-1.7, 0);
  const veilMat = track(new THREE.MeshBasicMaterial({ color: C.green, transparent: true, depthWrite: false, fog: false }));
  const veil = new THREE.Mesh(track(new THREE.ShapeGeometry(veilShape, 32)), veilMat);
  veil.position.set(0, 0, FRONT + 0.2);
  veil.renderOrder = 1;
  veil.userData.bake = 'skip';
  room.add(veil);

  // skirting
  const skirt = track(new THREE.BoxGeometry(RW, 0.1, 0.02));
  room.add(mesh(skirt, M.walnut, 0, 0.05, BACK + 0.16));

  // ── furniture ──────────────────────────────────────────────
  const living = new THREE.Group();
  room.add(living);

  // round rug
  if (P.rug) {
    const rugMesh = mesh(new THREE.CircleGeometry(2.3, 64), M.rug, 0, 0.006, 0.2);
    rugMesh.rotation.x = -Math.PI / 2;
    rugMesh.receiveShadow = true;
    living.add(rugMesh);
  }

  // curved sofa: ring-sector extrusions
  function ringSector(rIn, rOut, a0, a1, h, mat, bevel = 0.06) {
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, a0, a1, false);
    s.absarc(0, 0, rIn, a1, a0, true);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 48 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return new THREE.Mesh(track(g), mat);
  }
  const sofa = new THREE.Group();
  const a0 = Math.PI * 0.18, a1 = Math.PI * 0.82;
  sofa.add(ringSector(1.55, 2.45, a0, a1, 0.42, M.boucle));
  sofa.add(ringSector(2.2, 2.55, a0 - 0.02, a1 + 0.02, 0.86, M.boucle, 0.1));
  const seatC = ringSector(1.6, 2.25, a0 + 0.03, a1 - 0.03, 0.14, M.boucle, 0.06);
  seatC.position.y = 0.4;
  sofa.add(seatC);
  // cushions
  [0.38, 0.5, 0.62].forEach((t, i) => {
    const ang = Math.PI * t;
    const cush = mesh(new RoundedBoxGeometry(0.5, 0.42, 0.16, 4, 0.07), i === 1 ? M.velvet : M.boucle, Math.cos(ang) * 2.05, 0.75, -Math.sin(ang) * 2.05);
    cush.rotation.y = Math.PI / 2 - ang;
    cush.rotation.x = -0.25;
    sofa.add(cush);
  });
  sofa.position.set(0, 0, 2.2);
  sofa.name = 'fx_sofa'; // fx_*: replaced by the Blender furniture once it loads
  sofa.rotation.y = Math.PI;
  living.add(castAll(sofa));

  // coffee table: travertine drum + smaller brass one
  const table = new THREE.Group();
  table.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 48), M.stone, 0, 0.38, 0));
  table.add(mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 48), M.stone, 0, 0.18, 0));
  table.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 40), M.brass, 0.75, 0.5, 0.25));
  table.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 12), M.brass, 0.75, 0.24, 0.25));
  table.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 32), M.brass, 0.75, 0.01, 0.25));
  // books + bowl
  table.add(mesh(new THREE.BoxGeometry(0.34, 0.04, 0.26), M.artInk, -0.15, 0.43, 0.05));
  table.add(mesh(new THREE.BoxGeometry(0.3, 0.035, 0.22), M.art, -0.15, 0.468, 0.05));
  table.add(mesh(new THREE.SphereGeometry(0.12, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.brass, 0.2, 0.53, -0.1));
  table.position.set(0, 0, 0.35);
  table.name = 'fx_table';
  living.add(castAll(table));

  // velvet lounge chairs
  function chair() {
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(0.85, 0.38, 0.8, 5, 0.14), M.velvet, 0, 0.3, 0));
    const backT = new THREE.Mesh(track(new THREE.TorusGeometry(0.43, 0.08, 14, 48, Math.PI * 1.1)), M.velvet);
    backT.rotation.set(Math.PI / 2, 0, Math.PI * 0.95);
    backT.position.y = 0.62;
    g.add(backT);
    g.add(mesh(new RoundedBoxGeometry(0.62, 0.12, 0.58, 4, 0.05), M.velvet, 0, 0.52, -0.02));
    [[-0.32, -0.3], [0.32, -0.3], [-0.32, 0.3], [0.32, 0.3]].forEach(([x, z]) => g.add(mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.12, 8), M.brass, x, 0.06, z)));
    return castAll(g);
  }
  const ch1 = chair(); ch1.position.set(-1.9, 0, -0.9); ch1.rotation.y = Math.PI * 0.78; ch1.name = 'fx_chair1'; living.add(ch1);
  const ch2 = chair(); ch2.position.set(1.9, 0, -0.9); ch2.rotation.y = -Math.PI * 0.78; ch2.name = 'fx_chair2'; living.add(ch2);

  // pendant globes
  const pendants = [];
  const glowTex = track(TX.glow());
  [[-0.7, 2.6, 0.2], [0, 2.3, 0.5], [0.7, 2.75, 0.1]].forEach(([x, y, z]) => {
    const g = new THREE.Group();
    const bulb = mesh(new THREE.SphereGeometry(0.2, 32, 20), M.bulb.clone(), 0, 0, 0);
    track(bulb.material);
    bulb.userData.bake = 'bulb';
    g.add(bulb);
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 24), M.brass, 0, 0.21, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, RH - y, 6), M.brass, 0, (RH - y) / 2 + 0.2, 0));
    const sprite = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc78a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 })));
    sprite.scale.setScalar(1.6);
    g.add(sprite);
    const light = new THREE.PointLight(0xffb36b, 0.6, 7, 1.6);
    g.add(light);
    g.position.set(x, y, z);
    g.name = 'fx_pendant';
    living.add(g);
    pendants.push({ bulb, sprite, light });
  });

  // arc floor lamp
  const lamp = new THREE.Group();
  lamp.add(mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 32), M.marble, 0, 0.03, 0));
  const arcCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, 2.6, 0), new THREE.Vector3(1.3, 2.1, 0));
  lamp.add(new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve, 40, 0.018, 8)), M.brass));
  const shade = mesh(new THREE.SphereGeometry(0.22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, 1.3, 2.05, 0);
  shade.material = M.brass;
  lamp.add(shade);
  const lampBulb = mesh(new THREE.SphereGeometry(0.08, 16, 10), M.bulb.clone(), 1.3, 1.98, 0);
  track(lampBulb.material);
  lampBulb.userData.bake = 'bulb';
  lamp.add(lampBulb);
  const lampLight = new THREE.SpotLight(0xffb978, 0, 6, Math.PI / 4, 0.6, 1.4);
  lampLight.position.set(1.3, 1.95, 0);
  lampLight.target.position.set(1.3, 0, 0);
  lamp.add(lampLight, lampLight.target);
  lamp.position.set(-3.3, 0, 1.6);
  lamp.rotation.y = -0.4;
  living.add(castAll(lamp));

  // olive tree in a stone planter
  function tree(scale = 1, seed = 1) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.62, 32), M.terracotta, 0, 0.31, 0));
    const rnd = (() => { let s = seed * 9301; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
    const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0.08, 1.2, 0.05), new THREE.Vector3(-0.05, 1.8, -0.04), new THREE.Vector3(0.04, 2.2, 0)]);
    g.add(new THREE.Mesh(track(new THREE.TubeGeometry(trunkCurve, 20, 0.045, 8)), M.trunk));
    const leafGeo = track(new THREE.IcosahedronGeometry(0.11, 0));
    const leaves = new THREE.InstancedMesh(leafGeo, M.leaf, 170);
    const d = new THREE.Object3D();
    for (let i = 0; i < 170; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.75, y = 1.7 + rnd() * 0.9 - r * 0.3;
      d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      d.scale.setScalar(0.6 + rnd() * 0.8);
      d.updateMatrix();
      leaves.setMatrixAt(i, d.matrix);
    }
    leaves.castShadow = high;
    g.add(leaves);
    g.scale.setScalar(scale);
    return castAll(g);
  }
  const t1 = tree(1, 3); t1.position.set(4.6, 0, -4.8); room.add(t1);
  const t2 = tree(0.8, 7); t2.position.set(-4.9, 0, 5.4); room.add(t2);

  // console + arched mirror on the back wall
  const consoleG = new THREE.Group();
  consoleG.add(mesh(new RoundedBoxGeometry(2.2, 0.08, 0.45, 3, 0.03), M.stone, 0, 0.82, 0));
  consoleG.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.78, 32), M.stone, -0.7, 0.39, 0));
  consoleG.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.78, 32), M.stone, 0.7, 0.39, 0));
  consoleG.add(mesh(new THREE.LatheGeometry([0.001, 0.1, 0.13, 0.08, 0.04, 0.05].map((r2, i) => new THREE.Vector2(r2, i * 0.09)), 28), M.glass, -0.5, 0.86, 0));
  consoleG.add(mesh(new THREE.SphereGeometry(0.1, 24, 16), M.brass, 0.6, 0.96, 0));
  consoleG.position.set(-3.9, 0, BACK + 0.55);
  room.add(castAll(consoleG));

  // ── baked lighting (Blender) ───────────────────────────────
  // Static meshes get stable names. scripts/bake exports this room to Blender,
  // which bevels the furniture and bakes bounced light + ambient occlusion into
  // two texture atlases, then returns the same meshes with a lightmap UV (uv1).
  room.name = 'room';
  const baked = new Map();
  {
    let b = 0, e = 0;
    const walk = (o, fn) => { if (o.name.startsWith('fx_')) return; fn(o); o.children.forEach((c) => walk(c, fn)); };
    walk(room, (o) => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh) { o.name = `in_${e++}`; return; }
      // thin brass tubes (arch trims, lamp arm, trunk) cast shade but are not worth atlas space
      const role = o.userData.bake || (o.geometry.type === 'TubeGeometry' ? 'occluder' : undefined);
      if (role === 'skip') return;
      if (role) { o.name = `${role === 'occluder' ? 'oc' : 'em_' + role}_${e++}`; return; }
      o.name = `bk_${b++}`;
      baked.set(o.name, o);
    });
  }
  const BAKED_MATS = [...new Set([...baked.values()].map((o) => o.material))];
  let bakeReady = false;
  let ledMat = null; // chandelier LED rings (Blender furniture)

  // ── logo ───────────────────────────────────────────────────
  const logo = new THREE.Group();
  const LS = 0.0135; // 100 units -> 1.35 m
  const logoMats = {
    mint: track(new THREE.MeshPhysicalMaterial({ color: C.mint, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 })),
    gold: track(new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 })),
    sage: track(new THREE.MeshStandardMaterial({ color: C.sage, metalness: 0.55, roughness: 0.35 })),
  };
  const letters = LETTERS.map((L) => {
    const g = new THREE.Group();
    const shapes = L.parts.map((p) => new THREE.Shape(p.pts.map(([x, y]) => new THREE.Vector2(x, y))));
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 10, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.25, bevelSegments: 2, curveSegments: 4 });
    geo.computeBoundingBox();
    const cx = (geo.boundingBox.min.x + geo.boundingBox.max.x) / 2;
    geo.translate(-cx, -50, -5);
    track(geo);
    const m = new THREE.Mesh(geo, logoMats[L.color]);
    m.castShadow = high;
    g.add(m);
    g.scale.setScalar(LS);
    g.userData.home = new THREE.Vector3((cx - LOGO_WIDTH / 2) * LS, 0, 0);
    g.position.copy(g.userData.home);
    logo.add(g);
    return g;
  });
  logo.position.set(0, LOGO_Y, LOGO_Z);
  scene.add(logo);

  // spot on the logo
  const logoLight = new THREE.SpotLight(0xfff0dc, 40, 14, Math.PI / 7, 0.7, 1.5);
  logoLight.position.set(1.5, 5.5, LOGO_Z + 4);
  logoLight.target = logo;
  scene.add(logoLight);
  const rim = new THREE.PointLight(0xd8a563, 6, 8, 1.5);
  rim.position.set(-2.5, 2.5, LOGO_Z - 1.5);
  scene.add(rim);

  // ── lights ─────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0xdfeee6, 0x3a2b1d, 0.55);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffe2b8, 3.2);
  sunLight.position.set(RIGHT + 6, 7, 1);
  sunLight.target.position.set(-1, 0, 0);
  sunLight.castShadow = high;
  sunLight.shadow.mapSize.set(2048, 2048);
  const sc = sunLight.shadow.camera;
  sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 30;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight, sunLight.target);
  const fill = new THREE.PointLight(0xffd6a0, 4, 12, 1.8);
  fill.position.set(0, 3.6, 0);
  scene.add(fill);
  const backGlow = new THREE.PointLight(0xffd9a8, 5, 8, 1.6);
  backGlow.position.set(0, 2.2, BACK + 1.2);
  scene.add(backGlow);

  // ── gold dust ──────────────────────────────────────────────
  const DUST = high ? 700 : 350;
  const dustGeo = track(new THREE.BufferGeometry());
  const dp = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dp[i * 3] = (Math.random() - 0.5) * RW;
    dp[i * 3 + 1] = Math.random() * RH;
    dp[i * 3 + 2] = (Math.random() - 0.5) * (RD + 10) + 4;
    dseed[i] = Math.random() * 100;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustBase = dp.slice();
  const dust = new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ map: TX.dust(), size: 0.05, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xecc995, opacity: 0.8 })));
  scene.add(dust);

  // ── camera path ────────────────────────────────────────────
  let path, aim;
  const camPos = new THREE.Vector3();
  const camAim = new THREE.Vector3();
  let viewW = 1, viewH = 1, startDist = 9;

  function buildPaths() {
    const aspect = viewW / viewH;
    const portrait = aspect < 1;
    camera.fov = portrait ? 62 : 42;
    // fit logo: target width fraction of screen
    const frac = Math.min(0.72 * viewW, 520) / viewW;
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * aspect);
    const dist = (LOGO_WIDTH * LS) / (frac * 2 * Math.tan(hfov / 2));
    const z0 = LOGO_Z + dist;
    startDist = dist;
    const side = portrait ? 0.6 : 1;
    path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, LOGO_Y, z0), // 0 logo
      new THREE.Vector3(0, LOGO_Y - 0.05, LOGO_Z + 1.2), // 0.18 approach
      new THREE.Vector3(0, 1.65, FRONT - 0.6), // 0.3 through arch
      new THREE.Vector3(2.6 * side, 1.45, 3.4), // 0.45 living
      new THREE.Vector3(3.2 * side, 1.25, -1.2), // 0.58 side
      new THREE.Vector3(-1.6 * side, 1.55, -2.4), // 0.72 dusk, looking at sofa
      new THREE.Vector3(1.6, 3.4, 3.8), // 0.86 rising
      new THREE.Vector3(portrait ? -8 : -9, portrait ? 13 : 10.5, portrait ? 13.5 : 12), // 1 dollhouse
    ], false, 'centripetal');
    aim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, LOGO_Y, LOGO_Z),
      new THREE.Vector3(0, 1.7, FRONT - 2),
      new THREE.Vector3(0, 1.4, 0),
      new THREE.Vector3(-0.5, 0.9, 0),
      new THREE.Vector3(-1.5, 1.2, -2.5),
      new THREE.Vector3(0.6, 0.8, 1.6),
      new THREE.Vector3(0, 0.8, 0),
      new THREE.Vector3(0, 0.4, -0.5),
    ], false, 'centripetal');
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  // ── state ──────────────────────────────────────────────────
  let target = 0, progress = 0;
  let pointerX = 0, pointerY = 0, px = 0, py = 0;
  const dayCol = new THREE.Color(0xfff2dc);
  const duskCol = new THREE.Color(0x3b4f6e);
  const daySun = new THREE.Color(0xffe2b8);
  const duskSun = new THREE.Color(0x8aa0d0);

  function apply(p, t) {
    // letters part and drift away
    const split = smooth(0.04, 0.24, p);
    letters.forEach((g, i) => {
      const dir = i - 1; // -1, 0, 1
      g.position.x = g.userData.home.x + dir * split * 3.2;
      g.position.y = Math.sin(t * 0.8 + i) * 0.03 + (dir === 0 ? split * 2.4 : -split * 0.4);
      g.position.z = dir === 0 ? -split * 1.5 : split * 1.2;
      g.rotation.y = dir * split * 1.1 + Math.sin(t * 0.5 + i) * 0.04 * (1 - split);
      g.rotation.x = dir === 0 ? -split * 0.6 : 0;
    });
    logo.rotation.y = Math.sin(t * 0.3) * 0.06 * (1 - split);
    logo.visible = p < 0.36;
    logoLight.intensity = 40 * (1 - smooth(0.2, 0.32, p));
    rim.intensity = 6 * (1 - smooth(0.2, 0.32, p));
    veilMat.opacity = 1 - smooth(0.05, 0.22, p);
    veil.visible = veilMat.opacity > 0.001;

    // day → dusk
    const dusk = smooth(0.52, 0.74, p);
    // the room "wakes up" as we approach: lights fade in behind the logo
    const wake = 0.18 + 0.82 * smooth(0.02, 0.2, p);
    M.sky.color.copy(dayCol).lerp(duskCol, dusk).multiplyScalar(0.35 + 0.65 * wake);
    sunLight.color.copy(daySun).lerp(duskSun, dusk);
    sunLight.intensity = lerp(3.2, 0.5, dusk) * wake;
    hemi.intensity = lerp(0.55, 0.22, dusk) * wake;
    scene.environmentIntensity = lerp(0.32, 0.2, dusk) * (bakeReady ? BAKE.env : 1);
    fill.intensity = lerp(4, 2.2, dusk) * wake;
    backGlow.intensity = 5 * wake;
    const lit = (0.25 + dusk * 0.75) * wake;
    pendants.forEach(({ bulb, sprite, light }, i) => {
      const flicker = 1 + Math.sin(t * 3 + i * 2) * 0.015;
      bulb.material.emissiveIntensity = lerp(0.4, 3.2, lit) * flicker;
      sprite.material.opacity = lerp(0.15, 0.9, lit);
      light.intensity = lerp(0.6, 9, lit) * flicker;
    });
    lampBulb.material.emissiveIntensity = lerp(0.2, 4, dusk);
    lampLight.intensity = lerp(0, 18, dusk);
    nicheGlow.forEach((m) => (m.emissiveIntensity = lerp(0.02, 0.35, dusk)));
    if (ledMat) ledMat.emissiveIntensity = lerp(0.8, 4, lit);
    if (bakeReady) {
      const li = BAKE.light * lerp(1, 0.45, dusk) * wake;
      BAKED_MATS.forEach((m) => (m.lightMapIntensity = li));
      hemi.intensity *= BAKE.hemi;
      fill.intensity = 0; // baked (direct + bounce)
      backGlow.intensity = 0;
    }
    M.cove.color.setRGB(lerp(0.55, 1, dusk), lerp(0.45, 0.78, dusk), lerp(0.32, 0.5, dusk));
    renderer.toneMappingExposure = lerp(1.05, 1.15, dusk);

    // dollhouse: lift ceiling & fade front wall
    const doll = smooth(0.78, 0.95, p);
    ceiling.visible = doll < 0.5;
    ceiling.position.y = RH + doll * 3;
    front.material.opacity = 1 - doll;
    front.visible = doll < 0.98;
    frontTrim.visible = front.visible;
    coves[1].visible = doll < 0.3;
    const inside = smooth(0.1, 0.3, p);
    scene.fog.near = lerp(startDist + 1.5, 16, inside);
    scene.fog.far = lerp(lerp(startDist + 13, 40, inside), 70, doll);

    // camera
    const e = p;
    path.getPoint(e, camPos);
    aim.getPoint(e, camAim);
    camera.position.copy(camPos);
    camera.position.x += px * 0.25;
    camera.position.y += py * 0.15;
    camera.lookAt(camAim);

    // dust drift
    const arr = dust.geometry.attributes.position.array;
    for (let i = 0; i < DUST; i++) {
      const s = dseed[i];
      arr[i * 3] = dustBase[i * 3] + Math.sin(t * 0.2 + s) * 0.3;
      arr[i * 3 + 1] = (dustBase[i * 3 + 1] + t * 0.05 * (0.5 + (s % 1))) % RH;
      arr[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(t * 0.15 + s) * 0.3;
    }
    dust.geometry.attributes.position.needsUpdate = true;
  }

  // ── load the Blender bake (progressive: the scene works without it) ──
  async function loadBake() {
    try {
      const [{ GLTFLoader }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js')]);
      const tl = new THREE.TextureLoader();
      const [gltf, lightTex, aoTex] = await Promise.all([
        new GLTFLoader().loadAsync(BAKE.url),
        tl.loadAsync(BAKE.lightUrl),
        tl.loadAsync(BAKE.aoUrl),
      ]);
      [lightTex, aoTex].forEach((t) => { t.flipY = false; t.channel = 1; t.anisotropy = 4; track(t); });
      lightTex.colorSpace = THREE.SRGBColorSpace;
      let swapped = 0;
      gltf.scene.updateMatrixWorld(true);
      room.updateMatrixWorld(true);
      const m = new THREE.Matrix4();
      gltf.scene.traverse((o) => {
        const target = o.isMesh && baked.get(o.name);
        if (!target || !o.geometry.attributes.uv1) return;
        // quantised data → float, then from the bake's world space into the target's local space
        const g = new THREE.BufferGeometry();
        for (const [k, a] of Object.entries(o.geometry.attributes)) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
          g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
        }
        g.setIndex(o.geometry.index);
        g.applyMatrix4(m.copy(target.matrixWorld).invert().multiply(o.matrixWorld));
        g.computeBoundingSphere();
        target.geometry.dispose();
        target.geometry = track(g);
        o.geometry.dispose();
        swapped++;
      });
      if (swapped < baked.size * 0.9) return; // stale bake: keep the live-lit room

      // Blender furniture replaces the simple fx_* pieces
      const FU_MAT = { boucle: M.boucle, velvet: M.velvet, brass: M.brass, walnut: M.walnut };
      const furniture = [];
      gltf.scene.traverse((o) => { if (o.isMesh && o.name.startsWith('fu_')) furniture.push(o); });
      if (furniture.length) {
        const fx = [];
        room.traverse((o) => { if (o.name.startsWith('fx_')) fx.push(o); });
        const ring = new THREE.Vector3();
        fx.forEach((o) => {
          if (o.name === 'fx_pendant') {
            // keep the pendant lights, now hanging inside the ring chandelier
            const light = o.children.find((c) => c.isLight);
            const i = pendants.findIndex((pd) => pd.light === light);
            ring.set(Math.cos(i * 2.1) * 0.5, 2.85, 0.5 + Math.sin(i * 2.1) * 0.5);
            room.add(light);
            light.position.copy(ring);
          }
          o.visible = false;
        });
        furniture.forEach((o) => {
          const name = o.material.name;
          if (FU_MAT[name]) o.material = FU_MAT[name];
          else if (name === 'led') ledMat = o.material;
          else track(o.material);
          o.castShadow = o.receiveShadow = high;
          track(o.geometry);
          room.attach(o);
          // plants have no lightmap UV: they stay live-lit
          if (o.material !== ledMat && o.geometry.attributes.uv1 && !BAKED_MATS.includes(o.material)) BAKED_MATS.push(o.material);
        });
      }
      BAKED_MATS.forEach((m) => {
        m.lightMap = lightTex;
        m.aoMap = aoTex;
        m.aoMapIntensity = BAKE.aoStrength;
        m.needsUpdate = true;
      });
      // baked light carries the diffuse fill now: less flat ambient, shinier metals
      [M.brass, M.brassMatte, M.marble, M.glass].forEach((m) => (m.envMapIntensity = BAKE.metalEnv));
      bakeReady = true;
    } catch (err) {
      console.warn('baked lighting unavailable', err);
    }
  }
  if (bake && palette === 'signature' && !still) loadBake();

  // ── loop ───────────────────────────────────────────────────
  const t0 = performance.now();
  let running = false, raf = 0, last = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const t = (now - t0) / 1000;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 5); // frame-rate independent easing
    progress += (target - progress) * k;
    px += (pointerX - px) * k * 0.6;
    py += (pointerY - py) * k * 0.6;
    apply(progress, t);
    renderer.render(scene, camera);
  }

  function resize(w = canvas.clientWidth, h = canvas.clientHeight) {
    viewW = w || 1; viewH = h || 1;
    renderer.setSize(viewW, viewH, false);
    buildPaths();
  }

  resize();
  apply(0, 0);

  return {
    renderer, scene, camera,
    setProgress(p) { target = clamp01(p); },
    jump(p) { target = progress = clamp01(p); },
    setPointer(x, y) { pointerX = x; pointerY = y; },
    resize,
    start() { if (!running) { running = true; last = 0; frame(); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce(p = progress, t = 1) { progress = target = p; apply(p, t); renderer.render(scene, camera); },
    /** For still renders: free camera. */
    shot({ pos, look, p = 0.6, t = 2 }) {
      apply(p, t);
      camera.position.set(...pos);
      camera.lookAt(...look);
      renderer.render(scene, camera);
    },
    dispose() {
      this.stop();
      disposables.forEach((d) => d.dispose?.());
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
