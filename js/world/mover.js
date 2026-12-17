// Things that travel over the ground: vehicles, machines, people.
//
// A Mover owns a group and a list of drives. A drive takes it along a smooth
// path between two times. Its place at any time t follows from the drives
// alone, so the film can be scrubbed.

import * as THREE from '../vendor/three.module.js';
import { EASE } from '../engine/anim.js';

const _p = new THREE.Vector3();
const _t = new THREE.Vector3();

export class Mover {
  /**
   * @param group  the object to move. Its local +x is "forward".
   * @param opts.ground  (x, z, t) => height of the ground there
   * @param opts.length  wheelbase, for pitching on slopes
   */
  constructor(group, { ground = null, length = 3 } = {}) {
    this.g = group;
    this.ground = ground;
    this.length = length;
    this.drives = [];
    this.dist = 0;      // distance travelled so far, signed (reverse is negative)
    this.speed = 0;     // m/s at this moment, signed
    this.heading = 0;
    this.onMove = null; // (mover, t) after each update
  }

  /** Stand at a place from time t on (until a later drive). heading in degrees, 0 = +x, 90 = -z. */
  place(t, x, z, headingDeg = 0) {
    const h = THREE.MathUtils.degToRad(headingDeg);
    const a = new THREE.Vector3(x, 0, z);
    this.drives.push({ t0: t, t1: t, len: 0, pose: { p: a, h }, before: this._lengthBefore() });
    this._sort();
    return this;
  }

  /**
   * Drive from t0 to t1 through the points [[x, z], …]. The first point should
   * be where the mover already is. opts.reverse drives backwards.
   */
  drive(t0, t1, pts, { reverse = false, ease = 'io', tension = 0.5 } = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', tension);
    curve.arcLengthDivisions = Math.max(60, pts.length * 30);
    const len = curve.getLength();
    this.drives.push({ t0, t1, curve, len, reverse, ease: EASE[ease], before: 0 });
    this._sort();
    return this;
  }

  /** Turn on the spot at (x, z) from heading h0 to h1 (degrees), as tracked machines do. */
  spin(t0, t1, x, z, h0, h1, ease = 'io') {
    const r = THREE.MathUtils.degToRad;
    this.drives.push({ t0, t1, len: 0, spin: { p: new THREE.Vector3(x, 0, z), h0: r(h0), h1: r(h1) }, ease: EASE[ease], before: 0 });
    this._sort();
    return this;
  }

  _lengthBefore() {
    return 0;
  }

  _sort() {
    this.drives.sort((a, b) => a.t0 - b.t0);
    let acc = 0;
    for (const d of this.drives) {
      d.before = acc;
      acc += d.reverse ? -d.len : d.len;
    }
  }

  _pose(d, u, out) {
    if (d.spin) {
      out.p.copy(d.spin.p);
      out.h = d.spin.h0 + (d.spin.h1 - d.spin.h0) * u;
      return;
    }
    if (!d.curve) {
      out.p.copy(d.pose.p);
      out.h = d.pose.h;
      return;
    }
    d.curve.getPointAt(u, _p);
    d.curve.getTangentAt(Math.min(0.9999, Math.max(0.0001, u)), _t);
    out.p.copy(_p);
    out.h = Math.atan2(-_t.z, _t.x) + (d.reverse ? Math.PI : 0);
  }

  update(t) {
    const ds = this.drives;
    if (!ds.length) return;
    let d = ds[0];
    for (const x of ds) if (x.t0 <= t) d = x;
    const span = d.t1 - d.t0;
    const raw = span > 0 ? Math.min(1, Math.max(0, (t - d.t0) / span)) : 1;
    const u = d.ease ? d.ease(raw) : raw;
    const pose = this._tmp || (this._tmp = { p: new THREE.Vector3(), h: 0 });
    this._pose(d, t < d.t0 ? 0 : u, pose);
    const travelled = d.before + (d.reverse ? -1 : 1) * d.len * (t < d.t0 ? 0 : u);
    // speed from the slope of the ease
    let speed = 0;
    if (d.curve && raw > 0 && raw < 1) {
      const e = 0.01;
      const f = d.ease || ((q) => q);
      speed = ((f(Math.min(1, raw + e)) - f(Math.max(0, raw - e))) / (2 * e)) * (d.len / span) * (d.reverse ? -1 : 1);
    }
    this.dist = travelled;
    this.speed = speed;
    this.heading = pose.h;
    const g = this.g;
    let y = 0;
    let pitch = 0;
    if (this.ground) {
      const c = Math.cos(pose.h);
      const s = -Math.sin(pose.h);
      const L = this.length / 2;
      const yf = this.ground(pose.p.x + c * L, pose.p.z + s * L, t);
      const yb = this.ground(pose.p.x - c * L, pose.p.z - s * L, t);
      y = (yf + yb) / 2;
      pitch = Math.atan2(yf - yb, this.length);
    }
    g.position.set(pose.p.x, y, pose.p.z);
    g.rotation.set(0, pose.h, pitch, 'YXZ');
    if (this.onMove) this.onMove(this, t);
  }
}

/** Register a mover with the animation so it updates every frame. */
export function run(A, mover) {
  (A.movers || (A.movers = [])).push(mover); // for tools/audit.mjs
  A.each((t) => mover.update(t));
  return mover;
}
