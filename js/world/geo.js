// Geometry helpers. All UVs are in metres, so a texture whose repeat is
// 1 / (its size in metres) tiles at true scale on every surface.

import * as THREE from '../vendor/three.module.js';

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();

// faces of a unit box: normal, and the two in-plane axes (u, v)
const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

/** Many boxes merged into one geometry (one draw call). */
export class BoxBatch {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.idx = [];
  }

  /**
   * A box of size (sx, sy, sz) centred at (x, y, z), turned by ry about the
   * vertical axis. Faces listed in `skip` ('+x', '-y', …) are left out.
   */
  add(x, y, z, sx, sy, sz, ry = 0, matrix = null) {
    _m.makeRotationY(ry).setPosition(x, y, z);
    if (matrix) _m.premultiply(matrix);
    _nm.getNormalMatrix(_m);
    const h = [sx / 2, sy / 2, sz / 2];
    for (const f of FACES) {
      const base = this.pos.length / 3;
      const ax = (a) => Math.abs(a[0]) * h[0] + Math.abs(a[1]) * h[1] + Math.abs(a[2]) * h[2];
      const hn = ax(f.n);
      const hu = ax(f.u);
      const hv = ax(f.v);
      // uv offsets from the box centre keep neighbouring boxes from sharing a seam
      const ou = x * f.u[0] + z * f.u[2] + y * f.u[1];
      const ov = x * f.v[0] + z * f.v[2] + y * f.v[1];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        _v.set(
          f.n[0] * hn + f.u[0] * hu * su + f.v[0] * hv * sv,
          f.n[1] * hn + f.u[1] * hu * su + f.v[1] * hv * sv,
          f.n[2] * hn + f.u[2] * hu * su + f.v[2] * hv * sv,
        ).applyMatrix4(_m);
        this.pos.push(_v.x, _v.y, _v.z);
        _n.set(f.n[0], f.n[1], f.n[2]).applyMatrix3(_nm).normalize();
        this.nor.push(_n.x, _n.y, _n.z);
        this.uv.push(ou + hu * su, ov + hv * sv);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }

  /** A box given by its two opposite corners. */
  span(x0, y0, z0, x1, y1, z1) {
    return this.add((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  }

  /** A bar of square section t from point a to point b. */
  bar(a, b, t, t2 = t) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    if (len < 1e-6) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const mid = A.clone().add(B).multiplyScalar(0.5);
    const M = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    return this.add(0, 0, 0, t, len, t2, 0, M);
  }

  get count() {
    return this.idx.length / 36;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }

  mesh(mat, opts) {
    return mesh(this.build(), mat, opts);
  }
}

/** A mesh that casts and receives shadows unless told otherwise. */
export function mesh(geo, mat, { pos, rot, cast = true, receive = true, name } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (name) m.name = name;
  return m;
}

/** One box as a mesh, its origin at the centre of its base when `base` is set. */
export function box(sx, sy, sz, mat, { pos = [0, 0, 0], base = false, ...rest } = {}) {
  const g = new BoxBatch().add(0, base ? sy / 2 : 0, 0, sx, sy, sz).build();
  return mesh(g, mat, { pos, ...rest });
}

/** A horizontal rectangle facing up, UVs in metres. */
export function slabTop(x0, z0, x1, z1, y, mat, opts = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0, -z1, x1, -z1, x1, -z0, x0, -z0], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return mesh(g, mat, { cast: false, ...opts });
}

/** A flat polygon (list of [x, z]) facing up at height y, with optional holes. */
export function flat(points, y, mat, { holes = [], ...opts } = {}) {
  const sh = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return mesh(g, mat, { cast: false, ...opts });
}

/**
 * A polygon in plan (list of [x, z]) extruded upward from y0 to y1, with
 * optional holes. UVs are in metres.
 */
export function prism(points, y0, y1, mat, { holes = [], ...opts } = {}) {
  const sh = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return mesh(g, mat, opts);
}

/**
 * A profile in the vertical plane (list of [a, y]) extruded sideways by `width`,
 * centred on the extrusion axis. The profile's `a` runs along local x.
 */
export function profile(points, width, mat, opts = {}) {
  const sh = new THREE.Shape(points.map(([a, y]) => new THREE.Vector2(a, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false });
  g.translate(0, 0, -width / 2);
  return mesh(g, mat, opts);
}

/** A box with softened edges, centred. */
export function rbox(sx, sy, sz, r, mat, opts = {}) {
  r = Math.min(r, sx / 2 - 1e-3, sy / 2 - 1e-3, sz / 2 - 1e-3);
  const w = sx - 2 * r;
  const h = sy - 2 * r;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, -h / 2);
  sh.lineTo(w / 2, -h / 2);
  sh.lineTo(w / 2, h / 2);
  sh.lineTo(-w / 2, h / 2);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: sz - 2 * r,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 2,
    curveSegments: 1,
  });
  g.translate(0, 0, -(sz - 2 * r) / 2);
  return mesh(g, mat, opts);
}

/** A cylinder along the y axis; `axis` 'x' or 'z' lays it down. */
export function cyl(r, h, mat, { seg = 20, axis = 'y', r2, open = false, ...opts } = {}) {
  const g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg, 1, open);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return mesh(g, mat, opts);
}

/** A group with children, placed. */
export function group(children = [], { pos, rot, name } = {}) {
  const g = new THREE.Group();
  for (const c of children) if (c) g.add(c);
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  if (name) g.name = name;
  return g;
}

/** Deterministic random numbers (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A lumpy mound: a squashed sphere with noise, origin at the centre of its base. */
export function mound(rx, h, rz, mat, seed = 1, opts = {}) {
  const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const r = rng(seed);
  const p = g.attributes.position;
  const bumps = Array.from({ length: 7 }, () => [r() * 6.28, 0.6 + r() * 2.4, 0.05 + r() * 0.1]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    let k = 1;
    for (const [ph, fr, am] of bumps) k += am * Math.sin(a * Math.round(fr * 2) + ph) * (1 - y * 0.5);
    p.setXYZ(i, x * rx * k, Math.pow(y, 0.8) * h * (0.85 + 0.15 * k), z * rz * k);
  }
  g.computeVertexNormals();
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i) + p.getY(i));
  return mesh(g, mat, opts);
}

/**
 * Crumbled soil at the foot of a dug face: a geometry that runs along z from 0 to `len`. Its top
 * edge is at y = 0, a little back from x = 0 and bitten in scallops (the width of a bucket); from
 * there it falls, unevenly, to its toe on the floor at y = -h, about `run` further towards -x.
 */
export function talus(len, h, run, seed = 1) {
  const r = rng(seed);
  const nz = Math.max(4, Math.round(len / 0.3));
  const rows = [0, 0, 0.18, 0.4, 0.62, 0.82, 1]; // the first row is the lip at x = 0
  const ph = r() * 6.28;
  const wob = Array.from({ length: nz + 1 }, () => [r(), r(), r()]);
  const pos = [];
  const uv = [];
  for (let i = 0; i <= nz; i++) {
    const z = (len * i) / nz;
    const bite = 0.12 + 0.34 * Math.abs(Math.sin((z / 1.25) * Math.PI + ph)) + 0.1 * wob[i][0];
    const reach = run * (0.75 + 0.5 * wob[i][1]);
    rows.forEach((s, j) => {
      const lip = j === 0;
      const x = lip ? 0 : -bite - (reach - bite) * Math.pow(s, 0.85);
      const lump = lip || j === 1 ? 0 : (r() - 0.35) * 0.16 * (0.4 + s);
      const y = lip ? 0 : -0.02 - (h - 0.02) * Math.pow(s, 1.25) + lump;
      pos.push(x, Math.max(-h, y), z);
      uv.push(z, -x - y);
    });
  }
  const idx = [];
  const R = rows.length;
  for (let i = 0; i < nz; i++) for (let j = 0; j < R - 1; j++) {
    const a = i * R + j;
    const b = (i + 1) * R + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Replace the meshes under `root` by one mesh per material, with every
 * transform baked in. For scenery that never moves.
 */
export function merged(root, { cast = true, receive = true } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const by = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(o);
  });
  const out = new THREE.Group();
  out.name = root.name;
  const m4 = new THREE.Matrix4();
  const n3 = new THREE.Matrix3();
  const v = new THREE.Vector3();
  for (const [mat, list] of by) {
    const pos = [];
    const nor = [];
    const uv = [];
    const col = [];
    const idx = [];
    const coloured = list.some((o) => o.geometry.attributes.color);
    for (const o of list) {
      const g = o.geometry;
      m4.multiplyMatrices(inv, o.matrixWorld);
      n3.getNormalMatrix(m4);
      const base = pos.length / 3;
      const P = g.attributes.position;
      const N = g.attributes.normal;
      const U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m4);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize();
        nor.push(v.x, v.y, v.z);
        uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
        if (coloured) {
          const C = g.attributes.color;
          col.push(C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1);
        }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
      else for (let i = 0; i < P.count; i++) idx.push(base + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (coloured) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    out.add(mesh(g, mat, { cast, receive }));
  }
  out.position.copy(root.position);
  out.quaternion.copy(root.quaternion);
  out.scale.copy(root.scale);
  return out;
}

/**
 * A box whose extent can change without its texture stretching: its UVs are
 * recomputed from its corners. Animate the numbers in `box.s` (x0, y0, z0, x1,
 * y1, z1) and call `box.sync()` each frame; `Anim.stretch` does both.
 */
export function stretchBox(x0, y0, z0, x1, y1, z1, mat, opts = {}) {
  const g = new BoxBatch().add(0, 0, 0, 1, 1, 1).build();
  const P = g.attributes.position;
  const U = g.attributes.uv;
  const sign = Array.from(P.array, (v) => v > 0);
  const m = mesh(g, mat, opts);
  m.frustumCulled = false;
  m.s = { x0, y0, z0, x1, y1, z1 };
  let last = '';
  m.sync = () => {
    const s = m.s;
    const key = `${s.x0},${s.y0},${s.z0},${s.x1},${s.y1},${s.z1}`;
    if (key === last) return;
    last = key;
    for (let i = 0; i < 24; i++) {
      const x = sign[i * 3] ? s.x1 : s.x0;
      const y = sign[i * 3 + 1] ? s.y1 : s.y0;
      const z = sign[i * 3 + 2] ? s.z1 : s.z0;
      P.setXYZ(i, x, y, z);
      const f = FACES[i >> 2];
      U.setXY(i, x * f.u[0] + y * f.u[1] + z * f.u[2], x * f.v[0] + y * f.v[1] + z * f.v[2]);
    }
    P.needsUpdate = true;
    U.needsUpdate = true;
  };
  m.sync();
  return m;
}

/**
 * A curved plate: the outline `pts` ([x, y], in order) is swept along z through `stations`
 * ([z, dx]: the outline is shifted by dx along x there). The surface faces to the left of the
 * direction of the outline (an outline that goes up faces +x). Shading is smooth along the
 * outline and creased at the stations.
 */
export function sweep(pts, stations, mat, opts = {}) {
  const pos = [];
  const nor = [];
  const uv = [];
  const n = pts.length;
  const tang = pts.map((_, j) => {
    const a = pts[Math.max(0, j - 1)];
    const b = pts[Math.min(n - 1, j + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const len = [0];
  for (let j = 1; j < n; j++) len[j] = len[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
  for (let i = 0; i < stations.length - 1; i++) {
    const [z0, d0] = stations[i];
    const [z1, d1] = stations[i + 1];
    const m = (d1 - d0) / (z1 - z0);
    const put = (j, z, d) => {
      const [tx, ty] = tang[j];
      const l = Math.hypot(ty, tx, ty * m);
      pos.push(pts[j][0] + d, pts[j][1], z);
      nor.push(ty / l, -tx / l, (-ty * m) / l);
      uv.push(z, len[j]);
    };
    for (let j = 0; j < n - 1; j++) {
      put(j, z0, d0);
      put(j + 1, z1, d1);
      put(j, z1, d1);
      put(j, z0, d0);
      put(j + 1, z0, d0);
      put(j + 1, z1, d1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return mesh(g, mat, opts);
}

/**
 * The soil a blade pushes ahead of itself. The blade stands at x = 0 and pushes towards +x; the
 * heap is `width` wide (along z), `h` high where it leans on the blade and runs out `len` ahead.
 * `mesh.morphTargetInfluences[0]` from 0 to 1 lets the steep face that leaned on the blade
 * slump, as it does once the blade is taken away. `back(y)` is the blade's face (x at height y).
 */
export function pushedHeap(len, h, width, mat, seed = 1, { back = () => 0, shift = 0 } = {}) {
  const r = rng(seed);
  const NU = 22;
  const NV = 11;
  const wob = Array.from({ length: 6 }, () => [r() * 6.28, 1 + Math.floor(r() * 5), 0.03 + r() * 0.06]);
  const noise = (u, k) => wob.reduce((s, [ph, fr, am], i) => s + (i % 2 === k ? am * Math.sin(u * fr * 2.2 + ph) : 0), 0);
  const A = [];
  const B = [];
  const uv = [];
  const idx = [];
  const W = width / 2;
  for (let i = 0; i <= NU; i++) {
    const u = -1 + (2 * i) / NU;
    const side = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.7); // falls away at both ends
    const top = h * side * (1 + noise(u, 0));
    const reach = len * (1 - 0.42 * u * u) * (1 + noise(u, 1)) * (0.25 + 0.75 * side);
    const z = u * W * (1 + 0.04 * Math.sin(u * 7 + seed));
    // two rows of the face that leans on the blade, then the rows of the slope ahead
    const rows = [[0, 0], [0, 0.5]];
    for (let j = 0; j <= NV; j++) rows.push([j / NV, 1]);
    rows.forEach(([v, wall], j) => {
      let x, y, xr, yr;
      if (j < 2) {
        y = top * wall * 0.95;
        x = back(y) + 0.02;
        // slumped: the foot runs back, the face leans at the slope soil takes by itself
        yr = y * 0.9;
        xr = -top * (1.15 - 1.06 * wall);
      } else {
        const f = v < 0.12 ? 0.95 + 0.05 * (v / 0.12) : Math.pow(1 - (v - 0.12) / 0.88, 1.15);
        y = top * f * (1 + 0.5 * noise(u * 2 + v * 5, 0) * (1 - v));
        x = v === 0 ? back(y) + 0.02 : v * reach;
        const fr = v < 0.2 ? 0.86 + 0.14 * (v / 0.2) : Math.pow(1 - (v - 0.2) / 0.8, 1.15);
        yr = top * fr * (1 + 0.5 * noise(u * 2 + v * 5, 0) * (1 - v));
        xr = v === 0 ? -top * 0.1 : v * reach * 1.04;
      }
      if (j === rows.length - 1) y = yr = 0;
      A.push(x + shift, y, z);
      B.push(xr + shift, yr, z);
      uv.push(x, z + y);
    });
    if (i < NU) {
      const R = rows.length;
      for (let j = 0; j < R - 1; j++) {
        const a = i * R + j;
        const b = a + R;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const make = (P) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const g = make(A);
  const g2 = make(B);
  g.morphAttributes.position = [g2.attributes.position];
  g.morphAttributes.normal = [g2.attributes.normal];
  const m = mesh(g, mat);
  m.morphTargetInfluences[0] = 0;
  return m;
}

let _bore;
/** The dark inside of a tube (shared). */
const bore = () => (_bore ??= new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 1, side: THREE.DoubleSide }));

/**
 * A hollow tube along `axis`, centred on the origin: outer wall and the two rims in `mat`, the
 * bore dark. `plug` lists distances from the centre along the axis where the bore is closed
 * by a dark disc (where the tube runs through something solid, so one does not look into it).
 */
export function tube(ro, ri, len, mat, { seg = 18, axis = 'y', plug = [], pos, cast = true, ...opts } = {}) {
  const g = new THREE.Group();
  const turn = (geo) => {
    if (axis === 'x') geo.rotateZ(Math.PI / 2);
    if (axis === 'z') geo.rotateX(Math.PI / 2);
    return geo;
  };
  g.add(mesh(turn(new THREE.CylinderGeometry(ro, ro, len, seg, 1, true)), mat, { cast, ...opts }));
  for (const s of [-1, 1]) {
    const ring = new THREE.RingGeometry(ri, ro, seg);
    ring.rotateX(-s * Math.PI / 2);
    ring.translate(0, (s * len) / 2, 0);
    g.add(mesh(turn(ring), mat, { cast: false, ...opts }));
  }
  g.add(mesh(turn(new THREE.CylinderGeometry(ri, ri, len, seg, 1, true)), bore(), { cast: false }));
  for (const d of plug) {
    const disc = new THREE.CircleGeometry(ri, seg);
    disc.rotateX(Math.PI / 2);
    disc.translate(0, d, 0);
    g.add(mesh(turn(disc), bore(), { cast: false }));
  }
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  return g;
}
