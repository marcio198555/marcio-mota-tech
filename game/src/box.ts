// 4.0: a board on the outside of a box: four sides that go round, and a lid. The rule is the one of the flat boards:
// an arrow leaves when nothing stands straight ahead of its head, on its own side of the box. Bodies may bend round the
// corners, so the sides depend on each other. Boxes are built backwards, arrow by arrow, like the flat boards: every
// box can be opened, whatever free arrow the player takes first.

import { RNG } from './rng';

export interface BoxShape {
  /** Cells from left to right, from front to back, from top to bottom. */
  w: number;
  d: number;
  h: number;
  lid: boolean;
}

export interface Cell {
  /** 0 front, 1 right, 2 back, 3 left (seen from outside, each from its left to its right), 4 lid (its lower edge is the front). */
  f: number;
  x: number;
  y: number;
}

export interface Piece {
  id: number;
  /** From the tail to the head. */
  cells: number[];
  /** 0 up, 1 right, 2 down, 3 left: seen on the side of its head. */
  dir: number;
}

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/** The cells of a box and how they hang together. */
export class BoxMap {
  readonly cells: Cell[] = [];
  private readonly at = new Map<number, number>();

  constructor(readonly shape: BoxShape) {
    for (let f = 0; f < (shape.lid ? 5 : 4); f++)
      for (let y = 0; y < this.high(f); y++)
        for (let x = 0; x < this.wide(f); x++) {
          this.at.set(f * 4096 + y * 64 + x, this.cells.length);
          this.cells.push({ f, x, y });
        }
  }

  wide(f: number): number {
    return f === 1 || f === 3 ? this.shape.d : this.shape.w;
  }

  high(f: number): number {
    return f === 4 ? this.shape.d : this.shape.h;
  }

  id(f: number, x: number, y: number): number {
    if (x < 0 || y < 0 || x > 63) return -1;
    return this.at.get(f * 4096 + y * 64 + x) ?? -1;
  }

  // Making a box asks for the neighbour of a cell and for what lies straight ahead of it millions of times. Both
  // never change for a box, so they are worked out once and then only read: a box is made several times faster.
  private steps: Int16Array | null = null;
  private rays: (readonly number[])[] | null = null;

  /** The next cell in this direction, also round a corner; -1 at the open edge. */
  step(c: number, d: number): number {
    if (c < 0) return -1;
    if (!this.steps) {
      const t = new Int16Array(this.cells.length * 4);
      for (let k = 0; k < this.cells.length; k++) for (let e = 0; e < 4; e++) t[k * 4 + e] = this.stepOf(k, e);
      this.steps = t;
    }
    return this.steps[c * 4 + d];
  }

  private stepOf(c: number, d: number): number {
    const { f, x, y } = this.cells[c];
    const { w, d: deep, lid } = this.shape;
    const here = this.id(f, x + DX[d], y + DY[d]);
    if (here >= 0) return here;
    if (f < 4) {
      if (d === 1) return this.id((f + 1) % 4, 0, y);
      if (d === 3) return this.id((f + 3) % 4, this.wide((f + 3) % 4) - 1, y);
      if (d === 0 && lid) return f === 0 ? this.id(4, x, deep - 1) : f === 1 ? this.id(4, w - 1, deep - 1 - x) : f === 2 ? this.id(4, w - 1 - x, 0) : this.id(4, 0, x);
      return -1;
    }
    return d === 2 ? this.id(0, x, 0) : d === 1 ? this.id(1, deep - 1 - y, 0) : d === 0 ? this.id(2, w - 1 - x, 0) : this.id(3, y, 0);
  }

  /** Everything straight ahead on the same side, up to its edge. The list is shared: read it, never change it. */
  ray(c: number, d: number): readonly number[] {
    if (!this.rays) {
      const all: (readonly number[])[] = [];
      for (let k = 0; k < this.cells.length; k++) for (let e = 0; e < 4; e++) all.push(this.rayOf(k, e));
      this.rays = all;
    }
    return this.rays[c * 4 + d];
  }

  private rayOf(c: number, d: number): number[] {
    const { f, x, y } = this.cells[c];
    const out: number[] = [];
    for (let k = 1; ; k++) {
      const n = this.id(f, x + DX[d] * k, y + DY[d] * k);
      if (n < 0) return out;
      out.push(n);
    }
  }
}

export class BoxBoard {
  readonly map: BoxMap;
  /** Which arrow lies on a cell; -1: none (any more). */
  readonly owner: Int16Array;
  readonly gone: boolean[];
  left: number;

  constructor(
    readonly shape: BoxShape,
    readonly pieces: readonly Piece[],
    map = new BoxMap(shape),
  ) {
    this.map = map;
    this.owner = new Int16Array(map.cells.length).fill(-1);
    for (const p of pieces) for (const c of p.cells) this.owner[c] = p.id;
    this.gone = pieces.map(() => false);
    this.left = pieces.length;
  }

  /** The first arrow in the way; -1: the way is free. */
  blocker(i: number): number {
    const p = this.pieces[i];
    for (const c of this.map.ray(p.cells[p.cells.length - 1], p.dir)) if (this.owner[c] >= 0 && this.owner[c] !== i) return this.owner[c];
    return -1;
  }

  free(i: number): boolean {
    return !this.gone[i] && this.blocker(i) < 0;
  }

  take(i: number): void {
    if (this.gone[i]) return;
    this.gone[i] = true;
    this.left--;
    for (const c of this.pieces[i].cells) this.owner[c] = -1;
  }

  frees(): number[] {
    return this.pieces.filter((p) => this.free(p.id)).map((p) => p.id);
  }

  /** All arrows that are left, in an order in which they can leave. */
  rest(): number[] {
    const b = new BoxBoard(this.shape, this.pieces, this.map);
    this.gone.forEach((g, i) => g && b.take(i));
    const out: number[] = [];
    for (;;) {
      const f = b.frees();
      if (!f.length) return out;
      for (const i of f) {
        b.take(i);
        out.push(i);
      }
    }
  }

  /** Arrows that must leave before `i` can, and `i` itself. */
  needs(i: number, out = new Set<number>()): Set<number> {
    if (out.has(i) || this.gone[i]) return out;
    out.add(i);
    const p = this.pieces[i];
    for (const c of this.map.ray(p.cells[p.cells.length - 1], p.dir)) if (this.owner[c] >= 0 && this.owner[c] !== i) this.needs(this.owner[c], out);
    return out;
  }
}

/** One try: arrows laid backwards from the last one that leaves to the first. Holes are cells that no arrow could cover. */
function lay(map: BoxMap, rng: RNG, longest: number): { pieces: Piece[]; holes: number } {
  const n = map.cells.length;
  const owner = new Int16Array(n).fill(-1);
  const pieces: Piece[] = [];
  let rem = n;
  const empty = (c: number) => c >= 0 && owner[c] < 0;
  const around = (c: number): number => (empty(map.step(c, 0)) ? 1 : 0) + (empty(map.step(c, 1)) ? 1 : 0) + (empty(map.step(c, 2)) ? 1 : 0) + (empty(map.step(c, 3)) ? 1 : 0);
  for (;;) {
    // a head may only look at cells of arrows that are laid already: they leave later than ... no: those laid LATER must not stand in its way
    const cand: { c: number; d: number; deps: number }[] = [];
    for (let c = 0; c < n; c++) {
      if (owner[c] >= 0) continue;
      for (let d = 0; d < 4; d++) {
        if (!empty(map.step(c, (d + 2) % 4))) continue;
        const ray = map.ray(c, d);
        // nothing empty straight ahead; `deps`: how many different arrows stand there (counted without making lists)
        let deps = 0;
        let clear = true;
        for (let i = 0; i < ray.length; i++) {
          const o = owner[ray[i]];
          if (o < 0) {
            clear = false;
            break;
          }
          let seen = false;
          for (let j = 0; j < i; j++)
            if (owner[ray[j]] === o) {
              seen = true;
              break;
            }
          if (!seen) deps++;
        }
        if (!clear) continue;
        cand.push({ c, d, deps });
      }
    }
    if (!cand.length) break;
    const held = cand.filter((k) => k.deps > 0);
    const open = cand.filter((k) => !k.deps);
    const pool = !held.length ? open : !open.length ? held : rng.chance(0.16) ? open : held;
    // cells in tight corners first, so that no single cell stays behind
    const pick = pool[rng.weighted(pool.map((k) => (1 + Math.min(4, k.deps)) * (around(k.c) === 1 ? 5 : 1)))];
    const id = pieces.length;
    const path = [pick.c];
    owner[pick.c] = id;
    let cur = map.step(pick.c, (pick.d + 2) % 4);
    owner[cur] = id;
    path.push(cur);
    rem -= 2;
    const want = rng.range(3, longest);
    for (;;) {
      const next = [0, 1, 2, 3].map((d) => map.step(cur, d)).filter(empty);
      if (!next.length) break;
      const lonely = next.find((m) => around(m) === 0);
      if (lonely === undefined && path.length >= want) break;
      cur = lonely ?? next[rng.weighted(next.map((m) => 5 - around(m)))];
      owner[cur] = id;
      rem--;
      path.push(cur);
      if (path.length > longest + 3) break;
    }
    pieces.push({ id, cells: path.reverse(), dir: pick.d });
  }
  return { pieces, holes: rem };
}

/** A box without a single hole: always the same one for the same seed. */
export function makeBox(shape: BoxShape, seed: number, longest = 7): BoxBoard {
  const map = new BoxMap(shape);
  let best: { pieces: Piece[]; score: number } | null = null;
  for (let k = 0; k < 400; k++) {
    const rng = new RNG((seed * 7919 + k * 104729) >>> 0);
    const { pieces, holes } = lay(map, rng, longest);
    if (holes) continue;
    const b = new BoxBoard(shape, pieces, map);
    const all = b.rest();
    if (all.length !== pieces.length) continue; // two arrows that wait for each other: cannot happen, but never show it
    // good boxes: several bends round corners, few arrows free at the start, but one on the side the player sees first
    const free = b.frees();
    const front = free.filter((i) => map.cells[pieces[i].cells[pieces[i].cells.length - 1]].f === 0).length;
    const bent = pieces.filter((p) => new Set(p.cells.map((c) => map.cells[c].f)).size > 1).length;
    const long = pieces.reduce((s, p) => s + p.cells.length, 0) / pieces.length;
    // all four colours, about equally often
    const each = [0, 0, 0, 0];
    for (const p of pieces) each[p.dir] += p.cells.length;
    const even = (Math.min(...each) / map.cells.length) * 14;
    const score = even + bent * 0.7 + long - Math.abs(free.length - Math.max(3, pieces.length * 0.18)) * 0.5 - (front ? 0 : 6);
    if (!best || score > best.score) best = { pieces, score };
    if (k > 90 && best) break;
  }
  if (!best) return makeBox(shape, seed + 1, longest);
  return new BoxBoard(shape, best.pieces, map);
}
