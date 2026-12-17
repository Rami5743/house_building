// Chapter 11 — the systems: the pipes that rise through the shafts, water
// and drains inside an apartment, electricity, the lift, the solar water
// heaters on the roof, and the cabinets at the entrance.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, cyl } from '../world/geo.js';
import { B, floorY, CORE, ROOF, SLAB_HOLES } from '../world/spec.js';
import { CLEAR } from '../world/structure.js';

const beats = [
  ['intro', 'הקירות עומדים. עכשיו נכנסות לבניין ה*מערכות*: מים, ביוב, חשמל ומעלית.', { hold: 1 }],
  ['shaft', 'זוכרים את החורים שהשארנו בתקרות? דרכם עוברים הצינורות מקומה לקומה.', { hold: 2 }],
  ['flow', 'מים נקיים עולים מהרחוב אל כל הדירות. המים המלוכלכים יורדים בצינור עבה אל הביוב.', { hold: 2 }],
  ['water', 'בתוך הדירה צינורות המים עוברים על הרצפה: כחול למים קרים, אדום לחמים.', { hold: 2 }],
  ['drain', 'מכל כיור, אסלה ומקלחת יוצא צינור ניקוז, בירידה קלה אל הפיר.', { hold: 2 }],
  ['electric', 'חוטי החשמל עוברים בצינורות בקירות ובתקרה, ומגיעים ל*לוח החשמל* של הדירה.', { hold: 2 }],
  ['ac', 'גם למזגן מכינים מראש צינורות, מהחדר אל המרפסת.', { hold: 1.5 }],
  ['lift', 'בפיר המעלית מרכיבים *מסילות* לכל הגובה, ועליהן נוסע התא.', { hold: 2.5 }],
  ['lift2', 'כשהתא עולה, *משקל נגדי* יורד. כך למנוע שבראש הפיר קל יותר.', { hold: 3 }],
  ['roof', 'על הגג, לכל דירה *דוד שמש*: קולט שחור מחמם את המים, והם נשמרים בדוד.', { hold: 2 }],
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
      // cold water: bathroom sink, shower, toilet, kitchen
      const c = [
        [p(-3.95, 0.03, -2.12), p(-4.62, 0.03, -2.12), p(-4.62, 0.03, -3.3), p(-4.62, 0.55, -3.3)],
        [p(-3.95, 0.03, -2.05), p(-4.9, 0.03, -2.05), p(-4.9, 1.0, -2.05)],
        [p(-3.95, 0.03, -2.12), p(-3.2, 0.03, -2.12), p(-3.2, 0.03, -3.3), p(-3.2, 0.25, -3.3)],
        [p(-3.95, 0.03, -2.12), p(-3.95, 0.03, 3.5), p(-3.25, 0.03, 3.5), p(-3.25, 0.55, 3.5)],
      ];
      c.forEach((pts, i) => cold.push(part(line(new BoxBatch(), pts, P), blue, tW + 1.0 + i * 0.5)));
      const h = [
        [p(-3.8, 0.03, -2.19), p(-4.52, 0.03, -2.19), p(-4.52, 0.03, -3.3), p(-4.52, 0.55, -3.3)],
        [p(-3.8, 0.03, -1.97), p(-4.9, 0.03, -1.97), p(-4.9, 1.0, -1.97)],
        [p(-3.86, 0.03, -2.19), p(-3.86, 0.03, 3.6), p(-3.25, 0.03, 3.6), p(-3.25, 0.55, 3.6)],
      ];
      h.forEach((pts, i) => hot.push(part(line(new BoxBatch(), pts, P), red, tW + 3.2 + i * 0.5)));
      // drains, towards the stack
      const d = [
        [[p(-4.57, 0.45, -3.25), p(-4.57, 0.06, -3.25), p(-4.57, 0.06, -2.62), p(-3.7, 0.05, -2.62)], 0.06],
        [[p(-4.6, 0.06, -1.9), p(-4.3, 0.06, -1.9), p(-4.3, 0.05, -2.45), p(-3.7, 0.05, -2.45)], 0.06],
        [[p(-3.2, 0.3, -3.05), p(-3.2, 0.08, -3.05), p(-3.2, 0.08, -2.52), p(-3.6, 0.07, -2.52)], 0.12],
        [[p(-3.3, 0.45, 3.3), p(-3.3, 0.07, 3.3), p(-3.62, 0.07, 3.3), p(-3.62, 0.05, -2.4)], 0.06],
      ];
      d.forEach(([pts, t], i) => drains.push(part(line(new BoxBatch(), pts, t), pvc, tDr + 0.6 + i * 0.6, true)));
    }
    label('קרים', V(-4.62, FY + 0.1, -2.7), tW + 2.0, T.water.end - 0.3);
    label('חמים', V(-3.86, FY + 0.1, 0.4), tW + 4.2, T.water.end - 0.3);
    label('מטבח', V(-3.3, FY + 0.6, 3.55), tW + 3.0, T.water.end - 0.3);
    label('כיור', V(-4.57, FY + 0.5, -3.25), tDr + 0.8, T.drain.end - 0.3);
    label('מקלחת', V(-4.6, FY + 0.1, -1.9), tDr + 1.4, T.drain.end - 0.3);
    label('אסלה', V(-3.2, FY + 0.35, -3.05), tDr + 2.0, T.drain.end - 0.3);
    label('הפיר', V(-3.65, FY + CLEAR, -2.5), tDr + 3.0, T.drain.end - 0.3);
    // electricity: from the panel by the front door, under the ceiling, down the walls
    const TOPY = CLEAR - 0.04;
    const ends = [[-9.74, 0.4, 3.0], [-6.0, 0.4, 6.74], [-3.26, 1.1, 4.6], [-9.74, 0.4, -5.6], [-7.0, 0.4, -6.74], [-2.5, 0.4, -6.74], [-0.16, 0.4, -5.0], [-4.3, 1.3, -3.29], [-5.11, 1.2, -1.4], [-6.0, 1.2, 1.76]];
    const wires = [];
    const boxes = new BoxBatch();
    for (const s of [-1, 1]) {
      const PX = s < 0 ? -3.26 : 2.76;
      const PZ = 2.02;
      const panel = new BoxBatch().add(PX - s * 0.0, 1.55, PZ, 0.1, 0.55, 0.3);
      part(panel, M.white, tEl + 0.4, true);
      ends.forEach(([x, y, z], i) => {
        const ex = s * x;
        const pts = [[PX, 1.8, PZ], [PX, TOPY, PZ], [PX, TOPY, z], [ex, TOPY, z], [ex, y, z]];
        wires.push(part(line(new BoxBatch(), pts, 0.028), green, tEl + 1.0 + i * 0.32));
        boxes.add(ex, y, z, 0.1, 0.1, 0.1);
      });
    }
    part(boxes, M.white, tEl + 1.2);
    label('לוח החשמל', V(-3.26, FY + 1.85, 2.02), tEl + 0.6, T.electric.end - 0.3);
    label('שקע', V(-9.74, FY + 0.45, 3.0), tEl + 2.4, T.electric.end - 0.3);
    // the air conditioner: a pair of copper pipes from the living room to the balcony
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [s * x, y, z];
      const pts = [p(-9.72, 2.3, 2.6), p(-9.72, 2.3, 6.72), p(-9.72, 2.3, 7.25), p(-9.72, 0.5, 7.25)];
      wires.push(part(line(line(new BoxBatch(), pts, 0.035), pts.map(([x, y, z]) => [x + s * -0.06 * -1, y - 0.06, z]), 0.035), copper, tAc + 0.5));
    }
    label('הכנה למזגן', V(-9.72, FY + 2.35, 4.4), tAc + 0.9, T.ac.end - 0.4);
    label('המנוע יעמוד במרפסת', V(-9.72, FY + 0.6, 7.25), tAc + 2.4, T.ac.end - 0.4);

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
      const fr = new BoxBatch();
      const TILT = 0.6;
      const L = 1.9;
      const c = Math.cos(TILT);
      const sn = Math.sin(TILT);
      // the collector faces the front, tilted; the tank lies above its top edge
      const Mx = new THREE.Matrix4().makeRotationX(TILT - Math.PI / 2).setPosition(0, 0.25 + (L / 2) * sn, 0.1 - (L / 2) * c + L * c);
      const col = new BoxBatch().add(0, 0, 0, 1.0, 0.07, L, 0, Mx);
      u.add(col.mesh(glassMat));
      fr.span(-0.5, 0, -0.05, -0.45, 0.25 + L * sn + 0.5, 0).span(0.45, 0, -0.05, 0.5, 0.25 + L * sn + 0.5, 0);
      fr.span(-0.5, 0, L * c, -0.45, 0.25, L * c + 0.05).span(0.45, 0, L * c, 0.5, 0.25, L * c + 0.05);
      fr.span(-0.5, 0, -0.05, -0.45, 0.04, L * c + 0.05).span(0.45, 0, -0.05, 0.5, 0.04, L * c + 0.05);
      u.add(fr.mesh(M.galv));
      u.add(cyl(0.27, 1.25, M.white, { axis: 'x', seg: 16, pos: [0, 0.25 + L * sn + 0.42, -0.02] }));
      return u;
    };
    const heaters = [];
    for (let i = 0; i < 10; i++) {
      const u = heater();
      const row = i < 5 ? 0 : 1;
      u.position.set(-8.2 + (i % 5) * 1.9 + (i % 5 >= 3 ? 9 : 0) * 0 + (row ? 0 : 0), ROOFY, row ? -5.4 : -2.2);
      if (i % 5 >= 3) u.position.x += 7.0;
      u.visible = false;
      tower.upper[B.floors - 1].add(u);
      A.pop(u, tRf + 0.8 + i * 0.22, 0.35);
      heaters.push(u);
    }
    label('קולט', V(-8.2, ROOFY + 0.8, -1.3), tRf + 3.4, T.roof.end - 0.3);
    label('דוד', V(-6.3, ROOFY + 1.95, -2.2), tRf + 4.2, T.roof.end - 0.3);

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
    cam.to(tW - 0.6, tW + 1.6, { az: -12, el: 54, d: 22, at: [-4.2, FY + 0.3, -0.4] });
    cam.to(tW + 1.8, T.water.end - 0.3, { az: -4, el: 54, d: 21, at: [-4.2, FY + 0.3, -0.2] }, 'lin');
    cam.to(tDr, tDr + 2.0, { az: 4, el: 50, d: 12, at: [-4.0, FY + 0.3, -2.5] });
    cam.to(tDr + 2.2, T.drain.end - 0.3, { az: 12, el: 50, d: 12, at: [-4.0, FY + 0.3, -2.4] }, 'lin');
    cam.to(tEl, tEl + 2.2, { az: 6, el: 50, d: 27, at: [-5.2, FY + 1.2, 0] });
    cam.to(tEl + 2.4, T.electric.end - 0.3, { az: 14, el: 48, d: 27, at: [-5.2, FY + 1.2, 0] }, 'lin');
    cam.to(tAc, tAc + 2.0, { az: -36, el: 34, d: 15, at: [-8.6, FY + 1.3, 5.2] });
    cam.to(tAc + 2.2, T.ac.end - 0.6, { az: -30, el: 32, d: 15, at: [-8.6, FY + 1.3, 5.2] }, 'lin');
    cam.cut(tLf - 0.3, { az: 24, el: 6, d: 52, at: [1.4, 8.5, 5.6], fov: 30 });
    cam.to(tLf, T.lift.end - 0.3, { az: 16, el: 6, d: 48, at: [1.4, 8.5, 5.6] }, 'lin');
    cam.to(tL2, tLe - 0.4, { az: 8, el: 8, d: 46, at: [1.4, 9, 5.6] }, 'lin');
    cam.cut(tRf - 0.3, { az: -36, el: 34, d: 40, at: [-1, ROOFY + 0.6, -2.5], fov: 30 });
    cam.to(tRf, T.roof.end - 0.6, { az: -24, el: 30, d: 30, at: [-3, ROOFY + 0.8, -3] });
    cam.cut(tGr - 0.6, { az: 20, el: 30, d: 60, at: [2, 6, 2], fov: 30 });
    cam.to(tGr - 0.5, tGr + 1.6, { az: 26, el: 52, d: 21, at: [2.6, Y + 0.6, 3.6] });
    cam.to(tGr + 1.8, T.ground.end - 0.5, { az: 18, el: 54, d: 19, at: [2.6, Y + 0.6, 3.6] }, 'lin');
  },
};
