// The plan of a storey: where the block walls stand, and their openings.
// Two apartments, west and east of the core. The outer walls fill the gaps
// between the columns and the concrete walls; thin partitions divide each
// apartment into rooms. Everything is built with y = 0 at the storey's floor.

import { BoxBatch } from './geo.js';
import { B, COLUMNS, MAMAD, CORE, BALCONIES, SLAB_HOLES, ROOF } from './spec.js';
import { CLEAR, walls, wallBoxes, tile, bulkheadWalls } from './structure.js';

export const WALL = { ext: 0.2, int: 0.1, sill: 1.0, head: 2.2, door: 2.05 };

const win = (a0, a1) => ({ a0, a1, y0: WALL.sill, y1: WALL.head, kind: 'window' });
const door = (a0, a1) => ({ a0, a1, y0: 0, y1: WALL.door, kind: 'door' });
const wide = (a0, a1) => ({ a0, a1, y0: 0, y1: WALL.head, kind: 'balcony' });

/** What the block walls go around: columns and concrete walls, as [x0, x1, z0, z1]. */
function solids() {
  return [
    ...COLUMNS.map(([x, z, sx, sz]) => [x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2]),
    ...MAMAD.boxes.map((m) => [m.x0, m.x1, m.z0, m.z1]),
    [CORE.x0, CORE.x1, CORE.z0, CORE.z1],
  ];
}

/** Cut a wall line [x0, x1, z0, z1] where solids stand in it: the pieces that are left. */
function pieces(r) {
  const [x0, x1, z0, z1] = r;
  const alongX = x1 - x0 > z1 - z0;
  let runs = [alongX ? [x0, x1] : [z0, z1]];
  for (const [a0, a1, b0, b1] of solids()) {
    if (alongX ? b1 <= z0 + 0.01 || b0 >= z1 - 0.01 : a1 <= x0 + 0.01 || a0 >= x1 - 0.01) continue;
    const [p, q] = alongX ? [a0, a1] : [b0, b1];
    runs = runs.flatMap(([s, e]) => (q <= s || p >= e ? [[s, e]] : [[s, Math.min(e, p)], [Math.max(s, q), e]])).filter(([s, e]) => e - s > 0.05);
  }
  return runs.map(([s, e]) => (alongX ? [s, e, z0, z1] : [x0, x1, s, e]));
}

/**
 * The block walls of storey k: { r: [x0, x1, z0, z1], opens: [...], kind }.
 * kind is 'ext' (outer, 20 cm), 'party' (between apartments and the
 * corridor, 20 cm) or 'int' (partitions, 10 cm).
 */
export function blockWalls(k = 1) {
  const E = WALL.ext;
  const I = WALL.int;
  const out = [];
  const add = (kind, r, opens = []) => {
    const alongX = r[1] - r[0] > r[3] - r[2];
    for (const p of kind === 'int' ? [r] : pieces(r)) {
      const [s, e] = alongX ? [p[0], p[1]] : [p[2], p[3]];
      out.push({ kind, r: p, opens: opens.filter((o) => o.a0 > s && o.a1 < e) });
    }
  };
  // the outer walls
  add('ext', [B.x0, B.x1, B.z0, B.z0 + E], [win(-8.4, -6.6), win(-3.4, -1.6), win(1.6, 3.4), win(6.6, 8.4)]);
  add('ext', [B.x0, B.x0 + E, B.z0, B.z1], [win(-5.0, -3.4), win(3.4, 5.0)]);
  add('ext', [B.x1 - E, B.x1, B.z0, B.z1], [win(-5.0, -3.4), win(3.4, 5.0)]);
  const entrance = k === 0 ? [door(3.0, 4.6)] : [];
  add('ext', [B.x0, B.x1, B.z1 - E, B.z1], [wide(-8.9, -6.1), win(-4.4, -3.5), ...entrance, wide(6.1, 8.9)]);
  // between the apartments, and around the corridor in front of the lift
  add('party', [-0.1, 0.1, B.z0 + E, 0.6]);
  add('party', [CORE.x0, CORE.x1, 0.5, 0.7]);
  add('party', [CORE.x0, CORE.x0 + E, 0.7, CORE.z0], [door(0.95, 1.85)]);
  if (k === 0) {
    // on the ground storey a passage leads from the front door to the corridor
    add('party', [4.8, 5.0, 0.7, B.z1 - E], [door(0.95, 1.85)]);
    add('party', [CORE.x1, 4.8, 0.5, 0.7]);
  } else {
    add('party', [CORE.x1 - E, CORE.x1, 0.7, CORE.z0], [door(0.95, 1.85)]);
  }
  // partitions, the same in both apartments
  for (const s of [-1, 1]) {
    const X = (a, b) => (s < 0 ? [a, b] : [-b, -a]);
    const dX = (a, b) => (s < 0 ? door(a, b) : door(-b, -a));
    add('int', [...X(-5.05, -4.95), B.z0 + 0.3, -1.7]);
    add('int', [...X(-6.6, -5.05), -1.75, -1.65], [dX(-6.3, -5.5)]);
    add('int', [...X(-4.95, -0.1), -3.45, -3.35], [dX(-2.5, -1.7)]);
    add('int', [...X(-2.95, -2.85), -3.35, -1.7]);
    add('int', [...X(-4.95, -2.85), -1.75, -1.65], [dX(-4.7, -3.9)]);
  }
  return out;
}

/** The boxes of a wall around its openings: [x0, y0, z0, x1, y1, z1]. */
export function blockBoxes(w, h = CLEAR) {
  const [x0, x1, z0, z1] = w.r;
  const alongX = x1 - x0 > z1 - z0;
  const cut = (p, q, ya, yb) => (alongX ? [p, ya, z0, q, yb, z1] : [x0, ya, p, x1, yb, q]);
  const out = [];
  let s = alongX ? x0 : z0;
  const end = alongX ? x1 : z1;
  for (const o of [...w.opens].sort((a, b) => a.a0 - b.a0)) {
    if (o.a0 > s) out.push(cut(s, o.a0, 0, h));
    if (o.y0 > 0) out.push(cut(o.a0, o.a1, 0, o.y0));
    out.push(cut(o.a0, o.a1, o.y1, h));
    s = o.a1;
  }
  if (end > s) out.push(cut(s, end, 0, h));
  return out;
}

/** All the block walls of a kind in storey k, as one batch. */
export function blockBatch(k, kinds = ['ext', 'party', 'int']) {
  const b = new BoxBatch();
  for (const w of blockWalls(k)) {
    if (!kinds.includes(w.kind)) continue;
    for (const [x0, y0, z0, x1, y1, z1] of blockBoxes(w)) b.span(x0, y0, z0, x1, y1, z1);
  }
  return b;
}

/** Every opening of storey k in the outer walls, with where it is: { x, z, alongX, a0, a1, y0, y1, kind, out: [nx, nz] }. */
export function openings(k, kinds = ['ext']) {
  const out = [];
  for (const w of blockWalls(k)) {
    if (!kinds.includes(w.kind)) continue;
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    for (const o of w.opens) {
      const mid = (o.a0 + o.a1) / 2;
      const x = alongX ? mid : (x0 + x1) / 2;
      const z = alongX ? (z0 + z1) / 2 : mid;
      const n = alongX ? [0, z > 0 ? 1 : -1] : [x > 0 ? 1 : -1, 0];
      out.push({ ...o, x, z, alongX, t: alongX ? z1 - z0 : x1 - x0, out: n });
    }
  }
  return out;
}

// ---- finishes ------------------------------------------------------------------------------------

/**
 * Plaster on the inside: every wall and column of storey k as boxes a little
 * fatter than the wall, and cut at the outer face of the building, so that
 * the outside stays as it is.
 */
export function interiorSkin(k, e = 0.015) {
  const b = new BoxBatch();
  const cx = (v) => Math.min(B.x1 - 0.004, Math.max(B.x0 + 0.004, v));
  const cz = (v) => Math.min(B.z1 - 0.004, Math.max(B.z0 + 0.004, v));
  const put = ([x0, y0, z0, x1, y1, z1]) => {
    const top = y1 > CLEAR - 0.01 ? y1 - 0.004 : y1 + 0.003;
    const bot = y0 > 0.01 ? y0 - 0.003 : y0;
    b.span(cx(x0 - e), bot, cz(z0 - e), cx(x1 + e), top, cz(z1 + e));
  };
  for (const w of blockWalls(k)) blockBoxes(w).forEach(put);
  for (const w of walls()) wallBoxes(w).forEach(put);
  for (const [x, z, sx, sz] of COLUMNS) put([x - sx / 2, 0, z - sz / 2, x + sx / 2, CLEAR, z + sz / 2]);
  return b;
}

/** The floor of a storey as rectangles: inside the outer walls, the balconies too, less the holes. */
export function floorRects(k) {
  const E = WALL.ext;
  const rects = [[B.x0 + E, B.x1 - E, B.z0 + E, B.z1 - E], ...(k > 0 ? BALCONIES.map(([x0, x1, z0, z1]) => [x0 + 0.1, x1 - 0.1, z0 - E, z1 - 0.1]) : [])];
  return tile(rects, SLAB_HOLES);
}

/**
 * Windows and doors of storey k. Returns batches: `frame` (aluminium),
 * `glass`, `shutter`, `wood` (doors between rooms, standing ajar), `steel`
 * (the doors of the apartments and of the protected rooms, the lift doors).
 */
export function joinery(k) {
  const frame = new BoxBatch();
  const glass = new BoxBatch();
  const shutter = new BoxBatch();
  const wood = new BoxBatch();
  const steel = new BoxBatch();
  const F = 0.05;
  const one = (r, o, kind, out) => {
    const [x0, x1, z0, z1] = r;
    const alongX = x1 - x0 > z1 - z0;
    const c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2; // the middle of the wall's thickness
    const th = alongX ? z1 - z0 : x1 - x0;
    const w = o.a1 - o.a0;
    const h = o.y1 - o.y0;
    const mid = (o.a0 + o.a1) / 2;
    const box = (b, a, y, la, ly, lt, off = 0) => (alongX ? b.add(a, y, c + off, la, ly, lt) : b.add(c + off, y, a, lt, ly, la));
    if (kind === 'glazed') {
      box(frame, mid, o.y0 + F / 2, w, F, 0.08);
      box(frame, mid, o.y1 - F / 2, w, F, 0.08);
      const n = w > 2.2 ? 3 : 2;
      for (let i = 0; i <= n; i++) box(frame, o.a0 + F / 2 + ((w - F) * i) / n, o.y0 + h / 2, F, h, 0.08);
      box(glass, mid, o.y0 + h / 2, w - 0.04, h - 0.04, 0.02);
      // a roller shutter, a third of the way down, on the outer side
      if (out) box(shutter, mid, o.y1 - h * 0.17, w - 0.02, h * 0.34, 0.03, out * (th / 2 - 0.05));
    } else if (kind === 'closed') {
      box(steel, mid, o.y0 + h / 2, w, h, 0.05);
    } else {
      // a leaf standing ajar, hinged at a0
      const phi = 0.9;
      const leaf = w - 0.04;
      const b = kind === 'steel' ? steel : wood;
      if (alongX) b.add(o.a0 + (Math.cos(phi) * leaf) / 2, h / 2, c - (Math.sin(phi) * leaf) / 2, leaf, h - 0.02, 0.045, phi);
      else b.add(c + (Math.sin(phi) * leaf) / 2, h / 2, o.a0 + (Math.cos(phi) * leaf) / 2, leaf, h - 0.02, 0.045, -Math.PI / 2 + phi);
    }
  };
  for (const w of blockWalls(k)) {
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    const out = w.kind !== 'ext' ? 0 : alongX ? ((z0 + z1) / 2 > 0 ? 1 : -1) : (x0 + x1) / 2 > 0 ? 1 : -1;
    for (const o of w.opens) one(w.r, o, w.kind === 'ext' ? 'glazed' : w.kind === 'party' ? 'closed' : 'wood', o.kind === 'window' ? out : 0);
  }
  for (const w of walls()) {
    if (!w.open) continue;
    const kind = w.id.endsWith('Out') || w.id === 'stairFront' ? 'glazed' : w.id === 'liftDoor' ? 'closed' : 'steel';
    one(w.r, w.open, kind, 0);
  }
  return { frame, glass, shutter, wood, steel };
}

// ---- the outside ---------------------------------------------------------------------------------

/** Every opening on the outer faces of storey k, those in concrete walls too: { face: 'N' | 'S' | 'W' | 'E', a0, a1, y0, y1 }. S is the front. */
export function facadeOpenings(k) {
  const out = [];
  for (const o of openings(k)) out.push({ face: o.alongX ? (o.out[1] > 0 ? 'S' : 'N') : o.out[0] > 0 ? 'E' : 'W', a0: o.a0, a1: o.a1, y0: o.y0, y1: o.y1 });
  for (const w of walls()) {
    if (!w.open) continue;
    const [x0, x1, z0, z1] = w.r;
    const near = (a, b) => Math.abs(a - b) < 0.01;
    const face = x1 - x0 > z1 - z0 ? (near(z1, B.z1) ? 'S' : near(z0, B.z0) ? 'N' : null) : near(x0, B.x0) ? 'W' : near(x1, B.x1) ? 'E' : null;
    if (face) out.push({ face, ...w.open });
  }
  return out;
}

/**
 * A skin on the outer faces of storey k: e thick, from ya to yb above the
 * storey's floor, around the openings. `strip: [a0, a1]` keeps only that part
 * of the front. `reveal` lines the sides of the openings that far into the wall.
 */
export function facadeSkin(k, e, { ya = 0, yb = B.H, faces = 'NSWE', strip = null, reveal = 0 } = {}) {
  const b = new BoxBatch();
  const ops = facadeOpenings(k);
  for (const f of faces) {
    const alongX = f === 'N' || f === 'S';
    let [lo, hi] = alongX ? [B.x0 - e, B.x1 + e] : [B.z0, B.z1];
    if (strip) {
      if (f !== 'S') continue;
      [lo, hi] = strip;
    }
    const c = f === 'N' ? B.z0 : f === 'S' ? B.z1 : f === 'W' ? B.x0 : B.x1;
    const s = f === 'N' || f === 'W' ? -1 : 1;
    const box = (p, q, y0, y1, d0 = 0, d1 = e) => {
      if (q - p < 1e-3 || y1 - y0 < 1e-3) return;
      if (alongX) b.span(p, y0, c + s * d0, q, y1, c + s * d1);
      else b.span(c + s * d0, y0, p, c + s * d1, y1, q);
    };
    let a = lo;
    for (const o of ops.filter((o) => o.face === f && o.a1 > lo && o.a0 < hi).sort((p, q) => p.a0 - q.a0)) {
      box(a, o.a0, ya, yb);
      if (o.y0 > ya) box(o.a0, o.a1, ya, o.y0);
      box(o.a0, o.a1, o.y1, yb);
      a = o.a1;
      if (reveal) {
        const L = 0.012;
        box(o.a0, o.a0 + L, o.y0, o.y1, -reveal, e);
        box(o.a1 - L, o.a1, o.y0, o.y1, -reveal, e);
        box(o.a0, o.a1, o.y1 - L, o.y1, -reveal, e);
        if (o.y0 > 0) box(o.a0 - 0.03, o.a1 + 0.03, o.y0 - 0.03, o.y0 + L, -reveal, e + 0.03);
      }
    }
    box(a, hi, ya, yb);
  }
  return b;
}

/** The skin of the balcony slabs under the floor of a storey: their edges and their undersides. */
export function balconySkin(e) {
  const b = new BoxBatch();
  const S = B.slab;
  for (const [x0, x1, z0, z1] of BALCONIES) {
    b.span(x0 - e, -S - e, z1, x1 + e, 0, z1 + e);
    b.span(x0 - e, -S - e, z0, x0, 0, z1);
    b.span(x1, -S - e, z0, x1 + e, 0, z1);
    b.span(x0, -S - e, z0, x1, -S, z1);
  }
  return b;
}

/** The skin of what stands on the roof, with y = 0 at the roof: the parapet all round, and the walls of the room over the core. */
export function roofSkin(e) {
  const b = new BoxBatch();
  const t = 0.2 + 2 * e;
  const [x0, x1, z0, z1] = [B.x0 - e, B.x1 + e, B.z0 - e, B.z1 + e];
  const h = ROOF.parapet + e;
  b.span(x0, 0, z0, x1, h, z0 + t).span(x0, 0, z1 - t, x1, h, z1);
  b.span(x0, 0, z0 + t, x0 + t, h, z1 - t).span(x1 - t, 0, z0 + t, x1, h, z1 - t);
  for (const w of bulkheadWalls()) {
    for (const [p0, y0, q0, p1, y1, q1] of wallBoxes(w, ROOF.bulkhead - 0.2)) {
      b.span(p0 - e, y0 > 0.01 ? y0 - 0.003 : 0.02, q0 - e, p1 + e, y1 - 0.004, Math.min(q1 + e, B.z1 + e));
    }
  }
  return b;
}

/** Railings of the balconies of a storey: posts and a hand rail of aluminium, glass between. Returns { metal, glass }. */
export function balconyRails() {
  const metal = new BoxBatch();
  const glass = new BoxBatch();
  const H = 1.05;
  const IN = 0.07; // in from the edge of the slab
  const y0 = 0.085; // on the tiles
  for (const [bx0, bx1, bz0, bz1] of BALCONIES) {
    const runs = [
      [[bx0 + IN, bz0], [bx0 + IN, bz1 - IN]],
      [[bx0 + IN, bz1 - IN], [bx1 - IN, bz1 - IN]],
      [[bx1 - IN, bz1 - IN], [bx1 - IN, bz0]],
    ];
    for (const [p, q] of runs) {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = Math.max(1, Math.round(len / 1.2));
      const alongX = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
      for (let i = 0; i <= n; i++) {
        const x = p[0] + ((q[0] - p[0]) * i) / n;
        const z = p[1] + ((q[1] - p[1]) * i) / n;
        metal.add(x, y0 + H / 2, z, 0.05, H, 0.05);
        if (i === n) continue;
        const mx = x + (q[0] - p[0]) / n / 2;
        const mz = z + (q[1] - p[1]) / n / 2;
        const L = len / n - 0.09;
        if (alongX) glass.add(mx, y0 + 0.52, mz, L, 0.8, 0.014);
        else glass.add(mx, y0 + 0.52, mz, 0.014, 0.8, L);
      }
      const cx = (p[0] + q[0]) / 2;
      const cz = (p[1] + q[1]) / 2;
      if (alongX) metal.add(cx, y0 + H, cz, len + 0.07, 0.045, 0.07);
      else metal.add(cx, y0 + H, cz, 0.07, 0.045, len + 0.07);
    }
  }
  return { metal, glass };
}
