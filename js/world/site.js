// The ground of the lot, and everything about it that changes during the
// film: the wild vegetation that is stripped, and the pit that is dug.
//
// The pit is there from the start, filled by lanes of soil whose tops are level
// with the ground. Digging cuts a lane back; the pit behind it shows.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, slabTop, flat, rng, stretchBox } from './geo.js';
import { mats, own } from './mats.js';
import { LOT, PIT, YARD_X } from './spec.js';
import { tree } from './env.js';

function quad(a, b, c, d, mat) {
  // a, b, c, d counter-clockwise seen from the outside; UVs from position
  const g = new THREE.BufferGeometry();
  const P = [a, b, c, d].flat();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const uv = [];
  for (const p of [a, b, c, d]) uv.push(p[0] + p[1] * 0.6, -p[2] + p[1] * 0.6);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return mesh(g, mat, { cast: false });
}

export const LANES = 3; // lanes of the pit along x, from z0 to z1
export const VEG = 8;   // strips of vegetation, from z0 to z1

export function buildSite(scene) {
  const M = mats();
  const site = new THREE.Group();
  site.name = 'site';
  scene.add(site);

  const { top, floor, ramp, depth } = PIT;
  const D = -depth;

  // the soil of the lot, with a hole where the pit and its ramp will be
  const hole = [
    [top.x0, top.z0], [top.x1, top.z0], [top.x1, ramp.z0], [ramp.x1, ramp.z0],
    [ramp.x1, ramp.z1], [top.x1, ramp.z1], [top.x1, top.z1], [top.x0, top.z1],
  ];
  const soil = flat([[LOT.x0, LOT.z0], [LOT.x1, LOT.z0], [LOT.x1, LOT.z1], [LOT.x0, LOT.z1]], 0, M.soil, { holes: [hole] });
  site.add(soil);

  // the pit itself
  const pit = new THREE.Group();
  const floorMat = own(M.soilDeep, { color: new THREE.Color(0.9, 0.87, 0.84) });
  const pitFloor = slabTop(floor.x0, floor.z0, floor.x1, floor.z1, D, floorMat);
  pit.add(pitFloor);
  const s = own(M.soilDeep, { color: new THREE.Color(0.7, 0.66, 0.62) }); // the cut sides read darker than the floor
  // sloped sides (north = back, south = front, west, east in two parts around the ramp)
  pit.add(quad([top.x0, 0, top.z0], [floor.x0, D, floor.z0], [floor.x1, D, floor.z0], [top.x1, 0, top.z0], s));
  pit.add(quad([top.x1, 0, top.z1], [floor.x1, D, floor.z1], [floor.x0, D, floor.z1], [top.x0, 0, top.z1], s));
  pit.add(quad([top.x0, 0, top.z1], [floor.x0, D, floor.z1], [floor.x0, D, floor.z0], [top.x0, 0, top.z0], s));
  pit.add(quad([top.x1, 0, top.z0], [floor.x1, D, floor.z0], [floor.x1, D, ramp.z0], [top.x1, 0, ramp.z0], s));
  pit.add(quad([top.x1, 0, ramp.z1], [floor.x1, D, ramp.z1], [floor.x1, D, floor.z1], [top.x1, 0, top.z1], s));
  // the ramp and its two side walls
  pit.add(quad([ramp.x0, D, ramp.z1], [ramp.x1, 0, ramp.z1], [ramp.x1, 0, ramp.z0], [ramp.x0, D, ramp.z0], s));
  for (const z of [ramp.z0, ramp.z1]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ramp.x1, 0, z, top.x1, 0, z, floor.x1, D, z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([ramp.x1, 0, top.x1, 0, floor.x1, D], 2));
    g.setIndex([0, 1, 2]);
    g.computeVertexNormals();
    const w = mesh(g, own(s, { side: THREE.DoubleSide }), { cast: false });
    pit.add(w);
  }
  site.add(pit);

  // the soil that fills the pit: three lanes along x, and the ramp. Digging cuts a lane
  // back from the west: lane.cut(x) leaves only the part east of x.
  const fill = (x0, z0, x1, z1) => {
    const top = stretchBox(x0, -0.03, z0, x1, 0, z1, M.soil, { cast: false });
    const body = stretchBox(x0, -depth - 0.4, z0, x1, -0.03, z1, M.soilDeep, { cast: false });
    pit.add(top, body);
    const lane = { x0, x1, z0, z1, front: x0 };
    lane.cut = (x) => {
      const f = Math.min(x1, Math.max(x0, x));
      lane.front = f;
      top.s.x0 = body.s.x0 = f;
      top.sync();
      body.sync();
      top.visible = body.visible = f < x1 - 0.001;
    };
    return lane;
  };
  const lw = (top.z1 - top.z0) / LANES;
  const lanes = [];
  for (let i = 0; i < LANES; i++) lanes.push(fill(top.x0, top.z0 + i * lw, top.x1, top.z0 + (i + 1) * lw));
  const rampFill = fill(top.x1, ramp.z0, ramp.x1, ramp.z1);

  // wild vegetation over the whole lot, in strips that are cleared from x0 towards x1
  const veg = [];
  const vw = (LOT.z1 - LOT.z0) / VEG;
  const r = rng(909);
  const dry = own(M.leafOlive, { color: new THREE.Color(0x7d8a4a) });
  for (let i = 0; i < VEG; i++) {
    const z0 = LOT.z0 + i * vw;
    const cover = stretchBox(LOT.x0, 0, z0, YARD_X, 0.09, z0 + vw, M.wild, { cast: false });
    site.add(cover);
    // weeds and bushes standing on the strip, each with its x so it can go when the blade reaches it
    const bushes = [];
    const n = 6 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const b = tree('bush', 0.3 + r() * 0.5, 700 + i * 20 + k);
      b.position.set(LOT.x0 + 1 + r() * (YARD_X - LOT.x0 - 2), 0.05, z0 + 0.4 + r() * (vw - 0.8));
      const m = r() > 0.45 ? M.leaf : dry;
      b.traverse((o) => {
        if (o.isMesh) o.material = m;
      });
      site.add(b);
      bushes.push(b);
    }
    veg.push({ cover, bushes, z0, z1: z0 + vw });
  }

  // the yard east of the strips: wild at first, then covered with gravel from the front to the back
  const vegEast = stretchBox(YARD_X, 0, LOT.z0, LOT.x1, 0.09, LOT.z1, M.wild, { cast: false });
  const yard = stretchBox(YARD_X, 0, LOT.z1, LOT.x1, 0.07, LOT.z1, M.gravel, { cast: false });
  yard.visible = false;
  site.add(vegEast, yard);

  return { site, soil, pit, pitFloor, floorMat, lanes, rampFill, laneWidth: lw, veg, vegWidth: vw, vegEast, yard };
}

/** When the pit is filled back (chapter 6), movers that are given the time stand on level ground again. */
export const pitState = { filledAt: Infinity };

/** The height of the ground at (x, z) once the pit is dug: 0 around it, the floor, the slopes, the ramp. */
export function groundAt(x, z, t) {
  if (t >= pitState.filledAt) return 0;
  const { top, floor, ramp, depth } = PIT;
  if (z > ramp.z0 && z < ramp.z1 && x > ramp.x0) return x < ramp.x1 ? (-depth * (ramp.x1 - x)) / (ramp.x1 - ramp.x0) : 0;
  const run = top.x1 - floor.x1;
  const dx = Math.max(floor.x0 - x, x - floor.x1, 0);
  const dz = Math.max(floor.z0 - z, z - floor.z1, 0);
  return -depth * (1 - Math.min(1, Math.max(dx, dz) / run));
}
