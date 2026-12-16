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

// ---- excavator -------------------------------------------------------------------------

/** Lay a unit-height cylinder (or any mesh that is 1 long in y) from a to b, both in the x-y plane. */
function link(obj, ax, ay, bx, by) {
  obj.position.set((ax + bx) / 2, (ay + by) / 2, obj.position.z);
  obj.scale.y = Math.hypot(bx - ax, by - ay);
  obj.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
}

/**
 * A crawler excavator. The upper part turns on the tracks and carries a
 * two-part arm with a bucket. state:
 *   swing   radians the upper part is turned (positive = to the machine's left)
 *   reach   horizontal distance from the turning axis to the bucket's hinge
 *   height  height of the bucket's hinge above the ground
 *   curl    0 = bucket open (digging in, or emptying), 1 = curled up with its load
 *   load    0..1 soil in the bucket
 */
export function excavator(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const tracks = [];
  for (const s of [1, -1]) {
    const t = track(3.3, 0.82, 0.6, M);
    t.g.position.set(0, 0, s * 1.1);
    g.add(t.g);
    tracks.push(t);
  }
  g.add(mesh(new BoxBatch().add(0, 0.5, 0, 1.9, 0.45, 2.0).build(), M.greyDark));
  g.add(cyl(0.75, 0.24, M.greyDark, { seg: 20, pos: [0, 0.84, 0] }));

  const upper = new THREE.Group();
  upper.position.y = 0.95;
  g.add(upper);
  upper.add(rbox(3.9, 0.3, 2.6, 0.06, M.yellowDark, { pos: [-0.45, 0.15, 0] }));
  upper.add(rbox(2.1, 1.1, 2.6, 0.12, M.yellow, { pos: [-1.35, 0.85, 0] })); // engine housing
  upper.add(rbox(0.55, 0.95, 2.55, 0.14, M.greyDark, { pos: [-2.35, 0.72, 0] })); // counterweight
  upper.add(rbox(1.5, 0.8, 0.95, 0.08, M.yellow, { pos: [0.45, 0.7, 0.82] })); // tank beside the boom
  upper.add(cyl(0.07, 0.7, M.steelDark, { seg: 10, pos: [-1.6, 1.7, 0.7] }));
  // cab on the left
  upper.add(rbox(1.5, 1.55, 1.0, 0.08, M.glassDark, { pos: [0.55, 1.08, -0.78] }));
  const cab = new BoxBatch();
  for (const [x, z] of [[1.27, -0.3], [1.27, -1.26], [-0.17, -0.3], [-0.17, -1.26]]) cab.add(x, 1.08, z, 0.09, 1.58, 0.09);
  cab.add(0.55, 1.9, -0.78, 1.6, 0.1, 1.1);
  cab.add(0.55, 0.36, -0.78, 1.56, 0.14, 1.04);
  upper.add(cab.mesh(M.yellow));

  // the arm, in the plane z = 0.1 of the upper part
  const P0 = [0.55, 0.75]; // boom foot, in the upper part's frame
  const L1 = 4.9;
  const L2 = 2.7;
  const arm = new THREE.Group();
  arm.position.z = 0.12;
  upper.add(arm);
  const boom = new THREE.Group();
  boom.position.set(P0[0], P0[1], 0);
  boom.add(profile([[-0.1, -0.26], [-0.1, 0.26], [2.2, 0.95], [L1, 0.2], [L1, -0.16], [2.3, 0.36]], 0.42, M.yellow));
  arm.add(boom);
  const stick = new THREE.Group();
  stick.add(profile([[-0.75, 0.1], [-0.2, 0.34], [L2, 0.13], [L2, -0.13], [-0.1, -0.24], [-0.75, -0.1]], 0.34, M.yellow));
  arm.add(stick);
  const bucket = new THREE.Group();
  const W = 1.15;
  const SIDE = [[0.12, 0.12], [0.14, -0.7], [-0.12, -1.0], [-0.8, -0.96], [-0.32, 0.12]];
  for (const s of [1, -1]) bucket.add(profile(SIDE, 0.05, M.steelDark, { pos: [0, 0, s * (W / 2 - 0.025)] }));
  const shell = new BoxBatch();
  shell.bar([0.12, 0.12, 0], [0.14, -0.7, 0], 0.05, W);
  shell.bar([0.14, -0.7, 0], [-0.12, -1.0, 0], 0.05, W);
  shell.bar([-0.12, -1.0, 0], [-0.8, -0.96, 0], 0.05, W);
  shell.bar([0.12, 0.1, 0], [-0.32, 0.1, 0], 0.06, W * 0.5);
  bucket.add(shell.mesh(M.steelDark));
  const teeth = new BoxBatch();
  for (let i = 0; i < 5; i++) teeth.bar([-0.76, -0.96, -W / 2 + 0.12 + i * ((W - 0.24) / 4)], [-0.98, -0.93, -W / 2 + 0.12 + i * ((W - 0.24) / 4)], 0.07);
  bucket.add(teeth.mesh(M.steel));
  const soil = mound(0.42, 0.42, W / 2 - 0.08, M.soil, 17);
  soil.rotation.z = Math.PI / 4;
  soil.position.set(-0.2, -0.52, 0);
  bucket.add(soil);
  arm.add(bucket);
  // hydraulic rams: two under the boom, one on top of it, one on the stick
  const rams = [];
  const ram = (z, r = 0.075) => {
    const c = cyl(r, 1, M.chrome, { seg: 10 });
    c.position.z = z;
    arm.add(c);
    return c;
  };
  const ramBoomA = ram(0.3);
  const ramBoomB = ram(-0.3);
  const ramStick = ram(0, 0.085);
  const ramBucket = ram(0, 0.065);
  rams.push(ramBoomA, ramBoomB, ramStick, ramBucket);

  const m = driven(A, g, { ground, length: 3.3, onDist: (d) => tracks.forEach((t) => t.turn(d)) });
  m.state = { swing: 0, reach: 4.2, height: 2.2, curl: 0.8, load: 0 };
  m.upper = upper;
  const OPEN = 1.4; // bucket angle when open, radians
  const CURLED = -0.9;
  const sync = () => {
    const { swing, reach, height, curl, load } = m.state;
    upper.rotation.y = swing;
    // two-link reach from the boom foot to the bucket hinge
    const dx = reach - P0[0];
    const dy = height - upper.position.y - P0[1];
    const D = Math.min(L1 + L2 - 0.05, Math.max(L1 - L2 + 0.3, Math.hypot(dx, dy)));
    const a = Math.atan2(dy, dx);
    const t1 = a + Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D));
    const ex = P0[0] + L1 * Math.cos(t1);
    const ey = P0[1] + L1 * Math.sin(t1);
    const tx = P0[0] + D * Math.cos(a);
    const ty = P0[1] + D * Math.sin(a);
    const t2 = Math.atan2(ty - ey, tx - ex);
    boom.rotation.z = t1;
    stick.position.set(ex, ey, 0);
    stick.rotation.z = t2;
    const phi = OPEN + (CURLED - OPEN) * curl;
    bucket.position.set(tx, ty, 0);
    bucket.rotation.z = phi;
    soil.visible = load > 0.03;
    soil.scale.setScalar(Math.max(0.01, 0.5 + 0.5 * load));
    // rams
    const c1 = Math.cos(t1);
    const s1 = Math.sin(t1);
    const bx = P0[0] + 2.0 * c1 - 0.5 * s1;
    const by = P0[1] + 2.0 * s1 + 0.5 * c1;
    link(ramBoomA, P0[0] + 0.75, P0[1] - 0.45, bx, by);
    link(ramBoomB, P0[0] + 0.75, P0[1] - 0.45, bx, by);
    const hx = P0[0] + 2.3 * c1 - 1.0 * s1; // on the hump of the boom
    const hy = P0[1] + 2.3 * s1 + 1.0 * c1;
    const c2 = Math.cos(t2);
    const s2 = Math.sin(t2);
    link(ramStick, hx, hy, ex - 0.7 * c2, ey - 0.7 * s2);
    link(ramBucket, ex + 0.5 * c2 - 0.36 * s2, ey + 0.5 * s2 + 0.36 * c2, tx + 0.3 * Math.cos(phi + 1.2), ty + 0.3 * Math.sin(phi + 1.2));
  };
  A.each(sync);
  return m;
}

// ---- roller ----------------------------------------------------------------------------

/** A single-drum vibrating roller. state.vib: 0..1, how hard the drum shakes. */
export function roller(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const R = 0.75;
  const drum = new THREE.Group();
  drum.position.set(1.55, R, 0);
  drum.add(cyl(R, 2.1, M.steel, { axis: 'z', seg: 28 }));
  drum.add(cyl(R * 0.45, 2.14, M.yellowDark, { axis: 'z', seg: 14 }));
  const marks = new BoxBatch();
  for (let i = 0; i < 3; i++) marks.add(0, 0, 0, R * 1.5, 0.1, 2.16, 0, new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3));
  drum.add(marks.mesh(M.yellowDark));
  g.add(drum);
  // the yoke round the drum
  const yoke = new BoxBatch();
  for (const s of [1, -1]) yoke.span(0.55, 0.55, s * 1.1, 2.5, 0.95, s * 1.22);
  yoke.span(2.4, 0.55, -1.22, 2.55, 0.95, 1.22);
  yoke.span(0.45, 0.55, -1.22, 0.62, 1.25, 1.22);
  g.add(yoke.mesh(M.yellow));
  // rear part: engine, cab, two tyres
  const wheels = [];
  for (const s of [1, -1]) {
    const w = wheel(0.72, 0.55, M);
    w.position.set(-1.35, 0.72, s * 0.85);
    g.add(w);
    wheels.push(w);
  }
  g.add(rbox(1.9, 0.95, 1.5, 0.12, M.yellow, { pos: [-1.55, 1.55, 0] }));
  g.add(rbox(0.06, 0.6, 1.1, 0.02, M.black, { pos: [-2.52, 1.55, 0] }));
  g.add(rbox(1.3, 0.5, 1.5, 0.08, M.yellowDark, { pos: [-0.1, 1.25, 0] }));
  g.add(rbox(1.15, 1.25, 1.35, 0.08, M.glassDark, { pos: [-0.25, 2.1, 0] }));
  const cab = new BoxBatch();
  for (const [x, z] of [[0.3, 0.65], [0.3, -0.65], [-0.8, 0.65], [-0.8, -0.65]]) cab.add(x, 2.1, z, 0.09, 1.28, 0.09);
  cab.add(-0.25, 2.78, 0, 1.35, 0.1, 1.55);
  g.add(cab.mesh(M.yellow));
  g.add(cyl(0.06, 0.7, M.steelDark, { seg: 10, pos: [-1.9, 2.3, 0.45] }));

  const m = driven(A, g, {
    ground,
    length: 2.9,
    onDist: (d) => {
      drum.rotation.z = -d / R;
      for (const w of wheels) w.rotation.z = -d / 0.72;
    },
  });
  m.state = { vib: 0 };
  A.each((t) => {
    drum.position.y = R + m.state.vib * 0.02 * Math.sin(t * 75);
  });
  return m;
}

// ---- piling rig -------------------------------------------------------------------------

/** A spiral auger of radius r and length len, its tip at the origin, pointing down. */
export function auger(r, len, M = mats()) {
  const g = new THREE.Group();
  g.add(cyl(0.075, len, M.steelDark, { seg: 10, pos: [0, len / 2, 0] }));
  const b = new BoxBatch();
  const pitch = 0.5;
  const per = 14;
  const n = Math.floor(((len - 0.25) / pitch) * per);
  const w = (2 * Math.PI * r * 0.62) / per + 0.03;
  for (let i = 0; i < n; i++) {
    const a = (i / per) * Math.PI * 2;
    const m = new THREE.Matrix4()
      .makeRotationY(-a)
      .multiply(new THREE.Matrix4().makeTranslation(r * 0.56, 0.2 + (i / per) * pitch, 0))
      .multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(pitch, 2 * Math.PI * r * 0.6)));
    b.add(0, 0, 0, r * 0.92, 0.035, w, 0, m);
  }
  g.add(b.mesh(M.steelDark));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 8), M.steel);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.05;
  tip.castShadow = true;
  g.add(tip);
  return g;
}

/**
 * A crawler piling rig: a tall mast at the front carries a rotary head and a
 * telescopic bar (the kelly) with an auger at its end. The drilling axis is
 * at local x = AXIS; the auxiliary rope hangs AUX in front of the machine's centre.
 * state:
 *   mast   0 = laid back for travel, 1 = upright
 *   depth  height of the auger's tip above the ground the rig stands on (negative = in the hole)
 *   spin   radians the auger has turned
 *   soil   0..1 soil carried on the auger
 *   aux    height of the auxiliary hook above the ground
 */
export function pilingRig(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const tracks = [];
  for (const s of [1, -1]) {
    const t = track(3.5, 0.85, 0.6, M);
    t.g.position.set(-0.2, 0, s * 0.95); // narrow, to pass between the piles at the foot of the ramp
    g.add(t.g);
    tracks.push(t);
  }
  g.add(mesh(new BoxBatch().add(-0.2, 0.55, 0, 2.2, 0.5, 1.8).build(), M.greyDark));
  g.add(rbox(4.4, 0.3, 2.6, 0.06, M.greyDark, { pos: [-0.7, 1.1, 0] }));
  g.add(rbox(2.6, 1.35, 2.6, 0.12, M.blue, { pos: [-1.55, 1.95, 0] })); // engine and winches
  g.add(rbox(0.6, 1.1, 2.55, 0.14, M.greyDark, { pos: [-2.9, 1.8, 0] })); // counterweight
  g.add(rbox(1.5, 1.6, 1.05, 0.08, M.glassDark, { pos: [0.75, 2.05, -0.75] })); // cab
  const cab = new BoxBatch();
  for (const [x, z] of [[1.47, -0.25], [1.47, -1.25], [0.03, -0.25], [0.03, -1.25]]) cab.add(x, 2.05, z, 0.09, 1.62, 0.09);
  cab.add(0.75, 2.9, -0.75, 1.6, 0.1, 1.15);
  g.add(cab.mesh(M.blue));
  g.add(cyl(0.07, 0.7, M.steelDark, { seg: 10, pos: [-1.9, 2.95, 0.8] }));

  const AXIS = 4.5;
  const AUX = 5.6;
  const PIV = [3.2, 1.3];
  const H = 16;
  const mast = new THREE.Group();
  mast.position.set(PIV[0], PIV[1], 0);
  g.add(mast);
  const col = new BoxBatch();
  col.span(-0.05, -0.3, -0.3, 0.5, H - PIV[1], 0.3);
  col.span(-0.3, H - PIV[1], -0.35, AUX - PIV[0] + 0.25, H - PIV[1] + 0.4, 0.35); // the head with its sheaves
  col.span(0.5, -0.3, -0.12, 0.62, H - PIV[1] - 1, 0.12); // guide rail
  mast.add(col.mesh(M.white));
  mast.add(mesh(new BoxBatch().span(-0.4, -0.5, -0.5, 1.1, -0.2, 0.5).build(), M.greyDark));
  const ax = AXIS - PIV[0];
  const head = new THREE.Group(); // the rotary head, sliding on the mast
  head.add(rbox(0.95, 0.8, 0.95, 0.06, M.red, { pos: [0, 0, 0] }));
  head.add(mesh(new BoxBatch().add(-0.55, 0, 0, 0.4, 0.5, 0.5).build(), M.greyDark));
  head.position.x = ax;
  mast.add(head);
  const kelly = cyl(0.13, 1, M.steel, { seg: 12 });
  kelly.position.x = ax;
  mast.add(kelly);
  const rope = cyl(0.03, 1, M.black, { seg: 6 });
  rope.position.x = ax;
  mast.add(rope);
  const LEN = 2.4;
  const bit = auger(0.3, LEN, M);
  bit.position.x = ax;
  mast.add(bit);
  const soil = cyl(0.31, LEN - 0.5, M.soilDeep, { seg: 12, pos: [0, LEN / 2, 0] });
  bit.add(soil);
  const auxRope = cyl(0.02, 1, M.black, { seg: 6 });
  auxRope.position.x = AUX - PIV[0];
  mast.add(auxRope);
  const hook = mesh(new BoxBatch().add(0, 0.12, 0, 0.16, 0.34, 0.12).build(), M.yellow);
  hook.position.x = AUX - PIV[0];
  mast.add(hook);
  // two rams hold the mast
  const rams = [0.45, -0.45].map((z) => {
    const c = cyl(0.09, 1, M.chrome, { seg: 10 });
    c.position.z = z;
    g.add(c);
    return c;
  });

  const m = driven(A, g, { ground, length: 3.5, onDist: (d) => tracks.forEach((t) => t.turn(d)) });
  m.state = { mast: 0, depth: 1.0, spin: 0, soil: 0, aux: 13 };
  m.AXIS = AXIS;
  m.AUX = AUX;
  m.mastGroup = mast;
  m.bit = bit;
  const top = H - PIV[1] - 0.1;
  A.each(() => {
    const s = m.state;
    const lean = (1 - s.mast) * 1.22;
    mast.rotation.z = lean;
    const tip = s.depth - PIV[1]; // in the mast's frame
    bit.position.y = tip;
    bit.rotation.y = s.spin;
    soil.visible = s.soil > 0.03;
    soil.scale.set(1, Math.max(0.05, s.soil), 1);
    const k0 = tip + LEN;
    const k1 = Math.min(top - 0.6, k0 + 13);
    kelly.position.y = (k0 + k1) / 2;
    kelly.scale.y = Math.max(0.01, k1 - k0);
    rope.position.y = (k1 + top) / 2;
    rope.scale.y = Math.max(0.01, top - k1);
    head.position.y = Math.min(6.5, Math.max(1.0, k0 + 0.9));
    const hy = s.aux - PIV[1];
    hook.position.y = hy;
    auxRope.position.y = (hy + 0.3 + top) / 2;
    auxRope.scale.y = Math.max(0.01, top - hy - 0.3);
    // the rams, from the body to a point 5 m up the mast
    const c = Math.cos(lean);
    const sn = Math.sin(lean);
    for (const r of rams) link(r, 1.4, 2.3, PIV[0] - 5 * sn, PIV[1] + 5 * c);
  });
  return m;
}
