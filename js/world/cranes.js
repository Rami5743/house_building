// Cranes: the tower crane that serves the building, and the mobile crane
// that puts it up.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl } from './geo.js';
import { mats } from './mats.js';
import { truckBase, vehicle } from './vehicles.js';

const sm = (u, a, b) => {
  const x = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** A square lattice of side w and height h standing on y = 0. */
function lattice(w, h, chord = 0.12, brace = 0.06) {
  const b = new BoxBatch();
  const a = w / 2;
  for (const [x, z] of [[a, a], [a, -a], [-a, a], [-a, -a]]) b.add(x, h / 2, z, chord, h, chord);
  const n = Math.max(1, Math.round(h / w));
  const dh = h / n;
  for (let i = 0; i < n; i++) {
    const y0 = i * dh;
    const y1 = y0 + dh;
    const flip = i % 2 ? -1 : 1;
    b.bar([-a * flip, y0, a], [a * flip, y1, a], brace);
    b.bar([-a * flip, y0, -a], [a * flip, y1, -a], brace);
    b.bar([a, y0, -a * flip], [a, y1, a * flip], brace);
    b.bar([-a, y0, -a * flip], [-a, y1, a * flip], brace);
    for (const y of i === 0 ? [y0 + 0.04, y1] : [y1]) {
      b.add(0, y - 0.03, a, w, brace, brace);
      b.add(0, y - 0.03, -a, w, brace, brace);
      b.add(a, y - 0.03, 0, brace, brace, w);
      b.add(-a, y - 0.03, 0, brace, brace, w);
    }
  }
  return b;
}

/** A jib section from x0 to x1: two chords below, one above, braces between. */
function jibSection(x0, x1, yb, yt, hw, taper = 0) {
  const b = new BoxBatch();
  const len = x1 - x0;
  const mid = (x0 + x1) / 2;
  b.add(mid, yb, hw, len, 0.12, 0.12);
  b.add(mid, yb, -hw, len, 0.12, 0.12);
  // the upper chord: level, and over the last `taper` metres it comes down to the tip
  const xt = x1 - taper;
  const top = (x) => (x <= xt ? yt : yt - (yt - yb - 0.35) * ((x - xt) / taper));
  if (taper) {
    b.add((x0 + xt) / 2, yt, 0, xt - x0, 0.14, 0.14);
    b.bar([xt, yt, 0], [x1, top(x1), 0], 0.14);
  } else b.add(mid, yt, 0, len, 0.14, 0.14);
  const n = Math.round(len / 1.5);
  const d = len / n;
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * d;
    const xb = xa + d;
    const xm = (xa + xb) / 2;
    for (const s of [1, -1]) {
      b.bar([xa, yb, s * hw], [xm, top(xm), 0], 0.055);
      b.bar([xm, top(xm), 0], [xb, yb, s * hw], 0.055);
    }
    b.add(xa + 0.03, yb, 0, 0.055, 0.055, 2 * hw);
    b.bar([xa, yb, hw], [xb, yb, -hw], 0.045);
  }
  b.add(x1 - 0.03, yb, 0, 0.055, 0.055, 2 * hw);
  if (taper) {
    // the tip: a closed end frame
    for (const s of [1, -1]) b.bar([x1, yb, s * hw], [x1, top(x1), 0], 0.08);
    b.add(x1, yb, 0, 0.12, 0.12, 2 * hw + 0.12);
  }
  return b;
}

/**
 * A flat-top tower crane. `m.state.slew` (radians; 0 points the jib to +x,
 * positive turns it towards -z, as a mover's heading), `m.state.trolley`
 * (metres out along the jib) and `m.state.hook` (world height of the hook).
 * `m.hook` is the world point loads hang from. `m.parts` are the pieces, in
 * the order they are put up.
 */
export function towerCrane(A, { x = 0, z = 0, sections = 9, jib = 36 } = {}) {
  const M = mats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const SEC = 3;
  const BASE = 0.7;
  const H = BASE + sections * SEC;

  const pad = mesh(new BoxBatch().add(0, 0.1, 0, 4.6, 0.2, 4.6).build(), M.concrete);
  const base = new THREE.Group();
  const bb = new BoxBatch();
  bb.add(0, 0.45, 0, 4.4, 0.5, 0.45, Math.PI / 4);
  bb.add(0, 0.45, 0, 4.4, 0.5, 0.45, -Math.PI / 4);
  base.add(bb.mesh(M.yellow));
  const bw = new BoxBatch();
  for (const [ux, uz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bw.add(ux * 1.5, 0.5, uz * 1.5, 1.3, 0.6, 1.3);
  base.add(bw.mesh(M.concrete));
  g.add(pad, base);

  const secGeo = lattice(1.6, SEC).build();
  const mast = [];
  for (let i = 0; i < sections; i++) {
    const s = mesh(secGeo, M.yellow);
    s.position.y = BASE + i * SEC;
    g.add(s);
    mast.push(s);
  }
  // a ladder up the mast
  const upper = new THREE.Group();
  upper.position.y = H;
  g.add(upper);

  const YB = 1.5; // the lower chords of the jib, above the top of the mast
  const YT = 2.7;
  const slewUnit = new THREE.Group();
  slewUnit.add(cyl(1.05, 0.35, M.greyDark, { seg: 20, pos: [0, 0.18, 0] }));
  slewUnit.add(mesh(new BoxBatch().add(0, 0.75, 0, 1.9, 0.8, 1.9).build(), M.yellow));
  slewUnit.add(mesh(lattice(1.5, YT - 1.15, 0.12, 0.06).build(), M.yellow, { pos: [0, 1.15, 0] }));
  const cab = new THREE.Group();
  cab.add(rbox(1.5, 1.9, 1.3, 0.1, M.white, { pos: [1.5, 0.75, 1.5] }));
  cab.add(rbox(0.06, 1.1, 1.1, 0.02, M.glassDark, { pos: [2.26, 0.95, 1.5] }));
  cab.add(rbox(1.2, 1.0, 0.06, 0.02, M.glassDark, { pos: [1.55, 0.95, 2.16] }));
  slewUnit.add(cab);
  upper.add(slewUnit);

  // counter-jib with the winch and the counterweights
  const CJ = 11.5;
  const cjib = new THREE.Group();
  const cb = new BoxBatch();
  cb.add(-CJ / 2 - 0.4, YB, 0.55, CJ, 0.22, 0.14);
  cb.add(-CJ / 2 - 0.4, YB, -0.55, CJ, 0.22, 0.14);
  for (let xx = -1.2; xx > -CJ; xx -= 1.3) cb.add(xx, YB, 0, 0.08, 0.08, 1.1);
  for (const s of [1, -1]) {
    cb.add(-CJ / 2 - 0.4, YB + 1.0, s * 0.7, CJ - 0.6, 0.04, 0.04);
    for (let xx = -1.0; xx > -CJ; xx -= 1.75) cb.add(xx, YB + 0.5, s * 0.7, 0.04, 1.0, 0.04);
  }
  // the end of the counter-jib: a closed frame, and a walkway of grating between the chords
  cb.add(-CJ - 0.4, YB, 0, 0.14, 0.22, 1.24);
  cb.add(-0.4, YB, 0, 0.14, 0.22, 1.24);
  for (const s of [1, -1]) cb.add(-CJ - 0.4 + 0.03, YB + 0.5, s * 0.7, 0.04, 1.0, 0.04);
  cb.add(-CJ - 0.4 + 0.03, YB + 1.0, 0, 0.04, 0.04, 1.4);
  cjib.add(cb.mesh(M.yellow));
  cjib.add(mesh(new BoxBatch().span(-8.6, YB + 0.08, -0.5, -0.6, YB + 0.12, 0.5).build(), M.steel));
  cjib.add(mesh(new BoxBatch().add(-5.2, YB + 0.55, 0, 1.6, 0.9, 1.0).build(), M.greyDark));
  upper.add(cjib);
  const weights = [];
  for (let i = 0; i < 3; i++) {
    // a slab that hangs between the two chords, its shoulders resting on them
    const wx = -CJ + 0.3 + i * 0.75;
    const w = new THREE.Group();
    w.add(mesh(new BoxBatch().add(wx, YB - 1.14, 0, 0.55, 2.5, 0.94).add(wx, YB + 0.24, 0, 0.55, 0.26, 1.5).build(), M.concrete));
    w.add(mesh(new BoxBatch().add(wx, YB + 0.45, 0, 0.08, 0.18, 0.3).build(), M.steel)); // the lifting eye
    upper.add(w);
    weights.push(w);
  }

  const jibs = [];
  const J0 = 0.75;
  const per = jib / 3;
  for (let i = 0; i < 3; i++) {
    const sg = mesh(jibSection(J0 + i * per, J0 + (i + 1) * per, YB, YT, 0.6, i === 2 ? 3 : 0).build(), M.yellow);
    const s = new THREE.Group();
    s.add(sg);
    if (i === 2) s.add(mesh(new BoxBatch().add(J0 + jib + 0.06, YB + 0.5, 0, 0.14, 0.2, 0.14).build(), M.red)); // the lamp at the tip
    upper.add(s);
    jibs.push(s);
  }

  const trolley = new THREE.Group();
  trolley.add(mesh(new BoxBatch().add(0, YB - 0.2, 0, 1.3, 0.22, 1.35).build(), M.greyDark));
  upper.add(trolley);
  const ropes = [cyl(0.022, 1, M.black, { seg: 6 }), cyl(0.022, 1, M.black, { seg: 6 })];
  const block = new THREE.Group();
  block.add(rbox(0.5, 0.55, 0.28, 0.06, M.yellow, { pos: [0, 0.6, 0] }));
  block.add(mesh(new BoxBatch().add(0, 0.2, 0, 0.07, 0.4, 0.07).add(0.08, 0.03, 0, 0.22, 0.07, 0.07).build(), M.black));
  upper.add(ropes[0], ropes[1], block);
  const rig = new THREE.Group(); // trolley, ropes and hook, shown together
  const rigParts = [trolley, ropes[0], ropes[1], block];

  const m = { g, state: { slew: 0, trolley: 12, hook: 20 }, hook: new THREE.Vector3(), H, jibLength: jib, jibY: H + YB - 0.3 };
  m.parts = { pad, base, mast, slew: slewUnit, cjib, weights, jib: jibs, rig: rigParts };
  m.aim = (px, pz) => ({ slew: Math.atan2(-(pz - z), px - x), r: Math.hypot(px - x, pz - z) });

  // Driving it: moves follow one another in time, each from where the last one ended.
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  m.cs = { slew: 0, r: 10, hook: 24, t: -Infinity };
  /** Move between t0 and t1: `to` is { x, z } or { slew, r } (null keeps the place), `hook` its height. */
  m.go = (t0, t1, to, hook) => {
    const cs = m.cs;
    if (t0 < cs.t - 1e-6) console.warn('crane moves overlap at', t0.toFixed(2));
    let slew = cs.slew;
    let r = cs.r;
    if (to) {
      const a = to.x !== undefined ? m.aim(to.x, to.z) : to;
      slew = to.dir ? a.slew : cs.slew + wrap(a.slew - cs.slew);
      r = a.r;
    }
    if (slew !== cs.slew) A.tween(m.state, 'slew', t0, t1, slew, 'io', cs.slew);
    if (r !== cs.r) A.tween(m.state, 'trolley', t0, t1, r, 'io', cs.r);
    if (hook !== undefined && hook !== cs.hook) A.tween(m.state, 'hook', t0, t1, hook, 'io', cs.hook);
    m.cs = { slew, r, hook: hook === undefined ? cs.hook : hook, t: t1 };
  };
  /** `obj` rides on the hook between t0 and t1: before, it stands at `from`, after at `to`. dy: its origin below the hook. */
  m.ride = (obj, t0, t1, from, to, dy, sling = null) => {
    if (sling) {
      // four legs from the corners of the load ([half x, half z, height of the corners]) up to the hook
      const [hx, hz, top] = sling;
      const sb = new BoxBatch();
      for (const ux of [-1, 1]) for (const uz of [-1, 1]) sb.bar([ux * hx, top, uz * hz], [0, dy - 0.05, 0], 0.022);
      const sm2 = mesh(sb.build(), M.black, { cast: false });
      sm2.visible = false;
      obj.add(sm2);
      A.span(sm2, t0, t1);
    }
    A.each((t) => {
      if (t < t0) obj.position.copy(from);
      else if (t <= t1) obj.position.set(m.hook.x, m.hook.y - dy, m.hook.z);
      else obj.position.copy(to);
    });
  };
  m.at = (slew, r, out = new THREE.Vector3()) => out.set(x + Math.cos(slew) * r, 0, z - Math.sin(slew) * r);
  A.late(() => {
    const s = m.state;
    upper.rotation.y = s.slew;
    const r = Math.min(J0 + jib - 0.8, Math.max(2.2, s.trolley));
    trolley.position.x = r;
    const top = YB - 0.3; // in the upper group's frame
    const hy = Math.min(top - 1.2, s.hook - H); // the hook, in that frame
    const len = top - (hy + 0.85);
    ropes.forEach((rp, i) => {
      rp.position.set(r + (i ? 0.35 : -0.35), hy + 0.85 + len / 2, 0);
      rp.scale.y = Math.max(0.01, len);
    });
    block.position.set(r, hy, 0);
    m.hook.set(x + Math.cos(s.slew) * r, H + hy, z - Math.sin(s.slew) * r);
  });
  m.kind = 'towerCrane';
  return m;
}

/**
 * A truck crane with a telescopic boom. `m.crane.on` (0..1) raises the boom
 * from its rest over the cab towards `m.crane.tip`, a world point for the
 * head of the boom. `m.crane.hook` is the world height of the hook, and
 * `m.hook` the world point loads hang from. `m.crane.legs` puts the outriggers out.
 */
export function mobileCrane(A, { paint = 'yellow', ground = null } = {}) {
  const { g, wheels, M, r } = truckBase({ paint, axles: [2.7, 0.9, -1.7, -3.0] });
  g.add(mesh(new BoxBatch().span(-4.6, 1.0, -1.2, 2.0, 1.3, 1.2).build(), M.greyDark));
  const legs = [];
  for (const lx of [1.3, -4.0]) {
    for (const s of [1, -1]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.82, 0);
      leg.add(mesh(new BoxBatch().add(0, 0, s * 0.75, 0.28, 0.26, 1.5).build(), M[paint]));
      const jack = mesh(new BoxBatch().add(0, -0.5, s * 1.42, 0.15, 1, 0.15).build(), M.chrome);
      const padm = mesh(new BoxBatch().add(0, 0, s * 1.42, 0.6, 0.06, 0.6).build(), M.greyDark);
      leg.add(jack, padm);
      leg.userData.s = s;
      g.add(leg);
      legs.push(leg);
    }
  }
  const TX = -1.7;
  const turret = new THREE.Group();
  turret.position.set(TX, 1.3, 0);
  turret.add(cyl(0.95, 0.25, M.greyDark, { seg: 20, pos: [0, 0.12, 0] }));
  turret.add(rbox(3.6, 0.9, 2.3, 0.08, M[paint], { pos: [-0.5, 0.7, 0] }));
  turret.add(rbox(1.5, 0.8, 2.5, 0.08, M.greyDark, { pos: [-2.4, 0.75, 0] })); // counterweight
  turret.add(rbox(1.3, 1.3, 0.9, 0.08, M.white, { pos: [0.9, 1.75, 0.75] }));
  turret.add(rbox(0.06, 0.8, 0.75, 0.02, M.glassDark, { pos: [1.56, 1.9, 0.75] }));
  g.add(turret);
  const PX = -1.2; // the boom's hinge, in the turret
  const PY = 2.0;
  turret.add(rbox(0.9, 1.2, 1.1, 0.06, M[paint], { pos: [PX, 1.5, 0] }));
  const boom = new THREE.Group();
  boom.position.set(PX, PY, 0);
  const BASE = 11;
  const NS = 3;
  const secs = [];
  boom.add(mesh(new BoxBatch().add(BASE / 2, 0, 0, BASE, 0.75, 0.7).build(), M[paint]));
  for (let i = 0; i < NS; i++) {
    const t = 0.62 - i * 0.1;
    const s = mesh(new BoxBatch().add(BASE / 2, 0, 0, BASE, t, t - 0.04).build(), i % 2 ? M[paint] : M.greyDark);
    boom.add(s);
    secs.push(s);
  }
  boom.add(mesh(new BoxBatch().add(1.2, -0.75, 0, 0.2, 1.2, 0.2).build(), M.chrome)); // the luffing ram, roughly
  turret.add(boom);
  const rope = cyl(0.022, 1, M.black, { seg: 6 });
  const block = new THREE.Group();
  block.add(rbox(0.45, 0.5, 0.26, 0.06, M.red, { pos: [0, 0.55, 0] }));
  block.add(mesh(new BoxBatch().add(0, 0.18, 0, 0.07, 0.36, 0.07).add(0.08, 0.03, 0, 0.2, 0.07, 0.07).build(), M.black));
  g.add(rope, block);

  const m = vehicle(A, g, wheels, r, { ground });
  m.crane = { on: 0, legs: 0, tip: new THREE.Vector3(), hook: 3 };
  m.hook = new THREE.Vector3();
  m.MAX = BASE * (NS + 1) - 3;
  const local = new THREE.Vector3();
  A.late(() => {
    const c = m.crane;
    for (const leg of legs) {
      const s = leg.userData.s;
      leg.position.z = s * 1.5 * c.legs;
      leg.children[1].scale.y = 0.02 + 0.8 * sm(c.legs, 0.6, 1);
      leg.children[2].position.y = -0.79 * sm(c.legs, 0.6, 1);
    }
    g.updateMatrixWorld(true);
    local.copy(c.tip);
    g.worldToLocal(local);
    const dx = local.x - TX;
    const dz = local.z;
    const u = c.on;
    let yaw = Math.atan2(-dz, dx);
    yaw = yaw * sm(u, 0.15, 0.6);
    // in the turret's vertical plane, from the hinge to the tip
    const R = Math.max(2, Math.hypot(dx, dz) - PX * 1);
    const Hh = local.y - 1.3 - PY;
    const luff = 0.04 + (Math.atan2(Hh, R) - 0.04) * sm(u, 0, 0.45);
    const len = BASE + (Math.min(m.MAX, Math.max(BASE, Math.hypot(R, Hh))) - BASE) * sm(u, 0.35, 1);
    turret.rotation.y = yaw;
    boom.rotation.z = luff;
    const ext = len - BASE;
    secs.forEach((s, i) => (s.position.x = (ext * (i + 1)) / NS));
    // the head of the boom, in the truck's frame
    const hx = PX + Math.cos(luff) * len;
    const hy = 1.3 + PY + Math.sin(luff) * len;
    const tx = TX + hx * Math.cos(yaw);
    const tz = -hx * Math.sin(yaw);
    const base = g.position.y;
    const hookY = Math.min(hy - 1.4, c.hook - base);
    rope.position.set(tx, (hy + hookY + 0.8) / 2, tz);
    rope.scale.y = Math.max(0.01, hy - hookY - 0.8);
    block.position.set(tx, hookY, tz);
    rope.visible = block.visible = u > 0.3;
    m.hook.set(tx, hookY, tz);
    g.localToWorld(m.hook);
  });
  m.kind = 'mobileCrane';
  return m;
}

/**
 * A concrete bucket for a crane: a funnel in a frame, with a rubber sleeve
 * under it. Its origin is on the ground under it; the hook takes it at RING
 * above the origin. `b.userData.fill` (0..1) shows concrete in it,
 * `b.userData.pour` (0..1) runs it out of the sleeve.
 */
export function concreteBucket() {
  const M = mats();
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.2, 1.1, 16, 1, true), M.orange.clone());
  shell.material.side = THREE.DoubleSide;
  shell.position.y = 1.25;
  shell.castShadow = true;
  g.add(shell);
  const fr = new BoxBatch();
  for (const [ux, uz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) fr.bar([ux * 0.5, 0, uz * 0.5], [ux * 0.6, 1.8, uz * 0.6], 0.05);
  fr.add(0, 1.8, 0.6, 1.25, 0.05, 0.05).add(0, 1.8, -0.6, 1.25, 0.05, 0.05).add(0.6, 1.8, 0, 0.05, 0.05, 1.25).add(-0.6, 1.8, 0, 0.05, 0.05, 1.25);
  fr.bar([0.6, 1.8, 0], [0, 2.9, 0], 0.04).bar([-0.6, 1.8, 0], [0, 2.9, 0], 0.04);
  g.add(fr.mesh(M.greyDark));
  const fill = cyl(0.56, 0.04, M.concreteWet, { seg: 16, pos: [0, 1.7, 0], cast: false });
  const sleeve = cyl(0.11, 1.5, M.black, { seg: 10, pos: [0, 0.0, 0] });
  const stream = cyl(0.08, 0.5, M.concreteWet, { seg: 8, pos: [0, -1.0, 0], cast: false });
  g.add(fill, sleeve, stream);
  g.userData = { fill: 0, pour: 0, RING: 2.9 };
  g.userData.sync = () => {
    const u = g.userData;
    fill.visible = u.fill > 0.03;
    fill.position.y = 1.0 + 0.72 * u.fill;
    fill.scale.set(0.45 + 0.55 * u.fill, 1, 0.45 + 0.55 * u.fill);
    sleeve.visible = g.position.y > 1.6; // on the ground the sleeve is folded away
    stream.visible = u.pour > 0.03 && sleeve.visible;
    stream.scale.set(u.pour, 1, u.pour);
  };
  return g;
}
