// Reinforcement: cages and bars, built as single meshes.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch } from './geo.js';
import { mats } from './mats.js';

/**
 * A round cage for a pile or a column: `n` long bars on a circle of radius r
 * with hoops every `step`. Its top is at the origin and it hangs down by `len`.
 */
export function roundCage(r, len, { n = 8, step = 0.4, bar = 0.03, hoop = 0.022, mat = mats().rebar } = {}) {
  const b = new BoxBatch();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.add(Math.cos(a) * r, -len / 2, Math.sin(a) * r, bar, len, bar);
  }
  const sides = 10;
  const R = r + bar / 2 + hoop / 2;
  for (let y = -0.15; y > -len + 0.05; y -= step) {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      b.bar([Math.cos(a0) * R, y, Math.sin(a0) * R], [Math.cos(a1) * R, y, Math.sin(a1) * R], hoop);
    }
  }
  const m = new THREE.Mesh(b.build(), mat);
  m.castShadow = true;
  return m;
}
