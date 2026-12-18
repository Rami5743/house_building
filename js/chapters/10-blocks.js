// Chapter 10 — block walls: a scaffold goes up around the frame, the crane
// lifts blocks to the storeys, one wall is laid course by course, then the
// whole building is closed and the apartments are divided into rooms.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh } from '../world/geo.js';
import { B, floorY } from '../world/spec.js';
import { CLEAR } from '../world/structure.js';
import { blockWalls, blockBoxes, WALL } from '../world/plan.js';
import { person, walker } from '../world/people.js';
import { truckDelivery, carry } from '../world/logistics.js';

const beats = [
  ['scaf', 'נשארה הקומה האחרונה. קודם מגביהים את הפיגום: העגורן מעלה את החלקים,', { hold: 4.5 }],
  ['scaf1', 'והפועלים מעמידים מסגרת אחרי מסגרת ומחברים ביניהן.', { hold: 5 }],
  ['scaf2', 'הפיגום הוא שלד של צינורות ברזל, עם משטח הליכה ומעקה בכל קומה.', { hold: 2 }],
  ['blocks', 'את הבלוקים העגורן מרים לקומה על משטח עץ.', { hold: 4 }],
  ['course', 'הבנאי מורח *טיט*, שכבה של מלט רך, ומניח עליה בלוקים.', { hold: 3.5 }],
  ['bond', 'כל שורה זזה בחצי בלוק מזו שמתחתיה. כך הבלוקים נתפסים זה בזה.', { hold: 2 }],
  ['lintel', 'במקום של חלון משאירים פתח, ומעליו מניחים קורת בטון קטנה.', { hold: 3 }],
  ['all', 'כך נסגר הבניין קומה אחרי קומה. נשארים רק הפתחים.', { hold: 3 }],
  ['inside', 'בפנים, קירות בלוקים דקים יותר מחלקים כל דירה לחדרים.', { hold: 5 }],
];

export default {
  id: 'blocks',
  number: 10,
  title: 'קירות בלוקים',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'blocks';
    scene.add(g);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const Y = B.y0;
    const crane = world.crane;
    const { go, ride } = crane;
    const tower = world.tower;
    void person;

    // ---- the scaffold goes up to the roof -----------------------------------------------------------
    const tS = T.scaf.t0;
    const sc = world.scaffold;
    const J0 = sc.up; // the first level that does not stand yet
    const YS = J0 * 2; // its foot: the top walkway
    const ZI = 9.15; // the inner posts of the front side
    const BAY = 20.7 / 8;
    const frameAt = (i) => B.x0 - 0.35 + BAY * i;
    // a truck brings frames for the scaffold and a pallet of blocks
    const frames = () => {
      const fb = new BoxBatch();
      for (let i = 0; i < 6; i++) {
        const y = 0.05 + i * 0.07;
        fb.add(0, y, -0.5, 2.0, 0.048, 0.048).add(0, y, 0.5, 2.0, 0.048, 0.048).add(-0.98, y, 0, 0.04, 0.04, 1.0);
      }
      const o = new THREE.Group();
      o.add(fb.mesh(M.galv));
      o.add(mesh(new BoxBatch().span(-1.0, 0.47, -0.45, 1.0, 0.59, 0.45).build(), M.wood)); // planks on top
      return o;
    };
    const pallet = () => {
      const p = new THREE.Group();
      const wb = new BoxBatch();
      for (const z of [-0.45, 0, 0.45]) wb.span(-0.55, 0, z - 0.05, 0.55, 0.1, z + 0.05);
      wb.span(-0.55, 0.1, -0.5, 0.55, 0.13, 0.5);
      p.add(wb.mesh(M.wood));
      p.add(mesh(new BoxBatch().span(-0.5, 0.13, -0.45, 0.5, 1.13, 0.45).build(), M.block));
      return p;
    };
    const PH = 1.13;
    const SL = 1.5;
    const YARD = V(21.2, 0.012, -2.4); // in the yard north of the office
    const decoy = new THREE.Group(); // what rides on the truck: the frames and the pallet side by side
    const dFrames = frames();
    dFrames.position.set(-0.8, 0, 0);
    const dPallet = pallet();
    dPallet.position.set(1.1, 0, 0);
    decoy.add(dFrames, dPallet);
    decoy.visible = false;
    const dl = truckDelivery(A, g, { load: decoy, size: [3.4, 0.6, 1.1], tIn: tS - 7.4, tLift: tS - 2.2, dest: [YARD.x, YARD.y, YARD.z], park: [17.0, 2.6] });
    world.gate.open(tS - 8);
    world.gate.close(dl.tGone - 0.8);
    const bundle = frames();
    bundle.visible = false;
    g.add(bundle);
    const BUN0 = V(YARD.x - 0.8, YARD.y, YARD.z);
    const BUN1 = V(frameAt(2) - 1.3, YS + 0.09, ZI + 0.5);
    const tUp = tS + 0.9;
    A.hide(dFrames, tUp);
    A.span(bundle, tUp, T.scaf2.t0 + 1.5);
    go(tS - 2.0, tS + 0.2, { x: BUN0.x, z: BUN0.z }, 22);
    go(tS + 0.2, tUp, null, 0.6 + SL);
    go(tUp + 0.1, tUp + 2.0, null, YS + 5);
    go(tUp + 2.0, tUp + 4.4, { x: BUN1.x, z: BUN1.z }, YS + 5);
    go(tUp + 4.4, tUp + 5.6, null, YS + 0.09 + 0.6 + SL);
    ride(bundle, tUp, tUp + 5.65, BUN0, BUN1, 0.6 + SL, [0.95, 0.45, 0.59]);
    go(tUp + 5.9, tUp + 6.9, null, 26);
    label('חלקי פיגום', () => bundle.position.clone().add(V(0, 1.2, 0)), tUp + 0.6, tUp + 5.4);
    // two men on the top walkway stand three frames and join them
    const tFr = T.scaf1.t0;
    const men = [0, 1].map((i) => {
      const w = walker(A, { vest: i ? 'vestOrange' : 'vest', helmet: 'helmetYellow', ground: () => YS + 0.085 });
      w.g.visible = false;
      g.add(w.g);
      A.span(w.g, tUp + 3.6, T.scaf2.t0 + 1.5);
      w.at = [frameAt(2) + 0.6 + i * 1.6, ZI + 0.5];
      w.place(0, w.at[0], w.at[1], 180);
      return w;
    });
    const demoFrames = [2, 3, 4].map((bi, n) => {
      const fb = new BoxBatch();
      fb.add(0, 1.0, -0.5, 0.048, 2.0, 0.048).add(0, 1.0, 0.5, 0.048, 2.0, 0.048).add(0, 0.02, 0, 0.04, 0.04, 1.0).add(0, 1.95, 0, 0.04, 0.04, 1.0);
      const o = fb.mesh(M.galv);
      o.position.copy(BUN1).add(V(0, 0.4, 0));
      o.rotation.z = Math.PI / 2; // lying on the bundle
      o.visible = false;
      g.add(o);
      const w = men[n % 2];
      const a = tFr + 0.2 + n * 1.5;
      const pk = [BUN1.x + 1.25, ZI + 0.5];
      const x = frameAt(bi);
      w.drive(a, a + 0.8, [w.at, pk], { ease: 'io' });
      w.drive(a + 1.0, a + 2.6, [pk, [x - 0.45, ZI + 0.5]], { ease: 'io' });
      w.at = [x - 0.45, ZI + 0.5];
      A.show(o, a + 0.85);
      carry(A, w, o, a + 0.9, a + 2.6, { pos: [x, YS, ZI + 0.5], ry: 0 }, { ahead: 0.42, up: 0.1 });
      A.hide(o, T.scaf2.t0 + 1.5);
      return o;
    });
    // the tubes between the frames, and the planks of the next walkway
    const tJoin = tFr + 5.9;
    const rails = new BoxBatch();
    for (const bi of [2, 3]) {
      const xm = (frameAt(bi) + frameAt(bi + 1)) / 2;
      for (const y of [0.55, 1.05, 1.95]) rails.add(xm, y, ZI + 1.0, BAY, 0.035, 0.035);
      rails.add(xm, 1.95, ZI, BAY, 0.035, 0.035);
      rails.bar([frameAt(bi), 0.05, ZI + 1.0], [frameAt(bi + 1), 1.95, ZI + 1.0], 0.03);
    }
    const railM = rails.mesh(M.galv);
    railM.position.y = YS;
    railM.visible = false;
    g.add(railM);
    A.grow(railM, tJoin, tJoin + 1.2, 'y', 'lin');
    A.hide(railM, T.scaf2.t0 + 1.5);
    A.each((t) => {
      if (!men[0].g.visible) return;
      men.forEach((w, i) => {
        if (w.carrying) return;
        if (t > tJoin - 0.3 && t < tJoin + 2.2) {
          w.arms.L = 1.2;
          w.arms.R = 1.3 + 0.4 * Math.sin(t * 11 + i); // tightening the clamps
        } else w.arms.L = w.arms.R = null;
      });
    });
    label('מסגרת', V(frameAt(3), YS + 2.1, ZI + 0.5), tFr + 3.4, tJoin + 1.4);
    // the rest goes up quickly
    A.stagger(sc.levels.length - J0, T.scaf2.t0 + 1.5, T.scaf2.end - 0.8, (j, a, b) => {
      const L = sc.levels[J0 + j];
      A.grow(L.steel, a, a + (b - a) * 0.7);
      // (the walkway at the foot of level J0 lies there since chapter 9: the men stand on it)
      const deck = sc.levels[J0 + j + 1];
      if (deck) A.drop(deck.planks, a + (b - a) * 0.5, b, 0.5);
    }, 0.45);
    label('משטח הליכה', V(-6.2, 4.1, 9.65), T.scaf2.t0 + 1.0, T.scaf2.end - 0.4);
    label('מעקה', V(-3.6, 5.05, 10.15), T.scaf2.t0 + 2.2, T.scaf2.end - 0.4);

    // ---- a pallet of blocks goes up to the last storey ------------------------------------------------
    const tB = T.blocks.t0;
    const KW = B.floors - 1; // the storey whose walls are built here
    const YW = floorY(KW);
    const first = pallet();
    first.visible = false;
    g.add(first);
    const PAL0 = V(YARD.x + 1.1, YARD.y, YARD.z);
    const PAL1 = V(-6.6, YW, 7.9); // on its balcony, open to the sky
    A.hide(dPallet, tB + 0.9);
    A.show(first, tB + 0.9);
    A.hide(decoy, tB + 0.95);
    go(tB - 2.6, tB - 0.2, { x: PAL0.x, z: PAL0.z }, 26);
    go(tB - 0.2, tB + 0.8, null, PH + SL);
    go(tB + 1.0, tB + 3.0, null, YW + 6);
    go(tB + 3.0, tB + 5.6, { x: PAL1.x, z: PAL1.z }, YW + 6);
    go(tB + 5.6, tB + 6.8, null, YW + PH + SL);
    ride(first, tB + 0.95, tB + 6.85, PAL0, PAL1, PH + SL, [0.5, 0.45, 0.13]);
    go(tB + 7.0, tB + 8.0, null, 28);
    label('בלוקים', () => first.position.clone().add(V(0, 1.5, 0)), tB + 1.2, tB + 6.6);
    go(tB + 8.2, T.blocks.end + 1.5, { slew: Math.PI * 0.5, r: 16, dir: true }, 28);

    // ---- one wall, block by block ------------------------------------------------------------------
    // the west wall of the last storey, south of the protected room: x from -10 to -9.8
    const tC = T.course.t0;
    const tBo = T.bond.t0;
    const tLi = T.lintel.t0;
    const WX = B.x0 + WALL.ext / 2;
    const Z0 = 1.7;
    const Z1 = 6.6;
    const WIN = [3.4, 5.0];
    const LIN = [3.2, 5.2]; // the lintel bears 20 cm on each side
    const CH = 0.2;
    const courses = Math.ceil(CLEAR / CH);
    const items = []; // { c, z0, z1, y0, y1 }
    for (let c = 0; c < courses; c++) {
      const y0 = c * CH;
      const y1 = Math.min(CLEAR, y0 + CH);
      let z = Z0;
      let first = true;
      while (z < Z1 - 1e-6) {
        const len = first && c % 2 === 1 ? 0.2 : 0.4;
        first = false;
        const e = Math.min(Z1, z + len);
        // keep what is outside the window, and outside the lintel in its course
        const hole = y0 >= WALL.sill - 1e-6 && y1 <= WALL.head + 1e-6 ? WIN : Math.abs(y0 - WALL.head) < 1e-6 ? LIN : null;
        const parts = !hole ? [[z, e]] : [[z, Math.min(e, hole[0])], [Math.max(z, hole[1]), e]].filter(([p, q]) => q - p > 0.03);
        for (const [p, q] of parts) items.push({ c, z0: p, z1: q, y0, y1 });
        z = e;
      }
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), items.length);
    inst.castShadow = inst.receiveShadow = true;
    const m4 = new THREE.Matrix4();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      m4.makeScale(WALL.ext, it.y1 - it.y0 - 0.012, it.z1 - it.z0 - 0.008);
      m4.setPosition(WX, YW + (it.y0 + it.y1) / 2 - 0.004, (it.z0 + it.z1) / 2);
      inst.setMatrixAt(i, m4);
      const v = 0.6 + 0.07 * Math.sin(i * 12.9898) * Math.cos(i * 4.1);
      inst.setColorAt(i, col.setRGB(v, v, v * 0.98));
    });
    inst.count = 0;
    inst.frustumCulled = false;
    inst.visible = false;
    g.add(inst);
    // mortar also fills the upright joint at the end of every block
    const joints = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 1 }), items.length);
    items.forEach((it, i) => {
      m4.makeScale(WALL.ext - 0.006, it.y1 - it.y0 - 0.012, 0.014);
      m4.setPosition(WX, YW + (it.y0 + it.y1) / 2 - 0.004, it.z1);
      joints.setMatrixAt(i, m4);
    });
    joints.count = 0;
    joints.frustumCulled = false;
    joints.visible = false;
    g.add(joints);
    // when each course starts: slowly at first, then faster
    const firstOf = [];
    items.forEach((it, i) => {
      if (firstOf[it.c] === undefined) firstOf[it.c] = i;
    });
    firstOf.push(items.length);
    const tLin = tLi + 3.0;
    const marks = [[0, tC + 2.2], [2, T.course.end - 0.2], [7, T.bond.end - 0.2], [11, tLin - 0.5], [11.01, tLin + 0.8], [courses, T.lintel.end - 0.8]];
    const timeOfCourse = (c) => {
      for (let k = 0; k < marks.length - 1; k++) {
        const [c0, t0] = marks[k];
        const [c1, t1] = marks[k + 1];
        if (c <= c1) return t0 + ((t1 - t0) * (c - c0)) / (c1 - c0);
      }
      return marks[marks.length - 1][1];
    };
    const laid = (t) => {
      // how many blocks are in the wall at time t
      for (let c = 0; c < courses; c++) {
        const a = timeOfCourse(c);
        const b = timeOfCourse(c + 1);
        if (t < a) return firstOf[c];
        if (t < b) return firstOf[c] + Math.floor(((t - a) / (b - a)) * (firstOf[c + 1] - firstOf[c]) * 1.15);
      }
      return items.length;
    };
    // the beds of mortar: a thin strip under every course, laid just before its blocks
    const beds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 1 }), courses * 2);
    const bedOf = [];
    let nb = 0;
    for (let c = 0; c < courses; c++) {
      const y = c * CH;
      const hole = y > WALL.sill + 1e-6 && y < WALL.head + 1e-6 ? WIN : null;
      for (const [p, q] of hole ? [[Z0, hole[0]], [hole[1], Z1]] : [[Z0, Z1]]) {
        m4.makeScale(WALL.ext + 0.012, 0.014, q - p);
        m4.setPosition(WX, YW + y + 0.001, (p + q) / 2);
        beds.setMatrixAt(nb++, m4);
      }
      bedOf.push(nb);
    }
    beds.count = 0;
    beds.frustumCulled = false;
    beds.visible = false;
    beds.receiveShadow = true;
    g.add(beds);
    const lintel = mesh(new BoxBatch().span(B.x0, WALL.head, LIN[0], B.x0 + WALL.ext, WALL.head + CH - 0.01, LIN[1]).build(), M.concrete);
    lintel.position.y = YW;
    lintel.visible = false;
    g.add(lintel);
    A.drop(lintel, tLin - 0.4, tLin + 0.5, 1.6);
    // the mason, on the inside
    const mason = person({ vest: 'vestOrange', helmet: 'helmet' });
    mason.rotation.y = Math.PI; // facing the wall, to the west
    mason.visible = false;
    g.add(mason);
    const tub = new THREE.Group();
    tub.add(mesh(new BoxBatch().span(-0.3, 0, -0.45, 0.3, 0.22, 0.45).build(), M.black));
    tub.add(mesh(new BoxBatch().span(-0.26, 0.2, -0.41, 0.26, 0.23, 0.41).build(), new THREE.MeshStandardMaterial({ color: 0xcfccc2, roughness: 1 })));
    tub.position.set(-8.3, YW, 2.6);
    tub.visible = false;
    g.add(tub);
    const tWall0 = tC - 0.4;
    const tWall1 = T.inside.t0 - 0.3; // from here the storey's walls are one mesh, like the others
    A.span(inst, tWall0, tWall1);
    A.span(beds, tWall0, tWall1);
    A.span(joints, tWall0, tWall1);
    A.span(mason, tWall0, tWall1);
    A.span(tub, tWall0, tWall1);
    A.hide(lintel, tWall1);
    A.each((t) => {
      if (!inst.visible) return;
      const nNow = Math.min(items.length, laid(t));
      inst.count = nNow;
      joints.count = nNow;
      const it = items[Math.min(items.length - 1, nNow)];
      beds.count = bedOf[Math.min(courses - 1, t < timeOfCourse(0) - 0.9 ? -1 : it.c)] || 0;
      if (t < timeOfCourse(0) - 0.9) beds.count = 0;
      // the mason stands by the block he lays; higher up he stands on a low trestle
      const up = it.c >= 8 ? 0.9 : 0;
      mason.position.set(-9.15, YW + up, (it.z0 + it.z1) / 2);
      const reach = Math.max(0.3, Math.min(2.6, (it.y0 - up - 0.4) * 1.1 + 1.2));
      mason.pose({ armL: reach + 0.25 * Math.sin(t * 9), armR: reach * 0.8 + 0.25 * Math.cos(t * 9) });
    });
    const trestle = mesh(new BoxBatch().span(-9.5, 0.84, Z0 + 0.1, -8.8, 0.9, Z1 - 0.1).span(-9.45, 0, Z0 + 0.3, -9.4, 0.84, Z0 + 0.35).span(-8.9, 0, Z0 + 0.3, -8.85, 0.84, Z0 + 0.35).span(-9.45, 0, Z1 - 0.35, -9.4, 0.84, Z1 - 0.3).span(-8.9, 0, Z1 - 0.35, -8.85, 0.84, Z1 - 0.3).build(), M.wood);
    trestle.position.y = YW;
    trestle.visible = false;
    g.add(trestle);
    A.span(trestle, timeOfCourse(8) - 0.2, tWall1);
    label('טיט', V(WX, YW + 0.02, 5.6), tC + 1.2, tC + 4.6);
    label('בלוק', V(WX, YW + 0.12, 2.3), tC + 3.0, tC + 5.2);
    label('טיט גם בין בלוק לבלוק', V(WX, YW + 0.1, 2.1), tC + 5.4, T.course.end - 0.3);
    label('חצי בלוק', V(WX, YW + 0.3, Z0 + 0.1), tBo + 1.4, T.bond.end - 0.4);
    label('פתח לחלון', V(WX, YW + 1.6, 4.2), tLi + 0.6, tLin - 0.2);
    label('קורה מעל הפתח', V(WX, YW + WALL.head + 0.1, 4.2), tLin + 0.7, T.lintel.end - 0.4);

    // ---- the whole building is closed ------------------------------------------------------------
    const tAl = T.all.t0;
    const { outer, inner } = world.blocks;
    // the other walls of this storey
    const rb = new BoxBatch();
    for (const w of blockWalls(KW)) {
      if (w.kind === 'int') continue;
      if (Math.abs(w.r[0] - B.x0) < 1e-6 && Math.abs(w.r[1] - B.x0 - WALL.ext) < 1e-6 && Math.abs(w.r[2] - Z0) < 0.05) continue; // the wall just built
      for (const [x0, y0, z0, x1, y1, z1] of blockBoxes(w)) rb.span(x0, y0, z0, x1, y1, z1);
    }
    const rest = rb.mesh(M.block);
    rest.position.y = YW;
    rest.visible = false;
    tower.body[KW].add(rest);
    A.grow(rest, tAl + 0.8, T.all.end - 1.6, 'y', 'lin');
    A.hide(first, tAl + 0.6);

    // ---- inside: the partitions --------------------------------------------------------------------
    const tI = T.inside.t0;
    const K = 1; // the storey that is opened
    A.show(outer[KW], tWall1);
    A.hide(rest, tWall1);
    const tOpen = tI - 0.2;
    const tClose = T.inside.end + 0.4;
    tower.open(A, K, tOpen, tClose);
    sc.open(A, K, tOpen, tClose);
    A.stagger(B.floors, tI + 2.2, tI + 3.2, (k, a) => A.grow(inner[(k + K) % B.floors], a, a + 1.2), 0.9);
    const FY = floorY(K);
    label('סלון', V(-6.6, FY + 0.1, 4.6), tI + 3.6, T.inside.end - 0.6);
    label('חדרי שינה', V(-5.0, FY + 0.1, -5.2), tI + 4.0, T.inside.end - 0.6);
    label('חדר רחצה', V(-4.0, FY + 0.1, -2.5), tI + 4.4, T.inside.end - 0.6);
    label('ממ״ד', V(-8.3, FY + 0.1, 0), tI + 4.8, T.inside.end - 0.6);
    label('דירה שנייה', V(6.4, FY + 0.1, -3.4), tI + 5.4, T.inside.end - 0.6);


    // ---- the camera ----------------------------------------------------------------------------------------
    cam.cut(tS - 0.3, { az: 28, el: 14, d: 76, at: [6, 8, 3], fov: 30 });
    cam.to(tS, tUp + 2.2, { az: 20, el: 12, d: 70, at: [5, 9, 4] }, 'lin');
    cam.to(tUp + 2.4, tUp + 5.4, { az: -10, el: 8, d: 26, at: [frameAt(2), YS + 1.6, ZI + 0.5] });
    cam.to(tFr - 0.2, T.scaf1.end - 0.6, { az: -4, el: 9, d: 15, at: [frameAt(3) - 0.6, YS + 1.3, ZI + 0.5] }, 'lin');
    cam.cut(T.scaf2.t0 - 0.3, { az: -18, el: 10, d: 30, at: [-5, 5, 8], fov: 30 });
    cam.to(T.scaf2.t0, T.scaf2.t0 + 1.4, { az: -16, el: 10, d: 30, at: [-5, 5.2, 8] }, 'lin');
    cam.to(T.scaf2.t0 + 1.6, T.scaf2.end - 0.6, { az: -26, el: 12, d: 74, at: [0, 9, 1] });
    cam.cut(tB - 0.3, { az: 30, el: 16, d: 64, at: [8, 7, 3], fov: 30 });
    cam.to(tB, tB + 3.4, { az: 14, el: 14, d: 56, at: [2, 11, 5] });
    cam.to(tB + 3.6, T.blocks.end - 0.6, { az: -10, el: 3, d: 18, at: [-6.2, YW + 1.4, 8] });
    cam.cut(tC - 0.3, { az: 76, el: 16, d: 4.6, at: [-9.9, YW + 0.35, 3.3], fov: 38 });
    cam.to(tC, T.course.end - 0.3, { az: 84, el: 12, d: 5.0, at: [-9.9, YW + 0.5, 3.8] }, 'lin');
    cam.to(tBo, tBo + 2.5, { az: 92, el: 6, d: 6.0, at: [-9.9, YW + 1.0, 4.15] });
    cam.to(tBo + 2.7, T.bond.end - 0.3, { az: 96, el: 5, d: 6.0, at: [-9.9, YW + 1.2, 4.15] }, 'lin');
    cam.to(tLi, T.lintel.end - 0.6, { az: 86, el: 3, d: 6.1, at: [-9.9, YW + 1.45, 4.15] });
    cam.cut(tAl - 0.3, { az: -30, el: 12, d: 78, at: [1, 8, 0], fov: 30 });
    cam.to(tAl, T.all.end - 0.6, { az: -52, el: 14, d: 74, at: [0, 8, 0] }, 'lin');
    cam.cut(tI - 0.3, { az: -6, el: 30, d: 66, at: [0, 7, 1], fov: 30 });
    cam.to(tI, tI + 2.6, { az: 0, el: 58, d: 46, at: [0, FY + 0.6, 0.6] });
    cam.to(tI + 2.8, T.inside.end - 0.6, { az: 6, el: 60, d: 43, at: [0, FY + 0.6, 0.6] }, 'lin');
  },
};
