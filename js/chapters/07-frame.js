// Chapter 7 — the tower crane goes up, and with it the frame of the ground
// storey: columns (one shown closely, the rest quickly) and the concrete
// walls of the core and of the protected rooms.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, stretchBox, mesh } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B, CRANE, COLUMNS } from '../world/spec.js';
import { towerCrane, mobileCrane, concreteBucket } from '../world/cranes.js';
import { flatbed } from '../world/vehicles.js';
import { CLEAR, walls, wallConcrete, columnConcrete, columnCage, wallRebar, blockouts, wallForms, columnForms, formGroup } from '../world/structure.js';
import { person } from '../world/people.js';

const beats = [
  ['crane', 'מכאן הבניין עולה לגובה. כדי להרים אליו חומרים בונים *עגורן צריח*.', { hold: 1 }],
  ['mobile', '*מנוף נייד* מרכיב אותו חלק אחרי חלק: בסיס כבד, ועליו חוליות התורן.', { hold: 5 }],
  ['top', 'בראש התורן: צריח מסתובב, תא המפעיל, וזרוע קצרה מאחור.', { hold: 6.6 }],
  ['jib', 'ולצד השני זרוע ארוכה. לאורכה נוסעת עגלה, וממנה יורד הוו.', { hold: 7.9 }],
  ['ballast', 'בסוף תולים על הזרוע הקצרה משקולות בטון.', { hold: 1.4 }],
  ['ballast2', 'הן מאזנות את הזרוע הארוכה ואת מה שהיא מרימה.', { hold: 1.2 }],
  ['reach', 'העגורן מסתובב, והוו מגיע לכל נקודה בבניין.', { hold: 2.5 }],
  ['col', 'מתחילים בעמודים. על הקוצים שבולטים מהרצפה מלבישים כלוב פלדה,', { hold: 1.5 }],
  ['colform', 'וסוגרים סביבו תבנית שעומדת ישר לגמרי.', { hold: 1.5 }],
  ['bucket', 'העגורן מביא בטון ב*דלי יציקה*, והוא נשפך לתבנית דרך שרוול.', { hold: 4 }],
  ['colstrip', 'למחרת פותחים את התבנית. בראש העמוד מחכים קוצים לקומה הבאה.', { hold: 5 }],
  ['walls', 'את קירות הבטון בונים באותה דרך: רשתות פלדה, ותבניות גדולות משני הצדדים.', { hold: 2.5 }],
  ['core', 'אלה קירות *חדר המדרגות* ו*פיר המעלית*. הם גם מחזקים את הבניין ברעידת אדמה.', { hold: 1 }],
  ['mamad', 'וזה ה*ממ״ד*, החדר המוגן של הדירה. הקירות שלו מבטון עבה במיוחד.', { hold: 1 }],
  ['open', 'במקום של דלת או חלון שמים בתבנית ארגז, והבטון לא נכנס אליו.', { hold: 1.5 }],
  ['done', 'שלד הקומה הראשונה עומד: עמודים וקירות בטון.', { hold: 2.5 }],
];

export default {
  id: 'frame',
  number: 7,
  title: 'עגורן, עמודים וקירות בטון',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'frame';
    scene.add(g);
    const Y = B.y0; // the floor of the storey
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // ---- the tower crane, in pieces ----------------------------------------------------------
    const crane = towerCrane(A, { x: CRANE.x, z: CRANE.z, sections: 9, jib: 36 });
    g.add(crane.g);
    world.crane = crane;
    const P = crane.parts;
    const H = crane.H;
    const S0 = -Math.PI / 2; // while it is put up the jib points to the street
    crane.state.slew = S0;
    crane.state.trolley = 10;
    crane.state.hook = 24;
    const tA = T.crane.t0;
    for (const p of [P.base, ...P.mast, P.slew, P.cjib, ...P.weights, ...P.jib, ...P.rig]) p.visible = false;
    A.pop(P.pad, tA - 0.6, 0.4);

    // the mobile crane
    const mc = mobileCrane(A, {});
    g.add(mc.g);
    const MC = [18.6, 0];
    world.gate.open(tA - 0.8);
    A.show(mc.g, tA - 0.4);
    mc.place(0, 60, 18.6, 180);
    mc.drive(tA - 0.4, tA + 4.2, [[60, 18.6], [30, 18.5], [22.5, 17.2], [19.6, 13.5], [19.2, 7], MC], { ease: 'io' });
    A.tween(mc.crane, 'legs', tA + 4.3, tA + 5.4, 1, 'io', 0);
    label('מנוף נייד', () => mc.g.position.clone().add(V(0, 4.6, 0)), T.mobile.t0 + 0.2, T.mobile.t0 + 4);
    const tMo = T.mobile.t0;
    A.tween(mc.crane, 'on', tMo - 1.2, tMo + 1.2, 1, 'io', 0);

    // every lift: { t0, t1, at(t) -> the point the hook holds, in the world }
    const lifts = [];
    const TIPY = 37;
    // the base and the sections of the mast wait on the ground: the base beside the pad, the sections
    // in a row along the fence. Each goes up, over, and down onto the one before.
    const mastParts = [P.base, ...P.mast];
    const cM = (T.mobile.end - 0.6 - (tMo + 1.2)) / mastParts.length;
    mastParts.forEach((p, i) => {
      const home = p.position.clone();
      const G = i === 0 ? V(3.4, 0, 3.6) : V(7.25, 0, -1.4 + 1.85 * (i - 1)); // in the crane's frame
      const a = tMo + 1.2 + i * cM;
      const top = i === 0 ? 0.9 : 3.0;
      p.position.set(G.x, 0, G.z);
      A.show(p, tA - 0.8);
      A.tween(p.position, 'y', a, a + 0.42 * cM, home.y + 1.3, 'io', 0);
      A.tween(p.position, 'x', a + 0.4 * cM, a + 0.72 * cM, 0, 'io', G.x);
      A.tween(p.position, 'z', a + 0.4 * cM, a + 0.72 * cM, 0, 'io', G.z);
      A.tween(p.position, 'y', a + 0.72 * cM, a + 0.92 * cM, home.y, 'io');
      lifts.push({ t0: a - 0.1, t1: a + 0.92 * cM, at: (out) => out.set(CRANE.x + p.position.x, p.position.y + top + 0.5, CRANE.z + p.position.z) });
    });
    label('חוליה', () => V(CRANE.x + 1.2, H - 6, CRANE.z), T.mobile.end - 4.5, T.mobile.end - 0.5);

    // The parts of the top come on long trucks that stop in the street. The mobile crane takes each
    // part off the deck, turns it in the air and sets it in its place.
    const tTo = T.top.t0;
    const tJ = T.jib.t0;
    const tBa = T.ballast.t0;
    const PX = 1.5; // where a truck stops (its cab), in the near lane
    const LANE = 18.6;
    const sstep = (u) => {
      const x = Math.min(1, Math.max(0, u));
      return x * x * (3 - 2 * x);
    };
    /** A truck comes at tIn, stands, and drives on at tOut. */
    const lorry = (tIn, tOut) => {
      const m = flatbed(A, { deck: 14.4 });
      m.g.visible = false;
      g.add(m.g);
      A.show(m.g, tIn);
      m.place(0, 64, LANE, 180);
      m.drive(tIn, tIn + 2.6, [[64, LANE], [PX, LANE]], { ease: 'out' });
      m.drive(tOut, tOut + 2.8, [[PX, LANE], [-80, LANE]], { ease: 'in' });
      A.hide(m.g, tOut + 2.8);
      m.tIn = tIn;
      return m;
    };
    /**
     * A part of the top: it rides on the truck (at `slot`, in the truck's frame), is lifted at `a`
     * and is in its place at a + dur. c: its middle and its underside, in the crane's upper frame.
     */
    const fit = (p, lorryM, slot, c, a, dur, up) => {
      const W = V(0, 0, 0);
      const home = V(CRANE.x, H + c[1], CRANE.z + c[0]);
      const yc = home.y + 3.2;
      let done = false;
      A.show(p, lorryM.tIn);
      A.each((t) => {
        if (t > a + dur) {
          if (!done) {
            p.position.set(0, 0, 0);
            p.rotation.y = 0;
            done = true;
          }
          return;
        }
        done = false;
        const tp = lorryM.g.position;
        const sx = tp.x + slot[0];
        const sy = lorryM.deckY + slot[1];
        const sz = tp.z + slot[2];
        const u = (t - a) / dur;
        const k = sstep((u - 0.34) / 0.42); // across, and turning
        const phi = (Math.PI / 2) * (1 - k);
        const y = u < 0.34 ? sy + (yc - sy) * sstep(u / 0.34) : u < 0.76 ? yc : yc + (home.y - yc) * sstep((u - 0.76) / 0.24);
        W.set(sx + (home.x - sx) * k, y, sz + (home.z - sz) * k);
        const lx = W.z - CRANE.z;
        const lz = -(W.x - CRANE.x);
        p.rotation.y = phi;
        p.position.set(lx - c[0] * Math.cos(phi), W.y - H - c[1], lz + c[0] * Math.sin(phi));
      });
      lifts.push({ t0: a - 0.25, t1: a + dur + 0.1, at: (out) => out.set(W.x, W.y - c[1] + up + 0.5, W.z) });
    };
    const YB = 1.5;
    // first truck: the slewing unit with the cab, and the counter-jib
    const L1 = lorry(tTo - 3.4, tTo + 8.0);
    fit(P.slew, L1, [-0.4, 0, 0], [0, 0], tTo + 0.6, 3.3, 2.7);
    fit(P.cjib, L1, [6.9, 0, 0], [-6.15, YB - 0.11], tTo + 4.3, 3.5, 2.6);
    // second truck: the three sections of the jib
    const L2 = lorry(tJ - 2.9, tJ + 9.6);
    const jc = (i) => [6.75 + i * 12, YB - 0.06];
    fit(P.jib[0], L2, [5.2, 1.36, 0], jc(0), tJ + 0.5, 3.0, 2.8);
    fit(P.jib[1], L2, [5.2, 0, 0.62], jc(1), tJ + 3.7, 2.7, 2.8);
    fit(P.jib[2], L2, [5.2, 0, -0.62], jc(2), tJ + 6.6, 2.7, 2.8);
    for (const p of P.rig) A.show(p, tJ + 9.5);
    // third truck: the counterweights, last
    const L3 = lorry(tBa - 2.9, tBa + 6.4);
    [2, 1, 0].forEach((i, n) => fit(P.weights[i], L3, [2.2 + n * 2.0, 0, 0], [-11.2 + i * 0.75, YB - 2.39], tBa + 0.3 + n * 2.0, 1.9, 2.0));
    label('תא המפעיל', () => V(CRANE.x + 1.6, H + 2.6, CRANE.z + 1.6), tTo + 4.2, tTo + 7.4);
    label('משקולות', () => V(CRANE.x, H + 0.2, CRANE.z - 10.7), tBa + 4.4, T.ballast2.end - 0.3);
    label('זרוע', () => V(CRANE.x, H + 3.2, CRANE.z + 20), tJ + 6.0, tJ + 9.3);
    label('עגלה והוו', () => crane.hook.clone().setY(crane.hook.y + 3), tJ + 9.7, T.jib.end);
    // the hook of the mobile crane holds the part in the air; between lifts it waits low
    const tmp = V(0, 0, 0);
    const tEndLifts = lifts[lifts.length - 1].t1;
    A.each((t) => {
      if (t < tMo - 1.5) {
        mc.crane.tip.set(CRANE.x + 3, TIPY, CRANE.z);
        mc.crane.hook = 30;
        return;
      }
      let cur = null;
      let prev = null;
      let next = null;
      for (const L of lifts) {
        if (t >= L.t0 && t <= L.t1) cur = L;
        else if (L.t1 < t) prev = L;
        else if (!next && L.t0 > t) next = L;
      }
      if (cur) {
        cur.at(tmp);
        mc.crane.tip.set(tmp.x, TIPY, tmp.z);
        mc.crane.hook = tmp.y;
      } else if (next && t < tEndLifts) {
        // on the way to the next part: over it, coming down to it
        const from = prev ? prev.t1 : next.t0 - 1;
        const u = Math.min(1, Math.max(0, (t - from) / Math.max(0.05, next.t0 - from)));
        const s = u * u * (3 - 2 * u);
        const y0 = mc.crane.hook;
        next.at(tmp);
        mc.crane.tip.x += (tmp.x - mc.crane.tip.x) * s;
        mc.crane.tip.z += (tmp.z - mc.crane.tip.z) * s;
        mc.crane.tip.y = TIPY;
        mc.crane.hook = prev ? tmp.y + (1 - s) * 6 : tmp.y;
        void y0;
      } else {
        mc.crane.tip.set(CRANE.x + 2, TIPY, CRANE.z + 6);
        mc.crane.hook = 30;
      }
    });
    // done: the boom comes down and the mobile crane leaves
    const tRe = T.reach.t0;
    A.tween(mc.crane, 'on', tRe - 0.4, tRe + 2.0, 0);
    A.tween(mc.crane, 'legs', tRe + 2.0, tRe + 2.8, 0);
    mc.drive(tRe + 2.9, tRe + 6.2, [MC, [19.2, 7], [19.6, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    mc.drive(tRe + 6.3, tRe + 9.5, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mc.g, tRe + 9.5);
    world.gate.close(tRe + 8);

    // ---- driving the tower crane ------------------------------------------------------------------
    crane.cs = { slew: S0, r: 10, hook: 24, t: tRe };
    const { go, ride } = crane;

    // it turns: the hook reaches everywhere
    const ringGeo = new THREE.RingGeometry(crane.jibLength - 0.5, crane.jibLength + 0.25, 96);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffa033, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    ring.position.set(CRANE.x, 0.6, CRANE.z);
    ring.renderOrder = 30;
    ring.visible = false;
    g.add(ring);
    A.show(ring, tRe + 0.4);
    A.tween(ring.material, 'opacity', tRe + 0.4, tRe + 1.4, 0.75, 'io', 0);
    A.tween(ring.material, 'opacity', T.reach.end - 1.2, T.reach.end - 0.4, 0);
    A.hide(ring, T.reach.end - 0.4);
    const tCol = T.col.t0;
    const YARD = V(19.6, 0, 7.6); // where cages wait in the yard
    go(tRe + 0.2, tRe + 2.8, { slew: -Math.PI * 1.1, r: 28, dir: true }, 20);
    go(tRe + 2.8, tRe + 4.2, null, 5);
    go(tRe + 4.2, tCol - 1.0, { x: YARD.x, z: YARD.z }, 7);

    // ---- one column, from close by -------------------------------------------------------------------
    const COL = COLUMNS[6]; // (5, 0)
    const [cx, cz, csx, csz] = COL;
    const others = COLUMNS.filter((c) => c !== COL);
    const CAGE = B.H + 0.9; // its height
    const SLING = 0.8;
    const cage = columnCage([0, 0, csx, csz]).mesh(M.rebar);
    g.add(cage);
    A.show(cage, tRe + 5.2);
    go(tCol - 1.0, tCol - 0.4, null, CAGE + SLING);
    go(tCol - 0.3, tCol + 0.7, null, 3.0 + CAGE + SLING);
    go(tCol + 0.7, tCol + 3.2, { x: cx, z: cz }, 3.0 + CAGE + SLING);
    go(tCol + 3.2, tCol + 4.6, null, Y + CAGE + SLING);
    ride(cage, tCol - 0.35, tCol + 4.65, YARD, V(cx, Y, cz), CAGE + SLING);
    go(tCol + 4.9, tCol + 5.8, null, 11);
    label('כלוב פלדה', () => cage.position.clone().add(V(0.5, 2.6, 0)), tCol + 1.0, T.col.end);
    const crewSpots = [[cx + 0.9, cz + 1.0, 3.9], [cx - 0.95, cz - 0.7, 0.6]];
    const crew = crewSpots.map(([x, z, ry], i) => {
      const p = person({ vest: i ? 'vestOrange' : 'vest', helmet: i ? 'helmetYellow' : 'helmet' });
      p.position.set(x, Y, z);
      p.rotation.y = ry;
      g.add(p);
      A.span(p, tCol + 1.5, T.colstrip.t0 + 2.6);
      return p;
    });
    A.each((t) => {
      if (!crew[0].visible) return;
      crew.forEach((p, i) => p.pose({ armL: 1.1 + 0.4 * Math.sin(t * 2.4 + i * 2), armR: 1.1 + 0.4 * Math.cos(t * 2.1 + i) }));
    });

    const tCf = T.colform.t0;
    const form1 = formGroup(columnForms([COL]), M);
    form1.position.y = Y;
    form1.visible = false;
    g.add(form1);
    A.drop(form1, tCf + 0.5, tCf + 1.5, 3.2);
    label('תבנית', V(cx + 0.3, Y + 2.0, cz + 0.3), tCf + 1.6, T.colform.end);

    // the bucket and the mixer
    const tBk = T.bucket.t0;
    const bucket = concreteBucket();
    const BK = V(18.8, 0, 0.5);
    const REST = V(21.0, 0, -6.4);
    const RING = bucket.userData.RING;
    g.add(bucket);
    world.bucket = bucket;
    A.show(bucket, tCol + 0.5);
    A.each(() => bucket.userData.sync());
    const mx = world.mixers[1];
    const stand = [18.8, BK.z + 5.98 + 0.05];
    const ma = tBk - 7.2;
    world.gate.open(ma - 0.3);
    A.show(mx.g, ma);
    mx.place(ma - 0.01, 60, 18.6, 180);
    mx.drive(ma, ma + 2.0, [[60, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
    mx.drive(ma + 2.1, ma + 4.8, [[9, 18.5], [13.5, 17.9], [17.3, 15.6], [18.7, 12.5], stand], { reverse: true });
    A.tween(mx.state, 'chute', ma + 4.9, ma + 5.5, 1);
    mx.state.drop = 0.3;
    A.tween(mx.state, 'pour', tBk - 1.2, tBk - 0.9, 1);
    A.tween(bucket.userData, 'fill', tBk - 1.0, tBk + 0.5, 1, 'lin', 0);
    A.tween(mx.state, 'pour', tBk + 0.4, tBk + 0.7, 0);
    go(tCf + 0.4, tCf + 3.4, { x: BK.x, z: BK.z }, 8);
    go(tBk + 0.1, tBk + 0.9, null, RING);
    go(tBk + 1.0, tBk + 2.0, null, 10);
    go(tBk + 2.0, tBk + 4.4, { x: cx, z: cz }, 10);
    const POURY = Y + CLEAR + 0.12 + 1.05; // the bucket's origin while it pours: the sleeve just over the form
    go(tBk + 4.4, tBk + 5.2, null, POURY + RING);
    A.tween(bucket.userData, 'pour', tBk + 5.3, tBk + 5.5, 1, 'io', 0);
    A.tween(bucket.userData, 'fill', tBk + 5.3, tBk + 7.4, 0.05, 'lin');
    A.tween(bucket.userData, 'pour', tBk + 7.3, tBk + 7.5, 0);
    go(tBk + 7.6, tBk + 8.4, null, 10);
    const tSt = T.colstrip.t0;
    go(tBk + 8.4, tSt + 0.6, { x: REST.x, z: REST.z }, 10);
    go(tSt + 0.6, tSt + 1.5, null, RING);
    ride(bucket, tBk + 0.95, tSt + 1.55, BK, REST, RING);
    go(tSt + 1.7, tSt + 2.6, null, 16);
    label('דלי יציקה', () => bucket.position.clone().add(V(0, 2.2, 0)), tBk + 1.2, tBk + 5.2);
    label('שרוול', () => bucket.position.clone().add(V(0.2, -0.5, 0)), tBk + 5.4, tBk + 7.6);
    A.tween(mx.state, 'chute', tBk + 1.2, tBk + 1.8, 0);
    mx.drive(tBk + 2.0, tBk + 5.4, [stand, [18.6, 11.5], [17.4, 14.6], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mx.g, tBk + 5.4);
    world.gate.close(tBk + 5.2);

    // the concrete of the first column rises inside the form
    const wetColor = () => new THREE.Color(0.6, 0.61, 0.6);
    const dry = (mat, t0, t1) => {
      for (const k of ['r', 'g', 'b']) A.tween(mat.color, k, t0, t1, 1, 'io');
      A.tween(mat, 'roughness', t0, t1, 0.92);
    };
    const mat1 = own(M.concrete, { color: wetColor(), roughness: 0.35 });
    const col1 = stretchBox(cx - csx / 2, Y, cz - csz / 2, cx + csx / 2, Y + 0.02, cz + csz / 2, mat1);
    col1.visible = false;
    g.add(col1);
    A.show(col1, tBk + 5.4);
    A.stretch(col1, tBk + 5.4, tBk + 7.4, { y1: Y + CLEAR }, 'lin');
    A.lift(form1, tSt + 0.5, tSt + 1.6, 3.4);
    dry(mat1, tSt + 1.5, tSt + 7);
    label('קוצים', V(cx, Y + CAGE, cz), tSt + 1.8, tSt + 4.2);

    // ---- the other columns, quickly ------------------------------------------------------------
    const rows = [others.filter((c) => c[1] < -3), others.filter((c) => Math.abs(c[1]) <= 3), others.filter((c) => c[1] > 3)];
    const matC = own(M.concrete, { color: wetColor(), roughness: 0.35 });
    const tO = tSt + 2.8;
    const tOe = T.colstrip.end - 0.6;
    const dO = (tOe - tO) / (rows.length + 2.2);
    rows.forEach((list, i) => {
      const a = tO + i * dO;
      const cb = new BoxBatch();
      for (const c of list) columnCage(c, cb);
      const cg = cb.mesh(M.rebar);
      const fm = formGroup(columnForms(list), M);
      const cc = columnConcrete(list).mesh(matC);
      for (const o of [cg, fm, cc]) {
        o.position.y = Y;
        o.visible = false;
        g.add(o);
      }
      A.drop(cg, a, a + 0.7, 3.5);
      A.drop(fm, a + 0.9 * dO, a + 0.9 * dO + 0.7, 3.5);
      A.show(cc, a + 1.7 * dO);
      A.lift(fm, a + 2.3 * dO, a + 2.3 * dO + 0.8, 3.5);
    });
    dry(matC, tOe, tOe + 6);
    A.hide(world.found.starters[0], tOe);
    go(tSt + 3.0, tSt + 6.0, { slew: -Math.PI * 1.25, r: 24, dir: true }, 14);
    go(tSt + 6.2, tOe, { slew: -Math.PI * 0.85, r: 18, dir: true }, 14);

    // ---- the walls ------------------------------------------------------------------------------------
    const tW = T.walls.t0;
    const groups = ['mamadW', 'core', 'mamadE'];
    const matW = own(M.concrete, { color: wetColor(), roughness: 0.35 });
    const W = {};
    groups.forEach((name, i) => {
      const rb = wallRebar(name).mesh(M.rebar);
      const fm = formGroup(wallForms(name), M);
      const cc = wallConcrete(name).mesh(matW);
      const bo = blockouts(name).mesh(M.wood);
      for (const o of [rb, fm, cc, bo]) {
        o.position.y = Y;
        o.visible = false;
        g.add(o);
      }
      A.drop(rb, tW + 0.4 + i * 0.7, tW + 1.2 + i * 0.7, 3.5);
      A.show(bo, tW + 2.6);
      A.drop(fm, tW + 3.0 + i * 0.8, tW + 3.9 + i * 0.8, 3.8);
      A.show(cc, tW + 6.4);
      W[name] = { rb, fm, cc, bo };
    });
    A.hide(world.found.starters[1], tW + 6.4);
    A.hide(world.found.starters[2], tW + 6.4);
    label('רשתות פלדה', V(-8.3, Y + 3.3, 1.55), tW + 1.4, tW + 3.2);
    label('תבניות', V(1.4, Y + 3.2, 7), tW + 5.0, T.walls.end);
    go(tW + 0.3, tW + 4.0, { slew: -Math.PI * 1.12, r: 20, dir: true }, 12);
    go(tW + 4.2, T.walls.end, { slew: -Math.PI * 0.9, r: 14, dir: true }, 12);

    const tCo = T.core.t0;
    A.lift(W.core.fm, tCo + 0.5, tCo + 1.7, 4);
    label('חדר המדרגות', V(-1.5, Y + 3.3, 4.6), tCo + 2.0, T.core.end - 0.3);
    label('פיר המעלית', V(1.4, Y + 3.3, 5.6), tCo + 3.6, T.core.end - 0.3);
    const tMa = T.mamad.t0;
    A.lift(W.mamadW.fm, tMa + 0.4, tMa + 1.5, 4);
    A.lift(W.mamadE.fm, tMa + 0.7, tMa + 1.8, 4);
    label('ממ״ד', V(-8.3, Y + 3.3, 0), tMa + 1.8, T.mamad.end - 0.3);
    label('קיר בעובי 30 ס״מ', V(-8.3, Y + CLEAR, 1.55), tMa + 3.4, T.mamad.end - 0.3);
    dry(matW, tMa + 1.5, T.done.t0 + 2);
    const tOp = T.open.t0;
    label('פתח לדלת', V(-6.75, Y + 2.15, 0.97), tOp + 0.8, T.open.end - 0.3);
    for (const name of groups) A.hide(W[name].bo, tOp + 3.6);
    go(tOp, tOp + 4, { slew: -Math.PI * 0.75, r: 12, dir: true }, 22);

    world.structure = { mats: { col1: mat1, cols: matC, walls: matW } };

    // ---- the camera ------------------------------------------------------------------------------------
    cam.cut(tA - 0.8, { az: 24, el: 20, d: 62, at: [13, 2, -3], fov: 30 });
    cam.to(tA + 0.5, T.crane.end - 0.3, { az: 16, el: 16, d: 56, at: [15, 3, -4] });
    cam.to(tMo, tMo + 3.5, { az: 26, el: 8, d: 72, at: [15, 14.5, -6] });
    cam.cut(tTo - 0.3, { az: 38, el: 9, d: 112, at: [11, 14, 5], fov: 30 });
    cam.to(tTo + 2.0, tTo + 4.0, { az: 62, el: 5, d: 72, at: [15.5, H - 1, -5] });
    cam.to(tTo + 4.2, T.top.end - 0.6, { az: 58, el: 5, d: 72, at: [15.5, H - 1, -8] }, 'lin');
    cam.cut(tJ - 0.3, { az: 34, el: 9, d: 116, at: [11, 14, 7], fov: 30 });
    cam.to(tJ + 1.8, tJ + 3.6, { az: 56, el: 6, d: 78, at: [15.5, H - 1, 0] });
    cam.to(tJ + 3.8, T.jib.end - 0.6, { az: 52, el: 6, d: 78, at: [15.5, H - 2, 2] }, 'lin');
    cam.cut(tBa - 0.3, { az: 118, el: 4, d: 40, at: [15.5, H + 0.4, -17], fov: 30 });
    cam.to(tBa, T.ballast2.end - 0.6, { az: 110, el: 7, d: 36, at: [15.5, H + 0.6, -18] }, 'lin');
    cam.cut(tRe - 0.3, { az: 34, el: 34, d: 124, at: [4, 9, -3], fov: 30 });
    cam.to(tRe, T.reach.end - 0.6, { az: 24, el: 36, d: 120, at: [4, 9, -3] }, 'lin');
    cam.cut(tCol - 0.3, { az: 30, el: 20, d: 44, at: [11, 4, 3], fov: 30 });
    cam.to(tCol + 1.2, tCol + 4.2, { az: 22, el: 16, d: 17, at: [cx, Y + 2.2, cz] });
    cam.to(tCf, T.colform.end - 0.2, { az: 14, el: 17, d: 15, at: [cx, Y + 1.9, cz] }, 'lin');
    cam.to(tBk - 0.2, tBk + 1.6, { az: 30, el: 18, d: 40, at: [12, 3.5, 0.5] });
    cam.to(tBk + 2.4, tBk + 5.0, { az: 20, el: 14, d: 19, at: [cx, Y + 3.2, cz] });
    cam.to(tSt, tSt + 2.4, { az: 12, el: 18, d: 15, at: [cx, Y + 2.2, cz] });
    cam.to(tSt + 2.6, tSt + 5.2, { az: -6, el: 30, d: 52, at: [0, 2, 0] });
    cam.to(tSt + 5.4, T.colstrip.end, { az: 6, el: 30, d: 50, at: [0, 2, 0] }, 'lin');
    cam.to(tW, tW + 3, { az: 16, el: 32, d: 48, at: [0, 2, 0] });
    cam.to(tW + 3.2, T.walls.end, { az: 24, el: 32, d: 46, at: [0, 2, 0] }, 'lin');
    cam.to(tCo, tCo + 2.2, { az: 18, el: 38, d: 27, at: [0, 1.6, 4.4] });
    cam.to(tCo + 2.4, T.core.end, { az: 10, el: 38, d: 26, at: [0, 1.6, 4.4] }, 'lin');
    cam.to(tMa, tMa + 2.2, { az: -34, el: 32, d: 22, at: [-8.3, 1.6, 0] });
    cam.to(tMa + 2.4, T.mamad.end - 0.6, { az: -28, el: 32, d: 21, at: [-8.3, 1.6, 0] }, 'lin');
    cam.cut(tOp - 0.3, { az: 92, el: 10, d: 7, at: [-6.75, Y + 1.25, 0.8], fov: 30 });
    cam.to(tOp, T.open.end - 0.6, { az: 84, el: 12, d: 6.8, at: [-6.75, Y + 1.25, 0.8] }, 'lin');
    cam.cut(T.done.t0 - 0.3, { az: -24, el: 24, d: 64, at: [2, 5, 0], fov: 30 });
    cam.to(T.done.t0, T.done.end - 0.3, { az: 2, el: 26, d: 60, at: [2, 5, 0] }, 'lin');
    void walls;
    void mesh;
  },
};
