// 5.0: what the race roads are made of: boards of a jetty, smooth clay with the marks of the wheels, tiles as in the village.
// Kerbs are clay blocks, one beside the other. Everything is real shape, so that light and shadow fall on it. No page here.

import { ClayWriter } from './crawl';
import type { P3 } from './crawl';
import { lin } from './toy3d';
import type { Spot } from './track';

export type Floor = 'boards' | 'smooth' | 'tiles';

/** Colours of a road. */
export interface Paint {
  floor: Floor;
  /** Two colours of the kerbs, one after the other. */
  kerbs: [string, string];
  /** Shades of the boards or tiles (smooth: the clay, and where wheels have rolled). */
  tones: string[];
  /** Lines between the lanes; they shine by themselves (0 to 1). */
  line: string;
  shine?: number;
  /** Between the boards; below the road. */
  gap: string;
  belly: string;
}

/** Collects points and triangles until it is known how many there are. */
class Heap {
  /** Twelve numbers per point: place, direction, how open, colour, own light, gloss. */
  readonly p: number[] = [];
  readonly index: number[] = [];

  point(at: readonly number[], n: readonly number[], open: number, c: readonly number[], glow: number, gloss: number): number {
    this.p.push(at[0], at[1], at[2], n[0], n[1], n[2], open, c[0], c[1], c[2], glow, gloss);
    return this.p.length / 12 - 1;
  }

  /** Rows of `wide` points each, from point `first` on. */
  sheet(first: number, rows: number, wide: number): void {
    for (let r = 0; r + 1 < rows; r++)
      for (let k = 0; k + 1 < wide; k++) {
        const [a, b] = [first + r * wide + k, first + (r + 1) * wide + k];
        this.index.push(a, b, b + 1, a, b + 1, a + 1);
      }
  }

  done(lo: readonly number[], size: number): { points: ClayWriter; index: Uint16Array } {
    const { p } = this;
    const w = new ClayWriter(p.length / 12, lo, size);
    for (let i = 0; i * 12 < p.length; i++) {
      const o = i * 12;
      w.put(i, p[o], p[o + 1], p[o + 2], p[o + 3], p[o + 4], p[o + 5], p[o + 6]);
      w.color(i, [p[o + 7], p[o + 8], p[o + 9]], p[o + 10], p[o + 11]);
    }
    return { points: w, index: Uint16Array.from(this.index) };
  }
}

/** Half the width of the road, of a kerb, and where the lines between the lanes are. */
interface Sizes {
  wide: number;
  kerb: number;
  lane: number;
}

const LINE = 0.036;

/** Builds the road along `at`, `long` units of it, closed. */
export function pave(at: (w: number) => Spot, long: number, paint: Paint, { wide, kerb, lane }: Sizes, lo: readonly number[], size: number): { points: ClayWriter; index: Uint16Array } {
  const H = new Heap();
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = paint.tones.map((c) => lin(c));
  const [line, gap, belly] = [paint.line, paint.gap, paint.belly].map((c) => lin(c));
  const shine = paint.shine ?? 0;
  /** Beside the kerbs it is a little darker. */
  const open = (u: number) => 0.62 + 0.38 * Math.min(1, (wide - Math.abs(u)) / 0.3);
  const place = (q: Spot, u: number, h: number): P3 => [q.x + q.s[0] * u + q.u[0] * h, q.y + q.s[1] * u + q.u[1] * h, q.z + q.s[2] * u + q.u[2] * h];
  /** A direction from its parts: aside, up, along. */
  const way = (q: Spot, a: number, b: number, c: number): P3 => {
    const l = Math.hypot(a, b, c) || 1;
    return [0, 1, 2].map((e) => (q.s[e] * a + q.u[e] * b + q.t[e] * c) / l) as P3;
  };

  // ---- kerbs and belly: blocks of about one unit ----
  const blocks = Math.round(long / 1.02 / 2) * 2;
  const B = long / blocks;
  const side: [number, number][] = [[1, -0.36], [1, 0.1], [0.8, 0.19], [0.5, 0.215], [0.2, 0.19], [0, 0.1], [0, -0.05]];
  const mid: [number, number] = [0.5, 0.02];
  const colors = paint.kerbs.map((c) => lin(c));
  for (const k of [-1, 1])
    for (let i = 0; i < blocks; i++) {
      const first = H.p.length / 12;
      const c = colors[i % 2];
      [[0, 0.8, -0.8], [0.06, 1, -0.12], [B - 0.06, 1, 0.12], [B, 0.8, 0.8]].forEach(([w, fit, lean]) => {
        const q = at(i * B + w);
        side.forEach(([a, b], j) => {
          const [p, n] = [side[Math.max(0, j - 1)], side[Math.min(side.length - 1, j + 1)]];
          const [da, db] = [(n[0] - p[0]) * kerb, n[1] - p[1]];
          const l = Math.hypot(da, db) || 1;
          const u = wide + (mid[0] + (a - mid[0]) * (b < 0 ? 1 : fit)) * kerb;
          const h = b < 0 ? b : mid[1] + (b - mid[1]) * fit;
          H.point(place(q, u * k, h), way(q, (db / l) * -k * -1, -da / l, lean), b < 0 ? 0.55 : fit < 1 ? 0.6 : 1, c, 0, 0.62);
        });
      });
      H.sheet(first, 4, side.length);
    }
  const under = H.p.length / 12;
  const belts = blocks;
  for (let i = 0; i <= belts; i++) {
    const q = at(i * (long / belts));
    for (const [a, b, na, nb] of [[-1, -0.36, -0.6, -0.8], [0, -0.52, 0, -1], [1, -0.36, 0.6, -0.8]]) H.point(place(q, a * (wide + kerb), b), way(q, na, nb, 0), 0.8, belly, 0, 0.3);
  }
  H.sheet(under, belts + 1, 3);

  // ---- the floor ----
  if (paint.floor === 'smooth') {
    // clay, a little darker where wheels roll all the time
    const cols: [number, number][] = [[-wide, 0], [-wide + 0.14, 0], [-wide + 0.3, 0]];
    for (const c of [-lane * 2, 0, lane * 2]) for (const s of [-0.3, 0.3]) for (const [d, m] of [[-0.13, 0], [-0.04, 1], [0.04, 1], [0.13, 0]]) cols.push([c + s + d, m]);
    cols.push([wide - 0.3, 0], [wide - 0.14, 0], [wide, 0]);
    cols.sort((a, b) => a[0] - b[0]);
    const rows = Math.round(long / 0.55);
    const first = H.p.length / 12;
    const slab = Array.from({ length: Math.ceil(rows / 8) + 1 }, () => 0.96 + 0.08 * rnd());
    for (let r = 0; r <= rows; r++) {
      const q = at((r * long) / rows);
      const x = ((r % rows) / 8) % slab.length;
      const f = slab[Math.floor(x)] + (slab[(Math.floor(x) + 1) % slab.length] - slab[Math.floor(x)]) * (x % 1);
      for (const [u, m] of cols) {
        const c = tones[0].map((v, e) => (v + (tones[1][e] - v) * m) * f);
        H.point(place(q, u, 0.02 + 0.012 * (1 - Math.abs(u) / wide)), way(q, 0, 1, 0), open(u), c, 0, 0.14);
      }
    }
    H.sheet(first, rows + 1, cols.length);
    // seams, and the broken lines
    const strip = (w0: number, w1: number, u0: number, u1: number, h: number, c: readonly number[], glow: number, parts: number, gloss = 0.4) => {
      const f = H.p.length / 12;
      for (let r = 0; r <= parts; r++) {
        const q = at(w0 + ((w1 - w0) * r) / parts);
        for (const u of [u0, u1]) H.point(place(q, u, h + 0.012 * (1 - Math.abs(u) / wide)), way(q, 0, 1, 0), 1, c, glow, gloss);
      }
      H.sheet(f, parts + 1, 2);
    };
    const seams = Math.round(long / 4.4);
    for (let i = 0; i < seams; i++) for (const [a, b] of [[-wide, 0], [0, wide]]) strip((i * long) / seams - 0.018, (i * long) / seams + 0.018, a, b, 0.0245, gap, 0, 1, 0.1);
    const dashes = Math.round(long / 2.05);
    for (let i = 0; i < dashes; i++) for (const k of [-1, 1]) strip((i * long) / dashes, (i * long) / dashes + 1.1, k * lane - LINE, k * lane + LINE, 0.027, line, shine, 3);
    return H.done(lo, size);
  }

  // dark ground under boards or tiles
  const n = Math.round(long / 0.5 / 4) * 4;
  const d = long / n;
  const ground = H.p.length / 12;
  for (let i = 0; i <= n; i++) {
    const q = at(i * d);
    for (const u of [-wide, wide]) H.point(place(q, u, -0.045), way(q, 0, 1, 0), 0.35, gap, 0, 0);
  }
  H.sheet(ground, n + 1, 2);

  /** A slab with round edges from u0 to u1, from w0 to w1. */
  const slab = (w0: number, w1: number, u0: number, u1: number, c: readonly number[], top: number, glow = 0, ends = true) => {
    const f = H.p.length / 12;
    const e = 0.028;
    for (const [w, k] of [[w0, 1], [w0 + e, 0], [w1 - e, 0], [w1, 1]]) {
      const q = at(w);
      for (const [u, j] of ends ? [[u0, 1], [u0 + e, 0], [u1 - e, 0], [u1, 1]] : [[u0, 0], [u1, 0]]) {
        const low = k || j;
        H.point(place(q, u, low ? -0.04 : top), way(q, j ? (u === u0 ? -0.9 : 0.9) : 0, low ? 0.5 : 1, k ? (w === w0 ? -0.9 : 0.9) : 0), low ? 0.5 : open(u), c, glow, 0.36);
      }
    }
    H.sheet(f, 4, ends ? 4 : 2);
  };
  for (let i = 0; i < n; i++) {
    const [w0, w1] = [i * d + 0.014, (i + 1) * d - 0.014];
    const lined = i % 4 < 2;
    if (paint.floor === 'boards') {
      const c = tones[Math.floor(rnd() * tones.length)].map((v) => v * (0.94 + 0.12 * rnd()));
      const top = 0.022 + 0.012 * rnd();
      const cuts = lined ? [-wide, -wide + 0.24, -lane - LINE, -lane + LINE, lane - LINE, lane + LINE, wide - 0.24, wide] : [-wide, -wide + 0.24, wide - 0.24, wide];
      for (let k = 0; k + 1 < cuts.length; k++) {
        const painted = lined && (k === 2 || k === 4);
        slab(w0, w1, cuts[k], cuts[k + 1], painted ? line : c, top, painted ? shine : 0, false);
      }
      // nails
      for (const u of [-wide + 0.13, wide - 0.13])
        for (const w of [w0 + 0.13, w1 - 0.13]) {
          const f = H.p.length / 12;
          const q = at(w);
          for (let a = 0; a < 6; a++) H.point(place({ ...q, x: q.x + q.t[0] * 0.018 * Math.cos((a * Math.PI) / 3), y: q.y + q.t[1] * 0.018 * Math.cos((a * Math.PI) / 3), z: q.z + q.t[2] * 0.018 * Math.cos((a * Math.PI) / 3) }, u + 0.018 * Math.sin((a * Math.PI) / 3), top + 0.004), way(q, 0, 1, 0), 0.8, gap, 0, 0.8);
          for (let a = 1; a < 5; a++) H.index.push(f, f + a, f + a + 1);
        }
      continue;
    }
    // tiles: two in every lane, every second row pushed on by half a tile; between the lanes a line of small ones
    const top = 0.026;
    for (const [a, b] of [[-wide, -lane - 0.05], [-lane + 0.05, lane - 0.05], [lane + 0.05, wide]]) {
      const w = (b - a) / 2;
      const cuts = i % 2 ? [a, a + w * 0.5, a + w * 1.5, b] : [a, a + w, b];
      for (let k = 0; k + 1 < cuts.length; k++) slab(w0, w1, cuts[k] + 0.012, cuts[k + 1] - 0.012, tones[Math.floor(rnd() * tones.length)].map((v) => v * (0.93 + 0.14 * rnd())), top + 0.006 * rnd());
    }
    for (const k of [-1, 1]) slab(w0, w1, k * lane - 0.036, k * lane + 0.036, lined ? line : tones[1], top, lined ? shine : 0);
  }
  return H.done(lo, size);
}
