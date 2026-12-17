// How materials reach their place: a crane truck that drives in and sets its load down.
// (Chapters use this so that nothing simply appears.)

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, cyl } from './geo.js';
import { mats } from './mats.js';
import { craneTruck } from './vehicles.js';

/**
 * A crane truck drives in through the gate with `load` on its deck, stands in the yard,
 * lifts the load with its own crane and sets it down at `dest`, then drives away.
 * `load` is an Object3D with its origin at the middle of its base; `size` = [x, y, z] of it.
 * tLift is the moment the load leaves the deck; it is down at the returned `tDown`.
 * The gate must be open from tIn to the returned `tGone`.
 */
export function truckDelivery(A, g, { load, size = [1, 1, 1], tIn, tLift, dest, park = [16.5, 6.9], yaw = 0, hold = 0, paint = 'white' }) {
  const M = mats();
  const truck = craneTruck(A, { paint });
  g.add(truck.g, truck.world);
  A.show(truck.g, tIn);
  truck.place(0, 60, 18.6, 180);
  truck.drive(tIn, Math.min(tIn + 4.2, tLift - 2.4), [[60, 18.6], [30, 18.5], [22.5, 17.4], [19.2, 15], [17.2, 12.2], [park[0], 9.6], park], { ease: 'out' });
  A.tween(truck.crane, 'legs', tLift - 2.3, tLift - 1.5, 1, 'io', 0);
  // slings from the corners of the load to the hook
  const [sx, sy, sz] = size;
  const APEX = sy + 0.9;
  const sl = new BoxBatch();
  for (const ux of [-1, 1]) for (const uz of [-1, 1]) sl.bar([(ux * sx) / 2, sy, (uz * sz) / 2], [0, APEX, 0], 0.025);
  const sling = mesh(sl.build(), M.black, { cast: false });
  load.add(sling);
  g.add(load);
  const DECK = 1.27;
  const from = new THREE.Vector3(park[0], DECK, park[1] + 1.55);
  const pos = { x: from.x, y: from.y, z: from.z, k: 0 }; // k: 0 on the truck, 1 on the hook or down
  A.set(pos, 'k', tLift, 1);
  A.tween(pos, 'y', tLift, tLift + 0.9, Math.max(3.0, dest[1] + 1.5), 'io', from.y);
  A.tween(pos, 'x', tLift + 0.8, tLift + 2.6, dest[0], 'io', from.x);
  A.tween(pos, 'z', tLift + 0.8, tLift + 2.6, dest[2], 'io', from.z);
  A.tween(pos, 'y', tLift + 2.5, tLift + 3.8, dest[1], 'io');
  const tDown = tLift + 3.8;
  A.show(load, tIn);
  A.span(sling, tLift - 0.9, tDown + 0.2);
  const v = new THREE.Vector3();
  A.each(() => {
    if (!truck.g.visible) return;
    if (pos.k < 0.5) {
      truck.g.updateMatrixWorld(true);
      v.set(-1.55, DECK, 0);
      truck.g.localToWorld(v);
      load.position.copy(v);
      load.rotation.y = truck.g.rotation.y - Math.PI / 2 + yaw;
    } else {
      load.position.set(pos.x, pos.y, pos.z);
      load.rotation.y = yaw;
    }
    truck.crane.target.set(load.position.x, load.position.y + APEX, load.position.z);
  });
  truck.crane.drop = 0.9;
  A.tween(truck.crane, 'on', tLift - 1.4, tLift - 0.2, 1, 'io', 0);
  const tOff = tDown + 0.3 + hold;
  A.tween(truck.crane, 'on', tOff, tOff + 1.2, 0);
  A.tween(truck.crane, 'legs', tOff + 1.1, tOff + 1.9, 0);
  const tOut = tOff + 2.1;
  truck.drive(tOut, tOut + 3.2, [park, [park[0], 9.6], [17.2, 12.2], [19.2, 15], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
  truck.drive(tOut + 3.3, tOut + 6.3, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
  const tGone = tOut + 6.3;
  A.hide(truck.g, tGone);
  return { truck, tDown, tGone, sling };
}

/**
 * A worker carries `obj` in his hands between t0 and t1. Before t0 it rests where it was built,
 * after t1 it is at `to` = { pos: [x, y, z], ry }. The caller drives the walker `w` so that he is
 * at the thing at t0 and at its place at t1. ahead / up: where the hands are; yaw: how the thing
 * is turned relative to the walker. After `until` (if given) this lets go of the object.
 */
export function carry(A, w, obj, t0, t1, to, { ahead = 0.4, up = 0.15, yaw = 0, arms = 0.9, until = Infinity, tilt = 0 } = {}) {
  const p0 = obj.position.clone();
  const r0 = obj.rotation.clone();
  const p1 = new THREE.Vector3(...to.pos);
  const hand = new THREE.Vector3();
  const IN = 0.3;
  const OUT = 0.35;
  A.each((t) => {
    if (t > until) return;
    if (t < t0) {
      obj.position.copy(p0);
      obj.rotation.copy(r0);
      return;
    }
    if (t > t1 + OUT) {
      obj.position.copy(p1);
      obj.rotation.set(0, to.ry || 0, 0);
      return;
    }
    const g = w.g;
    const ry = g.rotation.y;
    hand.set(g.position.x + Math.cos(ry) * ahead, g.position.y + up, g.position.z - Math.sin(ry) * ahead);
    if (t < t0 + IN) {
      const k = (t - t0) / IN;
      obj.position.lerpVectors(p0, hand, k);
      obj.rotation.set(r0.x * (1 - k), r0.y + (ry + yaw - r0.y) * k, r0.z * (1 - k) + tilt * k);
    } else if (t <= t1) {
      obj.position.copy(hand);
      obj.rotation.set(0, ry + yaw, tilt);
    } else {
      const k = (t - t1) / OUT;
      obj.position.lerpVectors(hand, p1, k);
      const d = (to.ry || 0) - ry - yaw;
      obj.rotation.set(0, ry + yaw + Math.atan2(Math.sin(d), Math.cos(d)) * k, tilt * (1 - k));
    }
  });
  // his arms are out while he carries
  A.each((t) => {
    if (t >= t0 && t <= t1 + OUT) w.arms.L = w.arms.R = arms;
    else if (w.carrying === obj) w.arms.L = w.arms.R = null;
    if (t >= t0 && t <= t1 + OUT) w.carrying = obj;
    else if (w.carrying === obj) w.carrying = null;
  });
}

/**
 * A wheelbarrow: the handles are at x = 0, the tray around x = 0.85 (its rim at y = 0.59), the
 * wheel at x = 1.32. `follow(A, barrow, w, t0, t1)` makes a walker push it between t0 and t1.
 */
export function wheelbarrow() {
  const M = mats();
  const g = new THREE.Group();
  const b = new BoxBatch();
  b.add(0.85, 0.47, 0, 0.75, 0.24, 0.55);
  for (const z of [-0.2, 0.2]) b.add(0.55, 0.17, z, 0.04, 0.34, 0.04);
  for (const z of [-0.24, 0.24]) b.bar([0.5, 0.42, z], [0, 0.62, z], 0.03);
  for (const z of [-0.07, 0.07]) b.bar([1.15, 0.36, z], [1.32, 0.19, z], 0.03);
  g.add(b.mesh(M.green));
  g.add(cyl(0.19, 0.08, M.black, { axis: 'z', pos: [1.32, 0.19, 0] }));
  return g;
}
