// Chapter 2 — stripping the topsoil and levelling, then marking the
// excavation on the ground.

import * as THREE from '../vendor/three.module.js';
import { box, cyl, mound, stretchBox, pushedHeap } from '../world/geo.js';
import { LOT, PIT, YARD_X } from '../world/spec.js';
import { VEG } from '../world/site.js';
import { dozer, loader, DOZER_BLADE } from '../world/machines.js';
import { dumpTruck } from '../world/vehicles.js';
import { walker, tripod, stake } from '../world/people.js';

const beats = [
  ['start', 'העבודה הראשונה באדמה נקראת *חישוף*.', { hold: 0.6 }],
  ['what', 'מסירים את שכבת האדמה העליונה, עם הצמחים והשורשים.'],
  ['why', 'זו אדמה רכה ומלאה שאריות צמחים, ואי אפשר לבנות עליה.'],
  ['dozer', 'את העבודה עושה *דחפור*: טרקטור על זחלים, עם להב רחב מלפנים.'],
  ['push', 'הוא עובר פס אחרי פס, מגרד את האדמה ודוחף אותה לערימות.', { hold: 18 }],
  ['loader', '*יעה אופני*, שרבים קוראים לו שופל, אוסף את הערימות בכף גדולה,', { hold: 2.5 }],
  ['truck', 'ומעמיס אותן על משאית, שמוציאה את האדמה מהמגרש.', { hold: 9 }],
  ['level', 'נשארת אדמה נקייה, והדחפור מיישר אותה.', { hold: 3.5 }],
  ['mark', 'המודד חוזר, ומסמן על הקרקע בסיד לבן את גבולות החפירה.', { hold: 3 }],
  ['next', 'לפי הקווים האלה יחפרו את הבור ליסודות.', { hold: 1 }],
];

const BLADE = DOZER_BLADE.edge; // from the dozer's centre to the cutting edge of its blade
const HEAP = 2.7; // how far ahead of the blade a full heap of soil runs

export default {
  id: 'stripping',
  number: 2,
  title: 'חישוף ויישור',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'stripping';
    scene.add(g);
    const { veg, vegWidth } = world.site;
    const zc = (i) => LOT.z0 + (i + 0.5) * vegWidth;
    // the line the dozer drives along a strip: its blade is wider than a strip, so beside
    // a fence it keeps clear of it
    const ZR = LOT.z1 - 2.45;
    const zr = (i) => Math.max(-ZR, Math.min(ZR, zc(i)));

    // ---- the dozer strips the lot, strip by strip, from the front to the back ----------
    const doz = dozer(A);
    g.add(doz.g);
    world.dozer = doz;
    const xE = YARD_X + BLADE + 0.65; // the dozer's centre at the head of a strip, its blade over the yard's edge
    // the dozer stops when the heap it pushes is about to reach the west fence, and leaves it there
    const xW = LOT.x0 + 0.75 + HEAP + BLADE;
    const PILE_X = xW - BLADE - HEAP / 2; // so the piles stand in a row along the west fence
    const order = Array.from({ length: VEG }, (_, k) => VEG - 1 - k);
    const tD = T.dozer;
    A.show(doz.g, tD.t0 - 0.2);
    doz.place(0, 30, 18.6, 180);
    // straight in through the gate, then it turns on the spot to face the first strip
    world.gate.open(tD.t0 - 0.8);
    doz.drive(tD.t0 - 0.2, tD.t0 + 3.0, [[30, 18.6], [24, 18.5], [20.3, 17.7], [18.3, 15.9], [xE, 13.9], [xE, 12.2], [xE, zr(order[0])]], { ease: 'io' });
    doz.spin(tD.t0 + 3.3, tD.t0 + 4.8, xE, zr(order[0]), 90, 180);

    const tP = T.push.t0 + 0.4;
    const first = { push: 4.6, back: 1.3 };
    const rest = { push: 1.3, back: 0.7 };
    let t = tP;
    const piles = [];
    order.forEach((i, k) => {
      const d = k === 0 ? first : rest;
      const a = t;
      const b = t + d.push;
      const strip = veg[i];
      doz.drive(a, b, [[xE, zr(i)], [xW, zr(i)]], { ease: k === 0 ? 'io' : 'lin' });
      A.tween(doz.state, 'blade', a - 0.3, a + 0.1, 0.02);
      A.tween(doz.state, 'blade', b, b + 0.3, 0.55);
      // the cover is cut back by the blade; a bush goes when the blade reaches it
      A.each((now) => {
        const edge = now < a ? YARD_X : now >= b ? LOT.x0 : Math.max(LOT.x0, doz.g.position.x - BLADE);
        strip.cover.s.x1 = Math.min(YARD_X, edge);
        strip.cover.sync();
        strip.cover.visible = now < b;
        for (const bush of strip.bushes) bush.visible = now < a || (now < b && bush.position.x < edge);
      });
      // The soil the blade cuts gathers in front of it: a heap that grows all the way along the
      // strip and rides with the blade. At the end the dozer lifts its blade and backs away, the
      // heap stays where it is, and the steep side that leaned on the blade slumps.
      const pile = pushedHeap(HEAP, 1.2, 3.3, M.soil, 40 + i, { back: DOZER_BLADE.back, shift: -HEAP / 2 });
      pile.rotation.y = Math.PI; // the dozer pushes towards -x
      pile.position.set(PILE_X, 0, zr(i));
      pile.visible = false;
      g.add(pile);
      A.show(pile, a + 0.05);
      A.each((now) => {
        pile.morphTargetInfluences[0] = Math.min(1, Math.max(0, (now - b - 0.3) / 0.5));
        if (now > b) pile.position.x = PILE_X;
        if (now < a || now > b) return;
        const p = Math.min(1, Math.max(0, (xE - doz.g.position.x) / (xE - xW)));
        const q = Math.sqrt(p);
        const sx = 0.2 + 0.8 * q;
        pile.scale.set(sx, 0.1 + 0.9 * q, 0.78 + 0.22 * Math.min(1, p * 4));
        pile.position.x = doz.g.position.x - BLADE - (sx * HEAP) / 2;
      });
      piles[i] = pile;
      // back to the yard, to the head of the next strip
      if (k < VEG - 1) {
        const j = order[k + 1];
        doz.drive(b + 0.1, b + 0.1 + d.back, [[xW, zr(i)], [0, (zr(i) + zr(j)) / 2], [xE, zr(j)]], { reverse: true });
      }
      t = b + 0.1 + d.back + 0.1;
      // the gate is closed behind the dozer once it has moved off
      if (k === 0) world.gate.close(a + 2.0);
    });
    const tStripped = t;
    // the dozer waits at the back while the piles are loaded
    doz.drive(tStripped, tStripped + 2.2, [[xW, zr(0)], [-6, zr(0) + 0.3], [9, -10.4]], { reverse: true });
    label('דחפור', () => doz.g.position.clone().setY(3.4), tD.t0 + 2.0, tD.end + 0.8);
    label('להב', () => doz.g.localToWorld(new THREE.Vector3(2.6, 1.5, 0)), tP + 0.6, tP + 3.6);

    // ---- loader and truck clear the piles ------------------------------------------------
    const truck = dumpTruck(A, { paint: 'white', body: 'orange' });
    g.add(truck.g);
    world.dump = truck;
    const ld = loader(A);
    g.add(ld.g);
    world.loader = ld;
    const tL = T.loader.t0;
    const bedC = [-5.2, 4.6]; // where the truck's body will be
    world.gate.open(tL - 0.6);
    A.show(truck.g, tL - 0.4);
    truck.place(0, 78, 18.6, 180);
    truck.drive(tL - 0.4, tL + 4.4, [[78, 18.6], [30, 18.5], [20.2, 16.8], [17.5, 12], [10, 9], [0, 9.6], [-4.6, 8.4], [-5.2, 3.1]], { ease: 'out' });
    A.show(ld.g, tL + 0.4);
    ld.place(0, 46, 18.4, 180);
    const dumpAt = [bedC[0] - 3.95, bedC[1]]; // facing east, the bucket over the truck's body
    const waitAt = [dumpAt[0] - 2.6, dumpAt[1]];
    const scoopX = LOT.x0 + 1.9 + 3.55; // facing west, the bucket in the pile
    const pairs = [[7, 6], [5, 4], [3, 2], [1, 0]];
    const scoopZ = pairs.map(([p, q]) => (zr(p) + zr(q)) / 2);
    ld.drive(tL + 0.4, tL + 4.6, [[46, 18.4], [24, 18.2], [19.4, 16.2], [17.2, 12], [6, 10.4], [-4, 11.2], [scoopX + 1, scoopZ[0]], [scoopX, scoopZ[0]]], { ease: 'io' });
    world.gate.close(tL + 4.2);
    const cyc = 3.7;
    let tc = tL + 4.7;
    pairs.forEach(([p, q], k) => {
      const z = scoopZ[k];
      // into the pile: the bucket fills and rolls back
      A.tween(ld.state, 'load', tc, tc + 0.4, 1, 'lin', 0);
      A.tween(ld.state, 'tilt', tc + 0.1, tc + 0.5, 0.5);
      A.unpop(piles[p], tc + 0.1, 0.35);
      A.unpop(piles[q], tc + 0.15, 0.35);
      // back out, turning to face the truck
      ld.drive(tc + 0.5, tc + 1.75, [[scoopX, z], [scoopX + 3.4, (z + dumpAt[1]) / 2 + (z > dumpAt[1] ? 1.5 : -1.5)], waitAt], { reverse: true });
      A.tween(ld.state, 'lift', tc + 1.0, tc + 2.0, 1);
      ld.drive(tc + 1.8, tc + 2.3, [waitAt, dumpAt]);
      // tip the bucket over the body
      A.tween(ld.state, 'tilt', tc + 2.3, tc + 2.6, -0.75);
      A.tween(ld.state, 'load', tc + 2.35, tc + 2.65, 0, 'lin');
      A.tween(truck.state, 'load', tc + 2.35, tc + 2.75, (k + 1) / pairs.length, 'lin');
      ld.drive(tc + 2.75, tc + 3.15, [dumpAt, waitAt], { reverse: true });
      A.tween(ld.state, 'lift', tc + 2.8, tc + 3.6, 0);
      A.tween(ld.state, 'tilt', tc + 2.8, tc + 3.4, 0.1);
      if (k < pairs.length - 1) {
        const zn = scoopZ[k + 1];
        ld.drive(tc + 3.15, tc + cyc + 0.6, [waitAt, [waitAt[0] + 3.6, (zn + dumpAt[1]) / 2 + 1], [scoopX + 1.2, zn], [scoopX, zn]]);
        tc += cyc + 0.6;
      } else {
        tc += 3.2;
      }
    });
    const tLoaded = tc;
    label('יעה אופני', () => ld.g.position.clone().setY(4.2), tL + 3.4, T.loader.end + 1.5);
    label('משאית רכינה', () => truck.g.position.clone().setY(3.6), T.truck.t0 + 0.3, T.truck.t0 + 4);

    // both leave through the gate; the dozer grades the bare ground
    world.gate.open(tLoaded - 0.5);
    truck.drive(tLoaded, tLoaded + 4.6, [[-5.2, 3.1], [-5.0, -3], [0, -6.5], [8, -4], [14, 4], [17.4, 10.5], [17.2, 14.2], [14.5, 17.6], [6, 18.6], [-75, 18.6]], { ease: 'in' });
    A.hide(truck.g, tLoaded + 4.6);
    ld.drive(tLoaded + 0.3, tLoaded + 1.2, [waitAt, [waitAt[0] - 1.8, waitAt[1] + 1.2]], { reverse: true });
    ld.drive(tLoaded + 1.6, tLoaded + 6.2, [[waitAt[0] - 1.8, waitAt[1] + 1.2], [-4, 10], [10, 9.2], [17.4, 11.0], [17.2, 14.2], [14.5, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(ld.g, tLoaded + 6.2);
    world.gate.close(tLoaded + 6.0);

    const tG = T.level.t0 + 0.2;
    A.tween(doz.state, 'blade', tG, tG + 0.3, 0.06);
    doz.drive(tG, tG + 2.2, [[9, -10.4], [0, -9.5], [-11.5, -7.5]]);
    doz.drive(tG + 2.3, tG + 3.6, [[-11.5, -7.5], [0, -5], [10.5, -3.5]], { reverse: true });
    doz.drive(tG + 3.7, tG + 5.6, [[10.5, -3.5], [0, -1.5], [-11.5, 1.5]]);
    A.tween(doz.state, 'blade', tG + 5.6, tG + 5.9, 0.55);
    // it backs out to the yard and parks there, out of the way
    doz.drive(tG + 5.7, tG + 7.9, [[-11.5, 1.5], [2, 4.5], [14, 3], [18.6, -7.5]], { reverse: true });

    // ---- marking the excavation -----------------------------------------------------------
    const station = tripod();
    station.position.set(13.2, 0.06, 10.8);
    g.add(station);
    const surveyor = walker(A, { vest: 'vestOrange' });
    g.add(surveyor.g);
    const tM = T.mark;
    world.gate.open(tM.t0 - 1.0);
    A.span(surveyor.g, tM.t0 - 0.6, T.next.end);
    surveyor.place(0, 26, 15, 180);
    surveyor.drive(tM.t0 - 0.6, tM.t0 + 1.8, [[26, 15], [18.2, 13.6], [14.4, 11.2], [13.9, 10.8]]);
    A.pop(station, tM.t0 + 1.7);
    A.hide(station, T.next.end);
    world.gate.close(tM.t0 + 2.2);
    surveyor.drive(T.next.t0 + 1.2, T.next.end, [[13.9, 10.8], [17.6, 12.4], [18.4, 13.2]]);

    // lime lines round the top of the pit and its ramp, drawn one after the other
    const { top, ramp } = PIT;
    const outline = [
      [top.x1, ramp.z1], [top.x1, top.z1], [top.x0, top.z1], [top.x0, top.z0], [top.x1, top.z0],
      [top.x1, ramp.z0], [ramp.x1, ramp.z0], [ramp.x1, ramp.z1], [top.x1, ramp.z1],
    ];
    const lime = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 1 });
    const lines = [];
    const stakes = [];
    const since = [];
    const lens = [];
    for (let i = 0; i < outline.length - 1; i++) lens.push(Math.hypot(outline[i + 1][0] - outline[i][0], outline[i + 1][1] - outline[i][1]));
    const sum = lens.reduce((s, v) => s + v, 0);
    const tL0 = tM.t0 + 2.2;
    const tL1 = tM.end - 0.6;
    let acc = 0;
    const w = 0.09;
    const marker = walker(A, { helmet: 'helmetYellow' });
    marker.g.add(box(0.34, 0.3, 0.3, M.white, { pos: [0.75, 0.33, 0] }));
    marker.g.add(cyl(0.14, 0.06, M.black, { axis: 'z', seg: 12, pos: [0.75, 0.14, 0] }));
    marker.g.add(box(0.5, 0.03, 0.03, M.greyDark, { pos: [0.42, 0.72, 0.12], rot: [0, 0, 0.75] }));
    marker.g.add(box(0.5, 0.03, 0.03, M.greyDark, { pos: [0.42, 0.72, -0.12], rot: [0, 0, 0.75] }));
    marker.arms = { L: 0.9, R: 0.9 };
    g.add(marker.g);
    A.span(marker.g, tL0 - 2.4, T.next.end);
    marker.place(0, 18.4, 13.6, 180);
    marker.drive(tL0 - 2.4, tL0, [[18.4, 13.6], [17.2, 9], [14, 4.2], [outline[0][0] + 0.75, outline[0][1] - 1.2], [outline[0][0], outline[0][1]]]);
    for (let i = 0; i < outline.length - 1; i++) {
      const [ax, az] = outline[i];
      const [bx, bz] = outline[i + 1];
      const a = tL0 + (acc / sum) * (tL1 - tL0);
      const b = tL0 + ((acc + lens[i]) / sum) * (tL1 - tL0);
      acc += lens[i];
      const alongX = az === bz;
      // the part that runs over the gravel of the yard lies on top of it
      const yTop = Math.max(ax, bx) > YARD_X ? 0.085 : 0.03;
      const line = alongX ? stretchBox(ax, 0.005, az - w, ax, yTop, az + w, lime, { cast: false }) : stretchBox(ax - w, 0.005, az, ax + w, yTop, az, lime, { cast: false });
      g.add(line);
      A.show(line, a);
      marker.drive(a, b, [[ax, az], [bx, bz]], { ease: 'lin' });
      A.stretch(line, a, b, alongX ? (bx < ax ? { x0: bx } : { x1: bx }) : bz < az ? { z0: bz } : { z1: bz }, 'lin');
      lines.push(line);
      // a stake at each corner
      const s = stake(0.9);
      s.position.set(bx, bx > YARD_X ? 0.07 : 0.02, bz);
      g.add(s);
      A.pop(s, b - 0.1);
      stakes.push(s);
      since.push(b - 0.1);
    }
    // in the order of the outline, for the excavation to remove (`since`: when each stake is set)
    world.lime = { lines, stakes, since };
    label('סימון בסיד', new THREE.Vector3(top.x0 + 6, 0.2, top.z1), tL0 + 2.2, tM.end);

    // ---- the camera --------------------------------------------------------------------------
    const wide = { az: 30, el: 30, d: 84, at: [3, 2, 0], fov: 30 };
    cam.cut(T.start.t0 - 0.8, wide);
    cam.to(T.what.t0, T.why.end - 0.4, { az: 12, el: 12, d: 30, at: [2, 0.6, 6] });
    cam.to(tD.t0 - 0.3, tD.t0 + 3.0, { az: 24, el: 16, d: 30, at: [16.5, 1.6, 10.5] });
    // ride along the first strip beside the dozer
    // the first strip is seen from ahead of the dozer: the blade comes on with the soil heaping
    // up in front of it, and at the fence it backs away and leaves the heap there
    cam.cut(tP - 0.3, { az: 254, el: 6, d: 31, at: [xE - 1.5, 1.3, zr(order[0])] });
    cam.to(tP, tP + first.push, { az: 209, el: 21, d: 10.5, at: [xW - 1.2, 0.9, zr(order[0])] });
    cam.cut(tP + first.push + 1.05, { az: 22, el: 42, d: 78, at: [1, 0, 0] });
    cam.to(tStripped - 2.5, tStripped + 1.5, { az: 34, el: 30, d: 86, at: [2, 1, 0] });
    cam.to(tL + 1.5, tL + 5.5, { az: -28, el: 22, d: 46, at: [-8, 1.5, 4] });
    cam.to(T.truck.t0 + 1.0, T.truck.t0 + 4.5, { az: -8, el: 18, d: 36, at: [-8, 1.6, 4] });
    cam.to(tLoaded - 0.8, tLoaded + 2.4, { az: 26, el: 30, d: 84, at: [2, 1, 0] });
    cam.to(tM.t0 - 0.4, tM.t0 + 2.0, { az: 20, el: 46, d: 76, at: [1, 0, 0] });
    cam.to(T.next.t0, T.next.end + 0.6, { az: 30, el: 32, d: 82, at: [2, 1, 0] });
  },
};
