// Chapter 9 — the frame rises: four more storeys repeat the same cycle,
// the props move up behind them, then the roof with its parapet and the
// small room over the core, and a flag on top.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, merged } from '../world/geo.js';
import { makeTower } from '../world/tower.js';
import { blockBatch, blockWalls, blockBoxes } from '../world/plan.js';
import { scaffold } from '../world/scaffold.js';
import { B, floorY, COLUMNS, CORE, ROOF } from '../world/spec.js';
import {
  CLEAR, wallConcrete, columnConcrete, columnCage, wallRebar, wallForms, columnForms, formGroup, wallBoxes,
  slabDeck, slabEdges, slabMesh, slabConcrete, stairConcrete, stairForms, starterBars, bulkheadWalls,
} from '../world/structure.js';

const beats = [
  ['again', 'מכאן הכול חוזר על עצמו: עמודים וקירות, במה, פלדה ויציקה.', { hold: 1 }],
  ['up', 'קומה אחרי קומה, בערך שבועיים עד שלושה לכל אחת.', { hold: 5 }],
  ['follow', 'הבנאים לא מחכים שהשלד ייגמר.', { hold: 1 }],
  ['follow1', 'כמה קומות מתחת כבר בונים קירות מ*בלוקים*: לבני בטון חלולות.', { hold: 1.5 }],
  ['follow2', 'סביב הקירות עולה *פיגום*, כדי שיהיה אפשר לעבוד עליהם גם מבחוץ.', { hold: 2.5 }],
  ['props', 'התמיכות נשארות מתחת לתקרה חדשה כמה שבועות, ואז עוברות לקומה שמעל.', { hold: 3 }],
  ['roof', 'התקרה האחרונה היא הגג.', { hold: 1.6 }],
  ['parapet', 'סביבו יוצקים *מעקה*: קיר נמוך ששומר על מי שעולה לגג.', { hold: 1 }],
  ['bulk', 'מעל חדר המדרגות ופיר המעלית בונים חדר קטן, ובו הדלת אל הגג.', { hold: 2 }],
  ['flag', 'השלד גמור. לפי המסורת, תולים דגל בראש הבניין.', { hold: 2 }],
  ['bare', 'השלד גמור. הקירות והפיגום עוד צריכים להגיע עד הגג.', { hold: 3.5 }],
];

const GROUPS = ['mamadW', 'core', 'mamadE'];

export default {
  id: 'rise',
  number: 9,
  title: 'השלד עולה',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'rise';
    scene.add(g);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const crane = world.crane;
    const { go } = crane;
    const tA = T.again.t0;
    const TOPK = B.floors - 1; // the last storey
    const ROOFY = floorY(B.floors);

    // ---- what a storey is made of, built once and cloned ------------------------------------------
    const cast = (b, mat, opts) => b.mesh(mat, opts);
    const proto = {};
    {
      const cages = new BoxBatch();
      for (const c of COLUMNS) columnCage(c, cages);
      proto.rebar = new THREE.Group();
      proto.rebar.add(cast(cages, M.rebar, { cast: false }), ...GROUPS.map((n) => cast(wallRebar(n), M.rebar, { cast: false })));
      proto.forms = new THREE.Group();
      proto.forms.add(formGroup(columnForms(), M), ...GROUPS.map((n) => formGroup(wallForms(n), M)));
      const fr = new THREE.Group();
      fr.add(cast(columnConcrete(), M.concrete), ...GROUPS.map((n) => cast(wallConcrete(n), M.concrete)));
      proto.frame = merged(fr);
      const deck = (balconies) => {
        const d = slabDeck({ balconies });
        const sf = stairForms();
        const grp = new THREE.Group();
        const props = new THREE.Group();
        props.add(cast(d.steel, M.galv), cast(sf.steel, M.galv));
        const wood = new THREE.Group();
        wood.add(cast(d.timber, M.wood), cast(sf.face, M.formFace));
        grp.add(props, wood, cast(d.face, M.plywood));
        return grp;
      };
      proto.deck = [deck(true), deck(false)];
      const steel = (balconies) => {
        const grp = new THREE.Group();
        grp.add(cast(slabEdges(balconies), M.formFace), cast(slabMesh(CLEAR + 0.03, { balconies }), M.rebar, { cast: false }), cast(slabMesh(B.H - 0.07, { balconies }), M.rebar, { cast: false }));
        return grp;
      };
      proto.steel = [steel(true), steel(false)];
      const NP = 4;
      const PW = (B.x1 - B.x0) / NP;
      const pours = (balconies) => Array.from({ length: NP }, (_, i) => cast(slabConcrete({ y0: 0, balconies, xa: i === 0 ? -Infinity : B.x0 + i * PW, xb: i === NP - 1 ? Infinity : B.x0 + (i + 1) * PW }), M.concrete, { cast: false }));
      proto.pours = [pours(true), pours(false)];
      proto.slab = [cast(slabConcrete(), M.concrete), cast(slabConcrete({ balconies: false }), M.concrete)];
      proto.stairs = merged(stairConcrete(M.concrete));
      proto.starters = cast(starterBars(), M.rebar, { cast: false });
    }
    const tower = makeTower(scene);
    world.tower = tower;
    const place = (o, y, parent = g) => {
      const c = o.clone();
      c.position.y = y;
      c.visible = false;
      parent.add(c);
      return c;
    };

    // ---- the block walls and the scaffold: they follow the frame, a few storeys below it -------------
    const outer = [];
    const inner = [];
    for (let k = 0; k < B.floors; k++) {
      const o = blockBatch(k, ['ext', 'party']).mesh(M.block);
      const q = blockBatch(k, ['int']).mesh(M.block);
      for (const m of [o, q]) {
        m.position.y = floorY(k);
        m.visible = false;
        tower.body[k].add(m);
      }
      outer.push(o);
      inner.push(q);
    }
    world.blocks = { outer, inner };
    /**
     * Between t0 and t1 the partitions of storey k stand only up to h: the part above is lifted away,
     * for a view of what is done on the floor of a small room.
     */
    world.blocks.cut = (k, t0, t1, h = 0.6) => {
      const lo = new BoxBatch();
      const hi = new BoxBatch();
      for (const w of blockWalls(k)) {
        if (w.kind !== 'int') continue;
        for (const [x0, y0, z0, x1, y1, z1] of blockBoxes(w)) {
          if (y0 < h) lo.span(x0, y0, z0, x1, Math.min(y1, h), z1);
          if (y1 > h) hi.span(x0, Math.max(y0, h), z0, x1, y1, z1);
        }
      }
      const low = lo.mesh(M.block);
      const high = hi.mesh(M.block);
      for (const m of [low, high]) {
        m.position.y = floorY(k);
        m.visible = false;
        tower.body[k].add(m);
      }
      A.hide(inner[k], t0);
      A.show(low, t0);
      A.show(high, t0);
      A.lift(high, t0, t0 + 1.0, 5, 'in');
      A.drop(high, t1 - 1.0, t1, 5, 'out3');
      A.hide(low, t1);
      A.hide(high, t1);
      A.show(inner[k], t1);
    };
    const sc = scaffold(M);
    scene.add(sc.g);
    world.scaffold = sc;
    let scUp = 0; // the levels of the scaffold that stand
    /** The outer walls of storey m go up between t0 and t1, and the scaffold up to its ceiling. */
    const close = (m, t0, t1) => {
      A.grow(outer[m], t0, t1, 'y', 'lin');
      const todo = [];
      while (scUp < sc.levels.length && sc.levels[scUp].y < floorY(m + 1) - 0.5) todo.push(sc.levels[scUp++]);
      todo.forEach((L, i) => {
        const a = t0 + ((t1 - t0) * i) / todo.length;
        const b = t0 + ((t1 - t0) * (i + 1)) / todo.length;
        A.grow(L.steel, a, a + (b - a) * 0.7);
        // the walkway on top of these frames (it is drawn with the level above): the top of
        // the scaffold always has planks to stand on
        const deck = sc.levels[sc.levels.indexOf(L) + 1];
        if (deck) A.drop(deck.planks, a + (b - a) * 0.5, b, 0.5);
      });
    };

    // ---- the pump and a mixer stay for all the pours ------------------------------------------------
    const pump = world.pump;
    const { at: PUMP, inPath, mixer: stand } = world.pumpStand;
    const tIn = tA - 3.0;
    world.gate.open(tIn - 0.4);
    A.show(pump.g, tIn);
    pump.place(tIn - 0.01, 60, 18.6, 180);
    pump.drive(tIn, tIn + 4.6, inPath, { ease: 'io' });
    A.tween(pump.state, 'legs', tIn + 4.7, tIn + 5.6, 1);
    A.tween(pump.boom, 'on', tIn + 5.6, tIn + 8.4, 1);
    const mx = world.mixers[0];
    const ma = tA - 1.2;
    A.show(mx.g, ma);
    mx.place(ma - 0.01, 60, 18.6, 180);
    mx.drive(ma, ma + 2.0, [[60, 18.6], [30, 18.6], [9, 18.5]], { ease: 'out' });
    mx.drive(ma + 2.1, ma + 5.0, [[9, 18.5], [13.5, 17.9], [17.3, 15.6], [18.7, 12], stand], { reverse: true });
    A.tween(mx.state, 'chute', ma + 5.0, ma + 5.6, 1);
    world.gate.close(ma + 4);
    const hose = { x: 6, y: floorY(1) + 2.5, z: -2 };

    // ---- the crane goes to and fro with steel ----------------------------------------------------------
    const load = new THREE.Group();
    {
      const bb = new BoxBatch();
      for (let k = 0; k < 4; k++) {
        for (let x = -2.5; x <= 2.51; x += 0.25) bb.add(x, 0.03 + k * 0.06, 0, 0.018, 0.018, 2.2);
        for (let z = -1.1; z <= 1.11; z += 0.275) bb.add(0, 0.048 + k * 0.06, z, 5.0, 0.018, 0.018);
      }
      load.add(bb.mesh(M.rebar));
    }
    load.visible = false;
    g.add(load);
    const DY = 0.28 + 1.6;
    const YARD = { x: 19.2, z: 7.2 };
    A.each(() => {
      if (load.visible) load.position.set(crane.hook.x, crane.hook.y - DY, crane.hook.z);
    });

    // ---- four storeys --------------------------------------------------------------------------------
    const tS0 = tA + 1.2;
    const tRoof = T.roof.t0 + 2.4; // the roof slab is cast by then
    const c = (tRoof - tS0) / 4;
    const decks = [null]; // the deck under the slab over storey k
    const strip = (objs, t0, t1) => {
      for (const o of objs) A.shrink(o, t0, t1);
    };
    go(tS0 - 2.6, tS0 - 0.9, { x: YARD.x, z: YARD.z }, 10);
    go(tS0 - 0.9, tS0 - 0.1, null, DY + 0.1);
    for (let k = 1; k <= TOPK; k++) {
      const y = floorY(k);
      const ta = tS0 + (k - 1) * c;
      const f = (u) => ta + u * c;
      const top = k === TOPK ? 1 : 0; // the roof has no balconies
      const rebar = place(proto.rebar, y);
      const forms = place(proto.forms, y);
      const frame = place(proto.frame, y, tower.body[k]);
      const deck = place(proto.deck[top], y);
      const steel = place(proto.steel[top], y);
      const slab = place(proto.slab[top], y, tower.upper[k]);
      const stairs = place(proto.stairs, y, tower.body[k]);
      A.drop(rebar, f(0.0), f(0.1), 3);
      A.grow(forms, f(0.12), f(0.22), 'y');
      A.show(frame, f(0.26));
      A.shrink(forms, f(0.32), f(0.42), 'y');
      const [props, wood, face] = deck.children;
      for (const o of [props, wood, face]) o.visible = false;
      A.show(deck, f(0.4));
      A.grow(props, f(0.42), f(0.5));
      A.drop(wood, f(0.48), f(0.56), 1.4);
      A.drop(face, f(0.54), f(0.62), 1.4);
      A.drop(steel, f(0.63), f(0.72), 1.5);
      // the pour, from west to east
      const p0 = f(0.76);
      const p1 = f(0.96);
      const bands = proto.pours[top].map((p) => place(p, y + CLEAR));
      bands.forEach((m, i) => {
        const a = p0 + ((p1 - p0) * i) / bands.length;
        A.show(m, a);
        A.tween(m.scale, 'y', a, a + (p1 - p0) / bands.length, 1, 'lin', 0.04);
        A.hide(m, p1 + 0.02);
      });
      A.show(stairs, p0 + (p1 - p0) * 0.4);
      A.show(slab, p1 + 0.02);
      A.hide(rebar, p1 + 0.02);
      A.tween(steel.position, 'y', p1 + 0.1, p1 + 0.9, y + 1.6, 'in');
      A.hide(steel, p1 + 0.9);
      if (k < TOPK) {
        const st = place(proto.starters, y + B.H, tower.upper[k]);
        A.show(st, p1 + 0.02);
      }
      A.tween(pump.state, 'flow', p0 - 0.15, p0 + 0.1, 1);
      A.tween(pump.state, 'flow', p1 - 0.1, p1 + 0.15, 0);
      A.tween(mx.state, 'pour', p0 - 0.3, p0, 1);
      A.tween(mx.state, 'pour', p1, p1 + 0.3, 0);
      A.tween(hose, 'x', f(0.6), p0, B.x0 + 1, 'io');
      A.tween(hose, 'y', f(0.6), p0, y + B.H + 0.5, 'io');
      A.tween(hose, 'x', p0, p1, B.x1 - 1, 'lin');
      A.tween(hose, 'y', p1 + 0.1, p1 + 0.8, y + B.H + 2.6, 'io');
      A.tween(hose, 'x', p1 + 0.1, p1 + 0.8, 6, 'io');
      // the deck two storeys down comes out as this one goes in
      const old = k - 2;
      if (old === 0) strip([...world.storeys[0].deck, world.storeys[0].stairForm], f(0.38), f(0.5));
      else if (old > 0) strip([decks[old]], f(0.38), f(0.5));
      decks.push(deck);
      if (k >= 2) close(k - 2, f(0.55), f(0.97));
      label(`קומה ${k + 1}`, V(B.x0 - 0.4, y + 1.6, B.z1), f(0.05), f(0.98));
      // the crane: steel up to the storey, and back to the yard for more
      const up = y + 6;
      A.show(load, f(0.0) - 0.1);
      go(f(0.0), f(0.07), null, up + 3);
      go(f(0.07), f(0.3), { x: 3 - k, z: -2.5 }, up + 3);
      go(f(0.3), f(0.4), null, y + DY + 0.4);
      A.hide(load, f(0.4));
      go(f(0.44), f(0.52), null, up + 4);
      if (k < TOPK) {
        go(f(0.52), f(0.8), { x: YARD.x, z: YARD.z }, up + 4);
        go(f(0.8), f(0.97), null, DY + 0.1);
      } else {
        go(f(0.52), f(0.9), { slew: -Math.PI * 1.2, r: 20, dir: true }, ROOFY + 9);
      }
    }
    const tHose = tA - 3.0;
    A.each((t) => {
      if (t < tHose) return;
      const u = (hose.x - B.x0) / (B.x1 - B.x0);
      pump.boom.target.set(hose.x, hose.y, pump.state.flow > 0.5 ? 4.5 * Math.sin(u * Math.PI * 5) : -2);
    });

    // ---- the roof: a parapet, and the last decks come out --------------------------------------------
    const tR = T.roof.t0;
    const PH = ROOF.parapet;
    const PT = 0.2;
    const ring = (b, x0, z0, x1, z1, t, y0, y1) => {
      b.span(x0, y0, z0, x1, y1, z0 + t).span(x0, y0, z1 - t, x1, y1, z1);
      b.span(x0, y0, z0 + t, x0 + t, y1, z1 - t).span(x1 - t, y0, z0 + t, x1, y1, z1 - t);
      return b;
    };
    const parapet = ring(new BoxBatch(), B.x0, B.z0, B.x1, B.z1, PT, 0, PH).mesh(M.concrete);
    parapet.position.y = ROOFY;
    parapet.visible = false;
    tower.upper[TOPK].add(parapet);
    const pf = new BoxBatch();
    ring(pf, B.x0 - 0.022, B.z0 - 0.022, B.x1 + 0.022, B.z1 + 0.022, 0.022, -0.1, PH + 0.06);
    ring(pf, B.x0 + PT, B.z0 + PT, B.x1 - PT, B.z1 - PT, 0.022, 0, PH + 0.06);
    const pForm = pf.mesh(M.formFace);
    pForm.position.y = ROOFY;
    pForm.visible = false;
    g.add(pForm);
    const tPa = T.parapet.t0 + 0.2;
    A.drop(pForm, tPa, tPa + 0.9, 2);
    A.show(parapet, tPa + 2.2);
    A.lift(pForm, tPa + 3.0, tPa + 3.9, 2);
    label('גג', V(-5, ROOFY, -2), tRoof + 0.4, T.roof.end - 0.2);
    label('מעקה', V(-4, ROOFY + PH, B.z1), tPa + 3.6, T.parapet.end - 0.3);
    strip([decks[TOPK - 1]], tPa + 1.0, tPa + 2.0);
    close(TOPK - 1, T.bulk.t0 + 0.4, T.bulk.t0 + 3.6);
    world.scaffold.up = scUp; // the next chapter goes on from here

    // ---- the room on the roof ------------------------------------------------------------------------
    const tB = T.bulk.t0;
    const BHT = ROOF.bulkhead - 0.2; // its walls, under its own little roof
    const bw = new BoxBatch();
    const bfF = new BoxBatch();
    for (const w of bulkheadWalls()) {
      for (const [x0, y0, z0, x1, y1, z1] of wallBoxes(w, BHT)) bw.span(x0, y0, z0, x1, y1, z1);
      const [x0, x1, z0, z1] = w.r;
      const alongX = x1 - x0 > z1 - z0;
      for (const s of [-1, 1]) {
        if (alongX) bfF.span(x0, 0, (s < 0 ? z0 : z1) + s * 0.022, x1, BHT + 0.1, s < 0 ? z0 : z1);
        else bfF.span((s < 0 ? x0 : x1) + s * 0.022, 0, z0, s < 0 ? x0 : x1, BHT + 0.1, z1);
      }
    }
    bw.span(CORE.x0 - 0.15, BHT, CORE.z0 - 0.15, CORE.x1 + 0.15, ROOF.bulkhead, CORE.z1);
    const bulk = bw.mesh(M.concrete);
    const bForm = bfF.mesh(M.formFace);
    for (const o of [bulk, bForm]) {
      o.position.y = ROOFY;
      o.visible = false;
      tower.upper[TOPK].add(o);
    }
    A.drop(bForm, tB + 0.5, tB + 1.4, 3);
    A.show(bulk, tB + 2.6);
    A.lift(bForm, tB + 3.2, tB + 4.2, 3);
    label('הדלת אל הגג', V(-1.85, ROOFY + 2.1, CORE.z0), tB + 4.4, T.bulk.end - 0.3);
    // its door, standing open
    const door = new THREE.Group();
    door.add(mesh(new BoxBatch().add(-0.45, 1.02, 0, 0.9, 2.04, 0.04).build(), M.white));
    door.position.set(-1.4, ROOFY, CORE.z0 - 0.02);
    door.rotation.y = -1.15;
    door.visible = false;
    tower.upper[TOPK].add(door);
    A.pop(door, tB + 4.5, 0.4);
    strip([decks[TOPK]], tB + 1.0, tB + 2.2);
    // the pump and the mixer leave
    const tLv = tB + 0.3;
    A.tween(mx.state, 'chute', tLv, tLv + 0.6, 0);
    world.gate.open(tLv);
    mx.drive(tLv + 0.7, tLv + 4.0, [stand, [18.6, 11.5], [17.4, 14.6], [14.6, 17.6], [6, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(mx.g, tLv + 4.0);
    A.tween(pump.boom, 'on', tLv, tLv + 2.6, 0);
    A.tween(pump.state, 'legs', tLv + 2.6, tLv + 3.4, 0);
    pump.drive(tLv + 4.2, tLv + 7.6, [PUMP, [18.8, 7], [18.5, 13.5], [22.5, 17.4], [29, 18.7]], { reverse: true, ease: 'io' });
    pump.drive(tLv + 7.7, tLv + 10.6, [[29, 18.7], [10, 18.6], [-80, 18.6]], { ease: 'in' });
    A.hide(pump.g, tLv + 10.6);
    world.gate.close(tLv + 9.5);

    // ---- the flag ----------------------------------------------------------------------------------------
    const tF = T.flag.t0;
    const flag = new THREE.Group();
    const POLE = 3.2;
    flag.add(mesh(new BoxBatch().add(0, POLE / 2, 0, 0.05, POLE, 0.05).build(), M.galv));
    const cv = document.createElement('canvas');
    cv.width = 300;
    cv.height = 220;
    {
      const x = cv.getContext('2d');
      x.fillStyle = '#fbfbf8';
      x.fillRect(0, 0, 300, 220);
      x.fillStyle = '#1f4fb4';
      x.fillRect(0, 24, 300, 28);
      x.fillRect(0, 168, 300, 28);
      x.strokeStyle = '#1f4fb4';
      x.lineWidth = 7;
      for (const s of [1, -1]) {
        x.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * 2 * Math.PI) / 3 - (s * Math.PI) / 2;
          x[i ? 'lineTo' : 'moveTo'](150 + 38 * Math.cos(a), 110 + 38 * Math.sin(a));
        }
        x.closePath();
        x.stroke();
      }
    }
    const ft = new THREE.CanvasTexture(cv);
    ft.colorSpace = THREE.SRGBColorSpace;
    const FW = 1.5;
    const FH = 1.1;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH, 16, 1), new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.9 }));
    cloth.geometry.translate(FW / 2 + 0.03, 0, 0);
    cloth.position.y = POLE - FH / 2 - 0.05;
    cloth.castShadow = true;
    flag.add(cloth);
    flag.position.set(CORE.x0 + 0.6, ROOFY + ROOF.bulkhead, CORE.z1 - 0.7);
    flag.rotation.y = 0.25;
    flag.visible = false;
    tower.upper[TOPK].add(flag);
    A.grow(flag, tF + 0.6, tF + 1.5);
    const fp = cloth.geometry.attributes.position;
    A.each((t) => {
      if (!flag.visible) return;
      for (let i = 0; i < fp.count; i++) {
        const x = fp.getX(i);
        fp.setZ(i, Math.sin(x * 5 - t * 7) * 0.07 * (x / FW));
      }
      fp.needsUpdate = true;
    });
    go(tF - 2, tF + 2, { slew: -Math.PI * 0.5, r: 14, dir: true }, ROOFY + 9);

    world.frame = { parapet, bulk, flag, roofDoor: door };

    // ---- the camera ----------------------------------------------------------------------------------------
    cam.cut(tA - 0.3, { az: -26, el: 18, d: 64, at: [2, 5, 0], fov: 30 });
    cam.to(tA, T.up.end - 0.6, { az: 14, el: 14, d: 74, at: [2, 8.5, 0] }, 'lin');
    cam.cut(T.follow.t0 - 0.3, { az: -30, el: 8, d: 52, at: [-1, 4.5, 2], fov: 30 });
    cam.to(T.follow.t0, T.follow2.end - 0.6, { az: -14, el: 10, d: 56, at: [-1, 6, 2] }, 'lin');
    cam.cut(T.props.t0 - 0.3, { az: -38, el: 4, d: 46, at: [-1, 8, 2], fov: 30 });
    cam.to(T.props.t0, T.props.end - 0.6, { az: -30, el: 6, d: 48, at: [-1, 9.5, 2] }, 'lin');
    cam.cut(tR - 0.3, { az: 24, el: 26, d: 62, at: [1, 12.5, 0], fov: 30 });
    cam.to(tR, T.roof.end - 0.2, { az: 18, el: 34, d: 50, at: [0, 14.5, 0] });
    cam.to(T.parapet.t0, T.parapet.end - 0.6, { az: 6, el: 30, d: 40, at: [0, 15.4, 1] }, 'lin');
    cam.cut(tB - 0.3, { az: 150, el: 24, d: 28, at: [0, ROOFY + 1.2, 3.4], fov: 30 });
    cam.to(tB, T.bulk.end - 0.6, { az: 166, el: 15, d: 19, at: [-0.8, ROOFY + 1.3, 3.2] });
    cam.cut(tF - 0.3, { az: 30, el: 8, d: 30, at: [-1.5, ROOFY + 3.4, 5], fov: 30 });
    cam.to(tF, T.flag.end - 0.6, { az: 18, el: 10, d: 22, at: [-2, ROOFY + 4.2, 5.6] });
    cam.cut(T.bare.t0 - 0.3, { az: -44, el: 14, d: 84, at: [2, 8, 0], fov: 30 });
    cam.to(T.bare.t0, T.bare.end - 0.3, { az: -4, el: 16, d: 80, at: [2, 8, 0] }, 'lin');
  },
};
