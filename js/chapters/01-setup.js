// Chapter 1 — setting up the site: survey, fence, gate, office, sign,
// temporary power and water.

import * as THREE from '../vendor/three.module.js';
import { BoxBatch, mesh, rbox, cyl, stretchBox, group } from '../world/geo.js';
import { canvas, std } from '../world/mats.js';
import { LOT, GATE, STREET } from '../world/spec.js';
import { walker, tripod, stake } from '../world/people.js';
import { craneTruck, container } from '../world/vehicles.js';

const beats = [
  ['start', 'לפני שמתחילים לבנות, מכינים את המגרש לעבודה.', { hold: 0.4 }],
  ['surveyor', 'ראשון מגיע *המודד*. הוא מציב מכשיר מדידה מדויק,'],
  ['stakes', 'ומסמן ב*יתדות* את הפינות של המגרש.', { hold: 5.5 }],
  ['why', 'לפי הסימון הזה יקבעו אחר כך איפה בדיוק יעמוד הבניין.'],
  ['fence', 'אחר כך מקיפים את כל המגרש ב*גדר פח* גבוהה.', { hold: 3.2 }],
  ['fence2', 'הגדר מגינה על מי שעובר ברחוב, ולא נותנת להיכנס לאתר.'],
  ['gate', 'בחזית נשאר *שער* רחב, למשאיות ולכלים הכבדים.', { hold: 1.4 }],
  ['yard', 'ליד השער מפזרים *מצע*: שכבה של חצץ,'],
  ['yard2', 'שכלי רכב כבדים יכולים לנסוע עליה בלי לשקוע.'],
  ['office', 'משאית עם מנוף מביאה *מבנה יביל*: חדר מוכן.', { hold: 4.5 }],
  ['office2', 'זה המשרד של *מנהל העבודה*, האיש שאחראי על האתר.', { hold: 7.5 }],
  ['sign', 'על הגדר תולים שלט: מה בונים כאן, ומי אחראי לבנייה.', { hold: 0.8 }],
  ['power', 'האתר מקבל חשמל זמני, בכבל מעמוד החשמל שברחוב.'],
  ['water', 'המים מגיעים בצינור מתחת לאדמה, מצינור המים של הרחוב.', { hold: 1 }],
  ['water2', 'בלי מים אי אפשר לעבוד עם בטון, וגם לא לשטוף כלים.'],
  ['ready', 'האתר מוכן. אפשר להכניס את הכלים הכבדים.', { hold: 1.2 }],
];

const INSET = 0.35; // the fence stands this far inside the lot line
const FH = 2.0;

function signTexture() {
  const c = canvas(1024);
  c.height = 448;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 1024, 448);
  x.fillStyle = '#1f4f9c';
  x.fillRect(0, 0, 1024, 96);
  x.direction = 'rtl';
  x.textAlign = 'center';
  x.fillStyle = '#ffffff';
  x.font = '800 62px Rubik, Arial, sans-serif';
  x.fillText('אתר בנייה', 512, 70);
  x.fillStyle = '#15181c';
  x.font = '700 44px Rubik, Arial, sans-serif';
  x.fillText('בניין מגורים · 5 קומות · 10 דירות', 512, 160);
  x.textAlign = 'right';
  x.font = '500 30px Rubik, Arial, sans-serif';
  const rows = ['היזם', 'הקבלן המבצע', 'האדריכל', 'מהנדס השלד', 'מנהל העבודה'];
  rows.forEach((r, i) => {
    const y = 218 + i * 44;
    x.fillStyle = '#15181c';
    x.fillText(`${r}:`, 990, y);
    x.fillStyle = '#c9ccd1';
    x.fillRect(420, y - 20, 330, 20);
  });
  // safety signs: helmet required, danger
  x.fillStyle = '#1f6fd0';
  x.beginPath();
  x.arc(110, 250, 78, 0, 6.283);
  x.fill();
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(110, 262, 44, Math.PI, 0);
  x.fill();
  x.fillRect(56, 260, 112, 12);
  x.fillStyle = '#f6c915';
  x.beginPath();
  x.moveTo(280, 172);
  x.lineTo(366, 326);
  x.lineTo(194, 326);
  x.closePath();
  x.fill();
  x.strokeStyle = '#15181c';
  x.lineWidth = 8;
  x.stroke();
  x.fillStyle = '#15181c';
  x.font = '800 96px Rubik, Arial, sans-serif';
  x.textAlign = 'center';
  x.fillText('!', 280, 312);
  x.font = '700 28px Rubik, Arial, sans-serif';
  x.fillStyle = '#c8372d';
  x.fillText('הכניסה בקסדה בלבד · אין כניסה לזרים', 512, 430);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default {
  id: 'setup',
  number: 1,
  title: 'התארגנות באתר',
  beats,

  build({ scene, A, M, T, cam, world, label }) {
    const g = new THREE.Group();
    g.name = 'setup';
    scene.add(g);
    const fx0 = LOT.x0 + INSET;
    const fx1 = LOT.x1 - INSET;
    const fz0 = LOT.z0 + INSET;
    const fz1 = LOT.z1 - INSET;

    // ---- the survey -------------------------------------------------------------
    const station = tripod();
    station.position.set(9.5, 0.08, 10.6);
    g.add(station);
    const surveyor = walker(A, { vest: 'vestOrange', helmet: 'helmet' });
    g.add(surveyor.g);
    // two helpers carry prism poles to the corners
    const mkHelper = () => {
      const h = walker(A, { vest: 'vest', helmet: 'helmetYellow' });
      h.g.add(
        group([
          mesh(new BoxBatch().add(0.28, 1.0, -0.3, 0.035, 2.0, 0.035).build(), M.red),
          mesh(new BoxBatch().add(0.28, 2.05, -0.3, 0.12, 0.12, 0.05).build(), M.chrome),
        ]),
      );
      h.arms.R = 1.1;
      g.add(h.g);
      return h;
    };
    const helperA = mkHelper();
    const helperB = mkHelper();

    const tS = T.surveyor;
    const tK = T.stakes;
    const out = T.fence.t0 + 0.6;
    A.span(surveyor.g, tS.t0 - 0.4, out);
    A.span(helperA.g, tS.t0 + 0.4, out);
    A.span(helperB.g, tS.t0 + 0.4, out);
    surveyor.place(0, 27, 14.6, 180);
    surveyor.drive(tS.t0 - 0.4, tS.t0 + 2.6, [[27, 14.6], [19, 13.2], [12, 11.2], [10.3, 10.6]]);
    A.pop(station, tS.t0 + 2.5);
    A.hide(station, out);
    // corners: front right, back right, back left, front left
    const corners = [[fx1 - 0.5, fz1 - 0.5], [fx1 - 0.5, fz0 + 0.5], [fx0 + 0.5, fz0 + 0.5], [fx0 + 0.5, fz1 - 0.5]];
    const near = ([x, z]) => [x + (x > 0 ? -0.6 : 0.6), z + (z > 0 ? -0.5 : 0.5)];
    // when each corner gets its stake
    const when = [tK.t0 + 0.6, tK.t0 + 6.2, tK.t0 + 7.0, tK.t0 + 1.4];
    helperA.place(0, 29, 14.8, 180);
    helperA.drive(tS.t0 + 0.4, when[0], [[29, 14.8], [25.5, 13.8], near(corners[0])]);
    helperA.drive(when[0] + 0.8, when[1], [near(corners[0]), near(corners[1])]);
    helperA.drive(when[1] + 0.9, out, [near(corners[1]), [22, 0], [22.5, 11], [29, 14.8]]);
    helperB.place(0, -22, 14.8, 0);
    helperB.drive(tS.t0 + 0.4, when[3], [[-22, 14.8], [-17, 13.6], near(corners[3])]);
    helperB.drive(when[3] + 0.8, when[2], [near(corners[3]), near(corners[2])]);
    helperB.drive(when[2] + 0.9, out, [near(corners[2]), [-14.5, 0], [-15, 11], [-22, 14.8]]);
    surveyor.drive(T.why.t0 + 1.2, out, [[10.3, 10.6], [18, 13.2], [28, 14.8]]);

    // stakes, and the instrument's sight line to each
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3020 });
    const pingMat = new THREE.MeshBasicMaterial({ color: 0xffd21f });
    const eye = new THREE.Vector3(9.5, 1.58, 10.6);
    const stakes = [];
    [0, 3, 1, 2].forEach((i) => {
      const [x, z] = corners[i];
      const s = stake(1.3);
      s.position.set(x, 0.05, z);
      g.add(s);
      stakes.push(s);
      const t = when[i] + 0.15;
      A.pop(s, t);
      const to = new THREE.Vector3(x, 1.2, z);
      const beam = new BoxBatch().bar(eye.toArray(), to.toArray(), 0.07).mesh(beamMat, { cast: false, receive: false });
      const ring = mesh(new THREE.RingGeometry(0.9, 1.25, 28), pingMat, { pos: [x, 0.16, z], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
      g.add(ring);
      A.pop(ring, t, 0.4);
      A.unpop(ring, t + 3.0, 0.4);
      g.add(beam);
      A.span(beam, t - 0.25, t + 0.55);
      // the instrument turns to look at the corner
      A.tween(station.rotation, 'y', t - 0.7, t - 0.25, Math.atan2(-(z - eye.z), x - eye.x));
    });
    label('מודד', () => surveyor.g.position.clone().setY(1.9), tS.t0 + 1.0, tS.end);
    label('יתד סימון', new THREE.Vector3(corners[0][0], 0.8, corners[0][1]), when[0] + 0.3, when[0] + 4.5);
    // the stakes at the back stay until the ground is stripped; hide those that the fence covers
    world.stakes = stakes;

    // ---- the fence ----------------------------------------------------------------
    // one run after the other, starting at the gate and going round the lot
    const runs = [
      { a: [GATE.x0, fz1], b: [fx0, fz1] },
      { a: [fx0, fz1], b: [fx0, fz0] },
      { a: [fx0, fz0], b: [fx1, fz0] },
      { a: [fx1, fz0], b: [fx1, fz1] },
      { a: [fx1, fz1], b: [GATE.x1, fz1] },
    ];
    const total = runs.reduce((s, r) => s + Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), 0);
    const tF0 = T.fence.t0 + 0.3;
    const tF1 = T.fence.end - 0.3;
    let acc = 0;
    const fence = new THREE.Group();
    g.add(fence);
    const postGeo = new BoxBatch().add(0, (FH + 0.1) / 2, 0, 0.07, FH + 0.1, 0.07).build();
    for (const r of runs) {
      const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
      const t0 = tF0 + (acc / total) * (tF1 - tF0);
      const t1 = tF0 + ((acc + len) / total) * (tF1 - tF0);
      acc += len;
      const alongX = r.a[1] === r.b[1];
      const th = 0.05;
      // the sheet starts with no length at `a` and grows to `b`
      const sheet = alongX
        ? stretchBox(r.a[0], 0.05, r.a[1] - th / 2, r.a[0], FH, r.a[1] + th / 2, M.fence)
        : stretchBox(r.a[0] - th / 2, 0.05, r.a[1], r.a[0] + th / 2, FH, r.a[1], M.fence);
      const band = alongX
        ? stretchBox(r.a[0], FH - 0.32, r.a[1] - th / 2 - 0.006, r.a[0], FH + 0.02, r.a[1] + th / 2 + 0.006, M.fenceBlue)
        : stretchBox(r.a[0] - th / 2 - 0.006, FH - 0.32, r.a[1], r.a[0] + th / 2 + 0.006, FH + 0.02, r.a[1], M.fenceBlue);
      r.alongX = alongX;
      r.boxes = [sheet, band];
      r.posts = [];
      for (const box of [sheet, band]) {
        fence.add(box);
        A.show(box, t0);
        const to = alongX ? (r.b[0] < r.a[0] ? { x0: r.b[0] } : { x1: r.b[0] }) : r.b[1] < r.a[1] ? { z0: r.b[1] } : { z1: r.b[1] };
        A.stretch(box, t0, t1, to, 'lin');
      }
      // posts every two metres, each standing up just before the sheet reaches it
      const n = Math.round(len / 2);
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const px = r.a[0] + (r.b[0] - r.a[0]) * f;
        const pz = r.a[1] + (r.b[1] - r.a[1]) * f;
        const off = 0.07;
        const post = mesh(postGeo, M.galv);
        // posts stand on the inner side of the sheet
        post.position.set(px + (alongX ? 0 : px > 0 ? -off : off), 0, pz + (alongX ? (pz > 0 ? -off : off) : 0));
        fence.add(post);
        r.posts.push([post, f]);
        const tp = t0 + f * (t1 - t0);
        A.grow(post, tp - 0.25, tp + 0.05);
      }
    }
    world.fence = fence;
    world.fenceRuns = runs; // chapter 14 takes them down again

    // ---- the gate -----------------------------------------------------------------
    const leaf = () => {
      const b = new BoxBatch();
      b.add(1.5, 1.0, 0, 3.0, 0.08, 0.08);
      b.add(1.5, 0.12, 0, 3.0, 0.08, 0.08);
      b.add(1.5, FH - 0.04, 0, 3.0, 0.08, 0.08);
      b.add(0.04, 1.0, 0, 0.08, FH, 0.08);
      b.add(2.96, 1.0, 0, 0.08, FH, 0.08);
      b.bar([0.04, 0.12, 0], [2.96, FH - 0.04, 0], 0.05);
      const leafG = group([b.mesh(M.galv), mesh(new BoxBatch().add(1.5, 1.04, 0.03, 2.9, FH - 0.2, 0.03).build(), M.fenceBlue)]);
      return leafG;
    };
    // a sliding gate: each leaf runs along the outside of the fence, so that an open leaf is in
    // nobody's way, neither in the yard nor in the opening
    const GZ = fz1 + 0.13;
    const gateL = leaf();
    gateL.position.set(GATE.x0, 0, GZ);
    const gateR = leaf();
    gateR.position.set(GATE.x1, 0, GZ);
    gateR.rotation.y = Math.PI;
    const gp = new BoxBatch();
    gp.add(GATE.x0, 1.15, fz1, 0.14, 2.3, 0.14);
    gp.add(GATE.x1, 1.15, fz1, 0.14, 2.3, 0.14);
    const gatePosts = gp.mesh(M.steelDark);
    g.add(gateL, gateR, gatePosts);
    const tG = T.gate.t0 + 0.3;
    A.grow(gatePosts, tG, tG + 0.5);
    A.drop(gateL, tG + 0.4, tG + 1.1, 2.6);
    A.drop(gateR, tG + 0.6, tG + 1.3, 2.6);
    // open and close: world.gate.open(t0, t1) / close(t0, t1)
    world.gate = {
      parts: [gateL, gateR, gatePosts],
      open(t0, t1 = t0 + 1.2) {
        A.tween(gateL.position, 'x', t0, t1, GATE.x0 - 3.0);
        A.tween(gateR.position, 'x', t0, t1, GATE.x1 + 3.0);
      },
      close(t0, t1 = t0 + 1.2) {
        A.tween(gateL.position, 'x', t0, t1, GATE.x0);
        A.tween(gateR.position, 'x', t0, t1, GATE.x1);
      },
    };
    world.gate.open(T.gate.t0 + 2.4, T.gate.t0 + 3.8);
    label('שער', new THREE.Vector3((GATE.x0 + GATE.x1) / 2, 2.3, fz1), T.gate.t0 + 1.4, T.gate.end);

    // ---- the gravel yard beside the gate ---------------------------------------------
    {
      const { vegEast, yard } = world.site;
      const t0 = T.yard.t0 + 0.3;
      const t1 = T.yard2.t1;
      A.show(yard, t0);
      A.stretch(yard, t0, t1, { z0: LOT.z0 }, 'lin');
      A.stretch(vegEast, t0, t1, { z1: LOT.z0 }, 'lin');
      A.hide(vegEast, t1);
      label('מצע', new THREE.Vector3(19.5, 0.3, 6), T.yard.t0 + 1.6, T.yard2.end);
    }

    // ---- the office arrives on a crane truck ----------------------------------------
    const truck = craneTruck(A, { paint: 'white' });
    g.add(truck.g, truck.world);
    const office = container();
    office.scale.x = 5 / 6; // a five-metre unit
    g.add(office);
    const tO = T.office;
    const park = [17.5, 7.6];
    A.show(truck.g, tO.t0 - 0.8);
    truck.place(0, 75, 18.6, 180);
    truck.drive(tO.t0 - 0.8, tO.t0 + 4.2, [[75, 18.6], [40, 18.6], [26, 18.4], [19.6, 16.6], [17.6, 12.5], [park[0], park[1]]], { ease: 'out' });
    // the container rides on the deck until the crane takes it
    const deck = new THREE.Vector3(-1.55, 1.27, 0);
    const dest = new THREE.Vector3(21.85, 0.16, 3.2);
    const liftT = tO.t0 + 5.4;
    const pos = { x: 0, y: 0, z: 0, k: 0 }; // k: 0 on the truck, 1 flying or set down
    A.set(pos, 'k', liftT, 1);
    const onDeck = new THREE.Vector3(park[0], deck.y, park[1] - deck.x);
    A.set(pos, 'x', liftT, onDeck.x);
    A.set(pos, 'y', liftT, onDeck.y);
    A.set(pos, 'z', liftT, onDeck.z);
    A.tween(pos, 'y', liftT, liftT + 1.3, 2.5, 'io');
    A.tween(pos, 'x', liftT + 1.0, liftT + 3.6, dest.x, 'io');
    A.tween(pos, 'z', liftT + 1.0, liftT + 3.6, dest.z, 'io');
    A.tween(pos, 'y', liftT + 3.3, liftT + 4.9, dest.y, 'io');
    A.show(office, tO.t0 - 0.8);
    office.rotation.y = -Math.PI / 2;
    const v = new THREE.Vector3();
    A.each(() => {
      if (pos.k < 0.5) {
        truck.g.updateMatrixWorld(true);
        v.copy(deck);
        truck.g.localToWorld(v);
        office.position.copy(v);
        office.rotation.y = truck.g.rotation.y + Math.PI;
      } else {
        office.position.set(pos.x, pos.y, pos.z);
        office.rotation.y = -Math.PI / 2;
      }
      truck.crane.target.set(office.position.x, office.position.y + 2.6, office.position.z);
    });
    A.tween(truck.crane, 'legs', tO.t0 + 4.2, tO.t0 + 5.0, 1);
    A.tween(truck.crane, 'on', tO.t0 + 4.4, liftT, 1);
    A.tween(truck.crane, 'on', liftT + 5.1, liftT + 6.3, 0);
    A.tween(truck.crane, 'legs', liftT + 6.0, liftT + 6.8, 0);
    // blocks under the office, and a booth beside it
    const feet = new BoxBatch();
    for (const dz of [-2.1, 0, 2.1]) for (const dx of [-0.95, 0.95]) feet.add(dest.x + dx, 0.08, dest.z + dz, 0.4, 0.16, 0.4);
    const feetM = feet.mesh(M.block);
    g.add(feetM);
    A.pop(feetM, liftT + 0.6);
    const booth = group([
      rbox(1.15, 2.2, 1.15, 0.06, M.blue, { pos: [0, 1.1, 0] }),
      rbox(1.25, 0.14, 1.25, 0.04, M.white, { pos: [0, 2.25, 0] }),
      mesh(new BoxBatch().add(-0.58, 1.05, 0, 0.03, 1.8, 0.8).build(), M.white),
    ]);
    booth.position.set(22.3, 0, 8.1);
    g.add(booth);
    A.pop(booth, T.office2.t0 + 2.2);
    // the truck backs out to the street and drives off
    const leave = liftT + 6.6;
    truck.drive(leave, leave + 3.4, [[park[0], park[1]], [17.6, 12.5], [19.6, 16.6], [27, 18.6]], { reverse: true });
    truck.drive(leave + 3.6, leave + 7.0, [[27, 18.6], [0, 18.6], [-70, 18.6]], { ease: 'in' });
    A.hide(truck.g, leave + 7.0);
    world.gate.close(leave + 3.9);
    label('מבנה יביל', () => office.position.clone().setY(office.position.y + 2.8), liftT + 0.2, T.office2.t0 + 0.3);
    label('משרד מנהל העבודה', new THREE.Vector3(dest.x, 2.9, dest.z), T.office2.t0 + 0.4, T.office2.end - 1.5);
    world.office = office;
    world.officeDest = dest;
    world.officeFeet = feetM;

    // ---- the sign -------------------------------------------------------------------
    const sign = group([
      mesh(new THREE.PlaneGeometry(3.4, 1.49), std({ map: signTexture(), roughness: 0.6 }), { pos: [0, 0, 0.035], cast: false }),
      mesh(new BoxBatch().add(0, 0, 0, 3.5, 1.59, 0.05).build(), M.galv),
    ]);
    sign.position.set(9.5, 1.15, fz1 + 0.06);
    g.add(sign);
    world.sign = sign;
    A.drop(sign, T.sign.t0 + 0.2, T.sign.t0 + 0.9, 1.8, 'bounce');

    // ---- temporary power and water ------------------------------------------------------
    const power = group([
      mesh(new BoxBatch().add(0, 0.6, 0.12, 0.06, 1.2, 0.06).add(0, 0.6, -0.12, 0.06, 1.2, 0.06).build(), M.galv),
      rbox(0.28, 0.9, 0.7, 0.03, M.grey, { pos: [0, 1.45, 0] }),
      mesh(new BoxBatch().add(-0.15, 1.6, 0, 0.02, 0.3, 0.24).build(), M.yellow),
      mesh(new BoxBatch().add(0.0, 1.93, 0, 0.36, 0.05, 0.8).build(), M.greyDark),
    ]);
    power.position.set(22.9, 0, 10.4);
    g.add(power);
    A.pop(power, T.power.t0 + 0.4);
    // its cable comes over the fence from the street pole
    const cable = new BoxBatch();
    const pts = [[22.9, 1.9, 10.4], [23.1, 2.6, 12.6], [26.0, 5.2, 20.0], [30, 7.0, 25.4]];
    for (let i = 0; i < pts.length - 1; i++) cable.bar(pts[i], pts[i + 1], 0.04);
    const cableM = cable.mesh(M.black, { cast: false });
    g.add(cableM);
    A.show(cableM, T.power.t0 + 0.9);
    label('לוח חשמל זמני', new THREE.Vector3(22.9, 2.0, 10.4), T.power.t0 + 0.6, T.power.end);

    const tap = group([
      cyl(0.03, 1.0, M.blue, { seg: 8, pos: [0, 0.5, 0] }),
      cyl(0.022, 0.22, M.chrome, { seg: 8, axis: 'x', pos: [0.1, 0.92, 0] }),
      mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), M.green, { pos: [0.5, 0.05, 0.2], rot: [Math.PI / 2, 0, 0] }),
      mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 24), M.green, { pos: [0.5, 0.11, 0.2], rot: [Math.PI / 2, 0, 0] }),
    ]);
    tap.position.set(21.4, 0, 11.9);
    g.add(tap);
    // the pipe that feeds it, seen through the ground: from the main under the street, under
    // the sidewalk and the fence, and up to the tap
    const tW = T.water.t0;
    const wEnd = T.water2.end - 0.2;
    const wMat = new THREE.MeshBasicMaterial({ color: 0x3d8bff, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    const WY = -0.9;
    const MZ = STREET.road0 + 1.3;
    const pipe = (geo, pos) => {
      const m = new THREE.Mesh(geo, wMat);
      m.position.set(...pos);
      m.renderOrder = 30;
      m.visible = false;
      g.add(m);
      return m;
    };
    const main = pipe(new THREE.CylinderGeometry(0.16, 0.16, 60, 12).rotateZ(Math.PI / 2), [21.4, WY, MZ]);
    const branch = pipe(new THREE.CylinderGeometry(0.07, 0.07, MZ - 11.9, 10).rotateX(Math.PI / 2).translate(0, 0, -(MZ - 11.9) / 2), [21.4, WY, MZ]);
    const riser = pipe(new THREE.CylinderGeometry(0.07, 0.07, -WY, 10).translate(0, -WY / 2, 0), [21.4, WY, 11.9]);
    A.span(main, tW + 0.1, wEnd);
    A.tween(wMat, 'opacity', tW + 0.1, tW + 0.7, 0.95);
    A.grow(branch, tW + 0.9, tW + 2.3, 'z', 'io');
    A.grow(riser, tW + 2.3, tW + 2.7, 'y', 'lin');
    A.tween(wMat, 'opacity', wEnd - 0.6, wEnd, 0);
    A.hide(branch, wEnd);
    A.hide(riser, wEnd);
    A.pop(tap, tW + 2.7);
    label('צינור המים של הרחוב', new THREE.Vector3(17.4, 0.1, MZ), tW + 0.7, wEnd - 0.5);
    label('נקודת מים', new THREE.Vector3(21.4, 1.1, 11.9), tW + 3.0, wEnd - 0.5);

    // ---- the camera --------------------------------------------------------------------
    const wide = { az: 32, el: 28, d: 84, at: [3, 3, 0], fov: 30 };
    cam.cut(T.start.t0 - 0.8, wide);
    cam.to(tS.t0 - 0.6, tS.t0 + 2.2, { az: 14, el: 14, d: 17, at: [11.2, 1.1, 10.6] });
    cam.to(tK.t0 - 0.2, tK.t0 + 2.6, { az: 24, el: 48, d: 72, at: [4, 0, 0.5] });
    cam.to(T.why.t0, T.why.end, { az: 34, el: 34, d: 86, at: [4, 1, 0] });
    cam.to(T.fence.t0, T.fence2.end - 0.3, { az: 52, el: 30, d: 82, at: [4, 1, 0] }, 'lin');
    cam.to(T.gate.t0 - 0.2, T.gate.t0 + 1.6, { az: 16, el: 14, d: 34, at: [16.5, 1.4, 11] });
    cam.to(T.yard.t0 - 0.2, T.yard.t0 + 2.2, { az: 40, el: 30, d: 52, at: [17, 0.5, 2] });
    cam.to(tO.t0 - 0.3, tO.t0 + 3.5, { az: 30, el: 22, d: 46, at: [19, 2, 9] });
    cam.to(liftT - 0.6, liftT + 2.2, { az: 26, el: 22, d: 36, at: [19.5, 2.4, 6] });
    cam.to(T.sign.t0 - 0.5, T.sign.t0 + 1.2, { az: 6, el: 7, d: 15, at: [9.9, 1.4, 12.8] });
    cam.to(T.power.t0 - 0.4, T.power.t0 + 1.3, { az: -24, el: 20, d: 17, at: [22.2, 1.2, 10.9] });
    cam.to(T.water.t0 - 0.2, T.water.t0 + 1.4, { az: -22, el: 32, d: 21, at: [20.4, 0.2, 15.2] });
    cam.to(T.ready.t0 - 0.4, T.ready.end + 0.6, wide);
  },
};
