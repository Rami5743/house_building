// The scaffold around the building: frames of steel tube, a walkway of
// planks at every level and guard rails on the outer side. It is built as
// levels of 2 m, each a pair of meshes, so that it can go up and come down
// level by level.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch } from './geo.js';
import { B, BALCONIES, ROOF, floorY } from './spec.js';

export const SCAF = { gap: 0.35, width: 1.0, lift: 2.0 };

/**
 * Returns { g, levels: [{ steel, planks, y }], open(A, k, t0, t1) }.
 * `planks` of level j is the walkway at its foot, on top of level j - 1: it is laid when
 * level j - 1 goes up, so that the top of the standing scaffold always has a deck.
 */
export function scaffold(M) {
  const g = new THREE.Group();
  g.name = 'scaffold';
  const front = Math.max(B.z1, ...BALCONIES.map((b) => b[3]));
  const xi0 = B.x0 - SCAF.gap;
  const xi1 = B.x1 + SCAF.gap;
  const zi0 = B.z0 - SCAF.gap;
  const zi1 = front + SCAF.gap;
  const W = SCAF.width;
  // the four sides: the inner line from a to b, and the outward normal
  const sides = [
    { a: [xi0, zi1], b: [xi1, zi1], n: [0, 1] },
    { a: [xi1, zi1], b: [xi1, zi0], n: [1, 0] },
    { a: [xi1, zi0], b: [xi0, zi0], n: [0, -1] },
    { a: [xi0, zi0], b: [xi0, zi1], n: [-1, 0] },
  ];
  const H = SCAF.lift;
  const n = Math.ceil((floorY(B.floors) + ROOF.parapet + 0.6) / H);
  const levels = [];
  const T = 0.048;
  for (let j = 0; j < n; j++) {
    const steel = new BoxBatch();
    const planks = new BoxBatch();
    for (const s of sides) {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      const bays = Math.round(len / 2.5);
      const dx = (s.b[0] - s.a[0]) / bays;
      const dz = (s.b[1] - s.a[1]) / bays;
      const alongX = Math.abs(dx) > Math.abs(dz);
      for (let i = 0; i <= bays; i++) {
        const x = s.a[0] + dx * i;
        const z = s.a[1] + dz * i;
        const ox = x + s.n[0] * W;
        const oz = z + s.n[1] * W;
        // two posts and the tube across them
        steel.add(x, H / 2, z, T, H, T).add(ox, H / 2, oz, T, H, T);
        steel.bar([x, 0.02, z], [ox, 0.02, oz], T * 0.8);
        if (j === 0) steel.add(x, 0.01, z, 0.16, 0.02, 0.16).add(ox, 0.01, oz, 0.16, 0.02, 0.16);
        if (i === bays) continue;
        const mx = x + dx / 2;
        const mz = z + dz / 2;
        const L = Math.hypot(dx, dz);
        const along = (cx, y, cz, t = T * 0.8) => (alongX ? steel.add(cx, y, cz, L, t, t) : steel.add(cx, y, cz, t, t, L));
        along(mx, 0.02, mz);
        along(mx + s.n[0] * W, 0.02, mz + s.n[1] * W);
        if (j > 0) {
          // the walkway of this level, its rails and its toe board
          const px = mx + (s.n[0] * W) / 2;
          const pz = mz + (s.n[1] * W) / 2;
          if (alongX) planks.add(px, 0.065, pz, L - 0.04, 0.04, W - 0.1);
          else planks.add(px, 0.065, pz, W - 0.1, 0.04, L - 0.04);
          along(mx + s.n[0] * W, 0.55, mz + s.n[1] * W, 0.035);
          along(mx + s.n[0] * W, 1.05, mz + s.n[1] * W, 0.035);
          const tx = mx + s.n[0] * (W - 0.03);
          const tz = mz + s.n[1] * (W - 0.03);
          if (alongX) planks.add(tx, 0.16, tz, L - 0.04, 0.15, 0.025);
          else planks.add(tx, 0.16, tz, 0.025, 0.15, L - 0.04);
        }
        // a brace on the outer face, here and there
        if ((i + j) % 3 === 0) steel.bar([x + s.n[0] * W, 0.05, z + s.n[1] * W], [x + dx + s.n[0] * W, H - 0.05, z + dz + s.n[1] * W], 0.03);
      }
    }
    const sm = steel.mesh(M.galv);
    const pm = planks.mesh(M.wood);
    for (const m of [sm, pm]) {
      m.position.y = j * H;
      m.visible = false;
      g.add(m);
    }
    levels.push({ steel: sm, planks: pm, y: j * H });
  }
  return {
    g,
    levels,
    /** Between t0 and t1 the levels that stand above the walls of storey k are lifted out of sight, with the building. */
    open(A, k, t0, t1, d = 1.5, h = 46) {
      for (const L of levels) {
        if (L.y < floorY(k) + 2.5) continue;
        for (const m of [L.steel, L.planks]) {
          A.tween(m.position, 'y', t0, t0 + d, L.y + h, 'in', L.y);
          A.hide(m, t0 + d);
          A.show(m, t1 - d);
          A.tween(m.position, 'y', t1 - d, t1, L.y, 'out');
        }
      }
    },
  };
}
