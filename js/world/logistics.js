// How materials reach their place: a crane truck that drives in and sets its load down.
// (Chapters use this so that nothing simply appears.)

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh } from './geo.js';
import { mats } from './mats.js';
import { craneTruck } from './vehicles.js';

/**
 * A crane truck drives in through the gate with `load` on its deck, stands in the yard,
 * lifts the load with its own crane and sets it down at `dest`, then drives away.
 * `load` is an Object3D with its origin at the middle of its base; `size` = [x, y, z] of it.
 * tLift is the moment the load leaves the deck; it is down at the returned `tDown`.
 * The gate must be open from tIn to the returned `tGone`.
 */
export function truckDelivery(A, g, { load, size = [1, 1, 1], tIn, tLift, dest, park = [16.0, 6.9], yaw = 0, hold = 0, paint = 'white' }) {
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
