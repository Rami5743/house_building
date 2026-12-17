// Chapter 14 — the lot around the building, and moving in: the site is
// cleared, paths and parking are paved, a bin room, mailboxes and a low fence
// are built, the garden is planted, the building is inspected, and in the
// evening the lights come on.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, stretchBox } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B, LOT, GATE, CORE, floorY } from '../world/spec.js';
import { tile } from '../world/structure.js';
import { openings } from '../world/plan.js';
import { tree, car } from '../world/env.js';
import { person, walker } from '../world/people.js';
import { Mover, run } from '../world/mover.js';

const beats = [
  ['clear', 'העבודה במגרש נגמרה. מוציאים את הגדר, את המשרד ואת הציוד שנשאר.', { hold: 2 }],
  ['pave', 'את החניה ואת השביל מרצפים ב*אבנים משתלבות*: אבני ריצוף שננעלות זו בזו.', { hold: 2.5 }],
  ['extras', 'בונים חדר אשפה, תולים תיבות דואר, ומקיפים את המגרש בגדר נמוכה עם שער.', { hold: 2.5 }],
  ['garden', 'מפזרים אדמת גן, ושותלים דשא, שיחים ועצים.', { hold: 3 }],
  ['check', 'לפני שנכנסים, בודקים הכול: את השלד, החשמל, המים, המעלית וכיבוי האש.', { hold: 1.5 }],
  ['permit', 'רק אז העירייה נותנת *אישור אכלוס*: רשות לגור בבניין.', { hold: 2 }],
  ['evening', 'הדיירים נכנסים לדירות, ובערב נדלקים האורות בחלונות.', { hold: 4.5 }],
  ['recap', 'חפירה, כלונסאות ויסודות, שלד של בטון, קירות בלוקים, מערכות וגמר:', { hold: 1.5 }],
  ['end', 'ממגרש ריק ועד בית מגורים, כשנתיים של עבודה.', { hold: 5 }],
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
    const tC = T.clear.t0;
    const setup = scene.getObjectByName('setup');
    A.shrink(setup, tC + 1.0, tC + 2.6, 'y', 'io');
    A.unpop(world.bucket, tC + 1.6, 0.4);
    A.shrink(world.crane.parts.pad, tC + 2.0, tC + 2.8, 'y');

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
    const tPv = T.pave.t0;
    const parking = stretchBox(PARK[0], 0.07, PARK[3], PARK[1], PV, PARK[3], M.pavers, { cast: false });
    put(parking);
    A.show(parking, tPv + 0.6);
    A.stretch(parking, tPv + 0.6, tPv + 4.6, { z0: PARK[2] }, 'lin');
    const path = stretchBox(PATH[0], 0, PATH[3], PATH[1], PV, PATH[3], M.paversRed, { cast: false });
    put(path);
    A.show(path, tPv + 1.0);
    A.stretch(path, tPv + 1.0, tPv + 2.4, { z0: PATH[2] }, 'lin');
    const link = stretchBox(LINK[0], 0, LINK[2], LINK[0], PV, LINK[3], M.paversRed, { cast: false });
    put(link);
    A.show(link, tPv + 2.4);
    A.stretch(link, tPv + 2.4, tPv + 4.0, { x1: LINK[1] }, 'lin');
    // the landing and two steps up to the door
    const sb = new BoxBatch();
    sb.span(LAND[0], 0, LAND[2], LAND[1], B.y0, LAND[3]);
    for (const [z0, z1, h] of STEPS) sb.span(LAND[0], 0, z0, LAND[1], h, z1);
    const steps = put(sb.mesh(M.stone));
    A.grow(steps, tPv + 0.6, tPv + 1.6);
    // the bays of the parking
    const lines = new BoxBatch();
    const BAY = 2.6;
    const bayZ = (i) => -11.7 + BAY * (i + 0.5);
    for (let i = 0; i <= 9; i++) lines.span(19.8, PV, -11.7 + BAY * i - 0.05, 23.7, PV + 0.006, -11.7 + BAY * i + 0.05);
    const bays = put(lines.mesh(M.white, { cast: false }));
    A.show(bays, tPv + 5.0);
    // a plate compactor follows the paving, and a worker walks behind it
    const comp = new THREE.Group();
    comp.add(mesh(new BoxBatch().add(0, 0.05, 0, 0.75, 0.1, 0.5).build(), M.greyDark));
    comp.add(mesh(new BoxBatch().add(0.05, 0.3, 0, 0.42, 0.4, 0.38).build(), M.yellow));
    comp.add(mesh(new BoxBatch().bar([-0.3, 0.15, 0.2], [-0.85, 0.95, 0.2], 0.035).bar([-0.3, 0.15, -0.2], [-0.85, 0.95, -0.2], 0.035).add(-0.85, 0.95, 0, 0.035, 0.035, 0.44).build(), M.steelDark));
    const pusher = person();
    pusher.position.x = -1.2;
    comp.add(pusher);
    comp.rotation.y = Math.PI / 2; // facing -z
    put(comp);
    const tK0 = tPv + 1.2;
    const tK1 = tPv + 5.2;
    A.span(comp, tK0, tK1 + 0.3);
    A.each((t) => {
      if (t < tK0 || t > tK1 + 0.3) return;
      const u = Math.min(1, (t - tK0) / (tK1 - tK0));
      const z = PARK[3] - 1.2 - u * (PARK[3] - PARK[2] - 3);
      comp.position.set(17.2 + 1.6 * Math.sin(u * 14), PV + 0.012 * Math.sin(t * 60), z);
      pusher.pose({ walk: z * 2.4, armL: 1.0, armR: 1.0 });
    });
    label('אבנים משתלבות', V(21, PV, 9), tPv + 2.0, T.pave.end - 0.3);
    label('מכבש קטן', () => comp.position.clone().setY(1.2), tPv + 2.6, tK1);

    // ---- the bin room, the mailboxes, the low fence ------------------------------------------------
    const tX = T.extras.t0;
    const bin = new THREE.Group();
    {
      const [x0, x1, z0, z1] = BIN;
      const w = new BoxBatch();
      const t = 0.12;
      const h = 2.2;
      w.span(x0, 0, z0, x1, h, z0 + t).span(x0, 0, z0 + t, x0 + t, h, z1).span(x1 - t, 0, z0 + t, x1, h, z1);
      w.span(x0 + t, 0, z1 - t, x0 + 0.5, h, z1).span(x1 - 0.5, 0, z1 - t, x1 - t, h, z1).span(x0 + 0.5, 1.95, z1 - t, x1 - 0.5, h, z1);
      w.span(x0 - 0.1, h, z0 - 0.1, x1 + 0.1, h + 0.12, z1 + 0.1);
      bin.add(w.mesh(M.plaster));
      bin.add(mesh(new BoxBatch().span(x0 + t, 0, z0 + t, x1 - t, 0.03, z1).build(), M.concrete, { cast: false }));
      const body = new BoxBatch();
      const lid = new BoxBatch();
      for (const cx of [x0 + 0.85, x1 - 0.85]) {
        body.add(cx, 0.55, z0 + 0.85, 0.75, 1.0, 0.8);
        lid.add(cx, 1.08, z0 + 0.85, 0.8, 0.07, 0.86);
      }
      bin.add(body.mesh(M.green), lid.mesh(M.greyDark));
    }
    put(bin);
    A.grow(bin, tX + 0.5, tX + 1.5);
    label('חדר אשפה', V((BIN[0] + BIN[1]) / 2, 2.35, BIN[3]), tX + 1.4, T.extras.end - 0.3);
    // mailboxes on the wall beside the door
    const mb = new BoxBatch();
    const slots = new BoxBatch();
    const mz = B.z1 + 0.04;
    mb.span(1.45, 1.0, mz, 2.55, 1.62, mz + 0.14);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) slots.add(1.57 + i * 0.215, 1.17 + j * 0.3, mz + 0.141, 0.15, 0.03, 0.006);
    const mail = new THREE.Group();
    mail.add(mb.mesh(M.galv), slots.mesh(M.black, { cast: false }));
    put(mail);
    A.pop(mail, tX + 2.2);
    label('תיבות דואר', V(2.0, 1.66, mz + 0.14), tX + 2.6, T.extras.end - 0.3);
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
    A.grow(lowWall, tX + 2.8, tX + 3.8);
    A.drop(railing, tX + 3.8, tX + 4.6, 1.2);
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
    A.pop(gate, tX + 4.8);
    label('גדר ושער', V(PATH[0], RH + 0.1, FZ), tX + 5.0, T.extras.end - 0.3);

    // ---- the garden ----------------------------------------------------------------------------------
    const tG = T.garden.t0;
    const lawnRects = tile(
      [[LOT.x0 + 0.2, GATE.x0, LOT.z0 + 0.2, FZ - 0.1]],
      [[B.x0, B.x1, B.z0, B.z1], [LAND[0], LAND[1], B.z1, PATH[2]], PATH, LINK, BIN],
    );
    const layer = (y0, y1, mat) => {
      const b = new BoxBatch();
      for (const [x0, x1, z0, z1] of lawnRects) b.span(x0 - (LOT.x0 + 0.2), y0, z0, x1 - (LOT.x0 + 0.2), y1, z1);
      const m = put(b.mesh(mat, { cast: false }));
      m.position.x = LOT.x0 + 0.2;
      return m;
    };
    const earth = layer(0, 0.04, own(M.soilDeep, { color: new THREE.Color(0x6a5140) }));
    const lawn = layer(0.04, 0.075, M.grass);
    A.grow(earth, tG + 0.4, tG + 2.2, 'x', 'io');
    A.grow(lawn, tG + 2.4, tG + 4.2, 'x', 'io');
    label('אדמת גן', V(-13, 0.05, 9.5), tG + 1.2, tG + 2.6);
    const plants = [];
    const plant = (kind, s, x, z) => {
      const o = tree(kind, s, Math.floor(rnd() * 900) + 1);
      o.position.set(x, 0.06, z);
      put(o);
      plants.push([o, x]);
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
    for (let z = 9.6; z < 12; z += 1.1) plant('bush', 0.55, 1.6, z);
    for (const [o, x] of plants) A.pop(o, tG + 4.0 + ((x - LOT.x0) / 30) * 1.6 + rnd() * 0.3, 0.4);
    label('דשא', V(-5.5, 0.08, 10.4), tG + 4.2, T.garden.end - 0.3);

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
    const ground = (x, z) => (x > GATE.x0 && z < LOT.z1 ? PV : 0);
    const drive = (colour, t0, t1, bay) => {
      const c = car(colour);
      put(c);
      const m = run(A, new Mover(c, { ground, length: 2.6 }));
      m.kind = 'car';
      const z = bayZ(bay);
      m.place(0, 70, 18.6, 180);
      A.show(c, t0);
      m.drive(t0, t1, [[70, 18.6], [30, 18.6], [21.5, 17.6], [18.0, 14], [17.2, z + 6.5], [18.3, z + 1.4], [21.9, z]], { ease: 'out' });
      return c;
    };
    drive(0xb23a34, tE - 1.5, tE + 3.2, 5);
    drive(0x3d5f8f, tE + 0.3, tE + 5.0, 3);
    const still = put(car(0xd8d8d4));
    still.position.set(21.9, PV, bayZ(7));
    A.show(still, T.permit.end - 0.1);
    const stepsY = (x, z) => (z < LAND[3] ? B.y0 : z < 8.7 ? 0.2 : z < 9.0 ? 0.1 : z < LOT.z1 ? PV : 0.14);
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
    cam.cut(tC - 0.2, { az: 30, el: 22, d: 72, at: [4, 3, 1], fov: 30 });
    cam.to(tC, T.clear.end - 0.3, { az: 22, el: 24, d: 68, at: [4, 3, 1] }, 'lin');
    cam.to(tPv, tPv + 2.2, { az: 30, el: 32, d: 50, at: [12, 0, 4] });
    cam.to(tPv + 2.4, T.pave.end - 0.3, { az: 22, el: 32, d: 48, at: [12, 0, 3] }, 'lin');
    cam.to(tX, tX + 2.0, { az: 8, el: 20, d: 30, at: [7.5, 1.2, 10] });
    cam.to(tX + 2.2, T.extras.end - 0.3, { az: -8, el: 18, d: 30, at: [5.5, 1.2, 10] }, 'lin');
    cam.to(tG, tG + 2.4, { az: -36, el: 28, d: 64, at: [-1, 2, 1] });
    cam.to(tG + 2.6, T.garden.end - 0.3, { az: -26, el: 26, d: 62, at: [-1, 2, 1] }, 'lin');
    cam.to(tCh, tCh + 2.2, { az: -22, el: 16, d: 58, at: [0, 7.5, 2] });
    cam.to(tCh + 2.4, T.permit.end - 0.3, { az: -6, el: 14, d: 54, at: [1, 7, 2] }, 'lin');
    cam.to(tE, tE + 2.4, { az: 20, el: 18, d: 56, at: [6, 4, 5] });
    cam.to(tE + 2.6, T.evening.end - 0.3, { az: 10, el: 15, d: 58, at: [3, 6.5, 3] }, 'lin');
    cam.to(T.recap.t0, T.end.end, { az: -22, el: 12, d: 78, at: [0, 8, 1] }, 'io');
  },
};
