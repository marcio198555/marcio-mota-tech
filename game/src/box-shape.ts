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
/** The arrow: radius of its rod, half width of the feathers at its tail (5.0: instead of a ball), half width and length of its head. */
const ROD = 0.118;
const VANE = 0.306;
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
      // at a corner of the box the bridge is mitred as soon as one of the two cells is
      const cut = [1, 3].filter((d) => edge[d] && !(mine[d] && own.has(map.step(under, d))));
      add(f, u0, u1, v1, y + 1 + IN, cut);
      if (mine[1] && !edge[1] && own.has(map.step(under, 1))) add(f, u1, x + 1 + IN, v1, y + 1 + IN, []);
    }
  }
  return out;
}

const smax = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

// The field is read about two million times for a big box, so it works on plain numbers (no lists, no objects) and
// takes the root itself: `Math.hypot` is several times slower. What comes out is the same.

/** The lumps of one arrow as plain numbers: middle and half size (six numbers per lump), then its cuts (four each). */
interface Flat {
  n: number;
  box: Float64Array;
  /** Where the cuts of a lump start in `cut` (counted in cuts); one more entry at the end. */
  from: Int32Array;
  cut: Float64Array;
  /** Room to work: how far every lump is at the last point that was asked with `fieldAll`, and a short list of lumps. */
  far: Float64Array;
  near: Int32Array;
}

function flat(ls: readonly Lump[]): Flat {
  const n = ls.length;
  const box = new Float64Array(n * 6);
  const from = new Int32Array(n + 1);
  const cuts: number[] = [];
  ls.forEach((l, i) => {
    box.set(l.c, i * 6);
    box.set(l.h, i * 6 + 3);
    from[i] = cuts.length / 4;
    for (const q of l.cuts) cuts.push(q[0], q[1], q[2], q[3]);
  });
  from[n] = cuts.length / 4;
  return { n, box, from, cut: Float64Array.from(cuts), far: new Float64Array(n), near: new Int32Array(n) };
}

/** How far the lump `l` is from a point; the caller has checked that it is nearer than `m - ROUND`. */
function lump(f: Flat, l: number, a: number, b: number, e: number, m: number, x: number, y: number, z: number): number {
  let d = m - ROUND;
  if (m > 0) {
    const a0 = a > 0 ? a : 0;
    const b0 = b > 0 ? b : 0;
    const e0 = e > 0 ? e : 0;
    d = Math.sqrt(a0 * a0 + b0 * b0 + e0 * e0) - ROUND;
  }
  const cut = f.cut;
  for (let q = f.from[l] * 4, end = f.from[l + 1] * 4; q < end; q += 4) d = smax(d, cut[q] * x + cut[q + 1] * y + cut[q + 2] * z + cut[q + 3], 0.13);
  return d;
}

/** The field at a point: how far the nearest lump is (below 0: inside the clay). It also notes how far every lump is, for `nearby`. */
function fieldAll(f: Flat, x: number, y: number, z: number): number {
  let best = 9;
  const { box, far } = f;
  for (let l = 0, o = 0; l < f.n; l++, o += 6) {
    const a = Math.abs(x - box[o]) - box[o + 3];
    const b = Math.abs(y - box[o + 1]) - box[o + 4];
    const e = Math.abs(z - box[o + 2]) - box[o + 5];
    const m = a > b ? (a > e ? a : e) : b > e ? b : e;
    far[l] = m - ROUND;
    if (m - ROUND >= best) continue;
    const d = lump(f, l, a, b, e, m, x, y, z);
    if (d < best) best = d;
  }
  return best;
}

/**
 * After `fieldAll` at a point with the value `d0`: keeps the lumps that can be the nearest one anywhere within `reach`
 * of that point, and says how many. The field changes by at most the way gone, and a lump is never nearer than `far`
 * says, so a lump that is further than `d0 + 2 * reach` now cannot be the nearest one there. Nothing is lost.
 */
function nearby(f: Flat, d0: number, reach: number): number {
  let n = 0;
  const limit = d0 + 2 * reach + 1e-9;
  for (let l = 0; l < f.n; l++) if (f.far[l] <= limit) f.near[n++] = l;
  return n;
}

/** The field at a point, asked only of the first `n` lumps of the short list. */
function fieldNear(f: Flat, n: number, x: number, y: number, z: number): number {
  let best = 9;
  const { box, near } = f;
  for (let i = 0; i < n; i++) {
    const l = near[i];
    const o = l * 6;
    const a = Math.abs(x - box[o]) - box[o + 3];
    const b = Math.abs(y - box[o + 1]) - box[o + 4];
    const e = Math.abs(z - box[o + 2]) - box[o + 5];
    const m = a > b ? (a > e ? a : e) : b > e ? b : e;
    if (m - ROUND >= best) continue;
    const d = lump(f, l, a, b, e, m, x, y, z);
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
  const fl = flat(ls);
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
  // Along one line of the net only the lumps near that line are asked. The others are further away than the widest
  // mesh of the net, and so far from the surface the exact distance is never used: only that it is outside.
  const widest = (a: number[]) => a.reduce((m, v, q) => (q ? Math.max(m, v - a[q - 1]) : m), 0);
  const limit = Math.max(widest(xs), widest(ys), widest(zs)) + 1e-6;
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) {
      let few = 0;
      for (let l = 0, o = 0; l < fl.n; l++, o += 6) {
        const b = Math.abs(ys[j] - fl.box[o + 1]) - fl.box[o + 4];
        const e = Math.abs(zs[k] - fl.box[o + 2]) - fl.box[o + 5];
        if ((b > e ? b : e) - ROUND < limit) fl.near[few++] = l;
      }
      for (let i = 0; i < nx; i++) val[at(i, j, k)] = few ? fieldNear(fl, few, xs[i], ys[j], zs[k]) : 9;
    }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const E = 0.004;
  // inside the clay or not, for every point of the net: most cells of the net lie wholly inside or wholly outside,
  // and those are left at once (the surface crosses a cell only if its eight corners are not all on the same side)
  const inside = new Uint8Array(nx * ny * nz);
  for (let q = 0; q < inside.length; q++) inside[q] = val[q] < 0 ? 1 : 0;
  const [sy, sz] = [nx, nx * ny];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k);
        const corners = inside[o] + inside[o + 1] + inside[o + sy] + inside[o + sy + 1] + inside[o + sz] + inside[o + sz + 1] + inside[o + sz + sy] + inside[o + sz + sy + 1];
        if (corners === 0 || corners === 8) continue;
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
        // The point is pulled onto the surface in two steps. It goes at most three times as far as it is from the
        // surface now (the field never changes faster than the way gone), so only the lumps within that reach are asked.
        const d0 = fieldAll(fl, px, py, pz);
        const few = nearby(fl, d0, 3 * Math.abs(d0) + E);
        for (let r = 0; r < 3; r++) {
          gx = fieldNear(fl, few, px + E, py, pz) - fieldNear(fl, few, px - E, py, pz);
          gy = fieldNear(fl, few, px, py + E, pz) - fieldNear(fl, few, px, py - E, pz);
          gz = fieldNear(fl, few, px, py, pz + E) - fieldNear(fl, few, px, py, pz - E);
          const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
          gx /= l;
          gy /= l;
          gz /= l;
          if (r === 2) break;
          const d = r ? fieldNear(fl, few, px, py, pz) : d0;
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
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k);
        const s = inside[o] === 1;
        if (j && k && inside[o] !== inside[o + 1]) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[o], id[at(i, j - 1, k)], !s);
        if (i && k && inside[o] !== inside[o + sy]) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[o], id[at(i - 1, j, k)], s);
        if (i && j && inside[o] !== inside[o + sz]) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[o], id[at(i - 1, j, k)], !s);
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

/**
 * Rings around a line, closed at both ends; the normals come from the triangles.
 * `square`: 2 = round rings, more = rings with straighter sides and rounder corners.
 */
function lathe(heap: Heap, knots: readonly { p: P3; n: P3; t: P3; w: number; h: number }[], seg: number, square = 2): void {
  const bend = (x: number): number => (square === 2 ? x : Math.sign(x) * Math.abs(x) ** (2 / square));
  const first = heap.points;
  const m = knots.length;
  for (const k of knots) {
    const side = unit(cross(k.t, k.n));
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * 2 * Math.PI;
      const p = add(add(k.p, side, bend(Math.cos(a)) * k.w), k.n, bend(Math.sin(a)) * k.h);
      heap.v.push(...p, 0, 0, 0, 0);
    }
  }
  const from = heap.i.length;
  for (let r = 0; r + 1 < m; r++)
    for (let s = 0; s < seg; s++) {
      const a = first + r * seg + s;
      const b = first + r * seg + ((s + 1) % seg);
      heap.i.push(a, b + seg, b, a, a + seg, b + seg);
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

/** Rod and head, the feathers (a clay of their own), and the soft shadow they throw on the slab (last number: how dark, 1 in the middle to 0 outside). */
function arrow(rods: Heap, vanes: Heap, shade: Heap, line: Knot[]): void {
  const m = line.length;
  const way = (k: number): P3 => unit(sub(line[Math.min(m - 1, k + 1)].p, line[Math.max(0, k - 1)].p));
  const flat = 0.86; // a little pressed
  const t0 = unit(sub(line[1].p, line[0].p));
  // 5.0: two swept feathers, as on the flat boards (gl.ts): thin leaves that run along the shaft, straight outside, slanted
  // in front and behind. They are laid ring by ring from the shaft outwards: [how far out, middle along the shaft, half
  // their length, half their thickness]
  const n0 = line[0].n;
  const s0 = unit(cross(t0, n0));
  const leaf: [number, number, number, number][] = [
    [0, 0.075, 0.19, 0.075],
    [0.1, 0.01, 0.19, 0.072],
    [0.19, -0.05, 0.188, 0.064],
    [0.25, -0.09, 0.182, 0.055],
    [0.283, -0.111, 0.17, 0.042],
    [0.3, -0.121, 0.148, 0.022],
    [0.306, -0.124, 0.12, 0.003],
  ];
  for (const k of [1, -1]) {
    const t = s0.map((v) => v * k) as P3;
    lathe(vanes, leaf.map(([x, z, w, h]) => ({ p: add(add(line[0].p, t, x), t0, z), n: n0, t, w, h })), 14, 3);
  }
  const t1 = unit(sub(line[m - 1].p, line[m - 2].p));
  const end = line[m - 1];
  const rod = line.map((k, q) => ({ p: k.p, n: k.n, t: way(q), w: ROD, h: ROD * flat }));
  // its round end between the feathers
  rod.unshift(...[[-0.17, 0.01], [-0.163, 0.062], [-0.14, 0.092], [-0.1, 0.112]].map(([z, w]) => ({ p: add(line[0].p, t0, z), n: n0, t: t0, w, h: w * flat })));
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
  const rings: { p: P3; n: P3; t: P3; w: number; d?: number }[] = []; // d: how dark, 1 if not said
  const R = ROD + 0.12;
  // (lighter behind the feathers: a dark spot between them looked like a hole)
  for (const [z, w, d] of [[-0.4, 0.2, 0], [-0.33, VANE + 0.03, 0.34], [-0.2, VANE + 0.09, 0.5], [0, VANE + 0.07, 0.72], [0.14, 0.29, 0.9], [0.28, R, 1]]) rings.push({ p: add(line[0].p, t0, z), n: n0, t: t0, w, d });
  for (let k = 1; k < m - 1; k++) rings.push({ p: line[k].p, n: line[k].n, t: way(k), w: R });
  rings.push({ p: add(end.p, t1, -0.26), n: end.n, t: t1, w: R });
  rings.push({ p: add(end.p, t1, -0.15), n: end.n, t: t1, w: HEAD + 0.09 });
  rings.push({ p: add(end.p, t1, 0), n: end.n, t: t1, w: HEAD + 0.1 });
  rings.push({ p: add(end.p, t1, HEAD_L + 0.05), n: end.n, t: t1, w: 0.1 });
  const first = shade.points;
  for (const k of rings) {
    const side = unit(cross(k.t, k.n));
    for (let s = -2; s <= 2; s++) shade.v.push(...add(add(k.p, side, (s / 2) * k.w), k.n, 0.004), ...k.n, (1 - Math.abs(s) / 2) * (k.d ?? 1));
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
  /** 5.0: the feathers at the tails. */
  vanes: Heap;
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
  const vanes = new Heap();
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
    const v0 = vanes.i.length;
    part(rods, () => arrow(rods, vanes, shade, trail(map, p)));
    vanes.parts.push([v0, vanes.i.length - v0]);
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
  return { slabs, rods, vanes, shade, mid, out };
}
