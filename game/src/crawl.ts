// 5.0: arrows of clay that crawl through the world of the island. An arrow follows its own line like a snake: along its
// cells, straight on over the edge of the raft and in a bow down into the sea. Its shape is made once, as points that know
// how far along the line, how far to the side and how high they are; for a new picture they are laid along the line again.
//
// The points come in the format of the copies of a land (land-data.ts), so the island draws an arrow with its own sun, moon
// and sky. No drawing here, nothing of the page: it can be tested alone.

import { SHARED } from './land-data';

export type P3 = [number, number, number];

/** The box in which the points of an arrow are written (cells; its middle is the middle of the raft). */
export const ROOM = { lo: [-12, -12, -12], size: 24 };
/** Height of sun and moon over the island (degrees; tools/lands/l_island.py). */
const HEIGHT = (40 * Math.PI) / 180;

/** Sizes in cells: rod, how flat it is, feathers, head. */
const ROD = 0.15;
const FLAT = 0.88;
const HEAD = 0.335;
const HEAD_L = 0.43;
/** Its middle lies so high above the ground. */
export const LIE = ROD * FLAT * 0.92;

// ---- the line ----------------------------------------------------------------------------------------------------------

/** A line in space, asked by the way gone along it; before its beginning and after its end it goes straight on. */
export class Line {
  readonly long: number;
  private readonly n: number;
  private readonly d = 0.05;
  /** Nine numbers per point: place, direction, up. */
  private readonly f: Float32Array;

  constructor(points: readonly P3[]) {
    const s = [0];
    for (let i = 1; i < points.length; i++) s.push(s[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]));
    this.long = s[s.length - 1];
    const n = (this.n = Math.max(2, Math.ceil(this.long / this.d) + 1));
    const f = (this.f = new Float32Array(n * 9));
    let k = 0;
    for (let i = 0; i < n; i++) {
      const at = Math.min(this.long, i * this.d);
      while (k < s.length - 2 && s[k + 1] < at) k++;
      const u = (at - s[k]) / Math.max(1e-9, s[k + 1] - s[k]);
      for (let c = 0; c < 3; c++) f[i * 9 + c] = points[k][c] + (points[k + 1][c] - points[k][c]) * u;
    }
    let up: P3 = [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.max(0, i - 1) * 9, Math.min(n - 1, i + 1) * 9];
      let t: P3 = [f[b] - f[a], f[b + 1] - f[a + 1], f[b + 2] - f[a + 2]];
      const l = Math.hypot(...t) || 1;
      t = [t[0] / l, t[1] / l, t[2] / l];
      // what is up stays up as well as it can while the line bends
      const q = up[0] * t[0] + up[1] * t[1] + up[2] * t[2];
      up = [up[0] - q * t[0], up[1] - q * t[1], up[2] - q * t[2]];
      const m = Math.hypot(...up) || 1;
      up = [up[0] / m, up[1] / m, up[2] / m];
      f.set(t, i * 9 + 3);
      f.set(up, i * 9 + 6);
    }
  }

  /** Place, direction and up after the way `s`, written into `out`. */
  at(s: number, out: Float32Array): void {
    const { f, n, d } = this;
    const last = (n - 1) * 9;
    const over = s < 0 ? s : s > this.long ? s - this.long : 0;
    const w = Math.min(this.long, Math.max(0, s)) / d;
    const i = Math.min(n - 2, Math.floor(w)) * 9;
    // the last step is shorter than the others
    const long = i === last - 9 ? this.long / d - (n - 2) : 1;
    const u = Math.min(1, (w - i / 9) / Math.max(1e-6, long));
    for (let c = 0; c < 9; c++) out[c] = f[i + c] + (f[i + 9 + c] - f[i + c]) * u;
    if (over) for (let c = 0; c < 3; c++) out[c] += out[3 + c] * over;
  }
}

/** Rounds the corners of a line that goes from cell to cell (x and z; the height is `y`). */
export function rounded(cells: readonly [number, number][], y: number, r = 0.34): P3[] {
  const out: P3[] = [[cells[0][0], y, cells[0][1]]];
  for (let i = 1; i < cells.length - 1; i++) {
    const [a, b, c] = [cells[i - 1], cells[i], cells[i + 1]];
    const [ux, uz] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    const [vx, vz] = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
    if (ux === vx && uz === vz) continue;
    // a quarter of a circle from b - r u to b + r v
    for (let k = 0; k <= 8; k++) {
      const q = (k / 8) * (Math.PI / 2);
      const [p, w] = [r * (1 - Math.sin(q)), r * (1 - Math.cos(q))];
      out.push([b[0] - ux * p + vx * w, y, b[1] - uz * p + vz * w]);
    }
  }
  const e = cells[cells.length - 1];
  out.push([e[0], y, e[1]]);
  return out;
}

/** Straight on from the end of a line: `far` cells, then in a bow of radius `r` down, `deep` cells more. */
export function dive(line: P3[], far: number, r: number, deep: number): P3[] {
  const [a, b] = [line[line.length - 2], line[line.length - 1]];
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
  const out = [...line];
  const [x, y, z] = [b[0] + dx * far, b[1], b[2] + dz * far];
  if (far > 0) out.push([x, y, z]);
  if (r > 0) {
    // first a little up, as a dolphin leaps, then down
    const up = 0.32 * r;
    for (let k = 1; k <= 18; k++) {
      const q = k / 18;
      out.push([x + dx * r * 1.5 * q, y + 4 * up * q * (1 - q) - r * 1.25 * q * q, z + dz * r * 1.5 * q]);
    }
    const e = out[out.length - 1];
    const f = out[out.length - 2];
    const m = Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]) || 1;
    // on in the same direction, steeper and steeper
    let d: P3 = [(e[0] - f[0]) / m, (e[1] - f[1]) / m, (e[2] - f[2]) / m];
    let p = e;
    const n = Math.ceil(deep / 0.25);
    for (let k = 0; k < n; k++) {
      d = [d[0] * 0.8, d[1] - 0.1, d[2] * 0.8];
      const h = Math.hypot(...d);
      d = [d[0] / h, d[1] / h, d[2] / h];
      p = [p[0] + d[0] * 0.25, p[1] + d[1] * 0.25, p[2] + d[2] * 0.25];
      out.push(p);
    }
  }
  return out;
}

// ---- the shape ---------------------------------------------------------------------------------------------------------

/** How strong a sun is, seen by a surface: the five waves of the lands (land.py), for a sun from any side. */
function waves(nx: number, ny: number, nz: number, dark: number, out: Float32Array): void {
  out.fill(0);
  const N = 8;
  const c0 = Math.cos(HEIGHT);
  const s0 = Math.sin(HEIGHT);
  for (let k = 0; k < N; k++) {
    const a = (k * 2 * Math.PI) / N;
    const S = Math.max(0, nx * Math.sin(a) * c0 + ny * s0 + nz * Math.cos(a) * c0) * dark;
    out[0] += S / N;
    out[1] += (2 * S * Math.cos(a)) / N;
    out[2] += (2 * S * Math.sin(a)) / N;
    out[3] += (2 * S * Math.cos(2 * a)) / N;
    out[4] += (2 * S * Math.sin(2 * a)) / N;
  }
}

const i8 = (v: number): number => Math.max(-127, Math.min(127, Math.round(v * 127)));
const u8 = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Writes the points of a thing of clay in the format of the lands. */
export class ClayWriter {
  readonly data: ArrayBuffer;
  private readonly u16: Uint16Array;
  private readonly i16: Int16Array;
  private readonly b: Uint8Array;
  private readonly s: Int8Array;
  private readonly w = new Float32Array(5);

  constructor(
    readonly points: number,
    readonly lo: readonly number[],
    readonly size: number,
  ) {
    this.data = new ArrayBuffer(points * SHARED);
    this.u16 = new Uint16Array(this.data);
    this.i16 = new Int16Array(this.data);
    this.b = new Uint8Array(this.data);
    this.s = new Int8Array(this.data);
  }

  /** Colour (linear), own light, gloss: they stay. */
  color(i: number, c: readonly number[], glow = 0, gloss = 0.4): void {
    const o = i * SHARED;
    for (let k = 0; k < 3; k++) this.b[o + 12 + k] = u8(Math.sqrt(Math.max(0, c[k])));
    this.b[o + 15] = u8(glow);
    this.b[o + 27] = u8(gloss);
  }

  /** Place, direction and how open it is there (0: in a corner, 1: free). */
  put(i: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, open = 1): void {
    const o = i * (SHARED / 2);
    const k = 65535 / this.size;
    this.u16[o] = Math.max(0, Math.min(65535, (x - this.lo[0]) * k));
    this.u16[o + 1] = Math.max(0, Math.min(65535, (y - this.lo[1]) * k));
    this.u16[o + 2] = Math.max(0, Math.min(65535, (z - this.lo[2]) * k));
    const l = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1;
    let a = nx / l;
    let b = ny / l;
    if (nz < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
    this.i16[o + 4] = Math.round(a * 32767);
    this.i16[o + 5] = Math.round(b * 32767);
    const e = i * SHARED;
    waves(nx, ny, nz, 0.25 + 0.75 * open, this.w);
    for (let q = 0; q < 5; q++) this.s[e + 16 + q] = i8(this.w[q]);
    const sky = (0.5 + 0.5 * ny) * open;
    this.b[e + 24] = u8(sky);
    this.b[e + 25] = u8((0.21 + 0.333 * ny + 0.124 * ny * ny) * open);
    this.b[e + 26] = u8((0.5 - 0.5 * ny) * 0.8);
  }
}

/** The shape of an arrow of a certain length: eight numbers per point (along, side, up; normal in the same order; part; how open). */
interface Shape {
  p: Float32Array;
  n: number;
  index: Uint16Array;
}

function shape(long: number): Shape {
  const p: number[] = [];
  const index: number[] = [];
  /** Rings of points; the normals come from the triangles. `at`: [along, side, up] of a point of ring r at angle a. */
  const rings = (m: number, seg: number, part: number, at: (r: number, a: number) => P3) => {
    const first = p.length / 8;
    const q: P3[] = [];
    const nn: P3[] = [];
    for (let r = 0; r < m; r++)
      for (let s = 0; s < seg; s++) {
        q.push(at(r, (s / seg) * 2 * Math.PI));
        nn.push([0, 0, 0]);
      }
    const mid = (r: number): P3 => {
      const c: P3 = [0, 0, 0];
      for (let s = 0; s < seg; s++) for (let k = 0; k < 3; k++) c[k] += q[r * seg + s][k] / seg;
      return c;
    };
    for (let r = 0; r + 1 < m; r++) {
      const [c0, c1] = [mid(r), mid(r + 1)];
      for (let s = 0; s < seg; s++) {
        const a = r * seg + s;
        const b = r * seg + ((s + 1) % seg);
        for (const t of [[a, b, b + seg], [a, b + seg, a + seg]]) {
          const [A, B, C] = t.map((i) => q[i]);
          const e = [0, 1, 2].map((k) => B[k] - A[k]);
          const f = [0, 1, 2].map((k) => C[k] - A[k]);
          let n: P3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          const o = [0, 1, 2].map((k) => (A[k] + B[k] + C[k]) / 3 - (c0[k] + c1[k]) / 2);
          if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = [-n[0], -n[1], -n[2]];
          for (const i of t) for (let k = 0; k < 3; k++) nn[i][k] += n[k];
          index.push(first + t[0], first + t[1], first + t[2]);
        }
      }
    }
    q.forEach((v, i) => {
      const n = nn[i];
      const l = Math.hypot(...n) || 1;
      // a corner between the ground and the clay is dark
      const high = v[2] + LIE;
      const open = 0.5 + 0.5 * Math.min(1, Math.max(0, high / 0.24));
      p.push(v[0], v[1], v[2], n[0] / l, n[1] / l, n[2] / l, part, open);
    });
  };
  // rod: a round end between the feathers, then one ring every 0.15 cells, so that it can bend anywhere
  const rod: [number, number][] = [[-0.215, 0.01], [-0.207, 0.075], [-0.18, 0.115], [-0.13, 0.14], [-0.06, ROD]];
  const steps = Math.max(2, Math.ceil(long / 0.15));
  for (let i = 0; i <= steps; i++) rod.push([(long * i) / steps, ROD]);
  rings(rod.length, 12, 0, (r, a) => [rod[r][0], Math.cos(a) * rod[r][1], Math.sin(a) * rod[r][1] * FLAT]);
  // head: a flat cone with a round back and a round tip
  const prof: [number, number][] = [[-0.14, 0.02], [-0.138, 0.6], [-0.112, 0.87], [-0.07, 0.985], [-0.02, 0.98], [0.085, 0.78], [0.21, 0.52], [0.325, 0.27], [0.385, 0.14], [0.418, 0.07], [HEAD_L, 0.01]];
  rings(prof.length, 16, 0, (r, a) => {
    const [z, w] = prof[r];
    return [long + z, Math.cos(a) * w * HEAD, Math.sin(a) * (Math.min(w * 0.36, 0.6) * HEAD + 0.062 * Math.sqrt(w))];
  });
  // two swept feathers: leaves laid ring by ring from the rod outwards (how far out, middle along the rod, half length, half thickness)
  const leaf: [number, number, number, number][] = [[0, 0.08, 0.22, 0.085], [0.12, 0.01, 0.22, 0.082], [0.22, -0.055, 0.215, 0.073], [0.285, -0.1, 0.205, 0.062], [0.322, -0.124, 0.19, 0.047], [0.342, -0.135, 0.165, 0.025], [0.348, -0.139, 0.135, 0.003]];
  const round = (x: number): number => Math.sign(x) * Math.abs(x) ** (2 / 3);
  for (const k of [1, -1]) rings(leaf.length, 14, 1, (r, a) => [leaf[r][1] + round(Math.cos(a)) * leaf[r][2], k * leaf[r][0], round(Math.sin(a)) * leaf[r][3]]);
  return { p: Float32Array.from(p), n: p.length / 8, index: Uint16Array.from(index) };
}

/** An arrow that can be laid along a line. `long`: from the middle of its tail to the middle of its head, along the line. */
export class Crawler {
  readonly points: ClayWriter;
  readonly index: Uint16Array;
  private readonly s: Shape;
  private readonly f = new Float32Array(9);
  /** The part of the line where its head and its tail lie, for the last picture. */
  head: P3 = [0, 0, 0];
  tail: P3 = [0, 0, 0];

  constructor(
    readonly line: Pick<Line, 'at'>,
    readonly long: number,
    color: readonly number[],
    /** It shines by night (0 to 1). */
    glow = 0,
  ) {
    this.s = shape(long);
    this.index = this.s.index;
    this.points = new ClayWriter(this.s.n, ROOM.lo, ROOM.size);
    // the feathers: lighter, in the colour of the arrow
    const pale = [1, 0.9, 0.72];
    const vane = color.map((c, k) => pale[k] * 0.36 + c * 0.6);
    for (let i = 0; i < this.s.n; i++) this.points.color(i, this.s.p[i * 8 + 6] ? vane : color, glow, 0.5);
  }

  /** Lays it along its line with its tail at the way `from`. */
  lay(from: number): void {
    const { p, n } = this.s;
    const f = this.f;
    const w = this.points;
    let was = NaN;
    for (let i = 0, o = 0; i < n; i++, o += 8) {
      const s = from + p[o];
      if (s !== was) {
        this.line.at(s, f);
        was = s;
      }
      // to the side: direction x up
      const x = f[4] * f[8] - f[5] * f[7];
      const y = f[5] * f[6] - f[3] * f[8];
      const z = f[3] * f[7] - f[4] * f[6];
      const [a, b, na, nb, ns] = [p[o + 1], p[o + 2], p[o + 4], p[o + 5], p[o + 3]];
      w.put(
        i,
        f[0] + x * a + f[6] * b, f[1] + y * a + f[7] * b, f[2] + z * a + f[8] * b,
        x * na + f[6] * nb + f[3] * ns, y * na + f[7] * nb + f[4] * ns, z * na + f[8] * nb + f[5] * ns,
        p[o + 7],
      );
    }
    this.line.at(from, f);
    this.tail = [f[0], f[1], f[2]];
    this.line.at(from + this.long, f);
    this.head = [f[0], f[1], f[2]];
  }
}
