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
import { person, waterSpray } from '../world/people.js';
import { truckDelivery } from '../world/logistics.js';

const beats = [
  ['seal', 'גג שטוח צריך *איטום*: שכבה שלא נותנת למי הגשם להיכנס לבניין.', { hold: 2.2 }],
  ['sheets', 'מדביקים עליו בחום יריעות של *ביטומן*, חומר שחור ואטום כמו זפת.', { hold: 8 }],
  ['lap', 'כל יריעה מכסה קצת את זו שלידה, וגם את תחתית המעקה.', { hold: 1.5 }],
  ['flood', 'לבדיקה סותמים את פתחי הניקוז של הגג, פותחים ברז וממלאים אותו במים.', { hold: 3.6 }],
  ['flood1', 'המים נשארים שלושה ימים. התקרה שמתחת צריכה להישאר יבשה.', { hold: 1.5 }],
  ['flood2', 'אחר כך מוציאים את הפקק, והמים יורדים בצינור הניקוז.', { hold: 2.6 }],
  ['heat', 'עכשיו העגורן מעלה לגג *דודי שמש*, אחד לכל דירה.', { hold: 3.4 }],
  ['heat2', 'קולט שחור מחמם את המים, והם נשמרים בדוד שמעליו.', { hold: 2.2 }],
  ['plaster', 'את הקירות מכסים מבחוץ ב*טיח חוץ*, בשלוש שכבות:', { hold: 1 }],
  ['layers', 'שכבה גסה שנתפסת בקיר, שכבה שמיישרת אותו, ושכבת גמר בצבע הבניין.', { hold: 2.5 }],
  ['stone', 'את קומת הקרקע ואת חזית חדר המדרגות מכסים בלוחות אבן.', { hold: 2.2 }],
  ['scaf', 'הקירות גמורים. מפרקים את הפיגום, מלמעלה למטה.', { hold: 2 }],
  ['rails', 'במרפסות מרכיבים מעקות של אלומיניום וזכוכית.', { hold: 2 }],
  ['crane', 'גם העגורן גמר את העבודה שלו. מנוף נייד חוזר אל המגרש,', { hold: 1.5 }],
  ['apart', 'ומפרק אותו חלק אחרי חלק, מהמשקולות ועד הבסיס.', { hold: 9 }],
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
    const tSh = T.sheets.t0;
    const tA = tSh + 0.5;
    // The first sheet is laid slowly, as two rolls; the others follow fast, there and back.
    const SLOW = [3.6, 2.6];
    const tFast = tA + SLOW[0] + 0.5 + SLOW[1] + 0.4;
    const tB = T.sheets.end - 0.4;
    const per = (tB - tFast) / (NS - 1);
    const sheetMats = [M.bitumen, own(M.bitumen, { color: new THREE.Color(0x2a2a2e) })];
    const crossesCore = (i) => rz0 + (i + 1) * pitch > CORE.z0 - 0.15;
    /** Where the roll of sheet i is at time t, and which way it goes. */
    const front = (i, t) => {
      if (i === 0) {
        if (t < tA + SLOW[0] + 0.5) return { x: rx0 * (1 - clamp01((t - tA) / SLOW[0])), dir: 1 };
        return { x: rx1 * clamp01((t - tA - SLOW[0] - 0.5) / SLOW[1]), dir: 1 };
      }
      const p = clamp01((t - tFast - (i - 1) * per) / (per * 0.92));
      const dir = i % 2 ? -1 : 1;
      return { x: dir > 0 ? rx0 + (rx1 - rx0) * p : rx1 - (rx1 - rx0) * p, dir };
    };
    const sheets = [];
    for (let i = 0; i < NS; i++) {
      const z0 = rz0 + i * pitch;
      const z1 = Math.min(rz1, z0 + pitch + 0.06);
      const y = ROOFY + 0.004 + (i % 2) * 0.005;
      const runs = crossesCore(i) ? [[rx0, CORE.x0 - 0.02], [CORE.x1 + 0.02, rx1]] : [[rx0, rx1]];
      sheets.push(runs.map(([a, b]) => {
        const m = mesh(new BoxBatch().span(0, 0, z0, b - a, 0.008, z1).build(), sheetMats[i % 2], { cast: false });
        m.position.set(a, y, 0);
        m.visible = false;
        top.add(m);
        return { m, a, b };
      }));
    }
    A.each((t) => {
      sheets.forEach((pieces, i) => {
        const { x, dir } = front(i, t);
        for (const { m, a, b } of pieces) {
          const u = t < tA ? 0 : dir > 0 ? clamp01((x - a) / (b - a)) : clamp01((b - x) / (b - a));
          m.visible = u > 0.001;
          m.scale.x = Math.max(u, 0.001);
          m.position.x = dir > 0 ? a : b - (b - a) * u;
        }
      });
    });
    // the roll that is being laid, and the flame that melts its underside
    const roll = new THREE.Group();
    roll.add(cyl(0.1, pitch, M.bitumen, { axis: 'z', seg: 12 }));
    const flame = mesh(new BoxBatch().add(0.16, -0.06, 0, 0.14, 0.05, pitch * 0.9).build(), new THREE.MeshBasicMaterial({ color: 0xff9a2e }), { cast: false });
    roll.add(flame);
    roll.visible = false;
    top.add(roll);
    // two roofers: one walks backwards with the gas torch, one presses the fresh sheet with a roller
    const torchMan = person({ vest: 'vestOrange', helmet: 'helmet' });
    {
      const tb = new BoxBatch().bar([0.32, 0.95, -0.2], [0.78, 0.2, 0], 0.025);
      torchMan.add(tb.mesh(M.steelDark));
      torchMan.add(mesh(new BoxBatch().bar([-0.45, 0.6, 0.45], [0.3, 0.98, -0.2], 0.018).build(), M.black, { cast: false }));
      torchMan.add(cyl(0.13, 0.55, M.blue, { seg: 12, pos: [-0.45, 0.29, 0.45] }));
    }
    const presser = person({ vest: 'vest', helmet: 'helmetYellow' });
    {
      presser.add(mesh(new BoxBatch().bar([0.3, 0.92, 0], [0.74, 0.1, 0], 0.03).build(), M.wood));
      presser.add(cyl(0.07, 0.34, M.steelDark, { axis: 'z', seg: 10, pos: [0.76, 0.07, 0] }));
    }
    for (const m of [torchMan, presser]) {
      m.visible = false;
      top.add(m);
    }
    const tCrew = tS + 6.2;
    A.each((t) => {
      const on = t >= tA && t < tB;
      const crew = t >= tCrew && t < T.lap.end - 0.2;
      roll.visible = on;
      torchMan.visible = presser.visible = crew;
      if (!crew) return;
      const tt = Math.min(Math.max(t, tA), tB - 0.01);
      const i = tt < tFast ? 0 : Math.min(NS - 1, 1 + Math.floor((tt - tFast) / per));
      const { x, dir } = front(i, tt);
      const zc = rz0 + (i + 0.5) * pitch;
      const inCore = crossesCore(i) && x > CORE.x0 - 1.4 && x < CORE.x1 + 1.4;
      if (inCore) roll.visible = torchMan.visible = presser.visible = false;
      roll.position.set(x + dir * 0.1, ROOFY + 0.115, zc);
      roll.rotation.y = dir > 0 ? 0 : Math.PI;
      flame.visible = on && Math.floor(t * 12) % 3 !== 0;
      const lim = (v) => Math.min(rx1 - 0.3, Math.max(rx0 + 0.3, v));
      torchMan.position.set(lim(x + dir * 1.05), ROOFY + 0.012, zc);
      torchMan.rotation.y = dir > 0 ? Math.PI : 0;
      presser.position.set(lim(x - dir * 1.5), ROOFY + 0.02, zc + pitch * 0.25);
      presser.rotation.y = dir > 0 ? 0 : Math.PI;
      const moving = on && t > tA + 0.05;
      torchMan.pose({ walk: moving ? x * 3 : 0, armL: 0.3, armR: 0.95 });
      presser.pose({ walk: moving ? x * 3 + 1 : 0, armL: 0.85, armR: 0.85 });
    });
    // the rolls come up on a pallet: a truck brings it, the crane lifts it to the roof
    {
      const stockOf = () => {
        const sg = new THREE.Group();
        sg.add(mesh(new BoxBatch().add(0, 0.06, 0, 1.15, 0.12, 1.15).build(), M.wood));
        const rolls = [];
        for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
          const r = cyl(0.14, 1.0, M.bitumen, { seg: 12, pos: [ix * 0.33, 0.62, iz * 0.33] });
          sg.add(r);
          rolls.push(r);
        }
        sg.userData.rolls = rolls;
        return sg;
      };
      const YARD = V(21.2, 0.012, -2.4); // in the yard north of the office
      const SPOT = V(8.3, ROOFY + 0.01, 5.7);
      const decoy = stockOf();
      decoy.visible = false;
      const dl = truckDelivery(A, scene, { load: decoy, size: [1.15, 1.12, 1.15], tIn: tS - 8.8, tLift: tS - 4.4, dest: [YARD.x, YARD.y, YARD.z], park: [17.0, 2.6] });
      world.gate.open(tS - 9.4);
      world.gate.close(dl.tGone - 0.8);
      const stock = stockOf();
      stock.visible = false;
      top.add(stock);
      const DY = 1.12 + 1.2;
      const tUp = tS + 1.5;
      A.hide(decoy, tUp);
      A.show(stock, tUp);
      crane.go(tS - 2.0, tS + 0.4, { x: YARD.x, z: YARD.z }, 14);
      crane.go(tS + 0.4, tUp, null, DY);
      crane.go(tUp + 0.1, tUp + 1.4, null, ROOFY + 4 + DY);
      crane.go(tUp + 1.5, tUp + 3.4, { x: SPOT.x, z: SPOT.z }, ROOFY + 3 + DY);
      crane.go(tUp + 3.5, tUp + 4.5, null, SPOT.y + DY);
      crane.ride(stock, tUp, tUp + 4.6, YARD, SPOT, DY, [0.55, 0.55, 0.12]);
      crane.go(tUp + 5.0, tUp + 6.2, null, ROOFY + 12);
      crane.go(tUp + 6.4, tUp + 9.0, { slew: Math.PI * 0.5, r: 16, dir: true }, 28);
      // the rolls are used up one by one; the empty pallet goes before the last sheets reach its place
      stock.userData.rolls.forEach((r, j) => A.hide(r, tA + ((j + 1) / 10) * (tFast + 10 * per - tA)));
      A.hide(stock, tFast + 10.6 * per);
      label('גלילי יריעות', V(SPOT.x, SPOT.y + 1.2, SPOT.z), tUp + 4.4, tSh + 1.2);
    }
    label('מבער גז', roll, tA + 1.0, tA + 3.4);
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

    // ---- the flood test: plug the drains, open the tap, wait, pull the plug ----------------------------
    const tFl = T.flood.t0;
    const tF1 = T.flood1.t0;
    const tF2 = T.flood2.t0;
    const tOn = tFl + 4.6; // the tap is opened
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x3f93c8, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0 });
    const wb = new BoxBatch();
    for (const [x0, x1, z0, z1] of tile([[rx0 + 0.02, rx1 - 0.02, rz0 + 0.02, rz1 - 0.02]], [[CORE.x0 - 0.05, CORE.x1 + 0.05, CORE.z0 - 0.05, B.z1]])) wb.span(x0, 0.02, z0, x1, 0.08, z1);
    const water = wb.mesh(waterMat, { cast: false });
    water.position.y = ROOFY;
    water.visible = false;
    top.add(water);
    A.fade(waterMat, tOn + 0.6, T.flood.end - 0.2, 0.78, 0, [water]);
    A.tween(water.scale, 'y', tOn + 0.6, T.flood.end - 0.2, 1, 'lin', 0.15);
    A.fade(waterMat, tF2 + 1.3, tF2 + 4.2, 0, undefined, [water]);
    A.tween(water.scale, 'y', tF2 + 1.3, tF2 + 4.2, 0.15, 'lin');
    label('מים', V(3.5, ROOFY + 0.08, 0.5), tF1 + 0.4, T.flood1.end - 0.3);
    // the drains of the roof, by the north parapet, and their plugs
    const DRAINS = [[9.2, -6.2], [-9.2, -6.2]];
    const plugMat = new THREE.MeshStandardMaterial({ color: 0xd8352b, roughness: 0.5 });
    DRAINS.forEach(([dx, dz], i) => {
      const dr = new THREE.Group();
      dr.add(cyl(0.2, 0.014, M.galv, { seg: 18, pos: [0, 0.022, 0] }));
      dr.add(cyl(0.12, 0.016, M.black, { seg: 18, pos: [0, 0.024, 0] }));
      dr.position.set(dx, ROOFY, dz);
      dr.visible = false;
      top.add(dr);
      A.show(dr, T.lap.t0);
      const plug = new THREE.Group();
      plug.add(cyl(0.12, 0.07, plugMat, { seg: 16, pos: [0, 0.06, 0] }));
      plug.add(cyl(0.03, 0.09, plugMat, { seg: 8, pos: [0, 0.13, 0] }));
      plug.position.set(dx, ROOFY, dz);
      plug.visible = false;
      top.add(plug);
      A.drop(plug, tFl + 1.5 + i * 0.2, tFl + 2.0 + i * 0.2, 0.55, 'in');
      A.lift(plug, tF2 + 0.8 + i * 0.2, tF2 + 1.3 + i * 0.2, 0.6, 'out');
    });
    // the water turns around the open drain as it runs out
    const swirl = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const arm = mesh(new BoxBatch().add(0.3, 0, 0.05, 0.34, 0.004, 0.035).add(0.5, 0, -0.08, 0.2, 0.004, 0.03).build(), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8 }), { cast: false });
      arm.rotation.y = (k * Math.PI * 2) / 3;
      swirl.add(arm);
    }
    swirl.position.set(DRAINS[0][0], ROOFY + 0.085, DRAINS[0][1]);
    swirl.visible = false;
    top.add(swirl);
    A.span(swirl, tF2 + 1.4, tF2 + 4.0);
    A.tween(swirl.position, 'y', tF2 + 1.4, tF2 + 4.0, ROOFY + 0.035, 'lin');
    A.each((t) => {
      if (swirl.visible) swirl.rotation.y = -t * 5;
    });
    // one roofer at the drain, on his knees
    const plugMan = person({ vest: 'vestOrange', helmet: 'helmet' });
    plugMan.position.set(DRAINS[0][0] - 0.05, ROOFY + 0.02, DRAINS[0][1] + 0.62);
    plugMan.rotation.y = Math.PI / 2; // facing the drain, to the north
    plugMan.visible = false;
    top.add(plugMan);
    A.span(plugMan, tFl + 1.0, tFl + 3.4);
    A.span(plugMan, tF2 - 0.2, tF2 + 4.4);
    A.each((t) => {
      if (!plugMan.visible) return;
      const busy = (t > tFl + 1.1 && t < tFl + 2.4) || (t > tF2 + 0.4 && t < tF2 + 1.5);
      plugMan.pose({ armL: busy ? 1.1 : 0.4, armR: busy ? 1.1 + 0.1 * Math.sin(t * 8) : 0.4, kneel: 1, ground: ROOFY + 0.02 });
    });
    label('פתח ניקוז', V(DRAINS[0][0], ROOFY + 0.03, DRAINS[0][1]), tFl + 0.2, tFl + 1.6);
    label('פקק', V(DRAINS[0][0], ROOFY + 0.18, DRAINS[0][1]), tFl + 2.1, tFl + 3.0);
    // the tap on the wall of the room on the roof, its hose, and the water that runs from it
    {
      const TX = 1.3;
      const TZ = CORE.z0 - 0.06;
      const tap = new BoxBatch().add(TX, 0.75, TZ - 0.03, 0.05, 0.05, 0.12).add(TX, 0.82, TZ - 0.07, 0.12, 0.025, 0.03);
      const tapM = tap.mesh(M.galv);
      const END = [2.4, 0.06, 0.2];
      const hose = mesh(new BoxBatch().bar([TX, 0.74, TZ - 0.09], [TX, 0.05, TZ - 0.2], 0.035).bar([TX, 0.05, TZ - 0.2], END, 0.035).build(), new THREE.MeshStandardMaterial({ color: 0x3c9a4a, roughness: 0.6 }));
      const tg = new THREE.Group();
      tg.add(tapM, hose);
      tg.position.y = ROOFY;
      tg.visible = false;
      top.add(tg);
      A.span(tg, tFl - 0.3, tF2 + 0.6);
      const spray = waterSpray(A, { drop: 0.05, reach: 0.9, jets: 3 });
      spray.position.set(END[0], ROOFY + END[1], END[2]);
      spray.rotation.y = Math.atan2(-(END[2] - (TZ - 0.2)), END[0] - TX);
      spray.visible = false;
      top.add(spray);
      A.span(spray, tOn, tF1 + 0.6);
      A.each((t) => {
        if (spray.visible && spray.update) spray.update(t);
      });
      const tapMan = person({ vest: 'vest', helmet: 'helmetYellow' });
      tapMan.position.set(TX - 0.45, ROOFY + 0.02, TZ - 0.5);
      tapMan.rotation.y = -Math.PI / 2 + 0.5; // facing the tap
      tapMan.visible = false;
      top.add(tapMan);
      A.span(tapMan, tFl + 2.6, tOn + 1.6);
      A.each((t) => {
        if (!tapMan.visible) return;
        const busy = t > tOn - 0.9 && t < tOn + 0.3;
        tapMan.pose({ armL: 0.2, armR: busy ? 1.0 + 0.2 * Math.sin(t * 7) : 0.2 });
      });
      label('ברז', V(TX, ROOFY + 0.85, TZ - 0.07), tFl + 3.6, tOn + 1.6);
    }

    // ---- solar water heaters, on the sealed roof ----------------------------------------------------
    const tRf = T.heat.t0;
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x10161f, roughness: 0.15, metalness: 0.6 });
    const heater = () => {
      const u = new THREE.Group();
      const TILT = 0.7; // the collector leans back from its lower edge at the front
      const L = 1.9;
      const ZF = 0.75; // the lower edge
      const top = 0.2 + L * Math.sin(TILT);
      const zb = ZF - L * Math.cos(TILT);
      const panel = new THREE.Group();
      panel.position.set(0, 0.2, ZF);
      panel.rotation.x = TILT;
      panel.add(mesh(new BoxBatch().add(0, 0.04, -L / 2, 1.0, 0.08, L).build(), glassMat));
      panel.add(mesh(new BoxBatch().add(0, 0.04, -L / 2, 1.06, 0.06, L + 0.06).build(), M.galv));
      u.add(panel);
      const fr = new BoxBatch();
      for (const x of [-0.45, 0.45]) {
        fr.span(x - 0.025, 0, zb - 0.05, x + 0.025, top + 0.1, zb); // the back legs
        fr.span(x - 0.025, 0, ZF - 0.03, x + 0.025, 0.2, ZF + 0.02); // the front feet
        fr.span(x - 0.025, 0, zb - 0.05, x + 0.025, 0.04, ZF + 0.02); // along the roof
        fr.span(x - 0.03, top + 0.1, zb - 0.32, x + 0.03, top + 0.16, zb + 0.22); // the saddle of the tank
      }
      fr.span(-0.45, top * 0.5, zb - 0.045, 0.45, top * 0.5 + 0.04, zb - 0.005);
      u.add(fr.mesh(M.galv));
      u.add(cyl(0.27, 1.3, M.white, { axis: 'x', seg: 18, pos: [0, top + 0.43, zb - 0.05] }));
      u.add(mesh(new BoxBatch().bar([-0.3, top + 0.2, zb - 0.05], [-0.3, 0.02, zb - 0.2], 0.03).bar([0.3, top + 0.2, zb - 0.05], [0.3, 0.02, zb - 0.2], 0.03).build(), M.white));
      u.userData.top = top + 0.7;
      return u;
    };
    const heaters = [];
    const HX = [-8.2, -6.3, -4.4, 4.5, 6.4];
    for (let i = 0; i < 10; i++) {
      const u = heater();
      u.position.set(HX[i % 5], ROOFY, i < 5 ? -2.2 : -5.4);
      u.visible = false;
      top.add(u);
      heaters.push(u);
    }
    // the crane lowers the first one, two men turn it to face the sun's side; the others follow
    {
      const u = heaters[0];
      const HOME = u.position.clone();
      const FROM = V(21.2, 0.012, -2.4); // it waits in the yard north of the office
      const DY = u.userData.top + 1.2;
      A.show(u, tRf - 7);
      crane.go(tRf - 6.4, tRf - 3.8, { x: FROM.x, z: FROM.z }, DY);
      crane.go(tRf - 3.5, tRf - 1.5, null, ROOFY + 5 + DY);
      crane.go(tRf - 1.4, tRf + 1.3, { x: HOME.x, z: HOME.z }, ROOFY + 3 + DY);
      crane.go(tRf + 1.4, tRf + 3.0, null, ROOFY + DY);
      crane.ride(u, tRf - 3.5, tRf + 3.1, FROM, HOME, DY, [0.45, 0.7, 0.3]);
      crane.go(tRf + 3.4, tRf + 4.8, null, ROOFY + 12);
      crane.go(tRf + 5.0, tRf + 7.6, { slew: Math.PI * 0.5, r: 16, dir: true }, 28);
      const guides = [[-1.0, 0.9], [1.0, 0.6]].map(([dx, dz], i) => {
        const m = person({ vest: i ? 'vestOrange' : 'vest', helmet: 'helmetYellow' });
        m.position.set(HOME.x + dx, ROOFY, HOME.z + dz);
        m.rotation.y = Math.atan2(dz, -dx);
        m.visible = false;
        top.add(m);
        A.span(m, tRf - 0.3, T.heat2.end - 0.2);
        return m;
      });
      A.each((t) => {
        if (!guides[0].visible) return;
        const up = t < tRf + 3.2 ? 1.7 + 0.25 * Math.sin(t * 3) : 0.2;
        guides.forEach((m, i) => m.pose({ armL: up, armR: up + 0.1 * i }));
      });
    }
    for (let i = 1; i < 10; i++) A.drop(heaters[i], tRf + 3.8 + i * 0.3, tRf + 4.3 + i * 0.3, 1.5);
    label('קולט', V(-8.2, ROOFY + 0.9, -1.9), T.heat2.t0 + 0.4, T.heat2.end - 0.3);
    label('דוד', V(-8.2, ROOFY + 2.15, -2.95), T.heat2.t0 + 1.6, T.heat2.end - 0.3);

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
    const MC = [17.3, 0]; // clear of the office and of the concrete bucket
    world.gate.open(tC - 0.8);
    A.show(mc.g, tC - 0.4);
    mc.place(0, 60, 18.6, 180);
    mc.drive(tC - 0.4, tC + 3.6, [[60, 18.6], [30, 18.5], [22.5, 17.2], [18.4, 13.6], [17.4, 8], [17.3, 3], MC], { ease: 'io' });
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
    for (const i of [0, 1, 2]) lower(P.weights[i], D * 0.8, -10.7, 2.0);
    for (let i = 2; i >= 0; i--) lower(P.jib[i], D, 6.75 + i * 12, 2.8);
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
    mc.drive(tEnd + 2.3, tEnd + 4.4, [MC, [17.3, 3], [17.4, 8], [18.4, 13.6], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    mc.drive(tEnd + 4.5, tEnd + 6.5, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mc.g, tEnd + 6.5);
    world.gate.close(tEnd + 5.4);

    world.exterior = { plaster: plaster[2], stone, rails, sheets: top };

    // ---- the camera -------------------------------------------------------------------------------------
    cam.cut(tS - 0.3, { az: -26, el: 24, d: 68, at: [5, ROOFY - 5, 0], fov: 30 });
    cam.to(tS, T.seal.end - 0.6, { az: -16, el: 34, d: 46, at: [4, ROOFY - 1, 0] });
    cam.cut(tSh - 0.3, { az: -26, el: 24, d: 15, at: [-7.6, ROOFY + 0.5, -6.0], fov: 30 });
    cam.to(tA, tA + SLOW[0], { az: -8, el: 26, d: 15, at: [-2.2, ROOFY + 0.5, -6.0] }, 'lin');
    cam.to(tA + SLOW[0] + 0.2, tFast + 0.8, { az: -8, el: 46, d: 36, at: [0, ROOFY, -0.5] });
    cam.to(tFast + 1.0, T.sheets.end - 0.3, { az: -2, el: 46, d: 36, at: [0, ROOFY, -0.5] }, 'lin');
    cam.to(tLp, tLp + 2.0, { az: 100, el: 30, d: 9, at: [-9.3, ROOFY + 0.2, 0.9] });
    cam.to(tLp + 2.2, T.lap.end - 0.3, { az: 94, el: 30, d: 9, at: [-9.3, ROOFY + 0.2, 1.1] }, 'lin');
    cam.to(tFl - 0.1, tFl + 0.9, { az: -82, el: 30, d: 6.5, at: [9.0, ROOFY + 0.3, -6.0] });
    cam.to(tFl + 1.0, tFl + 2.8, { az: -76, el: 30, d: 6.0, at: [9.0, ROOFY + 0.3, -6.0] }, 'lin');
    cam.to(tFl + 3.0, tFl + 4.0, { az: 150, el: 22, d: 8, at: [1.5, ROOFY + 0.5, 1.3] });
    cam.to(tFl + 4.2, tOn + 1.2, { az: 146, el: 22, d: 7.6, at: [1.7, ROOFY + 0.4, 1.0] }, 'lin');
    cam.to(tOn + 1.4, T.flood.end - 0.3, { az: 14, el: 40, d: 40, at: [0, ROOFY, 0] });
    cam.to(tF1, T.flood1.end - 0.3, { az: 22, el: 38, d: 40, at: [0, ROOFY, 0] }, 'lin');
    cam.to(tF2, tF2 + 1.0, { az: -82, el: 32, d: 6.5, at: [9.0, ROOFY + 0.3, -6.0] });
    cam.to(tF2 + 1.2, T.flood2.end - 0.6, { az: -74, el: 34, d: 6.0, at: [9.0, ROOFY + 0.2, -6.0] }, 'lin');
    cam.cut(tRf - 0.3, { az: -34, el: 16, d: 40, at: [-2, ROOFY + 3.6, -2.5], fov: 30 });
    cam.to(tRf, tRf + 3.2, { az: -30, el: 24, d: 17, at: [-7.6, ROOFY + 1.4, -2.4] });
    cam.to(tRf + 3.4, T.heat2.end - 0.4, { az: -24, el: 30, d: 30, at: [-3, ROOFY + 0.8, -3] });
    cam.to(tP - 0.2, tP + 2.4, { az: -32, el: 12, d: 50, at: [-3, 8.5, 2] });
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
