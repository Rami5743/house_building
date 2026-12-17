// Chapter 6 — the ground-floor slab: the pit is filled back and compacted,
// sewage pipes and the earthing strip are laid, hollow boxes, a sheet and two
// meshes go in, and the slab is poured and trowelled.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, stretchBox, cyl, mesh, mound } from '../world/geo.js';
import { own } from '../world/mats.js';
import { PIT, B, SLAB_HOLES } from '../world/spec.js';
import { pitState } from '../world/site.js';
import { person, walker } from '../world/people.js';

const beats = [
  ['fill', 'את הרווח שסביב היסודות ממלאים בחזרה באדמה. זה ה*מילוי החוזר*.', { hold: 2.5 }],
  ['compact', 'ממלאים שכבה אחרי שכבה, ולוחצים כל אחת במכבש, כדי שהאדמה לא תשקע בעתיד.', { hold: 1.5 }],
  ['pipes', 'לפני שסוגרים את הרצפה, מניחים מתחתיה את צינורות הביוב.', { hold: 1.5 }],
  ['earth', 'אל ברזל היסודות מרתכים פס מתכת. זו *הארקת היסוד*, שמגינה מפני התחשמלות.', { hold: 1 }],
  ['boxes', 'בין הקורות מסדרים ארגזים חלולים וקלים.', { hold: 2 }],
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

    // ---- the loader carries it to the edge of the pit ----------------------------------------
    const ld = world.loader;
    const W = [19.0, 0.6];
    const S = [18.5, -3.0];
    const D = [15.3, -4.7];
    const tLd = a + 7.0;
    A.show(ld.g, tLd);
    ld.place(tLd - 0.01, 46, 18.4, 180);
    ld.drive(tLd, tLd + 3.0, [[46, 18.4], [24, 18.2], [19.8, 16.2], [18.9, 12], [18.9, 5], W], { ease: 'io' });
    const CYC = 3.3;
    const N = 2;
    const tc0 = tLd + 3.1;
    const dumps = [];
    for (let i = 0; i < N; i++) {
      const tc = tc0 + i * CYC;
      ld.drive(tc, tc + 0.6, [W, [18.7, -1.2], S]);
      A.tween(ld.state, 'load', tc + 0.5, tc + 0.8, 1, 'lin', 0);
      A.tween(ld.state, 'tilt', tc + 0.55, tc + 0.9, 0.5);
      heapTo(tc + 0.5, tc + 0.9, 1 - (i + 1) / N + 0.001);
      ld.drive(tc + 0.9, tc + 1.5, [S, [18.8, -1.0], [19.7, 0.8]], { reverse: true });
      A.tween(ld.state, 'lift', tc + 1.0, tc + 1.9, 0.45);
      ld.drive(tc + 1.55, tc + 2.3, [[19.7, 0.8], [18.3, -2.4], [16.7, -4.3], D]);
      A.tween(ld.state, 'tilt', tc + 2.3, tc + 2.55, -0.75);
      A.tween(ld.state, 'load', tc + 2.32, tc + 2.6, 0, 'lin');
      dumps.push(tc + 2.4);
      if (i < N - 1) ld.drive(tc + 2.65, tc + CYC, [D, [17.2, -4.5], [19.2, -2.4], W], { reverse: true });
      A.tween(ld.state, 'lift', tc + 2.7, tc + 3.2, 0);
      A.tween(ld.state, 'tilt', tc + 2.7, tc + 3.2, 0.1);
    }
    A.hide(heap, tc0 + (N - 1) * CYC + 0.9);
    const tLx = tc0 + (N - 1) * CYC + 2.7;
    ld.drive(tLx, tLx + 0.8, [D, [17.5, -5.0], [19.0, -6.6]], { reverse: true });
    ld.drive(tLx + 0.9, tLx + 4.6, [[19.0, -6.6], [18.5, -2], [18.6, 6], [18.3, 11], [17.4, 14.3], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(ld.g, tLx + 4.6);
    world.gate.close(tLx + 4.4);
    label('מילוי חוזר', new THREE.Vector3(11, 0.4, -5.2), dumps[0] + 0.3, T.fill.end + 1);

    // ---- the fill rises, in three layers -------------------------------------------------------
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
    const ix = [B.x0 + 0.4, B.x1 - 0.4, B.z0 + 0.4, B.z1 - 0.4];
    const inner = [
      [ix[0], LIFT[0] - 0.1, ix[2], ix[3]],
      [LIFT[1] + 0.1, ix[1], ix[2], ix[3]],
      [LIFT[0] - 0.1, LIFT[1] + 0.1, ix[2], LIFT[2] - 0.1],
    ].map(([x0, x1, z0, z1]) => stretchBox(x0, F, z0, x1, F + 0.06, z1, innerMat, { cast: false }));
    for (const b of [...ring, ...inner]) {
      b.visible = false;
      g.add(b);
    }
    const steps = [[dumps[0] + 0.2, dumps[0] + 1.6], [tCo + 1.4, tCo + 2.9], [tCo + 5.2, tCo + 6.6]];
    steps.forEach(([sa, sb], i) => {
      const f = (i + 1) / steps.length;
      for (const b of ring) {
        if (i === 0) A.show(b, sa);
        A.stretch(b, sa, sb, { y1: F + (0.012 - F) * f }, 'io');
      }
      for (const b of inner) {
        if (i === 0) A.show(b, sa);
        A.stretch(b, sa, sb, { y1: F + (FILL - F) * f }, 'io');
      }
    });
    const tFilled = steps[2][1];
    pitState.filledAt = tFilled;

    // a plate compactor, pushed over the fill
    const cmp = walker(A, { vest: 'vestOrange', helmet: 'helmetYellow', ground: () => inner[0].s.y1 });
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
    const loop = [[-4.2, -5.6], [-1.0, -5.6], [-1.0, -4.4], [-4.2, -4.4], [-4.2, -3.2], [-1.0, -3.2], [-1.0, -2.0], [-4.2, -2.0]];
    A.span(cmp.g, dumps[0] + 1.6, tFilled + 0.6);
    cmp.place(0, loop[0][0], loop[0][1], 0);
    cmp.drive(tCo - 0.5, tFilled + 0.4, loop, { ease: 'lin', tension: 0.1 });
    A.each((t) => {
      if (cmp.g.visible) plate.position.y = Math.abs(Math.sin(t * 48)) * 0.025;
    });
    label('מהדק', () => cmp.g.position.clone().add(new THREE.Vector3(0.6, 1.5, 0)), tCo + 1.0, tCo + 4.6);

    // ---- sewage pipes ----------------------------------------------------------------------------
    const tPi = T.pipes.t0;
    const pvc = new THREE.MeshStandardMaterial({ color: 0xd2692c, roughness: 0.55 });
    const PY = FILL + 0.05;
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
    const riser = (x, z, t) => {
      const m = cyl(0.06, 1.0, pvc, { seg: 10, pos: [x, PY + 0.5, z] });
      g.add(m);
      A.drop(m, t, t + 0.4, 1.2);
      risers.push([x, z]);
    };
    const SH = -2.45;
    for (const s of [-1, 1]) {
      run(s * 8.5, SH, s * 3.8, SH, tPi + 0.4, tPi + 2.0);
      run(s * 3.8, SH, s * 3.8, 8.7, tPi + 1.8, tPi + 4.2);
      for (const [x, t] of [[8.5, 0.6], [6.2, 1.1], [3.8, 1.7]]) riser(s * x, SH, tPi + t);
      // an inspection chamber outside the building
      const ch = mesh(new BoxBatch().add(s * 3.8, -0.42, 9.0 - 0.75, 0.9, 0.96, 0.9).build(), M.concrete);
      const lid = cyl(0.3, 0.03, M.greyDark, { seg: 18, pos: [s * 3.8, 0.07, 8.25] });
      g.add(ch, lid);
      A.drop(ch, tPi + 3.6, tPi + 4.2, 1.5);
      A.show(lid, tPi + 4.3);
    }
    label('צינור ביוב', new THREE.Vector3(-6.2, PY + 0.15, SH + 0.2), tPi + 1.6, T.pipes.end);
    label('תא ביקורת', new THREE.Vector3(3.8, 0.25, 8.25), tPi + 4.4, T.pipes.end);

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

    // ---- hollow boxes ---------------------------------------------------------------------------------
    const tB = T.boxes.t0;
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xe6dfcd, roughness: 0.9 });
    const P = 0.5;
    const S2 = 0.235;
    const boxBands = [];
    for (let i = 0; i < BANDS; i++) boxBands.push(new BoxBatch());
    for (let x = ix[0] + P / 2 + 0.01; x < ix[1] - P / 2; x += P) {
      for (let z = ix[2] + P / 2 + 0.01; z < ix[3] - P / 2; z += P) {
        const pts = [[0, 0], [-S2, -S2], [S2, -S2], [S2, S2], [-S2, S2]];
        if (pts.some(([ux, uz]) => plan.inside(x + ux * 1.06, z + uz * 1.06))) continue;
        if (x > LIFT[0] - 0.3 && x < LIFT[1] + 0.3 && z > LIFT[2] - 0.3) continue;
        if (risers.some(([rx, rz]) => Math.abs(rx - x) < S2 + 0.08 && Math.abs(rz - z) < S2 + 0.08)) continue;
        boxBands[band(x)].add(x, 0.15 - 0.004, z, 2 * S2, 0.3 - 0.008, 2 * S2);
      }
    }
    const boxes = boxBands.map((b) => {
      const m = b.mesh(boxMat);
      m.position.y = FILL;
      m.visible = false;
      g.add(m);
      return m;
    });
    A.stagger(BANDS, tB + 0.5, T.boxes.end - 0.8, (i, sa, sb) => A.drop(boxes[i], sa, sa + Math.min(0.9, sb - sa), 1.8), 0.5);
    label('ארגזים', new THREE.Vector3(-7.4, Y1 + 0.3, 4.3), tB + 2.4, T.why.end - 0.6);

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
    pump.drive(tp1 + 4.6, tp1 + 8.2, [PUMP, [18.8, 7], [19.5, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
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
    cam.cut(tCo - 0.3, { az: 26, el: 24, d: 15, at: [-2.6, -0.3, -3.8], fov: 30 });
    cam.to(tCo, tCo + 4.6, { az: 14, el: 26, d: 14, at: [-2.6, -0.2, -3.8] }, 'lin');
    cam.cut(tCo + 5.0, { az: -14, el: 36, d: 62, at: [0, -0.5, 0], fov: 30 });
    cam.to(tCo + 5.1, T.compact.end - 0.2, { az: -8, el: 38, d: 58, at: [0, -0.5, 0] }, 'lin');
    cam.to(tPi, tPi + 2.2, { az: -4, el: 46, d: 44, at: [0, -0.3, 1.6] });
    cam.to(tPi + 2.4, T.pipes.end - 0.6, { az: 4, el: 44, d: 42, at: [0, -0.3, 2.4] }, 'lin');
    cam.cut(tE - 0.3, { az: -34, el: 24, d: 11, at: [-9.0, 0.3, 6.8], fov: 30 });
    cam.to(tE + 1.5, T.earth.end - 0.6, { az: -22, el: 30, d: 30, at: [-5, 0.3, 4] });
    cam.cut(tB - 0.3, { az: 16, el: 34, d: 48, at: [0, 0, 0], fov: 30 });
    cam.to(tB, T.boxes.end - 0.2, { az: 4, el: 36, d: 44, at: [0, 0, 0] }, 'lin');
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
