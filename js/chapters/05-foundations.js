// Chapter 5 — pile caps and ground beams: lean concrete on the floor of the
// pit, formwork, cages, a pour through a boom pump, curing, stripping and
// waterproofing. The result is a grid of concrete that ties the piles together.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, stretchBox, cyl, mesh, rng, merged, tube } from '../world/geo.js';
import { own } from '../world/mats.js';
import { PIT, PILES, PILE, FOUND, GROUND_BEAMS, COLUMNS, MAMAD, CORE, SEWER } from '../world/spec.js';
import { foundationPlan } from '../world/foundation.js';
import { concretePump, mixerTruck, craneTruck } from '../world/vehicles.js';
import { person, walker, waterSpray } from '../world/people.js';
import { wheelbarrow } from '../world/logistics.js';

const beats = [
  ['start', 'הכלונסאות עומדים באדמה. עכשיו צריך לחבר אותם זה לזה, ואל הבניין.'],
  ['plan', 'על כל כלונס ייבנה *ראש כלונס*, גוש בטון רחב. ביניהם יעברו *קורות יסוד*.', { hold: 1 }],
  ['trim', 'קודם מסתתים את ראש כל כלונס: שוברים אותו, עד שמגיעים לבטון חזק ונקי.', { hold: 5.5 }],
  ['pump', '*משאבת בטון* נעמדת בחצר, ופותחת זרוע ארוכה מעל הבור.', { hold: 5.5 }],
  ['lean', 'דרכה יוצקים שכבה דקה של *בטון רזה*, בטון חלש וזול. זה משטח ישר ונקי לעבודה.', { hold: 2.5 }],
  ['form', 'עכשיו בונים *טפסנות*: תבניות מלוחות עץ, שלתוכן ייצקו את הבטון.', { hold: 5.5 }],
  ['rebar', 'בתוך התבניות קושרים כלובי פלדה, ומחברים אותם לקוצים של הכלונסאות.', { hold: 4.5 }],
  ['starters', 'במקום שבו יעמדו עמודים וקירות, משאירים קוצים חדשים שפונים למעלה.', { hold: 1 }],
  ['pour', 'מערבל אחרי מערבל שופך בטון אל המשאבה, והזרוע ממלאת את התבניות.', { hold: 4 }],
  ['vib', 'פועל מכניס לבטון *מרטט*: מוט רועד, שמוציא ממנו את בועות האוויר.', { hold: 3.5 }],
  ['cure', 'בימים הראשונים מרטיבים את הבטון, כדי שלא יתייבש מהר וייסדק. זו ה*אשפרה*.', { hold: 1 }],
  ['strip', 'אחרי כמה ימים מפרקים את התבניות. רשת של בטון מחברת עכשיו את כל הכלונסאות.', { hold: 2 }],
  ['seal', 'לסיום מורחים על הבטון *זפת* שחורה, שלא נותנת למים שבאדמה להיכנס אליו.', { hold: 5 }],
];

const BANDS = 8;
const BX0 = -10.4;
const BW = 20.8 / BANDS;
const band = (x) => Math.min(BANDS - 1, Math.max(0, Math.floor((x - BX0) / BW)));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export default {
  id: 'foundations',
  number: 5,
  title: 'ראשי כלונסאות וקורות יסוד',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'foundations';
    scene.add(g);
    const F = -PIT.depth;
    const plan = foundationPlan();
    const Y0 = plan.y0;
    const Y1 = plan.y1;
    const HF = Y1 - Y0;
    const [px, pz] = [0, -0.4]; // the pile that is shown from close by

    // ---- the roller leaves --------------------------------------------------------------
    const tS = T.start.t0;
    const rl = world.roller;
    world.gate.open(tS + 0.6);
    rl.drive(tS + 0.4, tS + 6.4, [[20.3, -7.5], [19.9, -3], [18.6, 5], [18.3, 11], [17.4, 14.3], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(rl.g, tS + 6.4);

    // ---- what is going to be built, in orange ---------------------------------------------
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffa033, emissive: 0x7a3d05, roughness: 0.8, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    const gb = new BoxBatch();
    for (const [x0, x1, z0, z1] of plan.rects) gb.span(x0, Y0, z0, x1, Y1, z1);
    const ghost = mesh(gb.build(), ghostMat, { cast: false, receive: false });
    ghost.renderOrder = 30;
    ghost.visible = false;
    g.add(ghost);
    const tPl = T.plan.t0;
    A.show(ghost, tPl + 0.3);
    A.tween(ghostMat, 'opacity', tPl + 0.3, tPl + 1.3, 0.7, 'io', 0);
    A.tween(ghostMat, 'opacity', T.plan.end - 1.3, T.plan.end - 0.6, 0);
    A.hide(ghost, T.plan.end - 0.6);
    label('ראש כלונס', new THREE.Vector3(-9.8, Y1 + 0.4, -6.8), tPl + 1.2, T.plan.end - 0.9);
    label('קורת יסוד', new THREE.Vector3(2.5, Y1 + 0.4, -6.8), tPl + 3.4, T.plan.end - 0.9);

    // ---- trimming the head of a pile -------------------------------------------------------
    // The top of every pile stands out of the ground as a rough stub of weak concrete, mixed with
    // soil. A worker breaks it off piece by piece. What is left is a low head of clean, sound
    // concrete with the bars standing out of it. The rubble is cleared away in a barrow.
    const tT = T.trim.t0;
    {
    const SH = PILE.stub;
    const KEEP = PILE.keep;
    const tCut0 = tT + 0.5;
    const tCut1 = tT + 4.9;
    const tClr0 = tT + 5.8; // the rubble goes into the barrow
    const tClr1 = tT + 7.6;
    const LAYERS = 3;
    const WEDGES = 5;
    const NCH = LAYERS * WEDGES;
    const cutAt = (i) => tCut0 + ((tCut1 - tCut0) * i) / NCH;
    const stub0 = world.piles[0].stub;
    A.hide(stub0, tT - 0.6); // from here on it is made of the pieces below
    const rnd = rng(31);
    // the barrow stands west of the pile; its tray is where the rubble goes
    const PARK = [px - 2.5, pz + 0.85];
    const TRAY = new THREE.Vector3(PARK[0] + 0.32 + 0.85, F + 0.62, PARK[1]);
    const pieces = [];
    const hL = (SH - KEEP) / LAYERS;
    for (let L = 0; L < LAYERS; L++) {
      for (let w = 0; w < WEDGES; w++) {
        const i = L * WEDGES + w;
        const a0 = (w / WEDGES) * Math.PI * 2 + L * 0.5;
        const yL = SH - (L + 1) * hL; // layers go from the top down
        const da = (Math.PI * 2) / WEDGES;
        const sector = new THREE.Shape();
        sector.moveTo(0, 0);
        sector.absarc(0, 0, PILE.r + 0.03, a0, a0 + da, false);
        sector.closePath();
        const geo = new THREE.ExtrudeGeometry(sector, { depth: hL, bevelEnabled: false, curveSegments: 4 });
        geo.rotateX(-Math.PI / 2); // the sector lies flat, hL high
        geo.translate(0, -hL / 2, 0);
        const piece = new THREE.Mesh(geo, world.stubMat);
        piece.castShadow = true;
        piece.receiveShadow = true;
        piece.visible = false;
        g.add(piece);
        // it breaks off, falls outwards and lies beside the pile as rubble
        const am = a0 + da / 2;
        const far = 0.3 + rnd() * 0.32;
        pieces.push({
          m: piece,
          from: new THREE.Vector3(px, F + yL + hL / 2, pz),
          rest: new THREE.Vector3(px + Math.cos(am) * far, F + 0.06, pz - Math.sin(am) * far),
          rx: (rnd() - 0.5) * 2.4,
          rz: (rnd() - 0.5) * 2.4,
          t0: cutAt(i),
          t1: tClr0 + ((tClr1 - tClr0 - 0.3) * i) / (NCH - 1), // when it is thrown into the barrow
        });
      }
    }
    // small chips fly off as he works
    const chips = [];
    for (let i = 0; i < 12; i++) {
      const a = rnd() * 6.283;
      const rr = 0.45 + rnd() * 0.5;
      const s = 0.04 + rnd() * 0.04;
      const c = mesh(new BoxBatch().add(0, s / 2, 0, s * 1.4, s, s, a).build(), world.stubMat);
      c.visible = false;
      g.add(c);
      chips.push({ m: c, x: px + Math.cos(a) * rr, z: pz + Math.sin(a) * rr, t0: tCut0 + ((tCut1 - tCut0) * (i + 0.5)) / 12, t1: tClr0 + 0.3 + ((tClr1 - tClr0) * i) / 12 });
    }
    const _p = new THREE.Vector3();
    A.each((t) => {
      for (const q of pieces) {
        q.m.visible = t >= tT - 0.6 && t < q.t1 + 0.3;
        if (!q.m.visible) continue;
        const f = Math.min(1, Math.max(0, (t - q.t0) / 0.32));
        q.m.position.lerpVectors(q.from, q.rest, f * f);
        q.m.rotation.set(q.rx * f, 0, q.rz * f);
        q.m.scale.y = 1 - 0.3 * f;
        if (t > q.t1) {
          const k = (t - q.t1) / 0.3;
          q.m.position.lerpVectors(q.rest, TRAY, k);
          q.m.position.y += Math.sin(k * Math.PI) * 0.45;
        }
      }
      for (const c of chips) {
        c.m.visible = t >= c.t0 && t < c.t1;
        if (c.m.visible) c.m.position.set(c.x, F + 0.3 * Math.max(0, 1 - (t - c.t0) / 0.25) ** 2, c.z);
      }
    });
    // the breaker stands on what is left of the stub, and goes down with it
    const breaker = new THREE.Group();
    const bk = new BoxBatch();
    bk.add(0, 0.62, 0, 0.16, 0.5, 0.2); // body
    bk.add(0, 0.9, 0, 0.08, 0.08, 0.5); // handles
    breaker.add(bk.mesh(M.yellow));
    breaker.add(mesh(new BoxBatch().add(0, 0.2, 0, 0.04, 0.4, 0.04).build(), M.steelDark));
    breaker.rotation.z = -0.16;
    const trimmer = person({ vest: 'vestOrange', helmet: 'helmetYellow' });
    trimmer.position.set(px + 0.74, F, pz + 0.12);
    trimmer.rotation.y = Math.PI;
    trimmer.pose({ armL: 0.75, armR: 0.75 });
    g.add(breaker, trimmer);
    A.span(breaker, tT - 0.6, T.trim.end + 0.3);
    A.span(trimmer, tT - 0.6, T.trim.end + 0.3);
    A.each((t) => {
      if (!breaker.visible) return;
      const on = t > tCut0 - 0.2 && t < tCut1 + 0.2;
      const done = Math.min(1, Math.max(0, (t - tCut0) / (tCut1 - tCut0)));
      const layer = Math.min(LAYERS, Math.floor(done * LAYERS + 1e-6));
      const top = SH - layer * hL;
      // when he is done he sets the breaker down beside him
      const away = Math.min(1, Math.max(0, (t - tCut1 - 0.3) / 0.5));
      const e = away * away * (3 - 2 * away);
      // (he lays it on the ground behind him, away from the camera, so the clean head is seen)
      breaker.position.set(
        px + 0.14 + 0.36 * e,
        F + top * (1 - e) + 0.09 * e + (on ? Math.abs(Math.sin(t * 55)) * 0.03 : 0.03 * (1 - e)) + Math.sin(e * Math.PI) * 0.35,
        pz + 0.12 - 0.74 * e,
      );
      breaker.rotation.z = -0.16 - (Math.PI / 2 - 0.16) * e;
      const arm = (0.75 - (SH - top) * 0.9) * (1 - e) + 0.12 * e;
      trimmer.pose({ armL: arm, armR: arm });
      trimmer.rotation.y = Math.PI - 0.6 * e;
    });
    // a second worker brings a barrow, throws the rubble into it and wheels it away
    const barrow = wheelbarrow();
    const rubble = mesh(new BoxBatch().add(0.85, 0.6, 0, 0.64, 0.1, 0.44).add(0.8, 0.68, 0.03, 0.4, 0.08, 0.3, 0.4).build(), world.stubMat);
    barrow.add(rubble);
    g.add(barrow);
    const hp = walker(A, { vest: 'vest', helmet: 'helmetYellow', ground: () => F });
    g.add(hp.g);
    const tH0 = tT + 2.6;
    const KN = [px - 0.9, pz - 0.8]; // where he kneels, across the pile from the camera
    A.span(hp.g, tH0, T.trim.end + 2.6);
    A.span(barrow, tH0, T.trim.end + 2.6);
    hp.place(0, px - 9, pz + 1.6, 0);
    hp.drive(tH0, tT + 4.9, [[px - 9, pz + 1.6], [px - 5.5, pz + 0.85], PARK]);
    hp.drive(tT + 5.0, tT + 5.7, [PARK, [px - 2.3, pz - 0.35], KN]);
    hp.drive(tT + 7.75, tT + 8.5, [KN, [px - 2.2, pz - 0.5], [px - 3.0, pz + 0.6], PARK]);
    const tOut = tT + 8.6;
    hp.drive(tOut, T.trim.end + 2.6, [PARK, [px - 1.6, pz + 1.3], [px + 0.5, pz + 3.2], [px + 5, pz + 4.6], [px + 10, pz + 4.6]], { ease: 'in' });
    A.each((t) => {
      if (!barrow.visible) return;
      const pushing = t < tT + 4.95 || t > tOut;
      const kneeling = t > tT + 5.7 && t < tT + 7.75;
      if (pushing) {
        const ry = hp.g.rotation.y;
        barrow.position.set(hp.g.position.x + Math.cos(ry) * 0.32, F, hp.g.position.z - Math.sin(ry) * 0.32);
        barrow.rotation.y = ry;
      } else {
        barrow.position.set(PARK[0] + 0.32, F, PARK[1]);
        barrow.rotation.y = 0;
      }
      hp.arms.L = hp.arms.R = pushing ? 0.3 : null;
      const k = Math.min(1, Math.max(0, (t - tT - 5.7) / 0.25)) * Math.min(1, Math.max(0, (tT + 7.75 - t) / 0.25));
      if (kneeling) {
        const toss = 0.5 + 0.6 * Math.abs(Math.sin((t - tClr0) * 7.2));
        hp.g.pose({ walk: 0, kneel: k, ground: F, armL: 0.9, armR: toss });
        hp.g.rotation.y = Math.atan2(-(pz - KN[1]), px - KN[0]);
      } else {
        hp.g.pose({ kneel: 0, ground: F });
      }
      const n = pieces.filter((q) => t > q.t1 + 0.3).length / NCH;
      rubble.visible = n > 0;
      rubble.scale.y = 0.3 + 0.7 * n;
      rubble.position.y = 0.6 * (1 - rubble.scale.y) * 0.9;
    });
    // The trimmed heads stand a little above the floor of the pit, to sit inside the cap later.
    // Their sides are still stained by the soil; the broken top is clean, pale concrete with the
    // stones of the mix showing in it.
    const cleanMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.9 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a82, roughness: 1 });
    const sideGeo = new THREE.CylinderGeometry(PILE.r, PILE.r, KEEP, 20);
    sideGeo.translate(0, KEEP / 2, 0);
    const topGeo = new THREE.CircleGeometry(PILE.r - 0.004, 24);
    topGeo.rotateX(-Math.PI / 2);
    topGeo.translate(0, KEEP + 0.004, 0);
    const stones = new BoxBatch();
    for (let i = 0; i < 22; i++) {
      const a = rnd() * 6.283;
      const rr = Math.sqrt(rnd()) * (PILE.r - 0.05);
      const s = 0.018 + rnd() * 0.022;
      if (Math.abs(rr - 0.21) < 0.035) continue; // the bars stand there
      stones.add(Math.cos(a) * rr, KEEP + 0.006, Math.sin(a) * rr, s * 1.3, 0.006, s, rnd() * 3);
    }
    const head0 = new THREE.Group();
    head0.add(mesh(sideGeo, world.stubMat), mesh(topGeo, cleanMat, { cast: false }), stones.mesh(stoneMat, { cast: false }));
    head0.position.set(px, F, pz);
    g.add(head0);
    A.show(head0, tT - 0.6);
    const others = new THREE.Group();
    for (const [x, z] of PILES) {
      if (x === px && z === pz) continue;
      others.add(mesh(sideGeo, world.stubMat, { pos: [x, F, z] }), mesh(topGeo, cleanMat, { pos: [x, F, z], cast: false }));
    }
    const othersM = merged(others);
    g.add(othersM);
    A.show(othersM, T.trim.end);
    for (const p of world.piles.slice(1)) A.hide(p.stub, T.trim.end);
    label('ראש הכלונס: בטון חלש', new THREE.Vector3(px - 0.2, F + SH, pz), tT + 0.3, tCut0 + (tCut1 - tCut0) * 0.45);
    label('בטון חזק ונקי', new THREE.Vector3(px - 0.08, F + KEEP + 0.02, pz + 0.05), tClr1 + 0.2, T.trim.end - 0.2);
    }

    // ---- the pump ------------------------------------------------------------------------------
    const tPu = T.pump.t0;
    const pump = concretePump(A, {});
    g.add(pump.g);
    world.pump = pump;
    const PUMP = [18.8, -3];
    const inPath = [[60, 18.6], [30, 18.5], [22.5, 17.2], [18.5, 13.5], [18.8, 7], PUMP];
    A.show(pump.g, tPu - 3.0);
    pump.place(0, 60, 18.6, 180);
    pump.drive(tPu - 3.0, tPu + 1.4, inPath, { ease: 'io' });
    A.tween(pump.state, 'legs', tPu + 1.5, tPu + 2.5, 1, 'io', 0);
    label('משאבת בטון', () => pump.g.position.clone().add(new THREE.Vector3(0, 4.9, 0)), tPu + 0.6, tPu + 4.2);
    const tgt = pump.boom.target;
    const boom = (t0, t1, to) => A.tween(pump.boom, 'on', t0, t1, to);

    // ---- lean concrete ----------------------------------------------------------------------------
    const tL = T.lean.t0;
    const SA = FOUND.slabArea;
    const leanMat = own(M.leanConcrete, { color: new THREE.Color(0.62, 0.62, 0.6), roughness: 0.4 });
    const lean = stretchBox(SA.x0, F, SA.z0, SA.x0, Y0, SA.z1, leanMat, { cast: false });
    lean.visible = false;
    g.add(lean);
    const lp = { v: 0 };
    const tL0 = tL + 0.6;
    const tL1 = T.lean.end - 1.2;
    const leanAt = (v, out) => out.set(SA.x0 + (SA.x1 - SA.x0) * v + 0.2, Y0 + 0.5, 6.6 * Math.sin(v * Math.PI * 9));
    boom(tPu + 2.4, T.pump.end - 0.3, 1);
    A.tween(lp, 'v', tL0, tL1, 1, 'lin', 0);
    A.show(lean, tL0);
    A.stretch(lean, tL0, tL1, { x1: SA.x1 }, 'lin');
    A.tween(pump.state, 'flow', tL0 - 0.2, tL0 + 0.2, 1, 'io', 0);
    A.tween(pump.state, 'flow', tL1, tL1 + 0.3, 0);
    for (const k of ['r', 'g', 'b']) A.tween(leanMat.color, k, tL1, tL1 + 4, 1, 'io');
    A.tween(leanMat, 'roughness', tL1, tL1 + 4, 0.95);
    label('בטון רזה', new THREE.Vector3(-6, Y0 + 0.2, 2), tL + 3.2, T.lean.end);
    const tF = T.form.t0;
    boom(tL1 + 0.5, tF + 2.6, 0);

    // ---- formwork: built by hand, sheet by sheet ---------------------------------------------------
    // The forms of one cap are shown from close by: two carpenters carry a sheet with its studs, stand
    // it on the line, and it is propped from behind. Then the rest rises, band after band.
    const forms = [];
    const coats = [];
    const HP = HF + 0.07; // height of a sheet
    const DEMO = [-9.8, 6.8];
    const tCutF = tF + 5.4; // the close view ends
    // the parts of the form along one edge, about (ox, oz): sheet and studs, and walers and props
    const edgeParts = (e, ply, studs, props, ox = 0, oz = 0) => {
      const mx = (e.a[0] + e.b[0]) / 2 - ox;
      const mz = (e.a[1] + e.b[1]) / 2 - oz;
      const [nx, nz] = e.n;
      const alongX = nx === 0;
      const yc = HP / 2; // relative to Y0
      const size = (t, h, len = e.len) => (alongX ? [len, h, t] : [t, h, len]);
      ply.add(mx + nx * 0.011, yc, mz + nz * 0.011, ...size(0.022, HP));
      const n = Math.max(1, Math.round(e.len / 0.6));
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * e.len;
        studs.add(mx + (alongX ? u : 0) + nx * 0.062, yc, mz + (alongX ? 0 : u) + nz * 0.062, ...size(0.08, HP, 0.06));
      }
      for (const y of [0.3, 1.15]) props.add(mx + nx * 0.125, y, mz + nz * 0.125, ...size(0.05, 0.1));
      if (e.len >= 1.0) {
        const nb = Math.max(1, Math.round(e.len / 2.0));
        for (let k = 0; k < nb; k++) {
          const u = ((k + 0.5) / nb - 0.5) * e.len;
          const bx = mx + (alongX ? u : 0);
          const bz = mz + (alongX ? 0 : u);
          if (plan.inside(bx + ox + nx * 0.8, bz + oz + nz * 0.8) || plan.inside(bx + ox + nx * 1.5, bz + oz + nz * 1.5)) continue;
          props.bar([bx + nx * 0.16, 1.1, bz + nz * 0.16], [bx + nx * 0.7, 0.03, bz + nz * 0.7], 0.05, 0.07);
          props.add(bx + nx * 0.74, 0.08, bz + nz * 0.74, 0.07, 0.16, 0.07);
        }
      }
    };
    const isDemo = (e) => e.len > 0.9 && Math.hypot((e.a[0] + e.b[0]) / 2 - DEMO[0], (e.a[1] + e.b[1]) / 2 - DEMO[1]) < 0.7;
    const rests = [];
    for (let i = 0; i < BANDS; i++) {
      const ply = new BoxBatch();
      const wood = new BoxBatch();
      const coat = new BoxBatch();
      for (const e of plan.edges) {
        const mx = (e.a[0] + e.b[0]) / 2;
        const mz = (e.a[1] + e.b[1]) / 2;
        if (band(mx) !== i) continue;
        const [nx, nz] = e.n;
        const size = (t, h, len) => (nx === 0 ? [len, h, t] : [t, h, len]);
        coat.add(mx + nx * 0.005, (HF - 0.01) / 2, mz + nz * 0.005, ...size(0.012, HF - 0.01, e.len + 0.02));
        if (!isDemo(e)) edgeParts(e, ply, wood, wood);
      }
      const fg = new THREE.Group();
      const rest = new THREE.Group();
      rest.add(ply.mesh(M.formFace), wood.mesh(M.wood));
      fg.add(rest);
      fg.position.y = Y0;
      g.add(fg);
      forms.push(fg);
      rests.push(rest);
      const cm = coat.mesh(M.bitumen, { cast: false });
      cm.position.y = Y0;
      cm.visible = false;
      g.add(cm);
      coats.push(cm);
    }
    A.grow(rests[0], tF + 3.9, tF + 5.1, 'y');
    A.stagger(BANDS - 1, tCutF + 0.4, T.form.end - 0.8, (i, a, b) => A.grow(rests[i + 1], a, a + Math.min(1.4, b - a), 'y'), 0.55);
    label('טפסנות', new THREE.Vector3(DEMO[0], Y1 + 0.5, DEMO[1]), tF + 3.9, T.form.end);

    // a stack of sheets and timber, in the cell beside the cap
    {
      const st = new BoxBatch();
      for (let k = 0; k < 7; k++) st.add(-6.9 + (k % 2) * 0.03, 0.02 + k * 0.026, 3.2 + (k % 3) * 0.02, HP, 0.022, 1.1);
      const tb = new BoxBatch();
      for (let k = 0; k < 9; k++) tb.add(-6.9, 0.04 + Math.floor(k / 3) * 0.075, 4.25 + (k % 3) * 0.12, 2.4, 0.07, 0.1);
      const stack = new THREE.Group();
      stack.add(st.mesh(M.formFace), tb.mesh(M.wood));
      stack.position.y = Y0;
      g.add(stack);
      A.span(stack, tF - 0.3, tCutF);
    }

    // the two sheets of the cap that are carried in: [edge test, lead path, follower path, start, arrive]
    const carpenters = [];
    const demoJobs = [
      {
        // the west side
        pick: (e) => e.n[0] !== 0,
        lead: [[-8.6, 5.3], [-9.7, 5.3], [-10.5, 5.5], [-10.72, 6.3], [-10.72, 7.2]],
        tail: [[-7.2, 5.3], [-8.4, 5.3], [-9.6, 5.3], [-10.45, 5.4], [-10.72, 6.2]],
        t0: tF + 0.2,
        t1: tF + 1.9,
        face: [-90, 0],
      },
      {
        // the south side
        pick: (e) => e.n[0] === 0,
        lead: [[-8.3, 4.2], [-8.4, 5.6], [-8.6, 6.9], [-9.3, 7.62], [-10.3, 7.72]],
        tail: [[-8.3, 2.8], [-8.3, 4.2], [-8.45, 5.7], [-8.65, 6.9], [-9.3, 7.72]],
        t0: tF + 1.3,
        t1: tF + 3.0,
        face: [180, 90],
      },
    ];
    for (const job of demoJobs) {
      const e = plan.edges.find((x) => isDemo(x) && job.pick(x));
      if (!e) continue;
      const ox = (e.a[0] + e.b[0]) / 2;
      const oz = (e.a[1] + e.b[1]) / 2;
      const ply = new BoxBatch();
      const studs = new BoxBatch();
      const props = new BoxBatch();
      edgeParts(e, ply, studs, props, ox, oz);
      const sheet = new THREE.Group();
      sheet.add(ply.mesh(M.formFace), studs.mesh(M.wood));
      const prop = props.mesh(M.wood);
      prop.position.set(ox, 0, oz);
      forms[0].add(sheet, prop);
      A.show(sheet, tF - 0.3);
      A.pop(prop, job.t1 + 0.55, 0.3);
      const pair = [job.lead, job.tail].map((path, k) => {
        const w = walker(A, { vest: k ? 'vestOrange' : 'vest', helmet: 'helmetYellow', ground: () => Y0 });
        g.add(w.g);
        A.span(w.g, tF - 0.3, tCutF);
        w.place(0, path[0][0], path[0][1], job.face[0]);
        w.drive(job.t0, job.t1, path, { ease: 'io' });
        const [x1, z1] = path[path.length - 1];
        w.spin(job.t1 + 0.05, job.t1 + 0.4, x1, z1, job.face[0], job.face[1]);
        w.arms = { L: 0.55, R: 0.55 };
        carpenters.push({ w, t1: job.t1, k });
        return w;
      });
      // the sheet rides between the two until they set it down on its line
      const [la, ta] = [job.lead[job.lead.length - 1], job.tail[job.tail.length - 1]];
      const yaw1 = Math.atan2(-(la[1] - ta[1]), la[0] - ta[0]);
      A.each((t) => {
        if (!sheet.visible) return;
        const pa = pair[0].g.position;
        const pb = pair[1].g.position;
        const u = smooth((t - job.t1) / 0.3);
        let yaw = Math.atan2(-(pa.z - pb.z), pa.x - pb.x) - yaw1;
        if (yaw > Math.PI) yaw -= 2 * Math.PI;
        if (yaw < -Math.PI) yaw += 2 * Math.PI;
        sheet.position.set((pa.x + pb.x) / 2 + (ox - (pa.x + pb.x) / 2) * u, 0.16 * (1 - u), (pa.z + pb.z) / 2 + (oz - (pa.z + pb.z) / 2) * u);
        sheet.rotation.y = yaw * (1 - u);
      });
    }
    // once a sheet stands, one of the pair nails it
    A.each((t) => {
      for (const { w, t1, k } of carpenters) {
        if (!w.g.visible) continue;
        const on = t > t1 + 0.5;
        w.arms.L = on ? 0.9 : 0.55;
        w.arms.R = on ? (k ? 0.9 : 1.0 + 0.45 * Math.sin(t * 13)) : 0.55;
      }
    });

    // two steel fixers by the cap that is shown from close by
    const fixers = [[-3.9, 1.15], [-3.9, -1.1]].map(([x, z], i) => {
      const p = person({ vest: i ? 'vestOrange' : 'vest', helmet: 'helmetYellow' });
      p.position.set(x, Y0, z);
      p.rotation.y = Math.atan2(z, -5 - x);
      g.add(p);
      A.span(p, T.rebar.t0 + 5.0, T.pour.t0 - 0.3);
      return p;
    });
    A.each((t) => {
      fixers.forEach((p, i) => {
        if (!p.visible) return;
        const w = Math.sin(t * (9 + i * 2) + i * 1.7);
        p.pose({ armL: 0.8 + 0.12 * w, armR: 0.9 + 0.3 * w });
      });
    });

    // ---- reinforcement ---------------------------------------------------------------------------
    const tR = T.rebar.t0;
    const cages = [];
    const yb = 0.07;
    const yt = HF - 0.07;
    for (let i = 0; i < BANDS; i++) {
      // tied in place, in three steps: the bottom bars, the stirrups, the top bars
      const lo = new BoxBatch();
      const mid = new BoxBatch();
      const hi = new BoxBatch();
      const at = (y) => (y <= yb + 0.07 ? lo : y >= yt - 0.01 ? hi : mid);
      const bx0 = i === 0 ? -99 : BX0 + i * BW;
      const bx1 = i === BANDS - 1 ? 99 : BX0 + (i + 1) * BW;
      for (const [x0, z0, x1, z1] of GROUND_BEAMS) {
        const alongX = z0 === z1;
        let a = alongX ? Math.max(x0, bx0) : z0;
        let c = alongX ? Math.min(x1, bx1) : z1;
        if (!alongX && (x0 < bx0 || x0 >= bx1)) continue;
        if (c - a < 0.05) continue;
        const len = c - a;
        const mc = (a + c) / 2;
        for (const u of [-0.14, 0.14]) {
          for (const y of [yb, HF / 2, yt]) {
            if (alongX) at(y).add(mc, y, z0 + u, len, 0.026, 0.026);
            else at(y).add(x0 + u, y, mc, 0.026, 0.026, len);
          }
        }
        for (let s = Math.ceil(a / 0.3) * 0.3; s < c; s += 0.3) {
          for (const u of [-0.16, 0.16]) {
            if (alongX) mid.add(s, HF / 2, z0 + u, 0.016, yt - yb + 0.05, 0.016);
            else mid.add(x0 + u, HF / 2, s, 0.016, yt - yb + 0.05, 0.016);
          }
          for (const y of [yb - 0.02, yt + 0.02]) {
            if (alongX) at(y).add(s, y, z0, 0.016, 0.016, 0.34);
            else at(y).add(x0, y, s, 0.34, 0.016, 0.016);
          }
        }
      }
      for (const [x, z] of PILES) {
        if (band(x) !== i) continue;
        const h = FOUND.cap / 2 - 0.08;
        for (const [ux, uz] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) mid.add(x + ux * h, HF / 2, z + uz * h, 0.026, yt - yb, 0.026);
        for (const y of [yb, HF * 0.36, HF * 0.66, yt]) {
          for (const s of [-1, 1]) {
            at(y).add(x, y, z + s * (h + 0.02), 2 * h + 0.06, 0.018, 0.018);
            at(y).add(x + s * (h + 0.02), y, z, 0.018, 0.018, 2 * h + 0.06);
          }
        }
        for (const u of [-0.3, 0, 0.3]) {
          lo.add(x + u, yb + 0.03, z, 0.022, 0.022, 2 * h);
          lo.add(x, yb + 0.055, z + u, 2 * h, 0.022, 0.022);
        }
      }
      const cg = new THREE.Group();
      cg.add(lo.mesh(M.rebar), mid.mesh(M.rebar), hi.mesh(M.rebar));
      cg.position.y = Y0;
      g.add(cg);
      cages.push(cg);
    }
    const tTie = tR + 5.3; // after the bars were lowered into the pit
    const tieOrder = [2, 1, 3, 0, 4, 5, 6, 7];
    A.stagger(BANDS, tTie, T.rebar.end - 2.0, (k, a) => {
      const [lo, mid, hi] = cages[tieOrder[k]].children;
      A.drop(lo, a, a + 0.4, 0.4);
      A.grow(mid, a + 0.5, a + 1.4, 'y');
      A.drop(hi, a + 1.45, a + 1.85, 0.35);
    }, 0.3);
    label('כלוב פלדה', new THREE.Vector3(-5, Y1 + 0.35, 0), T.rebar.end - 2.6, T.rebar.end);

    // sleeves for the sewage pipes: short wide pipes across the forms, tied to the cages
    const sleeves = new THREE.Group();
    for (const sx of [-1, 1]) {
      for (const [x, z, axis] of SEWER.sleeves) {
        // hollow: it sticks out of the beam on both sides, and the bore is closed where the beam's concrete is drawn
        const d = FOUND.beam / 2 + 0.012;
        sleeves.add(tube(0.115, 0.093, FOUND.beam + 0.2, M.grey, { axis, plug: [-d, d], pos: [sx * x, SEWER.y, z] }));
      }
    }
    g.add(sleeves);
    A.pop(sleeves, T.rebar.end - 1.6);

    // the bars come on a crane truck, which lowers them into the pit in a bundle
    {
      const truck = craneTruck(A, { paint: 'white' });
      g.add(truck.g, truck.world);
      const park = [16.0, 6.9];
      const tIn = tF + 5.0;
      A.show(truck.g, tIn);
      truck.place(0, 60, 18.6, 180);
      truck.drive(tIn, tIn + 4.2, [[60, 18.6], [30, 18.5], [22.5, 17.4], [19.2, 15], [17.2, 12.2], [park[0], 9.6], park], { ease: 'out' });
      A.tween(truck.crane, 'legs', tR - 1.6, tR - 0.8, 1, 'io', 0);
      const bundle = new THREE.Group();
      const bb = new BoxBatch();
      const rnd = rng(11);
      for (let k = 0; k < 32; k++) bb.add(((k % 8) - 3.5) * 0.055 + rnd() * 0.01, 0.03 + Math.floor(k / 8) * 0.05, 0, 0.04, 0.04, 3.4 + rnd() * 0.15);
      bundle.add(bb.mesh(M.rebar));
      bundle.add(mesh(new BoxBatch().add(0, 0.11, -1.0, 0.5, 0.24, 0.04).add(0, 0.11, 1.0, 0.5, 0.24, 0.04).build(), M.black));
      const sling = mesh(new BoxBatch().bar([0, 0.22, -1.0], [0, 1.0, 0], 0.03).bar([0, 0.22, 1.0], [0, 1.0, 0], 0.03).build(), M.black, { cast: false });
      bundle.add(sling);
      g.add(bundle);
      const deckY = 1.27;
      const from = new THREE.Vector3(park[0], deckY, park[1] + 1.55);
      const dest = new THREE.Vector3(8.3, Y0 + 0.02, 4.2);
      const tUp = tR + 0.7;
      const pos = { x: from.x, y: from.y, z: from.z, k: 0 }; // k: 0 on the truck, 1 on the hook or down
      A.set(pos, 'k', tUp, 1);
      A.tween(pos, 'y', tUp, tUp + 0.9, 3.0, 'io', from.y);
      A.tween(pos, 'x', tUp + 0.8, tUp + 2.6, dest.x, 'io', from.x);
      A.tween(pos, 'z', tUp + 0.8, tUp + 2.6, dest.z, 'io', from.z);
      A.tween(pos, 'y', tUp + 2.5, tUp + 3.8, dest.y, 'io');
      A.span(bundle, tIn, T.rebar.end - 1.2);
      A.span(sling, tR - 0.2, tUp + 4.0);
      const v = new THREE.Vector3();
      A.each(() => {
        if (!truck.g.visible) return;
        if (pos.k < 0.5) {
          truck.g.updateMatrixWorld(true);
          v.set(-1.55, deckY, 0);
          truck.g.localToWorld(v);
          bundle.position.copy(v);
          bundle.rotation.y = truck.g.rotation.y - Math.PI / 2;
        } else {
          bundle.position.set(pos.x, pos.y, pos.z);
          bundle.rotation.y = 0;
        }
        truck.crane.target.set(bundle.position.x, bundle.position.y + 1.0, bundle.position.z);
      });
      truck.crane.drop = 0.9;
      A.tween(truck.crane, 'on', tR - 0.7, tR + 0.5, 1, 'io', 0);
      A.tween(truck.crane, 'on', tUp + 4.1, tUp + 5.3, 0);
      A.tween(truck.crane, 'legs', tUp + 5.2, tUp + 6.0, 0);
      const tOut = tUp + 6.2;
      truck.drive(tOut, tOut + 3.2, [park, [park[0], 9.6], [17.2, 12.2], [19.2, 15], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
      truck.drive(tOut + 3.3, tOut + 6.3, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
      A.hide(truck.g, tOut + 6.3);
    }

    // ---- starter bars for the columns and the walls ----------------------------------------
    const tSt = T.starters.t0;
    const TOP = FOUND.barsTop;
    const BOT = Y0 + 0.12;
    const colBars = new BoxBatch();
    for (const [x, z, sx, sz] of COLUMNS) {
      const hx = sx / 2 - 0.05;
      const hz = sz / 2 - 0.05;
      const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], ...(sx > sz ? [[0, -hz], [0, hz]] : sz > sx ? [[-hx, 0], [hx, 0]] : [])];
      for (const [ux, uz] of pts) colBars.add(x + ux, (TOP + BOT) / 2, z + uz, 0.03, TOP - BOT, 0.03);
      for (const y of [Y1 + 0.25, Y1 + 0.65, Y1 + 1.05]) {
        for (const s of [-1, 1]) {
          colBars.add(x, y, z + s * (hz + 0.02), 2 * hx + 0.06, 0.018, 0.018);
          colBars.add(x + s * (hx + 0.02), y, z, 0.018, 0.018, 2 * hz + 0.06);
        }
      }
    }
    const wallBars = (rects) => {
      const b = new BoxBatch();
      for (const { r, open } of rects) {
        const [x0, x1, z0, z1] = r;
        const alongX = x1 - x0 > z1 - z0;
        const a0 = alongX ? x0 : z0;
        const a1 = alongX ? x1 : z1;
        const c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
        const h = (alongX ? z1 - z0 : x1 - x0) / 2 - 0.045;
        const n = Math.max(2, Math.round((a1 - a0 - 0.1) / 0.3));
        for (const u of [-h, h]) {
          for (let k = 0; k <= n; k++) {
            const s = a0 + 0.05 + ((a1 - a0 - 0.1) * k) / n;
            if (open && open.y0 === 0 && s > open.a0 && s < open.a1) continue;
            if (alongX) b.add(s, (TOP + BOT) / 2, c + u, 0.024, TOP - BOT, 0.024);
            else b.add(c + u, (TOP + BOT) / 2, s, 0.024, TOP - BOT, 0.024);
          }
          for (const y of [Y1 + 0.45, Y1 + 0.95]) {
            if (alongX) b.add((a0 + a1) / 2, y, c + u * 1.0 + Math.sign(u) * 0.02, a1 - a0 - 0.06, 0.016, 0.016);
            else b.add(c + u + Math.sign(u) * 0.02, y, (a0 + a1) / 2, 0.016, 0.016, a1 - a0 - 0.06);
          }
        }
      }
      return b;
    };
    const mamadRects = MAMAD.boxes.flatMap(({ x0, x1, z0, z1 }) => {
      const t = MAMAD.t;
      return [{ r: [x0, x1, z0, z0 + t] }, { r: [x0, x1, z1 - t, z1] }, { r: [x0, x0 + t, z0 + t, z1 - t] }, { r: [x1 - t, x1, z0 + t, z1 - t] }];
    });
    const starters = [colBars.mesh(M.rebar), wallBars(mamadRects).mesh(M.rebar), wallBars(CORE.walls).mesh(M.rebar)];
    starters.forEach((s, i) => {
      s.visible = false;
      g.add(s);
      A.drop(s, tSt + 0.5 + i * 1.3, tSt + 1.4 + i * 1.3, 1.6);
    });
    label('קוצים לעמוד', new THREE.Vector3(5, TOP + 0.2, 0), tSt + 1.4, T.starters.end);
    label('קוצים לקירות', new THREE.Vector3(-0.2, TOP + 0.2, 4.6), tSt + 4.0, T.starters.end);

    // ---- the pour -------------------------------------------------------------------------------------
    const tPo = T.pour.t0;
    const tV = T.vib.t0;
    // the hose visits the piles band by band, from the far west towards the pump
    const cols = new Map();
    for (const [x, z] of PILES) {
      const k = band(x);
      if (!cols.has(k)) cols.set(k, []);
      cols.get(k).push([x, z]);
    }
    const route = [];
    [...cols.keys()].sort((a, b) => a - b).forEach((k, i) => {
      const list = cols.get(k).sort((p, q) => (i % 2 ? q[1] - p[1] : p[1] - q[1]));
      route.push(...list);
    });
    const cum = [0];
    for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
    const total = cum[cum.length - 1];
    const routeAt = (v, out) => {
      const s = Math.min(total, Math.max(0, v * total));
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return out.set(route[i - 1][0] + (route[i][0] - route[i - 1][0]) * u, Y1 + 0.45, route[i - 1][1] + (route[i][1] - route[i - 1][1]) * u);
    };
    const tP0 = tPo + 3.6;
    const tP1 = T.vib.end - 1.6;
    const pp = { v: 0 };
    A.tween(pp, 'v', tP0, tP1, 1, 'lin', 0);
    // the time at which the hose is nearest to a point
    const _v = new THREE.Vector3();
    const whenNear = (x, z) => {
      let best = 0;
      let bd = 1e9;
      for (let k = 0; k <= 400; k++) {
        routeAt(k / 400, _v);
        const d = Math.hypot(_v.x - x, _v.z - z);
        if (d < bd - 1e-9) {
          bd = d;
          best = k / 400;
        }
      }
      return tP0 + best * (tP1 - tP0);
    };
    // the boom follows the lean concrete, then the route of the pour
    A.each((t) => {
      if (t < (tL1 + tPo) / 2) leanAt(lp.v, tgt);
      else routeAt(pp.v, tgt);
    });
    boom(tPo + 0.4, tP0 - 0.2, 1);
    A.tween(pump.state, 'flow', tP0 - 0.2, tP0 + 0.2, 1);
    A.tween(pump.state, 'flow', tP1, tP1 + 0.3, 0);

    // the concrete: every cap, and every beam cut into pieces, rises as the hose passes
    const conc = own(M.concrete, { color: new THREE.Color(0.6, 0.61, 0.6), roughness: 0.35 });
    const pieces = [...plan.caps];
    const cuts = { x: [-7.5, -2.5, 2.5, 7.5], z: [-3.4, 3.4] };
    for (const [x0, x1, z0, z1] of plan.beams) {
      const alongX = x1 - x0 > z1 - z0;
      const marks = [alongX ? x0 : z0, ...(alongX ? cuts.x : cuts.z).filter((c) => c > (alongX ? x0 : z0) + 0.3 && c < (alongX ? x1 : z1) - 0.3), alongX ? x1 : z1];
      for (let i = 0; i < marks.length - 1; i++) pieces.push(alongX ? [marks[i], marks[i + 1], z0, z1] : [x0, x1, marks[i], marks[i + 1]]);
    }
    const rising = new THREE.Group();
    g.add(rising);
    let tFull = tP0;
    for (const [x0, x1, z0, z1] of pieces) {
      const sb = stretchBox(x0, Y0, z0, x1, Y0 + 0.01, z1, conc, { cast: false });
      sb.visible = false;
      rising.add(sb);
      const t = whenNear((x0 + x1) / 2, (z0 + z1) / 2);
      A.show(sb, t - 0.3);
      A.stretch(sb, t - 0.3, t + 1.5, { y1: Y1 }, 'lin');
      tFull = Math.max(tFull, t + 1.5);
    }
    // once it is all in, one mesh takes over
    const solid = new BoxBatch();
    for (const [x0, x1, z0, z1] of plan.rects) solid.span(x0, Y0, z0, x1, Y1, z1);
    const concrete = solid.mesh(conc);
    concrete.visible = false;
    g.add(concrete);
    const tDone = tFull + 0.2;
    A.show(concrete, tDone);
    A.hide(rising, tDone);
    for (const c of cages) A.hide(c, tDone);
    for (const p of world.piles) A.hide(p.bars, tDone);

    // the mixers: one after the other they back up to the hopper
    const stand = [PUMP[0], PUMP[1] + pump.HOPPER + 5.98];
    const mixers = [world.mixer, mixerTruck(A, { paint: 'blue' })];
    g.add(mixers[1].g);
    mixers[1].g.visible = false;
    const half = (tP0 + tP1) / 2;
    const visits = [[tPo - 3.4, half - 0.4], [half + 0.2, tP1 + 1.2]];
    visits.forEach(([a, b], i) => {
      const mx = mixers[i];
      mx.state.drop = 0.3;
      A.show(mx.g, a);
      mx.place(a - 0.01, 60, 18.6, 180);
      mx.drive(a, a + 2.2, [[60, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
      mx.drive(a + 2.3, a + 5.4, [[9, 18.5], [13.5, 17.9], [17.3, 15.6], [18.7, 12], stand], { reverse: true });
      A.tween(mx.state, 'chute', a + 5.4, a + 6.0, 1);
      A.tween(mx.state, 'pour', a + 6.0, a + 6.3, 1);
      if (i === 0) A.tween(pump.state, 'hopper', a + 6.2, a + 7.6, 1, 'lin', 0);
      A.tween(mx.state, 'pour', b - 0.9, b - 0.6, 0);
      A.tween(mx.state, 'chute', b - 0.6, b, 0);
      mx.drive(b, b + 3.4, [stand, [18.6, 11.5], [17.4, 14.6], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
      A.hide(mx.g, b + 3.4);
    });
    label('מערבל', () => mixers[0].g.position.clone().add(new THREE.Vector3(0, 4.3, 0)), tPo + 0.6, tPo + 4.4);

    // ---- the vibrator --------------------------------------------------------------------------------
    const VX = -5;
    const VZ = -3.4;
    if (whenNear(VX, VZ) + 1.5 > tV) console.warn('the vibrator works before the concrete is there');
    const vibMan = person({ vest: 'vest', helmet: 'helmet' });
    const VY = HF + 0.11; // he stands on a board laid across the forms
    vibMan.position.set(VX, Y0 + VY, VZ - 0.9);
    vibMan.rotation.y = -Math.PI / 2;
    const board = mesh(new BoxBatch().add(VX, Y0 + VY - 0.02, VZ - 0.9, 1.1, 0.04, 0.32).build(), M.wood);
    const ROD = 2.0;
    const poker = cyl(0.028, ROD, M.steelDark, { seg: 8 });
    poker.geometry.translate(0, ROD / 2, 0);
    const motor = mesh(new BoxBatch().add(0, 0.17, 0, 0.42, 0.34, 0.3).add(0, 0.4, 0, 0.3, 0.05, 0.05).build(), M.red);
    motor.position.set(VX + 1.1, Y0, VZ - 0.7);
    g.add(vibMan, poker, motor, board);
    for (const o of [vibMan, poker, motor, board]) A.span(o, tV - 1.2, T.vib.end + 0.4);
    A.each((t) => {
      if (!poker.visible) return;
      const cyc = ((t - tV) % 2.4 + 2.4) % 2.4;
      const dip = cyc < 0.5 ? smooth(cyc / 0.5) : cyc < 1.7 ? 1 : cyc < 2.1 ? 1 - smooth((cyc - 1.7) / 0.4) : 0;
      const step = Math.floor((t - tV + 2.4) / 2.4);
      poker.position.set(VX - 0.08 + 0.08 * (step % 3) + Math.sin(t * 70) * 0.004 * dip, Y1 + 0.15 - 0.9 * dip, VZ - 0.42);
      vibMan.pose({ armL: 2.2 - 1.3 * dip, armR: 2.2 - 1.3 * dip });
    });
    label('מרטט', () => new THREE.Vector3(VX, poker.position.y + ROD + 0.1, VZ - 0.42), tV + 1.0, tV + 5);

    // ---- curing ------------------------------------------------------------------------------------------
    const tC = T.cure.t0;
    const tEnd = Math.max(tDone, tP1) + 0.3;
    boom(tEnd, tEnd + 2.6, 0);
    A.tween(pump.state, 'legs', tEnd + 2.6, tEnd + 3.6, 0);
    pump.drive(tEnd + 3.7, tEnd + 7.5, [PUMP, [18.8, 7], [18.5, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    pump.drive(tEnd + 7.6, tEnd + 11, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(pump.g, tEnd + 11);
    world.gate.close(tEnd + 9);
    for (const k of ['r', 'g', 'b']) A.tween(conc.color, k, tC + 1, T.cure.end + 2, 1, 'io');
    A.tween(conc, 'roughness', tC + 1, T.cure.end + 2, 0.92);
    const sprayer = person({ vest: 'vestOrange', helmet: 'helmet' });
    sprayer.position.set(1.6, Y1, 0);
    sprayer.pose({ armL: 1.0, armR: 1.0 });
    const water = waterSpray(A);
    water.position.set(0.5, 1.05, 0);
    const hoseLine = mesh(new BoxBatch().bar([0.45, 1.05, 0], [0.1, 0.95, 0.3], 0.035).bar([0.1, 0.95, 0.3], [-0.5, 0.02, 0.2], 0.035).bar([-0.5, 0.02, 0.2], [-6, 0.02, 0.15], 0.035).build(), M.green);
    sprayer.add(water, hoseLine);
    g.add(sprayer);
    A.span(sprayer, tC - 0.3, T.cure.end + 0.4);
    A.each((t) => {
      if (!sprayer.visible) return;
      sprayer.rotation.y = Math.sin((t - tC) * 1.1) * 0.5;
    });
    label('אשפרה', new THREE.Vector3(3.2, Y1 + 1.5, 0), tC + 3.5, T.cure.end);

    // ---- stripping the forms ------------------------------------------------------------------------
    const tX = T.strip.t0;
    A.stagger(BANDS, tX + 0.6, tX + 5.2, (i, a, b) => A.shrink(forms[BANDS - 1 - i], a, a + Math.min(1.0, b - a), 'y'), 0.55);

    // ---- waterproofing: bitumen from buckets, spread with a roller on a long pole -------------------
    const tW = T.seal.t0;
    const tCutW = tW + 5.4; // the close view ends
    A.stagger(BANDS, tCutW + 0.3, T.seal.end - 1.6, (i, a, b) => A.grow(coats[i], a, b, 'y'), 0.4);
    label('זפת', new THREE.Vector3(-9.8, Y1 + 0.5, -6.8), tCutW + 1.5, T.seal.end);
    {
      // the outer face of the south beam, between two caps, painted from west to east
      const [XA, XB, ZF] = [-9.25, -5.55, 6.8 + FOUND.beam / 2];
      const strip = stretchBox(XA, Y0, ZF, XA, Y1 - 0.005, ZF + 0.016, M.bitumen, { cast: false });
      g.add(strip);
      const tA = tW + 0.5;
      const tB = tW + 4.9;
      A.span(strip, tA, T.seal.end);
      A.stretch(strip, tA, tB, { x1: XB }, 'lin');
      const painter = walker(A, { vest: 'vestOrange', helmet: 'helmetYellow', ground: () => Y0 });
      g.add(painter.g);
      A.span(painter.g, tW - 0.3, tCutW);
      painter.place(0, XA - 0.3, ZF + 0.8, 0);
      painter.drive(tA, tB, [[XA - 0.3, ZF + 0.8], [XB - 0.35, ZF + 0.8]], { ease: 'lin' });
      painter.arms = { L: 1.1, R: 0.8 };
      // the roller: a pole from his hands to the wall, with a sleeve at its end
      const pole = cyl(0.017, 1, M.wood, { seg: 6, cast: false });
      const sleeve = cyl(0.045, 0.24, M.black, { seg: 10 });
      g.add(pole, sleeve);
      A.span(pole, tW - 0.3, tCutW);
      A.span(sleeve, tW - 0.3, tCutW);
      const hand = new THREE.Vector3();
      const tip = new THREE.Vector3();
      const up = new THREE.Vector3(0, 1, 0);
      A.each((t) => {
        if (!pole.visible) return;
        const px = painter.g.position.x;
        const on = t > tA && t < tB;
        hand.set(px + 0.2, Y0 + 1.15, ZF + 0.56);
        tip.set(px + 0.42, Y0 + 0.8 + (on ? 0.62 * Math.sin((t - tA) * 5.2) : 0.3), ZF + 0.06);
        pole.position.copy(hand).add(tip).multiplyScalar(0.5);
        pole.scale.y = hand.distanceTo(tip);
        pole.quaternion.setFromUnitVectors(up, tip.clone().sub(hand).normalize());
        sleeve.position.copy(tip);
      });
      // the bitumen comes in buckets and in a drum; a second worker fills the tray
      const cans = new THREE.Group();
      cans.add(cyl(0.29, 0.88, M.blue, { seg: 16, pos: [-4.95, Y0 + 0.44, 7.78] }));
      cans.add(cyl(0.3, 0.03, M.black, { seg: 16, pos: [-4.95, Y0 + 0.885, 7.78] }));
      for (const [x, z] of [[-4.3, 7.5], [-3.95, 7.62], [-4.15, 7.22]]) {
        cans.add(cyl(0.15, 0.32, M.greyDark, { seg: 12, r2: 0.17, pos: [x, Y0 + 0.16, z] }));
        cans.add(cyl(0.155, 0.02, M.bitumen, { seg: 12, pos: [x, Y0 + 0.315, z] }));
      }
      cans.add(mesh(new BoxBatch().add(-5.35, Y0 + 0.04, 7.7, 0.36, 0.08, 0.5).build(), M.greyDark));
      cans.add(mesh(new BoxBatch().add(-5.35, Y0 + 0.085, 7.7, 0.3, 0.01, 0.44).build(), M.bitumen, { cast: false }));
      g.add(cans);
      A.span(cans, tW - 0.3, T.seal.end + 0.6);
      const helper = person({ vest: 'vest', helmet: 'helmet' });
      helper.position.set(-3.55, Y0, 7.55);
      helper.rotation.y = Math.PI;
      g.add(helper);
      A.span(helper, tW - 0.3, T.seal.end + 0.6);
      A.each((t) => helper.visible && helper.pose({ armL: 0.7, armR: 0.8 + 0.25 * Math.sin(t * 3.1) }));
      label('זפת', new THREE.Vector3(XA + 1.0, Y0 + 0.9, ZF + 0.02), tW + 1.6, tCutW - 0.2);
    }

    // ---- the crew ---------------------------------------------------------------------------------------
    const spots = [[-7.5, -4.3, 0.3], [-2.4, -3.6, 2.2], [2.6, -4.1, 4.0], [7.5, 4.4, 1.2], [-7.4, 4.5, 5.1], [2.5, 1.1, 3.0], [7.4, -4.2, 0.9]];
    const crew = spots.map(([x, z, ry], i) => {
      const p = person({ vest: i % 2 ? 'vestOrange' : 'vest', helmet: i % 3 ? 'helmet' : 'helmetYellow' });
      p.position.set(x, Y0, z);
      p.rotation.y = ry;
      g.add(p);
      A.span(p, tCutF, T.seal.end + 0.6);
      return p;
    });
    A.each((t) => {
      if (!crew[0].visible && !crew[crew.length - 1].visible) return;
      crew.forEach((p, i) => p.pose({ armL: 0.9 + 0.5 * Math.sin(t * 2.6 + i * 1.7), armR: 0.9 + 0.5 * Math.cos(t * 2.2 + i) }));
    });

    world.found = { plan, concrete, mat: conc, lean, coats, starters, sleeves, y0: Y0, y1: Y1 };
    world.mixers = mixers;
    world.pumpStand = { at: PUMP, inPath, mixer: stand };

    // ---- the camera -----------------------------------------------------------------------------------
    cam.cut(tS - 0.8, { az: -26, el: 28, d: 72, at: [2, -1, 0], fov: 30 });
    cam.to(tS, T.start.end - 0.2, { az: -14, el: 32, d: 64, at: [1, -1, 0] });
    cam.to(tPl, tPl + 2.4, { az: -4, el: 52, d: 62, at: [0, -1, 0.5] });
    cam.cut(tT - 0.4, { az: 26, el: 20, d: 7.5, at: [px + 0.2, F + 0.55, pz], fov: 30 });
    cam.to(tT, tT + 4.6, { az: 12, el: 28, d: 6.6, at: [px + 0.1, F + 0.4, pz] }, 'lin');
    cam.to(tT + 4.7, tT + 5.6, { az: 8, el: 30, d: 7.8, at: [px - 0.7, F + 0.4, pz + 0.1] });
    // and close on the head that is left: clean concrete, the bars standing out of it
    cam.to(tT + 7.3, tT + 8.3, { az: 18, el: 40, d: 4.2, at: [px - 0.05, F + 0.2, pz] });
    // the pump from the side: it comes in with its boom folded, lifts it and opens it
    cam.cut(tPu - 0.3, { az: -64, el: 9, d: 30, at: [18.6, 2.8, 1], fov: 30 });
    cam.to(tPu, tPu + 2.2, { az: -70, el: 9, d: 28, at: [18.6, 2.8, -2.5] });
    cam.to(tPu + 2.6, tPu + 5.2, { az: -44, el: 12, d: 58, at: [8, 7, -3] });
    cam.to(T.pump.end - 2.4, T.pump.end - 0.4, { az: 22, el: 19, d: 86, at: [6, 6, -2] });
    cam.to(tL, tL + 3, { az: 22, el: 30, d: 80, at: [3, 2, 0] });
    cam.to(tL + 3.2, T.lean.end - 0.6, { az: 12, el: 34, d: 76, at: [2, 1, 0] }, 'lin');
    // carpenters stand the first sheets by hand
    cam.cut(tF - 0.3, { az: -44, el: 40, d: 14, at: [-9.3, -0.6, 6.2], fov: 30 });
    cam.to(tF, tF + 5.0, { az: -34, el: 38, d: 11.5, at: [-9.7, -0.6, 6.6] });
    cam.cut(tF + 5.4, { az: -14, el: 30, d: 54, at: [0, -1, 0], fov: 30 });
    cam.to(tF + 5.5, T.form.end - 0.6, { az: 6, el: 32, d: 50, at: [1, -1, 0] }, 'lin');
    // the crane truck lowers the bars into the pit
    cam.cut(tR - 0.3, { az: 24, el: 24, d: 23, at: [13, 0.9, 6], fov: 30 });
    cam.to(tR, tR + 4.4, { az: 10, el: 30, d: 19, at: [11, 0.2, 5.2] }, 'lin');
    // and the cages are tied in place
    cam.cut(tR + 5.0, { az: 34, el: 44, d: 12, at: [-4.8, -0.6, 0], fov: 30 });
    cam.to(tR + 5.1, T.rebar.end - 1, { az: 26, el: 48, d: 9.5, at: [-4.8, -0.7, 0] }, 'lin');
    cam.to(tSt, tSt + 2.2, { az: 24, el: 30, d: 26, at: [3, 0, 1] });
    cam.to(tSt + 2.6, T.starters.end - 0.8, { az: 6, el: 31, d: 26, at: [0, 0, 2.5] });
    // a mixer backs up to the pump's hopper and pours into it
    cam.cut(tPo - 0.3, { az: -74, el: 16, d: 20, at: [18.8, 1.6, 5.0], fov: 30 });
    cam.to(tPo, tPo + 2.4, { az: -84, el: 30, d: 10.5, at: [18.8, 1.1, 2.3] });
    cam.to(tPo + 2.6, tPo + 5.0, { az: -74, el: 38, d: 9, at: [18.8, 1.0, 2.2] }, 'lin');
    cam.cut(tPo + 5.4, { az: 40, el: 18, d: 86, at: [8, 5, 0], fov: 30 });
    cam.to(tPo + 5.6, T.pour.end - 0.6, { az: 24, el: 30, d: 78, at: [3, 3, 0] });
    cam.cut(tV - 0.3, { az: 26, el: 20, d: 12, at: [VX, 0.7, VZ - 0.5], fov: 30 });
    cam.to(tV, tV + 5, { az: 14, el: 23, d: 10.5, at: [VX, 0.7, VZ - 0.5] }, 'lin');
    cam.cut(tV + 5.4, { az: -8, el: 38, d: 70, at: [1, 0, 0], fov: 30 });
    cam.to(tV + 5.5, T.vib.end - 0.6, { az: 4, el: 36, d: 66, at: [1, 0, 0] }, 'lin');
    cam.cut(tC - 0.3, { az: 30, el: 22, d: 12, at: [2.6, 0.8, 0], fov: 30 });
    cam.to(tC, T.cure.end - 0.3, { az: 16, el: 25, d: 17, at: [2.6, 0.6, 0] }, 'lin');
    cam.to(tX - 0.1, tX + 2.2, { az: -18, el: 32, d: 56, at: [0, -0.5, 0] });
    cam.to(tX + 2.4, T.strip.end - 0.6, { az: -2, el: 32, d: 54, at: [0, -0.5, 0] }, 'lin');
    cam.cut(tW - 0.3, { az: -26, el: 38, d: 11.5, at: [-7.6, -0.7, 7.2], fov: 30 });
    cam.to(tW, tW + 5.0, { az: -14, el: 36, d: 10.5, at: [-6.8, -0.7, 7.2] }, 'lin');
    cam.cut(tW + 5.4, { az: 16, el: 30, d: 54, at: [0, -0.5, 0], fov: 30 });
    cam.to(tW + 5.5, T.seal.end - 0.3, { az: 26, el: 28, d: 50, at: [0, -0.5, 0] }, 'lin');
  },
};
