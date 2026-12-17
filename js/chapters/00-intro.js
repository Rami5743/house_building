// Opening: the empty lot, and the building that will stand on it, shown for a
// moment as a see-through model.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch } from '../world/geo.js';
import { B, floorY, COLUMNS, MAMAD, CORE, BALCONIES, ROOF } from '../world/spec.js';

const beats = [
  ['lot', 'זה המגרש. שטח ריק בין בניינים, ברחוב מגורים רגיל.', { hold: 1.2 }],
  ['goal', 'בעוד כשנתיים יעמוד כאן בניין מגורים בן חמש קומות.', { hold: 0.6 }],
  ['go', 'נעקוב אחרי הבנייה מהיום הראשון, שלב אחרי שלב.', { hold: 1.0 }],
];

/** One part of the see-through model: faint faces and bright edges. */
function ghostPart(geo, colour, { through = false } = {}) {
  const face = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, depthTest: !through });
  const line = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: !through });
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, face);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), line);
  m.renderOrder = through ? 20 : 10;
  e.renderOrder = m.renderOrder + 1;
  g.add(m, e);
  g.visible = false;
  // level 0..1 drives both opacities
  const part = { group: g, level: 0, faceMax: 0.42, lineMax: 0.95 };
  part.apply = () => {
    face.opacity = part.level * part.faceMax;
    line.opacity = part.level * part.lineMax;
    g.visible = part.level > 0.004;
  };
  return part;
}

function skeletonGeo() {
  const b = new BoxBatch();
  for (let k = 0; k < B.floors; k++) {
    const y0 = floorY(k);
    const h = B.H - B.slab;
    for (const [x, z, sx, sz] of COLUMNS) b.add(x, y0 + h / 2, z, sx, h, sz);
    for (const m of MAMAD.boxes) b.span(m.x0, y0, m.z0, m.x1, y0 + h, m.z1);
    for (const w of CORE.walls) b.span(w.r[0], y0, w.r[2], w.r[1], y0 + h, w.r[3]);
    // the slab above, with the balconies
    b.span(B.x0, y0 + h, B.z0, B.x1, y0 + B.H, B.z1);
    if (k < B.floors - 1) for (const [x0, x1, z0, z1] of BALCONIES) b.span(x0, y0 + h, z0, x1, y0 + B.H, z1);
  }
  b.span(B.x0, 0.05, B.z0, B.x1, B.y0, B.z1);
  return b.build();
}

function envelopeGeo() {
  const b = new BoxBatch();
  const top = floorY(B.floors);
  b.span(B.x0 - 0.03, B.y0, B.z0 - 0.03, B.x1 + 0.03, top + ROOF.parapet, B.z1 + 0.03);
  b.span(CORE.x0, top, CORE.z0, CORE.x1, top + ROOF.bulkhead, CORE.z1 + 0.03);
  for (let k = 1; k < B.floors; k++) {
    for (const [x0, x1, z0, z1] of BALCONIES) b.span(x0, floorY(k), z1 - 0.08, x1, floorY(k) + 1.05, z1);
  }
  return b.build();
}

export default {
  id: 'intro',
  title: 'פתיחה',
  card: false,
  poster: 10.5,
  beats,

  build({ scene, A, T, cam }) {
    const skel = ghostPart(skeletonGeo(), 0x8fd0ff);
    const env = ghostPart(envelopeGeo(), 0xffffff);
    env.faceMax = 0.72;
    const parts = [skel, env];
    for (const p of parts) scene.add(p.group);
    A.each(() => parts.forEach((p) => p.apply()));

    const lvl = (p, t, v, d = 0.8) => A.tween(p, 'level', t, t + d, v);

    // the camera: a slow arc around the lot, coming closer
    cam.cut(0, { az: 58, el: 34, d: 118, at: [3, 2, 0], fov: 30 });
    cam.to(0, T.go.t0, { az: 34, el: 26, d: 90, at: [3, 5, 0] }, 'out');
    cam.to(T.go.t0, T.go.end + 0.7, { az: 32, el: 28, d: 84, at: [3, 3, 0] });

    // the whole building appears as a white model, and fades away again
    lvl(env, T.goal.t0 + 0.2, 1, 1.4);
    lvl(skel, T.goal.t0 + 0.2, 0.25, 1.4);
    for (const p of parts) lvl(p, T.go.t0 + 0.8, 0, 1.4);
  },
};
