// Chapter 12 — finishing the inside, in an opened storey: plaster, the
// floor, ceramic in the wet rooms, windows and doors, paint, the kitchen and
// the bathroom, and the finish of the stairs.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, cyl, mesh, stretchBox } from '../world/geo.js';
import { person, walker } from '../world/people.js';
import { carry } from '../world/logistics.js';
import { own } from '../world/mats.js';
import { B, floorY } from '../world/spec.js';
import { stairFinish } from '../world/structure.js';
import { interiorSkin, floorRects, joinery } from '../world/plan.js';

const beats = [
  ['plaster', 'בפנים מכסים את הבלוקים ב*טיח*: שכבה חלקה של מלט, שמיישרת את הקיר.', { hold: 2 }],
  ['floor', 'על הרצפה מפזרים שכבת חול שמכסה את הצינורות, ומיישרים אותה.', { hold: 1.5 }],
  ['tile1', 'מותחים חוט ישר, מורחים טיט על החול, ומניחים עליו מרצפת אחרי מרצפת.', { hold: 4.6 }],
  ['tile2', 'בין המרצפות שמים אטבים קטנים. הם שומרים על רווח שווה ועל גובה אחיד.', { hold: 3.6 }],
  ['tile3', 'כשהטיט מתקשה מוציאים את האטבים, וממלאים את הרווחים ב*רובה*.', { hold: 0.6 }],
  ['tile4', 'הרובה היא משחה שמתקשה, וסוגרת את הרווחים בפני מים ולכלוך.', { hold: 2.2 }],
  ['wet', 'בחדר הרחצה ובמטבח מכסים גם את הקירות ב*קרמיקה*, נגד מים.', { hold: 1 }],
  ['wet1', 'מורחים דבק על הקיר ומדביקים עליו את הקרמיקה, שורה אחרי שורה, מלמטה למעלה.', { hold: 3.4 }],
  ['wet2', 'גם כאן אטבים שומרים על רווח שווה, ובסוף ממלאים אותו ברובה.', { hold: 2.6 }],
  ['windows', 'בפתחים מרכיבים חלונות אלומיניום ותריסים,', { hold: 2.5 }],
  ['doors', 'ודלתות: דלת פלדה בכניסה לדירה, ודלתות עץ בין החדרים.', { hold: 2 }],
  ['paint', 'צובעים את הקירות, ומרכיבים מטבח, כיורים, אסלה ומקלחת.', { hold: 3.5 }],
  ['stairs', 'גם חדר המדרגות מקבל גמר: אבן על כל מדרגה, ומעקה.', { hold: 2.5 }],
  ['close', 'וכך בכל הדירות, בכל הקומות.', { hold: 3 }],
];

export default {
  id: 'interior',
  number: 12,
  title: 'גמר פנים',
  beats,

  build({ A, M, T, cam, world, label }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tower = world.tower;
    const sc = world.scaffold;
    const K = 1;
    const FY = floorY(K);
    const N = B.floors;
    const tP = T.plaster.t0;
    const tOpen = tP - 0.7;
    const tClose = T.close.t0 + 2.0;
    tower.open(A, K, tOpen, tClose);
    sc.open(A, K, tOpen, tClose);
    /** One of `make(k)` per storey, in the storey's group. Storeys above the ground share a geometry. */
    const perStorey = (make) => {
      const upper = make(1);
      return Array.from({ length: N }, (_, k) => {
        const o = k === 0 ? make(0) : k === 1 ? upper : upper.clone();
        o.position.y = floorY(k);
        o.visible = false;
        tower.body[k].add(o);
        return o;
      });
    };
    const each = (list, f) => list.forEach((o, k) => f(o, k));

    // ---- plaster, and later paint ---------------------------------------------------------------
    const wallMat = own(M.plasterGrey, { color: new THREE.Color(0xb9b6ad) });
    const skins = perStorey((k) => interiorSkin(k).mesh(wallMat));
    each(skins, (o) => A.grow(o, tP + 0.9, tP + 3.4, 'y', 'io'));
    label('טיח', V(-6.2, FY + 1.4, -1.6), tP + 3.0, T.plaster.end - 0.3);
    // the conduits and the pipes of the air conditioner are inside the walls and the ceiling now
    for (const w of world.systems.wires) A.hide(w, tP + 2.4);
    const tPa = T.paint.t0;
    for (const c of ['r', 'g', 'b']) A.tween(wallMat.color, c, tPa + 0.3, tPa + 2.4, 1, 'io');

    // ---- the floor: sand, then tiles ---------------------------------------------------------------
    const tF = T.floor.t0;
    const SAND = 0.07;
    const TILE = 0.015;
    const layer = (y0, y1, mat) => perStorey((k) => {
      const b = new BoxBatch();
      for (const [x0, x1, z0, z1] of floorRects(k)) b.span(x0, y0, z0, x1, y1, z1);
      return b.mesh(mat, { cast: false });
    });
    const sand = layer(0, SAND, M.sand);
    const tiles = layer(SAND, SAND + TILE, M.tile);
    each(sand, (o) => A.grow(o, tF + 0.5, tF + 2.6, 'x', 'io'));
    label('חול', V(-7, FY + SAND, 4.5), tF + 1.6, T.floor.end - 0.4);
    for (const p of world.systems.floorPipes) A.hide(p, tF + 2.5);
    const FL = SAND + TILE;

    // ---- one room from the inside: the string, the mortar, the tiles, the clips, the grout -----------
    const tT1 = T.tile1.t0;
    const tT2 = T.tile2.t0;
    const tT3 = T.tile3.t0;
    const tAll = Math.max(tT3 + 6.4, T.tile4.t0 + 2.6); // from here the floors of all the storeys are laid
    each(tiles, (o) => A.grow(o, tAll + 0.2, tAll + 2.5, 'x', 'io'));
    label('מרצפות', V(-1.5, FY + SAND, -1.2), tAll + 1.4, T.tile4.end - 0.3);
    const room = new THREE.Group();
    tower.body[K].add(room);
    A.span(room, tF + 2.8, tAll + 2.4);
    const YS = FY + SAND; // the top of the sand
    const G = 0.6; // a tile, with its joint
    const GAP = 0.012;
    const X0 = -9.6;
    const Z0 = 1.8;
    const TT = TILE - 0.005;
    const YT = YS + 0.004 + TT / 2; // the middle of a laid tile
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.35 });
    const mortarMat = new THREE.MeshStandardMaterial({ color: 0x6f6b63, roughness: 1 });
    const groutMat = new THREE.MeshStandardMaterial({ color: 0xf1ede3, roughness: 0.8 });
    const tileGeo = new THREE.BoxGeometry(G - GAP, TT, G - GAP);
    // the pallet of tiles on the balcony, where the crane set it down
    {
      const pal = new BoxBatch();
      for (const dz of [-0.4, 0, 0.4]) pal.span(-8.1, YS, 7.9 + dz - 0.05, -6.9, YS + 0.1, 7.9 + dz + 0.05);
      pal.span(-8.1, YS + 0.1, 7.35, -6.9, YS + 0.13, 8.45);
      room.add(pal.mesh(M.wood));
      const bx = new BoxBatch();
      for (let i = 0; i < 4; i++) bx.span(-8.05, YS + 0.13 + i * 0.11, 7.42, -7.42, YS + 0.23 + i * 0.11, 8.05);
      room.add(bx.mesh(new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.9 })));
    }
    // the order of laying: [column, row], three kneeling places
    const ORDER = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [3, 0], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2]];
    const when = (i) => (i < 4 ? [tT1 + 3.3 + i * 1.3, 0.85] : i < 8 ? [tT2 + 2.8 + (i - 4) * 0.55, 0.45] : i < 10 ? [tT2 + 5.4 + (i - 8) * 0.55, 0.45] : [tT2 + 6.9 + (i - 10) * 0.55, 0.45]);
    const placeOf = ([c, r]) => V(X0 + (c + 0.5) * G, YT, Z0 + (r + 0.5) * G);
    // the tiler: [time, x, z, kneeling]
    const KEYS = [
      [tT1 - 1, -9.35, 2.85, 1], [tT1 + 1.5, -9.35, 2.85, 1], [tT1 + 2.2, -9.0, 3.32, 1],
      [tT2 + 2.0, -9.0, 3.32, 1], [tT2 + 2.6, -7.8, 3.32, 1],
      [tT2 + 4.9, -7.8, 3.32, 1], [tT2 + 5.3, -9.0, 3.95, 1],
      [tT2 + 6.4, -9.0, 3.95, 1], [tT2 + 6.8, -7.8, 3.95, 1], [tT3 + 0.9, -7.8, 3.95, 1],
      // with the grout he goes along the joints
      [tT3 + 1.2, -8.65, 2.0, 1], [tT3 + 1.9, -8.65, 3.4, 1],
      [tT3 + 2.0, -8.05, 3.4, 1], [tT3 + 2.7, -8.05, 2.0, 1],
      [tT3 + 2.8, -7.45, 2.0, 1], [tT3 + 3.5, -7.45, 3.4, 1],
      [tT3 + 3.7, -7.4, 2.75, 1], [tT3 + 4.5, -9.3, 2.75, 1],
      [tT3 + 4.6, -9.3, 3.35, 1], [tT3 + 5.4, -7.4, 3.35, 1], [tT3 + 99, -7.4, 3.35, 1],
    ];
    const tiler = person({ vest: 'vest', helmet: 'helmet' });
    room.add(tiler);
    const tilerAt = (t, out) => {
      let i = 0;
      while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
      const [ta, xa, za] = KEYS[i];
      const [tb, xb, zb] = KEYS[i + 1];
      const u = Math.min(1, Math.max(0, (t - ta) / (tb - ta)));
      const moving = xa !== xb || za !== zb;
      return out.set(xa + (xb - xa) * u, moving && t < tT3 ? Math.sin(u * Math.PI) : 0, za + (zb - za) * u);
    };
    const tp = new THREE.Vector3();
    // the helper brings the tiles from the balcony, a pile at a time
    const helper = walker(A, { vest: 'vestOrange', helmet: 'helmetYellow', ground: () => YS });
    room.add(helper.g);
    const HOME = [-7.5, 7.25];
    helper.place(0, HOME[0], HOME[1], 90);
    A.span(helper.g, tT1 - 0.4, tT2 + 2.4);
    const piles = [
      { n: 4, spot: [-8.25, 3.35], t0: tT1 + 0.5, t1: tT1 + 2.6 },
      { n: 8, spot: [-6.9, 3.35], t0: tT1 + 5.4, t1: tT1 + 7.6 },
    ];
    const tileMeshes = [];
    piles.forEach((pl, pi) => {
      const pile = new THREE.Group();
      pile.position.set(-7.6 + pi * 0.05, YS + 0.6, 7.7);
      room.add(pile);
      for (let j = 0; j < pl.n; j++) {
        const m = mesh(tileGeo, tileMat);
        m.position.y = (pl.n - 1 - j) * TT + TT / 2; // the first to be laid lies on top
        pile.add(m);
        tileMeshes.push({ m, pile, home: m.position.clone() });
      }
      helper.drive(pl.t0, pl.t1, [HOME, [-7.55, 5.2], [pl.spot[0], pl.spot[1] + 0.55]], { ease: 'io' });
      helper.drive(pl.t1 + 0.6, pl.t1 + 2.3, [[pl.spot[0], pl.spot[1] + 0.55], [-7.55, 5.2], HOME], { ease: 'io' });
      carry(A, helper, pile, pl.t0, pl.t1, { pos: [pl.spot[0], YS, pl.spot[1]], ry: 0 }, { ahead: 0.42, up: 0.95, arms: 1.1 });
    });
    // mortar under each tile, and the tile from the pile through his hands to its place
    const hand = new THREE.Vector3();
    const from = new THREE.Vector3();
    ORDER.forEach((cr, i) => {
      const [ta] = when(i);
      const p = placeOf(cr);
      const bed = mesh(new THREE.BoxGeometry(G + 0.03, 0.006, G + 0.03), mortarMat, { cast: false });
      bed.position.set(p.x, YS + 0.003, p.z);
      bed.visible = false;
      room.add(bed);
      A.pop(bed, ta - 0.5, 0.3);
    });
    A.each((t) => {
      if (!room.visible) return;
      tilerAt(t, tp);
      tiler.position.set(tp.x, YS, tp.z);
      let reach = 0.95 + 0.12 * Math.sin(t * 9);
      tileMeshes.forEach(({ m, pile, home }, i) => {
        const [ta, d] = when(i);
        if (t <= ta) {
          m.position.copy(home);
          m.rotation.set(0, 0, 0);
          return;
        }
        const p = placeOf(ORDER[i]);
        const u = Math.min(1, (t - ta) / d);
        hand.set(tp.x, YS + 0.45, tp.z - 0.5);
        from.copy(home).add(pile.position);
        if (u < 0.45) m.position.lerpVectors(from, hand, u / 0.45);
        else m.position.lerpVectors(hand, p, (u - 0.45) / 0.55);
        m.rotation.set(u < 1 ? 0.5 * Math.sin(u * Math.PI) : 0, 0, 0);
        m.position.sub(pile.position);
        if (u < 1) reach = 1.25;
      });
      tiler.rotation.y = t > tT3 + 1.0 && t < tT3 + 3.6 ? Math.PI : Math.PI / 2; // along the joint he works on
      tiler.pose({ armL: reach, armR: reach, kneel: 1 - tp.y, ground: YS });
    });
    // the string along the first row
    {
      const zs = Z0 + G;
      const str = stretchBox(X0 - 0.12, YS + 0.05, zs - 0.004, X0 - 0.11, YS + 0.058, zs + 0.004, M.yellow, { cast: false });
      str.visible = false;
      room.add(str);
      A.show(str, tT1 + 0.4);
      A.stretch(str, tT1 + 0.4, tT1 + 1.4, { x1: X0 + 4 * G + 0.25 }, 'io');
      A.hide(str, tT3 + 0.4);
      const pins = mesh(new BoxBatch().add(X0 - 0.12, YS + 0.04, zs, 0.02, 0.12, 0.02).add(X0 + 4 * G + 0.25, YS + 0.04, zs, 0.02, 0.12, 0.02).build(), M.steelDark);
      pins.visible = false;
      room.add(pins);
      A.span(pins, tT1 + 0.3, tT3 + 0.4);
      label('חוט', V(X0 + 2.6 * G, FY + SAND + 0.06, zs), tT1 + 1.2, tT1 + 3.2);
      label('טיט', placeOf(ORDER[1]), when(1)[0] - 0.45, when(1)[0] + 0.3);
    }
    // the clips: on the joint with the tile before (to the west) and with the row before (to the north)
    {
      const spots = []; // [x, z, across the row?, time]
      ORDER.forEach(([c, r], i) => {
        const [ta, d] = when(i);
        const p = placeOf([c, r]);
        // the clips of the fourth tile go in one by one, under the close view
        const tc = (n) => (i === 3 ? tT2 + 0.9 + n * 0.45 : ta + d + 0.15);
        if (c > 0) [-0.16, 0.16].forEach((dz, n) => spots.push([p.x - G / 2, p.z + dz, 0, tc(n)]));
        if (r > 0) [-0.16, 0.16].forEach((dx, n) => spots.push([p.x + dx, p.z - G / 2, 1, tc(n + 2)]));
      });
      const clipGeo = new BoxBatch().add(0, 0.012, 0, 0.012, 0.06, 0.035).add(0, -0.012, 0, 0.03, 0.012, 0.05).build();
      const clipMat = new THREE.MeshStandardMaterial({ color: 0xf0641e, roughness: 0.5 });
      for (const [x, z, turn, ta] of spots) {
        const c = mesh(clipGeo, clipMat, { cast: false });
        c.position.set(x, YS + 0.004 + TT + 0.012, z);
        c.rotation.y = turn ? Math.PI / 2 : 0;
        c.visible = false;
        room.add(c);
        A.drop(c, ta, ta + 0.25, 0.25, 'in');
        const off = tT3 + 0.45 + Math.abs(x - X0) * 0.12;
        A.lift(c, off, off + 0.35, 0.5, 'out');
      }
      label('אטב', V(X0 + G, FY + FL + 0.05, Z0 + 1.5 * G - 0.16), tT2 + 1.4, tT2 + 4.2);
    }
    // the grout fills the joints
    {
      const y0 = YS + 0.004;
      const y1 = YS + 0.004 + TT - 0.0008;
      const h = GAP / 2 + 0.001;
      // [x or z of the joint, along z?, from, to, time]
      const strips = [
        [X0 + G, true, Z0, Z0 + 3 * G, tT3 + 1.2],
        [X0 + 2 * G, true, Z0 + 3 * G, Z0, tT3 + 2.0],
        [X0 + 3 * G, true, Z0, Z0 + 3 * G, tT3 + 2.8],
        [Z0 + G, false, X0 + 4 * G, X0, tT3 + 3.7],
        [Z0 + 2 * G, false, X0, X0 + 4 * G, tT3 + 4.6],
      ];
      for (const [c, alongZ, a0, a1, ta] of strips) {
        const sb = alongZ ? stretchBox(c - h, y0, a0, c + h, y1, a0, groutMat, { cast: false }) : stretchBox(a0, y0, c - h, a0, y1, c + h, groutMat, { cast: false });
        sb.visible = false;
        room.add(sb);
        A.show(sb, ta);
        const key = (alongZ ? 'z' : 'x') + (a1 > a0 ? '1' : '0');
        A.stretch(sb, ta, ta + (alongZ ? 0.7 : 0.8), { [key]: a1 }, 'lin');
      }
      label('רובה', V(X0 + 2 * G, FY + FL, Z0 + 1.5 * G), tT3 + 2.3, tT3 + 5.6);
    }

    // ---- ceramic in the wet rooms (in the opened storey) -------------------------------------------
    const tWt = T.wet.t0;
    const flat = new THREE.Group();
    flat.position.y = FY;
    tower.body[K].add(flat);
    const add = (o, t, how = 'pop') => {
      o.visible = false;
      flat.add(o);
      if (how === 'grow') A.grow(o, t, t + 1.0);
      else A.pop(o, t, 0.35);
      return o;
    };
    const ceramic = own(M.tile, { color: new THREE.Color(0xcfe3ee) });
    const cb = new BoxBatch();
    const HC = 2.1;
    for (const s of [-1, 1]) {
      const X = (a, b2) => (s < 0 ? [a, b2] : [-b2, -a]);
      const sp = (xa, xb, y0, y1, z0, z1) => {
        const [p, q] = X(xa, xb);
        cb.span(p, y0, z0, q, y1, z1);
      };
      sp(-4.935, -4.905, FL, HC, -3.335, -1.765);
      sp(-2.995, -2.965, FL, HC, -3.335, -1.765);
      sp(-4.935, -2.965, FL, HC, -3.335, -3.305);
      sp(-4.935, -4.7, FL, HC, -1.795, -1.765);
      sp(-3.9, -2.965, FL, HC, -1.795, -1.765);
      // behind the kitchen counter, on the wall of the core
      const wx = s < 0 ? -3.2 : 2.7;
      cb.span(wx + s * 0.016, 0.9, 2.3, wx + s * 0.04, 1.5, 4.9);
    }
    // One wall from close by (the north wall of the bathroom): glue, then the tiles row by row from
    // the bottom, clips between them, and grout at the end. The other walls follow at once.
    const tW1 = T.wet1.t0;
    const tW2 = T.wet2.t0;
    const tRestC = tW2 + 3.6;
    add(cb.mesh(ceramic), tRestC, 'grow');
    label('קרמיקה', V(-4.0, FY + HC, -3.32), tRestC + 0.8, T.wet2.end - 0.3);
    {
      const wall = new THREE.Group();
      flat.add(wall);
      A.span(wall, tWt, tRestC + 1.0);
      const WX0 = -4.905;
      const WX1 = -2.995;
      const ZF = -3.305; // the face of the plaster
      const NC = 4;
      const NR = 6;
      const cw = (WX1 - WX0) / NC;
      const ch = (HC - FL) / NR;
      const J = 0.01;
      const glueMat = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 1 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafaf7, roughness: 0.7 });
      const clipMat2 = new THREE.MeshStandardMaterial({ color: 0xf0641e, roughness: 0.5 });
      const tGeo = new THREE.BoxGeometry(cw - J, ch - J, 0.012);
      // when row r starts, and how long a tile takes
      const rowT = (r) => (r < 2 ? [tW1 + 0.8 + r * 2.3, 0.42] : [tW1 + 5.4 + (r - 2) * 1.05, 0.2]);
      const man = person({ vest: 'vest', helmet: 'helmet' });
      man.rotation.y = Math.PI / 2; // facing the wall
      man.position.set(WX0 + 0.4, FL, ZF + 0.62);
      wall.add(man);
      const tools = []; // [time, x, row]
      for (let r = 0; r < NR; r++) {
        const [ta, d] = rowT(r);
        const y0 = FL + r * ch;
        // the glue, combed on with a notched trowel
        const glue = stretchBox(WX0, y0, ZF, WX0, y0 + ch, ZF + 0.004, glueMat, { cast: false });
        glue.visible = false;
        wall.add(glue);
        A.show(glue, ta);
        A.stretch(glue, ta, ta + (r < 2 ? 0.55 : 0.3), { x1: WX1 }, 'lin');
        tools.push([ta, WX0 + 0.3, r], [ta + (r < 2 ? 0.55 : 0.3), WX1 - 0.3, r]);
        for (let c = 0; c < NC; c++) {
          const tt = ta + (r < 2 ? 0.6 : 0.32) + c * d;
          const tile = mesh(tGeo, ceramic);
          tile.position.set(WX1 - (c + 0.5) * cw, y0 + ch / 2, ZF + 0.011);
          tile.visible = false;
          wall.add(tile);
          A.show(tile, tt);
          A.tween(tile.position, 'z', tt, tt + Math.min(0.3, d), ZF + 0.011, 'out', ZF + 0.3);
          tools.push([tt + d * 0.6, WX1 - (c + 0.5) * cw, r]);
          // clips on the joint below and on the joint to the tile before
          const cl = new BoxBatch();
          if (r > 0) cl.add(WX1 - (c + 0.5) * cw, y0, ZF + 0.03, 0.03, 0.012, 0.04);
          if (c > 0) cl.add(WX1 - c * cw, y0 + ch / 2, ZF + 0.03, 0.012, 0.03, 0.04);
          if (r > 0 || c > 0) {
            const cm = cl.mesh(clipMat2, { cast: false });
            cm.visible = false;
            wall.add(cm);
            A.span(cm, tt + Math.min(0.3, d), tW2 + 0.5 + r * 0.12);
          }
        }
      }
      // the grout: white lines in the joints, from the top down
      for (let r = 1; r < NR; r++) {
        const y = FL + r * ch;
        const gb = stretchBox(WX0, y - J / 2, ZF + 0.006, WX0, y + J / 2, ZF + 0.0172, whiteMat, { cast: false });
        gb.visible = false;
        wall.add(gb);
        const ta = tW2 + 1.3 + (NR - 1 - r) * 0.36;
        A.show(gb, ta);
        A.stretch(gb, ta, ta + 0.34, { x1: WX1 }, 'lin');
        tools.push([ta, WX0 + 0.3, r - 0.5], [ta + 0.34, WX1 - 0.3, r - 0.5]);
      }
      const vb = new BoxBatch();
      for (let c = 1; c < NC; c++) vb.span(WX0 + c * cw - J / 2, FL, ZF + 0.006, WX0 + c * cw + J / 2, HC, ZF + 0.0172);
      const vm = vb.mesh(whiteMat, { cast: false });
      vm.visible = false;
      wall.add(vm);
      A.show(vm, tW2 + 1.3);
      A.tween(vm.scale, 'y', tW2 + 1.3, tW2 + 3.1, 1, 'lin', 0.0001);
      tools.sort((a, b) => a[0] - b[0]);
      // he stands where his hands work, and reaches as high as the row
      A.each((t) => {
        if (!wall.visible) return;
        let i = 0;
        while (i < tools.length - 2 && tools[i + 1][0] <= t) i++;
        const [ta, xa, ra] = tools[i];
        const [tb, xb, rb] = tools[i + 1];
        const u = Math.min(1, Math.max(0, (t - ta) / Math.max(1e-3, tb - ta)));
        const x = xa + (xb - xa) * u;
        const r = ra + (rb - ra) * u;
        man.position.x = Math.min(WX1 - 0.3, Math.max(WX0 + 0.3, x));
        const low = r < 1.2 ? 1 - Math.max(0, r - 0.4) / 0.8 : 0; // he kneels for the lowest rows
        const reach = 0.55 + Math.min(2.3, ((r + 0.5) * ch + 0.7 * low) * 1.15);
        const busy = t > tW1 + 0.6 && t < tW2 + 3.2 && !(t > T.wet1.end - 0.4 && t < tW2 + 0.4);
        man.pose({ armL: busy ? reach + 0.1 * Math.sin(t * 8) : 0.2, armR: busy ? reach + 0.1 * Math.cos(t * 8) : 0.2, kneel: low, ground: FL });
      });
      label('דבק', V(-3.5, FY + FL + ch * 0.5, ZF), tW1 + 1.1, tW1 + 2.3);
      label('אטבים', V(WX1 - cw, FY + FL + 3 * ch, ZF + 0.03), tW2 - 1.2, tW2 + 0.6);
      label('רובה', V(-3.95, FY + FL + 4 * ch, ZF + 0.02), tW2 + 1.8, tW2 + 3.4);
    }

    // ---- windows and doors ------------------------------------------------------------------------
    const tWi = T.windows.t0;
    const tDo = T.doors.t0;
    const doorWood = new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.6 });
    const doorSteel = new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.5, metalness: 0.2 });
    const frames = perStorey((k) => {
      const j = joinery(k);
      const grp = new THREE.Group();
      grp.add(j.frame.mesh(M.greyDark), j.glass.mesh(M.glassDark, { cast: false }));
      return grp;
    });
    const shutters = perStorey((k) => joinery(k).shutter.mesh(M.paintWhite));
    const leaves = perStorey((k) => {
      const j = joinery(k);
      const grp = new THREE.Group();
      grp.add(j.wood.mesh(doorWood), j.steel.mesh(doorSteel));
      return grp;
    });
    each(frames, (o) => A.drop(o, tWi + 0.6, tWi + 1.5, 0.8));
    each(shutters, (o) => A.drop(o, tWi + 2.2, tWi + 3.0, 0.5));
    each(leaves, (o) => A.grow(o, tDo + 0.6, tDo + 1.6));
    label('חלון', V(-9.9, FY + 2.25, 4.2), tWi + 1.6, T.windows.end - 0.3);
    label('תריס', V(-10.0, FY + 2.0, -4.2), tWi + 3.0, T.windows.end - 0.3);
    label('דלת הכניסה', V(-3.1, FY + 2.1, 1.4), tDo + 1.6, T.doors.end - 0.3);
    label('דלת הממ״ד', V(-6.75, FY + 2.1, 0.97), tDo + 2.4, T.doors.end - 0.3);

    // ---- the kitchen and the bathroom --------------------------------------------------------------
    const kit = new THREE.Group();
    const bath = new THREE.Group();
    const white = new BoxBatch();
    const dark = new BoxBatch();
    const metal = new BoxBatch();
    const san = new BoxBatch();
    const gls = new BoxBatch();
    for (const s of [-1, 1]) {
      const wx = s < 0 ? -3.2 : 2.7; // the wall of the core that the kitchen stands against
      const o = (d) => wx + s * d;   // a distance out from that wall, into the apartment
      white.span(o(0.045), FL, 2.45, o(0.64), 0.93, 4.85);
      white.span(o(0.045), 1.52, 2.45, o(0.38), 2.2, 4.85);
      dark.span(o(0.045), 0.93, 2.43, o(0.66), 0.97, 4.87);
      metal.span(o(0.15), 0.972, 3.25, o(0.55), 0.98, 3.85);
      metal.span(o(0.045), FL, 4.95, o(0.72), 1.95, 5.62);
      // the bathroom: a basin on a cabinet, a toilet, a shower
      const X = (a, b2) => (s < 0 ? [a, b2] : [-b2, -a]);
      const sp = (b, xa, xb, y0, y1, z0, z1) => {
        const [p, q] = X(xa, xb);
        b.span(p, y0, z0, q, y1, z1);
      };
      sp(white, -4.87, -4.27, FL, 0.82, -3.3, -2.88);
      sp(san, -4.89, -4.25, 0.82, 0.9, -3.3, -2.86);
      sp(san, -3.4, -3.02, FL, 0.42, -3.1, -2.6);
      sp(san, -3.42, -3.0, 0.42, 0.85, -3.3, -3.1);
      sp(san, -4.9, -4.1, FL, FL + 0.07, -2.55, -1.8);
      sp(gls, -4.12, -4.09, FL, 1.95, -2.55, -1.8);
    }
    const sanMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    kit.add(white.mesh(M.white), dark.mesh(M.greyDark), metal.mesh(M.galv));
    bath.add(san.mesh(sanMat), gls.mesh(M.glass, { cast: false }));
    add(kit, tPa + 3.0);
    add(bath, tPa + 4.0);
    label('מטבח', V(-3.6, FY + 1.0, 3.6), tPa + 3.4, T.paint.end - 0.3);
    label('חדר רחצה', V(-4.0, FY + 0.95, -2.6), tPa + 4.4, T.paint.end - 0.3);
    void cyl;

    // ---- the stairs -----------------------------------------------------------------------------------
    const tSt = T.stairs.t0;
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cfbd, roughness: 0.45 });
    const sfin = stairFinish();
    const stoneProto = sfin.stone.mesh(stoneMat);
    const railProto = sfin.rail.mesh(M.steelDark);
    for (let k = 0; k < N; k++) {
      for (const [proto, t] of [[stoneProto, tSt + 0.6], [railProto, tSt + 2.2]]) {
        const o = proto.clone();
        o.position.y = floorY(k);
        o.visible = false;
        tower.body[k].add(o);
        if (proto === stoneProto) A.drop(o, t, t + 0.9, 0.6);
        else A.grow(o, t, t + 0.9);
      }
    }
    label('אבן', V(-0.6, FY + 0.95, 4.7), tSt + 1.6, T.stairs.end - 0.3);
    label('מעקה', V(-1.31, FY + 1.9, 4.6), tSt + 3.0, T.stairs.end - 0.3);

    world.interior = { skins, wallMat, frames, shutters, leaves, tiles };

    // ---- the camera ----------------------------------------------------------------------------------------
    cam.cut(tOpen - 0.2, { az: -10, el: 30, d: 62, at: [0, 7, 1], fov: 30 });
    cam.to(tOpen, tP + 1.4, { az: -10, el: 50, d: 30, at: [-4.5, FY + 1, 0] });
    cam.to(tP + 1.6, T.plaster.end - 0.3, { az: -2, el: 50, d: 29, at: [-4.5, FY + 1, 0] }, 'lin');
    cam.to(tF, tF + 2.2, { az: 2, el: 58, d: 40, at: [0, FY + 0.5, 0.6] });
    cam.to(tF + 2.4, T.floor.end - 0.6, { az: 8, el: 58, d: 38, at: [0, FY + 0.5, 0.6] }, 'lin');
    // into the living room
    cam.cut(tT1 - 0.3, { az: 72, el: 22, d: 6.2, at: [-8.3, FY + 0.5, 3.1], fov: 34 });
    cam.to(tT1, T.tile1.end - 0.2, { az: 64, el: 24, d: 5.6, at: [-8.4, FY + 0.4, 3.0] }, 'lin');
    cam.to(tT2, tT2 + 1.0, { az: 102, el: 28, d: 2.5, at: [-8.85, FY + 0.12, 2.6] });
    cam.to(tT2 + 2.6, tT2 + 3.8, { az: 56, el: 26, d: 5.8, at: [-8.3, FY + 0.4, 3.1] });
    cam.to(tT2 + 4.0, T.tile2.end - 0.2, { az: 50, el: 28, d: 5.8, at: [-8.3, FY + 0.4, 3.1] }, 'lin');
    cam.to(tT3, tT3 + 1.2, { az: 40, el: 36, d: 4.6, at: [-8.4, FY + 0.2, 2.8] });
    cam.to(tT3 + 1.4, tAll - 0.6, { az: 30, el: 38, d: 4.4, at: [-8.4, FY + 0.2, 2.8] }, 'lin');
    cam.cut(tAll - 0.1, { az: 2, el: 58, d: 40, at: [0, FY + 0.5, 0.6], fov: 30 });
    cam.to(tAll, T.tile4.end - 0.3, { az: 8, el: 58, d: 38, at: [0, FY + 0.5, 0.6] }, 'lin');
    cam.to(tWt, tWt + 2.0, { az: 8, el: 52, d: 12, at: [-4.0, FY + 0.9, -2.5] });
    cam.to(tWt + 2.2, T.wet.end - 0.2, { az: 6, el: 54, d: 10, at: [-4.0, FY + 1.0, -2.7] }, 'lin');
    cam.to(tW1, tW1 + 1.4, { az: 4, el: 56, d: 7.0, at: [-3.95, FY + 1.2, -3.0] });
    cam.to(tW1 + 1.6, T.wet1.end - 0.2, { az: -2, el: 56, d: 6.6, at: [-3.95, FY + 1.3, -3.0] }, 'lin');
    cam.to(tW2, tRestC - 0.2, { az: -6, el: 56, d: 6.4, at: [-3.95, FY + 1.3, -3.0] }, 'lin');
    cam.to(tRestC, T.wet2.end - 0.3, { az: 8, el: 50, d: 12, at: [-4.0, FY + 0.9, -2.5] });
    cam.to(tWi, tWi + 2.0, { az: -42, el: 28, d: 19, at: [-8.4, FY + 1.3, 4.2] });
    cam.to(tWi + 2.2, T.windows.end - 0.3, { az: -74, el: 20, d: 5.6, at: [-10, FY + 1.6, -4.2] });
    cam.to(tDo, tDo + 2.0, { az: -12, el: 46, d: 16, at: [-4.8, FY + 1, -0.4] });
    cam.to(tDo + 2.2, T.doors.end - 0.3, { az: -4, el: 46, d: 16, at: [-4.8, FY + 1, -0.4] }, 'lin');
    cam.to(tPa, tPa + 2.4, { az: -18, el: 44, d: 26, at: [-5.4, FY + 1, 1.2] });
    cam.to(tPa + 2.6, tPa + 4.2, { az: -34, el: 34, d: 13, at: [-4.6, FY + 1, 3.6] });
    cam.to(tPa + 4.4, T.paint.end - 0.3, { az: 12, el: 46, d: 11, at: [-4.0, FY + 0.9, -2.5] });
    cam.to(tSt, tSt + 2.0, { az: -12, el: 56, d: 15, at: [-1.4, FY + 1.5, 4.8] });
    cam.to(tSt + 2.2, T.stairs.end - 0.3, { az: -4, el: 58, d: 14.5, at: [-1.4, FY + 1.5, 4.8] }, 'lin');
    cam.to(T.close.t0, T.close.t0 + 2.6, { az: -30, el: 16, d: 70, at: [1, 8, 0] });
    cam.to(T.close.t0 + 2.8, T.close.end - 0.3, { az: -20, el: 16, d: 66, at: [1, 8, 0] }, 'lin');
  },
};
