// The plan of a storey: where the block walls stand, and their openings.
// Two apartments, west and east of the core. The outer walls fill the gaps
// between the columns and the concrete walls; thin partitions divide each
// apartment into rooms. Everything is built with y = 0 at the storey's floor.

import { BoxBatch } from './geo.js';
import { B, COLUMNS, MAMAD, CORE } from './spec.js';
import { CLEAR } from './structure.js';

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
