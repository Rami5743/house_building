// Chapter 3 — digging the pit: an excavator loads tippers lane by lane, the
// ramp is cut last, a roller compacts the floor and the piles are set out.

import * as THREE from '../vendor/three.module.js';
import { stretchBox, cyl, talus, mesh } from '../world/geo.js';
import { smooth } from '../engine/anim.js';
import { PIT, PILES } from '../world/spec.js';
import { groundAt } from '../world/site.js';
import { own } from '../world/mats.js';
import { excavator, roller } from '../world/machines.js';
import { dumpTruck } from '../world/vehicles.js';
import { walker, tripod, stake } from '../world/people.js';

const beats = [
  ['start', 'עכשיו חופרים. היסודות של הבניין ייבנו בתוך בור.', { hold: 0.8 }],
  ['exc', 'את הבור חופר *מחפר*: כלי על זחלים, עם זרוע ארוכה וכף בקצה.', { hold: 2.2 }],
  ['dig', 'הוא ממלא את הכף באדמה, מסתובב, ומרוקן אותה אל משאית.', { hold: 4.5 }],
  ['full', 'משאית מלאה יוצאת, ומשאית ריקה נכנסת במקומה.', { hold: 3.5 }],
  ['back', 'המחפר עומד על קרקע שעוד לא נחפרה, חופר לפניו, ונוסע אחורה.', { hold: 3.5 }],
  ['depth', 'הבור כאן לא עמוק, רק מטר וחצי, כי לבניין הזה אין מרתף.', { hold: 3.5 }],
  ['slopes', 'את צדי הבור חופרים בשיפוע, כדי שהאדמה לא תיפול פנימה.', { hold: 3.5 }],
  ['ramp', 'בצד אחד נשארת *רמפה*: דרך משופעת, שבה כלים יורדים אל הבור.', { hold: 3.5 }],
  ['roller', 'ראשון יורד *מכבש*. התוף הכבד שלו רועד, ולוחץ את האדמה עד שהיא קשה.', { hold: 7 }],
  ['why', 'על אדמה קשה הכלים הכבדים יכולים לעבוד בלי לשקוע.'],
  ['mark', 'לסיום, המודד מסמן בתחתית הבור איפה ייבנו היסודות.', { hold: 5.5 }],
];

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export default {
  id: 'excavation',
  number: 3,
  title: 'חפירה',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'excavation';
    scene.add(g);
    const { top, floor, ramp, depth } = PIT;
    const { lanes, rampFill } = world.site;
    world.site.groundAt = groundAt;

    // ---- the dozer has finished and leaves ---------------------------------------------
    const tS = T.start.t0;
    world.gate.open(tS - 0.4);
    world.dozer.drive(tS, tS + 4.2, [[18.6, -7.5], [17.6, -2], [17.4, 8], [17.2, 14.2], [14.5, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(world.dozer.g, tS + 4.2);

    // ---- the plan of the dig ------------------------------------------------------------
    // Each lane is dug in 9 bites from the west; the excavator stands OFF east of the
    // bite's far edge and backs away after every bite. A visit is one tipper's load.
    const STEP = (top.x1 - top.x0) / 9;
    const OFF = 2.4;
    const zOf = (lane) => (lanes[lane].z0 + lanes[lane].z1) / 2;
    const bite = (lane, k) => ({ lane, f0: top.x0 + k * STEP, f1: top.x0 + (k + 1) * STEP, xe: top.x0 + (k + 1) * STEP + OFF, ze: zOf(lane) });
    const rampBite = (i) => ({ lane: 'r', f0: top.x1 + (i * (ramp.x1 - top.x1)) / 2, f1: top.x1 + ((i + 1) * (ramp.x1 - top.x1)) / 2, xe: 18.3, ze: 0 });
    const sideVisit = (lane, ks, zt, extra = {}) => {
      const bites = ks.map((k) => bite(lane, k));
      const park = [bites[1].xe + 2.55, zt, 0];
      return { bites, parks: bites.map(() => park), kind: 'side', gap: 1.5, ...extra };
    };
    const behindVisit = (ks, extra = {}) => {
      const bites = ks.map((k) => bite(1, k));
      return { bites, parks: bites.map((b) => [b.xe + 6.6, 0, 0]), kind: 'behind', gap: 1.5, ...extra };
    };
    const visits = [
      sideVisit(0, [0, 1, 2], -1.7),
      sideVisit(0, [3, 4, 5], -1.7),
      sideVisit(0, [6, 7, 8], -1.7, { gap: 3.2, move: 'toFront' }),
      sideVisit(2, [0, 1, 2], 1.7),
      sideVisit(2, [3, 4, 5], 1.7),
      sideVisit(2, [6, 7, 8], 1.7, { gap: 3.4, move: 'toMid', exitX: 18.3 }),
      behindVisit([0, 1, 2]),
      behindVisit([3, 4, 5, 6], { gap: 2.9, exitX: 17.2 }),
      { bites: [bite(1, 7), bite(1, 8), rampBite(0), rampBite(1)], parks: [[17.9, 2.5, 270], [17.9, 2.5, 270], [17.6, 6.4, 270], [17.6, 6.4, 270]], kind: 'yard', gap: 0 },
    ];

    // ---- the clock of the dig -------------------------------------------------------------
    const tA = T.dig.t0 - 0.5; // the first bite
    const depart0 = T.full.t0 - 0.3; // the first tipper leaves
    const tR = T.ramp.t0 + 0.4; // the first bite of the ramp
    const slow = (depart0 - 0.1 - tA) / 3;
    const cR = 1.6;
    const PRE = 0.7; // before the ramp: the tipper pulls forward, the excavator backs off
    const nFast = visits.slice(1).reduce((n, v) => n + v.bites.filter((b) => b.lane !== 'r').length, 0);
    const gaps = visits.slice(0, -1).reduce((s, v) => s + v.gap, 0);
    const fast = Math.max(0.45, (tR - PRE - depart0 - gaps) / nFast);
    let t = tA;
    visits.forEach((v, n) => {
      v.t = [];
      v.d = [];
      v.bites.forEach((b, i) => {
        if (b.lane === 'r' && i > 0 && v.bites[i - 1].lane !== 'r') t = tR;
        const d = n === 0 ? slow : b.lane === 'r' ? cR : fast;
        v.t.push(t);
        v.d.push(d);
        t += d;
      });
      v.ready = v.t[0] + 0.55 * v.d[0]; // parked before the first bucket swings over
      v.depart = t + (n === 0 ? 0.1 : 0.05);
      t = v.depart + v.gap;
    });
    visits[0].ready = T.dig.t0 + 0.5;
    const tDug = visits[visits.length - 1].depart;

    // ---- the excavator ----------------------------------------------------------------------
    const ex = excavator(A);
    g.add(ex.g);
    world.excavator = ex;
    const tE = T.exc.t0;
    A.show(ex.g, tE - 0.6);
    ex.place(0, 46, 18.4, 180);
    const first = visits[0].bites[0];
    ex.drive(tE - 0.6, tE + 5.2, [[46, 18.4], [26, 18.2], [20.3, 16.8], [18.4, 13.4], [18.3, 6], [16, -2.5], [8, -5.6], [-3, -6], [first.xe, first.ze]], { ease: 'io' });
    label('מחפר', () => ex.g.position.clone().setY(4.6), tE + 1.2, T.exc.end + 0.6);
    label('כף', () => ex.upper.localToWorld(new THREE.Vector3(ex.state.reach, ex.state.height - 0.95, 0)), tA + 0.3, tA + slow * 1.4);

    const fronts = { 0: { x: top.x0 }, 1: { x: top.x0 }, 2: { x: top.x0 }, r: { x: top.x1 } };
    const S = ex.state;
    const bedOf = ([x, z, h]) => {
      const a = THREE.MathUtils.degToRad(h);
      return [x - 1.05 * Math.cos(a), z + 1.05 * Math.sin(a)];
    };

    // ---- the tippers ----------------------------------------------------------------------
    const trucks = [dumpTruck(A, { body: 'orange' }), dumpTruck(A, { body: 'blue' })];
    for (const tr of trucks) {
      g.add(tr.g);
      tr.g.visible = false;
    }
    world.tippers = trucks;
    const arrive = [[78, 18.6], [40, 18.5], [25, 18.3], [20.5, 16.9], [18.6, 13.8], [18.6, 9], [18.8, 4], [18.8, -4.5]];
    const backIn = (xp, zt) => {
      const pts = [[18.8, -4.5], [18.7, zt - 1.8], [17.6, zt - 0.3]];
      if (xp < 14) pts.push([15, zt]);
      pts.push([xp, zt]);
      return pts;
    };
    const leave = (xp, zt, e = 16.3) => [[xp, zt], [Math.max(xp + 2, e - 2.3), zt + 0.25], [e + 0.3, zt + 3.2], [e, 9], [e, 12.5], [e - 0.7, 15.4], [e - 3.8, 17.9], [5, 18.6], [-75, 18.6]];

    visits.forEach((v, n) => {
      const tr = trucks[n % 2];
      const [px, pz] = v.parks[0];
      const quick = n > 0;
      // in
      if (v.kind === 'yard') {
        // backs in from the street, to stand with its tail to the excavator
        const a = v.ready - 2.0;
        A.show(tr.g, a);
        tr.place(a, 78, 18.6, 180);
        tr.drive(a, a + 0.8, [[78, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
        tr.drive(a + 0.8, v.ready, [[9, 18.5], [13.5, 17.9], [16.9, 15.2], [17.8, 11], [px, pz]], { reverse: true });
      } else {
        const dF = quick ? 0.9 : 3.0;
        const dB = quick ? 0.8 : 2.6;
        const a = v.ready - dB - dF;
        A.show(tr.g, a);
        tr.place(a, 78, 18.6, 180);
        tr.drive(a, a + dF, arrive, { ease: quick ? 'lin' : 'out' });
        tr.drive(a + dF, v.ready, backIn(px, pz), { reverse: true });
      }
      A.set(tr.state, 'load', v.ready - 3.5, 0);
      // loading, bite by bite
      v.bites.forEach((b, i) => {
        const c0 = v.t[i];
        const d = v.d[i];
        const p = (f) => c0 + f * d;
        const park = v.parks[i];
        const [bx, bz] = bedOf(park);
        const swT = wrap(Math.atan2(-(bz - b.ze), bx - b.xe) - Math.PI);
        const rT = Math.min(7.1, Math.hypot(bx - b.xe, bz - b.ze));
        const isRamp = b.lane === 'r';
        const r0 = isRamp ? b.xe - b.f0 - 0.9 : 5.0;
        const r1 = isRamp ? b.xe - b.f1 + 0.9 : 3.0;
        const y0 = isRamp ? -0.45 + (1.5 * (b.f0 - top.x1)) / (ramp.x1 - top.x1) * 0.8 : -0.45;
        const sw0 = isRamp ? 0 : [0.28, -0.28, 0][i % 3];
        // reach out and down, drag the bucket in, lift, swing, empty, swing back
        A.tween(S, 'swing', p(0), p(0.1), sw0);
        A.tween(S, 'reach', p(0), p(0.12), r0);
        A.tween(S, 'height', p(0), p(0.12), y0);
        A.tween(S, 'curl', p(0), p(0.1), 0.1);
        A.tween(S, 'reach', p(0.12), p(0.38), r1);
        A.tween(S, 'height', p(0.12), p(0.38), y0 - 0.1);
        A.tween(S, 'curl', p(0.14), p(0.38), 1);
        A.tween(S, 'load', p(0.2), p(0.38), 1, 'lin');
        A.tween(fronts[b.lane], 'x', p(0.12), p(0.38), b.f1, 'lin', b.f0);
        A.tween(S, 'height', p(0.38), p(0.52), 3.75);
        A.tween(S, 'reach', p(0.38), p(0.6), rT);
        A.tween(S, 'swing', p(0.42), p(0.62), swT);
        A.tween(S, 'curl', p(0.62), p(0.7), 0);
        A.tween(S, 'load', p(0.63), p(0.7), 0, 'lin');
        A.tween(tr.state, 'load', p(0.63), p(0.72), (i + 1) / v.bites.length, 'lin');
        A.tween(S, 'swing', p(0.74), p(0.94), 0);
        A.tween(S, 'reach', p(0.74), p(0.96), 4.4);
        A.tween(S, 'height', p(0.74), p(0.96), 1.3);
        // back away to the next bite; a tipper standing behind moves with it
        const nb = v.bites[i + 1];
        if (nb && nb.lane !== 'r' && b.lane !== 'r') {
          ex.drive(p(0.76), p(0.98), [[b.xe, b.ze], [nb.xe, nb.ze]], { reverse: true });
          const np = v.parks[i + 1];
          if (np[0] !== park[0]) tr.drive(p(0.74), p(0.96), [[park[0], park[1]], [np[0], np[1]]]);
        }
      });
      // out
      const last = v.parks[v.parks.length - 1];
      if (v.kind === 'yard') {
        // before the ramp the tipper pulls forward, and the excavator backs off to the yard
        const r = v.bites.findIndex((b) => b.lane === 'r');
        const p0 = v.parks[r - 1];
        tr.drive(tR - PRE, tR - PRE + 0.3, [[p0[0], p0[1]], [last[0], last[1]]]);
        ex.drive(tR - PRE + 0.25, tR - 0.05, [[v.bites[r - 1].xe, 0], [v.bites[r].xe, 0]], { reverse: true });
        tr.drive(v.depart + 0.2, v.depart + 3.4, [[last[0], last[1]], [17.3, 11], [17.0, 14.3], [14.5, 17.6], [6, 18.6], [-75, 18.6]], { ease: 'in' });
        A.hide(tr.g, v.depart + 3.4);
      } else {
        const dL = quick ? 1.7 : 4.2;
        tr.drive(v.depart, v.depart + dL, leave(last[0], last[1], v.exitX), { ease: quick ? 'lin' : 'in' });
        A.hide(tr.g, v.depart + dL);
      }
      // the excavator crosses to the next lane
      const lb = v.bites[v.bites.length - 1];
      const nx = visits[n + 1] && visits[n + 1].bites[0];
      if (v.move === 'toFront') {
        ex.spin(v.depart + 0.5, v.depart + 1.0, lb.xe, lb.ze, 180, 270);
        ex.drive(v.depart + 1.0, v.depart + 3.0, [[lb.xe, lb.ze], [14.2, -1.5], [11, 0.3], [2, 1.2], [-2.5, 5.2], [-4.8, nx.ze], [nx.xe, nx.ze]]);
      } else if (v.move === 'toMid') {
        ex.spin(v.depart + 0.6, v.depart + 1.1, lb.xe, lb.ze, 180, 90);
        ex.drive(v.depart + 1.1, v.depart + 3.1, [[lb.xe, lb.ze], [14.0, 2.2], [10, 0.2], [-4, 0], [nx.xe, nx.ze]]);
      } else if (nx && nx.xe !== lb.xe) {
        ex.drive(v.depart + 0.2, v.depart + 0.9, [[lb.xe, lb.ze], [nx.xe, nx.ze]], { reverse: true });
      }
    });
    label('משאית רכינה', () => trucks[0].g.position.clone().setY(3.7), visits[0].ready - 1.4, visits[0].ready + 2.6);

    // the excavator folds its arm and leaves
    A.tween(S, 'reach', tDug + 0.4, tDug + 1.2, 3.4);
    A.tween(S, 'height', tDug + 0.4, tDug + 1.2, 2.0);
    A.tween(S, 'curl', tDug + 0.4, tDug + 1.2, 0.9);
    ex.spin(tDug + 0.9, tDug + 1.6, 18.3, 0, 180, 270);
    ex.drive(tDug + 1.6, tDug + 5.4, [[18.3, 0], [18.3, 6], [17.8, 11.5], [17.2, 14.3], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(ex.g, tDug + 5.4);

    // The face that the bucket leaves is not a clean wall: soil crumbles down from it. A heap of
    // loose soil leans on the face of each lane and moves back with it, and the middle lane, which
    // is dug last, has the same along its two sides wherever its neighbour is already gone.
    const loose = own(M.soilDeep, { side: THREE.DoubleSide });
    const clamp01 = (u) => Math.min(1, Math.max(0, u));
    const faces = lanes.map((ln, i) => {
      const m = mesh(talus(ln.z1 - ln.z0, depth, 1.5, 11 + i), loose, { cast: false });
      m.position.set(ln.x0, -0.01, ln.z0);
      m.visible = false;
      g.add(m);
      return m;
    });
    const sides = [];
    for (let k = 0; k < 9; k++) {
      for (const sgn of [-1, 1]) {
        const m = mesh(talus(STEP, depth, 1.1, 40 + k * 2 + sgn), loose, { cast: false });
        const x0 = top.x0 + k * STEP;
        // the geometry runs along its z and falls towards its -x: turn it to run along x
        m.rotation.y = sgn < 0 ? -Math.PI / 2 : Math.PI / 2;
        m.position.set(sgn < 0 ? x0 + STEP : x0, -0.01, sgn < 0 ? lanes[1].z0 : lanes[1].z1);
        m.visible = false;
        g.add(m);
        sides.push({ m, x0, near: sgn < 0 ? 0 : 2 });
      }
    }
    A.each(() => {
      faces.forEach((m, i) => {
        const f = fronts[i].x;
        const a = clamp01((f - top.x0 - 0.3) / 1.6); // it builds up with the first bite
        const b = clamp01((top.x1 - f) / (STEP * 0.6)); // and is taken with the last one
        m.visible = a > 0.01 && b > 0.01;
        m.position.x = f;
        m.scale.set(Math.max(0.01, a), Math.max(0.01, b), 1);
      });
      for (const { m, x0, near } of sides) {
        const k = clamp01((fronts[near].x - x0) / STEP) * (1 - clamp01((fronts[1].x - x0) / STEP));
        m.visible = k > 0.01;
        m.scale.y = Math.max(0.01, k);
      }
    });

    // the soil goes, and the lime lines on it go with it
    const { lines, stakes, since } = world.lime;
    const base = lines.map((l) => ({ ...l.s }));
    let cutLines = false;
    A.each((now) => {
      for (const i of [0, 1, 2]) lanes[i].cut(fronts[i].x);
      rampFill.cut(fronts.r.x);
      if (now < tA) {
        // before the dig the lines are as chapter 2 left them
        if (cutLines) {
          lines.forEach((l, i) => {
            Object.assign(l.s, base[i]);
            l.sync();
            l.visible = true;
          });
          cutLines = false;
        }
        // the four stakes round the ramp stand where the machines drive: they are pulled out
        // before the machines come
        // (and no stake stands before the surveyor's helper has set it)
        stakes.forEach((st, i) => {
          st.visible = now >= since[i] && (i < 4 || now < tS - 0.4);
        });
        return;
      }
      cutLines = true;
      const [fb, fm, ff, fr] = [fronts[0].x, fronts[1].x, fronts[2].x, fronts.r.x];
      const done = (f, x1) => f >= x1 - 0.01;
      const edge = (i, f, x1) => {
        lines[i].s.x0 = Math.min(x1, Math.max(base[i].x0, f));
        lines[i].sync();
        lines[i].visible = !done(f, x1);
      };
      edge(3, fb, top.x1);
      edge(1, ff, top.x1);
      edge(5, fr, ramp.x1);
      edge(7, fr, ramp.x1);
      lines[2].s.z0 = fb > top.x0 ? lanes[0].z1 : top.z0;
      lines[2].s.z1 = ff > top.x0 ? lanes[2].z0 : top.z1;
      lines[2].sync();
      lines[2].visible = fm <= top.x0;
      lines[4].visible = !done(fb, top.x1);
      lines[0].visible = !done(ff, top.x1);
      lines[6].visible = !done(fr, ramp.x1);
      // the stakes at the corners: (x1,z1) (x0,z1) (x0,z0) (x1,z0) and four round the ramp
      const gone = [done(ff, top.x1), ff > top.x0, fb > top.x0, done(fb, top.x1), true, true, true, true];
      stakes.forEach((st, i) => {
        st.visible = !gone[i];
      });
    });
    label('רמפה', new THREE.Vector3(13.6, -0.6, 0), tR + 2 * cR + 0.3, T.ramp.end);

    // ---- the roller -------------------------------------------------------------------------
    const rl = roller(A, { ground: groundAt });
    g.add(rl.g);
    world.roller = rl;
    const tO = Math.max(T.roller.t0 - 0.6, tDug + 4.6);
    A.show(rl.g, tO);
    rl.place(0, 46, 18.4, 180);
    // It turns back before its nose meets the slope, and its tyres stay on the floor at the other end.
    const xW = floor.x0 + 2.5;
    const xEnd = floor.x1 - 2.2;
    // the firm strip runs a little ahead of the drum, so that it ends at the foot of the slope
    const KF = (floor.x1 - floor.x0) / (floor.x1 - (xW - 1.55));
    const ROWS = 7;
    const rw = (floor.z1 - floor.z0) / ROWS;
    const rz = (j) => floor.z0 + (j + 0.5) * rw;
    const firm = own(M.soilDeep, { color: new THREE.Color(1.42, 1.36, 1.24), roughness: 0.75 });
    const strips = [];
    for (let j = 0; j < ROWS; j++) {
      const s = stretchBox(floor.x1, -depth, floor.z0 + j * rw, floor.x1, -depth + 0.025, floor.z0 + (j + 1) * rw, firm, { cast: false });
      s.visible = false;
      g.add(s);
      strips.push(s);
    }
    world.site.firm = strips;
    const order = [3, 4, 5, 6, 2, 1, 0];
    // in through the gate, down the ramp, and straight on along the middle row
    const tIn = tO + 3.4;
    rl.drive(tO, tIn, [[46, 18.4], [24, 18.2], [19.8, 16.2], [18.6, 12.5], [18.4, 5], [17.6, 1], [15.6, 0], [ramp.x1 - 1, 0]], { ease: 'out' });
    const passes = [];
    let tr0 = tIn;
    order.forEach((j, k) => {
      const dF = k === 0 ? 3.4 : 0.8;
      const dB = 0.65;
      const from = k === 0 ? [[ramp.x1 - 1, 0], [xW, rz(j)]] : [[xEnd, rz(j)], [xW, rz(j)]];
      rl.drive(tr0, tr0 + dF, from, { ease: k === 0 ? 'io' : 'lin' });
      passes.push({ j, a: tr0, b: tr0 + dF, pre: k === 0 ? null : tr0 - dB });
      tr0 += dF + 0.05;
      const nj = order[k + 1];
      if (nj !== undefined) {
        rl.drive(tr0, tr0 + dB, [[xW, rz(j)], [(xW + xEnd) / 2, (rz(j) + rz(nj)) / 2], [xEnd, rz(nj)]], { reverse: true });
        tr0 += dB + 0.05;
      }
    });
    A.tween(rl.state, 'vib', tIn + 1.2, tIn + 1.6, 1);
    A.tween(rl.state, 'vib', tr0, tr0 + 0.3, 0);
    // back out, up the ramp, to stand in the yard
    const lastRow = rz(order[ROWS - 1]);
    rl.drive(tr0 + 0.1, tr0 + 3.4, [[xW, lastRow], [0, lastRow + 2.5], [floor.x1 - 1.5, 0], [15, 0], [17.5, -0.4], [19.9, -3], [20.3, -7.5]], { reverse: true });
    A.each((now) => {
      const drum = rl.g.position.x - 1.55;
      for (const { j, a, b, pre } of passes) {
        const s = strips[j];
        let x0 = floor.x1;
        if (now >= b) x0 = floor.x0;
        else if (now >= a) x0 = Math.max(floor.x0, Math.min(floor.x1, floor.x1 - (floor.x1 - drum) * KF));
        else if (pre !== null && now > pre) x0 = floor.x1 - (floor.x1 - (xEnd - 1.55)) * KF * smooth(Math.min(1, (now - pre) / (a - pre)));
        s.s.x0 = x0;
        s.sync();
        s.visible = x0 < floor.x1 - 0.01;
      }
    });
    label('מכבש', () => rl.g.position.clone().add(new THREE.Vector3(0, 3.4, 0)), tIn - 0.4, T.roller.t0 + 6);

    // ---- setting out the piles ----------------------------------------------------------------
    const tM = T.mark.t0;
    const inst = [8.6, 6.4];
    const station = tripod();
    station.position.set(inst[0], -depth, inst[1]);
    g.add(station);
    const sv = walker(A, { vest: 'vestOrange', ground: groundAt });
    const helper = walker(A, { helmet: 'helmetYellow', ground: groundAt });
    g.add(sv.g, helper.g);
    const tW = tM - 1.5;
    for (const w of [sv, helper]) A.show(w.g, tW);
    sv.place(0, 21, 14.5, 180);
    helper.place(0, 22.5, 15, 180);
    sv.drive(tW, tM + 3.0, [[21, 14.5], [18.4, 11], [17.4, 3], [15.5, 0.6], [11.5, 0.8], [9.4, 4], [inst[0] + 0.7, inst[1] + 0.3]]);
    helper.drive(tW + 0.3, tM + 3.3, [[22.5, 15], [18.8, 12], [17.6, 3.5], [15.5, -0.4], [11, -0.6], [6, 1.5]]);
    helper.drive(tM + 3.5, T.mark.end - 0.4, [[6, 1.5], [0, 4.5], [-6, 3], [-8.4, -2], [-3, -4.4], [3, -3.6], [6.5, -5]], { ease: 'lin' });
    A.pop(station, tM + 2.9);
    world.gate.close(tM + 0.6);
    // a stake at every pile, the nearest to the instrument first, each sighted by the beam
    const piles = PILES.map(([x, z]) => ({ x, z, d: Math.hypot(x - inst[0], z - inst[1]) })).sort((a, b) => a.d - b.d);
    const beam = cyl(0.018, 1, own(M.red, { emissive: new THREE.Color(0xff2a1a), emissiveIntensity: 1.5 }), { seg: 6, cast: false });
    beam.geometry.rotateX(Math.PI / 2); // along z, for lookAt
    beam.visible = false;
    g.add(beam);
    const eye = new THREE.Vector3(inst[0], -depth + 1.5, inst[1]);
    const m0 = tM + 3.3;
    const m1 = T.mark.end - 0.5;
    const marks = [];
    const lime = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 1 });
    piles.forEach((p, i) => {
      const s = stake(0.55);
      s.position.set(p.x, -depth + 0.02, p.z);
      g.add(s);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 24), lime);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, -depth + 0.035, p.z);
      ring.receiveShadow = true;
      g.add(ring);
      p.t = m0 + (i / piles.length) * (m1 - m0);
      A.pop(s, p.t + 0.08, 0.25);
      A.pop(ring, p.t + 0.08, 0.3);
      marks.push(s, ring);
    });
    A.each((now) => {
      const p = piles.find((q) => now >= q.t && now < q.t + (m1 - m0) / piles.length);
      beam.visible = !!p;
      if (!p) return;
      const to = new THREE.Vector3(p.x, -depth + 0.5, p.z);
      beam.position.copy(eye).add(to).multiplyScalar(0.5);
      beam.scale.z = eye.distanceTo(to);
      beam.lookAt(to);
    });
    world.pileMarks = { marks, piles, station, people: [sv, helper] };

    // ---- the camera ----------------------------------------------------------------------------
    const wide = { az: 30, el: 32, d: 82, at: [2, 1, 0], fov: 30 };
    cam.cut(tS - 0.8, wide);
    cam.to(tS, tE - 0.5, { az: 20, el: 40, d: 70, at: [1, 0, 0] });
    cam.to(tE - 0.3, tE + 2.2, { az: 34, el: 18, d: 40, at: [15, 2, 8] });
    cam.to(tE + 2.4, tE + 5.4, { az: -12, el: 26, d: 36, at: [-4, 1.6, -4] });
    cam.to(tA - 0.2, tA + 2.0, { az: -20, el: 22, d: 19, at: [-6, 1.4, -4.6] });
    cam.to(tA + 2.2, depart0 - 0.5, { az: -8, el: 23, d: 21, at: [-4.2, 1.4, -4.4] }, 'lin');
    cam.to(depart0 - 0.3, depart0 + 2.6, { az: 24, el: 36, d: 76, at: [2, 0, 0] });
    cam.to(T.back.t0 - 0.2, T.back.end, { az: 6, el: 42, d: 70, at: [1, 0, 0] }, 'lin');
    cam.to(T.depth.t0, T.depth.t0 + 3, { az: -16, el: 24, d: 52, at: [0, -0.5, -2] });
    cam.to(T.slopes.t0 - 0.2, T.slopes.t0 + 2.6, { az: -8, el: 15, d: 30, at: [-4, -0.6, -7] });
    cam.to(T.slopes.end - 1.6, tR + 0.6, { az: -44, el: 22, d: 34, at: [13.5, 0, 0.5] });
    cam.to(tDug + 0.4, tDug + 3.2, { az: -36, el: 24, d: 30, at: [13, -0.5, 0] });
    cam.to(tIn - 1.2, tIn + 1.2, { az: -28, el: 18, d: 24, at: [11.5, -0.4, 0] });
    cam.to(tIn + 1.3, tIn + 4.2, { az: 10, el: 18, d: 26, at: [-2, -0.8, 0] });
    cam.to(tIn + 4.4, tIn + 7.4, { az: 12, el: 36, d: 60, at: [0, -1, 0] });
    cam.to(T.why.t0, T.why.end, { az: 24, el: 30, d: 62, at: [1, -1, 0] }, 'lin');
    cam.to(tM + 0.6, tM + 3.2, { az: 16, el: 42, d: 44, at: [0, -1.5, 0] });
    cam.to(T.mark.end - 2.4, T.mark.end + 0.6, { az: 30, el: 34, d: 78, at: [2, 0, 0] });
  },
};
