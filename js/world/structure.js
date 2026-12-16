// The concrete frame of one storey: columns, the walls of the core and of
// the protected rooms, and what is needed to cast them (cages, meshes,
// formwork). Everything is built with y = 0 at the top of the storey's floor
// slab, and every storey is the same, so a geometry serves all of them.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, profile, mesh } from './geo.js';
import { B, COLUMNS, MAMAD, CORE, BALCONIES, SLAB_HOLES } from './spec.js';

export const CLEAR = B.H - B.slab; // from the floor to the underside of the slab above
const LAP = 0.9; // bars stand this far above the next floor, for the storey above

/** The concrete walls of a storey: { id, group, r: [x0, x1, z0, z1], open }. */
export function walls() {
  const out = [];
  for (const { x0, x1, z0, z1, side } of MAMAD.boxes) {
    const t = MAMAD.t;
    const grp = side < 0 ? 'mamadW' : 'mamadE';
    const outer = side < 0 ? [x0, x0 + t, z0 + t, z1 - t] : [x1 - t, x1, z0 + t, z1 - t];
    const inner = side < 0 ? [x1 - t, x1, z0 + t, z1 - t] : [x0, x0 + t, z0 + t, z1 - t];
    out.push({ id: grp + 'N', group: grp, r: [x0, x1, z0, z0 + t] });
    out.push({ id: grp + 'S', group: grp, r: [x0, x1, z1 - t, z1] });
    out.push({ id: grp + 'Out', group: grp, r: outer, open: { a0: -0.5, a1: 0.5, y0: 1.0, y1: 2.0 } }); // the window
    out.push({ id: grp + 'In', group: grp, r: inner, open: { a0: 0.55, a1: 1.39, y0: 0, y1: 2.0 } }); // the door, beside the column that stands in front of this wall
  }
  for (const w of CORE.walls) out.push({ ...w, group: 'core' });
  return out;
}

/** The boxes of a wall around its opening: [x0, y0, z0, x1, y1, z1], y from the floor. */
export function wallBoxes(w, h = CLEAR) {
  const [x0, x1, z0, z1] = w.r;
  if (!w.open) return [[x0, 0, z0, x1, h, z1]];
  const alongX = x1 - x0 > z1 - z0;
  const { a0, a1, y0, y1 } = w.open;
  const cut = (p, q, ya, yb) => (alongX ? [p, ya, z0, q, yb, z1] : [x0, ya, p, x1, yb, q]);
  const s0 = alongX ? x0 : z0;
  const s1 = alongX ? x1 : z1;
  const out = [cut(s0, a0, 0, h), cut(a1, s1, 0, h), cut(a0, a1, y1, h)];
  if (y0 > 0) out.push(cut(a0, a1, 0, y0));
  return out;
}

const spans = (b, boxes) => {
  for (const [x0, y0, z0, x1, y1, z1] of boxes) b.span(x0, y0, z0, x1, y1, z1);
  return b;
};

/** The concrete of the walls of a group ('core', 'mamadW', 'mamadE'), as one batch. */
export function wallConcrete(group, h = CLEAR) {
  const b = new BoxBatch();
  for (const w of walls()) if (w.group === group) spans(b, wallBoxes(w, h));
  return b;
}

/** The concrete of the columns in `list` (default all), as one batch. */
export function columnConcrete(list = COLUMNS, h = CLEAR) {
  const b = new BoxBatch();
  for (const [x, z, sx, sz] of list) b.add(x, h / 2, z, sx, h, sz);
  return b;
}

/** The cage of a column: long bars and ties. */
export function columnCage([x, z, sx, sz], b = new BoxBatch()) {
  const hx = sx / 2 - 0.05;
  const hz = sz / 2 - 0.05;
  const top = B.H + LAP;
  const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], ...(sx > sz ? [[0, -hz], [0, hz]] : sz > sx ? [[-hx, 0], [hx, 0]] : [])];
  for (const [ux, uz] of pts) b.add(x + ux, top / 2 + 0.02, z + uz, 0.03, top - 0.04, 0.03);
  for (let y = 0.12; y < top - 0.1; y += 0.22) {
    for (const s of [-1, 1]) {
      b.add(x, y, z + s * (hz + 0.02), 2 * hx + 0.06, 0.016, 0.016);
      b.add(x + s * (hx + 0.02), y, z, 0.016, 0.016, 2 * hz + 0.06);
    }
  }
  return b;
}

/** The two meshes of bars inside the walls of a group. */
export function wallRebar(group) {
  const b = new BoxBatch();
  const top = B.H + LAP;
  for (const w of walls()) {
    if (w.group !== group) continue;
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    const s0 = alongX ? x0 : z0;
    const s1 = alongX ? x1 : z1;
    const c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const h = (alongX ? z1 - z0 : x1 - x0) / 2 - 0.045;
    const o = w.open;
    const n = Math.max(2, Math.round((s1 - s0 - 0.1) / 0.25));
    for (const u of [-h, h]) {
      for (let k = 0; k <= n; k++) {
        const s = s0 + 0.05 + ((s1 - s0 - 0.1) * k) / n;
        const hit = o && s > o.a0 && s < o.a1;
        // around an opening the bars stop below it and start again above it
        const parts = hit ? [...(o.y0 > 0.1 ? [[0.02, o.y0 - 0.04]] : []), [o.y1 + 0.04, top]] : [[0.02, top]];
        for (const [ya, yb] of parts) {
          if (alongX) b.add(s, (ya + yb) / 2, c + u, 0.022, yb - ya, 0.022);
          else b.add(c + u, (ya + yb) / 2, s, 0.022, yb - ya, 0.022);
        }
      }
      const off = u + Math.sign(u) * 0.02;
      for (let y = 0.15; y < CLEAR; y += 0.25) {
        const cut = o && y > o.y0 - 0.04 && y < o.y1 + 0.04;
        const runs = cut ? [[s0 + 0.03, o.a0 - 0.04], [o.a1 + 0.04, s1 - 0.03]] : [[s0 + 0.03, s1 - 0.03]];
        for (const [p, q] of runs) {
          if (q - p < 0.06) continue;
          if (alongX) b.add((p + q) / 2, y, c + off, q - p, 0.016, 0.016);
          else b.add(c + off, y, (p + q) / 2, 0.016, 0.016, q - p);
        }
      }
    }
  }
  return b;
}

/** The wooden boxes that keep the concrete out of the openings of a group's walls. */
export function blockouts(group) {
  const b = new BoxBatch();
  for (const w of walls()) {
    if (w.group !== group || !w.open) continue;
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    const { a0, a1, y0, y1 } = w.open;
    const t = 0.04;
    const box = (p, q, ya, yb) => (alongX ? b.span(p, ya, z0, q, yb, z1) : b.span(x0, ya, p, x1, yb, q));
    box(a0, a0 + t, y0, y1);
    box(a1 - t, a1, y0, y1);
    box(a0, a1, y1 - t, y1);
    if (y0 > 0) box(a0, a1, y0, y0 + t);
    // a brace across it
    box(a0, a1, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04);
  }
  return b;
}

/**
 * Formwork for walls: a faced panel on each side of every wall of the group,
 * with steel ribs. Returns { face, steel } batches.
 */
export function wallForms(group, h = CLEAR + 0.12) {
  const face = new BoxBatch();
  const steel = new BoxBatch();
  for (const w of walls()) {
    if (w.group !== group) continue;
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    const len = alongX ? x1 - x0 : z1 - z0;
    const mid = alongX ? (x0 + x1) / 2 : (z0 + z1) / 2;
    for (const s of [-1, 1]) {
      const edge = alongX ? (s < 0 ? z0 : z1) : s < 0 ? x0 : x1;
      const at = (d) => edge + s * d;
      const put = (b, d, y, along, tall, thick) => (alongX ? b.add(mid, y, at(d), along, tall, thick) : b.add(at(d), y, mid, thick, tall, along));
      put(face, 0.011, h / 2, len + 0.04, h, 0.022);
      for (const y of [0.3, h / 2, h - 0.3]) put(steel, 0.11, y, len + 0.1, 0.1, 0.06);
      const n = Math.max(1, Math.round(len / 0.6));
      for (let k = 0; k <= n; k++) {
        const o = (k / n - 0.5) * len;
        if (alongX) steel.add(mid + o, h / 2, at(0.052), 0.05, h, 0.06);
        else steel.add(at(0.052), h / 2, mid + o, 0.06, h, 0.05);
      }
    }
  }
  return { face, steel };
}

/** Formwork for the columns in `list`: four faces, steel yokes, two props. Returns { face, steel }. */
export function columnForms(list = COLUMNS, h = CLEAR + 0.12) {
  const face = new BoxBatch();
  const steel = new BoxBatch();
  for (const [x, z, sx, sz] of list) {
    const hx = sx / 2;
    const hz = sz / 2;
    for (const s of [-1, 1]) {
      face.add(x + s * (hx + 0.011), h / 2, z, 0.022, h, sz + 0.044);
      face.add(x, h / 2, z + s * (hz + 0.011), sx + 0.044, h, 0.022);
    }
    for (let y = 0.25; y < h; y += 0.55) {
      for (const s of [-1, 1]) {
        steel.add(x + s * (hx + 0.06), y, z, 0.07, 0.08, sz + 0.3);
        steel.add(x, y, z + s * (hz + 0.06), sx + 0.3, 0.08, 0.07);
      }
    }
    // two props towards the middle of the building, where the floor is
    const dx = x > 0 ? -1 : 1;
    const dz = z > 0 ? -1 : 1;
    steel.bar([x + dx * (hx + 0.1), h * 0.7, z], [x + dx * (hx + 1.5), 0.03, z], 0.05);
    steel.bar([x, h * 0.7, z + dz * (hz + 0.1)], [x, 0.03, z + dz * (hz + 1.5)], 0.05);
  }
  return { face, steel };
}

/** Build a group of meshes from { face, steel } batches. */
export function formGroup({ face, steel }, M) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(face.build(), M.formFace);
  const b = new THREE.Mesh(steel.build(), M.formSteel);
  a.castShadow = b.castShadow = true;
  a.receiveShadow = true;
  g.add(a, b);
  return g;
}

// ---- the slab over the storey ---------------------------------------------------------------------

const R6 = (v) => Math.round(v * 1e6) / 1e6;
const within = (list, x, z) => list.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

/** The cells of the grid cut by all the edges of `rects` and `holes`, with those inside the shape marked. */
function cells(rects, holes, xa = -Infinity, xb = Infinity) {
  const xs = new Set();
  const zs = new Set();
  for (const [x0, x1, z0, z1] of [...rects, ...holes]) {
    xs.add(R6(x0)).add(R6(x1));
    zs.add(R6(z0)).add(R6(z1));
  }
  if (Number.isFinite(xa)) xs.add(R6(xa));
  if (Number.isFinite(xb)) xs.add(R6(xb));
  const X = [...xs].sort((a, b) => a - b);
  const Z = [...zs].sort((a, b) => a - b);
  const keep = [];
  for (let j = 0; j < Z.length - 1; j++) {
    keep.push([]);
    for (let i = 0; i < X.length - 1; i++) {
      const cx = (X[i] + X[i + 1]) / 2;
      const cz = (Z[j] + Z[j + 1]) / 2;
      keep[j].push(cx > xa && cx < xb && within(rects, cx, cz) && !within(holes, cx, cz));
    }
  }
  return { X, Z, keep };
}

/**
 * The union of `rects` less `holes`, as rectangles [x0, x1, z0, z1] that do
 * not overlap. `xa`, `xb` keep only the part between two lines of x.
 */
export function tile(rects, holes = [], xa, xb) {
  const { X, Z, keep } = cells(rects, holes, xa, xb);
  const strips = [];
  for (let j = 0; j < Z.length - 1; j++) {
    let run = null;
    for (let i = 0; i < X.length - 1; i++) {
      if (!keep[j][i]) run = null;
      else if (run) run[1] = X[i + 1];
      else strips.push((run = [X[i], X[i + 1], Z[j], Z[j + 1]]));
    }
  }
  // strips over one another with the same ends become one
  const out = [];
  for (const s of strips) {
    const prev = out.find((o) => o[0] === s[0] && o[1] === s[1] && o[3] === s[2]);
    if (prev) prev[3] = s[3];
    else out.push(s);
  }
  return out;
}

/** The outline of the union of `rects` less `holes`: pieces { x0, z0, x1, z1, nx, nz } with the normal pointing out of the shape. */
export function outline(rects, holes = []) {
  const { X, Z, keep } = cells(rects, holes);
  const at = (j, i) => j >= 0 && j < keep.length && i >= 0 && i < keep[0].length && keep[j][i];
  const out = [];
  for (let j = 0; j <= keep.length; j++) {
    let run = null;
    for (let i = 0; i < X.length - 1; i++) {
      const below = at(j - 1, i);
      const above = at(j, i);
      const n = below === above ? 0 : below ? 1 : -1; // towards +z when the shape is on the -z side
      if (n && run && run.nz === n) run.x1 = X[i + 1];
      else if (n) out.push((run = { x0: X[i], z0: Z[j], x1: X[i + 1], z1: Z[j], nx: 0, nz: n }));
      else run = null;
    }
  }
  for (let i = 0; i <= X.length - 1; i++) {
    let run = null;
    for (let j = 0; j < Z.length - 1; j++) {
      const left = at(j, i - 1);
      const right = at(j, i);
      const n = left === right ? 0 : left ? 1 : -1;
      if (n && run && run.nx === n) run.z1 = Z[j + 1];
      else if (n) out.push((run = { x0: X[i], z0: Z[j], x1: X[i], z1: Z[j + 1], nx: n, nz: 0 }));
      else run = null;
    }
  }
  return out;
}

/** The footprint of a slab: the building, and the balconies when it has them. */
export const slabRects = (balconies = true) => [[B.x0, B.x1, B.z0, B.z1], ...(balconies ? BALCONIES : [])];

/** Where the deck under a slab lies: the footprint less the holes and less everything that stands under the slab. */
function deckHoles() {
  return [...SLAB_HOLES, ...walls().map((w) => w.r), ...COLUMNS.map(([x, z, sx, sz]) => [x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2])];
}

/** The concrete of a slab, from `y0` up by the slab's thickness. `xa`, `xb`: only a band of it. */
export function slabConcrete({ y0 = CLEAR, xa, xb, balconies = true } = {}) {
  const b = new BoxBatch();
  for (const [x0, x1, z0, z1] of tile(slabRects(balconies), SLAB_HOLES, xa, xb)) b.span(x0, y0, z0, x1, y0 + B.slab, z1);
  return b;
}

/**
 * The deck a slab is cast on: plywood on joists on main beams on props.
 * Returns { face, timber, steel } batches for the band of x between xa and xb.
 * `ground`: the props under the balconies stand on the ground, lower than the floor.
 */
export function slabDeck({ xa = -Infinity, xb = Infinity, ground = false, balconies = true } = {}) {
  const face = new BoxBatch();
  const timber = new BoxBatch();
  const steel = new BoxBatch();
  const rects = slabRects(balconies);
  const holes = deckHoles();
  const all = tile(rects, holes);
  const P = 0.02; // plywood
  const J = 0.14; // joists under it
  const G = 0.18; // main beams under the joists
  for (const [x0, x1, z0, z1] of tile(rects, holes, xa, xb)) face.span(x0, CLEAR - P, z0, x1, CLEAR, z1);
  // joists run along z, every half metre
  for (let x = B.x0 + 0.25; x < B.x1; x += 0.5) {
    if (x < xa || x >= xb) continue;
    for (const [x0, x1, z0, z1] of all) if (x - 0.05 > x0 && x + 0.05 < x1) timber.span(x - 0.04, CLEAR - P - J, z0, x + 0.04, CLEAR - P, z1);
  }
  // main beams run along x, and props stand under them
  const lines = [];
  for (let z = B.z0 + 0.5; z < B.z1; z += 1.4) lines.push(z);
  if (balconies) lines.push(BALCONIES[0][2] + 0.5, BALCONIES[0][3] - 0.3);
  const top = CLEAR - P - J - G;
  const free = (x, z) => [-1, 1].every((u) => [-1, 1].every((v) => within(rects, x + u * 0.13, z + v * 0.13) && !within(holes, x + u * 0.13, z + v * 0.13)));
  for (const z of lines) {
    for (const [x0, x1, z0, z1] of all) {
      if (z - 0.06 < z0 || z + 0.06 > z1) continue;
      const p = Math.max(x0, xa);
      const q = Math.min(x1, xb);
      if (q - p > 0.05) timber.span(p, top, z - 0.05, q, top + G, z + 0.05);
    }
    for (let x = B.x0 + 0.4; x < B.x1; x += 1.4) {
      if (x < xa || x >= xb || !free(x, z)) continue;
      const foot = ground && z > B.z1 ? -B.y0 : 0;
      const split = foot + (top - foot) * 0.55;
      steel.span(x - 0.04, foot, z - 0.04, x + 0.04, split, z + 0.04);
      steel.span(x - 0.028, split, z - 0.028, x + 0.028, top, z + 0.028);
      steel.span(x - 0.09, foot, z - 0.09, x + 0.09, foot + 0.015, z + 0.09);
      steel.span(x - 0.08, top - 0.012, z - 0.08, x + 0.08, top, z + 0.08);
      steel.span(x - 0.06, split - 0.05, z - 0.06, x + 0.06, split + 0.05, z + 0.06);
    }
  }
  return { face, timber, steel };
}

/** Boards around the edge of a slab and around its holes, as high as the slab is thick. */
export function slabEdges(balconies = true) {
  const b = new BoxBatch();
  const T = 0.022;
  for (const e of outline(slabRects(balconies), SLAB_HOLES)) {
    const y0 = CLEAR - 0.12;
    const y1 = B.H + 0.03;
    if (e.nz) b.span(e.x0 - T, y0, e.z0, e.x1 + T, y1, e.z0 + e.nz * T);
    else b.span(e.x0, y0, e.z0 - T, e.x0 + e.nx * T, y1, e.z1 + T);
  }
  return b;
}

/** One mesh of reinforcement in a slab: bars every 20 cm both ways, at height y. `xa`, `xb`: only a band of it. */
export function slabMesh(y, { xa, xb, balconies = true } = {}) {
  const b = new BoxBatch();
  const S = 0.2;
  for (const [x0, x1, z0, z1] of tile(slabRects(balconies), SLAB_HOLES, xa, xb)) {
    for (let z = Math.ceil((z0 + 0.03) / S) * S; z < z1 - 0.02; z += S) b.add((x0 + x1) / 2, y + 0.016, z, x1 - x0, 0.016, 0.016);
    for (let x = Math.ceil((x0 + 0.03) / S) * S; x < x1 - 0.02; x += S) b.add(x, y, (z0 + z1) / 2, 0.016, 0.016, z1 - z0);
  }
  return b;
}

// ---- the stairs of the storey ----------------------------------------------------------------------
// Two flights and a landing between them: flight A climbs towards the front
// to the landing at half height, flight B climbs back to the floor above.

const ST = (() => {
  const s = CORE.stair;
  const n = s.risers;
  const rise = B.H / (2 * n);
  const going = (s.mid - s.landing) / (n - 1);
  const slope = rise / going;
  const half = B.H / 2;
  const waist = 0.19; // concrete under the inner corners of the steps, measured upright
  const aEnd = half - rise - waist + slope * going; // the underside of flight A where it meets the landing
  const bStart = half - waist;                      // the underside of flight B at the landing
  const bEnd = bStart + slope * (s.mid - s.landing);
  return { s, n, rise, going, slope, half, waist, aEnd, aFoot: s.mid - aEnd / slope, bStart, bEnd, land: 0.2 };
})();

/** The concrete of the stairs: a group of three meshes (flight A, the landing, flight B). */
export function stairConcrete(mat) {
  const { s, n, rise, going, half, aEnd, aFoot, bStart, bEnd, land } = ST;
  const a = [[s.landing, 0]];
  for (let i = 0; i < n; i++) {
    const z = s.landing + i * going;
    a.push([z, (i + 1) * rise]);
    if (i < n - 1) a.push([z + going, (i + 1) * rise]);
  }
  a.push([s.mid, aEnd], [aFoot, 0]);
  const b = [[s.mid, half]];
  for (let i = 0; i < n; i++) {
    const z = s.mid - i * going;
    b.push([z, half + (i + 1) * rise]);
    if (i < n - 1) b.push([z - going, half + (i + 1) * rise]);
  }
  b.push([s.landing, bEnd], [s.mid, bStart]);
  const g = new THREE.Group();
  const flight = (pts, [x0, x1]) => {
    const m = profile(pts, x1 - x0, mat);
    m.rotation.y = -Math.PI / 2; // the profile's axis runs along z
    m.position.x = (x0 + x1) / 2;
    return m;
  };
  const fa = flight(a, s.flightA);
  const fb = flight(b.reverse(), s.flightB);
  const lb = new BoxBatch().span(s.x0 + 0.05, half - land, s.mid, s.x1 - 0.05, half, s.z1).mesh(mat);
  g.add(fa, lb, fb);
  g.userData = { flightA: fa, landing: lb, flightB: fb };
  return g;
}

/** The formwork of the stairs: sloping boards under the flights, a board for every riser, the landing's deck, props. */
export function stairForms() {
  const { s, n, rise, going, half, aEnd, aFoot, bStart, bEnd, land } = ST;
  const face = new BoxBatch();
  const steel = new BoxBatch();
  const T = 0.022;
  const [a0, a1] = s.flightA;
  const [b0, b1] = s.flightB;
  const ac = (a0 + a1) / 2;
  const bc = (b0 + b1) / 2;
  face.bar([ac, -0.012, aFoot + 0.008], [ac, aEnd - 0.012, s.mid + 0.008], a1 - a0, T);
  face.bar([bc, bStart - 0.012, s.mid + 0.008], [bc, bEnd - 0.012, s.landing + 0.008], b1 - b0, T);
  for (let i = 0; i < n; i++) {
    const za = s.landing + i * going;
    face.span(a0, i * rise, za - T, a1, (i + 1) * rise, za);
    const zb = s.mid - i * going;
    face.span(b0, half + i * rise, zb, b1, half + (i + 1) * rise, zb + T);
  }
  // a board along the open side of each flight
  face.bar([a0 - T / 2, 0.16, s.landing], [a0 - T / 2, half + 0.16, s.mid], T, 0.42);
  face.bar([b1 + T / 2, half + 0.16, s.mid], [b1 + T / 2, B.H + 0.16, s.landing], T, 0.42);
  // the landing
  face.span(s.x0, half - land - T, s.mid, s.x1, half - land, s.z1);
  face.span(a0 - T, half - land, s.mid - T, b1 + T, half, s.mid);
  const prop = (x, z, top) => {
    steel.span(x - 0.04, 0, z - 0.04, x + 0.04, top * 0.55, z + 0.04);
    steel.span(x - 0.028, top * 0.55, z - 0.028, x + 0.028, top, z + 0.028);
    steel.span(x - 0.08, top - 0.012, z - 0.08, x + 0.08, top, z + 0.08);
  };
  for (const x of [s.x0 + 0.6, s.x1 - 0.6]) for (const z of [s.mid + 0.3, s.z1 - 0.3]) prop(x, z, half - land - T);
  for (const z of [s.landing + 0.6, (s.landing + s.mid) / 2 + 0.3]) prop(bc, z, bStart + ST.slope * (s.mid - z) - 0.03);
  prop(ac, s.mid - 0.5, aEnd - ST.slope * 0.5 - 0.03);
  return { face, steel };
}

/** The bars in the stairs: along each flight and on into the landing and the slab, and across. */
export function stairRebar() {
  const { s, half, aEnd, aFoot, bStart, bEnd, slope } = ST;
  const b = new BoxBatch();
  const run = ([x0, x1], p, q) => {
    for (let x = x0 + 0.08; x < x1 - 0.05; x += 0.19) b.bar([x, p[0], p[1]], [x, q[0], q[1]], 0.016);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 0.15; d < len; d += 0.28) {
      const u = d / len;
      const y = p[0] + (q[0] - p[0]) * u + 0.016;
      const z = p[1] + (q[1] - p[1]) * u;
      b.add((x0 + x1) / 2, y, z, x1 - x0 - 0.1, 0.014, 0.014);
    }
  };
  const c = 0.05; // cover over the boards
  run(s.flightA, [c, aFoot + 0.1], [aEnd + c, s.mid]);
  run(s.flightA, [aEnd + c, s.mid], [aEnd + c, s.z1 - 0.08]);
  run(s.flightB, [bStart + c, s.mid], [bEnd + c, s.landing]);
  run(s.flightB, [bStart + c, s.mid], [bStart + c, s.z1 - 0.08]);
  run(s.flightB, [bEnd + c, s.landing], [B.H - 0.08, s.landing - 0.9]);
  void slope;
  void half;
  return b;
}

/** Only the bars that stand out of a floor, waiting for the storey above: those of the columns and of the walls. */
export function starterBars() {
  const b = new BoxBatch();
  for (const [x, z, sx, sz] of COLUMNS) {
    const hx = sx / 2 - 0.05;
    const hz = sz / 2 - 0.05;
    const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], ...(sx > sz ? [[0, -hz], [0, hz]] : sz > sx ? [[-hx, 0], [hx, 0]] : [])];
    for (const [ux, uz] of pts) b.add(x + ux, LAP / 2, z + uz, 0.03, LAP, 0.03);
    for (const y of [0.3, 0.6]) {
      for (const s of [-1, 1]) {
        b.add(x, y, z + s * (hz + 0.02), 2 * hx + 0.06, 0.016, 0.016);
        b.add(x + s * (hx + 0.02), y, z, 0.016, 0.016, 2 * hz + 0.06);
      }
    }
  }
  for (const w of walls()) {
    const [x0, x1, z0, z1] = w.r;
    const alongX = x1 - x0 > z1 - z0;
    const s0 = alongX ? x0 : z0;
    const s1 = alongX ? x1 : z1;
    const c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const h = (alongX ? z1 - z0 : x1 - x0) / 2 - 0.045;
    const n = Math.max(2, Math.round((s1 - s0 - 0.1) / 0.25));
    for (const u of [-h, h]) {
      for (let k = 0; k <= n; k++) {
        const s = s0 + 0.05 + ((s1 - s0 - 0.1) * k) / n;
        if (alongX) b.add(s, LAP / 2, c + u, 0.022, LAP, 0.022);
        else b.add(c + u, LAP / 2, s, 0.022, LAP, 0.022);
      }
    }
  }
  return b;
}

/** The walls of the room on the roof, over the core: as the core's, closed all round, with a door to the roof at the back. */
export function bulkheadWalls() {
  const out = CORE.walls.map((w) => {
    if (w.id === 'back') return { ...w, open: { a0: -2.3, a1: -1.4, y0: 0, y1: 2.05 } };
    if (w.id === 'liftDoor') return { ...w, open: undefined };
    return w;
  });
  // on the roof the space in front of the lift is closed too
  out.push({ id: 'lobby', r: [CORE.shaft.x0, CORE.shaft.x1, CORE.z0, CORE.z0 + 0.2] });
  return out;
}

/** The finish of the stairs: a slab of stone on every step and on the landing, and a railing. Returns { stone, rail }. */
export function stairFinish() {
  const { s, n, rise, going, half } = ST;
  const stone = new BoxBatch();
  const rail = new BoxBatch();
  const [a0, a1] = s.flightA;
  const [b0, b1] = s.flightB;
  const T = 0.03;
  for (let i = 0; i < n - 1; i++) {
    const za = s.landing + i * going;
    stone.span(a0, (i + 1) * rise, za - 0.02, a1, (i + 1) * rise + T, za + going);
    const zb = s.mid - i * going;
    stone.span(b0, half + (i + 1) * rise, zb - going, b1, half + (i + 1) * rise + T, zb + 0.02);
  }
  stone.span(s.x0 + 0.05, half, s.mid, s.x1 - 0.05, half + T, s.z1);
  // the railing, on the open side of each flight
  const H = 0.95;
  const ra = a0 - 0.06;
  const rb = b1 + 0.06;
  rail.bar([ra, rise + H, s.landing], [ra, half + H, s.mid], 0.045);
  rail.bar([rb, half + rise + H, s.mid], [rb, B.H + H, s.landing], 0.045);
  rail.bar([ra, half + H, s.mid], [rb, half + H, s.mid], 0.045);
  for (let i = 0; i < n; i += 2) {
    const za = s.landing + i * going + 0.05;
    rail.bar([ra, (i + 1) * rise, za], [ra, (i + 1) * rise + H, za], 0.03);
    const zb = s.mid - i * going - 0.05;
    rail.bar([rb, half + (i + 1) * rise, zb], [rb, half + (i + 1) * rise + H, zb], 0.03);
  }
  return { stone, rail };
}

void mesh;
