// Everything around the lot that never changes: sky, sun, the street, the
// neighbouring buildings, trees and the far town.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, slabTop, flat, cyl, rng, rbox, merged } from './geo.js';
import { mats, canvas, tex, std } from './mats.js';
import { LOT, STREET } from './spec.js';

export const SUN_DIR = new THREE.Vector3(-0.52, 0.72, 0.46).normalize();

// ---- sky ---------------------------------------------------------------------

function skyTexture() {
  const W = 2048;
  const H = 1024;
  const c = canvas(W);
  c.height = H;
  const ctx = c.getContext('2d');
  // upper half: zenith to horizon. lower half: what the ground reflects.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#2f6fc0');
  g.addColorStop(0.22, '#4b8fd6');
  g.addColorStop(0.4, '#8dbde8');
  g.addColorStop(0.49, '#cfe2f1');
  g.addColorStop(0.5, '#d9e6ee');
  g.addColorStop(0.51, '#8a8f78');
  g.addColorStop(1.0, '#5f6a48');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // clouds: soft puffs gathered into clumps, wrapping horizontally
  const r = rng(77);
  for (let k = 0; k < 26; k++) {
    const cx = r() * W;
    const cy = H * (0.2 + r() * 0.24);
    const size = 40 + r() * 80;
    const stretch = 1.8 + r() * 1.6;
    for (let i = 0; i < 34; i++) {
      const px = cx + (r() - 0.5) * size * stretch * 2.2;
      const py = cy + (r() - 0.5) * size * 0.5 - Math.abs(px - cx) * 0.03;
      const pr = size * (0.25 + r() * 0.45);
      for (const dx of [-W, 0, W]) {
        const gr = ctx.createRadialGradient(px + dx, py, 0, px + dx, py, pr);
        gr.addColorStop(0, 'rgba(255,255,255,0.5)');
        gr.addColorStop(0.5, 'rgba(255,255,255,0.22)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(px + dx - pr, py - pr, pr * 2, pr * 2);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- facades -------------------------------------------------------------------

/** A facade texture for one storey bay grid: plaster with windows, shutters and AC units. */
function facadeTexture(seed, { wall, cols = 4, rows = 4, balcony = false, trim = '#d9d5cb' }) {
  const S = 512;
  const c = canvas(S);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, S, S);
  // weathering
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 240 : 0},${0.015 + r() * 0.02})`;
    ctx.fillRect(r() * S, r() * S, 4 + r() * 60, 2 + r() * 30);
  }
  const cw = S / cols;
  const rh = S / rows;
  for (let j = 0; j < rows; j++) {
    // floor line
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(0, j * rh, S, 3);
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const y = j * rh;
      const ww = cw * (0.42 + r() * 0.08);
      const wh = rh * 0.44;
      const wx = x + (cw - ww) / 2;
      const wy = y + rh * 0.24;
      if (balcony && i % 2 === 0) {
        // a balcony: dark recess, slab and railing
        ctx.fillStyle = '#39424a';
        ctx.fillRect(x + cw * 0.08, y + rh * 0.2, cw * 0.84, rh * 0.62);
        ctx.fillStyle = '#6f8ea0';
        ctx.fillRect(x + cw * 0.18, y + rh * 0.26, cw * 0.4, rh * 0.5);
        ctx.fillStyle = trim;
        ctx.fillRect(x + cw * 0.04, y + rh * 0.8, cw * 0.92, rh * 0.06);
        ctx.fillStyle = 'rgba(235,235,230,0.85)';
        ctx.fillRect(x + cw * 0.06, y + rh * 0.56, cw * 0.88, rh * 0.25);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (let k = 0; k < 9; k++) ctx.fillRect(x + cw * (0.08 + k * 0.1), y + rh * 0.58, 1.5, rh * 0.22);
        continue;
      }
      ctx.fillStyle = trim;
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 10);
      const shut = r();
      ctx.fillStyle = shut > 0.7 ? '#cfcabd' : '#2d3d49';
      ctx.fillRect(wx, wy, ww, wh);
      if (shut > 0.7) {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let k = 0; k < 12; k++) ctx.fillRect(wx, wy + (k * wh) / 12, ww, 1.5);
      } else {
        const gg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        gg.addColorStop(0, 'rgba(150,190,215,0.55)');
        gg.addColorStop(1, 'rgba(40,60,75,0.2)');
        ctx.fillStyle = gg;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = trim;
        ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
        if (shut < 0.25) {
          ctx.fillStyle = '#cfcabd';
          ctx.fillRect(wx, wy, ww, wh * (0.2 + r() * 0.3));
        }
      }
      if (r() > 0.55) {
        // an air-conditioner condenser under the window
        ctx.fillStyle = '#e4e4e0';
        ctx.fillRect(wx + ww * 0.55, wy + wh + 14, cw * 0.2, rh * 0.12);
        ctx.fillStyle = '#9a9a96';
        ctx.fillRect(wx + ww * 0.58, wy + wh + 17, cw * 0.1, rh * 0.08);
      }
    }
  }
  return c;
}

const WALLS = ['#e6dfd0', '#d8cdb8', '#e9e4da', '#cfc4ae', '#dcd6ca', '#e3d2b6', '#c9c2b4'];

function facadeMats(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const c = facadeTexture(300 + i * 13, { wall: WALLS[i % WALLS.length], balcony: i % 2 === 0 });
    // one texture tile covers 4 bays x 4 storeys: 14 m x 12 m
    out.push(std({ map: tex(c, [14, 12]), roughness: 0.92 }));
  }
  return out;
}

/** A plain apartment block: w along x, d along z, `floors` storeys of 3 m. */
function building(M, fm, { x, z, w, d, floors, ry = 0, seed = 1, boilers = true }) {
  const g = new THREE.Group();
  const h = floors * 3;
  const r = rng(seed);
  const body = new BoxBatch().add(0, h / 2, 0, w, h, d).mesh(fm);
  g.add(body);
  const roof = new BoxBatch();
  // parapet
  const t = 0.2;
  roof.add(0, h + 0.45, d / 2 - t / 2, w, 0.9, t);
  roof.add(0, h + 0.45, -d / 2 + t / 2, w, 0.9, t);
  roof.add(w / 2 - t / 2, h + 0.45, 0, t, 0.9, d);
  roof.add(-w / 2 + t / 2, h + 0.45, 0, t, 0.9, d);
  // stair bulkhead
  roof.add(w * 0.1, h + 1.3, -d * 0.1, 3.4, 2.6, 4.2);
  g.add(roof.mesh(M.plaster));
  g.add(slabTop(-w / 2 + t, -d / 2 + t, w / 2 - t, d / 2 - t, h + 0.02, M.gravel));
  if (boilers) {
    const n = Math.max(2, Math.floor(w / 4));
    const tank = new BoxBatch();
    const panel = new BoxBatch();
    for (let i = 0; i < n; i++) {
      const bx = -w / 2 + 2 + i * ((w - 4) / Math.max(1, n - 1)) + (r() - 0.5) * 0.6;
      const bz = d * 0.22 + (r() - 0.5);
      tank.add(bx, h + 1.25, bz - 0.9, 0.55, 1.3, 0.55);
      const m = new THREE.Matrix4().makeRotationX(-0.6).setPosition(bx, h + 0.75, bz + 0.25);
      panel.add(0, 0, 0, 1.0, 0.06, 1.9, 0, m);
    }
    g.add(tank.mesh(M.white));
    g.add(panel.mesh(M.glassDark));
  }
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

// ---- trees ---------------------------------------------------------------------

function blobGeometry(seed, detail = 2) {
  const g = new THREE.SphereGeometry(1, 8 * detail, 6 * detail);
  const r = rng(seed);
  const lobes = Array.from({ length: 12 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.35, r() - 0.5).normalize(), 0.16 + r() * 0.3]);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 0.74;
    let bump = 0;
    for (const [dir, am] of lobes) {
      const d = Math.max(0, v.dot(dir)) ** 4;
      k += am * d;
      bump += d;
    }
    // light on the lobes and on top, dark in the hollows and underneath
    const shade = 0.5 + 0.28 * (v.y + 1) + 0.3 * Math.min(1, bump) + (r() - 0.5) * 0.14;
    col[i * 3] = shade * (0.95 + r() * 0.1);
    col[i * 3 + 1] = shade;
    col[i * 3 + 2] = shade * 0.9;
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

let blobs = null;

/** A tree. kind: 'round', 'cypress', 'olive' or 'bush'. Origin at the foot. */
export function tree(kind = 'round', s = 1, seed = 1) {
  const M = mats();
  if (!blobs) blobs = [blobGeometry(1), blobGeometry(2), blobGeometry(3)];
  const r = rng(seed * 31 + 7);
  const g = new THREE.Group();
  const leaf = kind === 'olive' ? M.leafOlive : kind === 'cypress' ? M.leafDark : M.leaf;
  const add = (x, y, z, sx, sy, sz) => {
    const m = mesh(blobs[Math.floor(r() * 3)], leaf, { pos: [x, y, z] });
    m.scale.set(sx, sy, sz);
    m.rotation.y = r() * 6.28;
    g.add(m);
  };
  if (kind === 'cypress') {
    g.add(cyl(0.12, 1.2, M.bark, { seg: 8, pos: [0, 0.6, 0] }));
    add(0, 4.4, 0, 0.95, 4.2, 0.95);
    add(0, 2.2, 0, 1.05, 1.8, 1.05);
  } else if (kind === 'bush') {
    add(0, 0.38, 0, 0.9, 0.5, 0.9);
    add(0.55, 0.3, 0.25, 0.6, 0.38, 0.6);
    add(-0.4, 0.28, -0.35, 0.55, 0.34, 0.5);
  } else {
    const th = kind === 'olive' ? 1.6 : 2.6;
    g.add(cyl(0.2, th, M.bark, { seg: 8, r2: 0.13, pos: [0, th / 2, 0] }));
    const R = kind === 'olive' ? 1.7 : 2.3;
    add(0, th + R * 0.62, 0, R * 0.95, R * 0.78, R * 0.95);
    const n = 5 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + r();
      const q = R * (0.5 + r() * 0.25);
      add(Math.cos(a) * q, th + R * (0.45 + r() * 0.5), Math.sin(a) * q, R * (0.5 + r() * 0.2), R * (0.42 + r() * 0.15), R * (0.5 + r() * 0.2));
    }
    add(0.1, th + R * 1.12, -0.1, R * 0.6, R * 0.45, R * 0.6);
  }
  g.scale.setScalar(s);
  g.rotation.y = r() * 6.28;
  return g;
}

// ---- cars ----------------------------------------------------------------------

const paints = new Map();

export function car(colour = 0xb9bcc0) {
  const M = mats();
  if (!paints.has(colour)) paints.set(colour, std({ color: colour, roughness: 0.3, metalness: 0.5 }));
  const paint = paints.get(colour);
  const g = new THREE.Group();
  g.add(rbox(4.2, 0.7, 1.75, 0.18, paint, { pos: [0, 0.62, 0] }));
  g.add(rbox(2.3, 0.62, 1.6, 0.22, M.glassDark, { pos: [-0.15, 1.2, 0] }));
  g.add(rbox(2.1, 0.08, 1.5, 0.03, paint, { pos: [-0.15, 1.5, 0] }));
  const w = new BoxBatch();
  for (const [x, z] of [[1.35, 0.86], [1.35, -0.86], [-1.3, 0.86], [-1.3, -0.86]]) {
    g.add(cyl(0.33, 0.22, M.rubber, { axis: 'z', seg: 14, pos: [x, 0.33, z] }));
    w.add(x, 0.33, z, 0.3, 0.3, 0.24);
  }
  g.add(w.mesh(M.grey));
  return g;
}

// ---- the whole environment -----------------------------------------------------

export function buildEnv(scene, renderer) {
  const M = mats();
  const env = new THREE.Group();
  env.name = 'env';
  scene.add(env);

  // sky, fog, image-based light
  const sky = skyTexture();
  scene.background = sky;
  scene.backgroundIntensity = 1.0;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(sky).texture;
  scene.environmentIntensity = 0.55;
  pm.dispose();
  scene.fog = new THREE.Fog(0xd3e2ec, 120, 560);

  // sun
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.3);
  sun.position.copy(SUN_DIR).multiplyScalar(140);
  sun.target.position.set(2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  sc.left = -62;
  sc.right = 62;
  sc.top = 52;
  sc.bottom = -52;
  sc.near = 20;
  sc.far = 320;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbcd6f2, 0x77705a, 0.75);
  scene.add(hemi);

  // far ground with a hole for the lot
  const far = 700;
  env.add(
    flat(
      [[-far, -far], [far, -far], [far, far], [-far, far]],
      -0.02,
      M.yard,
      { holes: [[[LOT.x0, LOT.z0], [LOT.x1, LOT.z0], [LOT.x1, LOT.z1], [LOT.x0, LOT.z1]]] },
    ),
  );

  // the street
  const S = STREET;
  env.add(slabTop(S.x0, S.road0, S.x1, S.road1, 0.0, M.asphalt));
  // sidewalks: slightly raised, with curbs
  const walk = new BoxBatch();
  walk.span(S.x0, -0.1, S.walk0, S.x1, 0.14, S.road0 - 0.18);
  walk.span(S.x0, -0.1, S.road1 + 0.18, S.x1, 0.14, S.walk1);
  env.add(walk.mesh(M.pavers));
  const curb = new BoxBatch();
  curb.span(S.x0, -0.1, S.road0 - 0.18, S.x1, 0.16, S.road0);
  curb.span(S.x0, -0.1, S.road1, S.x1, 0.16, S.road1 + 0.18);
  env.add(curb.mesh(M.curb));
  // lane marks
  const marks = new BoxBatch();
  const zc = (S.road0 + S.road1) / 2;
  for (let x = S.x0 + 2; x < S.x1; x += 9) marks.add(x, 0.012, zc, 3.2, 0.01, 0.14);
  env.add(marks.mesh(M.paintWhite, { cast: false }));
  // side streets that close the block left and right
  for (const x of [-52, 60]) {
    env.add(slabTop(x - 4, -150, x + 4, S.walk0, 0.0, M.asphalt));
  }

  // neighbours
  const fm = facadeMats(6);
  const blocks = [
    // left and right of the lot
    { x: -29, z: -1, w: 18, d: 14, floors: 4, seed: 1 },
    { x: 37.5, z: -1.5, w: 16, d: 14, floors: 3, seed: 2 },
    // behind
    { x: -22, z: -30, w: 20, d: 13, floors: 5, seed: 3 },
    { x: 6, z: -31, w: 18, d: 13, floors: 4, seed: 4 },
    { x: 33, z: -30, w: 17, d: 13, floors: 6, seed: 5 },
    // further rows
    { x: -78, z: -2, w: 20, d: 14, floors: 5, seed: 6 },
    { x: 82, z: -2, w: 22, d: 14, floors: 4, seed: 7 },
    { x: -75, z: -31, w: 19, d: 13, floors: 4, seed: 8 },
    { x: 80, z: -31, w: 20, d: 13, floors: 5, seed: 9 },
  ];
  const r = rng(5);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 9; j++) {
      const x = -150 + j * 37 + (r() - 0.5) * 6;
      const z = -62 - i * 34 + (r() - 0.5) * 5;
      blocks.push({ x, z, w: 16 + r() * 8, d: 12 + r() * 3, floors: 3 + Math.floor(r() * 6), seed: 20 + i * 9 + j, boilers: i < 2 });
    }
  }
  // across the street, lower houses set back behind a park strip
  for (let j = 0; j < 9; j++) {
    blocks.push({ x: -150 + j * 37 + (r() - 0.5) * 8, z: 78 + (r() - 0.5) * 6, w: 15 + r() * 6, d: 12, floors: 2 + Math.floor(r() * 3), seed: 70 + j, boilers: false });
  }
  const town = new THREE.Group();
  blocks.forEach((b, i) => town.add(building(M, fm[i % fm.length], b)));
  env.add(merged(town));

  // trees: street trees, yards, the park across the street
  const kinds = ['round', 'round', 'olive', 'cypress'];
  const trees = new THREE.Group();
  const put = (kind, x, z, s, seed) => {
    const t = tree(kind, s, seed);
    t.position.set(x, 0, z);
    trees.add(t);
  };
  for (let i = 0, x = -160; x < 165; x += 12.5, i++) {
    if (x > LOT.x0 - 2 && x < 52) continue; // none in front of the lot and of the house to its right: the view of the gate
    put('round', x + (r() - 0.5) * 2, S.walk0 + 1.0, 0.8 + r() * 0.25, 100 + i);
  }
  // across the street the view of the lot is kept open
  const open = (x) => x > -34 && x < 44;
  for (let i = 0, x = -160; x < 165; x += 10, i++) {
    if (open(x)) continue;
    put(kinds[i % 3], x + (r() - 0.5) * 3, S.walk1 + 2.5 + r() * 2, 0.8 + r() * 0.4, 200 + i);
  }
  for (let i = 0; i < 70; i++) {
    const x = -165 + r() * 330;
    const z = S.walk1 + 8 + r() * 44;
    if (open(x)) {
      put('bush', x, z, 0.8 + r() * 0.8, 300 + i);
      continue;
    }
    put(kinds[Math.floor(r() * 4)], x, z, 0.8 + r() * 0.7, 300 + i);
  }
  // yards of the neighbours
  const yard = [
    [-18.5, 9, 'cypress'], [-18.8, 5, 'cypress'], [-19, -10.5, 'round'], [-39, 8, 'olive'], [-40, -9, 'round'],
    [47.5, 6, 'round'], [47, -9, 'cypress'], [27, -11.5, 'cypress'],
    [-34, -19.5, 'round'], [-8, -20, 'olive'], [19, -20, 'round'], [45, -20.5, 'cypress'], [-48, -19, 'cypress'],
    [-6, -17.5, 'cypress'], [10, -17, 'round'], [-27, -16.5, 'olive'],
  ];
  yard.forEach(([x, z, k], i) => put(k, x, z, 0.85 + r() * 0.4, 400 + i));
  for (let i = 0; i < 120; i++) {
    const x = -170 + r() * 340;
    const z = -48 - r() * 150;
    put(kinds[Math.floor(r() * 4)], x, z, 0.9 + r() * 0.8, 500 + i);
  }
  env.add(merged(trees));

  // low walls around the neighbours' yards along the lot lines
  const wall = new BoxBatch();
  wall.span(LOT.x0 - 0.2, 0, LOT.z0, LOT.x0, 1.1, LOT.z1);
  wall.span(LOT.x1, 0, LOT.z0, LOT.x1 + 0.2, 1.1, LOT.z1);
  wall.span(LOT.x0 - 0.2, 0, LOT.z0 - 0.2, LOT.x1 + 0.2, 1.1, LOT.z0);
  wall.span(-44, 0, S.walk0 - 0.2, LOT.x0 - 0.2, 0.9, S.walk0);
  wall.span(LOT.x1 + 0.2, 0, S.walk0 - 0.2, 52, 0.9, S.walk0);
  env.add(wall.mesh(M.stone));

  // parked cars and lamp posts
  const colours = [0xb9bcc0, 0x2c3e55, 0xe8e8e6, 0x7c1f1f, 0x4a4d52, 0xc9c2ae, 0x1c1d20, 0x3b6a8a];
  let k = 0;
  const cars = new THREE.Group();
  for (let x = -150; x < 150; x += 6.2) {
    if (r() < 0.42) continue;
    if (x > 2 && x < 34) continue; // kept clear for the site traffic
    const c = car(colours[k++ % colours.length]);
    c.position.set(x, 0, S.road1 - 1.15);
    c.rotation.y = Math.PI;
    cars.add(c);
  }
  for (let x = -140; x < 150; x += 6.2) {
    if (r() < 0.5) continue;
    if (x > -22 && x < 40) continue;
    const c = car(colours[k++ % colours.length]);
    c.position.set(x, 0, S.road0 + 1.15);
    cars.add(c);
  }
  env.add(merged(cars));
  const poles = new BoxBatch();
  const heads = new BoxBatch();
  for (let x = -150; x <= 150; x += 30) {
    poles.add(x, 3.6, S.road1 + 0.9, 0.14, 7.2, 0.14);
    poles.add(x, 7.15, S.road1 - 0.1, 0.1, 0.1, 2.0);
    heads.add(x, 7.08, S.road1 - 1.0, 0.3, 0.1, 0.7);
  }
  env.add(poles.mesh(M.galv), heads.mesh(M.greyDark));

  // far hills
  const hills = new THREE.Group();
  const hillMat = std({ color: 0x8fa38a, roughness: 1 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r() * 0.3;
    const R = 420 + r() * 120;
    const m = mesh(new THREE.SphereGeometry(1, 18, 8, 0, 6.283, 0, Math.PI / 2), hillMat, { cast: false, receive: false });
    m.scale.set(120 + r() * 120, 22 + r() * 34, 90 + r() * 90);
    m.position.set(Math.cos(a) * R, -2, Math.sin(a) * R);
    hills.add(m);
  }
  env.add(hills);

  return { env, sun, hemi };
}
