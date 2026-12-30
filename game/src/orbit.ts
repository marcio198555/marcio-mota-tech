// 5.0: a camera that goes around a place: turn, tilt and distance follow the fingers and glide to where they should be.
// No drawing here: it also answers where a point is on the screen, and what lies under a finger.

import type { Camera, V3 } from './toy3d';

export interface View {
  x: number;
  y: number;
  z: number;
  /** Turn around the place (radians, 0 = from the player's side), height above the horizon (radians), distance. */
  yaw: number;
  pitch: number;
  far: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Orbit implements View {
  x = 0;
  y = -1;
  z = 0;
  yaw = 0;
  pitch = 0.45;
  far = 36;
  /** Where it glides to. */
  readonly goal: View = { x: 0, y: -1, z: 0, yaw: 0, pitch: 0.45, far: 36 };
  /** Focal length in heights of the picture. */
  focal = 0.78;
  /** Size of the picture in pixels of the page. */
  w = 390;
  h = 844;
  /** The place stands so much higher on the screen than its middle (halves of the height). */
  lift = 0;
  /** How fast it glides (per second). */
  rate = 7;
  /** Turning on after a swipe (radians per second). */
  spin = 0;

  set(v: Partial<View>): void {
    Object.assign(this.goal, v);
    Object.assign(this, v);
  }

  /** `dt` seconds later. */
  step(dt: number): void {
    const g = this.goal;
    if (this.spin) {
      g.yaw += this.spin * dt;
      this.spin *= Math.exp(-dt * 2.4);
      if (Math.abs(this.spin) < 0.004) this.spin = 0;
    }
    const k = 1 - Math.exp(-dt * this.rate);
    this.x += (g.x - this.x) * k;
    this.y += (g.y - this.y) * k;
    this.z += (g.z - this.z) * k;
    this.yaw += (g.yaw - this.yaw) * k;
    this.pitch += (g.pitch - this.pitch) * k;
    this.far *= (g.far / this.far) ** k;
  }

  /** The shorter way to a turn. */
  turnTo(yaw: number): void {
    const T = Math.PI * 2;
    this.goal.yaw = this.yaw + ((((yaw - this.yaw + Math.PI) % T) + T) % T) - Math.PI;
    this.spin = 0;
  }

  eye(): V3 {
    const c = Math.cos(this.pitch);
    return [this.x + this.far * Math.sin(this.yaw) * c, this.y + this.far * Math.sin(this.pitch), this.z + this.far * Math.cos(this.yaw) * c];
  }

  /** Right, up and ahead of the camera. */
  private axes(): [V3, V3, V3] {
    const [sa, ca, sp, cp] = [Math.sin(this.yaw), Math.cos(this.yaw), Math.sin(this.pitch), Math.cos(this.pitch)];
    return [[ca, 0, -sa], [-sa * sp, cp, -ca * sp], [-sa * cp, -sp, -ca * cp]];
  }

  camera(): Camera {
    return { eye: this.eye(), look: [this.x, this.y, this.z], focal: this.focal };
  }

  /** Where a point is on the page, how far away, and pixels per unit there. */
  spot(x: number, y: number, z: number): [number, number, number, number] {
    const e = this.eye();
    const [r, u, f] = this.axes();
    const d = [x - e[0], y - e[1], z - e[2]];
    const at = (v: V3) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
    const w = at(f);
    const px = (this.focal * this.h) / Math.max(0.05, w);
    return [this.w / 2 + at(r) * px, this.h * (0.5 - this.lift / 2) - at(u) * px, w, px];
  }

  /** The direction from the eye through a point of the page. */
  ray(px: number, py: number): V3 {
    const [r, u, f] = this.axes();
    const k = 1 / (this.focal * this.h);
    const a = (px - this.w / 2) * k;
    const b = (this.h * (0.5 - this.lift / 2) - py) * k;
    const d = [0, 1, 2].map((i) => f[i] + r[i] * a + u[i] * b) as V3;
    const l = Math.hypot(...d);
    return d.map((v) => v / l) as V3;
  }

  /** Where the finger touches the ground (`floor`: its height), or null: the sky. */
  ground(px: number, py: number, floor: (x: number, z: number) => number, most = 60): V3 | null {
    const e = this.eye();
    const d = this.ray(px, py);
    let t = 0;
    let was = 0;
    for (let i = 0; i < 400 && t < most; i++) {
      const [x, y, z] = [e[0] + d[0] * t, e[1] + d[1] * t, e[2] + d[2] * t];
      const over = y - floor(x, z);
      if (over <= 0) {
        let [a, b] = [was, t];
        for (let k = 0; k < 12; k++) {
          const m = (a + b) / 2;
          if (e[1] + d[1] * m > floor(e[0] + d[0] * m, e[2] + d[2] * m)) a = m;
          else b = m;
        }
        return [e[0] + d[0] * b, e[1] + d[1] * b, e[2] + d[2] * b];
      }
      was = t;
      t += clamp(over * 0.6, 0.03, 2);
    }
    return null;
  }

  /** The nearest view (with the turn, tilt and place of the goal) that holds all these points, with free edges in pixels
      beside, above and below. Sets the distance of the goal; gives the lift that puts them in the middle of the free part. */
  hold(points: readonly V3[], side: number, above: number, below: number): number {
    const g = this.goal;
    const [sa, ca, sp, cp] = [Math.sin(g.yaw), Math.cos(g.yaw), Math.sin(g.pitch), Math.cos(g.pitch)];
    const P = points.map(([x, y, z]) => {
      const [a, b, c] = [x - g.x, y - g.y, z - g.z];
      return [ca * a - sa * c, -sa * sp * a + cp * b - ca * sp * c, -sa * cp * a - sp * b - ca * cp * c];
    });
    const f = this.focal * this.h;
    let [top, low] = [0, 0];
    const fits = (far: number): boolean => {
      let wide = 0;
      [top, low] = [-1e9, 1e9];
      for (const [x, y, z] of P) {
        const w = far + z;
        if (w < 0.6) return false;
        wide = Math.max(wide, (Math.abs(x) / w) * f);
        top = Math.max(top, (y / w) * f);
        low = Math.min(low, (y / w) * f);
      }
      return wide <= this.w / 2 - side && top - low <= this.h - above - below;
    };
    let [near, far] = [1, 80];
    for (let i = 0; i < 24; i++) {
      const m = (near + far) / 2;
      if (fits(m)) far = m;
      else near = m;
    }
    fits(far);
    g.far = far;
    return 1 - (above + this.h - below + top + low) / this.h;
  }

  /** The distance at which something `half` wide on each side fills the width (or `tall` fills the height). */
  fit(half: number, tall = 0): number {
    const wide = (0.5 * this.w) / this.h / this.focal;
    return Math.max(half / wide, tall / (0.5 / this.focal));
  }
}
