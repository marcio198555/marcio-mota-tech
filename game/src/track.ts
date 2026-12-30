// 5.0: the race track of the toys: a clay road on striped poles, in the sea all the way round the island. Its line, asked by
// the way driven along it, and its shape as points for the island (format: crawl.ts). No drawing and no page here.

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

/** The line: distance from the middle of the island and height over the sea, for a direction (0 = towards the player, on to the right). */
const reach = (a: number): number => 15.1 + 1.25 * Math.sin(3 * a + 0.9) + 0.75 * Math.sin(5 * a - 0.4) + 0.5 * Math.sin(2 * a + 2.1);
const height = (a: number): number => 1.3 + 0.52 * Math.sin(2 * a + 0.7) + 0.34 * Math.sin(5 * a + 1.2);

export class Track {
  readonly long: number;
  readonly n = 480;
  /** Twelve numbers per point: place, along, right, up. */
  private readonly f: Float32Array;
  private readonly d: number;

  constructor(readonly sea: number) {
    const m = 2400;
    const raw: P3[] = [];
    for (let i = 0; i <= m; i++) {
      const a = (i / m) * 2 * Math.PI;
      const r = reach(a);
      raw.push([r * Math.sin(a), sea + height(a), r * Math.cos(a)]);
    }
    const s = [0];
    for (let i = 1; i <= m; i++) s.push(s[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
    this.long = s[m];
    this.d = this.long / this.n;
    const at: P3[] = [];
    let k = 0;
    for (let i = 0; i < this.n; i++) {
      const w = i * this.d;
      while (s[k + 1] < w) k++;
      const u = (w - s[k]) / (s[k + 1] - s[k]);
      at.push([0, 1, 2].map((c) => raw[k][c] + (raw[k + 1][c] - raw[k][c]) * u) as P3);
    }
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
    const segs = 200;
    const step = this.long / segs;
    const m = P.length;
    const road = lin('#B9BEE6');
    const road2 = lin('#AEB4E0');
    const red = lin('#FF5C74');
    const white = lin('#FFFDF6');
    const belly = lin('#6E78C8');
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
