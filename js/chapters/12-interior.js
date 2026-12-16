// Chapter 12 — finishing the inside, in an opened storey: plaster, the
// floor, ceramic in the wet rooms, windows and doors, paint, the kitchen and
// the bathroom, and the finish of the stairs.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, cyl } from '../world/geo.js';
import { own } from '../world/mats.js';
import { B, floorY } from '../world/spec.js';
import { stairFinish } from '../world/structure.js';
import { interiorSkin, floorRects, joinery } from '../world/plan.js';

const beats = [
  ['plaster', 'בפנים מכסים את הבלוקים ב*טיח*: שכבה חלקה של מלט, שמיישרת את הקיר.', { hold: 2 }],
  ['floor', 'על הרצפה מפזרים שכבת חול שמכסה את הצינורות, ועליה מניחים את המרצפות.', { hold: 2.5 }],
  ['wet', 'בחדר הרחצה ובמטבח מחפים גם את הקירות ב*קרמיקה*, נגד מים.', { hold: 2 }],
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
    each(tiles, (o) => A.grow(o, tF + 3.2, tF + 5.8, 'x', 'io'));
    label('חול', V(-7, FY + SAND, 4.5), tF + 1.6, tF + 3.4);
    for (const p of world.systems.floorPipes) A.hide(p, tF + 2.5);
    label('מרצפות', V(-1.5, FY + SAND, -1.2), tF + 4.4, T.floor.end - 0.3);
    const FL = SAND + TILE;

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
    add(cb.mesh(ceramic), tWt + 0.6, 'grow');
    label('קרמיקה', V(-4.0, FY + HC, -3.32), tWt + 1.6, T.wet.end - 0.3);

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
    cam.to(tF + 2.4, T.floor.end - 0.3, { az: 8, el: 58, d: 38, at: [0, FY + 0.5, 0.6] }, 'lin');
    cam.to(tWt, tWt + 2.0, { az: 8, el: 50, d: 12, at: [-4.0, FY + 0.9, -2.5] });
    cam.to(tWt + 2.2, T.wet.end - 0.3, { az: 14, el: 48, d: 12, at: [-4.0, FY + 0.9, -2.5] }, 'lin');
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
