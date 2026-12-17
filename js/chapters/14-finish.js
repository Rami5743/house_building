// Chapter 14 — the lot around the building, and moving in: the site is
// cleared, paths and parking are paved, a bin room, mailboxes and a low fence
// are built, the garden is planted, the building is inspected, and in the
// evening the lights come on.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, stretchBox, cyl, mound } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B, LOT, GATE, CORE, floorY } from '../world/spec.js';
import { tile } from '../world/structure.js';
import { openings } from '../world/plan.js';
import { tree, car } from '../world/env.js';
import { person, walker } from '../world/people.js';
import { Mover, run } from '../world/mover.js';
import { truckDelivery, carry } from '../world/logistics.js';
import { craneTruck, dumpTruck } from '../world/vehicles.js';

const beats = [
  ['clear', 'העבודה במגרש נגמרה. מוציאים את הגדר, את המשרד ואת הציוד שנשאר.', { hold: 15.4 }],
  ['pave', 'את החניה ואת השביל מרצפים ב*אבנים משתלבות*: אבני ריצוף שננעלות זו בזו.', { hold: 2.8 }],
  ['sand', 'קודם מפזרים שכבת חול, ומיישרים אותה בסרגל ארוך.', { hold: 6.8 }],
  ['lay', 'על החול מניחים את האבנים, אבן צמודה לאבן, שורה אחרי שורה.', { hold: 2.4 }],
  ['press', 'בסוף מטאטאים חול דק אל הרווחים, ומכבש קטן מהדק את הכול.', { hold: 4.6 }],
  ['extras', 'בונים חדר אשפה, תולים תיבות דואר, ומקיפים את המגרש בגדר נמוכה עם שער.', { hold: 7.2 }],
  ['soil', 'משאית מביאה *אדמת גן*: אדמה טובה לצמחים. מפזרים אותה סביב הבניין.', { hold: 6.6 }],
  ['lawn', 'על האדמה פורשים דשא מוכן, שמגיע בגלילים כמו שטיח.', { hold: 7.8 }],
  ['plants', 'ובסוף שותלים שיחים ועצים.', { hold: 5.2 }],
  ['check', 'לפני שנכנסים, בודקים הכול: את השלד, החשמל, המים, המעלית וכיבוי האש.', { hold: 1.5 }],
  ['permit', 'רק אז העירייה נותנת *אישור אכלוס*: רשות לגור בבניין.', { hold: 2 }],
  // from here on the picture speaks alone
  ['evening', '', { hold: 9.8 }],
  ['recap', '', { hold: 4 }],
  ['end', '', { hold: 7 }],
];

export default {
  id: 'finish',
  number: 14,
  title: 'פיתוח ואכלוס',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const g = new THREE.Group();
    g.name = 'finish';
    scene.add(g);
    const put = (o, parent = g) => {
      o.visible = false;
      parent.add(o);
      return o;
    };
    const rnd = (() => {
      let s = 4711;
      return () => ((s = (s * 16807) % 2147483647) / 2147483647);
    })();

    // ---- the site is cleared -----------------------------------------------------------------------
    // The fence: two workers take the first sheet off its posts and carry it to a truck at the kerb.
    // After that the sheets come off fast, all round the lot. The office leaves the way it came:
    // a crane truck lifts it onto its deck and drives away.
    const tC = T.clear.t0;
    const setup = scene.getObjectByName('setup');
    const walk = (x, z) => (z > LOT.z1 ? 0.14 : 0);
    {
      const FH = 2.0;
      const PW = 2.0;                    // the width of one sheet
      const runs = world.fenceRuns;
      const [fxA, fzA] = runs[0].b;      // the west corner of the front
      const cx = fxA + PW / 2;
      const ZW = fzA + 0.5;              // where the two stand
      // the truck for the sheets, at the kerb
      const PX = -12.4;
      const pT = craneTruck(A, { paint: 'blue' });
      put(pT.g);
      pT.place(0, 70, 18.6, 180);
      const tPin = tC - 2.6;
      const tR0 = tC + 6.3;              // from here the fence comes down fast
      const tRa = tR0 + 2.4;             // the front is down
      const tRb = tR0 + 4.9;             // all of it is down
      const tPout = tRb + 0.3;
      A.span(pT.g, tPin, tPout + 3.4);
      pT.drive(tPin, tC + 1.2, [[70, 18.6], [25, 18.6], [0, 18.3], [PX, 18.0]], { ease: 'out' });
      pT.drive(tPout, tPout + 3.4, [[PX, 18.0], [-30, 18.4], [-90, 18.6]], { ease: 'in' });
      // the first sheet
      const sheet = new THREE.Group();
      sheet.add(mesh(new BoxBatch().add(0, 0, 0, PW, FH - 0.05, 0.05).build(), M.fence));
      sheet.add(mesh(new BoxBatch().add(0, FH / 2 - 0.175, 0, PW, 0.34, 0.062).build(), M.fenceBlue));
      put(sheet);
      const Y0 = 0.05 + (FH - 0.05) / 2;
      const tU0 = tC + 0.5;              // they undo the bolts
      const tW0 = tC + 2.0;              // the sheet is off
      const tW1 = tW0 + 0.5;             // they walk
      const tW2 = tW1 + 2.9;             // at the truck
      const tW3 = tW2 + 0.8;             // the sheet lies on the deck
      A.span(sheet, tW0, tPout + 3.4);
      for (const box of runs[0].boxes) A.stretch(box, tW0, tW0 + 0.02, { x0: fxA + PW }, 'lin');
      const f1 = walker(A, { ground: walk });
      const f2 = walker(A, { vest: 'blue', ground: walk });
      for (const w of [f1, f2]) {
        put(w.g);
        A.span(w.g, tC - 0.3, tPout);
      }
      const HALF = PW / 2 + 0.15;
      f1.place(0, cx + HALF, ZW, 90);
      f2.place(0, cx - HALF, ZW, 90);
      const DX = PX + 1.5;               // where the sheet lies on the deck
      const route = new THREE.CatmullRomCurve3(
        [[cx - HALF, ZW], [cx, ZW], [cx + HALF, ZW], [-12.3, 13.9], [-11.6, 15.3], [DX - 0.4, 16.0], [DX + HALF, 16.0]].map(([x, z]) => V(x, 0, z)),
        false, 'catmullrom', 0.5);
      const LEN = route.getLength();
      const dU = HALF / LEN;
      const pa = V(0, 0, 0);
      const pb = V(0, 0, 0);
      const CY = Y0 + 0.14 + 0.12;       // carried just clear of the sidewalk
      const onDeck = V(DX, 1.3, 18.0 - 0.15);
      // the stack that grows on the deck
      const stack = new THREE.Group();
      stack.add(mesh(new BoxBatch().add(0, 0.5, 0, PW + 0.04, 1.0, FH - 0.03).build(), M.fence));
      stack.position.set(-(DX - PX), 1.33, -0.15);
      stack.scale.y = 0.55;
      stack.visible = false;
      pT.g.add(stack);
      A.grow(stack, tR0 + 0.2, tRb, 'y', 'lin');
      A.each((t) => {
        if (t < tC - 0.3 || t > tPout + 3.4) return;
        if (t < tW0) {
          const k = t > tU0 ? 1 : 0;
          f1.g.pose({ armL: 1.5 + 0.25 * Math.sin(t * 9) * k, armR: 1.5 - 0.25 * Math.sin(t * 9) * k });
          f2.g.pose({ armL: 1.5 - 0.25 * Math.sin(t * 9 + 1) * k, armR: 1.5 + 0.25 * Math.sin(t * 9 + 1) * k });
          return;
        }
        if (t < tW3) {
          // on the way: the two walk one behind the other, the sheet upright between them
          const u = dU + (1 - 2 * dU) * Math.min(1, Math.max(0, (t - tW1) / (tW2 - tW1)));
          const e = u * u * (3 - 2 * u) * 0 + u; // even pace
          route.getPointAt(Math.min(1, e + dU), pa);
          route.getPointAt(Math.max(0, e - dU), pb);
          const yaw = Math.atan2(-(pa.z - pb.z), pa.x - pb.x);
          const k0 = Math.min(1, (t - tW0) / (tW1 - tW0));
          sheet.position.set((pa.x + pb.x) / 2, Y0 + (CY - Y0) * k0, fzA + ((pa.z + pb.z) / 2 - fzA) * k0);
          sheet.rotation.set(0, yaw, 0);
          const k2 = Math.min(1, Math.max(0, (t - tW2) / (tW3 - tW2)));
          const q2 = k2 * k2 * (3 - 2 * k2);
          if (k2 > 0) {
            // ...and over onto the deck
            sheet.position.lerp(onDeck, q2);
            sheet.rotation.set((Math.PI / 2) * q2, 0, 0);
          }
          const face = (w, p, k) => {
            w.g.position.set(p.x, walk(p.x, p.z), p.z);
            const turn = t < tW1 ? Math.PI / 2 + (yaw - Math.PI / 2) * k0 : yaw + (-Math.PI / 2 - yaw) * q2;
            w.g.rotation.y = turn;
            w.g.pose({ walk: t >= tW1 && t < tW2 ? (t - tW1) * 5 + k : 0, armL: 0.9 + 0.5 * q2, armR: 0.9 + 0.5 * q2 });
          };
          face(f1, pa, 0);
          face(f2, pb, 1.5);
          return;
        }
        sheet.visible = false; // it rides on the truck, under the stack
        for (const w of [f1, f2]) {
          const end = w === f1 ? pa : pb;
          route.getPointAt(w === f1 ? 1 : 1 - 2 * dU, end);
          w.g.position.set(end.x, 0.14, end.z);
          w.g.rotation.y = -Math.PI / 2;
          w.g.pose({ walk: 0 });
        }
      });
      // the first sheet stays on the deck as the bottom of the stack
      const first = mesh(new BoxBatch().add(0, 0.03, 0, PW, 0.05, FH - 0.05).build(), M.fence);
      first.position.set(-(DX - PX), 1.27, -0.15);
      first.visible = false;
      pT.g.add(first);
      A.show(first, tW3);
      // the rest, fast: one front runs east along the street, the other round the back
      const down = (r, t0, t1, fromB) => {
        const [a, b] = fromB ? [r.b, r.a] : [r.a, r.b];
        const to = r.alongX ? (b[0] > a[0] ? { x0: b[0] } : { x1: b[0] }) : b[1] > a[1] ? { z0: b[1] } : { z1: b[1] };
        for (const box of r.boxes) {
          A.stretch(box, t0, t1, to, 'lin');
          A.hide(box, t1);
        }
        for (const [post, f] of r.posts) {
          const tp = t0 + (fromB ? 1 - f : f) * (t1 - t0);
          A.shrink(post, tp + 0.05, tp + 0.3);
        }
      };
      down(runs[0], tR0, tRa, true);
      const rest = runs.slice(1);
      const total = rest.reduce((s, r) => s + Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), 0);
      let acc = 0;
      for (const r of rest) {
        const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
        down(r, tR0 + (acc / total) * (tRb - tR0), tR0 + ((acc + len) / total) * (tRb - tR0), false);
        acc += len;
      }
      A.unpop(world.sign, tR0 + 1.4, 0.3);
      const [gateL, gateR, gatePosts] = world.gate.parts;
      A.unpop(gateL, tRa - 0.2, 0.3);
      A.unpop(gateR, tRb - 0.3, 0.3);
      A.shrink(gatePosts, tRb, tRb + 0.3);
      label('גדר הפח', V(cx, 2.3, fzA), tC + 0.4, tW0);

      // the office
      const tOin = tC + 5.2;
      const oPark = [17.9, 7.2];
      const oT = craneTruck(A, { paint: 'white' });
      put(oT.g);
      put(oT.world);
      world.gate.open(tC + 1.6);
      oT.place(0, 75, 18.6, 180);
      oT.drive(tOin, tOin + 3.4, [[75, 18.6], [40, 18.6], [26, 18.4], [19.8, 16.6], [17.9, 12.5], oPark], { ease: 'out' });
      const tLg = tOin + 3.4;            // the legs go out
      const tL = tLg + 1.2;              // the office leaves the ground
      const tOn = tL + 4.0;              // it stands on the deck
      const tOout = tOn + 1.6;
      const tOgone = tOout + 6.6;
      for (const o of [oT.g, oT.world]) A.span(o, tOin, tOgone);
      oT.drive(tOout, tOout + 3.2, [oPark, [17.9, 12.5], [19.8, 16.6], [27, 18.6]], { reverse: true });
      oT.drive(tOout + 3.4, tOgone, [[27, 18.6], [0, 18.6], [-70, 18.6]], { ease: 'in' });
      A.tween(oT.crane, 'legs', tLg, tLg + 0.7, 1, 'io', 0);
      A.tween(oT.crane, 'on', tLg + 0.1, tL - 0.1, 1, 'io', 0);
      A.tween(oT.crane, 'on', tOn + 0.1, tOn + 1.1, 0);
      A.tween(oT.crane, 'legs', tOn + 0.9, tOn + 1.5, 0);
      const office = world.office;
      const dest = world.officeDest;
      const deck = V(-1.55, 1.27, 0);
      const at = V(oPark[0], deck.y, oPark[1] - deck.x); // on the deck of the parked truck
      const op = { x: dest.x, y: dest.y, z: dest.z, k: 1 }; // k: 1 on the ground or the hook, 0 on the deck
      A.set(op, 'k', tOn, 0);
      A.tween(op, 'y', tL, tL + 1.1, 2.6, 'io', dest.y);
      A.tween(op, 'x', tL + 0.9, tL + 3.0, at.x, 'io', dest.x);
      A.tween(op, 'z', tL + 0.9, tL + 3.0, at.z, 'io', dest.z);
      A.tween(op, 'y', tL + 2.8, tOn, at.y, 'io');
      A.unpop(world.officeFeet, tL + 1.6, 0.3);
      A.hide(office, tOgone);
      const v = V(0, 0, 0);
      A.each((t) => {
        if (t < tOin || t > tOgone) return;
        if (t >= tL) {
          if (op.k > 0.5) office.position.set(op.x, op.y, op.z);
          else {
            oT.g.updateMatrixWorld(true);
            v.copy(deck);
            oT.g.localToWorld(v);
            office.position.copy(v);
            office.rotation.y = oT.g.rotation.y + Math.PI;
          }
        }
        oT.crane.target.set(office.position.x, office.position.y + 2.6, office.position.z);
      });
      label('המשרד', () => office.position.clone().setY(office.position.y + 2.8), tL + 0.2, tOn + 0.6);
      // what is left goes last
      A.unpop(world.bucket, tOn + 0.4, 0.4);
      A.shrink(world.crane.parts.pad, tOn + 0.8, tOn + 1.6, 'y');
      // (the office is one of the group's children, and it is still on its way out)
      for (const c of setup.children) if (c !== office && c !== world.fence) A.shrink(c, tOout + 2.6, tOout + 3.8, 'y', 'io');
      A.hide(setup, tOgone);
      world.clearT = { tR0, tOin, tL, tOn, tOout, tOgone };
    }

    // ---- the plan of the lot -----------------------------------------------------------------------
    const PV = 0.11;                     // the top of the paving
    const PARK = [GATE.x0, LOT.x1, LOT.z0, LOT.z1];
    const LAND = [1.2, 5.0, B.z1 + 0.04, 8.4]; // the landing in front of the door
    const STEPS = [[8.4, 8.7, 0.2], [8.7, 9.0, 0.1]];
    const PATH = [2.2, 5.0, 9.0, LOT.z1];
    const LINK = [5.0, GATE.x0, 9.4, 10.8]; // from the path to the parking
    const BIN = [10.6, 13.4, 10.9, 12.9];
    const FZ = LOT.z1 - 0.1;             // the line of the low fence, in front

    // ---- paving ----------------------------------------------------------------------------------------
    // A truck brings a pallet of stones and a big bag of sand. In one corner the work is shown from
    // close by: sand is spread and levelled, stones are laid one by one, fine sand is swept into the
    // joints and a plate compactor passes. After that the whole parking is paved fast.
    const tPv = T.pave.t0;
    const tSd = T.sand.t0;
    const tLy = T.lay.t0;
    const tPr = T.press.t0;
    const tF = tPr + 5.2;                // from here the rest is paved fast
    const GY = 0.07;                     // the top of the gravel
    const SY = 0.085;                    // the top of the sand bed
    const yardY = (x, z) => (z > LOT.z1 ? 0.14 : GY);
    const stoneMat = own(M.white, { color: new THREE.Color(0xb3b5b6), roughness: 0.95, metalness: 0 });
    const NX = 14;                       // stones in a row, 20 cm by 10 cm
    const NR = 12;                       // rows
    const PX0 = 21.0;
    const rowZ = (r) => PARK[3] - 0.05 - 0.1 * r;
    const ZN = PARK[3] - 0.1 * NR;       // the north edge of the patch

    // the load of the truck: a pallet of stones and a big bag of sand
    const decoy = new THREE.Group();
    {
      const pal = new BoxBatch();
      for (const z of [-0.4, 0, 0.4]) pal.add(-0.65, 0.05, z, 1.0, 0.1, 0.12);
      pal.add(-0.65, 0.12, 0, 1.0, 0.03, 1.0);
      decoy.add(pal.mesh(M.wood));
      const st = new BoxBatch();
      for (let l = 0; l < 7; l++) for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) st.add(-0.65 - 0.33 + i * 0.22, 0.16 + l * 0.085, -0.4 + j * 0.1, 0.2, 0.08, 0.09);
      decoy.add(st.mesh(stoneMat));
      const band = new BoxBatch();
      for (const z of [-0.25, 0.25]) band.add(-0.65, 0.445, z, 0.92, 0.62, 0.03);
      decoy.add(band.mesh(M.black, { cast: false }));
      const bag = new BoxBatch().add(0.7, 0.45, 0, 0.9, 0.9, 0.9);
      decoy.add(bag.mesh(M.white));
      decoy.add(mesh(new BoxBatch().add(0.7, 0.9, 0, 0.8, 0.03, 0.8).build(), M.sand, { cast: false }));
      const loops = new BoxBatch();
      for (const ux of [-1, 1]) for (const uz of [-1, 1]) loops.bar([0.7 + ux * 0.43, 0.85, uz * 0.43], [0.7 + ux * 0.36, 1.12, uz * 0.36], 0.03);
      decoy.add(loops.mesh(M.white));
    }
    decoy.visible = false;
    const DEST = [21.2, GY, 7.4];
    const dl = truckDelivery(A, g, { load: decoy, size: [2.3, 0.95, 1.05], tIn: tPv - 3.2, tLift: tPv + 2.6, dest: DEST, park: [17.2, 4.2] });
    A.hide(decoy, tF + 0.7);
    label('אבנים משתלבות', V(DEST[0] - 0.65, 1.0, DEST[2]), dl.tDown + 0.1, T.pave.end - 0.2);
    label('חול', V(DEST[0] + 0.7, 1.75, DEST[2]), dl.tDown + 0.5, tSd + 0.8);

    // the corner that is shown from close by
    const demo = new THREE.Group();
    put(demo);
    A.span(demo, tPv - 3.2, tF - 0.05);
    // the sand: a barrow brings it from the bag, and a long straightedge levels it
    const barrow = new THREE.Group();
    {
      const b = new BoxBatch();
      b.add(0.85, 0.47, 0, 0.75, 0.24, 0.55);
      for (const z of [-0.2, 0.2]) b.add(0.55, 0.17, z, 0.04, 0.34, 0.04);
      for (const z of [-0.24, 0.24]) b.bar([0.5, 0.42, z], [0, 0.62, z], 0.03);
      for (const z of [-0.07, 0.07]) b.bar([1.15, 0.36, z], [1.32, 0.19, z], 0.03);
      barrow.add(b.mesh(M.green));
      barrow.add(cyl(0.19, 0.08, M.black, { axis: 'z', pos: [1.32, 0.19, 0] }));
    }
    const inBarrow = mesh(new BoxBatch().add(0.85, 0.61, 0, 0.66, 0.08, 0.46).build(), M.sand);
    barrow.add(inBarrow);
    demo.add(barrow);
    const wA = walker(A, { ground: yardY });
    put(wA.g);
    const wB = walker(A, { vest: 'blue', ground: yardY });
    put(wB.g);
    // both come in from the street while the truck unloads
    wA.place(0, 19.6, 16.2, 90);
    A.span(wA.g, tPv + 6.6, tF - 0.05);
    wA.drive(tPv + 6.6, tPv + 9.3, [[19.6, 16.2], [19.4, 13], [19.9, 10.4], [20.3, 9.2]]);
    wB.place(0, 20.6, 16.6, 90);
    A.span(wB.g, tPv + 7.0, tF - 0.05);
    wB.drive(tPv + 7.0, tPv + 9.6, [[20.6, 16.6], [20.2, 13], [20.45, 10], [20.55, 8.6]]);
    // the barrow: from beside the bag to the edge of the patch
    const P1 = [[20.3, 9.2], [19.3, 10.0], [18.5, 11.3], [18.3, 12.0], [18.5, 12.25]];
    const ry0 = Math.atan2(-(P1[1][1] - P1[0][1]), P1[1][0] - P1[0][0]);
    barrow.position.set(P1[0][0] + 0.32 * Math.cos(ry0), GY, P1[0][1] - 0.32 * Math.sin(ry0));
    barrow.rotation.y = ry0;
    const tB0 = tSd + 2.0; // once the truck has backed out
    const tB1 = tSd + 3.8;
    wA.drive(tB0, tB1, P1);
    // ...and back to the bag, out of the way
    const tRb0 = tB1 + 0.6;
    const tRb1 = tB1 + 2.3;
    const BACK = [21.0, 8.7];
    carry(A, wA, barrow, tB0, tB1, { pos: [18.5 + 0.32, GY, 12.25], ry: 0 }, { ahead: 0.32, up: 0, arms: 0.3, until: tRb0 });
    wA.drive(tRb0, tRb1, [[18.5, 12.25], [18.3, 11.4], [19.2, 9.7], [20.3, 8.85], BACK]);
    const heap = mound(0.75, 0.3, 0.6, M.sand, 7);
    heap.position.set(21.4, GY, 12.3);
    heap.visible = false;
    demo.add(heap);
    A.hide(inBarrow, tB1 + 0.25);
    A.pop(heap, tB1 + 0.2, 0.45);
    // the straightedge: he pulls it towards himself, walking backwards, and the sand behind it is flat
    const tSc0 = tSd + 7.6;
    const tSc1 = tSd + 10.4;
    const BX = PX0 + NX * 0.1;        // the middle of the patch
    const ZA0 = PARK[3] - 0.78;
    const ZA1 = ZN - 0.4 - 0.75;
    wA.drive(tRb1 + 0.2, tSc0 - 0.3, [BACK, [21.8, 9.5], [BX, 10.6], [BX, ZA0]]);
    wA.drive(tSc0, tSc1, [[BX, ZA0], [BX, ZA1]], { reverse: true, ease: 'lin' });
    wA.drive(tSc1 + 0.3, tSc1 + 1.6, [[BX, ZA1], [23.2, 10.0], [23.3, 9.3]]);
    const sand = stretchBox(PX0 - 0.2, GY, PARK[3] - 0.03, PARK[1], SY, PARK[3], M.sand, { cast: false });
    demo.add(sand);
    A.show(sand, tSc0);
    A.stretch(sand, tSc0, tSc1, { z0: ZN - 0.4 }, 'lin');
    A.shrink(heap, tSc0 + 0.2, tSc0 + 1.7, 'y', 'lin');
    const board = mesh(new BoxBatch().add(0, 0.06, 0, NX * 0.2 + 0.3, 0.12, 0.05).build(), M.galv);
    board.position.set(BX, SY - 0.01, PARK[3] - 0.03);
    demo.add(board);
    label('סרגל', () => board.position.clone().add(V(1.2, 0.25, 0)), tSc0 + 0.3, tSc1);

    // the stones: he carries a stack from the pallet, kneels on the sidewalk and lays the first row
    const stack = new THREE.Group();
    {
      const b = new BoxBatch();
      for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) b.add(0, 0.045 + l * 0.085, -0.05 + i * 0.1, 0.2, 0.08, 0.09);
      stack.add(b.mesh(stoneMat));
    }
    stack.position.set(DEST[0] - 0.65, 0.78, DEST[2] + 0.6);
    stack.visible = false;
    demo.add(stack);
    const tC0 = tSd + 5.6;
    const tC1 = tSd + 9.2;
    const KX0 = PX0 + 0.15;
    const KX1 = PX0 + NX * 0.2 - 0.15;
    const KZ = PARK[3] + 0.45;
    A.show(stack, tC0);
    wB.drive(tC0, tC1, [[20.55, 8.6], [19.0, 9.0], [17.4, 10.8], [17.4, 13.0], [18.8, 13.6], [20.4, KZ], [KX0, KZ]]);
    carry(A, wB, stack, tC0, tC1, { pos: [KX0 - 0.1, 0.14, KZ + 0.5], ry: 0 }, { ahead: 0.42, up: 0.95, arms: 1.1 });
    const tL0 = tLy + 0.5;
    const DL = 0.3;                      // a stone every 0.3 s
    const tL1 = tL0 + NX * DL;
    const tR0 = tL1 + 0.3;
    const DR = 0.2;                      // then a row every 0.2 s
    const tR1 = tR0 + (NR - 1) * DR;
    wB.drive(tL0, tL1, [[KX0, KZ], [KX1, KZ]], { ease: 'lin' });
    wB.drive(tR0, tR1, [[KX1, KZ], [BX + 0.6, KZ - 0.1], [BX, PARK[3] - 0.1]], { ease: 'lin' });
    wB.drive(tPr + 1.0, tPr + 3.6, [[BX, PARK[3] - 0.1], [BX + 0.2, 13.6], [23.6, 14.5], [26.5, 15]]);
    const kn = { k: 0 };
    A.tween(kn, 'k', tC1 + 0.3, tC1 + 0.9, 1, 'io', 0);
    A.tween(kn, 'k', tPr + 0.3, tPr + 0.9, 0);
    const stoneGeo = new BoxBatch().add(0, 0, 0, 0.19, 0.025, 0.09).build();
    const first = [];
    for (let i = 0; i < NX; i++) {
      const m = mesh(stoneGeo, stoneMat);
      m.visible = false;
      demo.add(m);
      A.show(m, tL0 + i * DL);
      first.push(m);
    }
    for (let r = 1; r < NR; r++) {
      const b = new BoxBatch();
      const off = r % 2 ? 0.1 : 0;
      if (off) {
        b.add(0.045, 0, 0, 0.09, 0.025, 0.09);
        b.add(NX * 0.2 - 0.045, 0, 0, 0.09, 0.025, 0.09);
      }
      for (let i = 0; i < NX - (off ? 1 : 0); i++) b.add(off + 0.1 + i * 0.2, 0, 0, 0.19, 0.025, 0.09);
      const m = b.mesh(stoneMat);
      m.position.set(PX0, SY + 0.0125, rowZ(r));
      m.visible = false;
      demo.add(m);
      A.show(m, tR0 + (r - 1) * DR);
      A.drop(m, tR0 + (r - 1) * DR, tR0 + (r - 1) * DR + 0.2, 0.12);
    }
    label('אבן', () => first[Math.min(NX - 1, 3)].position.clone().add(V(0, 0.2, 0)), tL0 + 1.2, tL0 + 3.4);
    // fine sand on the stones, a broom, and the compactor
    const filmMat = own(M.sand, { transparent: true, opacity: 0 });
    const film = mesh(new BoxBatch().span(PX0, PV, ZN, PX0 + NX * 0.2, PV + 0.004, PARK[3]).build(), filmMat, { cast: false });
    demo.add(film);
    A.fade(filmMat, tPr + 0.3, tPr + 0.8, 0.85, 0, [film]);
    A.fade(filmMat, tPr + 1.2, tPr + 3.2, 0, undefined, [film]);
    const broom = mesh(new BoxBatch().bar([0.28, 1.05, 0], [0.95, 0.06, 0], 0.03).add(0.95, 0.05, 0, 0.1, 0.1, 0.45).build(), M.wood);
    broom.visible = false;
    wA.g.add(broom);
    A.span(broom, tPr + 0.3, tPr + 3.3);
    wA.drive(tPr - 1.6, tPr + 0.2, [[23.3, 9.3], [22.2, 10.6], [21.0, 11.5], [21.1, 12.4]]);
    wA.drive(tPr + 0.4, tPr + 3.2, [[21.1, 12.4], [23.5, 12.5], [23.6, 12.1], [21.4, 12.0]], { ease: 'lin' });
    wA.drive(tPr + 3.3, tPr + 4.6, [[21.4, 12.0], [20.6, 11.4], [20.5, 9.6]]);
    A.each((t) => {
      if (t < tPv - 3.2 || t > tF) return;
      // the barrow goes back with him
      if (t >= tRb0) {
        const q = wA.g;
        const k = Math.min(1, (t - tRb0) / 0.3);
        if (t <= tRb1) {
          barrow.position.set(q.position.x + Math.cos(q.rotation.y) * 0.32, GY, q.position.z - Math.sin(q.rotation.y) * 0.32);
          barrow.rotation.y = q.rotation.y;
          if (k < 1) barrow.position.lerpVectors(V(18.5 + 0.32, GY, 12.25), barrow.position.clone(), k);
          q.pose({ armL: 0.3, armR: 0.3 });
        } else {
          barrow.position.set(BACK[0] + 0.32, GY, BACK[1]);
          barrow.rotation.y = 0;
        }
      }
      // the straightedge follows the man who pulls it
      if (t >= tSc0) board.position.z = Math.min(PARK[3] - 0.03, wA.g.position.z + 0.75);
      else board.position.z = PARK[3] - 0.03;
      if (t >= tSc0 - 0.3 && t <= tSc1 + 0.4) wA.g.pose({ armL: 0.75, armR: 0.75 });
      if (t >= tPr + 0.3 && t <= tPr + 3.3) wA.g.pose({ armL: 0.9 + 0.25 * Math.sin(t * 7), armR: 0.6 + 0.25 * Math.sin(t * 7) });
      // the man who lays: on his knees, facing the stones
      if (kn.k > 0) {
        const p = wB.g.position;
        wB.g.rotation.y = Math.PI / 2;
        const reach = t >= tL0 && t <= tR1 ? 0.25 * Math.sin((t - tL0) * (Math.PI * 2) / DL) : 0;
        wB.g.pose({ walk: 0, kneel: kn.k, ground: p.z > LOT.z1 ? 0.14 : PV, armL: 0.9 + reach, armR: 0.9 - reach });
      }
      // every stone of the first row goes from his hands to its place
      for (let i = 0; i < NX; i++) {
        const k = Math.min(1, Math.max(0, (t - (tL0 + i * DL)) / (DL * 0.85)));
        const e = k * k * (3 - 2 * k);
        const x = PX0 + 0.1 + i * 0.2;
        first[i].position.set(x, SY + 0.0125 + (1 - e) * 0.42, rowZ(0) + (1 - e) * 0.32);
      }
    });

    // ---- the rest, fast: sand ahead, the stones after it, and the compactor over them
    const sandAll = stretchBox(PARK[0], GY, ZN - 0.4, PARK[1], SY, PARK[3], M.sand, { cast: false });
    put(sandAll);
    A.show(sandAll, tF - 0.05);
    A.stretch(sandAll, tF + 0.2, tF + 3.8, { z0: PARK[2] }, 'lin');
    const parking = stretchBox(PARK[0], SY, ZN, PARK[1], PV, PARK[3], M.pavers, { cast: false });
    put(parking);
    A.show(parking, tF - 0.05);
    A.stretch(parking, tF + 0.6, tF + 4.6, { z0: PARK[2] }, 'lin');
    const path = stretchBox(PATH[0], 0, PATH[3], PATH[1], PV, PATH[3], M.paversRed, { cast: false });
    put(path);
    A.show(path, tF + 1.0);
    A.stretch(path, tF + 1.0, tF + 2.4, { z0: PATH[2] }, 'lin');
    const link = stretchBox(LINK[0], 0, LINK[2], LINK[0], PV, LINK[3], M.paversRed, { cast: false });
    put(link);
    A.show(link, tF + 2.4);
    A.stretch(link, tF + 2.4, tF + 4.0, { x1: LINK[1] }, 'lin');
    // the landing and two steps up to the door
    const sb = new BoxBatch();
    sb.span(LAND[0], 0, LAND[2], LAND[1], B.y0, LAND[3]);
    for (const [z0, z1, h] of STEPS) sb.span(LAND[0], 0, z0, LAND[1], h, z1);
    const steps = put(sb.mesh(M.stone));
    A.grow(steps, tF + 0.6, tF + 1.6);
    // the bays of the parking
    const lines = new BoxBatch();
    const BAY = 2.6;
    const bayZ = (i) => -11.7 + BAY * (i + 0.5);
    for (let i = 0; i <= 9; i++) lines.span(19.8, PV, -11.7 + BAY * i - 0.05, 23.7, PV + 0.006, -11.7 + BAY * i + 0.05);
    const bays = put(lines.mesh(M.white, { cast: false }));
    A.show(bays, tF + 5.0);
    // a plate compactor, and a worker who walks behind it: first over the corner, then over all
    const comp = new THREE.Group();
    comp.add(mesh(new BoxBatch().add(0, 0.05, 0, 0.75, 0.1, 0.5).build(), M.greyDark));
    comp.add(mesh(new BoxBatch().add(0.05, 0.3, 0, 0.42, 0.4, 0.38).build(), M.yellow));
    comp.add(mesh(new BoxBatch().bar([-0.3, 0.15, 0.2], [-0.85, 0.95, 0.2], 0.035).bar([-0.3, 0.15, -0.2], [-0.85, 0.95, -0.2], 0.035).add(-0.85, 0.95, 0, 0.035, 0.035, 0.44).build(), M.steelDark));
    const pusher = person();
    pusher.position.x = -1.2;
    comp.add(pusher);
    put(comp);
    const tD0 = tPr + 2.4;               // over the corner
    const tD1 = tF - 0.05;
    const tK0 = tF + 1.2;                // over everything
    const tK1 = tF + 5.2;
    A.show(comp, tD0);
    A.hide(comp, tD1);
    A.show(comp, tK0);
    A.hide(comp, tK1 + 0.3);
    const DP = [[18.6, 14.6], [19.9, 12.8], [21.3, 12.35], [23.4, 12.35]];
    A.each((t) => {
      if (t < tD0 || t > tK1 + 0.3) return;
      if (t < tD1) {
        const u = Math.min(0.9999, (t - tD0) / (tD1 - tD0 - 0.2)) * (DP.length - 1);
        const i = Math.floor(u);
        const [ax, az] = DP[i];
        const [bx, bz] = DP[i + 1];
        const x = ax + (bx - ax) * (u - i);
        const z = az + (bz - az) * (u - i);
        comp.position.set(x, (z > LOT.z1 ? 0.14 : x > PX0 ? PV : GY) + 0.012 * Math.sin(t * 60), z);
        comp.rotation.y = Math.atan2(-(bz - az), bx - ax);
        pusher.pose({ walk: u * 6, armL: 1.0, armR: 1.0 });
        return;
      }
      const u = Math.min(1, Math.max(0, (t - tK0) / (tK1 - tK0)));
      const z = PARK[3] - 1.2 - u * (PARK[3] - PARK[2] - 3);
      comp.position.set(17.2 + 1.6 * Math.sin(u * 14), PV + 0.012 * Math.sin(t * 60), z);
      comp.rotation.y = Math.PI / 2; // facing -z
      pusher.pose({ walk: z * 2.4, armL: 1.0, armR: 1.0 });
    });
    label('מכבש קטן', () => comp.position.clone().setY(1.25), tD0 + 0.8, tD1 - 0.2);

    // ---- the bin room, the mailboxes, the low fence ------------------------------------------------
    // A truck stands at the kerb with blocks, the two bins and the mailboxes. A helper brings the
    // first block to the mason, the walls go up and are plastered, a bin is wheeled in, and a third
    // worker carries the mailboxes to the wall beside the door.
    const tX = T.extras.t0;
    const stepsY = (x, z) => (z < LAND[3] ? B.y0 : z < 8.7 ? 0.2 : z < 9.0 ? 0.1 : z < LOT.z1 ? PV : 0.14);
    const EX = 7.0;                      // the truck at the kerb
    const eT = craneTruck(A, { paint: 'white' });
    put(eT.g);
    eT.place(0, 70, 18.6, 180);
    const tEin = tX - 2.4;
    const tEout = tX + 10.4;
    A.span(eT.g, tEin, tEout + 3.4);
    eT.drive(tEin, tX + 0.6, [[70, 18.6], [30, 18.6], [16, 18.3], [EX, 18.0]], { ease: 'out' });
    eT.drive(tEout, tEout + 3.4, [[EX, 18.0], [-10, 18.4], [-80, 18.6]], { ease: 'in' });
    const onDeck = (lx, y, lz) => [EX - lx, y, 18.0 + lz]; // a place on the deck of the parked truck
    const blockGeo = new BoxBatch().add(0, 0.1, 0, 0.4, 0.2, 0.2).build();
    const binGeo = () => {
      const o = new THREE.Group();
      o.add(mesh(new BoxBatch().add(0, 0.55, 0, 0.75, 1.0, 0.8).build(), M.green));
      o.add(mesh(new BoxBatch().add(0, 1.08, 0, 0.8, 0.07, 0.86).build(), M.greyDark));
      o.add(cyl(0.1, 0.06, M.black, { axis: 'z', pos: [-0.3, 0.1, 0.36] }), cyl(0.1, 0.06, M.black, { axis: 'z', pos: [-0.3, 0.1, -0.36] }));
      return o;
    };
    const mailGeo = () => {
      const o = new THREE.Group();
      o.add(mesh(new BoxBatch().add(0, 0.31, 0, 1.1, 0.62, 0.14).build(), M.galv));
      const sl = new BoxBatch();
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) sl.add(-0.43 + i * 0.215, 0.17 + j * 0.3, 0.071, 0.15, 0.03, 0.006);
      o.add(sl.mesh(M.black, { cast: false }));
      return o;
    };
    // what rides on the deck (until each thing is taken)
    const cargo = new THREE.Group();
    {
      const b = new BoxBatch();
      for (let l = 0; l < 4; l++) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.add(-3.2 + (i - 1) * 0.42, 1.38 + l * 0.21, (j - 1.5) * 0.22, 0.4, 0.2, 0.2);
      cargo.add(b.mesh(M.block));
      cargo.add(mesh(new BoxBatch().add(-3.2, 1.31, 0, 1.3, 0.1, 1.0).build(), M.wood));
    }
    eT.g.add(cargo);
    const rideBin = [binGeo(), binGeo()];
    rideBin[0].position.set(-1.7, 1.27, 0.45);
    rideBin[1].position.set(-1.7, 1.27, -0.5);
    const rideMail = mailGeo();
    rideMail.position.set(-0.3, 1.27, 0);
    rideMail.rotation.y = Math.PI / 2;
    eT.g.add(rideBin[0], rideBin[1], rideMail);

    const [bx0, bx1, bz0, bz1] = BIN;
    const WT = 0.12;
    const WH2 = 2.2;
    const spans = (b, e) => {
      b.span(bx0 - e, 0, bz0 - e, bx1 + e, WH2, bz0 + WT + e).span(bx0 - e, 0, bz0 + WT, bx0 + WT + e, WH2, bz1 + e).span(bx1 - WT - e, 0, bz0 + WT, bx1 + e, WH2, bz1 + e);
      b.span(bx0 + WT, 0, bz1 - WT - e, bx0 + 0.5 + e, WH2, bz1 + e).span(bx1 - 0.5 - e, 0, bz1 - WT - e, bx1 - WT, WH2, bz1 + e);
      return b;
    };
    const tWl0 = tX + 3.0;               // the walls go up
    const tWl1 = tX + 4.6;
    const binFloor = put(mesh(new BoxBatch().span(bx0 + WT, 0, bz0 + WT, bx1 - WT, 0.03, bz1).build(), M.concrete, { cast: false }));
    A.show(binFloor, tX + 0.2);
    const blockWalls = put(spans(new BoxBatch(), 0).mesh(M.block));
    A.grow(blockWalls, tWl0, tWl1, 'y', 'lin');
    const plasterWalls = put(spans(new BoxBatch(), 0.012).span(bx0 + 0.5, 1.95, bz1 - WT - 0.012, bx1 - 0.5, WH2, bz1 + 0.012).mesh(M.plaster));
    A.grow(plasterWalls, tWl1 + 0.1, tWl1 + 0.8, 'y', 'lin');
    const binRoof = put(mesh(new BoxBatch().span(bx0 - 0.1, WH2, bz0 - 0.1, bx1 + 0.1, WH2 + 0.12, bz1 + 0.1).build(), M.plaster));
    A.pop(binRoof, tWl1 + 0.8, 0.3);
    label('חדר אשפה', V((bx0 + bx1) / 2, 2.5, bz1), tWl1 + 1.0, tX + 7.6);
    // the mason, and the helper with the first block
    const mason = walker(A, { ground: walk });
    const helper = walker(A, { vest: 'blue', ground: walk });
    for (const w of [mason, helper]) put(w.g);
    A.span(mason.g, tX - 0.4, tEout);
    A.span(helper.g, tX + 0.6, tEout);
    mason.place(0, bx0 + 0.3, bz1 + 0.85, 90);
    const firstBlock = put(mesh(blockGeo, M.block));
    const take = onDeck(-3.2, 1.6, -1.45); // at the side of the deck, on the sidewalk side
    firstBlock.position.set(take[0], take[1], take[2] + 0.55);
    A.show(firstBlock, tX + 0.9);
    A.hide(firstBlock, tWl0 + 0.3);
    helper.place(0, take[0], take[2] - 0.2, -90);
    helper.drive(tX + 0.9, tX + 2.5, [[take[0], take[2] - 0.2], [10.6, 15.0], [bx0 + 0.9, bz1 + 0.9]]);
    carry(A, helper, firstBlock, tX + 0.9, tX + 2.5, { pos: [bx0 + 0.2, 0, bz1 - 0.06], ry: 0 }, { ahead: 0.38, up: 1.0, arms: 1.0, until: tWl0 + 0.3 });
    label('בלוק', () => firstBlock.position.clone().add(V(0, 0.4, 0)), tX + 1.2, tX + 2.9);
    // a bin is wheeled in through the doorway, and the second one follows
    const bins = [put(binGeo()), put(binGeo())];
    const tBn0 = tWl1 + 1.1;
    const tBn1 = tBn0 + 1.9;
    const binAt = onDeck(-1.7, 0.14, -1.9);
    bins[0].position.set(binAt[0], binAt[1], binAt[2]);
    A.show(bins[0], tBn0);
    A.hide(rideBin[0], tBn0);
    helper.drive(tWl0, tBn0 - 0.1, [[bx0 + 0.9, bz1 + 0.9], [10.2, 14.8], [binAt[0] + 0.7, binAt[2]]]);
    helper.drive(tBn0, tBn1, [[binAt[0] + 0.7, binAt[2]], [11.2, 15.2], [12.0, 14.2], [12.0, bz1 + 0.2]]);
    carry(A, helper, bins[0], tBn0, tBn1, { pos: [bx0 + 0.85, 0.03, bz0 + 0.85], ry: Math.PI / 2 }, { ahead: 0.62, up: 0, arms: 0.6 });
    helper.drive(tBn1 + 0.4, tBn1 + 1.6, [[12.0, bz1 + 0.2], [11.4, 14.6], [9.6, 16.1]]);
    bins[1].position.set(bx1 - 0.85, 0.03, bz0 + 0.85);
    bins[1].rotation.y = Math.PI / 2;
    A.hide(rideBin[1], tBn1 + 0.6);
    A.pop(bins[1], tBn1 + 1.0);
    // the mailboxes, to the wall beside the door
    const mz = B.z1 + 0.04;
    const mail = put(mailGeo());
    const mTake = onDeck(-0.3, 1.5, -1.9);
    mail.position.set(mTake[0], mTake[1], mTake[2]);
    mail.rotation.y = Math.PI / 2;
    const postman = walker(A, { vest: 'vestOrange', ground: stepsY });
    put(postman.g);
    const tM0 = tX + 1.0;
    const tM1 = tX + 8.4;
    A.span(postman.g, tX + 0.6, tEout);
    A.show(mail, tM0);
    A.hide(rideMail, tM0);
    postman.place(0, mTake[0] + 0.5, mTake[2], 180);
    postman.drive(tM0, tM1, [[mTake[0] + 0.5, mTake[2]], [4.6, 15.2], [3.6, 13.2], [3.6, 9.6], [2.8, 8.3], [2.0, 7.75]], { ease: 'lin' });
    carry(A, postman, mail, tM0, tM1, { pos: [2.0, 1.0, mz + 0.07], ry: 0 }, { ahead: 0.42, up: 0.9, yaw: Math.PI / 2, arms: 1.0 });
    postman.drive(tM1 + 0.9, tEout - 0.4, [[2.0, 7.75], [3.4, 9.2], [3.6, 13.0], [5.6, 16.0]]);
    label('תיבות דואר', V(2.0, 1.72, mz + 0.14), tM1 + 0.4, T.extras.end - 0.3);
    A.each((t) => {
      if (t < tX - 0.4 || t > tEout) return;
      // the mason: on his knees at the corner while the first blocks go in, then he stands back
      const k = Math.min(1, Math.max(0, (t - (tX + 2.2)) / 0.5)) * (1 - Math.min(1, Math.max(0, (t - tWl1) / 0.5)));
      if (k > 0) {
        mason.g.rotation.y = Math.PI / 2;
        mason.g.pose({ walk: 0, kneel: k, ground: 0.14, armL: 0.9 + 0.3 * Math.sin(t * 8), armR: 0.9 - 0.3 * Math.sin(t * 8) });
      }
    });
    const tFn = tX + 9.4;                // the low fence
    // the low fence: a low wall, and a railing on it
    const wall = new BoxBatch();
    const rail = new BoxBatch();
    const WH = 0.5;
    const RH = 1.1;
    const fenceRun = (x0, z0, x1, z1) => {
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (alongX) wall.span(x0, 0, z0 - 0.09, x1, WH, z0 + 0.09);
      else wall.span(x0 - 0.09, 0, z0, x0 + 0.09, WH, z1);
      const n = Math.max(1, Math.round(len / 2));
      for (let i = 0; i <= n; i++) rail.add(x0 + ((x1 - x0) * i) / n, (WH + RH) / 2, z0 + ((z1 - z0) * i) / n, 0.05, RH - WH, 0.05);
      for (const y of [WH + 0.12, RH]) rail.bar([x0, y, z0], [x1, y, z1], 0.035);
      const m = Math.round(len / 0.14);
      for (let i = 1; i < m; i++) rail.add(x0 + ((x1 - x0) * i) / m, (WH + 0.12 + RH) / 2, z0 + ((z1 - z0) * i) / m, 0.014, RH - WH - 0.12, 0.014);
    };
    const [fx0, fx1, fz0] = [LOT.x0 + 0.1, LOT.x1 - 0.1, LOT.z0 + 0.1];
    fenceRun(fx0, FZ, PATH[0], FZ);
    fenceRun(PATH[1], FZ, BIN[0], FZ);
    fenceRun(BIN[1], FZ, GATE.x0, FZ);
    fenceRun(GATE.x1, FZ, fx1, FZ);
    fenceRun(fx0, fz0, fx1, fz0);
    fenceRun(fx0, fz0, fx0, FZ);
    fenceRun(fx1, fz0, fx1, FZ);
    const lowWall = put(wall.mesh(M.stone));
    const railing = put(rail.mesh(M.steelDark));
    A.grow(lowWall, tFn, tFn + 1.0);
    A.drop(railing, tFn + 1.0, tFn + 1.8, 1.2);
    // the gate of the path: two leaves standing open
    const leafGeo = (() => {
      const b = new BoxBatch();
      const W = (PATH[1] - PATH[0]) / 2 - 0.05;
      b.add(W / 2, 0.12, 0, W, 0.05, 0.04).add(W / 2, RH, 0, W, 0.05, 0.04).add(0.025, RH / 2 + 0.03, 0, 0.05, RH, 0.05).add(W - 0.025, RH / 2 + 0.03, 0, 0.05, RH, 0.05);
      for (let x = 0.14; x < W - 0.06; x += 0.14) b.add(x, (RH + 0.12) / 2, 0, 0.014, RH - 0.12, 0.014);
      return b.build();
    })();
    const gate = new THREE.Group();
    for (const s of [-1, 1]) {
      const leaf = mesh(leafGeo, M.steelDark);
      leaf.position.set(s < 0 ? PATH[0] : PATH[1], 0, FZ);
      leaf.rotation.y = s < 0 ? 1.35 : Math.PI - 1.35;
      gate.add(leaf);
    }
    put(gate);
    A.pop(gate, tFn + 2.0);
    label('גדר ושער', V(PATH[0], RH + 0.1, FZ), tFn + 2.2, T.extras.end - 0.3);

    // ---- the garden ----------------------------------------------------------------------------------
    // A tipper backs in over the parking and tips garden soil at the edge of the garden, and a
    // gardener rakes it out. Then a truck at the kerb brings rolls of turf and young plants: one
    // roll is carried in and rolled out, one bush is planted by hand, and the rest follows fast.
    const tG = T.soil.t0;
    const tLw = T.lawn.t0;
    const tPl = T.plants.t0;
    const ground = (x, z) => (x > GATE.x0 && z < LOT.z1 ? PV : 0);
    const lawnRects = tile(
      [[LOT.x0 + 0.2, GATE.x0, LOT.z0 + 0.2, FZ - 0.1]],
      [[B.x0, B.x1, B.z0, B.z1], [LAND[0], LAND[1], B.z1, PATH[2]], PATH, LINK, BIN],
    );
    // a layer over the whole garden, which spreads from its east edge
    const layer = (y0, y1, mat) => {
      const b = new BoxBatch();
      for (const [x0, x1, z0, z1] of lawnRects) b.span(x0 - GATE.x0, y0, z0, x1 - GATE.x0, y1, z1);
      const m = put(b.mesh(mat, { cast: false }));
      m.position.x = GATE.x0;
      return m;
    };
    const soilMat = own(M.soilDeep, { color: new THREE.Color(0xb39a84) });
    const earth = layer(0, 0.04, soilMat);
    const lawn = layer(0.04, 0.075, M.grass);
    // the tipper
    const tip = dumpTruck(A, { paint: 'white', body: 'orange', ground });
    put(tip.g);
    tip.state.load = 1;
    const HX = 13.2;                     // the heap of soil
    const HZ = -3.3;
    const TE = [17.4, 0.8];              // where the tipper stands to tip, facing south-east
    const tT0 = tG + 5.4;                // the body goes up
    const tSp0 = tG + 9.6;               // the soil is raked out
    const tSp1 = tG + 12.3;
    A.span(tip.g, tG - 2.4, tT0 + 6.4);
    tip.place(0, 70, 18.6, 180);
    tip.drive(tG - 2.4, tG + 0.4, [[70, 18.6], [30, 18.6], [10, 18.6]], { ease: 'out' });
    tip.drive(tG + 0.7, tG + 5.2, [[10, 18.6], [14.2, 18.3], [16.4, 16.4], [17.4, 13.4], [18.8, 10], [19.6, 7], [19.5, 4.2], [18.8, 2.2], TE], { reverse: true, ease: 'io' });
    A.tween(tip.state, 'tip', tT0, tT0 + 1.2, 0.85, 'io', 0);
    A.tween(tip.state, 'load', tT0 + 0.7, tT0 + 1.9, 0, 'lin', 1);
    A.tween(tip.state, 'tip', tT0 + 2.2, tT0 + 3.0, 0);
    tip.drive(tT0 + 3.1, tT0 + 6.4, [TE, [18.8, 2.2], [19.6, 4.4], [19.4, 8], [18.2, 12.6], [16.6, 16.2], [11, 18.4], [-20, 18.6], [-80, 18.6]], { ease: 'io' });
    const soilHeap = mound(1.5, 0.95, 1.35, soilMat, 11);
    soilHeap.position.set(HX, 0, HZ);
    put(soilHeap);
    A.grow(soilHeap, tT0 + 0.7, tT0 + 1.9, 'y', 'lin');
    A.shrink(soilHeap, tSp0, tSp0 + 2.2, 'y', 'lin');
    A.show(earth, tSp0);
    A.tween(earth.scale, 'x', tSp0, tSp1, 1, 'io', 0.0001);
    label('אדמת גן', V(HX, 1.3, HZ), tT0 + 1.6, tSp0 + 1.4);
    const raker = walker(A, { ground });
    put(raker.g);
    {
      const rake = new BoxBatch().bar([0.2, 1.15, 0], [1.25, 0.05, 0], 0.03).add(1.25, 0.04, 0, 0.06, 0.06, 0.5);
      raker.g.add(rake.mesh(M.wood));
    }
    A.span(raker.g, tG + 1.0, tLw + 1.0);
    raker.place(0, 16.4, 12.0, 90);
    raker.drive(tG + 1.0, tG + 4.4, [[16.4, 12.0], [15.7, 7], [15.5, 4.4], [15.4, 3.0]]);
    raker.drive(tSp0 - 1.0, tSp0, [[15.4, 3.0], [15.0, 0.6], [14.6, -1.6]]);
    raker.drive(tSp0 + 0.2, tSp1, [[14.6, -1.6], [13.6, -5.2], [12.4, -1.4], [13.4, 2.0]], { ease: 'lin' });
    A.each((t) => {
      if (t < tSp0 || t > tSp1) return;
      raker.g.pose({ armL: 0.7 + 0.3 * Math.sin(t * 6), armR: 0.7 + 0.3 * Math.sin(t * 6) });
    });

    // the truck with the turf and the plants, at the kerb
    const LX = -1.5;
    const gT = craneTruck(A, { paint: 'white' });
    put(gT.g);
    gT.place(0, 70, 18.6, 180);
    const tGout = tPl + 5.4;
    A.span(gT.g, tLw + 0.2, tGout + 3.4);
    gT.drive(tLw + 0.2, tLw + 2.6, [[70, 18.6], [30, 18.6], [10, 18.3], [LX, 18.0]], { ease: 'out' });
    gT.drive(tGout, tGout + 3.4, [[LX, 18.0], [-20, 18.4], [-90, 18.6]], { ease: 'in' });
    const rollMat = own(M.grass, { color: new THREE.Color(0xb9c9a0) });
    const rollGeo = (r) => new THREE.CylinderGeometry(r, r, 0.6, 14).rotateX(Math.PI / 2);
    {
      const rolls = new THREE.Group();
      for (let l = 0; l < 2; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 3; j++) {
        const m = mesh(rollGeo(0.2), l || i % 2 ? rollMat : M.grass);
        m.position.set(-3.5 + i * 0.41 + l * 0.2, 1.47 + l * 0.35, (j - 1) * 0.62);
        rolls.add(m);
      }
      gT.g.add(rolls);
      for (const [lx, lz, sc] of [[-1.3, 0.5, 0.5], [-0.6, -0.4, 0.45], [0.2, 0.4, 0.5], [-0.5, 0.6, 0.4]]) {
        const o = tree('bush', sc, Math.floor(rnd() * 900) + 1);
        o.position.set(lx, 1.45, lz);
        gT.g.add(o, mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 10), M.black, { pos: [lx, 1.37, lz] }));
      }
    }
    const gardener = walker(A, { vest: 'blue', ground: stepsY });
    put(gardener.g);
    A.span(gardener.g, tLw + 2.8, tGout);
    // one roll: carried in through the gate of the path, and rolled out over the soil
    const SZ = 11.2;                     // the strip he rolls out
    const SX0 = 1.0;
    const SX1 = -3.2;
    const roll = put(mesh(rollGeo(1), M.grass));
    roll.scale.set(0.2, 0.2, 1);
    const rTake = [LX + 3.3, 1.45, 18.0 - 1.75];
    roll.position.set(...rTake);
    const tRl0 = tLw + 3.2;
    const tRl1 = tLw + 6.4;              // he is at the soil
    const tUn0 = tRl1 + 0.6;             // he rolls it out
    const tUn1 = tUn0 + 1.8;
    A.show(roll, tRl0);
    A.hide(roll, tUn1);
    gardener.place(0, rTake[0], rTake[2] - 0.45, -90);
    gardener.drive(tRl0, tRl1, [[rTake[0], rTake[2] - 0.45], [3.2, 14.6], [3.7, 13.2], [3.4, 11.6], [SX0 + 1.05, SZ]]);
    carry(A, gardener, roll, tRl0, tRl1, { pos: [SX0 - 0.2, 0.24, SZ], ry: 0 }, { ahead: 0.4, up: 0.95, arms: 1.0, until: tUn0 });
    gardener.drive(tUn0, tUn1, [[SX0 + 0.5, SZ], [SX1 + 0.7, SZ]], { ease: 'lin' });
    const strip = stretchBox(SX0, 0.04, SZ - 0.3, SX0, 0.078, SZ + 0.3, M.grass, { cast: false });
    put(strip);
    A.show(strip, tUn0);
    A.stretch(strip, tUn0, tUn1, { x0: SX1 }, 'lin');
    // ...a second strip beside it, and then the whole lawn
    const strip2 = stretchBox(SX0, 0.04, SZ - 0.9, SX0, 0.078, SZ - 0.3, M.grass, { cast: false });
    put(strip2);
    A.show(strip2, tUn1 + 0.1);
    A.stretch(strip2, tUn1 + 0.1, tUn1 + 0.7, { x0: SX1 }, 'lin');
    const tLn0 = tUn1 + 0.8;
    const tLn1 = tLn0 + 2.0;
    A.show(lawn, tLn0);
    A.tween(lawn.scale, 'x', tLn0, tLn1, 1, 'io', 0.0001);
    A.hide(strip, tLn1);
    A.hide(strip2, tLn1);
    label('גליל דשא', () => roll.position.clone().add(V(0, 0.45, 0)), tRl0 + 0.5, tUn0);
    label('דשא', V(-1.0, 0.3, SZ), tUn1 + 0.2, T.lawn.end - 0.3);
    A.each((t) => {
      if (t < tUn0 || t > tUn1 + 0.01) return;
      const k = (t - tUn0) / (tUn1 - tUn0);
      const r = 0.2 - 0.14 * k;
      roll.scale.set(r, r, 1);
      roll.position.set(SX0 + (SX1 - SX0) * k, 0.04 + r, SZ);
      roll.rotation.set(0, 0, k * 14);
      gardener.g.pose({ armL: 0.45, armR: 0.45 });
    });

    // the plants
    const plants = [];
    const plant = (kind, s, x, z) => {
      const o = tree(kind, s, Math.floor(rnd() * 900) + 1);
      o.position.set(x, 0.06, z);
      put(o);
      plants.push([o, x]);
      return o;
    };
    plant('round', 0.8, -13.0, 4.5);
    plant('olive', 0.9, -13.2, -4.5);
    plant('round', 0.75, -5.5, -10.3);
    plant('olive', 0.85, 6.0, -10.4);
    plant('cypress', 0.7, 12.6, -10.8);
    plant('cypress', 0.7, 12.6, -8.6);
    plant('olive', 0.8, -7.5, 11.0);
    plant('bush', 0.9, 8.4, 12.0);
    for (let x = -14.6; x < 1.5; x += 1.9) plant('bush', 0.8 + rnd() * 0.3, x, FZ - 0.8);
    for (let z = -11; z < 8; z += 2.3) plant('bush', 0.8 + rnd() * 0.3, 13.6, z);
    for (const z of [9.6, 11.8]) plant('bush', 0.55, 1.6, z);
    const tFast = tPl + 3.6;
    for (const [o, x] of plants) A.pop(o, tFast + ((x - LOT.x0) / 30) * 1.4 + rnd() * 0.3, 0.4);
    // one bush goes in by hand
    const bush = tree('bush', 0.55, 412);
    put(bush);
    const bTake = [LX + 1.2, 1.4, 18.0 - 1.75];
    bush.position.set(...bTake);
    const BP = [1.6, 0.06, 10.7];
    const tBu0 = tPl + 0.3;
    const tBu1 = tPl + 2.6;
    A.show(bush, tBu0);
    gardener.drive(tUn1 + 0.4, tBu0 - 0.2, [[SX1 + 0.7, SZ], [1.2, 10.9], [2.9, 11.0], [3.5, 12.2], [3.4, 14.4], [bTake[0], bTake[2] - 0.45]]);
    gardener.drive(tBu0, tBu1, [[bTake[0], bTake[2] - 0.45], [3.0, 14.6], [3.6, 13.1], [3.4, 11.6], [BP[0] + 0.75, BP[2]]]);
    carry(A, gardener, bush, tBu0, tBu1, { pos: BP, ry: 0 }, { ahead: 0.42, up: 0.75, arms: 1.0 });
    const kp = { k: 0 };
    A.tween(kp, 'k', tBu1, tBu1 + 0.4, 1, 'io', 0);
    A.tween(kp, 'k', tBu1 + 1.3, tBu1 + 1.7, 0);
    gardener.drive(tBu1 + 1.9, tGout - 0.3, [[BP[0] + 0.75, BP[2]], [3.2, 11.0], [3.6, 12.2], [3.4, 14.4], [LX - 1.6, 16.2]]);
    A.each(() => {
      if (kp.k <= 0) return;
      gardener.g.rotation.y = Math.PI;
      gardener.g.pose({ walk: 0, kneel: kp.k, ground: PV, armL: 0.8, armR: 0.8 });
    });

    // ---- the inspection, and the permit ----------------------------------------------------------------
    const tCh = T.check.t0;
    const checks = [
      ['שלד ✓', V(-10, floorY(3) + 1.5, 7)],
      ['חשמל ✓', V(4.6, 2.2, 7.1)],
      ['מים וביוב ✓', V(-6, floorY(5) + 1.2, -3)],
      ['מעלית ✓', V(1.4, floorY(5) + 2.7, 5.6)],
      ['כיבוי אש ✓', V(-1.5, floorY(1) + 1.6, 7.1)],
    ];
    checks.forEach(([text, at], i) => label(text, at, tCh + 1.0 + i * 0.9, T.check.end - 0.2));
    label('אישור אכלוס ✓', V(3.8, 3.4, 7.2), T.permit.t0 + 1.6, T.permit.end - 0.3);

    // ---- moving in: cars, people, and the evening ------------------------------------------------------
    const tE = T.evening.t0;
    const drive = (colour, t0, t1, bay) => {
      const c = car(colour);
      put(c);
      const m = run(A, new Mover(c, { ground, length: 2.6 }));
      m.kind = 'car';
      const z = bayZ(bay);
      m.place(0, 70, 18.6, 180);
      A.show(c, t0);
      m.drive(t0, t1, [[70, 18.6], [30, 18.6], [21.5, 17.6], [18.0, 14], [17.2, z + 6.5], [18.3, z + 1.4], [21.5, z]], { ease: 'out' });
      return c;
    };
    drive(0xb23a34, tE - 1.5, tE + 3.2, 5);
    drive(0x3d5f8f, tE + 0.3, tE + 5.0, 3);
    const still = put(car(0xd8d8d4));
    still.position.set(21.5, PV, bayZ(7));
    A.show(still, T.permit.end - 0.1);
    const tenant = (vest, t0, x) => {
      const w = walker(A, { vest, helmet: 'greyDark', trousers: 'jeans', ground: stepsY });
      put(w.g);
      w.place(0, x - 9, 14.6, 0);
      A.span(w.g, t0, t0 + 5.2);
      w.drive(t0, t0 + 5.2, [[x - 9, 14.6], [x - 1.5, 14.4], [x, 12.5], [x, 9.2], [3.8, 7.25]], { ease: 'lin' });
    };
    tenant('blue', tE - 0.5, 3.2);
    tenant('red', tE + 0.6, 4.0);
    tenant('white', tE + 2.2, 3.5);
    // dusk
    const tD = tE + 3.4;
    const { sun, hemi } = world.env;
    A.tween(sun, 'intensity', tD, tD + 3.0, 0.32);
    A.tween(sun.color, 'g', tD, tD + 3.0, 0.62);
    A.tween(sun.color, 'b', tD, tD + 3.0, 0.42);
    A.tween(hemi, 'intensity', tD, tD + 3.0, 0.34);
    A.tween(scene, 'backgroundIntensity', tD, tD + 3.0, 0.2);
    A.tween(scene, 'environmentIntensity', tD, tD + 3.0, 0.16);
    const dusk = new THREE.Color(0x232c3c);
    for (const c of ['r', 'g', 'b']) A.tween(scene.fog.color, c, tD, tD + 3.0, dusk[c]);
    A.tween(M.lamp, 'emissiveIntensity', tD + 1.6, tD + 2.2, 2.5);
    // lit windows, in a few groups that come on one after another
    const NG = 7;
    const lit = Array.from({ length: NG }, () => new BoxBatch());
    const D = 0.072; // in from the face of the wall, between the shutter and the glass
    for (let k = 0; k < B.floors; k++) {
      const Y = floorY(k);
      for (const o of openings(k)) {
        if (rnd() < 0.3) continue;
        const h = o.y1 - o.y0;
        const top = o.kind === 'window' ? o.y1 - h * 0.36 : o.y1 - 0.06;
        const b = lit[Math.floor(rnd() * NG)];
        const mid = (o.a0 + o.a1) / 2;
        const w = o.a1 - o.a0 - 0.1;
        const yc = Y + (o.y0 + 0.06 + top) / 2;
        const hh = top - o.y0 - 0.06;
        if (o.alongX) b.add(mid, yc, (o.out[1] > 0 ? B.z1 : B.z0) - o.out[1] * D, w, hh, 0.004);
        else b.add((o.out[0] > 0 ? B.x1 : B.x0) - o.out[0] * D, yc, mid, 0.004, hh, w);
      }
      // the light of the stairs is on in every storey
      lit[0].add(-1.45, Y + 1.7, B.z1 - D, 1.6, 1.3, 0.004);
    }
    const glow = new THREE.MeshBasicMaterial({ color: 0xffd58a });
    lit.forEach((b, i) => {
      if (!b.count) return;
      const m = put(b.mesh(glow, { cast: false, receive: false }));
      A.show(m, tD + 1.4 + i * 0.55 + rnd() * 0.3);
    });

    // ---- the camera -------------------------------------------------------------------------------------
    {
      const { tR0, tOin, tOn } = world.clearT;
      cam.cut(tC - 0.2, { az: 68, el: 17, d: 15, at: [-13.0, 1.1, 14.6], fov: 30 });
      cam.to(tC, tR0 - 0.2, { az: 62, el: 18, d: 15, at: [-12.4, 1.1, 15.2] }, 'lin');
      cam.to(tR0, tR0 + 1.1, { az: 56, el: 24, d: 30, at: [-8, 1, 13] });
      cam.cut(tR0 + 1.3, { az: 28, el: 28, d: 27, at: [19.4, 1.6, 6.4], fov: 30 });
      cam.to(tR0 + 1.5, tOn + 0.2, { az: 20, el: 26, d: 26, at: [19.4, 1.6, 6.4] }, 'lin');
      cam.cut(tOn + 0.8, { az: 30, el: 22, d: 72, at: [4, 3, 1], fov: 30 });
      cam.to(tOn + 1.0, T.clear.end - 0.3, { az: 22, el: 24, d: 68, at: [4, 3, 1] }, 'lin');
    }
    cam.to(tPv, tPv + 2.2, { az: 34, el: 26, d: 36, at: [19, 1, 8] });
    cam.to(tPv + 2.4, tSd + 0.9, { az: 28, el: 24, d: 30, at: [19.5, 1.2, 7.5] }, 'lin');
    cam.cut(tSd + 1.5, { az: -30, el: 28, d: 13, at: [20.4, 0.4, 11.0], fov: 30 });
    cam.to(tSd + 1.8, tSc0 - 0.4, { az: -36, el: 28, d: 11, at: [21.0, 0.4, 11.8] }, 'lin');
    cam.to(tSc0 - 0.2, T.sand.end - 0.6, { az: -48, el: 26, d: 8, at: [BX, 0.3, 12.1] });
    cam.cut(tLy - 0.3, { az: -140, el: 32, d: 4.3, at: [PX0 + 0.8, 0.2, 12.9], fov: 30 });
    cam.to(tLy, tL1, { az: -146, el: 32, d: 4.3, at: [PX0 + 2.0, 0.2, 12.9] }, 'lin');
    cam.to(tL1 + 0.2, T.lay.end - 0.6, { az: -150, el: 38, d: 7, at: [BX, 0.2, 12.4] });
    cam.cut(tPr - 0.3, { az: -34, el: 28, d: 9, at: [BX, 0.3, 12.3], fov: 30 });
    cam.to(tPr, tF - 0.7, { az: -26, el: 28, d: 9.5, at: [BX, 0.3, 12.3] }, 'lin');
    cam.cut(tF - 0.05, { az: 30, el: 32, d: 50, at: [12, 0, 4], fov: 30 });
    cam.to(tF + 0.2, T.press.end - 0.3, { az: 22, el: 32, d: 48, at: [12, 0, 3] }, 'lin');
    cam.to(tX - 0.2, tX + 1.4, { az: 32, el: 22, d: 17, at: [10.6, 1, 13.8] });
    cam.to(tX + 1.6, tX + 7.5, { az: 26, el: 22, d: 15, at: [11.2, 1, 13.4] }, 'lin');
    cam.cut(tX + 7.8, { az: 14, el: 14, d: 9, at: [2.6, 1.3, 8.2], fov: 30 });
    cam.to(tX + 8.0, tFn - 0.1, { az: 8, el: 14, d: 8.5, at: [2.4, 1.3, 8.0] }, 'lin');
    cam.cut(tFn, { az: 6, el: 20, d: 30, at: [6.5, 1.2, 10], fov: 30 });
    cam.to(tFn + 0.2, T.extras.end - 0.6, { az: -8, el: 18, d: 30, at: [5.5, 1.2, 10] }, 'lin');
    cam.cut(tG - 0.3, { az: 12, el: 36, d: 36, at: [17.5, 1, 5], fov: 30 });
    cam.to(tG, tT0 - 0.6, { az: 16, el: 32, d: 30, at: [16.5, 1, 1] }, 'lin');
    cam.to(tT0 - 0.4, tT0 + 0.8, { az: 22, el: 28, d: 21, at: [15.4, 1, -1.2] });
    cam.to(tT0 + 1.0, T.soil.end - 0.6, { az: 14, el: 30, d: 23, at: [14.6, 1, -1.6] }, 'lin');
    cam.cut(tLw - 0.3, { az: 44, el: 26, d: 22, at: [2.2, 0.8, 14.4], fov: 30 });
    cam.to(tLw, tRl0, { az: 40, el: 28, d: 18, at: [1.6, 0.8, 13.4] }, 'lin');
    cam.to(tRl0 + 0.1, tUn0, { az: 34, el: 30, d: 15, at: [0.6, 0.6, 12.4] }, 'lin');
    cam.to(tUn0 + 0.1, tLn0, { az: 30, el: 32, d: 14, at: [-0.6, 0.4, 11.8] }, 'lin');
    cam.to(tLn0 + 0.1, T.lawn.end - 0.6, { az: 22, el: 30, d: 34, at: [-3, 1, 9] });
    cam.cut(tPl - 0.3, { az: 38, el: 26, d: 13, at: [2.2, 0.8, 13.2], fov: 30 });
    cam.to(tPl, tFast - 0.2, { az: 30, el: 30, d: 11, at: [2.0, 0.6, 11.6] }, 'lin');
    cam.cut(tFast, { az: -30, el: 28, d: 64, at: [-1, 2, 1], fov: 30 });
    cam.to(tFast + 0.2, T.plants.end - 0.3, { az: -24, el: 26, d: 62, at: [-1, 2, 1] }, 'lin');
    cam.to(tCh, tCh + 2.2, { az: -22, el: 16, d: 58, at: [0, 7.5, 2] });
    cam.to(tCh + 2.4, T.permit.end - 0.3, { az: -6, el: 14, d: 54, at: [1, 7, 2] }, 'lin');
    cam.to(tE, tE + 2.4, { az: 20, el: 18, d: 56, at: [6, 4, 5] });
    cam.to(tE + 2.6, T.evening.end - 0.3, { az: 10, el: 15, d: 58, at: [3, 6.5, 3] }, 'lin');
    cam.to(T.recap.t0, T.end.end, { az: -22, el: 12, d: 78, at: [0, 8, 1] }, 'io');
  },
};
