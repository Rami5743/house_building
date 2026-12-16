// The film: the scene, the clock and the chapters, as one object that can
// draw any moment t.

import * as THREE from './vendor/three.module.js';
import { Anim } from './engine/anim.js';
import { Rig } from './engine/camera.js';
import { layout } from './engine/timing.js';
import { mats } from './world/mats.js';
import { buildEnv } from './world/env.js';
import { buildSite } from './world/site.js';
import { CHAPTERS } from './chapters/index.js';

export class Film {
  constructor(canvas, { shadows = 4096 } = {}) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 1600);
    this.A = new Anim();
    this.rig = new Rig(this.camera, this.A);
    this.labels = [];
    this.M = mats();

    const env = buildEnv(this.scene, renderer);
    env.sun.shadow.mapSize.set(shadows, shadows);
    const site = buildSite(this.scene);
    this.world = { env, site };

    const plan = layout(CHAPTERS);
    this.chapters = plan.chapters;
    this.cues = plan.cues;
    this.total = plan.total;

    for (const ch of this.chapters) {
      ch.build({
        THREE,
        scene: this.scene,
        A: this.A,
        M: this.M,
        T: ch.T,
        t0: ch.t0,
        t1: ch.t1,
        cam: this.rig,
        world: this.world,
        label: (text, pos, t0, t1, opts = {}) => this.labels.push({ text, pos, t0, t1, ...opts }),
      });
    }
    this.t = 0;
  }

  resize(w, h, dpr) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
  }

  /** Draw the film at time t. */
  draw(t) {
    this.t = t;
    this.A.update(t);
    this.rig.apply(this.aspect || 16 / 9);
    this.renderer.render(this.scene, this.camera);
  }

  chapterAt(t) {
    let c = this.chapters[0];
    for (const ch of this.chapters) if (t >= ch.t0) c = ch;
    return c;
  }

  cueAt(t) {
    // the cues are in order and do not overlap
    let lo = 0;
    let hi = this.cues.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const c = this.cues[mid];
      if (t < c.t0) hi = mid - 1;
      else if (t >= c.t1) lo = mid + 1;
      else return c;
    }
    return null;
  }
}
