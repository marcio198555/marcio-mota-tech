// 4.0: the clay of a box: every arrow is a rounded slab that lies on the outside of the box (and bends round its
// corners), with a round white arrow half sunk into it. The slabs are made from a distance field with a net of points
// that is close where the clay is round and wide where it is flat, so that they are smooth and still small.
//
// Lengths are in cells; the middle of the box is 0, 0, 0.

import type { BoxBoard, BoxMap, Piece } from './box';

export type P3 = [number, number, number];

/** Thickness of a slab, half the gap between two slabs, radius of their edges. */
export const THICK = 0.36;
const GAP = 0.02;
const ROUND = 0.1;
const IN = GAP + ROUND;
/** The arrow: radius of its rod, of the ball at its tail, half width and length of its head. */
const ROD = 0.118;
const BALL = 0.178;
const HEAD = 0.285;
const HEAD_L = 0.4;

export interface Side {
  o: P3;
  u: P3;
  v: P3;
  n: P3;
}

/** Where the side `f` lies: its upper left corner, to its right, down, outwards. */
export function sideOf(map: BoxMap, f: number): Side {
  const { w, d, h } = map.shape;
  const [X, Y, Z] = [w / 2, h / 2, d / 2];
  switch (f) {
    case 0:
      return { o: [-X, Y, Z], u: [1, 0, 0], v: [0, -1, 0], n: [0, 0, 1] };
    case 1:
      return { o: [X, Y, Z], u: [0, 0, -1], v: [0, -1, 0], n: [1, 0, 0] };
    case 2:
      return { o: [X, Y, -Z], u: [-1, 0, 0], v: [0, -1, 0], n: [0, 0, -1] };
    case 3:
      return { o: [-X, Y, -Z], u: [0, 0, 1], v: [0, -1, 0], n: [-1, 0, 0] };
    default:
      return { o: [-X, Y, -Z], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] };
  }
}

/** A point of a side: `deep` below its surface. */
export const spot = (s: Side, u: number, v: number, deep = 0): P3 => [0, 1, 2].map((k) => s.o[k] + u * s.u[k] + v * s.v[k] - deep * s.n[k]) as P3;

// ---- the distance field --------------------------------------------------------------------------------------------

/** A box (middle, half size) from which planes may cut something off (the mitres at the corners of the big box). */
interface Lump {
  c: P3;
  h: P3;
  cuts: number[][];
}

function lumps(map: BoxMap, p: Piece): Lump[] {
  const own = new Set(p.cells);
  const out: Lump[] = [];
  const wide = (f: number) => map.wide(f);
  /** Adds the part [u0,u1] x [v0,v1] of a side; `cuts`: at which edges of the big box it is mitred (0 up, 1 right, 3 left, 2 down). */
  const add = (f: number, u0: number, u1: number, v0: number, v1: number, cuts: number[]) => {
    const s = sideOf(map, f);
    const a = spot(s, u0, v0, ROUND);
    const b = spot(s, u1, v1, THICK - ROUND);
    const planes = cuts.map((d) => {
      // points outwards from the slab: away over the edge of the box, tilted into it
      const along = d === 1 ? s.u : d === 3 ? (s.u.map((x) => -x) as P3) : d === 0 ? (s.v.map((x) => -x) as P3) : s.v;
      const edge = spot(s, d === 1 ? wide(f) : 0, d === 2 ? map.high(f) : 0);
      const n = [0, 1, 2].map((k) => (along[k] - s.n[k]) * Math.SQRT1_2);
      return [...n, -(n[0] * edge[0] + n[1] * edge[1] + n[2] * edge[2]) + GAP];
    });
    out.push({ c: [0, 1, 2].map((k) => (a[k] + b[k]) / 2) as P3, h: [0, 1, 2].map((k) => Math.abs(a[k] - b[k]) / 2) as P3, cuts: planes });
  };
  for (const c of p.cells) {
    const { f, x, y } = map.cells[c];
    const W = wide(f);
    const H = map.high(f);
    const next = [0, 1, 2, 3].map((d) => map.step(c, d));
    const mine = next.map((n) => own.has(n));
    /** At the edge of the big box, with another side behind it. */
    const edge = [y === 0 && next[0] >= 0, x === W - 1, y === H - 1 && next[2] >= 0, x === 0];
    // how far the cell reaches to each side: up to the edge of the box, or to the gap
    const u0 = edge[3] ? ROUND : x + IN;
    const u1 = edge[1] ? W - ROUND : x + 1 - IN;
    const v0 = edge[0] ? ROUND : y + IN;
    const v1 = edge[2] ? H - ROUND : y + 1 - IN;
    const cuts = [0, 1, 2, 3].filter((d) => edge[d] && !mine[d]);
    add(f, u0, u1, v0, v1, cuts);
    if (mine[1] && !edge[1]) add(f, u1, x + 1 + IN, v0, v1, cuts.filter((d) => d === 0 || d === 2));
    if (mine[2] && !edge[2]) {
      const under = map.step(c, 2);
      // at a corner of the box the bridge is as wide as the narrower of the two
      const same = (d: number) => !edge[d] || own.has(map.step(under, d)) === mine[d];
      add(f, same(3) ? u0 : x + IN, same(1) ? u1 : x + 1 - IN, v1, y + 1 + IN, cuts.filter((d) => (d === 1 || d === 3) && same(d)));
      if (mine[1] && !edge[1] && own.has(map.step(under, 1))) add(f, u1, x + 1 + IN, v1, y + 1 + IN, []);
    }
  }
  return out;
}

const smax = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

function field(ls: readonly Lump[], x: number, y: number, z: number): number {
  let best = 9;
  for (const { c, h, cuts } of ls) {
    const a = Math.abs(x - c[0]) - h[0];
    const b = Math.abs(y - c[1]) - h[1];
    const e = Math.abs(z - c[2]) - h[2];
    const m = Math.max(a, b, e);
    if (m - ROUND >= best) continue;
    let d = (m > 0 ? Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) : m) - ROUND;
    for (const q of cuts) d = smax(d, q[0] * x + q[1] * y + q[2] * z + q[3], 0.13);
    if (d < best) best = d;
  }
  return best;
}

/** The lines of the net along one axis: `n` cells, slabs at both ends. */
function lines(n: number, low: boolean, high: boolean): number[] {
  const out: number[] = [];
  const half = n / 2;
  const near = [0.004, GAP + 0.012, GAP + 0.045, GAP + ROUND + 0.02];
  for (let k = 0; k <= n; k++) {
    const b = k - half;
    if (k > 0) for (const q of near) out.push(b - q);
    if (k < n) for (const q of near) out.push(b + q);
    if (k < n) out.push(b + 0.36, b + 0.64);
  }
  const slab = [-0.03, 0.012, 0.045, ROUND + 0.02, THICK - ROUND - 0.02, THICK - 0.045, THICK - 0.012, THICK + 0.03];
  if (low) out.push(...slab.map((s) => -half + s));
  if (high) out.push(...slab.map((s) => half - s));
  else out.push(half + 0.03);
  if (!low) out.push(-half - 0.03);
  out.sort((a, b) => a - b);
  return out.filter((v, i) => !i || v - out[i - 1] > 0.0085);
}

/** Points, normals and triangles of one kind of clay, all arrows after each other. */
export class Heap {
  /** Six numbers per point: place, normal; then one more: see the makers. */
  readonly v: number[] = [];
  readonly i: number[] = [];
  /** First index and number of indices for every arrow. */
  readonly parts: [number, number][] = [];
  get points(): number {
    return this.v.length / 7;
  }
}

/** One slab: a net over its distance field (surface nets), pulled onto the surface. */
function slab(heap: Heap, ls: readonly Lump[], X: number[], Y: number[], Z: number[]): void {
  const lo: P3 = [9, 9, 9];
  const hi: P3 = [-9, -9, -9];
  for (const l of ls)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], l.c[k] - l.h[k] - ROUND);
      hi[k] = Math.max(hi[k], l.c[k] + l.h[k] + ROUND);
    }
  const cut = (a: number[], l: number, h: number): number[] => {
    let i = a.findIndex((v) => v > l) - 1;
    let j = a.length - [...a].reverse().findIndex((v) => v < h);
    i = Math.max(0, i);
    j = Math.min(a.length, j + 1);
    const r = a.slice(i, j);
    if (r[0] > l - 0.004) r.unshift(l - 0.03);
    if (r[r.length - 1] < h + 0.004) r.push(h + 0.03);
    return r;
  };
  const xs = cut(X, lo[0], hi[0]);
  const ys = cut(Y, lo[1], hi[1]);
  const zs = cut(Z, lo[2], hi[2]);
  const [nx, ny, nz] = [xs.length, ys.length, zs.length];
  const val = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = field(ls, xs[i], ys[j], zs[k]);
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const E = 0.004;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0;
        let px = 0;
        let py = 0;
        let pz = 0;
        // crossings on the twelve edges of this cell of the net
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 4; b++) {
            const di = a === 0 ? 0 : b & 1;
            const dj = a === 1 ? 0 : a === 0 ? b & 1 : b >> 1;
            const dk = a === 2 ? 0 : b >> 1;
            const p = val[at(i + di, j + dj, k + dk)];
            const q = val[at(i + di + (a === 0 ? 1 : 0), j + dj + (a === 1 ? 1 : 0), k + dk + (a === 2 ? 1 : 0))];
            if (p < 0 === q < 0) continue;
            const t = p / (p - q);
            px += xs[i + di] + (a === 0 ? t * (xs[i + 1] - xs[i]) : 0);
            py += ys[j + dj] + (a === 1 ? t * (ys[j + 1] - ys[j]) : 0);
            pz += zs[k + dk] + (a === 2 ? t * (zs[k + 1] - zs[k]) : 0);
            n++;
          }
        if (!n) continue;
        px /= n;
        py /= n;
        pz /= n;
        let gx = 0;
        let gy = 0;
        let gz = 1;
        for (let r = 0; r < 3; r++) {
          gx = field(ls, px + E, py, pz) - field(ls, px - E, py, pz);
          gy = field(ls, px, py + E, pz) - field(ls, px, py - E, pz);
          gz = field(ls, px, py, pz + E) - field(ls, px, py, pz - E);
          const l = Math.hypot(gx, gy, gz) || 1;
          gx /= l;
          gy /= l;
          gz /= l;
          if (r === 2) break;
          const d = field(ls, px, py, pz);
          px -= gx * d;
          py -= gy * d;
          pz -= gz * d;
        }
        id[at(i, j, k)] = heap.points;
        heap.v.push(px, py, pz, gx, gy, gz, 0);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) heap.i.push(a, c, b, a, d, c);
    else heap.i.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = val[at(i, j, k)] < 0;
        if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
        if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
        if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
      }
}

// ---- the arrow on the slab ------------------------------------------------------------------------------------------

const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: P3): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: P3): P3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

interface Knot {
  p: P3;
  /** Outwards. */
  n: P3;
}

/** The line of an arrow over the slabs, tail first, with rounded bends. */
export function trail(map: BoxMap, p: Piece): Knot[] {
  const raw: (Knot & { r: number })[] = [];
  p.cells.forEach((c, k) => {
    const { f, x, y } = map.cells[c];
    const s = sideOf(map, f);
    if (k) {
      const b = map.cells[p.cells[k - 1]];
      if (b.f !== f) {
        // over the edge of the box: the point on the edge between the two cells
        const t = sideOf(map, b.f);
        const from = spot(t, b.x + 0.5, b.y + 0.5);
        const to = spot(s, x + 0.5, y + 0.5);
        const e = [0, 1, 2].map((q) => (Math.abs(t.n[q]) > 0.5 ? from[q] : Math.abs(s.n[q]) > 0.5 ? to[q] : from[q])) as P3;
        raw.push({ p: e, n: unit(add(t.n, s.n)), r: 0.17 });
      }
    }
    raw.push({ p: spot(s, x + 0.5, y + 0.5), n: s.n, r: 0.3 });
  });
  // the head reaches a little further
  const last = map.cells[p.cells[p.cells.length - 1]];
  const s = sideOf(map, last.f);
  const dir = p.dir === 0 ? (s.v.map((v) => -v) as P3) : p.dir === 1 ? s.u : p.dir === 2 ? s.v : (s.u.map((v) => -v) as P3);
  raw[raw.length - 1].p = add(raw[raw.length - 1].p, dir, 0.0);
  const out: Knot[] = [{ p: raw[0].p, n: raw[0].n }];
  for (let k = 1; k < raw.length - 1; k++) {
    const a = raw[k - 1];
    const b = raw[k];
    const c = raw[k + 1];
    const d1 = unit(sub(b.p, a.p));
    const d2 = unit(sub(c.p, b.p));
    if (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2] > 0.99) {
      out.push({ p: b.p, n: b.n });
      continue;
    }
    const r = Math.min(b.r, len(sub(b.p, a.p)) * 0.5, len(sub(c.p, b.p)) * 0.5);
    const p0 = add(b.p, d1, -r);
    const p1 = add(b.p, d2, r);
    const N = 6;
    for (let q = 0; q <= N; q++) {
      const t = q / N;
      // a quarter of a circle, nearly
      const w0 = (1 - t) * (1 - t);
      const w1 = 2 * t * (1 - t) * 0.72;
      const w2 = t * t;
      const w = w0 + w1 + w2;
      const at = [0, 1, 2].map((z) => (p0[z] * w0 + b.p[z] * w1 + p1[z] * w2) / w) as P3;
      out.push({ p: at, n: unit([0, 1, 2].map((z) => a.n[z] * (1 - t) * (b.n === a.n ? 1 : 1) + c.n[z] * t) as P3) });
    }
  }
  out.push({ p: raw[raw.length - 1].p, n: raw[raw.length - 1].n });
  return out;
}

/** Rings around a line, closed at both ends; the normals come from the triangles. */
function lathe(heap: Heap, knots: readonly { p: P3; n: P3; t: P3; w: number; h: number }[], seg: number): void {
  const first = heap.points;
  const m = knots.length;
  for (const k of knots) {
    const side = unit(cross(k.t, k.n));
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * 2 * Math.PI;
      const p = add(add(k.p, side, Math.cos(a) * k.w), k.n, Math.sin(a) * k.h);
      heap.v.push(...p, 0, 0, 0, 0);
    }
  }
  const from = heap.i.length;
  for (let r = 0; r + 1 < m; r++)
    for (let s = 0; s < seg; s++) {
      const a = first + r * seg + s;
      const b = first + r * seg + ((s + 1) % seg);
      heap.i.push(a, b, b + seg, a, b + seg, a + seg);
    }
  const v = heap.v;
  for (let t = from; t < heap.i.length; t += 3) {
    const [a, b, c] = [heap.i[t] * 7, heap.i[t + 1] * 7, heap.i[t + 2] * 7];
    const n = cross([v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]], [v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]]);
    for (const q of [a, b, c]) for (let z = 0; z < 3; z++) v[q + 3 + z] += n[z];
  }
  for (let q = first; q < heap.points; q++) {
    const n = unit([v[q * 7 + 3], v[q * 7 + 4], v[q * 7 + 5]]);
    for (let z = 0; z < 3; z++) v[q * 7 + 3 + z] = n[z];
  }
}

/** Ball, rod and head; and the soft shadow they throw on the slab (last number: how dark, 1 in the middle to 0 outside). */
function arrow(rods: Heap, shade: Heap, line: Knot[]): void {
  const m = line.length;
  const way = (k: number): P3 => unit(sub(line[Math.min(m - 1, k + 1)].p, line[Math.max(0, k - 1)].p));
  const flat = 0.86; // a little pressed
  const t0 = unit(sub(line[1].p, line[0].p));
  const ball: Parameters<typeof lathe>[1][number][] = [];
  for (let k = 0; k <= 8; k++) {
    const a = -Math.PI / 2 + (k / 8) * Math.PI;
    ball.push({ p: add(line[0].p, t0, Math.sin(a) * BALL), n: line[0].n, t: t0, w: Math.max(0.002, Math.cos(a) * BALL), h: Math.max(0.002, Math.cos(a) * BALL * 0.94) });
  }
  lathe(rods, ball, 14);
  const t1 = unit(sub(line[m - 1].p, line[m - 2].p));
  const end = line[m - 1];
  const rod = line.map((k, q) => ({ p: k.p, n: k.n, t: way(q), w: ROD, h: ROD * flat }));
  lathe(rods, rod, 12);
  // the head: a flat cone with a round back and a round tip
  const prof: [number, number][] = [
    [-0.13, 0.02],
    [-0.128, 0.6],
    [-0.105, 0.87],
    [-0.065, 0.985],
    [-0.02, 0.98],
    [0.08, 0.78],
    [0.2, 0.52],
    [0.31, 0.27],
    [0.365, 0.14],
    [0.392, 0.07],
    [HEAD_L, 0.01],
  ];
  lathe(rods, prof.map(([z, w]) => ({ p: add(end.p, t1, z), n: end.n, t: t1, w: w * HEAD, h: Math.min(w * 0.34, 0.6) * HEAD * 0.95 + 0.055 * Math.sqrt(w) })), 14);
  // shadow: a ribbon along the line
  const rings: { p: P3; n: P3; t: P3; w: number }[] = [];
  const R = ROD + 0.12;
  for (let k = 0; k <= 5; k++) {
    const a = -1 + k / 5;
    rings.push({ p: add(line[0].p, t0, a * (BALL + 0.11)), n: line[0].n, t: t0, w: Math.max(0.01, Math.sqrt(Math.max(0, 1 - a * a)) * (BALL + 0.11)) });
  }
  rings.push({ p: add(line[0].p, t0, BALL), n: line[0].n, t: t0, w: R + 0.02 });
  for (let k = 1; k < m - 1; k++) rings.push({ p: line[k].p, n: line[k].n, t: way(k), w: R });
  rings.push({ p: add(end.p, t1, -0.26), n: end.n, t: t1, w: R });
  rings.push({ p: add(end.p, t1, -0.15), n: end.n, t: t1, w: HEAD + 0.09 });
  rings.push({ p: add(end.p, t1, 0), n: end.n, t: t1, w: HEAD + 0.1 });
  rings.push({ p: add(end.p, t1, HEAD_L + 0.05), n: end.n, t: t1, w: 0.1 });
  const first = shade.points;
  for (const k of rings) {
    const side = unit(cross(k.t, k.n));
    for (let s = -2; s <= 2; s++) shade.v.push(...add(add(k.p, side, (s / 2) * k.w), k.n, 0.004), ...k.n, 1 - Math.abs(s) / 2);
  }
  for (let r = 0; r + 1 < rings.length; r++)
    for (let s = 0; s < 4; s++) {
      const a = first + r * 5 + s;
      shade.i.push(a, a + 1, a + 6, a, a + 6, a + 5);
    }
}

export interface BoxClay {
  slabs: Heap;
  rods: Heap;
  shade: Heap;
  /** Middle of every arrow and the way it looks at the world (outwards). */
  mid: P3[];
  out: P3[];
}

/** All the clay of a box. */
export function boxClay(b: BoxBoard): BoxClay {
  const { map, shape } = b;
  const slabs = new Heap();
  const rods = new Heap();
  const shade = new Heap();
  const X = lines(shape.w, true, true);
  const Y = lines(shape.h, false, shape.lid);
  const Z = lines(shape.d, true, true);
  const mid: P3[] = [];
  const out: P3[] = [];
  const part = (h: Heap, make: () => void) => {
    const at = h.i.length;
    make();
    h.parts.push([at, h.i.length - at]);
  };
  for (const p of b.pieces) {
    part(slabs, () => slab(slabs, lumps(map, p), X, Y, Z));
    const s0 = shade.i.length;
    part(rods, () => arrow(rods, shade, trail(map, p)));
    shade.parts.push([s0, shade.i.length - s0]);
    const m: P3 = [0, 0, 0];
    const n: P3 = [0, 0, 0];
    for (const c of p.cells) {
      const { f, x, y } = map.cells[c];
      const s = sideOf(map, f);
      const q = spot(s, x + 0.5, y + 0.5, THICK / 2);
      for (let k = 0; k < 3; k++) {
        m[k] += q[k] / p.cells.length;
        n[k] += s.n[k];
      }
    }
    mid.push(m);
    out.push(unit(n));
  }
  return { slabs, rods, shade, mid, out };
}
