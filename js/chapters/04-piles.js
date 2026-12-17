// Chapter 4 — the piles: a rig drills, a cage of steel goes in, concrete is
// poured through a pipe. The first pile is shown in a section through the
// ground; the rest follow quickly.

import * as THREE from '../vendor/three.module.js';
import { cyl, mound, merged, BoxBatch } from '../world/geo.js';
import { PIT, PILES, PILE, B } from '../world/spec.js';
import { groundAt } from '../world/site.js';
import { pilingRig } from '../world/machines.js';
import { mixerTruck } from '../world/vehicles.js';
import { roundCage } from '../world/rebar.js';
import { person } from '../world/people.js';

const beats = [
  ['start', 'האדמה שלמעלה רכה מדי, ולא תחזיק בניין של חמש קומות.'],
  ['piles', 'לכן הבניין יעמוד על *כלונסאות*: עמודי בטון ארוכים בתוך האדמה,'],
  ['piles2', 'שיורדים עד שכבה עמוקה ויציבה, ומעבירים אליה את המשקל.', { hold: 1 }],
  ['rig', '*מכונת קידוח* יורדת לבור, מרימה את התורן, ונעמדת מעל הסימון.', { hold: 2.2 }],
  ['drill', 'מקדח בצורת בורג מסתובב ונכנס לאדמה. כאן הוא יורד אחד־עשר מטר.', { hold: 3 }],
  ['spoil', 'מדי פעם הוא עולה מלא באדמה, ומנער אותה הצידה בסיבוב מהיר.', { hold: 2 }],
  ['cage', 'אל הקידוח מורידים *כלוב פלדה*: מוטות ארוכים שקשורים זה לזה.', { hold: 2.6 }],
  ['steel', 'בטון חזק מאוד כשלוחצים עליו, אבל נסדק כשמותחים אותו. הפלדה משלימה אותו.'],
  ['mixer', '*מערבל בטון* מגיע מהמפעל. התוף מסתובב כל הדרך, כדי שהבטון לא יתקשה.', { hold: 1 }],
  ['pour', 'הבטון זורם בצינור עד תחתית הקידוח, וממלא אותו מלמטה למעלה.', { hold: 3 }],
  ['bars', 'קצות המוטות נשארים בולטים מעל הבטון. אלה ה*קוצים*, ואליהם יתחבר היסוד.', { hold: 1 }],
  ['rest', 'כך קודחים ויוצקים כלונס אחרי כלונס. בבניין הזה יש עשרים ושישה.', { hold: 17 }],
  ['xray', 'אילו האדמה הייתה שקופה, היינו רואים שהבניין יעמוד על רגליים ארוכות.', { hold: 3 }],
];

// The order of work and the side the rig stands on (E = east of the pile, facing west …).
const ORDER = [
  [0, -0.4, 'E'], [-5, 0, 'E'], [5, 0, 'W'],
  [-9.7, 1.4, 'E'], [-6.9, 1.4, 'E'], [-9.7, -1.4, 'E'], [-6.9, -1.4, 'E'],
  [-9.8, -6.8, 'E'], [-5, -6.85, 'E'], [0, -6.85, 'E'], [9.8, -6.8, 'W'], [5, -6.85, 'W'],
  [-2.9, 2.5, 'E'], [-0.2, 2.5, 'E'], [2.4, 2.5, 'E'],
  [-9.8, 6.8, 'E'], [-5, 6.85, 'E'], [-2.9, 6.7, 'E'], [-0.2, 6.7, 'E'], [2.4, 6.7, 'E'], [9.8, 6.8, 'W'], [5.4, 6.85, 'W'],
  [6.9, 1.4, 'S'], [9.7, 1.4, 'W'], [6.9, -1.4, 'N'], [9.7, -1.4, 'W'],
];

const wrapDeg = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

function strata() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const x = c.getContext('2d');
  const layers = [[0, '#8a6540'], [0.2, '#7a5636'], [0.42, '#6d4a30'], [0.66, '#8d8068'], [1, '#a09680']];
  const gr = x.createLinearGradient(0, 0, 0, 512);
  for (const [p, col] of layers) gr.addColorStop(p, col);
  x.fillStyle = gr;
  x.fillRect(0, 0, 256, 512);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const y = r() * 512;
    const deep = y > 512 * 0.66;
    x.fillStyle = deep ? (r() > 0.5 ? '#c9c2b0' : '#6f6654') : r() > 0.5 ? '#5c3f27' : '#9a7650';
    const w = deep ? 2 + r() * 5 : 1 + r() * 3;
    x.fillRect(r() * 256, y, w, w * (deep ? 0.7 : 0.5));
  }
  x.strokeStyle = 'rgba(40,28,18,0.35)';
  x.lineWidth = 2;
  for (const p of [0.2, 0.42, 0.66]) {
    x.beginPath();
    for (let i = 0; i <= 256; i += 16) x.lineTo(i, p * 512 + Math.sin(i * 0.05 + p * 9) * 5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default {
  id: 'piles',
  number: 4,
  title: 'כלונסאות',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'piles';
    scene.add(g);
    const F = -PIT.depth; // the floor of the pit
    const DEEP = PILE.depth;
    const [px, pz] = ORDER[0];
    if (ORDER.length !== PILES.length) console.warn('pile order does not match the piles');
    const front = (o) => o.traverse((c) => (c.renderOrder = 20)); // drawn after the section panel

    // the surveyors have gone
    A.hide(world.pileMarks.station, T.start.t0 - 0.8);
    for (const w of world.pileMarks.people) A.hide(w.g, T.start.t0 - 0.8);

    // ---- the piles as they would look through the ground -------------------------------
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffa033, emissive: 0x7a3d05, roughness: 0.8, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    const ghostGroup = new THREE.Group();
    for (const [x, z] of PILES) ghostGroup.add(cyl(PILE.r, DEEP, ghostMat, { seg: 14, pos: [x, F - DEEP / 2, z], cast: false }));
    const ghost = merged(ghostGroup, { cast: false, receive: false });
    ghost.traverse((o) => (o.renderOrder = 30));
    ghost.visible = false;
    g.add(ghost);
    const showGhost = (t0, t1, peak = 0.8) => {
      A.show(ghost, t0);
      A.tween(ghostMat, 'opacity', t0, t0 + 1.0, peak, 'io', 0);
      A.tween(ghostMat, 'opacity', t1 - 0.8, t1, 0);
      A.hide(ghost, t1);
    };
    showGhost(T.piles.t0 + 0.6, T.piles2.t0 + 1.6, 0.62);

    // ---- the section: a window into the ground behind the first pile ------------------
    const PW = 5.4;
    const PH = DEEP + 1.4;
    const panelGeo = new THREE.PlaneGeometry(PW, PH);
    panelGeo.translate(0, -PH / 2, 0);
    const panel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ map: strata(), depthFunc: THREE.AlwaysDepth }));
    panel.position.set(px - 0.75, F, pz - 0.45);
    panel.renderOrder = 10;
    const rim = new BoxBatch();
    rim.span(-PW / 2 - 0.06, -PH, -0.01, -PW / 2, 0, 0.01);
    rim.span(PW / 2, -PH, -0.01, PW / 2 + 0.06, 0, 0.01);
    rim.span(-PW / 2 - 0.06, -PH - 0.06, -0.01, PW / 2 + 0.06, -PH, 0.01);
    const rimMesh = new THREE.Mesh(rim.build(), new THREE.MeshBasicMaterial({ color: 0xffffff, depthFunc: THREE.AlwaysDepth }));
    rimMesh.renderOrder = 11;
    panel.add(rimMesh);
    panel.visible = false;
    g.add(panel);
    const tOpen = T.piles2.t0 + 0.4;
    const tClose = T.bars.t0 - 0.6;
    // it closes while the rig comes in, and opens again when the drilling starts
    const tShut = T.rig.t0 - 0.9;
    const tAgain = T.drill.t0 - 0.5;
    A.show(panel, tOpen);
    A.tween(panel.scale, 'y', tOpen, tOpen + 1.4, 1, 'io', 0.001);
    A.tween(panel.scale, 'y', tShut, tShut + 0.7, 0.001);
    A.hide(panel, tShut + 0.7);
    A.show(panel, tAgain);
    A.tween(panel.scale, 'y', tAgain, tAgain + 1.0, 1);
    A.tween(panel.scale, 'y', tClose, tClose + 1.0, 0.001);
    A.hide(panel, tClose + 1.0);
    label('קרקע רכה', new THREE.Vector3(px - 2.4, F - 2.6, pz), tOpen + 1.2, tShut);
    label('שכבה יציבה', new THREE.Vector3(px - 2.4, F - 10.4, pz), tOpen + 1.6, tShut);
    label('שכבה יציבה', new THREE.Vector3(px - 2.4, F - 10.4, pz), tAgain + 1.0, T.drill.end);
    // the pile to come, as a ghost in the section
    const one = cyl(PILE.r, DEEP, new THREE.MeshBasicMaterial({ color: 0xffa033, transparent: true, opacity: 0 }), { seg: 14, pos: [px, F - DEEP / 2, pz], cast: false });
    one.renderOrder = 21;
    one.visible = false;
    g.add(one);
    A.show(one, tOpen + 1.2);
    A.tween(one.material, 'opacity', tOpen + 1.2, tOpen + 2.0, 0.6, 'io', 0);
    A.tween(one.material, 'opacity', tShut - 0.2, tShut + 0.4, 0);
    A.hide(one, tShut + 0.4);

    // ---- the rig ---------------------------------------------------------------------------
    const rig = pilingRig(A, { ground: groundAt });
    g.add(rig.g);
    front(rig.g);
    world.rig = rig;
    const AX = rig.AXIS;
    const R = rig.state;
    const tR = T.rig.t0;
    world.gate.open(tR - 1.4);
    A.show(rig.g, tR - 0.8);
    rig.place(0, 46, 18.4, 180);
    rig.drive(tR - 0.8, tR + 4.6, [[46, 18.4], [24, 18.2], [19.8, 16.2], [18.6, 12.5], [18.4, 5], [17.6, 1], [15.6, 0], [11.5, -0.2], [8, pz], [px + AX, pz]], { ease: 'io' });
    world.gate.close(tR + 3.2);
    A.tween(R, 'mast', tR + 4.7, tR + 7.2, 1, 'io', 0);
    label('מכונת קידוח', () => rig.g.position.clone().add(new THREE.Vector3(0, 4.2, 0)), tR + 2.6, T.rig.end);
    label('תורן', () => rig.g.localToWorld(new THREE.Vector3(3.5, 9.5, 0)), tR + 6.6, T.rig.end + 1.2);

    // the hole, as a dark strip in the section and a dark disc on the floor
    const hole = { d: 0 };
    const stripGeo = new THREE.PlaneGeometry(PILE.r * 2 + 0.04, 1);
    stripGeo.translate(0, -0.5, 0);
    const strip = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: 0x1b1510 }));
    strip.position.set(px, F, pz - 0.44);
    strip.renderOrder = 12;
    strip.visible = false;
    g.add(strip);
    A.each(() => {
      strip.visible = panel.visible && hole.d > 0.02;
      strip.scale.y = Math.max(0.01, hole.d) * panel.scale.y;
    });
    const disc = (x, z, mat, y = 0.008) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(PILE.r + 0.01, 20), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, F + y, z);
      m.receiveShadow = true;
      m.visible = false;
      g.add(m);
      return m;
    };
    const dark = new THREE.MeshBasicMaterial({ color: 0x15110d });

    // drilling in three runs: down, up with the flights full, a fast spin to shake it off
    const tD = T.drill.t0;
    const tSp = T.spoil.t0;
    const runs = [
      { to: -4.5, a: tD + 0.5, b: tD + 3.3, up: tD + 4.5, shake: tD + 5.3 },
      { to: -8, a: tD + 5.5, b: tD + 7.8, up: tSp + 0.1, shake: tSp + 1.2 },
      { to: -DEEP, a: tSp + 1.4, b: tSp + 4.2, up: tSp + 6.0, shake: tSp + 6.9 },
    ];
    const heap = mound(1.0, 0.75, 0.9, M.soilDeep, 31);
    heap.position.set(px - 1.5, F, pz - 1.7);
    heap.scale.setScalar(0.001);
    g.add(heap);
    A.tween(R, 'depth', tD, tD + 0.5, 0);
    let from = 0;
    let spin = 0;
    let tSpin = tD + 0.2;
    const spinTo = (t, rate) => {
      spin += (t - tSpin) * rate;
      A.tween(R, 'spin', tSpin, t, spin, 'lin');
      tSpin = t;
    };
    runs.forEach((r, i) => {
      const reach = r.a + (r.b - r.a) * (from === 0 ? 0 : 0.3); // back down the open hole, then cutting
      if (from !== 0) A.tween(R, 'depth', r.a, reach, from, 'lin');
      A.tween(R, 'depth', reach, r.b, r.to, 'lin');
      A.tween(hole, 'd', reach, r.b, -r.to, 'lin', -from);
      A.tween(R, 'soil', reach, r.b, 1, 'lin', 0);
      spinTo(r.b, 7);
      A.tween(R, 'depth', r.b + 0.1, r.up, 1.3, 'io');
      spinTo(r.up, 1.5);
      A.tween(R, 'soil', r.up + 0.1, r.shake - 0.1, 0, 'lin');
      A.tween(heap.scale, 'x', r.up + 0.1, r.shake, (i + 1) / 3, 'out', i === 0 ? 0.001 : i / 3);
      A.tween(heap.scale, 'y', r.up + 0.1, r.shake, (i + 1) / 3, 'out', i === 0 ? 0.001 : i / 3);
      A.tween(heap.scale, 'z', r.up + 0.1, r.shake, (i + 1) / 3, 'out', i === 0 ? 0.001 : i / 3);
      spinTo(r.shake, 30);
      from = r.to;
    });
    const hole0 = disc(px, pz, dark);
    A.show(hole0, tD + 0.8);
    label('מקדח', () => rig.bit.localToWorld(new THREE.Vector3(0.5, 1.2, 0)), tD + 0.4, tD + 4);
    label('11 מטר', new THREE.Vector3(px + 0.9, F - DEEP + 0.4, pz), tSp + 4.0, T.cage.t0 + 1.5);

    // ---- the cage --------------------------------------------------------------------------
    const tC = T.cage.t0;
    const STICK = 0.9; // how far the bars stand above the concrete
    const CL = DEEP + STICK - 0.15;
    const cage = roundCage(0.21, CL);
    front(cage);
    g.add(cage);
    const lie = { h: 0.25, s: 0, v: 0 }; // height of the cage's top above the floor; 0..1 from lying to over the hole
    const top0 = new THREE.Vector3(px - 0.9, 0, pz - 2.4);
    const u = new THREE.Vector3(-10.2, 0, -5.3).normalize();
    const _top = new THREE.Vector3();
    const _dir = new THREE.Vector3();
    const DOWN = new THREE.Vector3(0, -1, 0);
    A.each(() => {
      const h = lie.h;
      _top.set(top0.x + (px - top0.x) * lie.s, F + h, top0.z + (pz - top0.z) * lie.s);
      const flat = Math.sqrt(Math.max(0, CL * CL - Math.min(CL, h - 0.25) ** 2));
      _dir.set(u.x * flat, -Math.min(CL, h - 0.25), u.z * flat).normalize();
      if (lie.v > 0.5) _dir.copy(DOWN); // upright from then on, as it goes down the hole
      cage.position.copy(_top);
      cage.quaternion.setFromUnitVectors(DOWN, _dir);
    });
    A.show(cage, T.start.t0 - 0.8);
    // the rig backs off a step, so that its auxiliary rope hangs over the hole
    const dAux = rig.AUX - AX;
    rig.drive(tC - 0.8, tC - 0.1, [[px + AX, pz], [px + AX + dAux, pz]], { reverse: true });
    A.tween(R, 'aux', tC - 0.2, tC + 0.8, 0.9);
    A.tween(lie, 's', tC + 0.8, tC + 1.8, 1, 'io', 0);
    A.tween(lie, 'h', tC + 0.8, tC + 4.2, CL + 0.7, 'io', 0.25);
    A.set(lie, 'v', tC + 4.2, 1);
    A.tween(lie, 'h', tC + 4.5, tC + 7.4, STICK, 'io');
    A.tween(R, 'aux', tC + 0.8, tC + 4.2, CL + 1.0, 'io');
    A.tween(R, 'aux', tC + 4.5, tC + 7.4, STICK + 0.3, 'io');
    label('כלוב פלדה', () => cage.position.clone().add(new THREE.Vector3(0.8, -Math.min(3, lie.h * 0.5), 0)), tC + 1.2, T.cage.end);

    // ---- the pipe, the mixer and the concrete ------------------------------------------------
    const tM = T.mixer.t0;
    const tP = T.pour.t0;
    const tremie = new THREE.Group();
    tremie.add(cyl(0.085, DEEP - 0.3, M.steelDark, { seg: 10, pos: [0, -(DEEP - 0.3) / 2 - 0.45, 0] }));
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.1, 0.5, 14, 1, true), M.galv.clone());
    funnel.material.side = THREE.DoubleSide;
    funnel.position.y = -0.22;
    funnel.castShadow = true;
    tremie.add(funnel);
    front(tremie);
    tremie.visible = false;
    g.add(tremie);
    A.each(() => {
      // the pipe hangs from the auxiliary hook
      tremie.position.copy(rig.g.localToWorld(new THREE.Vector3(rig.AUX, R.aux - 0.05, 0)));
    });
    const tT = T.steel.t0 + 0.5;
    A.tween(R, 'aux', tT, tT + 1.6, 13);
    A.show(tremie, tT + 1.7);
    const HANG = DEEP + 1.2; // hook height with the pipe clear of the ground
    A.tween(R, 'aux', tT + 1.7, tT + 2.0, HANG, 'io', HANG + 2.5);
    A.tween(R, 'aux', tT + 2.3, tT + 4.6, 1.05);
    label('צינור יציקה', () => tremie.position.clone().add(new THREE.Vector3(-0.9, 0.1, 0)), tM - 1, tM + 2.5);

    const mx = mixerTruck(A, { ground: groundAt });
    g.add(mx.g);
    front(mx.g);
    world.mixer = mx;
    const stand = [px - mx.CHUTE - 0.05, pz];
    world.gate.open(tM - 2.2);
    A.show(mx.g, tM - 1.2);
    mx.place(0, 60, 18.6, 180);
    mx.drive(tM - 1.2, tM + 5.2, [[60, 18.6], [30, 18.5], [21, 16.8], [18.8, 13], [18.4, 5], [17.6, 1], [15.6, 0], [11, 0.5], [7, 3.3], [1, 3.5], [-3, 1.6], [stand[0] + 1.5, pz + 0.1], stand], { ease: 'io' });
    A.tween(mx.state, 'chute', tM + 5.3, tM + 6.3, 1);
    label('מערבל בטון', () => mx.g.position.clone().add(new THREE.Vector3(0, 4.3, 0)), tM + 1.5, T.mixer.end);

    // the concrete rises in the hole; in the section only its back half is drawn, so the cage shows
    const level = { y: 0 };
    const halfGeo = new THREE.CylinderGeometry(PILE.r, PILE.r, 1, 16, 1, false, Math.PI / 2, Math.PI);
    halfGeo.translate(0, 0.5, 0);
    const halfMat = M.concrete.clone();
    halfMat.side = THREE.DoubleSide;
    const half = new THREE.Mesh(halfGeo, halfMat);
    half.position.set(px, F - DEEP, pz);
    half.renderOrder = 19;
    half.visible = false;
    g.add(half);
    A.each(() => {
      half.visible = level.y > 0.02;
      half.scale.y = Math.max(0.01, level.y);
    });
    A.tween(mx.state, 'pour', tP + 0.2, tP + 0.6, 1);
    mx.state.drop = 0.35;
    A.tween(level, 'y', tP + 0.8, tP + 6.6, DEEP, 'lin', 0);
    A.tween(R, 'aux', tP + 1.5, tP + 6.6, 3.2, 'lin'); // the pipe is drawn up as the concrete rises
    A.tween(mx.state, 'pour', tP + 6.6, tP + 6.9, 0);
    const wet = M.concreteWet;
    const cap0 = disc(px, pz, wet, 0.012);
    A.show(cap0, tP + 6.6);
    A.hide(hole0, tP + 6.6);
    A.tween(mx.state, 'chute', tP + 7.0, tP + 7.8, 0);
    A.tween(R, 'aux', tP + 7.0, tP + 8.4, HANG);
    const tB = T.bars.t0;
    mx.drive(tB - 0.6, tB + 1.4, [stand, [stand[0] - 2.6, pz + 0.4], [stand[0] - 3.6, pz + 2.4]], { ease: 'io' });
    mx.drive(tB + 1.5, tB + 6.5, [[stand[0] - 3.6, pz + 2.4], [-6, 4.2], [1, 3.6], [7, 3.2], [11, 0.4], [15.6, 0], [17.8, 1.5], [18.3, 6], [18.2, 11], [17.4, 14.3], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mx.g, tB + 6.5);
    label('קוצים', new THREE.Vector3(px, F + STICK + 0.1, pz), tB + 1.2, T.bars.end);

    // ---- the other piles, one after the other ------------------------------------------------
    const tL = Math.max(T.rest.t0 + 0.2, tB + 5.2);
    const n = ORDER.length - 1;
    const cycle = Math.min(0.9, (T.rest.end - 4.2 - tL) / n);
    const standOf = ([x, z, side]) => (side === 'E' ? [x + AX, z, 180] : side === 'W' ? [x - AX, z, 0] : side === 'S' ? [x, z + AX, 90] : [x, z - AX, 270]);
    let at = [px + AX + dAux, pz, 180];
    const move = (t0, t1, to) => {
      const [xa, za, ha] = at;
      const [xb, zb, hb] = to;
      const dist = Math.hypot(xb - xa, zb - za);
      const q = (t1 - t0) / 4;
      if (dist < 0.05) {
        if (Math.abs(wrapDeg(hb - ha)) > 1) rig.spin(t0, t1, xa, za, ha, ha + wrapDeg(hb - ha));
      } else {
        const th = THREE.MathUtils.radToDeg(Math.atan2(-(zb - za), xb - xa));
        const reverse = Math.abs(wrapDeg(th - ha)) > 90;
        const ht = reverse ? th + 180 : th;
        rig.spin(t0, t0 + q, xa, za, ha, ha + wrapDeg(ht - ha));
        rig.drive(t0 + q, t1 - q, [[xa, za], [xb, zb]], { reverse });
        rig.spin(t1 - q, t1, xb, zb, ht, ht + wrapDeg(hb - ht));
      }
      at = to;
    };
    const tops = [];
    world.piles = [{ x: px, z: pz, bars: cage, cap: cap0 }];
    const drop = { v: [] };
    ORDER.slice(1).forEach((p, i) => {
      const [x, z] = p;
      const t0 = tL + i * cycle;
      move(t0, t0 + 0.5 * cycle, standOf(p));
      A.tween(R, 'depth', t0 + 0.5 * cycle, t0 + 0.74 * cycle, -3.2, 'lin');
      A.tween(R, 'depth', t0 + 0.76 * cycle, t0 + 0.98 * cycle, 1.3, 'lin');
      const h = disc(x, z, dark);
      A.show(h, t0 + 0.6 * cycle);
      // the cage and the concrete follow, as the rig moves on
      const top = roundCage(0.21, 1.7);
      top.position.set(x, F + STICK, z);
      g.add(top);
      const tc = t0 + cycle + 0.35;
      A.show(top, tc);
      A.tween(top.position, 'y', tc, tc + 0.4, F + STICK, 'out', F + STICK + 6);
      const cap = disc(x, z, wet, 0.012);
      A.show(cap, tc + 0.8);
      A.hide(h, tc + 0.8);
      tops.push(top);
      world.piles.push({ x, z, bars: top, cap });
    });
    // the concrete is poured a little higher than needed: the top of a pile is weak, mixed
    // with soil, and is broken off later. It stands out of the ground as a rough stub.
    const stubMat = new THREE.MeshStandardMaterial({ color: 0x8c877c, roughness: 1 });
    const stubGeo = new THREE.CylinderGeometry(PILE.r + 0.02, PILE.r + 0.05, PILE.stub, 14);
    stubGeo.translate(0, PILE.stub / 2, 0);
    for (const p of world.piles) {
      p.stub = new THREE.Mesh(stubGeo, stubMat);
      p.stub.castShadow = true;
      p.stub.receiveShadow = true;
      p.stub.rotation.x = Math.PI / 2; // the disc it stands on lies flat
      p.cap.add(p.stub);
    }
    world.stubMat = stubMat;
    spinTo(tL, 0);
    spinTo(tL + n * cycle, 9);
    // the marks have done their work
    const { marks } = world.pileMarks;
    const byPile = new Map();
    world.pileMarks.piles.forEach((p, i) => byPile.set(`${p.x},${p.z}`, [marks[2 * i], marks[2 * i + 1]]));
    ORDER.forEach(([x, z], i) => {
      const t = i === 0 ? tD + 0.3 : tL + (i - 1) * cycle + 0.55 * cycle;
      for (const m of byPile.get(`${x},${z}`) || []) A.hide(m, t);
    });
    A.unpop(heap, tL + 1.5, 0.6);

    // the rig lays its mast back and leaves by the ramp
    const tX = tL + n * cycle + 0.2;
    A.hide(tremie, tX);
    A.tween(R, 'mast', tX, tX + 1.2, 0);
    const last = at;
    rig.drive(tX + 0.4, tX + 1.3, [[last[0], last[1]], [2.6, last[1]]], { reverse: true });
    rig.drive(tX + 1.4, tX + 4.4, [[2.6, last[1]], [4.4, -0.9], [6.0, -0.12], [7.5, 0], [12, 0], [15.6, 0], [17.8, 1.5], [18.3, 6], [18.2, 11], [17.4, 14.3], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(rig.g, tX + 4.4);
    world.gate.close(tX + 4.2);

    // two workers by the first pile
    const crew = [person({ vest: 'vest' }), person({ vest: 'vestOrange', helmet: 'helmetYellow' })];
    crew[0].position.set(px - 1.6, F, pz + 1.9);
    crew[0].rotation.y = 0.9;
    crew[1].position.set(px + 1.3, F, pz + 2.3);
    crew[1].rotation.y = 2.2;
    for (const c of crew) {
      front(c);
      g.add(c);
      A.span(c, tR + 5.5, tL + 0.5);
    }

    // ---- under the ground, at the end -----------------------------------------------------
    const tXr = T.xray.t0;
    showGhost(tXr + 0.3, T.xray.end + 0.5, 0.7);
    const box = new THREE.BoxGeometry(B.x1 - B.x0, B.floors * B.H, B.z1 - B.z0);
    box.translate((B.x0 + B.x1) / 2, B.y0 + (B.floors * B.H) / 2, (B.z0 + B.z1) / 2);
    const shell = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0, depthWrite: false }));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    shell.visible = edges.visible = false;
    g.add(shell, edges);
    for (const o of [shell, edges]) {
      A.show(o, tXr + 1.6);
      A.hide(o, T.xray.end + 0.5);
    }
    A.tween(shell.material, 'opacity', tXr + 1.6, tXr + 3.0, 0.22, 'io', 0);
    A.tween(edges.material, 'opacity', tXr + 1.6, tXr + 3.0, 0.9, 'io', 0);
    A.tween(shell.material, 'opacity', T.xray.end - 0.4, T.xray.end + 0.5, 0);
    A.tween(edges.material, 'opacity', T.xray.end - 0.4, T.xray.end + 0.5, 0);

    // ---- the camera ----------------------------------------------------------------------------
    const section = { az: 5, el: 27, d: 42, at: [px - 0.4, F - 4.2, pz], fov: 30 };
    cam.cut(T.start.t0 - 0.8, { az: 30, el: 34, d: 78, at: [2, 0, 0], fov: 30 });
    cam.to(T.start.t0, T.start.end - 0.2, { az: 18, el: 30, d: 62, at: [0, -1, 0] });
    cam.to(T.piles.t0, T.piles.end - 0.2, { az: 12, el: 26, d: 66, at: [0, -3, 0] });
    cam.to(T.piles2.t0, T.piles2.t0 + 2.4, section);
    cam.to(tR - 0.6, tR + 2.6, { az: 22, el: 24, d: 54, at: [6, 1, 0] });
    cam.to(tR + 3.2, tR + 6.2, { az: 8, el: 24, d: 52, at: [px + 1.5, 1.5, pz] });
    cam.to(tD - 0.6, tD + 1.8, section);
    cam.to(tC - 0.6, tC + 1.6, { az: 8, el: 25, d: 50, at: [px - 1.5, 1.5, pz] });
    cam.to(tC + 4.2, tC + 6.6, section);
    cam.to(T.steel.t0, T.steel.end - 0.9, { az: 4, el: 26, d: 24, at: [px, F - 2.4, pz] });
    cam.to(tM - 0.4, tM + 2.4, { az: 14, el: 26, d: 50, at: [px + 1, -1, pz] });
    cam.to(tM + 5.0, tP + 0.6, section);
    cam.to(tB + 0.3, tB + 2.6, { az: 14, el: 24, d: 14, at: [px, F + 0.5, pz] });
    cam.to(tL - 0.6, tL + 2.6, { az: 20, el: 40, d: 60, at: [0, -1.5, 0] });
    cam.to(tL + 3, tX + 1, { az: -14, el: 36, d: 60, at: [0, -1.5, 0] }, 'lin');
    cam.to(tXr - 0.6, tXr + 2.2, { az: 30, el: 24, d: 80, at: [0, -2, 0] });
    cam.to(tXr + 2.4, T.xray.end, { az: 10, el: 22, d: 84, at: [0, 0, 0] }, 'lin');
  },
};
