// Earth-moving machines. Each faces local +x, stands on y = 0, and is driven
// as a Mover. Their working parts follow a few numbers in `m.state`, which the
// chapters animate.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl, profile, mound, sweep, pushedHeap } from './geo.js';
import { mats } from './mats.js';
import { Mover, run } from './mover.js';
import { wheel } from './vehicles.js';

/**
 * A crawler track: steel shoes that run round a rear sprocket and a front idler.
 * Returns { g, turn(dist) }. len is the distance between the two end wheels'
 * centres, h the height of the whole loop, w its width.
 */
function track(len, h, w, M) {
  const g = new THREE.Group();
  const cy = h / 2;
  const R = h / 2 - 0.045; // the path of the shoes' plates
  const P = 2 * len + 2 * Math.PI * R;
  const n = Math.round(P / 0.2);
  const pitch = P / n;
  // one shoe: a plate with a rib across it (local y points out of the loop)
  const shoeGeo = new BoxBatch().add(0, 0, 0, pitch * 0.93, 0.035, w).add(pitch * 0.28, 0.035, 0, 0.035, 0.045, w).build();
  const shoes = new THREE.InstancedMesh(shoeGeo, M.steelDark, n);
  shoes.castShadow = true;
  shoes.receiveShadow = true;
  shoes.frustumCulled = false;
  g.add(shoes);
  // the chain of links under the shoes
  const sh = new THREE.Shape();
  sh.absarc(len / 2, cy, R - 0.02, -Math.PI / 2, Math.PI / 2, false);
  sh.absarc(-len / 2, cy, R - 0.02, Math.PI / 2, (3 * Math.PI) / 2, false);
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(len / 2, cy, R - 0.09, -Math.PI / 2, Math.PI / 2, false);
  hole.absarc(-len / 2, cy, R - 0.09, Math.PI / 2, (3 * Math.PI) / 2, false);
  hole.closePath();
  sh.holes.push(hole);
  const chain = new THREE.ExtrudeGeometry(sh, { depth: w * 0.42, bevelEnabled: false, curveSegments: 10 });
  chain.translate(0, 0, (-w * 0.42) / 2);
  g.add(mesh(chain, M.black));
  // the sprocket that drives the track (rear) and the idler wheel (front)
  const hubs = [];
  const wheelAt = (x, toothed) => {
    const hub = new THREE.Group();
    hub.position.set(x, cy, 0);
    hub.add(cyl(R - 0.1, w * 0.36, M.greyDark, { axis: 'z', seg: 18 }));
    hub.add(cyl(R * 0.42, w * 0.5, M.yellowDark, { axis: 'z', seg: 14 }));
    const sp = new BoxBatch();
    if (toothed) for (let i = 0; i < 9; i++) sp.add(0, 0, 0, 2 * (R - 0.035), 0.07, w * 0.2, 0, new THREE.Matrix4().makeRotationZ((i * Math.PI) / 9));
    else for (let i = 0; i < 3; i++) sp.add(0, 0, 0, 2 * (R - 0.14), 0.09, w * 0.4, 0, new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3));
    hub.add(sp.mesh(toothed ? M.steelDark : M.greyDark));
    g.add(hub);
    hubs.push(hub);
  };
  wheelAt(-len / 2, true);
  wheelAt(len / 2, false);
  // the track frame, with the rollers that carry the machine on the chain
  const frame = new BoxBatch();
  frame.add(0, cy - 0.04, 0, len - 2 * R * 0.5, h * 0.3, w * 0.5);
  frame.add(0, cy - 0.16, w * 0.3, len * 0.7, 0.2, 0.03);
  frame.add(0, cy - 0.16, -w * 0.3, len * 0.7, 0.2, 0.03);
  g.add(frame.mesh(M.yellowDark));
  const rollers = new THREE.Group();
  const nr = Math.max(3, Math.round((len - 2 * R * 0.6) / 0.42));
  for (let i = 0; i < nr; i++) {
    const x = -len / 2 + R * 0.75 + ((len - 1.5 * R) * i) / (nr - 1);
    rollers.add(cyl(0.11, w * 0.46, M.greyDark, { axis: 'z', seg: 12, pos: [x, cy - R + 0.15, 0] }));
  }
  for (const x of [-len * 0.2, len * 0.22]) rollers.add(cyl(0.08, w * 0.4, M.greyDark, { axis: 'z', seg: 10, pos: [x, cy + R - 0.12, 0] }));
  g.add(rollers);

  const _mt = new THREE.Matrix4();
  const place = (i, s) => {
    let x;
    let y;
    let phi;
    if (s < len) {
      x = -len / 2 + s;
      y = cy + R;
      phi = 0;
    } else if (s < len + Math.PI * R) {
      const a = (s - len) / R;
      x = len / 2 + R * Math.sin(a);
      y = cy + R * Math.cos(a);
      phi = -a;
    } else if (s < 2 * len + Math.PI * R) {
      x = len / 2 - (s - len - Math.PI * R);
      y = cy - R;
      phi = -Math.PI;
    } else {
      const a = (s - 2 * len - Math.PI * R) / R;
      x = -len / 2 - R * Math.sin(a);
      y = cy - R * Math.cos(a);
      phi = -Math.PI - a;
    }
    _mt.makeRotationZ(phi).setPosition(x, y, 0);
    shoes.setMatrixAt(i, _mt);
  };
  let last = null;
  const turn = (dist) => {
    const off = ((dist % pitch) + pitch) % pitch;
    if (last !== null && Math.abs(off - last) < 1e-5) return;
    last = off;
    for (let i = 0; i < n; i++) place(i, i * pitch + off);
    shoes.instanceMatrix.needsUpdate = true;
    for (const hub of hubs) hub.rotation.z = -dist / R;
  };
  turn(0);
  return { g, turn };
}

function driven(A, g, { ground, length, onDist }) {
  const m = new Mover(g, { ground, length });
  m.onMove = () => onDist(m.dist);
  run(A, m);
  return m;
}

// ---- bulldozer -----------------------------------------------------------------------

// The face of the dozer's blade is an arc of a circle. `back(y)` is where the face is at height
// y, measured from the cutting edge (negative: behind it), for soil that leans on the blade.
const BF = { xc: 3.316, yc: 0.66, r: 1.05 };
const bladeFace = (deg) => [BF.xc - BF.r * Math.cos((deg * Math.PI) / 180), BF.yc + BF.r * Math.sin((deg * Math.PI) / 180)];
export const DOZER_BLADE = {
  edge: 2.5, // the cutting edge, forward of the machine's centre
  reach: 2.7, // the wings stand further forward
  width: 3.44,
  back: (y) => BF.xc - Math.sqrt(Math.max(0, BF.r * BF.r - (Math.min(1.3, y) - BF.yc) ** 2)) - 2.5,
};

/**
 * A bulldozer. state.blade: height of the blade's cutting edge above the ground (0 = cutting),
 * state.heap: 0..1 soil in front of the blade.
 */
export function dozer(A, { ground = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const TL = 2.75;
  const tracks = [];
  for (const s of [1, -1]) {
    const t = track(TL, 0.9, 0.56, M);
    t.g.position.set(-0.15, 0, s * 1.03);
    g.add(t.g);
    tracks.push(t);
  }
  const yel = new BoxBatch();
  const dark = new BoxBatch();
  const blk = new BoxBatch();
  const stl = new BoxBatch();
  // the frame between the tracks, and the fenders over them
  g.add(rbox(3.0, 0.5, 1.48, 0.05, M.yellowDark, { pos: [-0.15, 0.72, 0] }));
  for (const s of [1, -1]) {
    yel.add(-0.75, 1.0, s * 1.03, 2.35, 0.05, 0.62);
    yel.add(-0.75, 0.94, s * 1.33, 2.35, 0.14, 0.03);
  }
  // the engine hood, with louvred side panels
  g.add(rbox(1.6, 0.95, 1.16, 0.12, M.yellow, { pos: [0.95, 1.45, 0] }));
  for (const s of [1, -1]) {
    dark.add(0.92, 1.4, s * 0.582, 1.15, 0.52, 0.02);
    for (let i = 0; i < 6; i++) blk.add(0.47 + i * 0.18, 1.42, s * 0.595, 0.05, 0.36, 0.015);
    blk.add(0.95, 1.83, s * 0.585, 1.3, 0.05, 0.012); // a dark stripe under the hood's edge
  }
  // the radiator guard at the front, with its grille
  g.add(rbox(0.2, 1.22, 1.3, 0.04, M.yellow, { pos: [1.83, 1.44, 0] }));
  blk.add(1.935, 1.5, 0, 0.02, 0.84, 0.98);
  for (let i = 0; i < 6; i++) stl.add(1.95, 1.15 + i * 0.14, 0, 0.02, 0.04, 0.98);
  // exhaust stack and air cleaner
  g.add(cyl(0.055, 0.85, M.steelDark, { seg: 10, pos: [1.15, 2.3, 0.28] }));
  g.add(cyl(0.065, 0.2, M.steelDark, { seg: 10, axis: 'x', pos: [1.09, 2.74, 0.28], rot: [0, 0, 0.35] }));
  g.add(cyl(0.05, 0.14, M.black, { seg: 8, pos: [0.6, 1.98, -0.28] }));
  g.add(cyl(0.11, 0.2, M.black, { seg: 12, pos: [0.6, 2.12, -0.28] }));
  // the cab: a low body, glass all round, pillars and a roof that overhangs
  g.add(rbox(1.5, 0.62, 1.4, 0.05, M.yellow, { pos: [-0.6, 1.3, 0] }));
  g.add(rbox(1.42, 1.02, 1.34, 0.04, M.glassDark, { pos: [-0.6, 2.1, 0] }));
  for (const s of [1, -1]) {
    for (const x of [0.11, -1.31]) yel.add(x, 2.1, s * 0.66, 0.09, 1.04, 0.09);
    yel.add(-0.52, 2.1, s * 0.685, 0.07, 1.04, 0.04);
    yel.add(-0.6, 1.63, s * 0.685, 1.42, 0.05, 0.04);
    stl.bar([0.2, 1.05, s * 0.76], [0.2, 1.95, s * 0.76], 0.035); // a handrail beside the door
    stl.add(-0.1, 1.38, s * 0.71, 0.14, 0.03, 0.03); // door handle
    // work lights under the roof's edge
    for (const x of [0.2, -1.4]) {
      blk.add(x, 2.53, s * 0.5, 0.1, 0.1, 0.16);
    }
  }
  yel.add(-0.6, 2.1, 0.69, 0.02, 1.0, 0.02);
  g.add(rbox(1.74, 0.14, 1.6, 0.05, M.yellow, { pos: [-0.6, 2.68, 0] }));
  const lens = new BoxBatch();
  for (const s of [1, -1]) {
    lens.add(0.255, 2.53, s * 0.5, 0.012, 0.075, 0.13);
    lens.add(-1.455, 2.53, s * 0.5, 0.012, 0.075, 0.13);
  }
  g.add(lens.mesh(M.white, { cast: false }));
  g.add(cyl(0.06, 0.11, M.orange, { seg: 10, pos: [-1.15, 2.8, 0.45] }));
  // the tank behind the cab
  g.add(rbox(0.6, 0.8, 1.36, 0.08, M.yellow, { pos: [-1.65, 1.4, 0] }));
  blk.add(-1.65, 1.82, 0.4, 0.14, 0.05, 0.14); // filler cap
  // the ripper at the back: a beam with teeth, carried high
  dark.add(-2.02, 0.85, 0, 0.16, 0.46, 1.0);
  for (const s of [1, -1]) {
    dark.bar([-2.0, 1.02, s * 0.36], [-2.38, 0.98, s * 0.36], 0.1);
    dark.bar([-2.0, 0.7, s * 0.36], [-2.38, 0.74, s * 0.36], 0.1);
    stl.bar([-1.95, 1.5, s * 0.36], [-2.36, 1.0, s * 0.36], 0.07);
  }
  dark.add(-2.42, 0.86, 0, 0.16, 0.34, 1.36);
  for (const z of [-0.55, 0, 0.55]) {
    g.add(profile([[-2.36, 0.98], [-2.5, 0.98], [-2.56, 0.62], [-2.42, 0.4], [-2.33, 0.46], [-2.42, 0.64]], 0.07, M.steelDark, { pos: [0, 0, z] }));
  }

  // ---- the blade: it hangs on two push arms that pivot on the track frames ----
  const PX = -0.15;
  const PY = 0.5;
  const EDGE = DOZER_BLADE.edge; // the cutting edge, forward of the machine's centre
  const bladeG = new THREE.Group();
  bladeG.position.set(PX, PY, 0);
  const bl = new THREE.Group(); // parts are given in the machine's own coordinates, blade down
  bl.position.set(-PX, -PY, 0);
  bladeG.add(bl);
  // The moldboard is a plate bent like a C: the cutting edge below leans forward into the ground,
  // the middle is hollow and the top curls forward, so that the soil rolls ahead of it instead
  // of spilling over. Its two ends are turned a little forward (wings) and hold the soil in.
  const HW = 1.3; // half the width of the straight part
  const WING = 0.42; // each wing, measured along z
  const FWD = 0.17; // how far forward the end of a wing stands
  const W2 = HW + WING;
  const ST = [[-W2, FWD], [-HW, 0], [HW, 0], [W2, FWD]];
  const dxAt = (z) => (Math.max(0, Math.abs(z) - HW) / WING) * FWD;
  const face = [];
  for (let i = 0; i <= 14; i++) face.push(bladeFace(-39 + (76.5 * i) / 14));
  const TH = 0.075;
  const off = (pts, d) => pts.map((p, j) => {
    const q0 = pts[Math.max(0, j - 1)];
    const q1 = pts[Math.min(pts.length - 1, j + 1)];
    const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
    return [p[0] + (d * (q1[1] - q0[1])) / l, p[1] - (d * (q1[0] - q0[0])) / l];
  });
  const rear = off(face, -TH);
  const K = 11; // up to here the soil has worn the paint off the face
  bl.add(sweep(face.slice(0, K + 1), ST, M.bladeSteel));
  // the painted top of the face, the rolled lip and the whole back
  const lip = [[face[14][0] + 0.03, face[14][1] + 0.05], [rear[14][0] + 0.0, rear[14][1] + 0.06]];
  bl.add(sweep([...face.slice(K), ...lip, ...rear.slice().reverse()], ST, M.yellow));
  const by = new BoxBatch();
  const bd = new BoxBatch();
  const bs = new BoxBatch();
  // the box beams and ribs that stiffen its back
  by.add(2.2, 1.06, 0, 0.17, 0.18, 2 * HW);
  by.add(2.165, 0.3, 0, 0.17, 0.22, 2 * HW);
  by.add(2.13, 0.68, 0, 0.1, 0.56, 0.9); // the plate the lift cylinders pull on
  for (const z of [-1.24, -0.82, 0.82, 1.24]) by.add(2.14, 0.68, z, 0.1, 0.58, 0.06);
  // the cutting edge: hard steel plates bolted on below, and a corner bit at each end
  const ce = off([face[0], face[1], face[2]], 0.028).map(([x, y], j) => [x - j * 0.004, y]);
  const cut = [[ce[0][0] + 0.035, -0.045], ce[2]];
  bl.add(sweep(cut, ST, M.steel));
  bl.add(sweep([cut[1], [cut[1][0] - 0.03, cut[1][1] + 0.005]], ST, M.steelDark));
  for (let i = 0; i < 15; i++) {
    const z = -1.54 + i * 0.22;
    bs.add(cut[0][0] * 0.45 + cut[1][0] * 0.55 + dxAt(z) + 0.004, 0.1, z, 0.02, 0.045, 0.045); // its bolts
  }
  for (const z of [-HW / 3, HW / 3]) bs.add(cut[0][0] * 0.5 + cut[1][0] * 0.5 + 0.002, 0.08, z, 0.02, 0.26, 0.012); // the joints between the plates
  for (const s of [1, -1]) {
    const bit = [[cut[0][0] + 0.03, -0.06], [cut[1][0] + 0.012, cut[1][1] + 0.07]];
    const zs = [s * (W2 - 0.3), s * W2].sort((p, q) => p - q);
    bl.add(sweep(bit, zs.map((z) => [z, dxAt(z)]), M.steelDark));
    // the end plates: bands that follow the curve and stand a little proud of the face
    const band = [...off(face, 0.045), ...off(face, -0.17).reverse()];
    bl.add(profile(band, 0.045, M.yellow, { pos: [FWD, 0, s * (W2 + 0.02)] }));
    by.bar([PX, PY, s * 1.45], [2.16, 0.34, s * 1.45], 0.2); // push arm
    bd.add(2.14, 0.36, s * 1.45, 0.2, 0.32, 0.28); // where the arm meets the blade
    bd.add(1.1, 0.46, s * 1.45, 0.22, 0.2, 0.26);
    bd.add(2.19, 1.0, s * 1.38, 0.12, 0.18, 0.2);
    bd.add(2.1, 1.0, s * 0.8, 0.16, 0.2, 0.18); // lug for the lift cylinder
  }
  // one arm carries the cylinder that tilts the blade, the other a fixed brace
  bs.bar([1.1, 0.5, -1.45], [2.16, 0.98, -1.4], 0.085);
  bl.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 12), M.yellowDark, { pos: [1.42, 0.643, 1.437], rot: [0, 0, -Math.PI / 2 + Math.atan2(0.5, 1.12)] }));
  bl.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 10), M.chrome, { pos: [1.9, 0.857, 1.415], rot: [0, 0, -Math.PI / 2 + Math.atan2(0.5, 1.12)] }));
  bl.add(by.mesh(M.yellow), bd.mesh(M.yellowDark), bs.mesh(M.steelDark));
  for (const s of [1, -1]) bladeG.add(cyl(0.12, 0.12, M.steelDark, { axis: 'z', seg: 12, pos: [0, 0, s * 1.45] }));
  g.add(bladeG);
  // two hydraulic cylinders beside the radiator lift it
  const AX = 1.62;
  const AY = 1.86;
  const LX = 2.1;
  const LY = 1.0;
  const rams = [];
  for (const s of [1, -1]) {
    dark.add(1.72, AY, s * 0.72, 0.22, 0.18, 0.2);
    const ram = new THREE.Group();
    ram.position.set(AX, AY, s * 0.8);
    const barrel = cyl(0.07, 0.55, M.yellowDark, { axis: 'x', seg: 10, pos: [0.275, 0, 0] });
    const rod = cyl(0.035, 0.62, M.chrome, { axis: 'x', seg: 8 });
    ram.add(barrel, rod);
    g.add(ram);
    rams.push({ ram, rod });
  }
  g.add(yel.mesh(M.yellow), dark.mesh(M.yellowDark), blk.mesh(M.black), stl.mesh(M.steelDark));
  // the soil the blade pushes
  const heap = pushedHeap(1.5, 0.8, 3.3, M.soil, 3, { back: DOZER_BLADE.back });
  heap.position.set(EDGE, 0, 0);
  g.add(heap);

  const m = driven(A, g, { ground, length: TL, onDist: (d) => tracks.forEach((t) => t.turn(d)) });
  m.state = { blade: 0.5, heap: 0 };
  const ARM = EDGE - PX;
  A.each(() => {
    const a = Math.asin(Math.min(0.9, Math.max(0, m.state.blade) / ARM));
    bladeG.rotation.z = a;
    // where the lugs on the blade are now
    const dx = LX - PX;
    const dy = LY - PY;
    const lx = PX + dx * Math.cos(a) - dy * Math.sin(a);
    const ly = PY + dx * Math.sin(a) + dy * Math.cos(a);
    const d = Math.hypot(lx - AX, ly - AY);
    for (const { ram, rod } of rams) {
      ram.rotation.z = Math.atan2(ly - AY, lx - AX);
      rod.position.x = d - 0.31;
    }
    heap.visible = m.state.heap > 0.02;
    heap.scale.set(0.5 + 0.5 * m.state.heap, Math.max(0.01, m.state.heap), 1);
  });
  m.kind = 'dozer';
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
  m.kind = 'loader';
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
  m.kind = 'excavator';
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
  m.kind = 'roller';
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
  m.kind = 'pilingRig';
  return m;
}
