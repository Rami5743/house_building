// Chapter 13 — finishing the outside: the roof is sealed and tested with
// water, the walls get their plaster and stone, the scaffold comes down, the
// balconies get railings, and a mobile crane takes the tower crane apart.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, cyl, mesh } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B, CORE, ROOF, CRANE, floorY } from '../world/spec.js';
import { tile } from '../world/structure.js';
import { facadeSkin, balconySkin, roofSkin, balconyRails } from '../world/plan.js';
import { mobileCrane } from '../world/cranes.js';

const beats = [
  ['seal', 'גג שטוח צריך *איטום*: שכבה שלא נותנת למי הגשם להיכנס לבניין.', { hold: 1 }],
  ['sheets', 'מדביקים עליו בחום יריעות של *ביטומן*, חומר שחור ואטום כמו זפת.', { hold: 1.5 }],
  ['lap', 'כל יריעה מכסה קצת את זו שלידה, וגם את תחתית המעקה.', { hold: 1.5 }],
  ['flood', 'לבדיקה מציפים את הגג במים לשלושה ימים. התקרה שמתחת צריכה להישאר יבשה.', { hold: 1.5 }],
  ['plaster', 'את הקירות מכסים מבחוץ ב*טיח חוץ*, בשלוש שכבות:', { hold: 1 }],
  ['layers', 'שכבה גסה שנתפסת בקיר, שכבה שמיישרת אותו, ושכבת גמר בצבע הבניין.', { hold: 2.5 }],
  ['stone', 'את קומת הקרקע ואת חזית חדר המדרגות מכסים בלוחות אבן.', { hold: 2.2 }],
  ['scaf', 'הקירות גמורים. מפרקים את הפיגום, מלמעלה למטה.', { hold: 2 }],
  ['rails', 'במרפסות מרכיבים מעקות של אלומיניום וזכוכית.', { hold: 2 }],
  ['crane', 'גם העגורן גמר את העבודה שלו. מנוף נייד חוזר אל המגרש,', { hold: 1.5 }],
  ['apart', 'ומפרק אותו חלק אחרי חלק, מהזרוע ועד הבסיס.', { hold: 9 }],
  ['done', 'הבניין גמור מבחוץ.', { hold: 3 }],
];

export default {
  id: 'exterior',
  number: 13,
  title: 'גמר חוץ',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tower = world.tower;
    const sc = world.scaffold;
    const crane = world.crane;
    const N = B.floors;
    const TOPK = N - 1;
    const ROOFY = floorY(N);
    const top = tower.upper[TOPK];
    const clamp01 = (u) => Math.min(1, Math.max(0, u));

    // ---- the roof: sheets of bitumen --------------------------------------------------------------
    const tS = T.seal.t0;
    const IN = 0.2; // the parapet
    const [rx0, rx1, rz0, rz1] = [B.x0 + IN, B.x1 - IN, B.z0 + IN, B.z1 - IN];
    const NS = 14;
    const pitch = (rz1 - rz0) / NS;
    const tA = tS + 1.8;
    const tB = T.sheets.end - 0.4;
    const per = (tB - tA) / NS;
    const sheetMats = [M.bitumen, own(M.bitumen, { color: new THREE.Color(0x2a2a2e) })];
    const crossesCore = (i) => rz0 + (i + 1) * pitch > CORE.z0 - 0.15;
    for (let i = 0; i < NS; i++) {
      const z0 = rz0 + i * pitch;
      const z1 = Math.min(rz1, z0 + pitch + 0.06);
      const y = ROOFY + 0.004 + (i % 2) * 0.005;
      const runs = crossesCore(i) ? [[rx0, CORE.x0 - 0.02], [CORE.x1 + 0.02, rx1]] : [[rx0, rx1]];
      const pieces = runs.map(([a, b]) => {
        const m = mesh(new BoxBatch().span(0, 0, z0, b - a, 0.008, z1).build(), sheetMats[i % 2], { cast: false });
        m.position.set(a, y, 0);
        m.visible = false;
        top.add(m);
        return { m, a, b };
      });
      A.fn(tA + i * per, tA + (i + 0.92) * per, (p) => {
        const x = rx0 + (rx1 - rx0) * p;
        for (const { m, a, b } of pieces) {
          const u = clamp01((x - a) / (b - a));
          m.visible = u > 0.001;
          m.scale.x = Math.max(u, 0.001);
        }
      });
    }
    // the roll that is being laid, and the flame that melts its underside
    const roll = new THREE.Group();
    roll.add(cyl(0.1, pitch, M.bitumen, { axis: 'z', seg: 12 }));
    const flame = mesh(new BoxBatch().add(0.16, -0.06, 0, 0.14, 0.05, pitch * 0.9).build(), new THREE.MeshBasicMaterial({ color: 0xff9a2e }), { cast: false });
    roll.add(flame);
    roll.visible = false;
    top.add(roll);
    A.each((t) => {
      const on = t >= tA && t < tA + NS * per;
      roll.visible = on;
      if (!on) return;
      const i = Math.min(NS - 1, Math.floor((t - tA) / per));
      const p = clamp01((t - tA - i * per) / (per * 0.92));
      const x = rx0 + (rx1 - rx0) * p;
      if (crossesCore(i) && x > CORE.x0 - 0.3 && x < CORE.x1 + 0.3) roll.visible = false;
      roll.position.set(x + 0.1, ROOFY + 0.115, rz0 + (i + 0.5) * pitch);
      flame.visible = Math.floor(t * 12) % 3 !== 0;
    });
    label('יריעת ביטומן', V(-4.5, ROOFY, -6.2), T.sheets.t0 + 0.6, T.sheets.end - 0.3);
    // up the foot of the parapet and of the room on the roof
    const tLp = T.lap.t0;
    const ub = new BoxBatch();
    const UH = 0.18;
    const UT = 0.012;
    ub.span(rx0, 0, rz0, rx1, UH, rz0 + UT).span(rx0, 0, rz0, rx0 + UT, UH, rz1).span(rx1 - UT, 0, rz0, rx1, UH, rz1);
    ub.span(rx0, 0, rz1 - UT, CORE.x0, UH, rz1).span(CORE.x1, 0, rz1 - UT, rx1, UH, rz1);
    ub.span(CORE.x0 - UT - 0.03, 0, CORE.z0 - UT - 0.03, CORE.x1 + UT + 0.03, UH, CORE.z0 - 0.03);
    ub.span(CORE.x0 - UT - 0.03, 0, CORE.z0 - 0.03, CORE.x0 - 0.03, UH, rz1).span(CORE.x1 + 0.03, 0, CORE.z0 - 0.03, CORE.x1 + UT + 0.03, UH, rz1);
    const upturn = ub.mesh(sheetMats[1], { cast: false });
    upturn.position.y = ROOFY + 0.01;
    upturn.visible = false;
    top.add(upturn);
    A.grow(upturn, tLp + 1.2, tLp + 2.4);
    label('היריעה עולה על המעקה', V(-10 + IN, ROOFY + UH, 0.9), tLp + 2.2, T.lap.end - 0.3);

    // ---- the flood test -------------------------------------------------------------------------------
    const tFl = T.flood.t0;
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x3f93c8, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0 });
    const wb = new BoxBatch();
    for (const [x0, x1, z0, z1] of tile([[rx0 + 0.02, rx1 - 0.02, rz0 + 0.02, rz1 - 0.02]], [[CORE.x0 - 0.05, CORE.x1 + 0.05, CORE.z0 - 0.05, B.z1]])) wb.span(x0, 0.02, z0, x1, 0.08, z1);
    const water = wb.mesh(waterMat, { cast: false });
    water.position.y = ROOFY;
    water.visible = false;
    top.add(water);
    A.fade(waterMat, tFl + 0.5, tFl + 2.6, 0.78, 0, [water]);
    A.fade(waterMat, T.flood.end - 1.5, T.flood.end - 0.3, 0, undefined, [water]);
    label('מים', V(3.5, ROOFY + 0.08, 0.5), tFl + 2.4, T.flood.end - 1.6);

    // ---- plaster on the outside, in three layers -------------------------------------------------------
    const tP = T.plaster.t0;
    const tL = T.layers.t0;
    const coats = [
      { e: 0.01, mat: own(M.plasterGrey, { color: new THREE.Color(0x7d7a73) }), t: tP + 0.8, name: 'שכבה גסה' },
      { e: 0.018, mat: M.plasterGrey, t: tL + 1.3, name: 'שכבה מיישרת' },
      { e: 0.026, mat: M.plaster, t: tL + 4.3, name: 'שכבת גמר' },
    ];
    const STEP = 0.5;
    const plaster = coats.map(({ e, mat, t }, i) => {
      const last = i === coats.length - 1;
      const proto = new THREE.Group();
      proto.add(facadeSkin(1, e, { reveal: last ? 0.035 : 0 }).mesh(mat), balconySkin(e).mesh(mat));
      const parts = [];
      const roof = roofSkin(e).mesh(mat);
      roof.position.y = ROOFY;
      top.add(roof);
      parts.push(roof);
      for (let k = TOPK; k >= 1; k--) {
        const o = k === 1 ? proto : proto.clone();
        o.position.y = floorY(k);
        tower.body[k].add(o);
        parts.push(o);
      }
      parts.forEach((o, j) => {
        o.visible = false;
        A.grow(o, t + j * STEP, t + j * STEP + 0.8, 'y', 'io');
      });
      return parts;
    });
    // a coat that is covered is not drawn any more
    for (let i = 0; i < coats.length - 1; i++) for (const o of plaster[i]) A.hide(o, coats[i + 1].t + 5 * STEP + 1);
    const spot = V(-6.6, floorY(4) + 2.55, B.z1 + 0.03);
    coats.forEach((c, i) => label(c.name, spot, i === 0 ? tL + 0.2 : c.t + 0.5, i < 2 ? coats[i + 1].t + 0.4 : T.layers.end - 0.3));

    // ---- stone on the ground storey and on the front of the stairwell --------------------------------
    const tSt = T.stone.t0;
    const SE = 0.04;
    const stone0 = facadeSkin(0, SE, { ya: -B.y0, reveal: 0.035 }).mesh(M.stone);
    stone0.position.y = floorY(0);
    stone0.visible = false;
    tower.body[0].add(stone0);
    A.grow(stone0, tSt + 0.5, tSt + 2.0, 'y', 'io');
    const stripProto = facadeSkin(1, SE, { strip: [CORE.x0, CORE.x1], reveal: 0.035 }).mesh(M.stone);
    const stone = [stone0];
    for (let k = 1; k <= TOPK; k++) {
      const o = k === 1 ? stripProto : stripProto.clone();
      o.position.y = floorY(k);
      o.visible = false;
      tower.body[k].add(o);
      A.grow(o, tSt + 1.9 + (k - 1) * 0.5, tSt + 2.5 + (k - 1) * 0.5, 'y', 'lin');
      stone.push(o);
    }
    const stoneTop = mesh(new BoxBatch().span(CORE.x0, 0, B.z1, CORE.x1, ROOF.bulkhead, B.z1 + SE).build(), M.stone);
    stoneTop.position.y = ROOFY;
    stoneTop.visible = false;
    top.add(stoneTop);
    A.grow(stoneTop, tSt + 3.9, tSt + 4.5, 'y', 'lin');
    stone.push(stoneTop);
    label('אבן', V(-0.3, floorY(2) + 0.4, B.z1 + SE), tSt + 3.4, T.stone.end - 0.3);

    // ---- the scaffold comes down --------------------------------------------------------------------
    const tSc = T.scaf.t0;
    const nL = sc.levels.length;
    sc.levels.forEach((L, j) => {
      const t = tSc + 1.0 + (nL - 1 - j) * 0.42;
      for (const m of [L.steel, L.planks]) A.lift(m, t, t + 0.4, -2, 'in');
    });

    // ---- railings on the balconies --------------------------------------------------------------------
    const tR = T.rails.t0;
    const br = balconyRails();
    const railProto = new THREE.Group();
    railProto.add(br.metal.mesh(M.greyDark), br.glass.mesh(M.glass, { cast: false }));
    const rails = [];
    for (let k = 1; k <= TOPK; k++) {
      const o = k === 1 ? railProto : railProto.clone();
      o.position.y = floorY(k);
      o.visible = false;
      tower.body[k].add(o);
      A.drop(o, tR + 0.5 + (k - 1) * 0.4, tR + 1.2 + (k - 1) * 0.4, 1.4);
      rails.push(o);
    }
    label('מעקה', V(-6.6, floorY(2) + 1.15, 8.75), tR + 2.2, T.rails.end - 0.3);

    // ---- the tower crane is taken apart ----------------------------------------------------------------
    const tC = T.crane.t0;
    const tAp = T.apart.t0;
    const S0 = -Math.PI / 2; // as when it was put up, the jib points to the street
    const H = crane.H;
    const P = crane.parts;
    crane.go(tSc + 0.5, tSc + 4.5, { slew: S0, r: 10, dir: true }, 24);
    const mc = mobileCrane(A, {});
    mc.g.visible = false;
    scene.add(mc.g);
    const MC = [19.2, -3];
    world.gate.open(tC - 0.8);
    A.show(mc.g, tC - 0.4);
    mc.place(0, 60, 18.6, 180);
    mc.drive(tC - 0.4, tC + 3.6, [[60, 18.6], [30, 18.5], [22.5, 17.2], [19.6, 13.5], [19.2, 7], MC], { ease: 'io' });
    A.tween(mc.crane, 'legs', tC + 3.7, tC + 4.6, 1, 'io', 0);
    A.tween(mc.crane, 'on', tC + 4.6, tAp + 1.2, 1, 'io', 0);
    label('מנוף נייד', () => mc.g.position.clone().add(V(0, 4.6, 0)), tC + 3.2, T.crane.end - 0.2);

    const lifts = [];
    const TIPY = 37;
    const LAND = 3; // parts are let down to this height over the yard, and taken away
    const toWorld = (lx) => V(CRANE.x + Math.cos(S0) * lx, 0, CRANE.z - Math.sin(S0) * lx);
    let tt = tAp + 1.3;
    for (const p of P.rig) A.hide(p, tt);
    /** A part of the top goes down on the hook, from its place to the yard. */
    const lower = (p, dur, lx, up) => {
      const w = toWorld(lx);
      const a = tt;
      A.tween(p.position, 'y', a + 0.1, a + dur - 0.1, LAND - H, 'io', 0);
      A.hide(p, a + dur - 0.1);
      lifts.push({ t0: a, t1: a + dur, at: (out) => out.set(w.x, H + p.position.y + up + 0.5, w.z) });
      tt += dur;
    };
    const D = 0.9;
    lower(P.weights[2], D * 0.8, -10.7, 1.9);
    lower(P.weights[1], D * 0.8, -10.7, 1.9);
    for (let i = 2; i >= 0; i--) lower(P.jib[i], D, 6.75 + i * 12, 2.8);
    lower(P.weights[0], D * 0.8, -10.7, 1.9);
    lower(P.cjib, D, -6, 2.6);
    lower(P.slew, D, 0, 2.7);
    // the mast, from the top: a section is lifted off, set down beside the base, and taken away
    const G = V(3.2, 0, 0.5);
    const cM = 0.42;
    const mastParts = [P.base, ...P.mast].reverse();
    mastParts.forEach((p, i) => {
      const a = tt + i * cM;
      const home = p.position.y;
      const up = p === P.base ? 0.9 : 3.0;
      A.tween(p.position, 'y', a, a + 0.25 * cM, home + 1.2, 'io', home);
      A.tween(p.position, 'x', a + 0.25 * cM, a + 0.6 * cM, G.x, 'io', 0);
      A.tween(p.position, 'z', a + 0.25 * cM, a + 0.6 * cM, G.z, 'io', 0);
      A.tween(p.position, 'y', a + 0.6 * cM, a + 0.92 * cM, 0, 'io');
      A.hide(p, a + 0.95 * cM);
      lifts.push({ t0: a, t1: a + cM, at: (out) => out.set(CRANE.x + p.position.x, p.position.y + up + 0.5, CRANE.z + p.position.z) });
    });
    const tEnd = tt + mastParts.length * cM;
    const tmp = V(0, 0, 0);
    A.each((t) => {
      if (t < tC - 1 || t > tEnd + 6) return;
      let cur = null;
      for (const L of lifts) if (t >= L.t0 && t <= L.t1) cur = L;
      if (cur) {
        cur.at(tmp);
        mc.crane.tip.set(tmp.x, TIPY, tmp.z);
        mc.crane.hook = tmp.y;
      } else if (t < lifts[0].t0) {
        lifts[0].at(tmp);
        mc.crane.tip.set(tmp.x, TIPY, tmp.z);
        mc.crane.hook = 30;
      } else {
        mc.crane.tip.set(CRANE.x + 2, TIPY, CRANE.z + 6);
        mc.crane.hook = 12;
      }
    });
    label('חוליה', () => V(CRANE.x + 1.2, 8, CRANE.z), tt + 0.6, tEnd - 1.5);
    // the mobile crane folds and leaves
    A.tween(mc.crane, 'on', tEnd + 0.2, tEnd + 1.6, 0);
    A.tween(mc.crane, 'legs', tEnd + 1.6, tEnd + 2.2, 0);
    mc.drive(tEnd + 2.3, tEnd + 4.4, [MC, [19.2, 7], [19.6, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    mc.drive(tEnd + 4.5, tEnd + 6.5, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mc.g, tEnd + 6.5);
    world.gate.close(tEnd + 5.4);

    world.exterior = { plaster: plaster[2], stone, rails, sheets: top };

    // ---- the camera -------------------------------------------------------------------------------------
    cam.cut(tS - 0.3, { az: -24, el: 34, d: 58, at: [0, ROOFY - 1, 0], fov: 30 });
    cam.to(tS, tS + 2.4, { az: -18, el: 44, d: 38, at: [0, ROOFY, -0.5] });
    cam.to(tS + 2.6, T.sheets.end - 0.3, { az: -6, el: 46, d: 36, at: [0, ROOFY, -0.5] }, 'lin');
    cam.to(tLp, tLp + 2.0, { az: 100, el: 30, d: 9, at: [-9.3, ROOFY + 0.2, 0.9] });
    cam.to(tLp + 2.2, T.lap.end - 0.3, { az: 94, el: 30, d: 9, at: [-9.3, ROOFY + 0.2, 1.1] }, 'lin');
    cam.to(tFl, tFl + 2.2, { az: 14, el: 40, d: 40, at: [0, ROOFY, 0] });
    cam.to(tFl + 2.4, T.flood.end - 0.3, { az: 22, el: 38, d: 40, at: [0, ROOFY, 0] }, 'lin');
    cam.to(tP, tP + 2.4, { az: -32, el: 12, d: 50, at: [-3, 8.5, 2] });
    cam.to(tP + 2.6, T.layers.end - 0.3, { az: -24, el: 12, d: 48, at: [-3, 8.5, 2] }, 'lin');
    cam.to(tSt, tSt + 2.2, { az: -12, el: 12, d: 40, at: [-1, 5.5, 6] });
    cam.to(tSt + 2.4, T.stone.end - 0.3, { az: -4, el: 12, d: 40, at: [-1, 6.5, 6] }, 'lin');
    cam.to(tSc, tSc + 2.2, { az: -30, el: 16, d: 66, at: [1, 8, 0] });
    cam.to(tSc + 2.4, T.scaf.end - 0.3, { az: -22, el: 15, d: 62, at: [1, 8, 0] }, 'lin');
    cam.to(tR, tR + 2.0, { az: -26, el: 9, d: 21, at: [-6.4, floorY(2) + 1.6, 8] });
    cam.to(tR + 2.2, T.rails.end - 0.3, { az: -18, el: 9, d: 21, at: [-6.4, floorY(2) + 1.6, 8] }, 'lin');
    cam.cut(tC - 0.3, { az: 24, el: 18, d: 66, at: [14, 4, -3], fov: 30 });
    cam.to(tC + 0.2, T.crane.end - 0.4, { az: 28, el: 10, d: 74, at: [15, 13, -4] });
    cam.cut(tAp - 0.2, { az: 56, el: 6, d: 82, at: [15.5, H - 4, 1], fov: 30 });
    cam.to(tAp, tt, { az: 50, el: 7, d: 82, at: [15.5, H - 7, 0] }, 'lin');
    cam.to(tt + 0.1, tEnd, { az: 40, el: 12, d: 70, at: [14, 10, -4] });
    cam.cut(T.done.t0 - 0.2, { az: -34, el: 14, d: 64, at: [0, 8, 1], fov: 30 });
    cam.to(T.done.t0, T.done.end - 0.3, { az: -18, el: 13, d: 60, at: [0, 8, 1] }, 'lin');
  },
};
