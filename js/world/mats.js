// Materials. Every texture is drawn on a canvas at load, from seeded noise,
// so the film ships no image files and looks the same on every run.

import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';

// ---- noise -----------------------------------------------------------------

function valueNoise(size, cells, rand) {
  // tileable value noise: a cells x cells lattice, smooth interpolation
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = rand();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    const sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const sx = tx * tx * (3 - 2 * tx);
      const a = lat[(y0 % cells) * cells + (x0 % cells)];
      const b = lat[(y0 % cells) * cells + ((x0 + 1) % cells)];
      const c = lat[((y0 + 1) % cells) * cells + (x0 % cells)];
      const d = lat[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
      out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}

/** Fractal noise in 0..1, tileable. */
function fbm(size, seed, base = 4, octaves = 5, gain = 0.5) {
  const rand = rng(seed);
  const out = new Float32Array(size * size);
  let amp = 1;
  let sum = 0;
  let cells = base;
  for (let o = 0; o < octaves && cells <= size; o++) {
    const n = valueNoise(size, cells, rand);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp;
    amp *= gain;
    cells *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

function hex(c) {
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}

function canvas(size) {
  const c = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

/**
 * A canvas filled by blending a list of colours along fractal noise, with fine
 * grain on top. `stops` are hex colours from dark to light.
 */
function noiseCanvas(size, seed, stops, { base = 4, octaves = 6, grain = 0.06, contrast = 1 } = {}) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const n = fbm(size, seed, base, octaves);
  const rand = rng(seed * 7 + 3);
  const cols = stops.map(hex);
  for (let i = 0; i < n.length; i++) {
    let v = (n[i] - 0.5) * contrast * 1.9 + 0.5;
    v = v < 0 ? 0 : v > 1 ? 1 : v;
    const f = v * (cols.length - 1);
    const k = Math.min(cols.length - 2, Math.floor(f));
    const t = f - k;
    const g = 1 + (rand() - 0.5) * 2 * grain;
    img.data[i * 4] = (cols[k][0] + (cols[k + 1][0] - cols[k][0]) * t) * g;
    img.data[i * 4 + 1] = (cols[k][1] + (cols[k + 1][1] - cols[k][1]) * t) * g;
    img.data[i * 4 + 2] = (cols[k][2] + (cols[k + 1][2] - cols[k][2]) * t) * g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function tex(c, metres, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const [mx, my] = Array.isArray(metres) ? metres : [metres, metres];
  t.repeat.set(1 / mx, 1 / my);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** Scatter small blots over a canvas, wrapping at the edges. */
function speckle(c, seed, count, colours, rMin, rMax, alpha = 1) {
  const ctx = c.getContext('2d');
  const r = rng(seed);
  const s = c.width;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = r() * s;
    const y = r() * s;
    const rad = rMin + r() * (rMax - rMin);
    ctx.fillStyle = colours[Math.floor(r() * colours.length)];
    for (const dx of [-s, 0, s]) {
      for (const dy of [-s, 0, s]) {
        if (x + dx + rad < 0 || x + dx - rad > s || y + dy + rad < 0 || y + dy - rad > s) continue;
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, rad, rad * (0.6 + r() * 0.6), r() * 3.14, 0, 6.283);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** A grid of units (bricks, tiles) with joints; returns colour and bump canvases. */
function masonry(size, seed, { cols, rows, bond = 0.5, joint = 3, face, jointColour, vary = 0.08, grainSeed = 5 }) {
  const c = canvas(size);
  const b = canvas(size);
  const ctx = c.getContext('2d');
  const bx = b.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = jointColour;
  ctx.fillRect(0, 0, size, size);
  bx.fillStyle = '#404040';
  bx.fillRect(0, 0, size, size);
  const w = size / cols;
  const h = size / rows;
  const [fr, fg, fb] = hex(face);
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * bond * w;
    for (let i = -1; i < cols; i++) {
      const k = 1 + (r() - 0.5) * 2 * vary;
      const warm = (r() - 0.5) * vary * 60;
      ctx.fillStyle = `rgb(${fr * k + warm},${fg * k + warm * 0.5},${fb * k - warm})`;
      bx.fillStyle = `rgb(${200 + r() * 40},${200 + r() * 40},${200 + r() * 40})`;
      for (const xx of [i * w + off, i * w + off + size]) {
        ctx.fillRect(xx + joint / 2, j * h + joint / 2, w - joint, h - joint);
        bx.fillRect(xx + joint / 2, j * h + joint / 2, w - joint, h - joint);
      }
    }
  }
  // grain over the faces
  const n = fbm(size, grainSeed, 16, 4);
  const img = ctx.getImageData(0, 0, size, size);
  const r2 = rng(seed + 11);
  for (let i = 0; i < n.length; i++) {
    const g = 0.9 + n[i] * 0.2 + (r2() - 0.5) * 0.06;
    img.data[i * 4] *= g;
    img.data[i * 4 + 1] *= g;
    img.data[i * 4 + 2] *= g;
  }
  ctx.putImageData(img, 0, 0);
  return [c, b];
}

// ---- the palette -------------------------------------------------------------

function std(o) {
  return new THREE.MeshStandardMaterial(o);
}

function build() {
  const M = {};
  const T = {};

  // ground covers
  T.grass = tex(noiseCanvas(512, 11, [0x3a5524, 0x4f6f2c, 0x668636, 0x7f9944], { base: 3, grain: 0.16, contrast: 1.1 }), 9);
  speckle(T.grass.image, 12, 2600, ['#40622a', '#6f9038', '#8aa549', '#34501f'], 0.6, 2.2, 0.5);
  // open ground of a town in a dry country: thin grass over pale earth
  T.yard = tex(noiseCanvas(512, 13, [0x5f6f33, 0x7c8742, 0x9c9a5c, 0xb3a873, 0x74843c], { base: 3, grain: 0.14, contrast: 1.25 }), 26);
  speckle(T.yard.image, 14, 2400, ['#566a2c', '#a9a468', '#c4b98a', '#6f7f3a', '#8d8a52'], 0.5, 2.4, 0.45);
  T.wild = tex(noiseCanvas(512, 21, [0x5d6b2c, 0x7d8a3a, 0xa39a52, 0xb9a865, 0x6f8a35], { base: 4, grain: 0.2, contrast: 1.3 }), 11);
  speckle(T.wild.image, 22, 1900, ['#4f6a26', '#8a9440', '#c2b06a', '#6b5a36', '#3f5a22'], 0.8, 3.2, 0.6);
  T.soil = tex(noiseCanvas(512, 31, [0x5a3d26, 0x73502f, 0x8a6238, 0x9a7043], { base: 4, grain: 0.14, contrast: 1.15 }), 8);
  speckle(T.soil.image, 32, 1500, ['#4a3220', '#a07a4c', '#6a4a2c', '#b89466'], 0.5, 2.0, 0.5);
  T.soilDeep = tex(noiseCanvas(512, 41, [0x4b3423, 0x62452b, 0x7a5733, 0x86603a], { base: 5, grain: 0.14, contrast: 1.2 }), 7);
  speckle(T.soilDeep.image, 42, 1200, ['#3c2a1b', '#8f6c44', '#b0a38f'], 0.5, 2.4, 0.5);
  T.gravel = tex(noiseCanvas(512, 51, [0x77736b, 0x8f8b82, 0xa7a297, 0xbcb7aa], { base: 24, octaves: 4, grain: 0.22, contrast: 1.6 }), 4);
  speckle(T.gravel.image, 52, 2600, ['#6c685f', '#c9c4b6', '#96918a', '#55524c'], 1, 3, 0.7);
  T.sand = tex(noiseCanvas(256, 61, [0xc9ae7c, 0xd8bf8e, 0xe2cc9f], { base: 6, grain: 0.1 }), 5);

  M.grass = std({ map: T.grass, roughness: 1 });
  M.yard = std({ map: T.yard, roughness: 1 });
  M.wild = std({ map: T.wild, roughness: 1 });
  M.soil = std({ map: T.soil, roughness: 1 });
  M.soilDeep = std({ map: T.soilDeep, roughness: 1 });
  M.gravel = std({ map: T.gravel, roughness: 1 });
  M.sand = std({ map: T.sand, roughness: 1 });

  // street
  T.asphalt = tex(noiseCanvas(512, 71, [0x2c2d30, 0x38393c, 0x444548], { base: 8, grain: 0.2, contrast: 0.9 }), 6);
  speckle(T.asphalt.image, 72, 2200, ['#55565a', '#242528', '#6a6a6c'], 0.4, 1.2, 0.5);
  M.asphalt = std({ map: T.asphalt, roughness: 0.95 });
  {
    const [c, b] = masonry(512, 81, { cols: 8, rows: 16, joint: 3, face: 0xb7b2a8, jointColour: '#77736b', vary: 0.07 });
    T.pavers = tex(c, 1.6);
    T.paversB = tex(b, 1.6, { srgb: false });
    M.pavers = std({ map: T.pavers, bumpMap: T.paversB, bumpScale: 1.2, roughness: 0.95 });
    const [c2, b2] = masonry(512, 82, { cols: 8, rows: 16, joint: 3, face: 0xb9806a, jointColour: '#7d6a5e', vary: 0.1 });
    M.paversRed = std({ map: tex(c2, 1.6), bumpMap: tex(b2, 1.6, { srgb: false }), bumpScale: 1.2, roughness: 0.95 });
  }
  M.curb = std({ color: 0xa9a59c, roughness: 0.9 });
  M.paintWhite = std({ color: 0xe9e9e4, roughness: 0.8 });
  M.paintRed = std({ color: 0xc23b30, roughness: 0.8 });

  // concrete
  T.concrete = tex(noiseCanvas(512, 91, [0x8f8f8a, 0xa3a39d, 0xb4b4ad, 0xc0c0b8], { base: 3, grain: 0.07, contrast: 0.9 }), 3);
  speckle(T.concrete.image, 92, 500, ['#85857f', '#c9c9c2'], 0.4, 1.4, 0.35);
  M.concrete = std({ map: T.concrete, roughness: 0.92 });
  T.concreteWet = tex(noiseCanvas(256, 93, [0x6f706c, 0x7c7d78, 0x888983], { base: 5, grain: 0.05, contrast: 0.7 }), 3);
  M.concreteWet = std({ map: T.concreteWet, roughness: 0.35 });
  M.leanConcrete = std({ map: T.concrete, color: 0xd6d2c6, roughness: 0.95 });

  // blocks: 40 x 20 cm, half bond. The texture covers 1.6 m x 1.6 m (4 x 8 blocks).
  {
    const [c, b] = masonry(512, 101, { cols: 4, rows: 8, joint: 5, face: 0xa5a6a1, jointColour: '#74746f', vary: 0.07 });
    speckle(c, 102, 2600, ['#8e8f8a', '#b9bab4', '#7b7c77'], 0.5, 1.6, 0.4);
    T.block = tex(c, 1.6);
    T.blockB = tex(b, 1.6, { srgb: false });
    M.block = std({ map: T.block, bumpMap: T.blockB, bumpScale: 1.5, roughness: 0.95 });
  }

  // finishes
  T.plaster = tex(noiseCanvas(256, 111, [0xe4e0d6, 0xece8df, 0xf2efe7], { base: 6, grain: 0.035, contrast: 0.8 }), 4);
  M.plaster = std({ map: T.plaster, roughness: 0.95 });
  M.plasterGrey = std({ map: T.plaster, color: 0xb9b6ad, roughness: 0.97 });
  {
    const [c, b] = masonry(512, 121, { cols: 4, rows: 8, joint: 3, face: 0xd9c39b, jointColour: '#a9997a', vary: 0.09 });
    T.stone = tex(c, 2.4);
    T.stoneB = tex(b, 2.4, { srgb: false });
    M.stone = std({ map: T.stone, bumpMap: T.stoneB, bumpScale: 1.0, roughness: 0.9 });
  }
  {
    const [c, b] = masonry(256, 131, { cols: 4, rows: 4, bond: 0, joint: 2, face: 0xd8d2c4, jointColour: '#a8a294', vary: 0.03 });
    M.tile = std({ map: tex(c, 2.4), bumpMap: tex(b, 2.4, { srgb: false }), bumpScale: 0.3, roughness: 0.35 });
  }
  M.bitumen = std({ color: 0x1b1b1d, roughness: 0.55 });

  // wood and formwork
  {
    const c = noiseCanvas(256, 141, [0xb98a4e, 0xcda05f, 0xdcb373], { base: 3, grain: 0.05 });
    const ctx = c.getContext('2d');
    const r = rng(142);
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = r() > 0.5 ? '#8a6232' : '#e6c58a';
      ctx.fillRect(0, r() * 256, 256, 0.6 + r() * 1.6);
    }
    ctx.globalAlpha = 1;
    T.wood = tex(c, 1.2);
    M.wood = std({ map: T.wood, roughness: 0.85 });
    M.plywood = std({ map: T.wood, color: 0xe2c98f, roughness: 0.8 });
    M.formFace = std({ map: T.wood, color: 0xd3a04a, roughness: 0.6 });
  }
  M.formSteel = std({ color: 0xc9772b, roughness: 0.55, metalness: 0.3 });

  // metals and paints
  M.steel = std({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.85 });
  M.steelDark = std({ color: 0x4a4e53, roughness: 0.5, metalness: 0.8 });
  M.bladeSteel = std({ color: 0x8f9499, roughness: 0.38, metalness: 0.75 }); // a face the soil keeps polished
  M.galv = std({ color: 0xb9bfc4, roughness: 0.5, metalness: 0.7 });
  M.rebar = std({ color: 0x7a4a34, roughness: 0.7, metalness: 0.5 });
  M.rebarNew = std({ color: 0x5c5f66, roughness: 0.6, metalness: 0.6 });
  M.rubber = std({ color: 0x1c1c1e, roughness: 0.9 });
  M.black = std({ color: 0x151517, roughness: 0.6 });
  M.yellow = std({ color: 0xf2b417, roughness: 0.45, metalness: 0.15 });
  M.yellowDark = std({ color: 0xc98f10, roughness: 0.5, metalness: 0.15 });
  M.orange = std({ color: 0xe5701e, roughness: 0.45, metalness: 0.15 });
  M.red = std({ color: 0xc8372d, roughness: 0.45, metalness: 0.15 });
  M.blue = std({ color: 0x2f62b5, roughness: 0.45, metalness: 0.15 });
  M.green = std({ color: 0x3f8a4a, roughness: 0.5, metalness: 0.1 });
  M.white = std({ color: 0xf1f1ee, roughness: 0.5, metalness: 0.05 });
  M.grey = std({ color: 0x8b8f94, roughness: 0.6, metalness: 0.2 });
  M.greyDark = std({ color: 0x4b4f55, roughness: 0.6, metalness: 0.3 });
  M.chrome = std({ color: 0xd9dde0, roughness: 0.15, metalness: 1 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x9fc3d6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45, envMapIntensity: 1.6 });
  M.glassDark = std({ color: 0x1d2b33, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.8 });
  M.lamp = std({ color: 0xffffff, emissive: 0xffe6b0, emissiveIntensity: 0 });

  // sheet-metal site fence: vertical ribs
  {
    const c = canvas(128);
    const ctx = c.getContext('2d');
    for (let x = 0; x < 128; x++) {
      const s = 0.5 + 0.5 * Math.sin((x / 128) * Math.PI * 2 * 8);
      const v = 205 + s * 40;
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(x, 0, 1, 128);
    }
    const b = canvas(128);
    const bx = b.getContext('2d');
    for (let x = 0; x < 128; x++) {
      const v = 128 + 120 * Math.sin((x / 128) * Math.PI * 2 * 8);
      bx.fillStyle = `rgb(${v},${v},${v})`;
      bx.fillRect(x, 0, 1, 128);
    }
    M.fence = std({ map: tex(c, 1.6), bumpMap: tex(b, 1.6, { srgb: false }), bumpScale: 2, roughness: 0.5, metalness: 0.4 });
    M.fenceBlue = std({ map: M.fence.map, bumpMap: M.fence.bumpMap, bumpScale: 2, color: 0x4a7fc2, roughness: 0.5, metalness: 0.4 });
  }

  // foliage and bark
  M.leaf = std({ color: 0x5a8f34, vertexColors: true, roughness: 1 });
  M.leafDark = std({ color: 0x3f6a33, vertexColors: true, roughness: 1 });
  M.leafOlive = std({ color: 0x7f9463, vertexColors: true, roughness: 1 });
  M.bark = std({ color: 0x5b4532, roughness: 1 });

  // people
  M.skin = std({ color: 0xc99a7a, roughness: 0.8 });
  M.vest = std({ color: 0xf4d21f, roughness: 0.7, emissive: 0x554400, emissiveIntensity: 0.25 });
  M.vestOrange = std({ color: 0xf07a1a, roughness: 0.7 });
  M.jeans = std({ color: 0x33415c, roughness: 0.9 });
  M.helmet = std({ color: 0xf5f5f0, roughness: 0.35 });
  M.helmetYellow = std({ color: 0xf2c21a, roughness: 0.35 });

  M.T = T;
  return M;
}

let cached = null;

/** The shared materials. Built once, on first use. */
export function mats() {
  if (!cached) cached = build();
  return cached;
}

/** A private copy of a material, for fading or recolouring one object. */
export function own(mat, props = {}) {
  const m = mat.clone();
  Object.assign(m, props);
  return m;
}

export { noiseCanvas, tex, canvas, speckle, masonry, std };
