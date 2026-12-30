// 5.0: the race tracks of the toys: clay roads on striped poles, around the island, over the village, over the hill. Their
// lines, asked by the way driven along them, and their shape as points for the island (format: crawl.ts). No page here.

import { ClayWriter } from './crawl';
import type { P3 } from './crawl';
import { lin } from './toy3d';

/** Half the width of the road, and of the kerbs beside it. */
export const WIDE = 1.72;
const KERB = 0.26;
/** The box in which its points are written. */
export const TRACK_ROOM = { lo: [-22, -22, -22], size: 44 };

export interface Spot {
  x: number;
  y: number;
  z: number;
  /** Along the road, to its right, up from it (each of length 1). */
  t: P3;
  s: P3;
  u: P3;
}

/** A road: the points it goes through (x, z towards the player, height over the sea), closed. It starts at the first one. */
export interface Road {
  id: string;
  points: [number, number, number][];
  /** Kerbs, road (two shades), belly. */
  colors: [string, string, string, string, string];
}

const ring = (): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * Math.PI;
    const r = 15.1 + 1.25 * Math.sin(3 * a + 0.9) + 0.75 * Math.sin(5 * a - 0.4) + 0.5 * Math.sin(2 * a + 2.1);
    out.push([r * Math.sin(a), r * Math.cos(a), 1.3 + 0.52 * Math.sin(2 * a + 0.7) + 0.34 * Math.sin(5 * a + 1.2)]);
  }
  return out;
};

/** The roads (laid over a map of the highest things of the island: test/race.test.ts looks whether they touch anything). */
export const ROADS: readonly Road[] = [
  { id: 'ring', points: ring(), colors: ['#FF5C74', '#FFFDF6', '#B9BEE6', '#AEB4E0', '#6E78C8'] },
  {
    id: 'village',
    points: [[-3.5, 15.2, 1.0], [3.5, 15.4, 1.0], [10.2, 13.6, 1.4], [14.8, 8.8, 2.0], [15.0, 2.6, 2.7], [11.2, -1.9, 3.2], [5.6, -1.7, 3.3], [0.8, 0.9, 3.2], [-4.4, 2.8, 3.1], [-10.2, 2.4, 2.7], [-15.0, 5.2, 2.0], [-15.0, 10.8, 1.4], [-10.0, 14.6, 1.0]],
    colors: ['#1C98FF', '#FFFDF6', '#C9BFEA', '#BFB4E4', '#7A6FCB'],
  },
  {
    id: 'hill',
    points: [[-16.6, 3.4, 1.0], [-16.4, -3.4, 1.2], [-14.2, -9.4, 1.7], [-9.4, -13.6, 2.4], [-3.2, -14.8, 3.1], [2.8, -13.0, 3.8], [5.6, -8.2, 4.3], [3.0, -3.6, 4.6], [-2.6, -3.2, 4.6], [-6.4, 0.8, 4.0], [-6.2, 7.0, 2.9], [-8.0, 12.8, 2.0], [-13.2, 14.0, 1.3], [-16.4, 9.8, 1.0]],
    colors: ['#12BE76', '#FFF6C9', '#B4C6E8', '#A9BCE2', '#5F7CC6'],
  },
  {
    id: 'eight',
    points: [[-14.6, 11.6, 1.3], [-9.8, 8.2, 1.9], [-4.6, 4.4, 2.8], [1.0, 0.6, 2.9], [6.6, -1.8, 3.1], [12.4, -2.8, 3.1], [17.2, -6.4, 3.1], [17.0, -12.0, 3.5], [12.0, -15.6, 4.4], [6.0, -13.6, 5.7], [2.8, -7.4, 6.8], [1.2, -1.0, 7.2], [0.2, 5.4, 6.6], [-1.8, 11.6, 5.3], [-6.0, 16.8, 3.8], [-12.4, 19.6, 2.6], [-18.2, 18.6, 1.8], [-19.0, 14.6, 1.4]],
    colors: ['#9A5BFF', '#FFE28A', '#BFC2EC', '#B3B7E6', '#7A5FD0'],
  },
];

/** A closed line in even steps of about `step`. */
function even(raw: readonly P3[], step: number): P3[] {
  const m = raw.length;
  const s = [0];
  for (let i = 1; i <= m; i++) {
    const [a, b] = [raw[i - 1], raw[i % m]];
    s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const n = Math.round(s[m] / step);
  const out: P3[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const w = (i * s[m]) / n;
    while (s[k + 1] < w) k++;
    const u = (w - s[k]) / (s[k + 1] - s[k]);
    out.push([0, 1, 2].map((c) => raw[k][c] + (raw[(k + 1) % m][c] - raw[k][c]) * u) as P3);
  }
  return out;
}

export class Track {
  readonly long: number;
  readonly n: number;
  /** Twelve numbers per point: place, along, right, up. */
  private readonly f: Float32Array;
  private readonly d: number;

  /** `back`: driven the other way round. */
  constructor(
    readonly sea: number,
    readonly road: Road = ROADS[0],
    back = false,
  ) {
    const P = back ? [road.points[0], ...road.points.slice(1).reverse()] : road.points;
    const raw: P3[] = [];
    const per = Math.ceil(2400 / P.length);
    // a smooth line through all of them (Catmull-Rom, the steps as long as the ways between the points)
    const far = (a: readonly number[], b: readonly number[]) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) || 1e-3;
    P.forEach((_, i) => {
      const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => P[(i + k + P.length) % P.length]);
      const t1 = far(p0, p1);
      const t2 = t1 + far(p1, p2);
      const t3 = t2 + far(p2, p3);
      for (let k = 0; k < per; k++) {
        const t = t1 + ((t2 - t1) * k) / per;
        const at = [0, 1, 2].map((c) => {
          const mix = (a: number, b: number, x: number, y: number) => (a * (y - t) + b * (t - x)) / (y - x);
          const [A, B, C] = [mix(p0[c], p1[c], 0, t1), mix(p1[c], p2[c], t1, t2), mix(p2[c], p3[c], t2, t3)];
          return mix(mix(A, B, 0, t2), mix(B, C, t1, t3), t1, t2);
        });
        raw.push([at[0], sea + at[2], at[1]]);
      }
    });
    // even steps, no corners, even steps again
    let at = even(raw, 0.2);
    for (let pass = 0; pass < 3; pass++) {
      const n = at.length;
      const w = 8;
      at = at.map((_, i) => {
        const o: P3 = [0, 0, 0];
        for (let k = -w; k <= w; k++) for (let c = 0; c < 3; c++) o[c] += at[(i + k + n) % n][c] / (2 * w + 1);
        return o;
      });
    }
    at = even(at, 0.2);
    this.n = at.length;
    this.d = Math.hypot(at[1][0] - at[0][0], at[1][1] - at[0][1], at[1][2] - at[0][2]);
    this.long = this.n * this.d;
    const f = (this.f = new Float32Array(this.n * 12));
    const turn: number[] = [];
    for (let i = 0; i < this.n; i++) {
      const [a, b] = [at[(i + this.n - 1) % this.n], at[(i + 1) % this.n]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const t: P3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      f.set(at[i], i * 12);
      f.set(t, i * 12 + 3);
    }
    for (let i = 0; i < this.n; i++) {
      // how sharply it turns here: the road leans into the bend
      const [p, q] = [((i + this.n - 5) % this.n) * 12, ((i + 5) % this.n) * 12];
      turn.push((f[p + 3] * f[q + 5] - f[p + 5] * f[q + 3]) / (10 * this.d));
    }
    for (let i = 0; i < this.n; i++) {
      let c = 0;
      for (let j = -9; j <= 9; j++) c += turn[(i + j + this.n) % this.n] / 19;
      const bank = Math.max(-0.3, Math.min(0.3, c * 1.5));
      const t: P3 = [f[i * 12 + 3], f[i * 12 + 4], f[i * 12 + 5]];
      const h = Math.hypot(t[0], t[2]);
      const flat: P3 = [-t[2] / h, 0, t[0] / h]; // to the right of the one who drives
      const up: P3 = [flat[1] * t[2] - flat[2] * t[1], flat[2] * t[0] - flat[0] * t[2], flat[0] * t[1] - flat[1] * t[0]];
      const [cb, sb] = [Math.cos(bank), Math.sin(bank)];
      const right = [0, 1, 2].map((e) => flat[e] * cb - up[e] * sb);
      const over = [0, 1, 2].map((e) => up[e] * cb + flat[e] * sb);
      f.set(right, i * 12 + 6);
      f.set(over, i * 12 + 9);
    }
  }

  /** The road after the way `w` (it goes round and round). */
  at(w: number): Spot {
    const { f, n } = this;
    const q = (((w / this.d) % n) + n) % n;
    const i = Math.floor(q) % n;
    const j = (i + 1) % n;
    const u = q - Math.floor(q);
    const g = (k: number) => f[i * 12 + k] + (f[j * 12 + k] - f[i * 12 + k]) * u;
    const v = (k: number): P3 => {
      const [a, b, c] = [g(k), g(k + 1), g(k + 2)];
      const l = Math.hypot(a, b, c) || 1;
      return [a / l, b / l, c / l];
    };
    return { x: g(0), y: g(1), z: g(2), t: v(3), s: v(6), u: v(9) };
  }

  /** The road as points and triangles: grey-lilac clay, kerbs in red and white, a chequered start. */
  mesh(): { points: ClayWriter; index: Uint16Array } {
    // cross-section: [aside, up, part]: 0 road, 1 kerb, 2 side and belly, 3 the broken lines between the lanes
    const P: [number, number, number][] = [
      [-WIDE - KERB, -0.34, 2], [-WIDE - KERB, 0.05, 1], [-WIDE - KERB * 0.8, 0.13, 1], [-WIDE - KERB * 0.2, 0.13, 1], [-WIDE, 0.02, 1],
      [-WIDE, 0.02, 0], [-0.59, 0.034, 0], [-0.59, 0.034, 3], [-0.53, 0.035, 3], [-0.53, 0.035, 0], [0.53, 0.035, 0], [0.53, 0.035, 3], [0.59, 0.034, 3], [0.59, 0.034, 0], [WIDE, 0.02, 0],
      [WIDE, 0.02, 1], [WIDE + KERB * 0.2, 0.13, 1], [WIDE + KERB * 0.8, 0.13, 1], [WIDE + KERB, 0.05, 1], [WIDE + KERB, -0.34, 2], [0, -0.5, 2], [-WIDE - KERB, -0.34, 2],
    ];
    const segs = Math.floor(this.long / 0.5 / 4) * 4;
    const step = this.long / segs;
    const m = P.length;
    const [red, white, road, road2, belly] = this.road.colors.map((c) => lin(c));
    const w = new ClayWriter(segs * 2 * m, TRACK_ROOM.lo, TRACK_ROOM.size);
    const index: number[] = [];
    let k = 0;
    for (let i = 0; i < segs; i++) {
      const c = [i * step, (i + 1) * step].map((s) => this.at(s));
      const stripe = Math.floor(i / 2) % 2;
      const row = k;
      for (const q of c)
        for (let j = 0; j < m; j++) {
          const [a, b, part] = P[j];
          const [pa, pb] = [P[Math.max(0, j - 1)], P[Math.min(m - 1, j + 1)]];
          // the direction across this part of the section
          const A = pa[2] === part || part === 2 ? pa : P[j];
          const B = pb[2] === part || part === 2 ? pb : P[j];
          let [na, nb] = [-(B[1] - A[1]), B[0] - A[0]];
          const l = Math.hypot(na, nb) || 1;
          na /= l;
          nb /= l;
          if (part === 0 || part === 3 || (part === 1 && nb < 0)) [na, nb] = part === 1 ? [-na, -nb] : [0, 1];
          if (j === m - 2) [na, nb] = [0, -1];
          const n = [0, 1, 2].map((e) => q.s[e] * na + q.u[e] * nb);
          w.put(k, q.x + q.s[0] * a + q.u[0] * b, q.y + q.s[1] * a + q.u[1] * b, q.z + q.s[2] * a + q.u[2] * b, n[0], n[1], n[2], part === 2 ? 0.8 : 1);
          w.color(k, part === 1 ? (stripe ? red : white) : part === 2 ? belly : part === 3 && i % 4 < 2 ? white : i % 2 ? road : road2, 0, part === 0 || part === 3 ? 0.3 : 0.5);
          k++;
        }
      for (let j = 0; j + 1 < m; j++) {
        if (P[j][2] !== P[j + 1][2] && P[j][0] === P[j + 1][0] && P[j][1] === P[j + 1][1]) continue;
        const [a, b] = [row + j, row + m + j];
        index.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    return { points: w, index: Uint16Array.from(index) };
  }

  /** The chequered line at the start: its own little mesh just over the road. */
  start(at = 0): { points: ClayWriter; index: Uint16Array } {
    const [cols, rows] = [10, 3];
    const w = new ClayWriter(cols * rows * 4, TRACK_ROOM.lo, TRACK_ROOM.size);
    const index: number[] = [];
    const d = (2 * WIDE) / cols;
    let k = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const dark = (r + c) % 2;
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const q = this.at(at + (r + b) * d);
          const u = -WIDE + (c + a) * d;
          const h = 0.052 - 0.012 * Math.abs(u / WIDE);
          w.put(k, q.x + q.s[0] * u + q.u[0] * h, q.y + q.s[1] * u + q.u[1] * h, q.z + q.s[2] * u + q.u[2] * h, q.u[0], q.u[1], q.u[2]);
          w.color(k++, lin(dark ? '#2B3370' : '#FFFFFF'), 0, 0.35);
        }
        index.push(k - 4, k - 3, k - 2, k - 4, k - 2, k - 1);
      }
    return { points: w, index: Uint16Array.from(index) };
  }
}
