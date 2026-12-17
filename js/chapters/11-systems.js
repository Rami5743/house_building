// Chapter 11 — the systems: the pipes that rise through the shafts, water
// and drains inside an apartment, electricity, the lift, the solar water
// heaters on the roof, and the cabinets at the entrance.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, cyl, stretchBox } from '../world/geo.js';
import { person } from '../world/people.js';
import { B, floorY, CORE, ROOF, SLAB_HOLES } from '../world/spec.js';
import { CLEAR } from '../world/structure.js';

const beats = [
  ['intro', 'הקירות עומדים. עכשיו נכנסות לבניין ה*מערכות*: מים, ביוב, חשמל ומעלית.', { hold: 1 }],
  ['shaft', 'זוכרים את החורים שהשארנו בתקרות? דרכם עוברים הצינורות מקומה לקומה.', { hold: 2 }],
  ['flow', 'מים נקיים עולים מהרחוב אל כל הדירות. מים מלוכלכים יורדים בצינור עבה לביוב.', { hold: 2 }],
  ['water', 'בתוך הדירה צינורות המים עוברים על הרצפה: כחול למים קרים, אדום לחמים.', { hold: 9.5 }],
  ['drain', 'מכל כיור, אסלה ומקלחת יוצא צינור ניקוז, בירידה קלה אל הפיר.', { hold: 5.5 }],
  ['electric', 'חוטי החשמל עוברים בצינורות בקירות ובתקרה, ומגיעים ל*לוח החשמל* של הדירה.', { hold: 7 }],
  ['ac', 'גם למזגן מכינים מראש צינורות, מהחדר אל המרפסת.', { hold: 3 }],
  ['lift', 'בפיר המעלית מרכיבים *מסילות* לכל הגובה, ועליהן נוסע התא.', { hold: 2.5 }],
  ['lift2', 'כשהתא עולה, *משקל נגדי* יורד. כך למנוע שבראש הפיר קל יותר.', { hold: 3 }],
  ['roof', 'על הגג, לכל דירה *דוד שמש*: קולט שחור מחמם את המים, והם נשמרים בדוד.', { hold: 5 }],
  ['ground', 'ובכניסה לבניין: ארון החשמל, מוני המים של כל הדירות וארון כיבוי אש.', { hold: 3 }],
];

export default {
  id: 'systems',
  number: 11,
  title: 'מערכות',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'systems';
    scene.add(g);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const Y = B.y0;
    const ROOFY = floorY(B.floors);
    const tower = world.tower;
    const sc = world.scaffold;
    const tA = T.intro.t0;
    const line = (b, pts, t) => {
      for (let i = 0; i < pts.length - 1; i++) b.bar(pts[i], pts[i + 1], t);
      return b;
    };
    const xmat = (color, opacity = 0.95) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false });
    const xray = (geo, mat, t0, t1) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 30;
      m.visible = false;
      g.add(m);
      if (t0 !== undefined) A.span(m, t0, t1);
      return m;
    };

    // what is cast into the ground storey moves with the slab over it, so that this storey can be opened too
    tower.upper[0].add(world.storeys[0].slab, ...world.storeys[0].sleeves);
    const frame7 = scene.getObjectByName('frame');
    frame7.traverse((o) => {
      if (o.isMesh && o.material === M.rebar) A.hide(o, tA);
    });

    // ---- the shafts, seen through the building ----------------------------------------------------
    const tSh = T.shaft.t0;
    const tFl = T.flow.t0;
    const tX1 = T.flow.end - 0.3;
    const shafts = [SLAB_HOLES[2], SLAB_HOLES[3]];
    const holes = new BoxBatch();
    for (const [x0, x1, z0, z1] of shafts) for (let k = 1; k <= B.floors; k++) holes.span(x0 - 0.15, floorY(k) - 0.22, z0 - 0.15, x1 + 0.15, floorY(k) - 0.02, z1 + 0.15);
    const holeMat = xmat(0xffd23f, 0);
    xray(holes.build(), holeMat, tSh + 0.3, tX1);
    A.tween(holeMat, 'opacity', tSh + 0.3, tSh + 1.0, 0.95);
    A.tween(holeMat, 'opacity', tX1 - 0.6, tX1, 0);
    label('החורים בתקרות', V(-3.8, floorY(3) - 0.1, -2.45), tSh + 1.0, tSh + 3.6);
    const BLUE = 0x3d8bff;
    const BROWN = 0xff8a2a;
    const waterB = new BoxBatch();
    const sewB = new BoxBatch();
    const WY = -0.5;
    const SY = -0.75;
    const TOPW = ROOFY + 0.6;
    for (const s of [-1, 1]) {
      waterB.bar([s * 3.95, WY, -2.35], [s * 3.95, TOPW, -2.35], 0.14);
      sewB.bar([s * 3.65, SY, -2.5], [s * 3.65, ROOFY + 1.0, -2.5], 0.2);
      line(sewB, [[s * 3.65, SY, -2.5], [s * 3.8, SY - 0.1, 8.25], [s * 3.8, SY - 0.2, 15.5]], 0.2);
    }
    line(waterB, [[4.6, WY, 15.5], [4.6, WY, -2.35], [-3.95, WY, -2.35]], 0.14);
    const waterMat = xmat(BLUE);
    const sewMat = xmat(BROWN);
    const waterX = xray(waterB.build(), waterMat);
    const sewX = xray(sewB.build(), sewMat);
    A.grow(waterX, tSh + 2.6, tSh + 4.4);
    A.grow(sewX, tSh + 3.0, tSh + 4.8);
    for (const m of [waterMat, sewMat]) A.tween(m, 'opacity', tX1 - 0.6, tX1, 0);
    A.hide(waterX, tX1);
    A.hide(sewX, tX1);
    waterX.position.y = WY;
    waterX.geometry.translate(0, -WY, 0);
    sewX.position.y = SY - 0.2;
    sewX.geometry.translate(0, -(SY - 0.2), 0);
    label('מים', V(-3.95, floorY(4) + 1.5, -2.35), tSh + 4.4, T.flow.end - 0.9);
    label('ביוב', V(3.65, floorY(2) + 1.5, -2.5), tSh + 4.8, T.flow.end - 0.9);
    label('אל הביוב ברחוב', V(3.8, 0.2, 13), tFl + 3.4, T.flow.end - 0.9);
    // drops that show which way each one flows
    const dots = [];
    const dotGeo = new THREE.SphereGeometry(0.22, 10, 8);
    const white = xmat(0xffffff);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        dots.push({ m: xray(dotGeo, white, tFl + 0.3, tX1 - 0.5), x: s * 3.95, z: -2.35, up: true, ph: i / 5 });
        dots.push({ m: xray(dotGeo, white, tFl + 0.3, tX1 - 0.5), x: s * 3.65, z: -2.5, up: false, ph: i / 5 });
      }
    }
    A.each((t) => {
      if (t < tFl || t > tX1) return;
      for (const d of dots) {
        const u = (((t - tFl) * 0.22 + d.ph) % 1 + 1) % 1;
        d.m.position.set(d.x, d.up ? WY + u * (TOPW - WY) : ROOFY - u * (ROOFY - SY), d.z);
      }
    });

    // ---- inside an apartment: storey 1 opened -------------------------------------------------------
    const K = 1;
    const FY = floorY(K);
    const tW = T.water.t0;
    const tDr = T.drain.t0;
    const tEl = T.electric.t0;
    const tAc = T.ac.t0;
    const tOpen = tW - 0.6;
    const tClose = T.ac.end + 0.3;
    tower.open(A, K, tOpen, tClose);
    sc.open(A, K, tOpen, tClose);
    const flat = new THREE.Group();
    flat.position.y = FY;
    tower.body[K].add(flat);
    const part = (batch, mat, t, cast = false) => {
      const m = batch.mesh(mat, { cast });
      m.visible = false;
      flat.add(m);
      if (t !== undefined) A.show(m, t);
      return m;
    };
    const red = M.red;
    const blue = M.blue;
    const dummy = new THREE.Object3D();
    /**
     * A pipe along `pts` (given for the west apartment; the east one mirrors it), laid piece by piece.
     * Returns the mesh; `mesh.userData.at(u)` is the point where its end is when a fraction u is laid.
     */
    const run = (pts, thick, mat, cast = false) => {
      const pcs = [];
      const cum = [0];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = new THREE.Vector3(...pts[i]);
        const b = new THREE.Vector3(...pts[i + 1]);
        const L = a.distanceTo(b);
        const n = Math.max(1, Math.ceil(L / 0.12));
        for (let k = 0; k < n; k++) {
          pcs.push([a.clone().lerp(b, k / n), a.clone().lerp(b, (k + 1) / n)]);
          cum.push(cum[cum.length - 1] + L / n);
        }
      }
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, pcs.length * 2);
      pcs.forEach(([a, b], i) => {
        for (const sgn of [1, -1]) {
          dummy.position.set(((a.x + b.x) / 2) * sgn, (a.y + b.y) / 2, (a.z + b.z) / 2);
          dummy.lookAt(b.x * sgn, b.y, b.z);
          dummy.scale.set(thick, thick, a.distanceTo(b) + thick * 0.6);
          dummy.updateMatrix();
          im.setMatrixAt(i * 2 + (sgn > 0 ? 0 : 1), dummy.matrix);
        }
      });
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = cast;
      im.receiveShadow = true;
      im.visible = false;
      flat.add(im);
      const total = cum[cum.length - 1];
      im.userData.at = (u, out) => {
        const d = Math.min(1, Math.max(0, u)) * total;
        let i = 0;
        while (i < pcs.length - 1 && cum[i + 1] < d) i++;
        const f = (d - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
        return out.copy(pcs[i][0]).lerp(pcs[i][1], Math.min(1, Math.max(0, f)));
      };
      im.userData.n = pcs.length;
      return im;
    };
    /** `im` is laid between t0 and t1. */
    const layRun = (im, t0, t1) => {
      A.show(im, t0);
      A.fn(t0, t1, (q) => (im.count = 2 * Math.round(q * im.userData.n)), 'lin');
    };
    /**
     * A fitter lays `runs` one after another from t0, `each` seconds a run, walking back along it
     * (`back` seconds) before the next. He stays beside the end of the pipe. Returns the time he is done.
     */
    const fitter = (opts, runs, t0, each, back, sides = [0.32, 0.1], twins = []) => {
      const man = person(opts);
      man.visible = false;
      flat.add(man);
      const plan = runs.map((im, i) => ({ im, a: t0 + i * (each + back), b: t0 + i * (each + back) + each }));
      plan.forEach(({ im, a, b }, i) => {
        layRun(im, a, b);
        if (twins[i]) layRun(twins[i], a, b); // the pipe that runs beside it
      });
      const tEnd = plan[plan.length - 1].b;
      A.span(man, t0 - 0.6, tEnd + 0.8);
      const pt = new THREE.Vector3();
      A.each((t) => {
        if (!man.visible) return;
        let cur = plan[0];
        let ci = 0;
        let u = 0;
        let laying = t < plan[0].a;
        plan.forEach((q, i) => {
          if (t >= q.a) {
            cur = q;
            ci = i;
            laying = t <= q.b;
            u = laying ? (t - q.a) / (q.b - q.a) : Math.max(0, 1 - (t - q.b) / back);
          }
        });
        if (t > tEnd) u = 1;
        const side = Array.isArray(sides[0]) ? sides[ci] : sides;
        cur.im.userData.at(u, pt);
        man.position.set(pt.x + side[0], 0, pt.z + side[1]);
        const kneel = laying && pt.y < 0.3 ? 1 : 0; // on his knees at the floor
        man.rotation.y = Math.atan2(side[1], -side[0]); // he faces the pipe
        const reach = 0.75 + Math.min(1.4, pt.y * 1.3);
        man.pose({ walk: laying ? 0 : u * 9, armL: reach + (laying ? 0.12 * Math.sin(t * 9) : -0.6), armR: reach + (laying ? 0.12 * Math.cos(t * 9) : -0.6), kneel });
      });
      return tEnd;
    };
    const pvc = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.6 });
    const green = new THREE.MeshStandardMaterial({ color: 0x35a25a, roughness: 0.6 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xc8763a, roughness: 0.4, metalness: 0.6 });
    const P = 0.035; // a water pipe, drawn a little thicker than it is
    const cold = [];
    const hot = [];
    const drains = [];
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [s * x, y, z];
      // the risers in the shaft
      part(new BoxBatch().bar(p(-3.95, -0.2, -2.35), p(-3.95, CLEAR, -2.35), 0.05).bar(p(-3.95, 0.3, -2.35), p(-3.95, 0.3, -2.12), 0.05), blue, tW + 0.3);
      part(new BoxBatch().bar(p(-3.8, -0.2, -2.3), p(-3.8, CLEAR, -2.3), 0.05).bar(p(-3.8, 0.4, -2.3), p(-3.8, 0.4, -2.12), 0.05), red, tW + 0.5);
      part(new BoxBatch().bar(p(-3.65, -0.2, -2.52), p(-3.65, CLEAR, -2.52), 0.12), pvc, tW + 0.3, true);
    }
    {
      const p = (x, y, z) => [x, y, z];
      // cold water: bathroom sink, shower, toilet, kitchen
      const c = [
        [p(-3.95, 0.03, -2.12), p(-4.62, 0.03, -2.12), p(-4.62, 0.03, -3.3), p(-4.62, 0.55, -3.3)],
        [p(-3.95, 0.03, -2.05), p(-4.9, 0.03, -2.05), p(-4.9, 1.0, -2.05)],
        [p(-3.95, 0.03, -2.12), p(-3.2, 0.03, -2.12), p(-3.2, 0.03, -3.3), p(-3.2, 0.25, -3.3)],
        [p(-3.95, 0.03, -2.12), p(-3.95, 0.03, 3.5), p(-3.25, 0.03, 3.5), p(-3.25, 0.55, 3.5)],
      ];
      for (const pts of c) cold.push(run(pts, P, blue));
      const h = [
        [p(-3.8, 0.03, -2.19), p(-4.52, 0.03, -2.19), p(-4.52, 0.03, -3.3), p(-4.52, 0.55, -3.3)],
        [p(-3.8, 0.03, -1.97), p(-4.9, 0.03, -1.97), p(-4.9, 1.0, -1.97)],
        [p(-3.86, 0.03, -2.19), p(-3.86, 0.03, 3.6), p(-3.25, 0.03, 3.6), p(-3.25, 0.55, 3.6)],
      ];
      for (const pts of h) hot.push(run(pts, P, red));
      // drains, towards the stack: laid from the fixture to the shaft
      const d = [
        [[p(-4.57, 0.45, -3.25), p(-4.57, 0.06, -3.25), p(-4.57, 0.06, -2.62), p(-3.7, 0.05, -2.62)], 0.06],
        [[p(-4.6, 0.06, -1.9), p(-4.3, 0.06, -1.9), p(-4.3, 0.05, -2.45), p(-3.7, 0.05, -2.45)], 0.06],
        [[p(-3.2, 0.3, -3.05), p(-3.2, 0.08, -3.05), p(-3.2, 0.08, -2.52), p(-3.6, 0.07, -2.52)], 0.12],
        [[p(-3.3, 0.45, 3.3), p(-3.3, 0.07, 3.3), p(-3.62, 0.07, 3.3), p(-3.62, 0.05, -2.4)], 0.06],
      ];
      for (const [pts, t] of d) drains.push(run(pts, t, pvc, true));
    }
    // two plumbers lay the water pipes, one the cold and one the hot; a third lays the drains
    // (the cold and the hot pipe of a fixture run side by side and are laid together)
    fitter({ vest: 'vest', helmet: 'helmet' }, cold, tW + 1.2, 2.1, 0.7, [[0.36, 0.3], [0.36, -0.42], [-0.36, 0.3], [-0.4, 0.1]], [hot[0], hot[1], null, hot[2]]);
    fitter({ vest: 'vestOrange', helmet: 'helmetYellow' }, drains, tDr + 0.6, 1.55, 0.6, [[0.4, 0.25], [0.3, -0.45], [-0.42, 0.1], [-0.45, 0]]);
    world.blocks.cut(K, tW - 0.4, T.drain.end - 0.2);
    label('קרים', V(-4.62, FY + 0.1, -2.7), tW + 2.4, T.water.end - 0.3);
    label('חמים', V(-4.52, FY + 0.1, -2.75), tW + 3.0, T.water.end - 0.3);
    label('מטבח', V(-3.3, FY + 0.6, 3.55), tW + 11.0, T.water.end - 0.3);
    label('כיור', V(-4.57, FY + 0.5, -3.25), tDr + 0.8, T.drain.end - 0.3);
    label('מקלחת', V(-4.6, FY + 0.1, -1.9), tDr + 2.9, T.drain.end - 0.3);
    label('אסלה', V(-3.2, FY + 0.35, -3.05), tDr + 5.0, T.drain.end - 0.3);
    label('הפיר', V(-3.65, FY + CLEAR, -2.5), tDr + 6.4, T.drain.end - 0.3);
    // electricity: from the panel by the front door, under the ceiling, down the walls
    const TOPY = CLEAR - 0.04;
    const ends = [[-9.74, 0.4, 3.0], [-6.0, 0.4, 6.74], [-3.26, 1.1, 4.6], [-9.74, 0.4, -5.6], [-7.0, 0.4, -6.74], [-2.5, 0.4, -6.74], [-0.16, 0.4, -5.0], [-4.3, 1.3, -3.29], [-5.11, 1.2, -1.4], [-6.0, 1.2, 1.76]];
    const wires = [];
    const boxes = new BoxBatch();
    // The first drop, close by: the electrician cuts a groove in the block wall, lays the conduit in it
    // and sets a box at its foot. The conduits under the ceiling were cast into the slab.
    const tCh = tEl + 1.2;
    const tRest = tEl + 7.2;
    const D0 = ends[0]; // the socket on the west wall of the living room
    const groove = stretchBox(D0[0] - 0.02, TOPY - 0.02, D0[2] - 0.035, D0[0] + 0.012, TOPY, D0[2] + 0.035, new THREE.MeshStandardMaterial({ color: 0x4a4a48, roughness: 1 }));
    groove.visible = false;
    flat.add(groove);
    A.show(groove, tCh);
    A.stretch(groove, tCh, tCh + 2.2, { y0: D0[1] - 0.06 }, 'lin');
    const drop0 = run([[D0[0], TOPY, D0[2]], [D0[0], D0[1], D0[2]]], 0.028, green);
    layRun(drop0, tCh + 2.6, tCh + 3.8);
    wires.push(drop0, groove);
    const box0 = part(new BoxBatch().add(D0[0], D0[1], D0[2], 0.1, 0.1, 0.1).add(-D0[0], D0[1], D0[2], 0.1, 0.1, 0.1), M.white);
    A.pop(box0, tCh + 4.0, 0.3);
    const sparky = person({ vest: 'vestOrange', helmet: 'helmet' });
    sparky.position.set(D0[0] + 0.55, 0, D0[2] + 0.15);
    sparky.rotation.y = Math.PI; // facing the wall
    const tool = mesh(new BoxBatch().add(0.42, 1.35, 0, 0.22, 0.12, 0.1).add(0.55, 1.35, 0, 0.03, 0.2, 0.2).build(), M.red);
    sparky.add(tool);
    sparky.visible = false;
    flat.add(sparky);
    A.span(sparky, tEl + 0.3, tRest + 0.2);
    A.each((t) => {
      if (!sparky.visible) return;
      const cutting = t > tCh && t < tCh + 2.2;
      const u = Math.min(1, Math.max(0, (t - tCh) / 2.2));
      const reach = cutting ? 2.5 - 1.6 * u : t < tCh + 4.2 && t > tCh + 2.4 ? 1.9 - 1.0 * Math.min(1, (t - tCh - 2.6) / 1.2) : 0.9;
      sparky.pose({ armL: reach, armR: reach + (cutting ? 0.06 * Math.sin(t * 40) : 0) });
      tool.visible = cutting;
      tool.position.y = cutting ? 1.15 - 1.75 * u : 0;
    });
    label('חריץ בקיר הבלוקים', V(D0[0], FY + 1.9, D0[2]), tCh + 0.8, tCh + 2.6);
    label('צינור לחוטים', V(D0[0], FY + 1.3, D0[2]), tCh + 3.0, tCh + 4.4);
    for (const s of [-1, 1]) {
      const PX = s < 0 ? -3.26 : 2.76;
      const PZ = 2.02;
      const panel = new BoxBatch().add(PX - s * 0.0, 1.55, PZ, 0.1, 0.55, 0.3);
      part(panel, M.white, tEl + 0.4, true);
      ends.forEach(([x, y, z], i) => {
        const ex = s * x;
        const first = s < 0 && i === 0;
        const pts = [[PX, 1.8, PZ], [PX, TOPY, PZ], [PX, TOPY, z], [ex, TOPY, z], ...(first ? [] : [[ex, y, z]])];
        wires.push(part(line(new BoxBatch(), pts, 0.028), green, first ? tEl + 0.6 : tRest + i * 0.28));
        if (i > 0) boxes.add(ex, y, z, 0.1, 0.1, 0.1);
      });
    }
    part(boxes, M.white, tRest + 0.4);
    label('לוח החשמל', V(-3.26, FY + 1.85, 2.02), tEl + 0.6, T.electric.end - 0.3);
    label('שקע', V(-9.74, FY + 0.45, 3.0), tCh + 4.3, tRest - 0.2);
    // the air conditioner: a pair of copper pipes from the living room to the balcony
    {
      const pts = [[-9.72, 2.3, 2.6], [-9.72, 2.3, 6.72], [-9.72, 2.3, 7.25], [-9.72, 0.5, 7.25]];
      const acA = run(pts, 0.035, copper);
      const acB = run(pts.map(([x, y, z]) => [x + 0.06, y - 0.06, z]), 0.035, copper);
      layRun(acB, tAc + 0.5, tAc + 3.6);
      fitter({ vest: 'vest', helmet: 'helmetYellow' }, [acA], tAc + 0.5, 3.1, 0.5, [0.5, 0]);
      wires.push(acA, acB);
    }
    label('הכנה למזגן', V(-9.72, FY + 2.35, 4.4), tAc + 1.6, T.ac.end - 0.4);
    label('המנוע יעמוד במרפסת', V(-9.72, FY + 0.6, 7.25), tAc + 3.8, T.ac.end - 0.4);

    // ---- the lift, seen through the walls ----------------------------------------------------------
    const tLf = T.lift.t0;
    const tLe = T.lift2.end - 0.2;
    const S = CORE.shaft;
    const cxl = (S.x0 + S.x1) / 2;
    const czl = (S.z0 + S.z1) / 2 - 0.15;
    const PIT = -1.1;
    const HEAD = ROOFY + ROOF.bulkhead - 0.5;
    const rails = new BoxBatch();
    for (const x of [S.x0 + 0.12, S.x1 - 0.12]) rails.bar([x, PIT, czl], [x, HEAD, czl], 0.09);
    for (const x of [cxl - 0.45, cxl + 0.45]) rails.bar([x, PIT, S.z1 - 0.16], [x, HEAD, S.z1 - 0.16], 0.06);
    const railMat = xmat(0xffffff, 0.9);
    const railX = xray(rails.build(), railMat);
    railX.position.y = PIT;
    railX.geometry.translate(0, -PIT, 0);
    A.grow(railX, tLf + 0.4, tLf + 2.4);
    A.hide(railX, tLe);
    const CARH = 2.2;
    const carMat = xmat(0x8fd0ff, 0.85);
    const car = xray(new BoxBatch().add(0, CARH / 2, 0, S.x1 - S.x0 - 0.5, CARH, 1.5).build(), carMat, tLf + 2.6, tLe);
    const cwMat = xmat(0xff8a2a, 0.9);
    const cw = xray(new BoxBatch().add(0, 0.8, 0, 1.0, 1.6, 0.2).build(), cwMat, tLf + 2.6, tLe);
    const motor = xray(new BoxBatch().add(cxl, HEAD + 0.1, czl + 0.3, 0.9, 0.5, 0.7).build(), xmat(0xffd23f, 0.95), tLf + 2.6, tLe);
    void motor;
    const ropeMat = xmat(0xffffff, 0.8);
    const rope1 = xray(new THREE.BoxGeometry(0.05, 1, 0.05), ropeMat, tLf + 2.6, tLe);
    const rope2 = xray(new THREE.BoxGeometry(0.05, 1, 0.05), ropeMat, tLf + 2.6, tLe);
    const ride = { y: Y };
    A.tween(ride, 'y', tLf + 3.2, tLf + 5.6, floorY(4), 'io', Y);
    const tL2 = T.lift2.t0;
    A.tween(ride, 'y', tL2 + 0.4, tL2 + 2.8, floorY(1), 'io');
    A.tween(ride, 'y', tL2 + 3.4, tL2 + 5.6, floorY(3), 'io');
    A.tween(ride, 'y', tL2 + 6.0, tLe - 0.2, Y, 'io');
    A.each(() => {
      if (!car.visible) return;
      car.position.set(cxl, ride.y, czl);
      const cy = floorY(4) + Y - ride.y - 0.4;
      cw.position.set(cxl, cy, S.z1 - 0.16);
      const a = ride.y + CARH;
      rope1.position.set(cxl, (a + HEAD) / 2, czl);
      rope1.scale.y = Math.max(0.01, HEAD - a);
      rope2.position.set(cxl, (cy + 1.6 + HEAD) / 2, S.z1 - 0.16);
      rope2.scale.y = Math.max(0.01, HEAD - cy - 1.6);
    });
    label('מסילות', V(S.x0 + 0.12, floorY(3) + 1.5, czl), tLf + 1.6, T.lift.end - 0.3);
    label('תא', () => car.position.clone().add(V(0, 1.1, 0)), tLf + 3.0, tLe - 0.3);
    label('משקל נגדי', () => cw.position.clone().add(V(0.5, 0.8, 0)), tL2 + 1.0, tLe - 0.3);
    label('מנוע', V(cxl, HEAD + 0.4, czl), tL2 + 4.2, tLe - 0.3);

    // ---- the roof: solar water heaters --------------------------------------------------------------
    const tRf = T.roof.t0;
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x10161f, roughness: 0.15, metalness: 0.6 });
    const heater = () => {
      const u = new THREE.Group();
      const TILT = 0.7; // the collector leans back from its lower edge at the front
      const L = 1.9;
      const ZF = 0.75; // the lower edge
      const top = 0.2 + L * Math.sin(TILT);
      const zb = ZF - L * Math.cos(TILT);
      const panel = new THREE.Group();
      panel.position.set(0, 0.2, ZF);
      panel.rotation.x = TILT;
      panel.add(mesh(new BoxBatch().add(0, 0.04, -L / 2, 1.0, 0.08, L).build(), glassMat));
      panel.add(mesh(new BoxBatch().add(0, 0.04, -L / 2, 1.06, 0.06, L + 0.06).build(), M.galv));
      u.add(panel);
      const fr = new BoxBatch();
      for (const x of [-0.45, 0.45]) {
        fr.span(x - 0.025, 0, zb - 0.05, x + 0.025, top + 0.1, zb); // the back legs
        fr.span(x - 0.025, 0, ZF - 0.03, x + 0.025, 0.2, ZF + 0.02); // the front feet
        fr.span(x - 0.025, 0, zb - 0.05, x + 0.025, 0.04, ZF + 0.02); // along the roof
        fr.span(x - 0.03, top + 0.1, zb - 0.32, x + 0.03, top + 0.16, zb + 0.22); // the saddle of the tank
      }
      fr.span(-0.45, top * 0.5, zb - 0.045, 0.45, top * 0.5 + 0.04, zb - 0.005);
      u.add(fr.mesh(M.galv));
      u.add(cyl(0.27, 1.3, M.white, { axis: 'x', seg: 18, pos: [0, top + 0.43, zb - 0.05] }));
      u.add(mesh(new BoxBatch().bar([-0.3, top + 0.2, zb - 0.05], [-0.3, 0.02, zb - 0.2], 0.03).bar([0.3, top + 0.2, zb - 0.05], [0.3, 0.02, zb - 0.2], 0.03).build(), M.white));
      u.userData.top = top + 0.7;
      return u;
    };
    const heaters = [];
    const HX = [-8.2, -6.3, -4.4, 4.5, 6.4];
    for (let i = 0; i < 10; i++) {
      const u = heater();
      u.position.set(HX[i % 5], ROOFY, i < 5 ? -2.2 : -5.4);
      u.visible = false;
      tower.upper[B.floors - 1].add(u);
      heaters.push(u);
    }
    // the crane lowers the first one, two men turn it to face the sun's side; the others follow
    {
      const crane = world.crane;
      const u = heaters[0];
      const HOME = u.position.clone();
      const FROM = V(20.3, 0.012, 3.6); // it waits in the yard, where the truck left it
      const DY = u.userData.top + 1.2;
      A.show(u, tRf - 7);
      crane.go(tRf - 6.4, tRf - 3.8, { x: FROM.x, z: FROM.z }, DY);
      crane.go(tRf - 3.5, tRf - 1.5, null, ROOFY + 5 + DY);
      crane.go(tRf - 1.4, tRf + 1.3, { x: HOME.x, z: HOME.z }, ROOFY + 3 + DY);
      crane.go(tRf + 1.4, tRf + 3.0, null, ROOFY + DY);
      crane.ride(u, tRf - 3.5, tRf + 3.1, FROM, HOME, DY, [0.45, 0.7, 0.3]);
      crane.go(tRf + 3.4, tRf + 4.8, null, ROOFY + 12);
      crane.go(tRf + 5.0, tRf + 7.6, { slew: Math.PI * 0.5, r: 16, dir: true }, 28);
      const guides = [[-1.0, 0.9], [1.0, 0.6]].map(([dx, dz], i) => {
        const m = person({ vest: i ? 'vestOrange' : 'vest', helmet: 'helmetYellow' });
        m.position.set(HOME.x + dx, ROOFY, HOME.z + dz);
        m.rotation.y = Math.atan2(dz, -dx);
        m.visible = false;
        tower.upper[B.floors - 1].add(m);
        A.span(m, tRf - 0.3, T.roof.end - 0.2);
        return m;
      });
      A.each((t) => {
        if (!guides[0].visible) return;
        const up = t < tRf + 3.2 ? 1.7 + 0.25 * Math.sin(t * 3) : 0.2;
        guides.forEach((m, i) => m.pose({ armL: up, armR: up + 0.1 * i }));
      });
    }
    for (let i = 1; i < 10; i++) A.drop(heaters[i], tRf + 3.8 + i * 0.3, tRf + 4.3 + i * 0.3, 1.5);
    label('קולט', V(-8.2, ROOFY + 0.9, -1.9), tRf + 3.6, T.roof.end - 0.3);
    label('דוד', V(-8.2, ROOFY + 2.15, -2.95), tRf + 4.2, T.roof.end - 0.3);

    // ---- the entrance: cabinets on the ground storey --------------------------------------------
    const tGr = T.ground.t0;
    tower.open(A, 0, tGr - 0.5, T.ground.end + 0.4);
    sc.open(A, 0, tGr - 0.5, T.ground.end + 0.4);
    const lobby = new THREE.Group();
    lobby.position.y = Y;
    tower.body[0].add(lobby);
    const cab = (batch, mat, t) => {
      const m = batch.mesh(mat);
      m.visible = false;
      lobby.add(m);
      A.pop(m, t, 0.35);
      return m;
    };
    cab(new BoxBatch().span(4.42, 0, 4.2, 4.8, 2.0, 5.8), M.grey, tGr + 1.4);
    const meters = new BoxBatch();
    line(meters, [[2.78, 0.5, 3.0], [2.78, 0.5, 6.4]], 0.06);
    line(meters, [[2.78, 1.1, 3.0], [2.78, 1.1, 6.4]], 0.06);
    cab(meters, blue, tGr + 2.2);
    const dials = new BoxBatch();
    for (let i = 0; i < 5; i++) for (const y of [0.5, 1.1]) dials.add(2.8, y + 0.02, 3.4 + i * 0.65, 0.12, 0.14, 0.14);
    cab(dials, M.steelDark, tGr + 2.4);
    cab(new BoxBatch().span(1.0, 0.8, 0.7, 1.7, 1.7, 0.92), red, tGr + 3.2);
    label('ארון חשמל', V(4.6, Y + 2.05, 5.0), tGr + 1.8, T.ground.end - 0.5);
    label('מוני מים', V(2.8, Y + 1.25, 4.7), tGr + 2.8, T.ground.end - 0.5);
    label('כיבוי אש', V(1.35, Y + 1.75, 0.82), tGr + 3.6, T.ground.end - 0.5);
    label('כניסה', V(3.8, Y + 0.3, 7.0), tGr + 1.0, T.ground.end - 0.5);

    world.systems = { flat, heaters, lobby, wires, floorPipes: [...cold, ...hot, ...drains] };
    void mesh;

    // ---- the camera ----------------------------------------------------------------------------------------
    cam.cut(tA - 0.3, { az: -40, el: 14, d: 80, at: [1, 8, 0], fov: 30 });
    cam.to(tA, T.intro.end - 0.3, { az: -28, el: 14, d: 76, at: [1, 8, 0] }, 'lin');
    cam.to(tSh, tSh + 2.2, { az: -20, el: 18, d: 60, at: [0, 8, -1] });
    cam.to(tSh + 2.4, T.shaft.end - 0.2, { az: -14, el: 18, d: 58, at: [0, 8, -1] }, 'lin');
    cam.to(tFl, tFl + 3.0, { az: -30, el: 16, d: 70, at: [0, 6, 2] });
    cam.to(tFl + 3.2, T.flow.end - 0.9, { az: 16, el: 20, d: 66, at: [1, 5, 4] });
    cam.cut(tW - 0.7, { az: -8, el: 34, d: 60, at: [0, 7, 1], fov: 30 });
    cam.to(tW - 0.6, tW + 1.6, { az: -12, el: 60, d: 10.5, at: [-4.0, FY + 0.3, -2.5] });
    cam.to(tW + 1.8, tW + 8.6, { az: -4, el: 60, d: 10, at: [-4.0, FY + 0.3, -2.5] }, 'lin');
    cam.to(tW + 8.8, T.water.end - 0.3, { az: -2, el: 56, d: 19, at: [-4.2, FY + 0.3, 0.0] });
    cam.to(tDr, tDr + 2.0, { az: 4, el: 60, d: 10, at: [-4.0, FY + 0.3, -2.5] });
    cam.to(tDr + 2.2, T.drain.end - 0.3, { az: 12, el: 58, d: 10.5, at: [-4.0, FY + 0.3, -2.4] }, 'lin');
    cam.to(tEl, tEl + 1.6, { az: 68, el: 20, d: 7.5, at: [-9.5, FY + 1.4, 3.0] });
    cam.to(tEl + 1.8, tRest - 0.9, { az: 60, el: 18, d: 7.2, at: [-9.5, FY + 1.3, 3.0] }, 'lin');
    cam.to(tRest - 0.7, tRest + 1.5, { az: 6, el: 50, d: 27, at: [-5.2, FY + 1.2, 0] });
    cam.to(tRest + 1.7, T.electric.end - 0.3, { az: 14, el: 48, d: 27, at: [-5.2, FY + 1.2, 0] }, 'lin');
    cam.to(tAc, tAc + 2.0, { az: 34, el: 36, d: 14, at: [-8.9, FY + 1.3, 5.0] });
    cam.to(tAc + 2.2, T.ac.end - 0.6, { az: 28, el: 34, d: 14, at: [-8.9, FY + 1.3, 5.2] }, 'lin');
    cam.cut(tLf - 0.3, { az: 24, el: 6, d: 52, at: [1.4, 8.5, 5.6], fov: 30 });
    cam.to(tLf, T.lift.end - 0.3, { az: 16, el: 6, d: 48, at: [1.4, 8.5, 5.6] }, 'lin');
    cam.to(tL2, tLe - 0.4, { az: 8, el: 8, d: 46, at: [1.4, 9, 5.6] }, 'lin');
    cam.cut(tRf - 0.3, { az: -34, el: 16, d: 40, at: [-2, ROOFY + 3.6, -2.5], fov: 30 });
    cam.to(tRf, tRf + 3.2, { az: -30, el: 24, d: 17, at: [-7.6, ROOFY + 1.4, -2.4] });
    cam.to(tRf + 3.4, T.roof.end - 0.6, { az: -24, el: 30, d: 30, at: [-3, ROOFY + 0.8, -3] });
    cam.cut(tGr - 0.6, { az: 20, el: 30, d: 60, at: [2, 6, 2], fov: 30 });
    cam.to(tGr - 0.5, tGr + 1.6, { az: 26, el: 52, d: 21, at: [2.6, Y + 0.6, 3.6] });
    cam.to(tGr + 1.8, T.ground.end - 0.5, { az: 18, el: 54, d: 19, at: [2.6, Y + 0.6, 3.6] }, 'lin');
  },
};
