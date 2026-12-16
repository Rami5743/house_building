// Animation as a pure function of time.
//
// Every animated property is a channel: a sorted list of keys (time, value,
// ease). The value at time t is found by interpolating between the two keys
// around t, so the film can be scrubbed to any moment in any order.

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, p) => a + (b - a) * p;
export const smooth = (p) => p * p * (3 - 2 * p);

export const EASE = {
  lin: (p) => p,
  io: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  in: (p) => p * p,
  out: (p) => 1 - (1 - p) * (1 - p),
  out3: (p) => 1 - Math.pow(1 - p, 3),
  back: (p) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2),
  bounce: (p) => {
    // one soft settle, for something set down
    const q = 1 - p;
    return 1 - q * q * (1 + 0.6 * Math.sin(p * Math.PI * 2) * q);
  },
};

class Channel {
  constructor(target, key) {
    this.target = target;
    this.key = key;
    this.base = target[key];
    this.keys = [];
    this.i = 0;
    this.last = undefined;
  }

  add(t, v, ease) {
    const k = { t, v, ease };
    let i = this.keys.length;
    while (i > 0 && this.keys[i - 1].t > t) i--;
    this.keys.splice(i, 0, k);
  }

  at(t) {
    const ks = this.keys;
    const n = ks.length;
    if (n === 0 || t < ks[0].t) return this.base;
    let i = this.i < n ? this.i : n - 1;
    while (i > 0 && ks[i].t > t) i--;
    while (i + 1 < n && ks[i + 1].t <= t) i++;
    this.i = i;
    const a = ks[i];
    const b = ks[i + 1];
    if (!b || !b.ease) return a.v;
    const p = (t - a.t) / (b.t - a.t);
    return a.v + (b.v - a.v) * b.ease(p);
  }

  apply(t) {
    const v = this.at(t);
    if (v !== this.last) {
      this.target[this.key] = v;
      this.last = v;
    }
  }
}

export class Anim {
  constructor() {
    this.channels = [];
    this.byTarget = new Map();
    this.tracks = [];
    this.frame = [];
    this.after = [];
  }

  channel(target, key) {
    let m = this.byTarget.get(target);
    if (!m) this.byTarget.set(target, (m = {}));
    if (!m[key]) {
      m[key] = new Channel(target, key);
      this.channels.push(m[key]);
    }
    return m[key];
  }

  /** The property jumps to v at time t. */
  set(target, key, t, v) {
    const c = this.channel(target, key);
    const next = c.keys.find((k) => k.t > t + 1e-6);
    if (next && next.ease) console.warn(`a jump of "${key}" at ${t.toFixed(2)}s falls inside a tween that ends at ${next.t.toFixed(2)}s`);
    c.add(t, v, null);
  }

  /** The property goes to `to` between t0 and t1. `from` defaults to its value at t0. */
  tween(target, key, t0, t1, to, ease = 'io', from) {
    const c = this.channel(target, key);
    if (c.keys.some((k) => k.t > t0 + 1e-6 && k.t < t1 - 1e-6)) console.warn(`overlapping tweens on "${key}" at ${t0.toFixed(2)}–${t1.toFixed(2)}s`);
    c.add(t0, from === undefined ? c.at(t0) : from, null);
    c.add(Math.max(t1, t0 + 1e-4), to, typeof ease === 'function' ? ease : EASE[ease]);
  }

  /**
   * A free track: fn(p) with p going 0..1 over [t0, t1]. It is called whenever
   * p changes. Only one track may own a given property.
   */
  fn(t0, t1, fn, ease = 'lin') {
    this.tracks.push({ t0, d: Math.max(t1 - t0, 1e-4), fn, ease: EASE[ease] || ease, last: -1 });
  }

  /** fn(t) on every frame. */
  each(fn) {
    this.frame.push(fn);
  }

  /** fn(t) on every frame, after every `each`: for what depends on values set there. */
  late(fn) {
    this.after.push(fn);
  }

  update(t) {
    for (const c of this.channels) c.apply(t);
    for (const tr of this.tracks) {
      const p = clamp01((t - tr.t0) / tr.d);
      if (p !== tr.last) {
        tr.last = p;
        tr.fn(tr.ease(p));
      }
    }
    for (const f of this.frame) f(t);
    for (const f of this.after) f(t);
  }

  // ---- helpers built on channels ------------------------------------------

  show(obj, t) {
    const c = this.channel(obj, 'visible');
    if (c.keys.length === 0) c.base = false;
    c.add(t, true, null);
  }

  hide(obj, t) {
    this.channel(obj, 'visible').add(t, false, null);
  }

  /** Visible only between t0 and t1. */
  span(obj, t0, t1) {
    this.show(obj, t0);
    if (t1 !== undefined) this.hide(obj, t1);
  }

  /** Appears at t0 and grows along an axis from nothing (anchored at its origin). */
  grow(obj, t0, t1, axis = 'y', ease = 'out') {
    this.show(obj, t0);
    this.tween(obj.scale, axis, t0, t1, obj.scale[axis], ease, 0.0001);
  }

  /** The reverse of grow, then hidden. */
  shrink(obj, t0, t1, axis = 'y', ease = 'in') {
    this.tween(obj.scale, axis, t0, t1, 0.0001, ease);
    this.hide(obj, t1);
  }

  /** Appears at t0 above its place (by h) and comes down into it. */
  drop(obj, t0, t1, h = 3, ease = 'out3') {
    this.show(obj, t0);
    this.tween(obj.position, 'y', t0, t1, obj.position.y, ease, obj.position.y + h);
  }

  /** Lifts away by h and is hidden. */
  lift(obj, t0, t1, h = 3, ease = 'in') {
    this.tween(obj.position, 'y', t0, t1, obj.position.y + h, ease);
    this.hide(obj, t1);
  }

  /** Appears with a quick pop of scale. */
  pop(obj, t0, d = 0.35) {
    this.show(obj, t0);
    for (const a of ['x', 'y', 'z']) this.tween(obj.scale, a, t0, t0 + d, obj.scale[a], 'back', 0.0001);
  }

  /** Scales to nothing and is hidden. */
  unpop(obj, t0, d = 0.3) {
    for (const a of ['x', 'y', 'z']) this.tween(obj.scale, a, t0, t0 + d, 0.0001, 'in');
    this.hide(obj, t0 + d);
  }

  move(obj, t0, t1, to, ease = 'io') {
    if (to.x !== undefined) this.tween(obj.position, 'x', t0, t1, to.x, ease);
    if (to.y !== undefined) this.tween(obj.position, 'y', t0, t1, to.y, ease);
    if (to.z !== undefined) this.tween(obj.position, 'z', t0, t1, to.z, ease);
  }

  /**
   * Opacity of a material that belongs to this animation alone. At 0 the
   * objects that use it are hidden; pass them in `objs`.
   */
  fade(mat, t0, t1, to, from, objs = []) {
    const c = this.channel(mat, 'opacity');
    if (!mat.userData.fadeHook) {
      mat.userData.fadeHook = true;
      mat.userData.fadeObjs = [];
      this.each(() => {
        const o = mat.opacity;
        const tr = o < 0.995;
        if (mat.transparent !== tr) {
          mat.transparent = tr;
          mat.needsUpdate = true;
        }
        mat.depthWrite = o > 0.6;
        for (const ob of mat.userData.fadeObjs) ob.visible = o > 0.004;
      });
    }
    for (const o of objs) if (!mat.userData.fadeObjs.includes(o)) mat.userData.fadeObjs.push(o);
    if (c.keys.length === 0 && from !== undefined) c.base = from;
    this.tween(mat, 'opacity', t0, t1, to, 'io', from);
  }

  /**
   * Change the extent of a stretchBox between t0 and t1. `to` holds any of
   * x0, y0, z0, x1, y1, z1.
   */
  stretch(box, t0, t1, to, ease = 'io') {
    if (!box.userData.stretchHook) {
      box.userData.stretchHook = true;
      this.each(() => box.sync());
    }
    for (const k of Object.keys(to)) this.tween(box.s, k, t0, t1, to[k], ease);
  }

  /** Split [t0, t1] among n items that overlap by `overlap` (0..1). cb(i, a, b). */
  stagger(n, t0, t1, cb, overlap = 0.5) {
    if (n <= 0) return;
    const d = (t1 - t0) / (1 + (n - 1) * (1 - overlap));
    const step = d * (1 - overlap);
    for (let i = 0; i < n; i++) cb(i, t0 + i * step, t0 + i * step + d);
  }
}
