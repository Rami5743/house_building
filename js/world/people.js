// Site workers: simple figures with a helmet and a vest, that can walk.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl, group } from './geo.js';
import { mats } from './mats.js';
import { Mover, run } from './mover.js';

/**
 * A person, 1.75 m tall, facing local +x. Returns a group with
 * `pose({ walk, armL, armR, kneel, ground })`: walk is a phase in radians, the arms are
 * angles in radians forward from hanging.
 */
export function person({ vest = 'vest', helmet = 'helmet', trousers = 'jeans' } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const limb = (w, h, d, mat, x, y, z) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.add(mesh(new BoxBatch().add(0, -h / 2, 0, w, h, d).build(), mat));
    g.add(pivot);
    return pivot;
  };
  const legL = limb(0.17, 0.86, 0.17, M[trousers], 0, 0.88, 0.1);
  const legR = limb(0.17, 0.86, 0.17, M[trousers], 0, 0.88, -0.1);
  const armL = limb(0.11, 0.6, 0.11, M[vest], 0, 1.46, 0.27);
  const armR = limb(0.11, 0.6, 0.11, M[vest], 0, 1.46, -0.27);
  g.add(rbox(0.26, 0.62, 0.42, 0.06, M[vest], { pos: [0, 1.18, 0] }));
  g.add(mesh(new THREE.SphereGeometry(0.115, 14, 10), M.skin, { pos: [0.01, 1.62, 0] }));
  const hat = mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, 6.283, 0, Math.PI / 2), M[helmet], { pos: [0, 1.65, 0] });
  hat.scale.set(1.08, 0.85, 1);
  g.add(hat);
  g.add(cyl(0.16, 0.02, M[helmet], { seg: 14, pos: [0.04, 1.655, 0] }));
  // kneel (0..1): the legs fold back and the body comes down and leans forward. The caller gives the
  // height of the ground he kneels on (`ground`), since this moves the whole figure.
  g.pose = ({ walk = null, armL: aL = null, armR: aR = null, kneel = null, ground = 0 } = {}) => {

    if (walk !== null) {
      const s = Math.sin(walk) * 0.5;
      legL.rotation.z = s;
      legR.rotation.z = -s;
      if (aL === null) armL.rotation.z = -s * 0.7;
      if (aR === null) armR.rotation.z = s * 0.7;
    }
    if (aL !== null) armL.rotation.z = aL;
    if (aR !== null) armR.rotation.z = aR;
    if (kneel !== null) {
      if (kneel > 0) legL.rotation.z = legR.rotation.z = -1.3 * kneel;
      legL.scale.y = legR.scale.y = 1 - 0.38 * kneel; // the thighs are under the body
      g.position.y = ground - 0.7 * kneel;
      g.rotation.z = -0.3 * kneel;
    }
  };
  g.limbs = { legL, legR, armL, armR };
  return g;
}

/** A person that walks along drives; the legs follow the distance walked. */
export function walker(A, opts = {}) {
  const p = person(opts);
  const m = new Mover(p, { ground: opts.ground || null, length: 0.3 });
  m.arms = { L: null, R: null }; // set to hold the arms in a pose
  m.onMove = () => {
    const moving = Math.abs(m.speed) > 0.02;
    p.pose({ walk: moving ? m.dist * (opts.stride || 2.0) : 0, armL: m.arms.L, armR: m.arms.R });
    p.rotation.z = 0; // people stay upright on slopes
  };
  run(A, m);
  m.kind = 'walker';
  return m;
}

/** A surveyor's instrument on a tripod, 1.5 m high. */
export function tripod() {
  const M = mats();
  const b = new BoxBatch();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    b.bar([Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [0, 1.32, 0], 0.045);
  }
  const g = group([b.mesh(M.wood)]);
  g.add(rbox(0.2, 0.24, 0.17, 0.03, M.yellow, { pos: [0, 1.47, 0] }));
  g.add(cyl(0.05, 0.14, M.black, { axis: 'x', seg: 12, pos: [0.13, 1.5, 0] }));
  g.add(cyl(0.09, 0.05, M.greyDark, { seg: 12, pos: [0, 1.34, 0] }));
  return g;
}

/** A marking stake: a wooden peg with a red top. */
export function stake(h = 0.6) {
  const M = mats();
  const g = new THREE.Group();
  g.add(mesh(new BoxBatch().add(0, h / 2 - 0.06, 0, 0.05, h, 0.05).build(), M.wood));
  g.add(mesh(new BoxBatch().add(0, h - 0.02, 0, 0.055, 0.1, 0.055).build(), M.red));
  return g;
}


/**
 * Water from a hose: a fan of thin jets that arc down to the floor, with drops running
 * along them. The nozzle is at the group's origin and points along local +x; `drop` is how
 * far below the nozzle the water lands. Call `update(t)` on every frame it is seen.
 */
export function waterSpray(A, { drop = 1.05, reach = 2.4, jets = 9 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xd4ecff, transparent: true, opacity: 0.8, depthWrite: false });
  const curves = [];
  for (let i = 0; i < jets; i++) {
    const u = jets === 1 ? 0 : i / (jets - 1) - 0.5;
    const yaw = u * 0.5;
    const r = reach * (0.82 + 0.18 * Math.cos(i * 2.1));
    const up = 0.16 + 0.1 * Math.sin(i * 1.7);
    const end = new THREE.Vector3(Math.cos(yaw) * r, -drop, Math.sin(yaw) * r);
    const mid = new THREE.Vector3(Math.cos(yaw) * r * 0.55, up + 0.25, Math.sin(yaw) * r * 0.55);
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), mid, end);
    curves.push(c);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.011, 5), mat));
  }
  const N = jets * 5;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshBasicMaterial({ color: 0xf2faff }), N);
  drops.frustumCulled = false;
  g.add(drops);
  // where the water lands, the floor is wet
  const wet = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x33434d, transparent: true, opacity: 0.28, depthWrite: false }));
  wet.rotation.x = -Math.PI / 2;
  wet.scale.set(reach * 0.32, reach * 0.5, 1);
  wet.position.set(reach * 0.92, -drop + 0.012, 0);
  g.add(wet);
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  g.update = (t) => {
    for (let i = 0; i < N; i++) {
      const c = curves[i % jets];
      const s = (t * 1.5 + i * 0.137) % 1;
      c.getPoint(s, v);
      m4.makeTranslation(v.x, v.y, v.z);
      drops.setMatrixAt(i, m4);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  A.each((t) => {
    let vis = g.visible;
    for (let p = g.parent; p && vis; p = p.parent) vis = p.visible;
    if (vis) g.update(t);
  });
  return g;
}
