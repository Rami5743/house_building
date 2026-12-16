// Earth-moving machines. Each faces local +x, stands on y = 0, and is driven
// as a Mover. Their working parts follow a few numbers in `m.state`, which the
// chapters animate.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl, profile, mound } from './geo.js';
import { mats } from './mats.js';
import { Mover, run } from './mover.js';
import { wheel } from './vehicles.js';

/**
 * A crawler track: a belt around two end wheels. Returns { g, turn(dist) }.
 * len is the distance between the end wheels' centres, h the belt height.
 */
function track(len, h, w, M) {
  const g = new THREE.Group();
  const r = h / 2;
  // the belt: a flat stadium
  const sh = new THREE.Shape();
  sh.absarc(len / 2, r, r, -Math.PI / 2, Math.PI / 2, false);
  sh.absarc(-len / 2, r, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  sh.closePath();
  const belt = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 10 });
  belt.translate(0, 0, -w / 2);
  g.add(mesh(belt, M.rubber));
  // pads along the belt, in a group that slides to show it running
  const pitch = 0.22;
  const n = Math.ceil((len + pitch) / pitch);
  const padsTop = new BoxBatch();
  const padsBot = new BoxBatch();
  for (let i = 0; i < n; i++) {
    padsTop.add(-len / 2 + i * pitch, h + 0.015, 0, 0.1, 0.04, w + 0.04);
    padsBot.add(-len / 2 + i * pitch, -0.01, 0, 0.1, 0.04, w + 0.04);
  }
  const top = padsTop.mesh(M.steelDark);
  const bot = padsBot.mesh(M.steelDark);
  g.add(top, bot);
  // wheels inside the belt
  const hubs = [];
  for (const x of [-len / 2, len / 2]) {
    const hub = new THREE.Group();
    hub.position.set(x, r, 0);
    hub.add(cyl(r * 0.72, w + 0.06, M.yellowDark, { axis: 'z', seg: 14 }));
    const sp = new BoxBatch();
    for (let i = 0; i < 4; i++) sp.add(0, 0, 0, r * 1.25, 0.07, w + 0.08, 0, new THREE.Matrix4().makeRotationZ((i * Math.PI) / 4));
    hub.add(sp.mesh(M.greyDark));
    g.add(hub);
    hubs.push(hub);
  }
  const rollers = new BoxBatch();
  for (let x = -len / 2 + 0.5; x < len / 2 - 0.3; x += 0.5) rollers.add(x, 0.16, 0, 0.26, 0.26, w + 0.05);
  g.add(rollers.mesh(M.greyDark));
  g.add(mesh(new BoxBatch().add(0, r, 0, len * 0.86, h * 0.36, w * 0.7).build(), M.yellowDark));
  const turn = (dist) => {
    const s = ((dist % pitch) + pitch) % pitch;
    top.position.x = s - pitch;
    bot.position.x = -s;
    for (const hub of hubs) hub.rotation.z = -dist / r;
  };
  return { g, turn };
}

function driven(A, g, { ground, length, onDist }) {
  const m = new Mover(g, { ground, length });
  m.onMove = () => onDist(m.dist);
  run(A, m);
  return m;
}

// ---- bulldozer -----------------------------------------------------------------------

/** A bulldozer. state.blade: height of the blade above the ground (0 = cutting). */
export function dozer(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const tracks = [];
  for (const s of [1, -1]) {
    const t = track(2.9, 0.86, 0.56, M);
    t.g.position.set(-0.1, 0, s * 1.05);
    g.add(t.g);
    tracks.push(t);
  }
  // body, engine hood and cab
  g.add(rbox(3.1, 0.75, 1.5, 0.08, M.yellow, { pos: [-0.1, 1.05, 0] }));
  g.add(rbox(1.7, 0.85, 1.25, 0.1, M.yellow, { pos: [0.75, 1.8, 0] }));
  g.add(rbox(0.06, 0.6, 1.0, 0.02, M.black, { pos: [1.61, 1.8, 0] })); // radiator grille
  g.add(rbox(1.25, 1.2, 1.4, 0.08, M.glassDark, { pos: [-0.85, 2.02, 0] }));
  const cabFrame = new BoxBatch();
  for (const [x, z] of [[-0.25, 0.68], [-0.25, -0.68], [-1.45, 0.68], [-1.45, -0.68]]) cabFrame.add(x, 2.02, z, 0.1, 1.24, 0.1);
  cabFrame.add(-0.85, 2.68, 0, 1.5, 0.12, 1.62);
  g.add(cabFrame.mesh(M.yellow));
  g.add(cyl(0.07, 0.9, M.steelDark, { seg: 10, pos: [1.1, 2.6, 0.38] }));
  g.add(rbox(0.9, 0.5, 1.3, 0.06, M.yellowDark, { pos: [-1.8, 1.55, 0] })); // fuel tank at the back
  // the blade and its push arms
  const blade = new THREE.Group();
  const bladeGeo = new THREE.CylinderGeometry(1.5, 1.5, 3.5, 14, 1, true, Math.PI * 1.5 - 0.42, 0.84);
  bladeGeo.rotateX(Math.PI / 2);
  const face = mesh(bladeGeo, M.steel);
  face.material = M.steel.clone();
  face.material.side = THREE.DoubleSide;
  face.position.set(1.5 + 0.02, 0.62, 0);
  blade.add(face);
  blade.add(mesh(new BoxBatch().add(-0.08, 0.62, 0, 0.12, 1.2, 3.5).build(), M.yellow));
  blade.add(mesh(new BoxBatch().add(0.02, 0.04, 0, 0.16, 0.08, 3.52).build(), M.steelDark));
  const arms = new BoxBatch();
  for (const s of [1, -1]) arms.span(-2.3, 0.28, s * 1.42, 0, 0.5, s * 1.56);
  blade.add(arms.mesh(M.yellowDark));
  blade.position.set(2.45, 0, 0);
  g.add(blade);
  // the soil the blade carries
  const heap = mound(0.9, 0.85, 1.75, M.soil, 3);
  heap.position.set(2.95, 0, 0);
  g.add(heap);

  const m = driven(A, g, { ground, length: 2.9, onDist: (d) => tracks.forEach((t) => t.turn(d)) });
  m.state = { blade: 0.5, heap: 0 };
  A.each(() => {
    blade.position.y = m.state.blade;
    heap.visible = m.state.heap > 0.02;
    heap.scale.set(0.6 + 0.4 * m.state.heap, Math.max(0.01, m.state.heap), 1);
  });
  return m;
}

// ---- wheel loader ---------------------------------------------------------------------

/**
 * A wheel loader. state.lift (0 down .. 1 up), state.tilt (radians, positive
 * rolls the bucket back; negative dumps), state.load (0..1 soil in the bucket).
 */
export function loader(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const wheels = [];
  for (const x of [1.45, -1.45]) {
    for (const z of [1.1, -1.1]) {
      const w = wheel(0.78, 0.6, M);
      w.position.set(x, 0.78, z);
      g.add(w);
      wheels.push(w);
    }
  }
  // rear body with the engine, the cab, the front frame
  g.add(rbox(2.5, 1.15, 1.9, 0.12, M.yellow, { pos: [-1.55, 1.75, 0] }));
  g.add(rbox(0.06, 0.8, 1.5, 0.02, M.black, { pos: [-2.82, 1.75, 0] }));
  g.add(rbox(1.0, 0.5, 2.3, 0.1, M.greyDark, { pos: [-2.5, 1.0, 0] })); // counterweight
  g.add(rbox(1.3, 1.35, 1.5, 0.1, M.glassDark, { pos: [-0.35, 2.85, 0] }));
  const frame = new BoxBatch();
  for (const [x, z] of [[0.28, 0.72], [0.28, -0.72], [-0.98, 0.72], [-0.98, -0.72]]) frame.add(x, 2.85, z, 0.1, 1.4, 0.1);
  frame.add(-0.35, 3.58, 0, 1.55, 0.12, 1.75);
  g.add(frame.mesh(M.yellow));
  g.add(rbox(1.5, 0.9, 1.3, 0.1, M.yellow, { pos: [0.9, 1.45, 0] }));
  g.add(cyl(0.07, 0.8, M.steelDark, { seg: 10, pos: [-2.0, 2.7, 0.5] }));
  const guards = new BoxBatch();
  for (const x of [1.45, -1.45]) for (const z of [1.1, -1.1]) guards.add(x, 1.66, z, 1.5, 0.08, 0.66);
  g.add(guards.mesh(M.yellowDark));
  // the lift arms: hinged on the front frame
  const ARM = 3.0;
  const armPivot = new THREE.Group();
  armPivot.position.set(0.75, 2.0, 0);
  const arms = new BoxBatch();
  for (const s of [1, -1]) arms.add(ARM / 2, 0, s * 0.72, ARM, 0.3, 0.16);
  arms.add(ARM * 0.55, 0, 0, 0.2, 0.2, 1.5);
  armPivot.add(arms.mesh(M.yellow));
  // the bucket, hinged at the end of the arms
  const bucket = new THREE.Group();
  bucket.position.x = ARM;
  const W = 2.7;
  const shell = new BoxBatch();
  shell.add(0.62, -0.03, 0, 1.3, 0.07, W); // floor with the cutting edge
  shell.add(-0.02, 0.5, 0, 0.07, 1.1, W); // back
  bucket.add(shell.mesh(M.yellow));
  for (const s of [1, -1]) {
    const side = profile([[0, 0], [1.25, 0], [0, 1.05]], 0.07, M.yellow, { pos: [0, 0, s * (W / 2 - 0.035)] });
    bucket.add(side);
  }
  bucket.add(mesh(new BoxBatch().add(1.25, -0.03, 0, 0.12, 0.05, W).build(), M.steelDark));
  const soil = mound(0.62, 0.62, W / 2 - 0.12, M.soil, 9);
  soil.position.set(0.5, 0.02, 0);
  bucket.add(soil);
  armPivot.add(bucket);
  g.add(armPivot);

  const m = driven(A, g, {
    ground,
    length: 2.9,
    onDist: (d) => {
      for (const w of wheels) w.rotation.z = -d / 0.78;
    },
  });
  m.state = { lift: 0, tilt: 0.1, load: 0 };
  const DOWN = -0.7; // arm angle with the bucket on the ground
  const UP = 0.55;
  A.each(() => {
    const a = DOWN + (UP - DOWN) * m.state.lift;
    armPivot.rotation.z = a;
    bucket.rotation.z = -a + m.state.tilt; // the bucket keeps its attitude as the arms rise
    soil.visible = m.state.load > 0.02;
    soil.scale.set(0.7 + 0.3 * m.state.load, Math.max(0.01, m.state.load), 1);
  });
  return m;
}
