// The concrete frame of one storey: columns, the walls of the core and of
// the protected rooms, and what is needed to cast them (cages, meshes,
// formwork). Everything is built with y = 0 at the top of the storey's floor
// slab, and every storey is the same, so a geometry serves all of them.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch } from './geo.js';
import { B, COLUMNS, MAMAD, CORE } from './spec.js';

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
