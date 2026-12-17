// Chapter 10 — block walls: a scaffold goes up around the frame, the crane
// lifts blocks to the storeys, one wall is laid course by course, then the
// whole building is closed and the apartments are divided into rooms.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh } from '../world/geo.js';
import { B, floorY } from '../world/spec.js';
import { CLEAR } from '../world/structure.js';
import { blockBatch, WALL } from '../world/plan.js';
import { scaffold } from '../world/scaffold.js';
import { person } from '../world/people.js';

const beats = [
  ['scaf', 'כדי לעבוד על הקירות מבחוץ, מקיפים את הבניין ב*פיגום*.', { hold: 2 }],
  ['scaf2', 'זה שלד של צינורות ברזל, עם משטח הליכה ומעקה בכל קומה.', { hold: 2 }],
  ['blocks', 'את הקירות בונים מ*בלוקים*: לבני בטון חלולות. העגורן מרים אותם לקומות.', { hold: 2.5 }],
  ['course', 'קיר אחד מקרוב. הבנאי מורח *טיט*, שכבה של מלט רך, ומניח עליה בלוקים.', { hold: 2 }],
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

    // ---- the scaffold ---------------------------------------------------------------------------------
    const tS = T.scaf.t0;
    const sc = scaffold(M);
    scene.add(sc.g);
    world.scaffold = sc;
    A.stagger(sc.levels.length, tS + 0.8, T.scaf2.end - 1.0, (j, a, b) => {
      const L = sc.levels[j];
      A.grow(L.steel, a, a + (b - a) * 0.7);
      A.drop(L.planks, a + (b - a) * 0.5, b, 1.2);
    }, 0.45);
    label('פיגום', V(-11.4, 9, 10.2), tS + 2.2, T.scaf.end - 0.2);
    label('משטח הליכה', V(-6.2, 4.1, 9.65), T.scaf2.t0 + 1.0, T.scaf2.end - 0.4);
    label('מעקה', V(-3.6, 5.05, 10.15), T.scaf2.t0 + 2.2, T.scaf2.end - 0.4);

    // ---- pallets of blocks --------------------------------------------------------------------------
    const tB = T.blocks.t0;
    const pallet = () => {
      const p = new THREE.Group();
      const wb = new BoxBatch();
      for (const z of [-0.45, 0, 0.45]) wb.span(-0.55, 0, z - 0.05, 0.55, 0.1, z + 0.05);
      wb.span(-0.55, 0.1, -0.5, 0.55, 0.13, 0.5);
      p.add(wb.mesh(M.wood));
      p.add(mesh(new BoxBatch().span(-0.5, 0.13, -0.45, 0.5, 1.13, 0.45).build(), M.block));
      p.visible = false;
      g.add(p);
      return p;
    };
    const PH = 1.13;
    const SL = 1.5;
    const YARD = V(19.0, 0, 7.0);
    const spot = (k) => V(-6.6, floorY(k), 7.9);
    const first = pallet();
    A.show(first, tS + 1);
    go(tS + 1.0, tS + 4.0, { x: YARD.x, z: YARD.z }, 22);
    go(tB - 2.2, tB - 1.2, null, PH + SL);
    go(tB - 1.0, tB + 0.6, null, floorY(1) + 5);
    go(tB + 0.6, tB + 3.2, { x: spot(1).x, z: spot(1).z }, floorY(1) + 5);
    go(tB + 3.2, tB + 4.4, null, floorY(1) + PH + SL);
    ride(first, tB - 1.05, tB + 4.45, YARD, spot(1), PH + SL);
    go(tB + 4.6, tB + 5.6, null, 24);
    label('בלוקים', () => first.position.clone().add(V(0, 1.5, 0)), tB + 0.8, tB + 5.4);
    // the other storeys get theirs
    const others = [];
    for (const k of [2, 3, 4]) {
      const p = pallet();
      p.position.copy(spot(k));
      A.pop(p, tB + 4.6 + (k - 2) * 0.5, 0.3);
      others.push(p);
    }
    for (const [x, z] of [[-4.2, -4.6], [6.5, 4.2]]) {
      const p = pallet();
      p.position.set(x, Y, z);
      A.pop(p, tB + 4.2, 0.3);
      others.push(p);
    }
    go(tB + 5.8, T.blocks.end + 1.5, { slew: Math.PI * 0.5, r: 16, dir: true }, 24);

    // ---- one wall, block by block ------------------------------------------------------------------
    // the west wall of the ground storey, south of the protected room: x from -10 to -9.8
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
      m4.setPosition(WX, Y + (it.y0 + it.y1) / 2 - 0.004, (it.z0 + it.z1) / 2);
      inst.setMatrixAt(i, m4);
      const v = 0.6 + 0.07 * Math.sin(i * 12.9898) * Math.cos(i * 4.1);
      inst.setColorAt(i, col.setRGB(v, v, v * 0.98));
    });
    inst.count = 0;
    inst.frustumCulled = false;
    inst.visible = false;
    g.add(inst);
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
        m4.setPosition(WX, Y + y + 0.001, (p + q) / 2);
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
    lintel.position.y = Y;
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
    tub.position.set(-8.3, Y, 2.6);
    tub.visible = false;
    g.add(tub);
    const tWall0 = tC - 0.4;
    const tWall1 = T.all.t0 - 0.3;
    A.span(inst, tWall0, tWall1);
    A.span(beds, tWall0, tWall1);
    A.span(mason, tWall0, tWall1);
    A.span(tub, tWall0, tWall1);
    A.hide(lintel, tWall1);
    A.each((t) => {
      if (!inst.visible) return;
      const nNow = Math.min(items.length, laid(t));
      inst.count = nNow;
      const it = items[Math.min(items.length - 1, nNow)];
      beds.count = bedOf[Math.min(courses - 1, t < timeOfCourse(0) - 0.9 ? -1 : it.c)] || 0;
      if (t < timeOfCourse(0) - 0.9) beds.count = 0;
      // the mason stands by the block he lays; higher up he stands on a low trestle
      const up = it.c >= 8 ? 0.9 : 0;
      mason.position.set(-9.15, Y + up, (it.z0 + it.z1) / 2);
      const reach = Math.max(0.3, Math.min(2.6, (it.y0 - up - 0.4) * 1.1 + 1.2));
      mason.pose({ armL: reach + 0.25 * Math.sin(t * 9), armR: reach * 0.8 + 0.25 * Math.cos(t * 9) });
    });
    const trestle = mesh(new BoxBatch().span(-9.5, 0.84, Z0 + 0.1, -8.8, 0.9, Z1 - 0.1).span(-9.45, 0, Z0 + 0.3, -9.4, 0.84, Z0 + 0.35).span(-8.9, 0, Z0 + 0.3, -8.85, 0.84, Z0 + 0.35).span(-9.45, 0, Z1 - 0.35, -9.4, 0.84, Z1 - 0.3).span(-8.9, 0, Z1 - 0.35, -8.85, 0.84, Z1 - 0.3).build(), M.wood);
    trestle.position.y = Y;
    trestle.visible = false;
    g.add(trestle);
    A.span(trestle, timeOfCourse(8) - 0.2, tWall1);
    label('טיט', V(WX, Y + 0.02, 5.6), tC + 1.2, tC + 4.6);
    label('בלוק', V(WX, Y + 0.12, 2.3), tC + 3.0, T.course.end - 0.3);
    label('חצי בלוק', V(WX, Y + 0.3, Z0 + 0.1), tBo + 1.4, T.bond.end - 0.4);
    label('פתח לחלון', V(WX, Y + 1.6, 4.2), tLi + 0.6, tLin - 0.2);
    label('קורה מעל הפתח', V(WX, Y + WALL.head + 0.1, 4.2), tLin + 0.7, T.lintel.end - 0.4);

    // ---- the whole building is closed ------------------------------------------------------------
    const tAl = T.all.t0;
    const outer = [];
    const inner = [];
    for (let k = 0; k < B.floors; k++) {
      const o = blockBatch(k, ['ext', 'party']).mesh(M.block);
      const p = blockBatch(k, ['int']).mesh(M.block);
      for (const m of [o, p]) {
        m.position.y = floorY(k);
        m.visible = false;
        tower.body[k].add(m);
      }
      outer.push(o);
      inner.push(p);
    }
    A.show(outer[0], tWall1);
    A.stagger(B.floors - 1, tAl + 0.8, T.all.end - 1.6, (i, a, b) => A.grow(outer[i + 1], a, b), 0.3);
    for (const p of [first, ...others]) A.hide(p, tAl + 0.6);

    // ---- inside: the partitions --------------------------------------------------------------------
    const tI = T.inside.t0;
    const K = 1; // the storey that is opened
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

    world.blocks = { outer, inner };

    // ---- the camera ----------------------------------------------------------------------------------------
    cam.cut(tS - 0.3, { az: -34, el: 16, d: 82, at: [1, 8, 0], fov: 30 });
    cam.to(tS, T.scaf.end - 0.3, { az: -22, el: 14, d: 76, at: [0, 8.5, 1] }, 'lin');
    cam.to(T.scaf2.t0, T.scaf2.t0 + 2.4, { az: -18, el: 10, d: 30, at: [-5, 5, 8] });
    cam.to(T.scaf2.t0 + 2.6, T.scaf2.end - 0.6, { az: -10, el: 10, d: 29, at: [-5, 5.5, 8] }, 'lin');
    cam.cut(tB - 0.3, { az: 30, el: 16, d: 70, at: [6, 8, 2], fov: 30 });
    cam.to(tB, tB + 3.4, { az: 12, el: 14, d: 50, at: [-2, 7, 5] });
    cam.to(tB + 3.6, T.blocks.end - 0.6, { az: -10, el: 3, d: 18, at: [-6.2, 4.7, 8] });
    cam.cut(tC - 0.3, { az: 76, el: 16, d: 4.6, at: [-9.9, Y + 0.35, 3.3], fov: 38 });
    cam.to(tC, T.course.end - 0.3, { az: 84, el: 12, d: 5.0, at: [-9.9, Y + 0.5, 3.8] }, 'lin');
    cam.to(tBo, tBo + 2.5, { az: 92, el: 6, d: 6.0, at: [-9.9, Y + 1.0, 4.15] });
    cam.to(tBo + 2.7, T.bond.end - 0.3, { az: 96, el: 5, d: 6.0, at: [-9.9, Y + 1.2, 4.15] }, 'lin');
    cam.to(tLi, T.lintel.end - 0.6, { az: 86, el: 3, d: 6.1, at: [-9.9, Y + 1.45, 4.15] });
    cam.cut(tAl - 0.3, { az: -30, el: 12, d: 78, at: [1, 8, 0], fov: 30 });
    cam.to(tAl, T.all.end - 0.6, { az: -52, el: 14, d: 74, at: [0, 8, 0] }, 'lin');
    cam.cut(tI - 0.3, { az: -6, el: 30, d: 66, at: [0, 7, 1], fov: 30 });
    cam.to(tI, tI + 2.6, { az: 0, el: 58, d: 46, at: [0, FY + 0.6, 0.6] });
    cam.to(tI + 2.8, T.inside.end - 0.6, { az: 6, el: 60, d: 43, at: [0, FY + 0.6, 0.6] }, 'lin');
  },
};
