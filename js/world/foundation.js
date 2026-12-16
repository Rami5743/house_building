// The plan of the foundation: caps and beams as rectangles, and the outline
// of their union (where the formwork stands and the waterproofing is spread).

import { PILES, FOUND, GROUND_BEAMS, PIT } from './spec.js';

let plan = null;

/**
 * { rects, caps, beams, edges, inside, y0, y1 }.
 * rects: [x0, x1, z0, z1] of every cap and beam.
 * edges: { a: [x, z], b: [x, z], n: [nx, nz], len } — pieces of the outline, n pointing away from the concrete.
 */
export function foundationPlan() {
  if (plan) return plan;
  const hb = FOUND.beam / 2;
  const hc = FOUND.cap / 2;
  const beams = GROUND_BEAMS.map(([x0, z0, x1, z1]) => [Math.min(x0, x1) - hb, Math.max(x0, x1) + hb, Math.min(z0, z1) - hb, Math.max(z0, z1) + hb]);
  const caps = PILES.map(([x, z]) => [x - hc, x + hc, z - hc, z + hc]);
  const rects = [...beams, ...caps];
  const uniq = (a) => [...new Set(a.map((v) => Math.round(v * 1000) / 1000))].sort((p, q) => p - q);
  const xs = uniq(rects.flatMap((r) => [r[0], r[1]]));
  const zs = uniq(rects.flatMap((r) => [r[2], r[3]]));
  const inside = (x, z) => rects.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
  const cell = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
  const edges = [];
  // edges along z, at every x
  for (let i = 0; i < xs.length; i++) {
    let run = null;
    for (let j = 0; j <= zs.length - 1; j++) {
      const l = j < zs.length - 1 && cell(i - 1, j);
      const r = j < zs.length - 1 && cell(i, j);
      const n = l === r ? 0 : l ? 1 : -1;
      if (run && run.n !== n) {
        edges.push({ a: [xs[i], run.z0], b: [xs[i], zs[j]], n: [run.n, 0] });
        run = null;
      }
      if (n !== 0 && !run) run = { n, z0: zs[j] };
    }
  }
  // edges along x, at every z
  for (let j = 0; j < zs.length; j++) {
    let run = null;
    for (let i = 0; i <= xs.length - 1; i++) {
      const l = i < xs.length - 1 && cell(i, j - 1);
      const r = i < xs.length - 1 && cell(i, j);
      const n = l === r ? 0 : l ? 1 : -1;
      if (run && run.n !== n) {
        edges.push({ a: [run.x0, zs[j]], b: [xs[i], zs[j]], n: [0, run.n] });
        run = null;
      }
      if (n !== 0 && !run) run = { n, x0: xs[i] };
    }
  }
  for (const e of edges) e.len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
  plan = { rects, caps, beams, edges, inside, y0: -PIT.depth + FOUND.lean, y1: FOUND.top };
  return plan;
}
