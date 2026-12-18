// Chapter 6 — the ground-floor slab: the pit is filled back and compacted,
// sewage pipes and the earthing strip are laid, hollow boxes, a sheet and two
// meshes go in, and the slab is poured and trowelled.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, stretchBox, cyl, mesh, mound, tube } from '../world/geo.js';
import { own } from '../world/mats.js';
import { PIT, B, SLAB_HOLES, SEWER, STREET } from '../world/spec.js';
import { pitState } from '../world/site.js';
import { person, walker } from '../world/people.js';
import { truckDelivery } from '../world/logistics.js';

const beats = [
  ['fill', 'את הרווח שסביב היסודות ממלאים בחזרה באדמה. זה ה*מילוי החוזר*.', { hold: 5.5 }],
  ['compact', 'ממלאים שכבה אחרי שכבה, ולוחצים כל אחת במכבש, כדי שהאדמה לא תשקע בעתיד.', { hold: 9 }],
  ['pipes', 'לפני שסוגרים את הרצפה, מניחים מתחתיה את צינורות הביוב.', { hold: 5.6 }],
  ['earth', 'אל ברזל היסודות מרתכים פס מתכת. זו *הארקת היסוד*, שמגינה מפני התחשמלות.', { hold: 1 }],
  ['boxes', 'בין הקורות מסדרים ארגזים חלולים וקלים, מפלסטיק.', { hold: 6.2 }],
  ['why', 'כך הרצפה תישען רק על הקורות. אדמה שמתנפחת בגשם לא תוכל להרים אותה.', { hold: 0.5 }],
  ['mesh', 'מעליהם פורשים יריעת ניילון, ועליה שתי *רשתות פלדה*, אחת מעל השנייה.', { hold: 2 }],
  ['pour', 'המשאבה חוזרת, והבטון ממלא את הרצפה. שני פועלים מיישרים אותו בסרגל ארוך.', { hold: 4 }],
  ['float', 'כשהבטון מתחיל להתקשות, מחליקים אותו ב*הליקופטר*: מכונה עם כנפיים מסתובבות.', { hold: 1.5 }],
  ['done', 'רצפת קומת הקרקע מוכנה. הקוצים מחכים לעמודים ולקירות שיעלו ממנה.', { hold: 2 }],
];

const BANDS = 8;
const BX0 = -10.4;
const BW = 20.8 / BANDS;
const band = (x) => Math.min(BANDS - 1, Math.max(0, Math.floor((x - BX0) / BW)));

export default {
  id: 'groundslab',
  number: 6,
  title: 'רצפת קומת הקרקע',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'groundslab';
    scene.add(g);
    const F = -PIT.depth;
    const { plan, y1: Y1 } = world.found;
    const FILL = Y1 - 0.3; // top of the fill between the beams; the boxes stand on it
    const TOP = B.y0; // top of the slab
    const LIFT = SLAB_HOLES[1]; // the lift pit stays open
    const t0 = T.fill.t0;
    const tCo = T.compact.t0;
    const tPi = T.pipes.t0;

    // ---- soil arrives: a tipper leaves a heap in the yard ---------------------------------
    const HEAP = [18.4, -7.6];
    const heap = mound(2.3, 1.5, 2.0, M.soilDeep, 77);
    heap.position.set(HEAP[0], 0, HEAP[1]);
    heap.scale.setScalar(0.001);
    heap.visible = false;
    g.add(heap);
    const heapTo = (a, b, v) => {
      for (const k of ['x', 'y', 'z']) A.tween(heap.scale, k, a, b, v, 'io');
    };
    const tip = world.tippers[0];
    const a = t0 - 7.5;
    const TS = [18.4, -1.9];
    world.gate.open(a - 0.4);
    A.show(tip.g, a);
    tip.place(a - 0.01, 60, 18.6, 180);
    A.set(tip.state, 'load', a, 1);
    tip.drive(a, a + 1.6, [[60, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
    tip.drive(a + 1.7, a + 4.3, [[9, 18.5], [13.5, 17.9], [17.3, 15.6], [18.5, 12], [18.4, 5], TS], { reverse: true });
    A.tween(tip.state, 'tip', a + 4.4, a + 5.2, 0.85);
    A.tween(tip.state, 'load', a + 4.8, a + 5.6, 0, 'lin');
    A.show(heap, a + 4.8);
    heapTo(a + 4.8, a + 5.8, 1);
    A.tween(tip.state, 'tip', a + 5.6, a + 6.2, 0);
    tip.drive(a + 5.6, a + 8.4, [TS, [18.5, 8], [18.4, 11.5], [17.4, 14.6], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(tip.g, a + 8.4);

    // ---- the loader carries it: first into the gap around the foundations, then into the cells ---
    const ld = world.loader;
    const W = [19.0, 0.6];
    const S = [18.5, -3.0];
    const D = [15.3, -4.7]; // from here the bucket tips into the gap
    const LANE = -3.6; // the loader's lane into the building: no column or wall rises on it
    const D2 = [12.7, LANE]; // and from here over the outer beam, into the first cell
    const tLd = a + 7.0;
    A.show(ld.g, tLd);
    ld.place(tLd - 0.01, 46, 18.4, 180);
    ld.drive(tLd, tLd + 3.0, [[46, 18.4], [24, 18.2], [19.8, 16.2], [18.9, 12], [18.9, 5], W], { ease: 'io' });
    const CYC = 3.3;
    const N = 5;
    const tc0 = tLd + 3.1;
    const dumps = [];
    const tW1 = tCo + 6.8; // from here on the work is shown in jumps
    for (let i = 0; i < N; i++) {
      const tc = tc0 + i * CYC;
      const to = i < 2 ? D : D2;
      ld.drive(tc, tc + 0.6, [W, [18.7, -1.2], S]);
      A.tween(ld.state, 'load', tc + 0.5, tc + 0.8, 1, 'lin', 0);
      A.tween(ld.state, 'tilt', tc + 0.55, tc + 0.9, 0.5);
      heapTo(tc + 0.5, tc + 0.9, 1 - (i + 1) / (N + 2) + 0.001);
      ld.drive(tc + 0.9, tc + 1.5, [S, [18.8, -1.0], [18.6, 0.2]], { reverse: true });
      A.tween(ld.state, 'lift', tc + 1.0, tc + 1.9, 0.45);
      if (i === N - 1) {
        // the last load of this part goes deep into the building, in the first jump
        ld.drive(tc + 1.55, tW1, [[18.6, 0.2], [18.3, -2.4], [16.6, LANE + 0.1], [15.5, LANE]]);
        break;
      }
      ld.drive(tc + 1.55, tc + 2.3, i < 2 ? [[18.6, 0.2], [18.3, -2.4], [16.7, -4.3], D] : [[18.6, 0.2], [18.3, -2.4], [16.2, LANE], [14.5, LANE], D2]);
      A.tween(ld.state, 'tilt', tc + 2.3, tc + 2.55, -0.75);
      A.tween(ld.state, 'load', tc + 2.32, tc + 2.6, 0, 'lin');
      dumps.push(tc + 2.4);
      ld.drive(tc + 2.65, tc + CYC, i < 2 ? [D, [17.2, -4.5], [19.2, -2.4], W] : [D2, [16.2, LANE], [19.2, -2.4], W], { reverse: true });
      A.tween(ld.state, 'lift', tc + 2.7, tc + 3.2, 0);
      A.tween(ld.state, 'tilt', tc + 2.7, tc + 3.2, 0.1);
    }
    label('מילוי חוזר', new THREE.Vector3(11, 0.4, -5.2), dumps[0] + 0.3, T.fill.end - 0.3);

    // ---- the gap around the foundations is filled first, up to the ground --------------------------
    const { top } = PIT;
    const ringMat = M.soil;
    const innerMat = own(M.soil, { color: new THREE.Color(0.86, 0.8, 0.74) });
    const ring = [
      [top.x0 - 0.1, B.x0, top.z0 - 0.1, top.z1 + 0.1],
      [B.x1, top.x1 + 0.1, top.z0 - 0.1, top.z1 + 0.1],
      [B.x0, B.x1, top.z0 - 0.1, B.z0],
      [B.x0, B.x1, B.z1, top.z1 + 0.1],
      [top.x1, PIT.ramp.x1 + 0.1, PIT.ramp.z0 - 0.1, PIT.ramp.z1 + 0.1],
    ].map(([x0, x1, z0, z1]) => stretchBox(x0, F - 0.2, z0, x1, F, z1, ringMat, { cast: false }));
    const ringSteps = [[dumps[0] + 0.2, dumps[0] + 1.6], [dumps[1] + 0.2, dumps[1] + 1.3], [dumps[1] + 1.5, dumps[1] + 2.6]];
    for (const b of ring) {
      b.visible = false;
      g.add(b);
      A.show(b, ringSteps[0][0]);
      ringSteps.forEach(([sa, sb], i) => A.stretch(b, sa, sb, { y1: F + ((0.012 - F) * (i + 1)) / 3 }, 'io'));
    }
    pitState.filledAt = ringSteps[2][1]; // from here on machines drive around the building on level ground

    // ---- the cells between the beams, region by region; each is filled in three layers -----------
    const ix = [B.x0 + 0.4, B.x1 - 0.4, B.z0 + 0.4, B.z1 - 0.4];
    const region = (rects) =>
      rects.map(([x0, x1, z0, z1]) => {
        const b = stretchBox(x0, F, z0, x1, F + 0.02, z1, innerMat, { cast: false });
        b.visible = false;
        b.userData.rect = [x0, x1, z0, z1];
        g.add(b);
        return b;
      });
    const R = {
      e1: region([[5, ix[1], ix[2], -1.4]]), // the cell that is shown from close by
      e2: region([[5, ix[1], -1.4, ix[3]]]),
      c: region([[0, 5, ix[2], LIFT[2] - 0.1], [LIFT[1] + 0.1, 5, LIFT[2] - 0.1, ix[3]]]),
      b: region([[-5, 0, ix[2], LIFT[2] - 0.1], [-5, LIFT[0] - 0.1, LIFT[2] - 0.1, ix[3]]]),
      a: region([[ix[0], -5, ix[2], ix[3]]]),
    };
    const inner = Object.values(R).flat();
    const LAYER = (FILL - F) / 3;
    const lay = (boxes, k, ta, tb) => {
      for (const b of boxes) {
        if (k === 1) A.show(b, ta);
        A.stretch(b, ta, tb, { y1: F + LAYER * k }, 'io');
      }
    };
    const pulses = (boxes, ta) => {
      for (let k = 1; k <= 3; k++) lay(boxes, k, ta + (k - 1) * 0.42, ta + (k - 1) * 0.42 + 0.3);
    };
    const levelAt = (x, z) => {
      for (const b of inner) {
        const [x0, x1, z0, z1] = b.userData.rect;
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return b.visible ? b.s.y1 : F + 0.05;
      }
      return 0;
    };
    // inside the building the loader rides on the fill, and climbs over the beams
    ld.ground = (x, z, t) => {
      if (t < tCo || t > T.compact.end || x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return 0;
      return plan.inside(x, z) ? Y1 : Math.max(levelAt(x, z), Y1 - 0.45);
    };

    // the first cell, from close by: a heap from the bucket, a rake, the plate
    const MX = D2[0] - 4.7;
    const heaps = [dumps[2], dumps[3]].map((td, k) => {
      const m = mound(1.5, 0.75, 1.25, M.soil, 31 + k);
      m.position.set(MX, F + LAYER * k, LANE);
      m.visible = false;
      g.add(m);
      A.show(m, td);
      for (const ax of ['x', 'y', 'z']) A.tween(m.scale, ax, td, td + 0.6, 1, 'out', 0.05);
      // raked flat: it spreads and sinks into the layer
      A.tween(m.scale, 'y', td + 0.8, td + 1.8, 0.04, 'io');
      A.tween(m.scale, 'x', td + 0.8, td + 1.8, 1.5, 'io');
      A.tween(m.scale, 'z', td + 0.8, td + 1.8, 1.5, 'io');
      A.hide(m, td + 1.8);
      lay(R.e1, k + 1, td + 0.8, td + 1.8);
      return m;
    });
    lay(R.e1, 3, dumps[3] + 2.5, dumps[3] + 3.0);
    const raker = person({ vest: 'vest', helmet: 'helmet' });
    raker.position.set(MX - 1.9, F, LANE + 1.0);
    raker.rotation.y = Math.atan2(1.0, 1.9);
    const rake = mesh(new BoxBatch().bar([0.3, 1.1, 0], [1.5, 0.06, 0], 0.035).add(1.5, 0.05, 0, 0.05, 0.1, 0.5).build(), M.wood);
    raker.add(rake);
    g.add(raker);
    A.span(raker, tCo - 0.3, tW1);
    A.each((t) => {
      if (!raker.visible) return;
      raker.position.y = R.e1[0].visible ? R.e1[0].s.y1 : F + 0.05;
      const on = heaps.some((m) => m.visible && m.scale.y < 0.99 && t > dumps[2] + 0.8);
      const w = on ? Math.sin(t * 7) : 0;
      raker.pose({ armL: 0.75 + 0.12 * w, armR: 0.75 + 0.12 * w });
      rake.position.x = 0.12 * w;
    });

    // a plate compactor, pushed over each layer
    const cmp = walker(A, { vest: 'vestOrange', helmet: 'helmetYellow', ground: (x, z) => levelAt(x, z) });
    cmp.arms = { L: 0.75, R: 0.75 };
    const plate = new THREE.Group();
    const pb = new BoxBatch();
    pb.add(0, 0.04, 0, 0.6, 0.08, 0.45);
    pb.bar([-0.25, 0.1, 0.18], [-0.75, 0.98, 0.18], 0.035);
    pb.bar([-0.25, 0.1, -0.18], [-0.75, 0.98, -0.18], 0.035);
    pb.add(-0.75, 0.98, 0, 0.04, 0.04, 0.45);
    plate.add(pb.mesh(M.greyDark));
    plate.add(mesh(new BoxBatch().add(0.02, 0.27, 0, 0.36, 0.34, 0.32).build(), M.yellow));
    plate.position.x = 1.05;
    cmp.g.add(plate);
    g.add(cmp.g);
    A.show(cmp.g, tCo - 0.3);
    cmp.place(0, 5.9, -6.0, 0);
    cmp.drive(dumps[2] + 1.8, dumps[2] + 3.1, [[5.9, -6.0], [8.9, -6.0]], { ease: 'io' });
    cmp.spin(dumps[2] + 3.1, dumps[2] + 3.3, 8.9, -6.0, 0, -180);
    cmp.drive(dumps[3] + 1.8, dumps[3] + 3.0, [[8.9, -6.0], [6.0, -6.0]], { ease: 'io' });
    const working = [[dumps[2] + 1.8, dumps[2] + 3.1], [dumps[3] + 1.8, dumps[3] + 3.0]];
    label('מהדק', () => cmp.g.position.clone().add(new THREE.Vector3(0.6, 1.5, 0)), dumps[2] + 1.9, dumps[2] + 3.4);

    // ---- and on, in jumps: the loader goes deeper each time, over the cells it has filled -------
    const jumps = [
      { from: [15.5, LANE], to: [7.4, LANE], fill: [R.c], also: [R.e2], plate: [[1.2, -0.9], [4.0, -0.9]] },
      { from: [10.5, LANE], to: [2.4, LANE], fill: [R.b], also: [], plate: [[-4.0, -0.9], [-1.2, -0.9]] },
      { from: [5.5, LANE], to: [-2.6, LANE], fill: [R.a], also: [], plate: [[-9.0, 4.0], [-6.2, 4.0]] },
    ];
    const JUMP = 2.8;
    jumps.forEach((j, k) => {
      const ts = tW1 + k * JUMP;
      if (k > 0) {
        ld.place(ts - 0.01, j.from[0], j.from[1], 180);
        A.tween(ld.state, 'load', ts - 0.06, ts - 0.01, 1, 'lin');
        A.tween(ld.state, 'tilt', ts - 0.06, ts - 0.01, 0.5, 'lin');
      }
      ld.drive(ts, ts + 1.3, [j.from, j.to], { ease: 'out' });
      A.tween(ld.state, 'tilt', ts + 1.3, ts + 1.55, -0.75);
      A.tween(ld.state, 'load', ts + 1.32, ts + 1.6, 0, 'lin');
      for (const r of j.also) pulses(r, ts + 0.2);
      for (const r of j.fill) pulses(r, ts + 1.45);
      ld.drive(ts + 1.75, ts + JUMP - 0.1, [j.to, [j.to[0] + 4.5, LANE]], { reverse: true, ease: 'in' });
      cmp.place(ts + 1.9, j.plate[0][0], j.plate[0][1], 0);
      cmp.drive(ts + 2.0, ts + JUMP - 0.05, j.plate, { ease: 'lin' });
      working.push([ts + 2.0, ts + JUMP]);
    });
    const tFilled = tW1 + jumps.length * JUMP - 0.3;
    A.each((t) => {
      if (!cmp.g.visible) return;
      const on = working.some(([wa, wb]) => t >= wa && t <= wb);
      plate.position.y = on ? Math.abs(Math.sin(t * 48)) * 0.025 : 0;
    });
    A.hide(cmp.g, T.pipes.t0 - 0.3);
    A.hide(ld.g, T.pipes.t0 - 0.3);
    A.hide(heap, T.pipes.t0 - 0.3);
    A.tween(ld.state, 'lift', T.pipes.t0 - 0.2, T.pipes.t0 - 0.1, 0, 'lin');
    A.tween(ld.state, 'tilt', T.pipes.t0 - 0.2, T.pipes.t0 - 0.1, 0.1, 'lin');
    world.gate.close(T.pipes.t0 - 1.4);

    // ---- sewage pipes: they pass the beams through sleeves that were cast into them -------------
    const pvc = new THREE.MeshStandardMaterial({ color: 0xd2692c, roughness: 0.55 });
    const PY = SEWER.y;
    const SH = SEWER.z;
    const tPw = tPi + 4.4; // the close view ends
    const pipes = [];
    const run = (x0, z0, x1, z1, ta, tb) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const alongX = z0 === z1;
      const geo = new THREE.CylinderGeometry(0.085, 0.085, len, 12);
      geo.translate(0, len / 2, 0);
      if (alongX) geo.rotateZ(x1 > x0 ? -Math.PI / 2 : Math.PI / 2);
      else geo.rotateX(z1 > z0 ? Math.PI / 2 : -Math.PI / 2);
      const m = mesh(geo, pvc);
      m.position.set(x0, PY, z0);
      g.add(m);
      A.grow(m, ta, tb, alongX ? 'x' : 'z', 'io');
      pipes.push(m);
    };
    const risers = [];
    const riserGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 10);
    riserGeo.translate(0, 0.5, 0);
    const riser = (x, z, t) => {
      const m = mesh(riserGeo, pvc, { pos: [x, PY, z] });
      g.add(m);
      A.grow(m, t, t + 0.4, 'y');
      risers.push([x, z]);
    };
    // one length from close by: two workers carry it, lay it on the fill and push it through the sleeve
    {
      const [XA, XB] = [-7.0, -SEWER.x];
      const LEN = XB - XA;
      const piece = tube(0.085, 0.072, LEN, pvc, { seg: 14, axis: 'x' });
      g.add(piece);
      pipes.push(piece);
      A.show(piece, tPi - 0.3);
      const pair = [[-6.7, -5.8, -5.8], [-9.1, -8.2, -6.7]].map(([x0, x1, x2], k) => {
        const w = walker(A, { vest: k ? 'vestOrange' : 'vest', helmet: 'helmetYellow', ground: () => FILL });
        g.add(w.g);
        A.span(w.g, tPi - 0.3, tPw);
        w.place(0, x0, SH + 0.5, 0);
        w.drive(tPi + 0.2, tPi + 1.2, [[x0, SH + 0.5], [x1, SH + 0.5]], { ease: 'io' });
        if (x2 !== x1) w.drive(tPi + 1.7, tPi + 2.9, [[x1, SH + 0.5], [x2, SH + 0.5]], { ease: 'io' });
        w.arms = { L: 0.5, R: 0.5 };
        return w;
      });
      const st = { y: FILL + 0.85, slide: 0 };
      A.tween(st, 'y', tPi + 1.25, tPi + 1.65, PY, 'io');
      A.tween(st, 'slide', tPi + 1.7, tPi + 2.9, 1, 'io', 0);
      A.each(() => {
        if (!pair[0].g.visible) {
          piece.position.set((XA + XB) / 2, PY, SH);
          return;
        }
        const x = st.slide > 0 ? -7.0 + ((XA + XB) / 2 + 7.0) * st.slide : (pair[0].g.position.x + pair[1].g.position.x) / 2 + 0.25;
        piece.position.set(x, st.y, SH);
        const low = st.y < FILL + 0.5;
        for (const w of pair) w.arms.L = w.arms.R = low ? 0.25 : 0.5;
      });
      // more lengths wait on the fill
      const stack = new THREE.Group();
      for (let k = 0; k < 3; k++) stack.add(tube(0.085, 0.072, 3.2, pvc, { seg: 14, axis: 'x', pos: [-7.8 + k * 0.05, FILL + 0.09, SH - 0.9 - k * 0.19] }));
      g.add(stack);
      A.span(stack, tPi - 0.3, tPw + 2.4);
      label('שרוול: חור שהושאר בקורה', new THREE.Vector3(-5, PY + 0.2, SH), tPi + 0.5, tPw - 0.2);
      label('צינור ביוב', new THREE.Vector3(-6.4, PY + 0.15, SH), tPi + 3.0, tPw - 0.2);
    }
    run(-8.5, SH, -7.0, SH, tPw + 0.2, tPw + 0.8);
    run(8.5, SH, SEWER.x, SH, tPw + 0.2, tPw + 1.4);
    for (const s of [-1, 1]) {
      run(s * SEWER.x, SH, s * SEWER.x, 8.7, tPw + 1.2, tPw + 3.0);
      for (const [x, t] of [[8.5, 0.6], [6.2, 0.9], [SEWER.x, 1.2]]) riser(s * x, SH, tPw + t);
      // an inspection chamber outside the building
      const ch = mesh(new BoxBatch().add(s * SEWER.x, -0.42, 9.0 - 0.75, 0.9, 0.96, 0.9).build(), M.concrete);
      const lid = cyl(0.3, 0.03, M.greyDark, { seg: 18, pos: [s * SEWER.x, 0.07, 8.25] });
      g.add(ch, lid);
      A.pop(ch, tPw + 2.8, 0.4);
      A.show(lid, tPw + 3.2);
    }
    label('תא ביקורת', new THREE.Vector3(SEWER.x, 0.25, 8.25), tPw + 3.2, T.pipes.end);
    // from the chambers on: under the yard and the sidewalk, to the sewer under the street
    {
      const xray = new THREE.MeshBasicMaterial({ color: 0xe8853a, depthTest: false, depthWrite: false });
      const ZS = STREET.road0 + 3.2;
      const main = cyl(0.16, 90, xray, { seg: 10, axis: 'x', pos: [4, -1.6, ZS], cast: false });
      main.renderOrder = 30;
      g.add(main);
      A.span(main, tPw + 3.4, T.pipes.end - 0.1);
      for (const s of [-1, 1]) {
        const geo = new THREE.CylinderGeometry(0.1, 0.1, ZS - 8.7, 10);
        geo.translate(0, (ZS - 8.7) / 2, 0);
        geo.rotateX(Math.PI / 2);
        const lat = mesh(geo, xray, { pos: [s * SEWER.x, -0.9, 8.7], cast: false });
        lat.rotation.x = Math.atan2(0.7, ZS - 8.7);
        lat.renderOrder = 30;
        g.add(lat);
        A.grow(lat, tPw + 3.6, tPw + 5.0, 'z', 'io');
        A.hide(lat, T.pipes.end - 0.1);
      }
      label('הביוב העירוני, מתחת לכביש', new THREE.Vector3(9, 0.2, ZS), tPw + 4.2, T.pipes.end - 0.1);
    }

    // ---- the earthing strip ------------------------------------------------------------------------
    const tE = T.earth.t0;
    const EX = 9.8;
    const EZ = 6.8;
    const sy = Y1 + 0.003;
    const strips = [
      stretchBox(-EX, sy, EZ - 0.03, -EX, sy + 0.018, EZ + 0.03, M.galv, { cast: false }),
      stretchBox(EX - 0.03, sy, EZ, EX + 0.03, sy + 0.018, EZ, M.galv, { cast: false }),
      stretchBox(EX, sy, -EZ - 0.03, EX, sy + 0.018, -EZ + 0.03, M.galv, { cast: false }),
      stretchBox(-EX - 0.03, sy, -EZ, -EX + 0.03, sy + 0.018, -EZ, M.galv, { cast: false }),
    ];
    const stripTo = [{ x1: EX }, { z0: -EZ }, { x0: -EX }, { z1: EZ }];
    strips.forEach((s, i) => {
      s.visible = false;
      g.add(s);
      const sa = tE + 0.5 + i * 1.1;
      A.show(s, sa);
      A.stretch(s, sa, sa + 1.2, stripTo[i], 'io');
    });
    const tail = mesh(new BoxBatch().add(-3.35, Y1 + 0.5, EZ, 0.05, 1.0, 0.012).build(), M.galv);
    g.add(tail);
    A.drop(tail, tE + 5.0, tE + 5.4, 1.0);
    // the welder and his spark, at the corner where the strip starts
    const welder = person({ vest: 'vest', helmet: 'helmetYellow' });
    welder.position.set(-9.15, 0.012, 7.55);
    welder.rotation.y = Math.PI / 2;
    welder.pose({ armL: 0.95, armR: 0.8 });
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xcfe8ff }));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, depthWrite: false }));
    spark.add(glow);
    spark.position.set(-9.55, Y1 + 0.06, 6.95);
    g.add(welder, spark);
    A.span(welder, tE - 0.4, T.earth.end + 0.3);
    A.span(spark, tE + 0.3, tE + 3.4);
    A.each((t) => {
      if (!spark.visible) return;
      const f = 0.55 + 0.45 * Math.abs(Math.sin(t * 37) * Math.sin(t * 13.3));
      spark.scale.setScalar(f);
    });
    label('הארקת יסוד', new THREE.Vector3(-8.2, Y1 + 0.25, EZ), tE + 1.6, T.earth.end);

    // ---- hollow boxes: light crates of plastic, open underneath --------------------------------------
    const tB = T.boxes.t0;
    const tBw = tB + 6.9; // the close view ends
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x77838f, roughness: 0.5, metalness: 0.05 });
    const boxDark = new THREE.MeshStandardMaterial({ color: 0x4f5963, roughness: 0.6 });
    const P = 0.5;
    const S2 = 0.235;
    const BH = 0.292;
    // a crate, about its base: the shell with a rim, and ribs across its top
    const crate = (b, x, z) => {
      b.add(x, BH / 2, z, 2 * S2, BH, 2 * S2);
      b.add(x, 0.02, z, 2 * S2 + 0.03, 0.04, 2 * S2 + 0.03);
      b.add(x, BH + 0.006, z, 2 * S2 - 0.06, 0.012, 0.04);
      b.add(x, BH + 0.006, z, 0.04, 0.012, 2 * S2 - 0.06);
    };
    const DEMO_X = 9.16; // the row beside the east beam is laid by hand, crate by crate
    const demoZ = [5.66, 5.16, 4.66, 2.16, 2.66, 3.16];
    const isDemo = (x, z) => Math.abs(x - DEMO_X) < 0.05 && demoZ.some((dz) => Math.abs(dz - z) < 0.05);
    const boxBands = [];
    for (let i = 0; i < BANDS; i++) boxBands.push(new BoxBatch());
    for (let x = ix[0] + P / 2 + 0.01; x < ix[1] - P / 2; x += P) {
      for (let z = ix[2] + P / 2 + 0.01; z < ix[3] - P / 2; z += P) {
        const pts = [[0, 0], [-S2, -S2], [S2, -S2], [S2, S2], [-S2, S2]];
        if (pts.some(([ux, uz]) => plan.inside(x + ux * 1.06, z + uz * 1.06))) continue;
        if (x > LIFT[0] - 0.3 && x < LIFT[1] + 0.3 && z > LIFT[2] - 0.3) continue;
        if (risers.some(([rx, rz]) => Math.abs(rx - x) < S2 + 0.08 && Math.abs(rz - z) < S2 + 0.08)) continue;
        if (isDemo(x, z)) continue;
        crate(boxBands[band(x)], x, z);
      }
    }
    const boxes = boxBands.map((b) => {
      const m = b.mesh(boxMat);
      m.position.y = FILL;
      m.visible = false;
      g.add(m);
      return m;
    });
    A.stagger(BANDS, tBw + 0.2, T.boxes.end - 0.6, (i, sa, sb) => A.grow(boxes[BANDS - 1 - i], sa, sa + Math.min(0.7, sb - sa), 'y'), 0.5);
    label('ארגזים', new THREE.Vector3(-7.4, Y1 + 0.3, 4.3), tBw + 1.5, T.why.end - 0.6);

    // they come on a truck, stacked one inside the other; its crane sets the stacks down by the building
    {
      const PAL = [11.15, 4.4];
      const NS = 6; // stacks on the pallet
      const pallet = new THREE.Group();
      const pw = new BoxBatch();
      pw.add(0, 0.06, 0, 1.2, 0.12, 1.7);
      pallet.add(pw.mesh(M.wood));
      const stacks = [];
      for (let k = 0; k < NS; k++) {
        const st = new BoxBatch();
        const n = 9;
        st.add(0, BH / 2 + (n * 0.07) / 2, 0, 2 * S2, BH + n * 0.07, 2 * S2);
        for (let j = 0; j <= n; j++) st.add(0, 0.02 + j * 0.07, 0, 2 * S2 + 0.03, 0.035, 2 * S2 + 0.03);
        const m = st.mesh(boxMat);
        m.position.set(((k % 2) - 0.5) * 0.55, 0.12, (Math.floor(k / 2) - 1) * 0.55);
        pallet.add(m);
        stacks.push(m);
      }
      const tIn = tB - 7.6;
      world.gate.open(tIn - 0.4);
      const del = truckDelivery(A, g, { load: pallet, size: [1.2, 1.05, 1.7], tIn, tLift: tB - 2.4, dest: [PAL[0], 0.012, PAL[1]] });
      world.gate.close(del.tGone + 0.2);
      A.hide(pallet, T.mesh.t0);
      // two workers take crates off the stacks and set them down in a row, open side down
      const one = () => {
        const b = new BoxBatch();
        const w = 0.012;
        b.add(0, BH - w / 2, 0, 2 * S2, w, 2 * S2);
        for (const s of [-1, 1]) {
          b.add(s * (S2 - w / 2), BH / 2, 0, w, BH, 2 * S2);
          b.add(0, BH / 2, s * (S2 - w / 2), 2 * S2, BH, w);
        }
        b.add(0, 0.02, 0, 2 * S2 + 0.03, 0.04, 0.02).add(0, BH + 0.006, 0, 2 * S2 - 0.06, 0.012, 0.04).add(0, BH + 0.006, 0, 0.04, 0.012, 2 * S2 - 0.06);
        const grp = new THREE.Group();
        const shell = b.mesh(boxMat);
        shell.material = boxMat.clone();
        shell.material.side = THREE.DoubleSide;
        grp.add(shell);
        grp.add(mesh(new BoxBatch().add(0, BH - w - 0.002, 0, 2 * S2 - 2 * w, 0.004, 2 * S2 - 2 * w).build(), boxDark, { cast: false }));
        return grp;
      };
      const ground = (x) => (x > B.x1 ? 0.012 : x > B.x1 - 0.4 ? Y1 : FILL);
      const TRIP = 1.55;
      [[5.66, 5.16, 4.66], [2.16, 2.66, 3.16]].forEach((zs, k) => {
        const dir = k ? 1 : -1; // the way back passes the next place in the row, which is still free
        const home = [PAL[0] - 0.75, PAL[1] + (k ? -0.75 : 0.75)];
        const w = walker(A, { vest: k ? 'vestOrange' : 'vest', helmet: 'helmetYellow', ground });
        g.add(w.g);
        A.span(w.g, tB - 0.3, tBw);
        w.place(0, home[0], home[1], 180);
        const held = [];
        zs.forEach((z, n) => {
          const ta = tB + 1.7 + k * 0.45 + n * TRIP;
          const at = [DEMO_X - 0.62, z];
          w.drive(ta, ta + 0.62, [home, [B.x1 - 0.1, z], at], { ease: 'io' });
          w.spin(ta + 0.62, ta + 0.8, at[0], at[1], 180, 0);
          w.drive(ta + 0.98, ta + TRIP - 0.08, [at, [at[0] + 0.1, z + dir * 0.5], [B.x1 - 0.1, z + dir * 0.5], home], { ease: 'io' });
          const c = one();
          g.add(c);
          A.show(c, ta - 0.05);
          held.push({ c, ta, z });
          // the stack it came from gets lower
          const st = stacks[(k * 3 + n) % NS];
          A.tween(st.scale, 'y', ta - 0.1, ta, st.scale.y - 0.12, 'lin');
          st.scale.y -= 0.12;
        });
        stacks.forEach((st) => (st.scale.y = 1));
        const hand = new THREE.Vector3();
        A.each((t) => {
          let carrying = false;
          for (const { c, ta, z } of held) {
            if (!c.visible) continue;
            if (t < ta + 0.8) {
              // in his hands, tilted so that the open side shows
              hand.set(0.42, 0.95, 0);
              w.g.localToWorld(hand);
              c.position.copy(hand);
              c.rotation.set(0, w.g.rotation.y, -0.9);
              carrying = true;
            } else {
              const u = Math.min(1, (t - ta - 0.8) / 0.18);
              c.position.set(DEMO_X, FILL + 0.6 * (1 - u), z);
              c.rotation.set(0, 0, -0.9 * (1 - u));
              if (u < 1) carrying = true;
            }
          }
          w.arms.L = w.arms.R = carrying ? 0.85 : null;
        });
      });
      label('ארגז פלסטיק חלול', new THREE.Vector3(DEMO_X, FILL + 0.45, 5.66), tB + 2.8, tBw - 0.2);
    }

    // ---- sheet, edge forms and the two meshes -----------------------------------------------------
    const tM = T.mesh.t0;
    // the slab in plan: everything but the lift pit
    const parts = [
      [B.x0, LIFT[0], B.z0, B.z1],
      [LIFT[0], LIFT[1], B.z0, LIFT[2]],
      [LIFT[0], LIFT[1], LIFT[3], B.z1],
      [LIFT[1], B.x1, B.z0, B.z1],
    ];
    const sweep = (make, ta, tb, key = 'x1') => {
      // pieces that grow from west to east, one front crossing the building
      const W2 = B.x1 - B.x0;
      return parts.map(([x0, x1, z0, z1]) => {
        const m = make(x0, x1, z0, z1);
        m.visible = false;
        g.add(m);
        const sa = ta + ((x0 - B.x0) / W2) * (tb - ta);
        const sb = ta + ((x1 - B.x0) / W2) * (tb - ta);
        A.show(m, sa);
        A.stretch(m, sa, sb, { [key]: x1 }, 'lin');
        return m;
      });
    };
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0xa9cbe0, roughness: 0.22 });
    const sheet = sweep((x0, x1, z0, z1) => stretchBox(x0, Y1 + 0.002, z0, x0, Y1 + 0.012, z1, sheetMat, { cast: false }), tM + 0.4, tM + 2.2);
    label('יריעה', new THREE.Vector3(-6, Y1 + 0.2, -3), tM + 1.2, tM + 3.2);
    // edge forms around the slab and around the lift pit
    const ef = new BoxBatch();
    const stakes = new BoxBatch();
    const E0 = Y1 - 0.06;
    const E1 = TOP + 0.04;
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const alongX = z0 === z1;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) / 2 + nx * 0.011;
      const mz = (z0 + z1) / 2 + nz * 0.011;
      ef.add(mx, (E0 + E1) / 2, mz, alongX ? len + 0.04 : 0.022, E1 - E0, alongX ? 0.022 : len + 0.04);
      const n = Math.max(2, Math.round(len / 1.0));
      for (let k = 0; k <= n; k++) {
        const s = (k / n - 0.5) * len;
        stakes.add((x0 + x1) / 2 + (alongX ? s : 0) + nx * 0.05, (E1 - 0.3 + E1) / 2 - 0.02, (z0 + z1) / 2 + (alongX ? 0 : s) + nz * 0.05, 0.05, E1 + 0.3 - 0.0, 0.05);
      }
    };
    edge(B.x0, B.z1, B.x1, B.z1, 0, 1);
    edge(B.x0, B.z0, B.x1, B.z0, 0, -1);
    edge(B.x0, B.z0, B.x0, B.z1, -1, 0);
    edge(B.x1, B.z0, B.x1, B.z1, 1, 0);
    const lf = new BoxBatch();
    lf.span(LIFT[0], E0 + 0.07, LIFT[2], LIFT[1], E1, LIFT[2] + 0.022);
    lf.span(LIFT[0], E0 + 0.07, LIFT[3] - 0.022, LIFT[1], E1, LIFT[3]);
    lf.span(LIFT[0], E0 + 0.07, LIFT[2], LIFT[0] + 0.022, E1, LIFT[3]);
    lf.span(LIFT[1] - 0.022, E0 + 0.07, LIFT[2], LIFT[1], E1, LIFT[3]);
    const forms = new THREE.Group();
    forms.add(ef.mesh(M.formFace), stakes.mesh(M.wood), lf.mesh(M.formFace));
    forms.visible = false;
    g.add(forms);
    A.drop(forms, tM + 1.6, tM + 2.4, 1.2);
    // the meshes: bars every 20 cm both ways, a lower layer and an upper one
    const layer = (y) => {
      const out = [];
      for (let i = 0; i < BANDS; i++) {
        const b = new BoxBatch();
        const bx0 = Math.max(B.x0 + 0.06, BX0 + i * BW);
        const bx1 = Math.min(B.x1 - 0.06, BX0 + (i + 1) * BW);
        for (let x = Math.ceil((bx0 - 0.001) / 0.2) * 0.2; x < bx1; x += 0.2) {
          const inLift = x > LIFT[0] && x < LIFT[1];
          const z1 = inLift ? LIFT[2] - 0.03 : B.z1 - 0.06;
          b.add(x, y, (B.z0 + 0.06 + z1) / 2, 0.016, 0.016, z1 - B.z0 - 0.06);
        }
        for (let z = B.z0 + 0.1; z < B.z1 - 0.05; z += 0.2) {
          const cuts = z > LIFT[2] && z < LIFT[3] ? [[bx0, Math.min(bx1, LIFT[0] - 0.03)], [Math.max(bx0, LIFT[1] + 0.03), bx1]] : [[bx0, bx1]];
          for (const [p, q] of cuts) if (q - p > 0.05) b.add((p + q) / 2, y + 0.016, z, q - p, 0.016, 0.016);
        }
        const m = b.mesh(M.rebar, { cast: false });
        m.visible = false;
        g.add(m);
        out.push(m);
      }
      return out;
    };
    const lower = layer(Y1 + 0.04);
    const upper = layer(TOP - 0.06);
    A.stagger(BANDS, tM + 2.6, tM + 4.6, (i, sa, sb) => A.drop(lower[i], sa, sa + Math.min(0.7, sb - sa), 1.5), 0.5);
    A.stagger(BANDS, tM + 4.8, T.mesh.end - 1.0, (i, sa, sb) => A.drop(upper[i], sa, sa + Math.min(0.7, sb - sa), 1.5), 0.5);
    label('רשת תחתונה', new THREE.Vector3(-9.2, Y1 + 0.05, 6.6), T.mesh.end - 2.4, T.mesh.end);
    label('רשת עליונה', new THREE.Vector3(-8.2, TOP - 0.04, 6.0), T.mesh.end - 1.9, T.mesh.end);

    // ---- the pour ------------------------------------------------------------------------------------------
    const tP = T.pour.t0;
    const pump = world.pump;
    const { at: PUMP, inPath, mixer: stand } = world.pumpStand;
    const tIn = tM + 1.5;
    world.gate.open(tIn - 0.4);
    A.show(pump.g, tIn);
    pump.place(tIn - 0.01, 60, 18.6, 180);
    pump.drive(tIn, tIn + 4.6, inPath, { ease: 'io' });
    A.tween(pump.state, 'legs', tIn + 4.7, tIn + 5.7, 1);
    const tp0 = tP + 2.8;
    const tp1 = T.pour.end - 1.4;
    A.tween(pump.boom, 'on', tP - 0.6, tp0 - 0.2, 1);
    const front = { x: B.x0 };
    A.tween(front, 'x', tp0, tp1, B.x1, 'lin', B.x0);
    const tStart = tM; // from here on the hose belongs to this chapter
    A.each((t) => {
      if (t < tStart) return;
      const u = (front.x - B.x0) / (B.x1 - B.x0);
      pump.boom.target.set(Math.min(B.x1 - 0.3, front.x + 0.3), TOP + 0.45, 6.2 * Math.sin(u * Math.PI * 9));
    });
    A.tween(pump.state, 'flow', tp0 - 0.2, tp0 + 0.2, 1);
    A.tween(pump.state, 'flow', tp1, tp1 + 0.3, 0);
    const slabMat = own(M.concrete, { color: new THREE.Color(0.6, 0.61, 0.6), roughness: 0.3 });
    const wet = sweep((x0, x1, z0, z1) => stretchBox(x0, Y1 + 0.012, z0, x0, TOP, z1, slabMat, { cast: false }), tp0, tp1);
    const sb = new BoxBatch();
    for (const [x0, x1, z0, z1] of parts) sb.span(x0, Y1, z0, x1, TOP, z1);
    const slab = sb.mesh(slabMat);
    slab.visible = false;
    g.add(slab);
    const tDone = tp1 + 0.1;
    A.show(slab, tDone);
    for (const m of [...wet, ...sheet, ...lower, ...upper, ...boxes, ...pipes, ...inner, ...strips]) A.hide(m, tDone);
    // the mixer
    const mx = world.mixers[0];
    const ma = tP - 4.2;
    A.show(mx.g, ma);
    mx.place(ma - 0.01, 60, 18.6, 180);
    mx.drive(ma, ma + 2.0, [[60, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
    mx.drive(ma + 2.1, ma + 5.0, [[9, 18.5], [13.5, 17.9], [17.3, 15.6], [18.7, 12], stand], { reverse: true });
    A.tween(mx.state, 'chute', ma + 5.0, ma + 5.6, 1);
    A.tween(mx.state, 'pour', tp0 - 0.4, tp0 - 0.1, 1);
    A.tween(mx.state, 'pour', tp1, tp1 + 0.3, 0);
    A.tween(mx.state, 'chute', tp1 + 0.3, tp1 + 0.9, 0);
    mx.drive(tp1 + 1.0, tp1 + 4.4, [stand, [18.6, 11.5], [17.4, 14.6], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mx.g, tp1 + 4.4);
    // two workers draw a long straightedge over the fresh concrete
    const screed = new THREE.Group();
    const men = [person({ vest: 'vest' }), person({ vest: 'vestOrange', helmet: 'helmetYellow' })];
    men[0].position.set(0, -0.18, -1.7);
    men[1].position.set(0, -0.18, 1.7);
    for (const p of men) {
      p.rotation.y = Math.PI;
      p.pose({ armL: 0.7, armR: 0.7 });
      screed.add(p);
    }
    screed.add(mesh(new BoxBatch().add(-0.5, 0.02, 0, 0.06, 0.12, 4.2).build(), M.galv));
    screed.visible = false;
    g.add(screed);
    A.span(screed, tp0 + 0.3, tp1 + 0.5);
    A.each(() => {
      if (!screed.visible) return;
      screed.position.set(front.x - 0.5, TOP, -4.6);
      for (const p of men) p.pose({ walk: front.x * 5, armL: 0.7, armR: 0.7 });
    });
    label('סרגל', () => screed.position.clone().add(new THREE.Vector3(-0.5, 0.5, 0)), tp0 + 1.4, tp0 + 5);

    // ---- trowelling ---------------------------------------------------------------------------------------
    const tFl = T.float.t0;
    A.tween(pump.boom, 'on', tp1 + 0.5, tp1 + 3.0, 0);
    A.tween(pump.state, 'legs', tp1 + 3.0, tp1 + 3.9, 0);
    pump.drive(tp1 + 4.6, tp1 + 8.2, [PUMP, [18.8, 7], [18.5, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    pump.drive(tp1 + 8.3, tp1 + 11.5, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(pump.g, tp1 + 11.5);
    world.gate.close(tp1 + 10);
    for (const k of ['r', 'g', 'b']) A.tween(slabMat.color, k, tFl, T.done.t0 + 2, 1, 'io');
    A.tween(slabMat, 'roughness', tFl, T.done.t0 + 2, 0.7);
    const tr = walker(A, { vest: 'vest', helmet: 'helmet', ground: () => TOP });
    tr.arms = { L: 0.8, R: 0.8 };
    const trowel = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(0.5, 0.022, 6, 28);
    ringGeo.rotateX(Math.PI / 2);
    trowel.add(mesh(ringGeo, M.yellow, { pos: [0, 0.16, 0] }));
    const blades = new THREE.Group();
    const bl = new BoxBatch();
    for (let i = 0; i < 4; i++) bl.add(Math.cos((i * Math.PI) / 2) * 0.25, 0.02, -Math.sin((i * Math.PI) / 2) * 0.25, 0.44, 0.012, 0.14, (i * Math.PI) / 2);
    blades.add(bl.mesh(M.steel));
    trowel.add(blades);
    const tb = new BoxBatch();
    tb.add(0, 0.3, 0, 0.3, 0.26, 0.3);
    trowel.add(tb.mesh(M.red));
    const hb = new BoxBatch();
    hb.bar([-0.1, 0.4, 0], [-1.15, 1.0, 0], 0.035);
    hb.add(-1.15, 1.0, 0, 0.04, 0.04, 0.5);
    hb.add(0, 0.1, 0, 0.05, 0.16, 0.05);
    trowel.add(hb.mesh(M.greyDark));
    trowel.position.x = 1.45;
    tr.g.add(trowel);
    g.add(tr.g);
    const lanes = [[-8.6, -4.2], [6.5, -4.2], [6.5, -3.0], [-8.6, -3.0], [-8.6, -5.4], [6.5, -5.4]];
    A.span(tr.g, tFl - 0.4, T.done.t0 + 1.2);
    tr.place(0, lanes[0][0], lanes[0][1], 0);
    tr.drive(tFl - 0.2, T.done.t0 + 1.0, lanes, { ease: 'lin', tension: 0.05 });
    A.each((t) => {
      if (tr.g.visible) blades.rotation.y = t * 14;
    });
    label('הליקופטר', () => tr.g.localToWorld(new THREE.Vector3(1.45, 0.9, 0)), tFl + 1.2, T.float.end - 0.5);
    A.lift(forms, T.done.t0 + 0.6, T.done.t0 + 1.6, 1.6);

    world.groundSlab = { slab, mat: slabMat, risers, tail };

    // ---- the camera -------------------------------------------------------------------------------------
    cam.cut(t0 - 0.8, { az: 36, el: 25, d: 66, at: [7, 0, -1], fov: 30 });
    cam.to(t0 + 1.5, t0 + 6.5, { az: 26, el: 28, d: 52, at: [8, 0, -2] });
    cam.to(t0 + 6.7, T.fill.end - 0.6, { az: 18, el: 31, d: 44, at: [9, 0, -3] }, 'lin');
    // the first cell from close by: the bucket tips over the beam, the heap is raked, the plate goes over it
    cam.cut(tCo - 0.3, { az: 118, el: 44, d: 23, at: [9.4, -0.4, -3.8], fov: 30 });
    cam.to(tCo, tCo + 6.4, { az: 132, el: 50, d: 17, at: [8.2, -0.8, -4.0] }, 'lin');
    cam.cut(tW1, { az: 26, el: 36, d: 44, at: [6, -0.5, -2.5], fov: 30 });
    cam.to(tW1 + 0.1, tW1 + 2.6, { az: 22, el: 37, d: 42, at: [5, -0.5, -2.5] }, 'lin');
    cam.cut(tW1 + 2.8, { az: 12, el: 38, d: 42, at: [1.5, -0.5, -2.5], fov: 30 });
    cam.to(tW1 + 2.9, tW1 + 5.4, { az: 8, el: 39, d: 40, at: [0.5, -0.5, -2.5] }, 'lin');
    cam.cut(tW1 + 5.6, { az: -4, el: 38, d: 42, at: [-3, -0.5, -2.5], fov: 30 });
    cam.to(tW1 + 5.7, T.compact.end - 0.6, { az: -8, el: 40, d: 40, at: [-4, -0.5, -2.5] }, 'lin');
    // a length of pipe goes through its sleeve
    cam.cut(tPi - 0.3, { az: 164, el: 28, d: 10, at: [-6.2, -0.1, -2.5], fov: 30 });
    cam.to(tPi, tPi + 4.0, { az: 152, el: 31, d: 8.5, at: [-5.7, -0.1, -2.5] }, 'lin');
    cam.cut(tPi + 4.4, { az: -6, el: 46, d: 48, at: [0, -0.3, 1.0], fov: 30 });
    cam.to(tPi + 4.5, tPi + 7.4, { az: 2, el: 44, d: 44, at: [0, -0.3, 2.4] }, 'lin');
    cam.to(tPi + 7.6, T.pipes.end - 0.6, { az: 0, el: 38, d: 62, at: [0, 0, 9] });
    cam.cut(tE - 0.3, { az: -34, el: 24, d: 11, at: [-9.0, 0.3, 6.8], fov: 30 });
    cam.to(tE + 1.5, T.earth.end - 0.6, { az: -22, el: 30, d: 30, at: [-5, 0.3, 4] });
    // the crates come down from the truck, and two workers set them down one by one
    cam.cut(tB - 0.3, { az: 6, el: 26, d: 21, at: [12.2, 1.2, 4.8], fov: 30 });
    cam.to(tB, tB + 1.6, { az: -8, el: 31, d: 14, at: [10.4, 0.4, 4.3] });
    cam.to(tB + 1.8, tB + 6.5, { az: -16, el: 35, d: 10.5, at: [9.7, 0.1, 4.1] }, 'lin');
    cam.cut(tB + 6.9, { az: 16, el: 34, d: 48, at: [0, 0, 0], fov: 30 });
    cam.to(tB + 7.0, T.boxes.end - 0.2, { az: 4, el: 36, d: 44, at: [0, 0, 0] }, 'lin');
    cam.to(T.why.t0, T.why.t0 + 2.4, { az: -20, el: 22, d: 7.5, at: [-7.4, 0, 5.0] });
    cam.to(tM, tM + 2.2, { az: -14, el: 32, d: 42, at: [0, 0, 0] });
    cam.to(tM + 4.6, T.mesh.end - 1.6, { az: -26, el: 17, d: 6.5, at: [-8.9, 0.22, 6.2] });
    cam.cut(tP - 0.3, { az: 30, el: 22, d: 84, at: [6, 4, -1], fov: 30 });
    cam.to(tP + 2.4, T.pour.end - 0.6, { az: 16, el: 30, d: 68, at: [2, 2, 0] });
    cam.cut(tFl - 0.3, { az: 22, el: 20, d: 18, at: [-5, 0.9, -3.8], fov: 30 });
    cam.to(tFl, T.float.end - 0.6, { az: 12, el: 22, d: 20, at: [0, 0.9, -3.8] }, 'lin');
    cam.cut(T.done.t0 - 0.3, { az: -22, el: 27, d: 58, at: [0, 1, 0], fov: 30 });
    cam.to(T.done.t0, T.done.end - 0.3, { az: 4, el: 29, d: 54, at: [0, 1, 0] }, 'lin');
  },
};
