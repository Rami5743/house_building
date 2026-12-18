// Road vehicles of the site: the truck chassis and what is built on it.
// Every vehicle faces local +x and stands on y = 0, its origin under the
// middle of its wheelbase.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl, group, mound } from './geo.js';
import { mats } from './mats.js';
import { Mover, run } from './mover.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** A wheel on the z axis: tyre, rim and a few lugs so that turning shows. */
export function wheel(r = 0.52, w = 0.32, M = mats()) {
  const g = new THREE.Group();
  g.add(cyl(r, w, M.rubber, { axis: 'z', seg: 20 }));
  g.add(cyl(r * 0.56, w + 0.02, M.grey, { axis: 'z', seg: 16 }));
  const lugs = new BoxBatch();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    lugs.add(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, 0, 0.07, 0.07, w + 0.05);
  }
  g.add(lugs.mesh(M.greyDark));
  // tread blocks on the tyre
  const tread = new BoxBatch();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const m = new THREE.Matrix4().makeRotationZ(a).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0);
    tread.add(0, 0, 0, 0.05, 0.12, w * 0.96, 0, m);
  }
  g.add(tread.mesh(M.black));
  return g;
}

/**
 * A truck chassis with a cab. Returns { g, wheels, M } — `g` is the group,
 * `wheels` the wheel groups (to turn with the distance driven).
 */
export function truckBase({ paint = 'white', axles = [2.7, -1.7, -3.0], r = 0.52 } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const wheels = [];
  axles.forEach((x, i) => {
    for (const side of [1, -1]) {
      const zs = i === 0 ? [1.08] : [1.12, 0.78]; // twin wheels at the back
      for (const z of zs) {
        const w = wheel(r, 0.3, M);
        w.position.set(x, r, z * side);
        g.add(w);
        wheels.push(w);
      }
    }
  });
  // frame
  const frame = new BoxBatch();
  frame.span(-4.1, 0.78, 0.32, 3.0, 1.0, 0.5);
  frame.span(-4.1, 0.78, -0.5, 3.0, 1.0, -0.32);
  for (const x of [-3.8, -2.3, -0.6, 1.0]) frame.span(x - 0.06, 0.8, -0.4, x + 0.06, 0.96, 0.4);
  frame.span(-4.15, 0.5, -1.2, -4.05, 0.72, 1.2); // rear bar
  g.add(frame.mesh(M.greyDark));
  g.add(cyl(0.3, 1.0, M.steel, { axis: 'x', seg: 14, pos: [0.4, 0.72, 0.95] })); // fuel tank
  const guards = new BoxBatch();
  for (const s of [1, -1]) guards.span(-3.75, 1.1, s * 0.6, -0.95, 1.16, s * 1.27);
  g.add(guards.mesh(M.black));

  // cab
  const cab = new THREE.Group();
  cab.add(rbox(2.0, 2.0, 2.44, 0.14, M[paint], { pos: [3.05, 1.92, 0] }));
  cab.add(rbox(0.1, 0.86, 2.14, 0.03, M.glassDark, { pos: [4.03, 2.3, 0] }));
  for (const s of [1, -1]) cab.add(rbox(1.0, 0.74, 0.06, 0.02, M.glassDark, { pos: [3.25, 2.32, s * 1.215] }));
  cab.add(rbox(0.08, 0.5, 1.9, 0.02, M.black, { pos: [4.045, 1.4, 0] }));
  cab.add(rbox(0.3, 0.32, 2.5, 0.06, M.greyDark, { pos: [4.0, 0.78, 0] }));
  const lamps = new BoxBatch();
  for (const s of [1, -1]) lamps.add(4.16, 0.8, s * 0.95, 0.04, 0.16, 0.3);
  cab.add(lamps.mesh(M.lamp));
  const mirrors = new BoxBatch();
  for (const s of [1, -1]) {
    mirrors.add(3.85, 2.45, s * 1.42, 0.06, 0.5, 0.2);
    mirrors.add(3.85, 2.55, s * 1.3, 0.04, 0.04, 0.3);
  }
  cab.add(mirrors.mesh(M.black));
  cab.add(rbox(0.5, 0.08, 1.2, 0.03, M.orange, { pos: [3.0, 2.97, 0] }));
  g.add(cab);
  return { g, wheels, M, r };
}

function roll(mover, wheels, r) {
  const prev = mover.onMove;
  mover.onMove = (m, t) => {
    const a = -m.dist / r;
    for (const w of wheels) w.rotation.z = a;
    if (prev) prev(m, t);
  };
}

/** Wrap a vehicle group as a mover that turns its wheels. */
export function vehicle(A, g, wheels, r, opts = {}) {
  const m = new Mover(g, { length: 5.2, ...opts });
  roll(m, wheels, r);
  run(A, m);
  return m;
}

// ---- dump truck -------------------------------------------------------------------

/**
 * A tipper. `load` (0..1) fills the body with soil, `tip` (radians) raises it.
 */
export function dumpTruck(A, { paint = 'white', body = 'orange', ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint });
  const bed = new THREE.Group();
  bed.position.set(-4.0, 1.18, 0); // hinge at the tail
  const b = new BoxBatch();
  b.span(0, 0, -1.22, 5.9, 0.12, 1.22); // floor
  b.span(0, 0.12, 1.14, 5.9, 1.35, 1.22);
  b.span(0, 0.12, -1.22, 5.9, 1.35, -1.14);
  b.span(5.82, 0.12, -1.22, 5.9, 1.6, 1.22); // headboard
  b.span(5.5, 1.6, -1.22, 6.5, 1.68, 1.22); // cab guard
  b.span(0, 0.12, -1.22, 0.08, 1.3, 1.22); // tailgate
  for (const x of [1.2, 2.4, 3.6, 4.8]) {
    b.span(x - 0.05, 0.1, 1.22, x + 0.05, 1.35, 1.27);
    b.span(x - 0.05, 0.1, -1.27, x + 0.05, 1.35, -1.22);
  }
  bed.add(b.mesh(M[body]));
  const soil = mound(2.7, 1.0, 1.05, M.soilDeep, 5);
  soil.position.set(2.95, 0.9, 0);
  bed.add(soil);
  g.add(bed);
  // the hoist ram under the body
  const ram = cyl(0.09, 1, M.chrome, { seg: 10 });
  g.add(ram);

  const m = vehicle(A, g, wheels, r, { ground });
  m.state = { load: 0, tip: 0 };
  const sync = () => {
    const { load, tip } = m.state;
    soil.visible = load > 0.02;
    soil.scale.set(0.5 + 0.5 * load, Math.max(0.001, load), 0.6 + 0.4 * load);
    soil.position.y = 0.12 + 0.55 * load;
    bed.rotation.z = tip; // the front of the body goes up, about the hinge at the tail
    // ram from the frame to the body
    _a.set(0.6, 0.95, 0);
    _b.set(-4.0 + 4.4 * Math.cos(tip), 1.18 + 4.4 * Math.sin(tip), 0);
    ram.position.copy(_a).add(_b).multiplyScalar(0.5);
    ram.scale.y = _a.distanceTo(_b);
    ram.rotation.z = Math.atan2(_b.y - _a.y, _b.x - _a.x) - Math.PI / 2;
    ram.visible = tip > 0.03;
  };
  A.each(sync);
  m.kind = 'dumpTruck';
  return m;
}

// ---- flatbed with a long trailer ---------------------------------------------------------

/**
 * A truck with a long flat trailer, for long loads. The deck runs from x = 1.7 back to
 * x = 1.7 - deck, and its top is at `m.deckY`. It is one rigid body: drive it straight.
 */
export function flatbed(A, { paint = 'white', deck = 13, ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint });
  const x0 = 1.7 - deck;
  const b = new BoxBatch();
  b.span(x0, 1.16, -1.25, 1.7, 1.3, 1.25); // the deck
  b.span(x0, 0.86, -0.45, -4.1, 1.16, -0.25);
  b.span(x0, 0.86, 0.25, -4.1, 1.16, 0.45);
  b.span(x0 - 0.06, 0.6, -1.2, x0 + 0.06, 0.82, 1.2); // rear bar
  g.add(b.mesh(M.greyDark));
  const top = new BoxBatch();
  top.span(x0 + 0.05, 1.3, -1.2, 1.65, 1.34, 1.2);
  g.add(top.mesh(M.wood));
  const hb = new BoxBatch();
  hb.span(1.6, 1.3, -1.25, 1.7, 2.5, 1.25); // headboard
  for (let x = x0 + 1; x < 1.2; x += 2.2) for (const s of [1, -1]) hb.span(x - 0.04, 1.1, s * 1.25, x + 0.04, 1.34, s * 1.31);
  g.add(hb.mesh(M.steel));
  for (const x of [x0 + 1.5, x0 + 2.8, x0 + 4.1]) {
    for (const side of [1, -1]) {
      for (const z of [1.12, 0.78]) {
        const w = wheel(r, 0.3, M);
        w.position.set(x, r, z * side);
        g.add(w);
        wheels.push(w);
      }
    }
  }
  const m = vehicle(A, g, wheels, r, { ground });
  m.deckY = 1.34;
  m.kind = 'flatbed';
  return m;
}

// ---- truck with a loading crane -------------------------------------------------------

/**
 * A flatbed with a folding crane behind the cab. `m.crane.target` is a
 * world point the hook reaches for when `m.crane.on` is above 0 (0..1 blends
 * from the folded rest pose).
 */
export function craneTruck(A, { paint = 'white', ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint });
  const deck = new BoxBatch();
  deck.span(-4.1, 1.08, -1.25, 0.9, 1.22, 1.25);
  for (const x of [-4.0, -2.4, -0.8, 0.8]) deck.span(x - 0.04, 1.0, -1.22, x + 0.04, 1.1, 1.22);
  g.add(deck.mesh(M.greyDark));
  const boards = new BoxBatch().span(-4.05, 1.22, -1.2, 0.85, 1.26, 1.2);
  g.add(boards.mesh(M.wood));

  // crane: a turning column, a first boom that stands steeply, a second boom
  // that reaches over the load and telescopes, and a cable
  const L1 = 3.4;
  const A1 = 1.3; // the first boom's angle above the horizon
  const base = new THREE.Group();
  base.position.set(1.45, 1.05, 0);
  base.add(rbox(0.8, 0.5, 1.6, 0.05, M.red, { pos: [0, 0.25, 0] }));
  const column = new THREE.Group();
  column.position.y = 0.5;
  column.add(rbox(0.36, 1.7, 0.36, 0.05, M.red, { pos: [0, 0.85, 0] }));
  const boom1 = new THREE.Group();
  boom1.position.y = 1.7;
  boom1.rotation.z = A1;
  boom1.add(mesh(new BoxBatch().add(L1 / 2, 0, 0, L1, 0.32, 0.3).build(), M.red));
  const boom = new THREE.Group(); // the second boom, hinged at the end of the first
  boom.position.x = L1;
  const outer = mesh(new BoxBatch().add(1.3, 0, 0, 2.6, 0.26, 0.26).build(), M.red);
  const inner = mesh(new BoxBatch().add(-1.3, 0, 0, 2.6, 0.18, 0.18).build(), M.steel);
  const inner2 = mesh(new BoxBatch().add(-1.3, 0, 0, 2.6, 0.12, 0.12).build(), M.chrome);
  boom.add(outer, inner, inner2);
  boom1.add(boom);
  boom1.add(cyl(0.2, 0.36, M.greyDark, { axis: 'z', seg: 12, pos: [L1, 0, 0] }));
  column.add(boom1);
  base.add(column);
  g.add(base);
  const cable = cyl(0.025, 1, M.black, { seg: 6 });
  const hook = rbox(0.22, 0.3, 0.22, 0.04, M.yellow);
  // cable and hook live in world space: the caller adds `m.world` to the scene
  const world = new THREE.Group();
  world.add(cable, hook);

  // outriggers
  const legs = [];
  for (const s of [1, -1]) {
    const leg = new THREE.Group();
    leg.position.set(1.45, 0.95, 0);
    leg.add(mesh(new BoxBatch().add(0, 0, s * 0.9, 0.22, 0.2, 1.4).build(), M.greyDark));
    const foot = mesh(new BoxBatch().add(0, -0.45, s * 1.5, 0.16, 0.9, 0.16).build(), M.chrome);
    const pad = mesh(new BoxBatch().add(0, -0.92, s * 1.5, 0.5, 0.06, 0.5).build(), M.greyDark);
    leg.add(foot, pad);
    leg.userData.s = s;
    g.add(leg);
    legs.push(leg);
  }

  const m = vehicle(A, g, wheels, r, { ground });
  m.world = world;
  m.crane = { on: 0, legs: 0, target: new THREE.Vector3(), drop: 1.2 };
  const tip = new THREE.Vector3();
  const pivot = new THREE.Vector3();
  const local = new THREE.Vector3();
  A.late(() => {
    const c = m.crane;
    for (const leg of legs) {
      leg.position.z = leg.userData.s * 0.9 * c.legs - leg.userData.s * 0.9;
      leg.children[1].scale.y = 0.05 + 0.95 * c.legs;
      leg.children[2].position.y = -(1 - c.legs) * 0.85;
    }
    g.updateMatrixWorld(true);
    // the point the boom tip should be at: above the target by `drop`
    local.copy(c.target);
    local.y += c.drop;
    base.worldToLocal(local);
    // rest pose: folded back over the deck
    const rest = _a.set(-1.9, 3.6, 0);
    local.lerpVectors(rest, local, c.on);
    column.rotation.y = Math.atan2(-local.z, local.x);
    // in the column's vertical plane: from the end of the first boom to the tip
    const dx = Math.hypot(local.x, local.z) - L1 * Math.cos(A1);
    const dy = local.y - 0.5 - 1.7 - L1 * Math.sin(A1);
    boom.rotation.z = Math.atan2(dy, dx) - A1;
    const ext = Math.max(0, Math.min(4.8, Math.hypot(dx, dy) - 2.6));
    inner.position.x = 2.6 + Math.min(2.4, ext);
    inner2.position.x = 2.6 + ext;
    inner2.visible = ext > 2.4;
    // cable from the tip down to the hook
    boom.updateWorldMatrix(true, false);
    tip.set(2.6 + ext, -0.1, 0);
    boom.localToWorld(tip);
    const hookY = Math.min(tip.y - 0.3, THREE.MathUtils.lerp(tip.y - 0.5, c.target.y + 0.15, c.on));
    cable.position.set(tip.x, (tip.y + hookY) / 2, tip.z);
    cable.scale.y = Math.max(0.01, tip.y - hookY);
    hook.position.set(tip.x, hookY, tip.z);
    world.visible = g.visible;
    pivot.copy(tip);
  });
  m.crane.tip = pivot;
  m.kind = 'craneTruck';
  return m;
}

/** A site-office container, 6 m long (along x), origin at the centre of its base. */
export function container({ colour = 'white' } = {}) {
  const M = mats();
  const g = new THREE.Group();
  g.add(mesh(new BoxBatch().add(0, 1.3, 0, 6, 2.6, 2.44).build(), M.fence));
  const trim = new BoxBatch();
  trim.add(0, 2.6, 0, 6.06, 0.1, 2.5);
  trim.add(0, 0.06, 0, 6.06, 0.12, 2.5);
  for (const [x, z] of [[3, 1.22], [3, -1.22], [-3, 1.22], [-3, -1.22]]) trim.add(x, 1.3, z, 0.12, 2.6, 0.12);
  g.add(trim.mesh(M[colour === 'white' ? 'blue' : colour]));
  // door and window on the +z side
  g.add(mesh(new BoxBatch().add(-1.8, 1.08, 1.23, 0.9, 2.0, 0.05).build(), M.grey));
  g.add(mesh(new BoxBatch().add(-1.5, 1.1, 1.26, 0.05, 0.12, 0.04).build(), M.chrome));
  g.add(mesh(new BoxBatch().add(0.9, 1.55, 1.23, 1.5, 0.9, 0.05).build(), M.glassDark));
  const frame = new BoxBatch();
  frame.add(0.9, 2.03, 1.24, 1.6, 0.06, 0.06);
  frame.add(0.9, 1.07, 1.24, 1.6, 0.06, 0.06);
  frame.add(0.12, 1.55, 1.24, 0.06, 1.0, 0.06);
  frame.add(1.68, 1.55, 1.24, 0.06, 1.0, 0.06);
  g.add(frame.mesh(M.white));
  // air conditioner on the end wall
  g.add(rbox(0.3, 0.55, 0.8, 0.04, M.white, { pos: [3.16, 2.0, 0] }));
  return g;
}

// ---- concrete mixer -------------------------------------------------------------------

let drumMat = null;
function drumMaterial() {
  if (drumMat) return drumMat;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#eceae4';
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#e2701c';
  x.lineWidth = 34;
  for (const o of [-256, 0, 256]) {
    x.beginPath();
    x.moveTo(o - 20, 276);
    x.lineTo(o + 276, -20);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(2, 1);
  drumMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.1 });
  return drumMat;
}

/**
 * A concrete mixer truck. The drum turns all the time. `m.state.chute` (0
 * folded .. 1 lowered behind the truck) and `m.state.pour` (0..1, concrete
 * running down the chute). The chute's lip is CHUTE behind the truck's centre.
 */
export function mixerTruck(A, { paint = 'white', ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint });
  const tilt = (14 * Math.PI) / 180;
  const drum = new THREE.Group();
  drum.position.set(1.75, 1.95, 0);
  drum.rotation.z = Math.PI / 2 - tilt;
  const spin = new THREE.Group();
  const lathe = new THREE.LatheGeometry([[0.0, 0], [0.6, 0], [1.08, 0.9], [1.16, 2.2], [1.0, 3.4], [0.5, 4.55], [0.42, 4.6]].map(([a, b]) => new THREE.Vector2(a, b)), 24);
  spin.add(mesh(lathe, drumMaterial()));
  spin.add(cyl(1.18, 0.12, M.greyDark, { seg: 24, pos: [0, 1.6, 0] })); // the ring the drum rolls on
  drum.add(spin);
  g.add(drum);
  // the frame at the back: supports, the loading hopper, the chute
  const back = new BoxBatch();
  for (const s of [1, -1]) {
    back.bar([-3.4, 1.0, s * 0.75], [-3.0, 2.75, s * 0.6], 0.1);
    back.bar([-2.3, 1.0, s * 0.75], [-3.0, 2.75, s * 0.6], 0.1);
  }
  back.span(-3.1, 2.7, -0.7, -2.9, 2.85, 0.7);
  g.add(back.mesh(M.greyDark));
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.3, 0.6, 12, 1, true), M.grey.clone());
  hopper.material.side = THREE.DoubleSide;
  hopper.position.set(-3.25, 3.42, 0);
  hopper.castShadow = true;
  g.add(hopper);
  g.add(rbox(0.9, 0.5, 0.9, 0.06, M[paint], { pos: [1.5, 1.35, 0] })); // water tank
  const chute = new THREE.Group();
  chute.position.set(-3.9, 2.0, 0);
  const LEN = 2.3;
  const ch = new BoxBatch();
  ch.span(-LEN, -0.03, -0.24, 0, 0.02, 0.24);
  ch.span(-LEN, -0.03, 0.22, 0, 0.2, 0.27);
  ch.span(-LEN, -0.03, -0.27, 0, 0.2, -0.22);
  chute.add(ch.mesh(M.grey));
  const flow = mesh(new BoxBatch().span(-LEN, 0.02, -0.2, 0, 0.09, 0.2).build(), M.concreteWet);
  chute.add(flow);
  g.add(chute);
  const stream = mesh(new BoxBatch().add(0, -0.5, 0, 0.2, 1, 0.3).build(), M.concreteWet, { cast: false });
  g.add(stream);

  const m = vehicle(A, g, wheels, r, { ground });
  m.state = { chute: 0, pour: 0, drop: 0.5 }; // drop: how far the concrete falls from the lip
  const UP = -1.22;
  const DOWN = 0.44;
  m.CHUTE = 3.9 + LEN * Math.cos(DOWN);
  A.each((t) => {
    spin.rotation.y = t * 1.6;
    const a = UP + (DOWN - UP) * m.state.chute;
    chute.rotation.z = a;
    const on = m.state.pour > 0.03;
    flow.visible = on;
    stream.visible = on;
    stream.position.set(-3.9 - LEN * Math.cos(a) - 0.05, 2.0 - LEN * Math.sin(a), 0);
    stream.scale.set(m.state.pour, m.state.drop, m.state.pour);
  });
  m.kind = 'mixerTruck';
  return m;
}

// ---- concrete pump -----------------------------------------------------------------------

const sm = (u, a, b) => {
  const x = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/**
 * A truck-mounted concrete pump. Its boom of five sections lies folded on
 * the truck. `m.boom.on` (0..1) unfolds it towards `m.boom.target`, a world
 * point that the end of the hose reaches. `m.state.legs` (0..1) puts the
 * outriggers out, `m.state.flow` (0..1) runs concrete from the hose.
 * The hopper that a mixer pours into is HOPPER behind the truck's centre.
 */
export function concretePump(A, { paint = 'red', ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint });
  const HOPPER = 4.7;
  const body = new BoxBatch();
  body.span(-4.2, 1.0, -1.15, 2.0, 1.3, 1.15); // the deck stops short of the hopper
  g.add(body.mesh(M.greyDark));
  // the hopper at the back, open from above: a mixer's chute pours into it
  const hop = new BoxBatch();
  hop.span(-5.3, 0.42, -0.9, -4.2, 0.48, 0.9);
  hop.span(-5.3, 0.48, 0.84, -4.2, 0.98, 0.9);
  hop.span(-5.3, 0.48, -0.9, -4.2, 0.98, -0.84);
  hop.span(-5.3, 0.48, -0.9, -5.24, 0.98, 0.9);
  hop.span(-4.26, 0.48, -0.9, -4.2, 1.0, 0.9);
  g.add(hop.mesh(M.grey));
  const rim = new BoxBatch();
  rim.span(-5.34, 0.96, 0.82, -4.2, 1.02, 0.94);
  rim.span(-5.34, 0.96, -0.94, -4.2, 1.02, -0.82);
  rim.span(-5.34, 0.96, -0.94, -5.22, 1.02, 0.94);
  g.add(rim.mesh(M[paint]));
  const sides = new BoxBatch();
  for (const s of [1, -1]) sides.span(-3.9, 1.3, s * 0.95, 0.6, 1.62, s * 1.2);
  g.add(sides.mesh(M[paint]));
  const mud = mesh(new BoxBatch().span(-5.24, 0, -0.84, -4.26, 0.4, 0.84).build(), M.concreteWet);
  mud.position.y = 0.48;
  g.add(mud);

  // outriggers: a beam slides out sideways, a jack goes down to a pad
  const legs = [];
  for (const x of [1.25, -3.4]) {
    for (const s of [1, -1]) {
      const leg = new THREE.Group();
      leg.position.set(x, 0.82, 0);
      leg.add(mesh(new BoxBatch().add(0, 0, s * 0.75, 0.26, 0.24, 1.5).build(), M[paint]));
      const jack = mesh(new BoxBatch().add(0, -0.5, s * 1.42, 0.14, 1, 0.14).build(), M.chrome);
      const pad = mesh(new BoxBatch().add(0, 0, s * 1.42, 0.55, 0.06, 0.55).build(), M.greyDark);
      leg.add(jack, pad);
      leg.userData.s = s;
      g.add(leg);
      legs.push(leg);
    }
  }

  // the boom
  const L = [7.4, 7.0, 6.8, 6.5, 6.2];
  const TH = [0.34, 0.3, 0.27, 0.24, 0.21];
  const OFF = [-0.5, 0.5, -0.5, 0.5]; // each hinge sits beside the axis of its section, so the boom folds flat
  const FOLD = [-Math.PI, Math.PI, -Math.PI, Math.PI];
  const TX = 1.6;
  const PY = 3.5; // height of the first hinge
  const HOSE = 3.2;
  const turret = new THREE.Group();
  turret.position.set(TX, 1.3, 0);
  turret.add(cyl(0.6, 0.5, M.greyDark, { seg: 18, pos: [0, 0.25, 0] }));
  turret.add(rbox(0.6, PY - 1.6, 0.7, 0.06, M[paint], { pos: [-0.05, 0.5 + (PY - 1.8) / 2, 0] }));
  g.add(turret);
  const secs = [];
  let parent = turret;
  L.forEach((len, i) => {
    const s = new THREE.Group();
    if (i === 0) s.position.set(0, PY - 1.3, 0);
    else s.position.set(L[i - 1], OFF[i - 1], 0);
    const bb = new BoxBatch().add(len / 2, 0, 0, len, TH[i], TH[i] * 0.85);
    s.add(mesh(bb.build(), M.white));
    s.add(cyl(0.065, len - 0.3, M.greyDark, { axis: 'x', seg: 8, pos: [len / 2, 0, TH[i] * 0.43 + 0.07] })); // the pipe
    s.add(cyl(TH[i] * 0.62, TH[i] + 0.12, M[paint], { axis: 'z', seg: 12 }));
    parent.add(s);
    secs.push(s);
    parent = s;
  });
  const hose = cyl(0.075, HOSE, M.black, { seg: 8 });
  const stream = cyl(0.085, 1, M.concreteWet, { seg: 8, cast: false });
  g.add(hose, stream);

  const m = vehicle(A, g, wheels, r, { ground });
  m.state = { legs: 0, flow: 0, drop: 0.6, hopper: 0 }; // hopper: 0..1 concrete in the hopper
  m.boom = { on: 0, target: new THREE.Vector3(), tip: new THREE.Vector3() };
  m.HOPPER = HOPPER;
  m.REACH = L.reduce((a, b) => a + b, 0);

  // ---- where the sections point ----
  const chord = (k, d) => {
    // the sections from k on, each turned by -d from the one before, the first along +x
    let x = 0;
    let y = 0;
    for (let i = k; i < L.length; i++) {
      x += L[i] * Math.cos(-(i - k) * d);
      y += L[i] * Math.sin(-(i - k) * d);
    }
    return [x, y];
  };
  const rel = [0, 0, 0, 0];
  const fk = (a1, rl) => {
    let x = 0;
    let y = 0;
    let a = a1;
    for (let i = 0; i < L.length; i++) {
      x += L[i] * Math.cos(a);
      y += L[i] * Math.sin(a);
      if (i < 4) {
        x += -OFF[i] * Math.sin(a);
        y += OFF[i] * Math.cos(a);
        a += rl[i];
      }
    }
    return [x, y];
  };
  const solve = (X, Y) => {
    // the first section stands steeper the nearer the target is
    const D = Math.hypot(X, Y);
    const a1 = Math.atan2(Y, X) + THREE.MathUtils.degToRad(80 - 50 * sm(D, 15, 31));
    const px = X - L[0] * Math.cos(a1);
    const py = Y - L[0] * Math.sin(a1);
    const d = Math.min(Math.hypot(px, py), m.REACH - L[0] - 0.05);
    let lo = 0;
    let hi = 1.5;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const [cx, cy] = chord(1, mid);
      if (Math.hypot(cx, cy) > d) lo = mid;
      else hi = mid;
    }
    const [cx, cy] = chord(1, lo);
    const a2 = Math.atan2(py, px) - Math.atan2(cy, cx);
    return [a1, a2 - a1, -lo, -lo, -lo];
  };
  const local = new THREE.Vector3();
  const REST = Math.PI; // folded, the boom lies back over the truck
  A.late(() => {
    const { legs: lg, flow } = m.state;
    for (const leg of legs) {
      const s = leg.userData.s;
      leg.position.z = s * 1.2 * lg;
      leg.children[1].scale.y = 0.02 + 0.8 * sm(lg, 0.6, 1);
      leg.children[2].position.y = -0.79 * sm(lg, 0.6, 1);
    }
    g.updateMatrixWorld(true);
    local.copy(m.boom.target);
    g.worldToLocal(local);
    const X = Math.max(3, Math.hypot(local.x - TX, local.z));
    const Y = local.y + HOSE - PY;
    let yaw = Math.atan2(-local.z, local.x - TX);
    // solve, then correct for the hinges that sit beside the axes
    let cx = X;
    let cy = Y;
    let sol = solve(cx, cy);
    for (let k = 0; k < 3; k++) {
      const [fx, fy] = fk(sol[0], sol.slice(1));
      if (Math.hypot(fx - X, fy - Y) < 0.03) break;
      cx += X - fx;
      cy += Y - fy;
      sol = solve(cx, cy);
    }
    const u = m.boom.on;
    // the folded pack rises, turns towards the work, and then opens one joint after the other
    const a1 = sol[0] * sm(u, 0, 0.24);
    const stages = [[0.3, 0.56], [0.48, 0.72], [0.64, 0.88], [0.8, 1]];
    for (let i = 0; i < 4; i++) rel[i] = FOLD[i] + (sol[i + 1] - FOLD[i]) * sm(u, stages[i][0], stages[i][1]);
    let dy = yaw - REST;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    yaw = REST + dy * sm(u, 0.14, 0.42);
    turret.rotation.y = yaw;
    secs[0].rotation.z = a1;
    for (let i = 0; i < 4; i++) secs[i + 1].rotation.z = rel[i];
    const [tx, ty] = fk(a1, rel);
    const lx = TX + tx * Math.cos(yaw);
    const lz = -tx * Math.sin(yaw);
    const ly = PY + ty;
    hose.visible = u > 0.9;
    hose.position.set(lx, ly - HOSE / 2, lz);
    const on = flow > 0.03 && hose.visible;
    stream.visible = on;
    stream.position.set(lx, ly - HOSE - m.state.drop / 2, lz);
    stream.scale.set(flow, m.state.drop, flow);
    mud.visible = flow > 0.03 || m.state.hopper > 0.03;
    mud.scale.y = flow > 0.03 ? 1 : Math.max(0.05, m.state.hopper);
    m.boom.tip.set(lx, ly - HOSE, lz);
    g.localToWorld(m.boom.tip);
  });
  m.kind = 'concretePump';
  return m;
}
