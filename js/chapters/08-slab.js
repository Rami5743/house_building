// Chapter 8 — the slab over the ground storey, and the stairs: a deck on
// props, edge boards, the sloping form of the stairs, two meshes with the
// conduits between them, the pour by pump, and curing.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, cyl } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B } from '../world/spec.js';
import { CLEAR, slabDeck, slabEdges, slabMesh, slabConcrete, stairConcrete, stairForms, stairRebar } from '../world/structure.js';
import { person } from '../world/people.js';

const beats = [
  ['deck', 'את התקרה יוצקים על *במה* זמנית: תמיכות ברזל, עליהן קורות עץ, ומעליהן לוחות.', { hold: 4 }],
  ['edge', 'מסביב סוגרים דפנות בגובה התקרה, וגם סביב הפתחים של המדרגות והמעלית.', { hold: 1 }],
  ['stairs', 'גם המדרגות מבטון. התבנית שלהן עולה באלכסון, עם לוח עומד לכל מדרגה.', { hold: 2.5 }],
  ['mesh', 'העגורן מרים את הברזל. על הבמה פורסים רשת פלדה תחתונה,', { hold: 3 }],
  ['pipes', 'עליה מניחים את צינורות החשמל. הם יישארו בתוך הבטון.', { hold: 1 }],
  ['sleeves', '*שרוולים* הם צינורות קצרים שמשאירים בתקרה חור, למים ולביוב.', { hold: 1.2 }],
  ['top', 'ומעל הכול רשת עליונה. הקוצים של העמודים והקירות בולטים דרכה למעלה.', { hold: 1.5 }],
  ['pour', 'משאבת הבטון חוזרת. את התקרה ואת המדרגות יוצקים ביום אחד, כדי שיהיו גוש אחד.', { hold: 3 }],
  ['level', 'מאחורי הצינור מרטטים את הבטון ומיישרים אותו בסרגל.', { hold: 3.5 }],
  ['cure', 'בימים הבאים מרטיבים את הבטון, כדי שלא ייסדק.', { hold: 1 }],
  ['props', 'התמיכות נשארות מתחתיו עד שהוא חזק מספיק.', { hold: 2 }],
  ['done', 'התקרה של הקומה הראשונה היא גם הרצפה של השנייה.', { hold: 2.5 }],
];

export default {
  id: 'slab',
  number: 8,
  title: 'תקרה ומדרגות',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'slab';
    scene.add(g);
    const Y = B.y0;          // the floor of the storey
    const YD = Y + CLEAR;    // the top of the deck = the underside of the slab
    const TOP = Y + B.H;     // the top of the slab
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const crane = world.crane;
    const { go, ride } = crane;
    const YARD = V(19.6, 0, 7.6);
    const SLING = 1.6;
    const put = (o, y = Y) => {
      o.position.y = y;
      o.visible = false;
      g.add(o);
      return o;
    };

    // ---- the deck ---------------------------------------------------------------------------------
    const tD = T.deck.t0;
    // the crane brings a stack of boards and beams
    const stack = new THREE.Group();
    stack.add(mesh(new BoxBatch().span(-1.22, 0.1, -0.61, 1.22, 0.4, 0.61).build(), M.plywood));
    {
      const tb = new BoxBatch();
      for (const z of [-0.5, 0, 0.5]) tb.span(-1.0, 0, z - 0.05, 1.0, 0.1, z + 0.05);
      for (let i = 0; i < 6; i++) tb.span(-1.3, 0.4, -0.55 + i * 0.2, 1.3, 0.54, -0.47 + i * 0.2);
      stack.add(tb.mesh(M.wood));
    }
    stack.visible = false;
    g.add(stack);
    const SPOT = V(7.6, Y, 4.2);
    const SH = 0.54;
    A.show(stack, tD - 4.6);
    go(tD - 4.5, tD - 2.3, { x: YARD.x, z: YARD.z }, 8);
    go(tD - 2.3, tD - 1.4, null, SH + SLING);
    go(tD - 1.2, tD - 0.2, null, 9);
    go(tD - 0.2, tD + 2.2, { x: SPOT.x, z: SPOT.z }, 9);
    go(tD + 2.2, tD + 3.2, null, Y + SH + SLING);
    ride(stack, tD - 1.25, tD + 3.25, YARD, SPOT, SH + SLING);
    go(tD + 3.4, tD + 4.4, null, 16);

    const NB = 5;
    const BW = (B.x1 - B.x0) / NB;
    const band = (i) => ({ xa: i === 0 ? -Infinity : B.x0 + i * BW, xb: i === NB - 1 ? Infinity : B.x0 + (i + 1) * BW });
    const deckBands = [];
    const tD0 = tD + 1.2;
    const tD1 = T.deck.end - 0.9;
    A.stagger(NB, tD0, tD1, (i, a, b) => {
      const d = slabDeck({ ...band(i), ground: true });
      const props = put(d.steel.mesh(M.galv));
      const timber = put(d.timber.mesh(M.wood));
      const face = put(d.face.mesh(M.plywood));
      const u = b - a;
      A.grow(props, a, a + 0.3 * u);
      A.drop(timber, a + 0.28 * u, a + 0.55 * u, 1.4);
      A.drop(face, a + 0.55 * u, a + 0.85 * u, 1.4);
      deckBands.push(props, timber, face);
      if (i === NB - 1) A.hide(stack, a);
    }, 0.35);
    // once it stands, the deck is three meshes
    const whole = slabDeck({ ground: true });
    const deck = [put(whole.steel.mesh(M.galv)), put(whole.timber.mesh(M.wood)), put(whole.face.mesh(M.plywood))];
    const tDeck = T.deck.end - 0.05;
    for (const o of deck) A.show(o, tDeck);
    for (const o of deckBands) A.hide(o, tDeck);
    label('תמיכות', V(-8.2, Y + 1.3, 8.5), tD + 4.6, T.deck.end - 2.2);
    label('קורות עץ', V(-6.2, YD - 0.25, 8.8), tD + 5.6, T.deck.end - 1.4);
    label('לוחות', V(-4.6, YD, 8.4), tD + 6.6, T.deck.end - 0.6);

    // ---- the edges ---------------------------------------------------------------------------------
    const tE = T.edge.t0;
    const edges = put(slabEdges().mesh(M.formFace));
    A.drop(edges, tE + 0.4, tE + 1.3, 1.6);
    label('דפנות', V(0.5, TOP, 7), tE + 1.6, T.edge.end - 0.3);

    // ---- the form of the stairs ------------------------------------------------------------------
    const tS = T.stairs.t0;
    const sf = stairForms();
    const sForm = new THREE.Group();
    sForm.add(sf.face.mesh(M.formFace), sf.steel.mesh(M.galv));
    put(sForm);
    A.grow(sForm, tS + 0.3, tS + 1.6);
    const sBars = put(stairRebar().mesh(M.rebar));
    A.drop(sBars, T.stairs.t1 - 0.6, T.stairs.t1 + 0.3, 2.2);
    label('תבנית משופעת', V(-2.3, Y + 2.25, 4.6), tS + 1.9, T.stairs.end - 0.4);
    label('לוח לכל מדרגה', V(-0.6, Y + 0.85, 4.6), tS + 3.2, T.stairs.end - 0.4);

    // ---- the lower mesh ----------------------------------------------------------------------------
    const tM = T.mesh.t0;
    const bundle = new THREE.Group();
    {
      const bb = new BoxBatch();
      for (let k = 0; k < 4; k++) {
        for (let x = -2.5; x <= 2.51; x += 0.25) bb.add(x, 0.03 + k * 0.06, 0, 0.018, 0.018, 2.2);
        for (let z = -1.1; z <= 1.11; z += 0.275) bb.add(0, 0.048 + k * 0.06, z, 5.0, 0.018, 0.018);
      }
      bb.span(-1.6, 0, -1.15, -1.5, 0.03, 1.15).span(1.5, 0, -1.15, 1.6, 0.03, 1.15);
      bundle.add(bb.mesh(M.rebar));
    }
    bundle.visible = false;
    g.add(bundle);
    const YARDM = V(19.2, 0, 7.2);
    const DS = V(5.6, YD, -3.6);
    const BH = 0.28;
    A.show(bundle, tS + 0.4);
    go(tS + 0.5, tS + 3.0, { x: YARDM.x, z: YARDM.z }, 8);
    go(tS + 3.0, tS + 3.8, null, BH + SLING);
    go(tM - 0.6, tM + 0.4, null, 9.5);
    go(tM + 0.4, tM + 2.6, { x: DS.x, z: DS.z }, 9.5);
    go(tM + 2.6, tM + 3.4, null, DS.y + BH + SLING);
    ride(bundle, tM - 0.65, tM + 3.45, YARDM, DS, BH + SLING);
    go(tM + 3.6, tM + 4.6, null, 16);
    const layer = (y, t0, t1) => {
      const out = [];
      A.stagger(NB, t0, t1, (i, a, b) => {
        const m = put(slabMesh(y, band(i)).mesh(M.rebar, { cast: false }), Y);
        A.drop(m, a, a + Math.min(0.8, b - a), 1.2);
        out.push(m);
      }, 0.5);
      return out;
    };
    const lower = layer(CLEAR + 0.03, tM + 3.6, T.mesh.end - 0.5);
    label('רשת תחתונה', V(-8.4, YD + 0.05, 6.0), T.mesh.end - 2.6, T.mesh.end - 0.3);
    // the crew on the deck
    const crew = [[-6.5, -3.2, 0.4], [-1.6, -5.0, 2.4], [4.0, -1.2, 4.2]].map(([x, z, ry], i) => {
      const p = person({ vest: i === 1 ? 'vestOrange' : 'vest', helmet: i === 2 ? 'helmetYellow' : 'helmet' });
      p.position.set(x, YD + 0.03, z);
      p.rotation.y = ry;
      g.add(p);
      A.span(p, tM + 3.4, T.pour.t0 + 1.2);
      return p;
    });
    A.each((t) => {
      if (!crew[0].visible) return;
      crew.forEach((p, i) => p.pose({ armL: 0.9 + 0.4 * Math.sin(t * 2.2 + i * 2), armR: 0.9 + 0.4 * Math.cos(t * 1.9 + i) }));
    });

    // ---- conduits and sleeves --------------------------------------------------------------------
    const tPi = T.pipes.t0;
    const CY = YD + 0.075;
    const runs = [];
    const lay = (side, pts, mat) => {
      const b = new BoxBatch();
      for (let k = 0; k < pts.length - 1; k++) b.bar([pts[k][0] * side, CY, pts[k][1]], [pts[k + 1][0] * side, CY, pts[k + 1][1]], 0.032);
      const [jx, jz] = pts[0];
      const grp = new THREE.Group();
      grp.add(b.mesh(mat, { cast: false }));
      grp.add(cyl(0.06, 0.07, M.orange, { seg: 10, pos: [jx * side, YD + 0.035, jz] }));
      grp.visible = false;
      g.add(grp);
      runs.push(grp);
    };
    const greenMat = own(M.green, { color: new THREE.Color(0x35a25a) });
    for (const side of [-1, 1]) {
      lay(side, [[7.5, -4.5], [3.35, -4.5], [3.35, 1.9]], greenMat);
      lay(side, [[2.5, -4.65], [3.27, -4.65], [3.27, 1.9]], M.blue);
      lay(side, [[7.6, 4.4], [3.43, 4.4], [3.43, 1.9]], greenMat);
      lay(side, [[1.5, 0.95], [3.19, 0.95], [3.19, 1.9]], M.blue);
    }
    A.stagger(runs.length, tPi + 0.4, T.pipes.t1, (i, a) => A.show(runs[i], a), 0.3);
    const sleeveSpots = [[-4.7, -3.6], [-4.7, -5.2], [-6.2, -5.9], [4.7, -3.6], [4.7, -5.2], [6.2, -5.9], [-4.5, 2.6], [4.5, 2.6]];
    const sleeves = sleeveSpots.map(([x, z]) => {
      const s = cyl(0.06, 0.28, M.white, { seg: 12, pos: [x, YD + 0.14, z] });
      s.visible = false;
      g.add(s);
      return s;
    });
    const tSl = T.sleeves.t0;
    sleeves.forEach((s, i) => A.pop(s, tSl + 0.4 + i * 0.15, 0.3));
    label('צינור חשמל', V(-5.4, CY, -4.5), tPi + 1.4, T.pipes.end - 0.3);
    label('שרוול', V(-4.7, YD + 0.3, -3.6), tSl + 1.0, T.sleeves.end - 0.3);

    // ---- the upper mesh ----------------------------------------------------------------------------
    const tT = T.top.t0;
    const upper = layer(B.H - 0.07, tT + 0.5, T.top.end - 1.2);
    A.hide(bundle, tT + 0.5);
    label('רשת עליונה', V(-8.2, TOP - 0.05, 6.2), tT + 2.2, T.top.end - 0.3);

    // ---- the pour ------------------------------------------------------------------------------------
    const tP = T.pour.t0;
    const tL = T.level.t0;
    const pump = world.pump;
    const { at: PUMP, inPath, mixer: stand } = world.pumpStand;
    const tIn = tT - 1.0;
    world.gate.open(tIn - 0.4);
    A.show(pump.g, tIn);
    pump.place(tIn - 0.01, 60, 18.6, 180);
    pump.drive(tIn, tIn + 4.6, inPath, { ease: 'io' });
    A.tween(pump.state, 'legs', tIn + 4.7, tIn + 5.7, 1);
    const tp0 = tP + 2.2;
    const tp1 = T.level.end - 1.4;
    A.tween(pump.boom, 'on', tP - 1.0, tp0 - 0.2, 1);
    const front = { x: B.x0 };
    A.tween(front, 'x', tp0, tp1, B.x1, 'lin', B.x0);
    const xAt = (t) => B.x0 + (B.x1 - B.x0) * Math.min(1, Math.max(0, (t - tp0) / (tp1 - tp0)));
    const tStart = tIn;
    A.each((t) => {
      if (t < tStart) return;
      const u = (front.x - B.x0) / (B.x1 - B.x0);
      pump.boom.target.set(Math.min(B.x1 - 0.3, front.x + 0.3), TOP + 0.5, 5.6 * Math.sin(u * Math.PI * 9) + 0.6);
    });
    A.tween(pump.state, 'flow', tp0 - 0.2, tp0 + 0.2, 1);
    A.tween(pump.state, 'flow', tp1, tp1 + 0.3, 0);
    const wet = () => new THREE.Color(0.6, 0.61, 0.6);
    const slabMat = own(M.concrete, { color: wet(), roughness: 0.3 });
    const NP = 10;
    const PW = (B.x1 - B.x0) / NP;
    const pours = [];
    for (let i = 0; i < NP; i++) {
      const xa = i === 0 ? -Infinity : B.x0 + i * PW;
      const xb = i === NP - 1 ? Infinity : B.x0 + (i + 1) * PW;
      const m = put(slabConcrete({ y0: 0, xa, xb }).mesh(slabMat, { cast: false }), YD);
      const a = tp0 + ((tp1 - tp0) * i) / NP;
      const b = tp0 + ((tp1 - tp0) * (i + 1.25)) / NP;
      A.show(m, a);
      A.tween(m.scale, 'y', a, Math.min(b, tp1), 1, 'lin', 0.04);
      pours.push(m);
    }
    const stairs = stairConcrete(slabMat);
    stairs.position.y = Y;
    g.add(stairs);
    const sd = stairs.userData;
    const when = (x) => tp0 + ((tp1 - tp0) * (x - B.x0)) / (B.x1 - B.x0);
    for (const o of [sd.flightA, sd.landing, sd.flightB]) o.visible = false;
    A.show(sd.flightB, when(-2.3));
    A.show(sd.landing, when(-1.5));
    A.show(sd.flightA, when(-0.6));
    const slab = put(slabConcrete().mesh(slabMat));
    const tDone = tp1 + 0.1;
    A.show(slab, tDone);
    for (const m of [...pours, ...lower, ...upper, ...runs, sBars]) A.hide(m, tDone);
    // the mixer
    const mx = world.mixers[0];
    const ma = tP - 4.4;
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
    // behind the hose: a vibrator, and two men with a long straightedge
    const screed = new THREE.Group();
    const men = [person({ vest: 'vest' }), person({ vest: 'vestOrange', helmet: 'helmetYellow' })];
    men[0].position.set(0, -0.16, -1.7);
    men[1].position.set(0, -0.16, 1.7);
    for (const p of men) {
      p.rotation.y = Math.PI;
      screed.add(p);
    }
    screed.add(mesh(new BoxBatch().add(-0.5, 0.02, 0, 0.06, 0.12, 4.2).build(), M.galv));
    screed.visible = false;
    g.add(screed);
    A.span(screed, tp0 + 0.4, tp1 + 0.6);
    const vib = person({ vest: 'vest', helmet: 'helmetYellow' });
    const rod = mesh(new BoxBatch().bar([0.42, 1.05, 0], [0.62, -0.3, 0], 0.035).build(), M.black);
    const motor = mesh(new BoxBatch().add(0.4, 1.1, 0, 0.16, 0.14, 0.14).build(), M.red);
    vib.add(rod, motor);
    vib.rotation.y = 0;
    vib.visible = false;
    g.add(vib);
    A.span(vib, tp0 + 0.4, tp1 + 0.6);
    A.each((t) => {
      if (!screed.visible) return;
      screed.position.set(front.x - 1.5, TOP, -4.6);
      for (const p of men) p.pose({ walk: front.x * 5, armL: 0.7, armR: 0.7 });
      vib.position.set(front.x - 0.6, TOP - 0.16, -1.95);
      vib.pose({ walk: front.x * 5, armL: 0.75, armR: 0.75 });
      rod.position.y = motor.position.y = 0.12 * Math.sin(t * 3.2);
    });
    label('מרטט', () => vib.position.clone().add(V(0.5, 1.2, 0)), tL + 0.8, tL + 4.2);
    label('סרגל', () => screed.position.clone().add(V(-0.5, 0.45, 0)), tL + 2.2, T.level.end - 0.6);

    // ---- curing, and the props stay -------------------------------------------------------------
    const tC = T.cure.t0;
    A.tween(pump.boom, 'on', tp1 + 0.5, tp1 + 3.0, 0);
    A.tween(pump.state, 'legs', tp1 + 3.0, tp1 + 3.9, 0);
    pump.drive(tp1 + 4.6, tp1 + 8.2, [PUMP, [18.8, 7], [19.5, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    pump.drive(tp1 + 8.3, tp1 + 11.5, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(pump.g, tp1 + 11.5);
    world.gate.close(tp1 + 10);
    for (const k of ['r', 'g', 'b']) A.tween(slabMat.color, k, tC + 1, T.done.end, 1, 'io');
    A.tween(slabMat, 'roughness', tC + 1, T.done.end, 0.92);
    const sprayer = person({ vest: 'vestOrange', helmet: 'helmet' });
    sprayer.position.set(-1.5, TOP, -3.2);
    sprayer.pose({ armL: 1.0, armR: 1.0 });
    const water = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.4, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }));
    water.geometry.translate(0, -1.2, 0);
    water.position.set(0.5, 1.05, 0);
    water.rotation.z = Math.PI / 2 - 0.42;
    const hoseLine = mesh(new BoxBatch().bar([0.45, 1.05, 0], [0.1, 0.95, 0.3], 0.035).bar([0.1, 0.95, 0.3], [-0.5, 0.02, 0.2], 0.035).bar([-0.5, 0.02, 0.2], [-5, 0.02, 0.15], 0.035).build(), M.green);
    sprayer.add(water, hoseLine);
    sprayer.visible = false;
    g.add(sprayer);
    const tUnder = T.props.t0;
    A.span(sprayer, tC - 0.3, T.done.t0 - 0.3);
    A.each((t) => {
      if (!sprayer.visible) return;
      sprayer.rotation.y = Math.sin((t - tC) * 1.1) * 0.6;
    });
    label('תמיכות', V(-4.6, Y + 1.5, 7.5), tUnder + 0.8, T.props.end - 0.4);

    // ---- done ------------------------------------------------------------------------------------------
    const tDn = T.done.t0;
    A.lift(edges, tDn + 0.2, tDn + 1.2, 1.6);
    go(tDn - 3, tDn + 1.5, { slew: -Math.PI * 0.7, r: 16, dir: true }, 20);

    world.storeys = [{ k: 0, deck, stairForm: sForm, slab, stairs, mat: slabMat, sleeves }];

    // ---- the camera ------------------------------------------------------------------------------------
    cam.cut(tD - 0.3, { az: 30, el: 22, d: 50, at: [6, 3, 2], fov: 30 });
    cam.to(tD, tD + 3.0, { az: 24, el: 22, d: 46, at: [5, 3, 2] }, 'lin');
    cam.to(tD + 3.2, tD + 6.0, { az: -30, el: 17, d: 22, at: [-6.5, 2.4, 5.5] });
    cam.to(tD + 6.2, T.deck.end - 0.3, { az: -16, el: 26, d: 48, at: [0, 2.5, 1] });
    cam.to(tE, T.edge.end - 0.6, { az: 6, el: 34, d: 42, at: [0, 3, 1.5] });
    cam.cut(tS - 0.3, { az: -14, el: 60, d: 17, at: [-1.4, Y + 1.5, 4.9], fov: 30 });
    cam.to(tS, T.stairs.end - 0.6, { az: -4, el: 64, d: 16, at: [-1.4, Y + 1.5, 4.9] }, 'lin');
    cam.cut(tM - 0.3, { az: 34, el: 24, d: 54, at: [6, 4.5, 0], fov: 30 });
    cam.to(tM, tM + 3.4, { az: 28, el: 28, d: 50, at: [4, 4, 0] }, 'lin');
    cam.to(tM + 3.6, T.mesh.end - 0.3, { az: 10, el: 34, d: 40, at: [0, 3.2, 0] });
    cam.to(tPi, tPi + 2.2, { az: -20, el: 40, d: 22, at: [-4.6, 3.1, -2.6] });
    cam.to(tPi + 2.4, T.pipes.end - 0.2, { az: -14, el: 40, d: 20, at: [-4.6, 3.1, -2.6] }, 'lin');
    cam.to(tSl, tSl + 1.8, { az: -8, el: 34, d: 11, at: [-4.9, 3.2, -4.2] });
    cam.to(tSl + 2.0, T.sleeves.end - 0.3, { az: -2, el: 34, d: 10.5, at: [-4.9, 3.2, -4.2] }, 'lin');
    cam.to(tT, tT + 2.4, { az: 4, el: 32, d: 42, at: [0, 3.4, 0] });
    cam.to(tT + 2.6, T.top.end - 0.3, { az: 14, el: 30, d: 46, at: [2, 3.4, 0] }, 'lin');
    cam.to(tP, tP + 2.4, { az: 24, el: 26, d: 60, at: [5, 5, 0] });
    cam.to(tP + 2.6, T.pour.end - 0.6, { az: 16, el: 30, d: 54, at: [3, 4.5, 0] }, 'lin');
    cam.cut(tL - 0.3, { az: -14, el: 22, d: 19, at: [xAt(tL) - 1, TOP + 0.7, -3.2], fov: 30 });
    cam.to(tL, T.level.end - 0.6, { az: -6, el: 22, d: 19, at: [xAt(T.level.end - 0.6) - 1, TOP + 0.7, -3.2] }, 'lin');
    cam.cut(tC - 0.3, { az: 22, el: 24, d: 20, at: [-0.5, TOP + 0.7, -3.2], fov: 30 });
    cam.to(tC, T.cure.end - 0.6, { az: 14, el: 24, d: 19, at: [-0.5, TOP + 0.7, -3.2] }, 'lin');
    cam.cut(tUnder - 0.3, { az: -26, el: 1, d: 11, at: [-2.5, Y + 1.55, 1.5], fov: 44 });
    cam.to(tUnder, T.props.end - 0.6, { az: -16, el: 1, d: 11, at: [-2, Y + 1.55, 1.5] }, 'lin');
    cam.cut(tDn - 0.3, { az: -30, el: 24, d: 64, at: [2, 5, 0], fov: 30 });
    cam.to(tDn, T.done.end - 0.3, { az: -8, el: 26, d: 60, at: [2, 5, 0] }, 'lin');
  },
};
