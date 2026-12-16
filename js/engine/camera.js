// The camera, as animated shots.
//
// A shot is { az, el, d, at: [x, y, z], fov }: the camera looks at `at` from
// distance d, from azimuth az (degrees, 0 is straight in front of the lot,
// positive towards +x) and elevation el (degrees above the horizon). fov is
// the vertical field of view at 16:9; narrower screens widen it.

import * as THREE from '../vendor/three.module.js';

const DESIGN = 16 / 9;
const KEYS = ['az', 'el', 'd', 'x', 'y', 'z', 'fov'];

export class Rig {
  constructor(camera, anim) {
    this.camera = camera;
    this.A = anim;
    this.s = { az: 32, el: 28, d: 80, x: 2, y: 4, z: 0, fov: 30 };
    this._at = new THREE.Vector3();
  }

  _vals(shot) {
    const v = { ...shot };
    if (shot.at) [v.x, v.y, v.z] = shot.at;
    return v;
  }

  /** Jump to a shot at time t. */
  cut(t, shot) {
    const v = this._vals(shot);
    for (const k of KEYS) if (v[k] !== undefined) this.A.set(this.s, k, t, v[k]);
  }

  /** Move to a shot between t0 and t1. */
  to(t0, t1, shot, ease = 'io') {
    const v = this._vals(shot);
    for (const k of KEYS) if (v[k] !== undefined) this.A.tween(this.s, k, t0, t1, v[k], ease);
  }

  apply(aspect) {
    const s = this.s;
    const cam = this.camera;
    let fov = s.fov;
    let d = s.d;
    if (aspect < DESIGN) {
      // a narrower screen: widen the view and step back a little, to keep most of the width
      const k = Math.min(DESIGN / aspect, 3.4);
      fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * Math.pow(k, 0.5)));
      d *= Math.pow(k, 0.32);
    }
    const az = THREE.MathUtils.degToRad(s.az);
    const el = THREE.MathUtils.degToRad(s.el);
    const c = Math.cos(el);
    cam.position.set(s.x + d * c * Math.sin(az), s.y + d * Math.sin(el), s.z + d * c * Math.cos(az));
    cam.lookAt(this._at.set(s.x, s.y, s.z));
    if (cam.fov !== fov || cam.aspect !== aspect) {
      cam.fov = fov;
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
  }
}
