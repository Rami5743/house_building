// The building as a stack that can be opened: `body[k]` holds what stands in
// storey k (its frame, block walls, finishes), and `upper[k]` holds
// everything above the walls of storey k: the slab over it, and all the
// storeys above. Lifting `upper[k]` away shows storey k from above.

import * as THREE from '../vendor/three.module.js';
import { B } from './spec.js';

export function makeTower(scene) {
  const n = B.floors;
  const body = [];
  const upper = [];
  for (let k = 0; k < n; k++) {
    body.push(new THREE.Group());
    upper.push(new THREE.Group());
    body[k].name = `storey ${k}`;
    upper[k].name = `above storey ${k}`;
  }
  scene.add(body[0], upper[0]);
  for (let k = 0; k < n - 1; k++) upper[k].add(body[k + 1], upper[k + 1]);
  return {
    body,
    upper,
    /** Between t0 and t1 everything above the walls of storey k is lifted out of sight. */
    open(A, k, t0, t1, d = 1.5, h = 46) {
      A.tween(upper[k].position, 'y', t0, t0 + d, h, 'in', 0);
      A.hide(upper[k], t0 + d);
      A.show(upper[k], t1 - d);
      A.tween(upper[k].position, 'y', t1 - d, t1, 0, 'out');
    },
  };
}
