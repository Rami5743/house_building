// Look for things that drive or walk through other things.
//
//   node tools/audit.mjs [--from 0 --to END] [--step 0.1] [--chapter ID] [--boxes] [--kind dozer]
//
// Every machine, vehicle and walker is a Mover (js/world/mover.js). At each step
// of the film the solid body of every visible mover (a box, see HULL below) is
// tested against the triangles of everything else that is visible. Hits are
// grouped into intervals and printed with the moment, the mover and what it
// touched. --boxes prints the bounding box of each kind of mover instead.
//
// A hit is not always a fault (a loader's bucket is meant to enter a pile):
// look at the moment with tools/shots.mjs before changing anything.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = resolve(fileURLToPath(import.meta.url), '../..');
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? def : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1];
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };

// The solid body of each kind of mover, in its own coordinates (x forward, y up):
// [x0, x1, half width, y0, y1]. Arms, booms and buckets are left out, they reach
// over things on purpose. y0 is above the ground so that kerbs and soil do not count.
const HULL = {
  dozer: [-2.5, 2.56, 1.75, 0.4, 2.6],
  loader: [-2.95, 2.0, 1.38, 0.45, 2.8],
  excavator: [-2.2, 2.2, 1.38, 0.4, 2.6],
  roller: [-2.5, 2.5, 1.18, 0.4, 2.6],
  pilingRig: [-2.5, 2.4, 1.28, 0.4, 2.6],
  dumpTruck: [-4.1, 4.1, 1.3, 0.5, 2.6],
  craneTruck: [-4.1, 4.1, 1.3, 0.5, 2.4],
  mixerTruck: [-4.3, 4.1, 1.3, 0.5, 3.0],
  concretePump: [-5.6, 4.1, 1.3, 0.5, 2.6],
  mobileCrane: [-4.8, 4.6, 1.45, 0.5, 2.6],
  car: [-2.05, 2.05, 0.9, 0.3, 1.3],
  walker: [-0.2, 0.2, 0.22, 0.45, 1.6],
};

const server = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const data = await readFile(join(root, p === '/' ? 'index.html' : p));
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?shot`);
await page.waitForFunction('window.__ready', null, { timeout: 180000 });
const film = await page.evaluate('({ total: window.film.total, chapters: window.film.chapters })');

let from = Number(arg('from', 0));
let to = Number(arg('to', film.total));
if (arg('chapter')) {
  const ch = film.chapters.find((c) => c.id === arg('chapter'));
  if (!ch) throw new Error(`no chapter ${arg('chapter')}`);
  from = ch.t0;
  to = ch.t1;
}
const step = Number(arg('step', 0.1));

const result = await page.evaluate(
  async ({ from, to, step, HULL, boxes, only }) => {
    const THREE = await import('./js/vendor/three.module.js');
    const raw = window.film.raw;
    const { A, scene, M } = raw;
    const movers = A.movers || [];
    const matName = new Map(Object.entries(M).map(([k, v]) => [v, k]));
    // what may be driven through: soil, plants, loose material, markings
    const SOFT = new Set(['soil', 'soilDark', 'soilWet', 'gravel', 'grass', 'leaf', 'leafDark', 'bush', 'sand', 'lawn', 'concreteWet']);
    const ownerOf = new Map();
    movers.forEach((m, i) => m.g.traverse((o) => ownerOf.set(o, i)));
    const describe = (o) => {
      const names = [];
      for (let p = o; p && p !== scene; p = p.parent) if (p.name) names.unshift(p.name);
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      const own = ownerOf.get(o);
      const what = matName.get(mat) || `#${mat.color ? mat.color.getHexString() : '?'}`;
      return own !== undefined ? { group: `${movers[own].kind}#${own}`, what } : { group: names.join('/') || '?', what };
    };

    if (boxes) {
      // the bounding box of each kind, in its own coordinates, at a moment it is visible
      const out = {};
      const inv = new THREE.Matrix4();
      const b = new THREE.Box3();
      const v = new THREE.Vector3();
      for (let t = from; t <= to; t += 2) {
        A.update(t);
        scene.updateMatrixWorld(true);
        for (const m of movers) {
          if (out[m.kind]) continue;
          let vis = true;
          for (let p = m.g; p; p = p.parent) if (!p.visible) vis = false;
          if (!vis) continue;
          inv.copy(m.g.matrixWorld).invert();
          b.makeEmpty();
          m.g.traverse((o) => {
            if (!o.isMesh || !o.visible) return;
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const bb = o.geometry.boundingBox;
            for (let k = 0; k < 8; k++) {
              v.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
              b.expandByPoint(v);
            }
          });
          out[m.kind] = [b.min.x, b.max.x, b.min.z, b.max.z, b.min.y, b.max.y].map((x) => +x.toFixed(2));
        }
      }
      return { boxes: out };
    }

    // ---- triangle against box (separating axes), the box centred on the origin ----
    const triBox = (h, a, b, c) => {
      const mn = (p, q, r) => Math.min(p, q, r);
      const mx = (p, q, r) => Math.max(p, q, r);
      for (let i = 0; i < 3; i++) if (mn(a[i], b[i], c[i]) > h[i] || mx(a[i], b[i], c[i]) < -h[i]) return false;
      const e = [
        [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        [c[0] - b[0], c[1] - b[1], c[2] - b[2]],
        [a[0] - c[0], a[1] - c[1], a[2] - c[2]],
      ];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          // axis = unit(i) x e[j]
          const ax = [0, 0, 0];
          const u = (i + 1) % 3;
          const w = (i + 2) % 3;
          ax[u] = -e[j][w];
          ax[w] = e[j][u];
          const pa = ax[0] * a[0] + ax[1] * a[1] + ax[2] * a[2];
          const pb = ax[0] * b[0] + ax[1] * b[1] + ax[2] * b[2];
          const pc = ax[0] * c[0] + ax[1] * c[1] + ax[2] * c[2];
          const r = h[0] * Math.abs(ax[0]) + h[1] * Math.abs(ax[1]) + h[2] * Math.abs(ax[2]);
          if (mn(pa, pb, pc) > r || mx(pa, pb, pc) < -r) return false;
        }
      }
      const n = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]];
      const d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
      const r = h[0] * Math.abs(n[0]) + h[1] * Math.abs(n[1]) + h[2] * Math.abs(n[2]);
      return Math.abs(d) <= r;
    };

    const _v = new THREE.Vector3();
    const _m = new THREE.Matrix4();
    const _im = new THREE.Matrix4();
    const _inv = new THREE.Matrix4();
    const _box = new THREE.Box3();
    const _mb = new THREE.Box3();
    const cache = new WeakMap(); // mesh -> { key, box }
    const worldBox = (o) => {
      const e = o.matrixWorld.elements;
      let key = o.isInstancedMesh ? o.count : 0;
      for (let i = 0; i < 16; i++) key = key * 31 + e[i];
      let c = cache.get(o);
      if (c && c.key === key) return c.box;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const box = new THREE.Box3();
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, _im);
          _m.multiplyMatrices(o.matrixWorld, _im);
          _box.copy(o.geometry.boundingBox).applyMatrix4(_m);
          box.union(_box);
        }
      } else box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      c = { key, box };
      cache.set(o, c);
      return box;
    };
    // does any triangle of geometry `geo`, placed by `mat` (into the mover's space), cut the box?
    const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const hitGeo = (geo, mat, ctr, h) => {
      const pos = geo.attributes.position;
      const idx = geo.index;
      const n = idx ? idx.count : pos.count;
      const e = mat.elements;
      for (let i = 0; i < n; i += 3) {
        for (let k = 0; k < 3; k++) {
          const j = idx ? idx.getX(i + k) : i + k;
          const x = pos.getX(j);
          const y = pos.getY(j);
          const z = pos.getZ(j);
          P[k][0] = e[0] * x + e[4] * y + e[8] * z + e[12] - ctr[0];
          P[k][1] = e[1] * x + e[5] * y + e[9] * z + e[13] - ctr[1];
          P[k][2] = e[2] * x + e[6] * y + e[10] * z + e[14] - ctr[2];
        }
        if (triBox(h, P[0], P[1], P[2])) {
          return _v.set(P[0][0] + ctr[0], P[0][1] + ctr[1], P[0][2] + ctr[2]);
        }
      }
      return null;
    };

    const hits = new Map(); // "mover|mesh" -> { mover, what, times: [], at }
    const meshes = [];
    const collect = (o) => {
      if (!o.visible) return;
      if (o.isMesh) {
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        const soft = SOFT.has(matName.get(mat)) || (mat.transparent && mat.opacity < 0.3) || mat.depthTest === false || o.userData.soft;
        if (!soft && o.scale.x * o.scale.y * o.scale.z !== 0) meshes.push(o);
      }
      for (const c of o.children) collect(c);
    };
    const ids = new Map();
    let nid = 0;
    const steps = Math.round((to - from) / step);
    for (let s = 0; s <= steps; s++) {
      const t = from + s * step;
      A.update(t);
      scene.updateMatrixWorld(true);
      meshes.length = 0;
      collect(scene);
      movers.forEach((m, mi) => {
        const hull = HULL[m.kind];
        if (!hull || (only && m.kind !== only)) return;
        for (let p = m.g; p; p = p.parent) if (!p.visible) return;
        const ctr = [(hull[0] + hull[1]) / 2, (hull[3] + hull[4]) / 2, 0];
        const h = [(hull[1] - hull[0]) / 2 - 0.05, (hull[4] - hull[3]) / 2, hull[2] - 0.05];
        _inv.copy(m.g.matrixWorld).invert();
        _mb.makeEmpty();
        for (let k = 0; k < 8; k++) {
          _v.set(ctr[0] + (k & 1 ? h[0] : -h[0]), ctr[1] + (k & 2 ? h[1] : -h[1]), ctr[2] + (k & 4 ? h[2] : -h[2])).applyMatrix4(m.g.matrixWorld);
          _mb.expandByPoint(_v);
        }
        for (const o of meshes) {
          const own = ownerOf.get(o);
          if (own === mi) continue;
          // two walkers side by side are not a fault
          if (m.kind === 'walker' && own !== undefined && movers[own].kind === 'walker') continue;
          if (!worldBox(o).intersectsBox(_mb)) continue;
          let at = null;
          if (o.isInstancedMesh) {
            for (let i = 0; i < o.count && !at; i++) {
              o.getMatrixAt(i, _im);
              _m.multiplyMatrices(o.matrixWorld, _im);
              _box.copy(o.geometry.boundingBox).applyMatrix4(_m);
              if (!_box.intersectsBox(_mb)) continue;
              _m.premultiply(_inv);
              at = hitGeo(o.geometry, _m, ctr, h);
            }
          } else {
            _m.multiplyMatrices(_inv, o.matrixWorld);
            at = hitGeo(o.geometry, _m, ctr, h);
          }
          if (!at) continue;
          if (!ids.has(o)) ids.set(o, nid++);
          const key = `${mi}|${ids.get(o)}`;
          let rec = hits.get(key);
          if (!rec) {
            at.applyMatrix4(m.g.matrixWorld);
            rec = { mover: `${m.kind}#${mi}`, ...describe(o), times: [], at: [at.x, at.y, at.z].map((x) => +x.toFixed(1)) };
            hits.set(key, rec);
          }
          rec.times.push(+t.toFixed(2));
        }
      });
    }
    return { hits: [...hits.values()] };
  },
  { from, to, step, HULL, boxes: !!arg('boxes'), only: arg('kind', '') },
);
await browser.close();
server.close();

if (result.boxes) {
  for (const [k, b] of Object.entries(result.boxes)) console.log(k.padEnd(14), `x ${b[0]}..${b[1]}  z ${b[2]}..${b[3]}  y ${b[4]}..${b[5]}`);
  process.exit(0);
}

const where = (t) => {
  const ch = film.chapters.find((c) => t >= c.t0 && t < c.t1) || film.chapters[film.chapters.length - 1];
  let beat = '';
  for (const [id, b] of Object.entries(ch.T)) if (id !== '$' && t >= b.t0 && t < b.end) beat = id;
  const b = ch.T[beat];
  return `${ch.id}:${beat}${b ? `+${(t - b.t0).toFixed(1)}` : ''}`;
};
// one line for each mover and each thing it touches: the parts of that thing and the runs of time
const groups = new Map();
for (const h of result.hits) {
  const key = `${h.mover}|${h.group}`;
  let gr = groups.get(key);
  if (!gr) groups.set(key, (gr = { mover: h.mover, group: h.group, parts: new Set(), times: new Set(), at: h.at }));
  gr.parts.add(h.what);
  for (const t of h.times) gr.times.add(t);
}
const rows = [];
for (const gr of groups.values()) {
  const times = [...gr.times].sort((a, b) => a - b);
  const runs = [];
  let a = times[0];
  let prev = a;
  for (const t of [...times.slice(1), Infinity]) {
    if (t - prev > Math.max(1, step * 2.5)) {
      runs.push([a, prev]);
      a = t;
    }
    prev = t;
  }
  rows.push({ ...gr, runs, t0: times[0] });
}
rows.sort((p, q) => p.t0 - q.t0);
for (const r of rows) {
  const runs = r.runs.slice(0, 6).map(([a, b]) => `${a.toFixed(1)}-${b.toFixed(1)}`).join(' ') + (r.runs.length > 6 ? ` … (${r.runs.length} runs)` : '');
  console.log(`${where(r.t0).padEnd(22)} ${r.mover.padEnd(15)} ${r.group}  [${[...r.parts].slice(0, 5).join(', ')}]  near ${r.at.join(', ')}  at ${runs}`);
}
console.log(`${rows.length} contact(s) between ${from.toFixed(1)} and ${to.toFixed(1)}`);
