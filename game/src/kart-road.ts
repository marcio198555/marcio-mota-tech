// 5.0: the road of a circuit as the karts feel it: a closed line of places, each with its own right, up and way. A place on it is
// (s, u, h): how far along the lap, how far to the right of the middle, how high over the road. No picture, no clock: also for tests.

import type { V3 } from './toy3d';

/** Numbers per sample in the file: x, y, z, half width, lean, kind, room beside it (left, right), 1 = on the ground, kerbs (left, right). */
export const ROW = 11;

export interface Spot {
  p: V3;
  /** Right, up, way. */
  R: V3;
  N: V3;
  T: V3;
  hw: number;
  /** Bend: 1 / radius, to the right above 0. */
  k: number;
  kind: number;
  left: number;
  right: number;
  /** Which way it goes on the map: 0 = to -z, growing to the right. */
  yaw: number;
}

export const spot = (): Spot => ({ p: [0, 0, 0], R: [1, 0, 0], N: [0, 1, 0], T: [0, 0, -1], hw: 3, k: 0, kind: 0, left: 3, right: 3, yaw: 0 });

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A ramp: where it begins, how long, how high at its end, half as wide, where across. */
export interface Ramp {
  s: number;
  l: number;
  h: number;
  w: number;
  u: number;
}

export class Road {
  readonly n: number;
  readonly L: number;
  readonly ds: number;
  /** Place, right, up, way: 12 numbers per sample. */
  readonly F: Float32Array;
  readonly row: Float32Array;
  readonly k: Float32Array;
  readonly yaw: Float32Array;
  readonly ramps: Ramp[];

  /** `frame`: right and up for every sample, where the road turns over (loopings). */
  constructor(track: Float32Array, L: number, ramps: readonly number[][] = [], frame?: Float32Array) {
    const n = (this.n = track.length / ROW);
    this.L = L;
    this.ds = L / n;
    this.row = track;
    this.F = new Float32Array(n * 12);
    this.k = new Float32Array(n);
    this.yaw = new Float32Array(n);
    this.ramps = ramps.map(([s, l, h, w, u]) => ({ s, l, h, w, u }));
    const at = (i: number): V3 => {
      const o = ((i + n) % n) * ROW;
      return [track[o], track[o + 1], track[o + 2]];
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i - 1), at(i + 1)];
      const T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const R0 = unit(cross(T, [0, 1, 0]));
      const N0 = cross(R0, T);
      const [c, d] = [Math.cos(track[i * ROW + 4]), Math.sin(track[i * ROW + 4])];
      const R: V3 = [R0[0] * c - N0[0] * d, R0[1] * c - N0[1] * d, R0[2] * c - N0[2] * d];
      const N: V3 = [N0[0] * c + R0[0] * d, N0[1] * c + R0[1] * d, N0[2] * c + R0[2] * d];
      this.F.set([...at(i), ...R, ...N, ...T], i * 12);
      if (frame) {
        const f = [0, 1, 2, 3, 4, 5].map((q) => frame[i * 6 + q]);
        const [r, u] = [f.slice(0, 3) as V3, f.slice(3) as V3];
        this.F.set([...r, ...u, ...unit(cross(u, r))], i * 12 + 3);
      }
      this.yaw[i] = Math.atan2(T[0], -T[2]);
    }
    // no jumps where the angle goes round
    for (let i = 1; i < n; i++) this.yaw[i] = this.yaw[i - 1] + turn(this.yaw[i] - this.yaw[i - 1]);
    // the bend, smooth over two units
    const F = this.F;
    const raw = Float32Array.from({ length: n }, (_, i) => {
      if (!frame) return turn(this.yaw[(i + 1) % n] - this.yaw[(i - 1 + n) % n]) / (2 * this.ds);
      const [a, b] = [((i - 1 + n) % n) * 12 + 9, ((i + 1) % n) * 12 + 9];
      return ([0, 1, 2].reduce((q, e) => q + (F[b + e] - F[a + e]) * F[i * 12 + 3 + e], 0) / (2 * this.ds));
    });
    const m = Math.max(1, Math.round(2 / this.ds));
    for (let i = 0; i < n; i++) {
      let [q, w] = [0, 0];
      for (let j = -m; j <= m; j++) {
        const g = m + 1 - Math.abs(j);
        q += raw[(i + j + n) % n] * g;
        w += g;
      }
      this.k[i] = q / w;
    }
  }

  wrap(s: number): number {
    const q = s % this.L;
    return q < 0 ? q + this.L : q;
  }

  /** The shorter way from a to b along the lap (it may go over the start): b - a between -L/2 and L/2. */
  gap(a: number, b: number): number {
    const d = this.wrap(b - a);
    return d > this.L / 2 ? d - this.L : d;
  }

  /** What the road is like at s. `out` is filled and returned. */
  at(s: number, out: Spot): Spot {
    const f = this.wrap(s) / this.ds;
    const i = Math.floor(f) % this.n;
    const j = (i + 1) % this.n;
    const t = f - Math.floor(f);
    const { F, row, k } = this;
    const [a, b] = [i * 12, j * 12];
    const mix = (o: number) => F[a + o] + (F[b + o] - F[a + o]) * t;
    for (let q = 0; q < 3; q++) {
      out.p[q] = mix(q);
      out.R[q] = mix(3 + q);
      out.N[q] = mix(6 + q);
      out.T[q] = mix(9 + q);
    }
    const [c, d] = [i * ROW, j * ROW];
    const r = (o: number) => row[c + o] + (row[d + o] - row[c + o]) * t;
    out.hw = r(3);
    out.kind = row[c + 5];
    out.left = r(6);
    out.right = r(7);
    out.k = k[i] + (k[j] - k[i]) * t;
    out.yaw = this.yaw[i] + turn(this.yaw[j] - this.yaw[i]) * t;
    return out;
  }

  /** Bend at s. */
  bend(s: number): number {
    return this.k[Math.floor(this.wrap(s) / this.ds) % this.n];
  }

  /** The place in the world of (s, u, h). */
  place(s: number, u: number, h: number, out: V3, w: Spot = tmp): V3 {
    this.at(s, w);
    for (let q = 0; q < 3; q++) out[q] = w.p[q] + w.R[q] * u + w.N[q] * h;
    return out;
  }

  /** How high a ramp stands over the road here, and how steep it is. */
  ramp(s: number, u: number): [number, number] {
    for (const r of this.ramps) {
      const d = this.wrap(s - r.s);
      if (d < r.l && Math.abs(u - r.u) < r.w) return [(r.h * d) / r.l, r.h / r.l];
    }
    return [0, 0];
  }
}

const tmp = spot();

/** The same angle between -pi and pi. */
export const turn = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
