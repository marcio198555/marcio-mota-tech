// 5.0: the game for the littlest ones: arrows of clay with two eyes lie on a small meadow. A touch, and the arrow giggles,
// wriggles off the way it points and turns into a toy, which hops to the front. Nobody can lose, nothing is counted, there
// is nothing to read. Rules and movement only (no page): a robot plays every board in a test.

import { Board } from './board';
import { Crawler, LIE, Line, dive, rounded } from './crawl';
import type { P3 } from './crawl';
import { RNG, hash32 } from './rng';
import { DX, DY } from './types';
import type { Arrow, Dir, Level } from './types';

/** Width of a stone in the world of the island. */
export const CELL = 0.92;
/** So many boards make a round. */
export const ROUND = 5;

// ---- the boards ----------------------------------------------------------------------------------------------------------

export interface Tiny {
  w: number;
  h: number;
  /** Column and row of every cell, from the tail to the head. */
  a: [number, number][][];
}

/** The first ten boards: every one brings one new thing. */
export const FIRST: readonly Tiny[] = [
  { w: 2, h: 2, a: [[[0, 0], [1, 0]]] },
  { w: 2, h: 2, a: [[[0, 1], [0, 0]], [[1, 0], [1, 1]]] },
  { w: 3, h: 3, a: [[[0, 1], [0, 0]], [[1, 0], [2, 0]], [[2, 2], [1, 2]]] },
  { w: 3, h: 3, a: [[[0, 1], [1, 1]], [[2, 1], [2, 0]]] }, // the first one that is in the way
  { w: 3, h: 3, a: [[[0, 1], [1, 1]], [[2, 1], [2, 0]], [[0, 2], [1, 2]]] },
  { w: 3, h: 3, a: [[[0, 0], [1, 0]], [[2, 0], [2, 1]], [[1, 2], [2, 2]]] },
  { w: 3, h: 3, a: [[[0, 0], [0, 1], [1, 1]], [[2, 1], [2, 0]], [[0, 2], [1, 2]]] },
  { w: 3, h: 4, a: [[[0, 0], [1, 0]], [[2, 1], [2, 0]], [[0, 2], [0, 3]], [[2, 3], [1, 3]]] },
  { w: 4, h: 4, a: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 2], [1, 2]], [[2, 3], [2, 2]], [[2, 0], [3, 0]], [[3, 2], [3, 3]]] },
  { w: 4, h: 4, a: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 2], [1, 2]], [[2, 3], [2, 2]], [[2, 0], [3, 0]], [[3, 2], [3, 3]], [[0, 3], [1, 3]]] },
];

/** Width, height, arrows, how many of them are in each other's way at the beginning. It grows without a word. */
const STEPS: readonly [number, number, number, number][] = [
  [2, 3, 2, 0], [3, 3, 3, 0], [3, 3, 3, 1], [3, 4, 4, 1], [3, 4, 5, 2], [4, 4, 6, 2], [4, 5, 7, 3], [4, 5, 8, 4],
];
export const HIGHEST = STEPS.length - 1;

const levelOf = (t: Tiny, seed: number): Level => ({
  n: 0,
  w: t.w,
  h: t.h,
  shape: 'rect',
  difficulty: 'normal',
  seed,
  cellCount: t.w * t.h,
  arrows: t.a.map((c, id): Arrow => {
    const [p, q] = c.slice(-2);
    const dir = [0, 1, 2, 3].find((d) => DX[d] === q[0] - p[0] && DY[d] === q[1] - p[1]) as Dir;
    return { id, dir, cells: c.map(([x, y]) => y * t.w + x) } as Arrow;
  }),
});

/** A small board of a step: laid backwards, so that it can always be cleared. */
export function tiny(step: number, seed: number): Tiny {
  const [w, h, want, inWay] = STEPS[Math.max(0, Math.min(HIGHEST, step))];
  let best: Tiny | null = null;
  let least = 1e9;
  for (let go = 0; go < 60; go++) {
    const r = new RNG(hash32(seed, step, go));
    const taken = new Set<number>();
    const a: [number, number][][] = [];
    for (let t = 0; t < 90 && a.length < want; t++) {
      // a walk of two or three cells; what it points at must be free now (whoever is laid later leaves earlier)
      const long = r.chance(0.72) ? 2 : 3;
      const c: [number, number][] = [[r.int(w), r.int(h)]];
      if (taken.has(c[0][1] * w + c[0][0])) continue;
      let d = 0;
      for (let k = 1; k < long; k++) {
        d = r.int(4);
        const [x, y] = [c[k - 1][0] + DX[d], c[k - 1][1] + DY[d]];
        if (x < 0 || y < 0 || x >= w || y >= h || taken.has(y * w + x) || c.some((q) => q[0] === x && q[1] === y)) break;
        c.push([x, y]);
      }
      if (c.length < long) continue;
      let [x, y] = c[c.length - 1];
      let open = true;
      for (;;) {
        x += DX[d];
        y += DY[d];
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        if (taken.has(y * w + x) || c.some((q) => q[0] === x && q[1] === y)) open = false;
      }
      if (!open) continue;
      c.forEach((q) => taken.add(q[1] * w + q[0]));
      a.push(c);
    }
    const t: Tiny = { w, h, a: a.reverse() };
    const stuck = t.a.length - new Board(levelOf(t, 0)).freeArrows().length;
    const v = (want - a.length) * 10 + Math.abs(stuck - inWay) * 3 + (w * h - taken.size) * 0.2;
    if (v < least) [least, best] = [v, t];
    if (least < 1.2) break;
  }
  return best as Tiny;
}

// ---- the arrows with eyes ------------------------------------------------------------------------------------------------

export interface Worm {
  id: number;
  body: Crawler;
  color: number;
  /** Way of its tail along its line (cells), speed. */
  s: number;
  v: number;
  state: 'sky' | 'lie' | 'go' | 'bump' | 'pop' | 'gone';
  t: number;
  at: number;
  /** Height while it falls from the sky, or hops (the game wants to show it). */
  high: number;
  /** At this way its head is over the edge and it turns into a toy. */
  edge: number;
  room: number;
  by: number;
  /** How strongly it wriggles. */
  wag: number;
  /** Seconds since somebody ran into it, or since it hopped to show itself (9: long ago). */
  hit: number;
  hop: number;
  fresh: boolean;
  told: boolean;
}

export type NestEvent = { what: 'land'; id: number } | { what: 'go'; id: number } | { what: 'pop'; id: number; x: number; z: number; n: number } | { what: 'stuck'; id: number; by: number } | { what: 'knock'; id: number; by: number } | { what: 'show'; id: number } | { what: 'clear' };

const G = 26;

export class Nest {
  readonly level: Level;
  readonly board: Board;
  readonly worms: Worm[] = [];
  state: 'come' | 'play' | 'clear' = 'come';
  clock = 0;
  /** Touches on arrows that could not leave. */
  bumps = 0;
  /** Seconds without a touch. */
  idle = 0;
  /** The arrow that shows itself, and how often it has. */
  shown = 0;
  on: (e: NestEvent) => void = () => {};
  private out = 0;
  private now = 0;
  readonly ready: number;

  constructor(
    readonly tiny: Tiny,
    colors: readonly (readonly number[])[],
    seed = 1,
  ) {
    const level = (this.level = levelOf(tiny, seed));
    this.board = new Board(level);
    const { w, h } = level;
    level.arrows.forEach((a, i) => {
      const flat = rounded(a.cells.map((c) => [(c % w) - (w - 1) / 2, Math.floor(c / w) - (h - 1) / 2]), LIE);
      const long = new Line(flat).long;
      const head = a.cells[a.cells.length - 1];
      let [x, y] = [head % w, Math.floor(head / w)];
      let cells = 0;
      while (x >= 0 && y >= 0 && x < w && y < h) {
        x += DX[a.dir];
        y += DY[a.dir];
        cells++;
      }
      const line = new Line(dive(flat, cells + 1.6, 0, 0));
      const color = (hash32(seed, 77) + i) % colors.length;
      const worm: Worm = { id: a.id, body: null as unknown as Crawler, color, s: 0, v: 0, state: 'sky', t: 0, at: 0.35 + i * 0.17, high: 6.5, edge: cells + 0.15, room: 0, by: -1, wag: 0, hit: 9, hop: 9, fresh: true, told: false };
      // it wriggles like a worm: a wave runs along it
      const lay = {
        at: (s: number, o: Float32Array): void => {
          line.at(s, o);
          const q = worm.wag * 0.085 * Math.sin(s * 4.4 - this.now * 19) * Math.min(1, Math.max(0, s - worm.s + 0.5));
          o[0] += (o[4] * o[8] - o[5] * o[7]) * q;
          o[2] += (o[3] * o[7] - o[4] * o[6]) * q;
        },
      };
      worm.body = new Crawler(lay, long, colors[color], 0.12);
      worm.body.lay(0);
      this.worms.push(worm);
    });
    this.ready = 0.35 + level.arrows.length * 0.17 + 0.75;
  }

  get left(): number {
    return this.board.remaining;
  }

  /** The arrow nearest to a place of the board (cells from its middle), not farther than a cell and a bit. */
  near(x: number, z: number): Worm | null {
    const { w, h } = this.level;
    let best: Worm | null = null;
    let least = 1.15;
    for (const q of this.worms) {
      if (q.state !== 'lie' && q.state !== 'bump') continue;
      const cells = this.board.get(q.id)?.cells ?? [];
      cells.forEach((c, i) => {
        const a = [(c % w) - (w - 1) / 2, Math.floor(c / w) - (h - 1) / 2];
        const n = cells[Math.min(cells.length - 1, i + 1)];
        const b = [(n % w) - (w - 1) / 2, Math.floor(n / w) - (h - 1) / 2];
        const [ux, uz] = [b[0] - a[0], b[1] - a[1]];
        const k = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1)));
        const d = Math.hypot(x - a[0] - ux * k, z - a[1] - uz * k);
        if (d < least) [least, best] = [d, q];
      });
    }
    return best;
  }

  /** The child touches an arrow. */
  touch(q: Worm): void {
    this.idle = 0;
    if (this.state !== 'play' || q.state !== 'lie') return;
    q.t = 0;
    if (this.board.canLeave(q.id)) {
      this.board.remove(q.id);
      q.state = 'go';
      q.v = 0.6;
      this.bumps = 0;
      this.shown = 0;
      this.on({ what: 'go', id: q.id });
      return;
    }
    // somebody is in its way: it stretches there, a soft bump, and back
    const [n, by] = this.way(q.id);
    q.state = 'bump';
    q.room = 0.24 + n;
    q.by = by;
    q.told = false;
    this.bumps++;
    this.on({ what: 'stuck', id: q.id, by });
  }

  /** Free cells before the head, and who lies there. */
  private way(id: number): [number, number] {
    const a = this.board.get(id);
    if (!a) return [0, -1];
    const { w, h } = this.level;
    const c = a.cells[a.cells.length - 1];
    let [x, y] = [c % w, Math.floor(c / w)];
    for (let n = 0; ; n++) {
      x += DX[a.dir];
      y += DY[a.dir];
      if (x < 0 || y < 0 || x >= w || y >= h) return [n, -1];
      const o = this.board.owner[y * w + x];
      if (o >= 0) return [n, o];
    }
  }

  /** One that can leave hops: « take me! » */
  show(): Worm | null {
    const free = this.worms.filter((q) => q.state === 'lie' && this.board.canLeave(q.id));
    const q = free[this.shown % Math.max(1, free.length)];
    if (!q) return null;
    q.hop = 0;
    this.shown++;
    this.on({ what: 'show', id: q.id });
    return q;
  }

  step(dt: number): void {
    this.now += dt;
    this.clock += dt;
    this.idle += dt;
    if (this.state === 'come' && this.clock > this.ready) {
      this.state = 'play';
      this.idle = 0;
    }
    if (this.state === 'play' && this.idle > 6) {
      this.idle = 2.6; // again in a moment
      this.show();
    }
    for (const q of this.worms) {
      q.t += dt;
      q.hit += dt;
      q.hop += dt;
      const was = q.s;
      if (q.state === 'sky') {
        if (this.clock < q.at) continue;
        q.v += G * dt;
        q.high -= q.v * dt;
        q.wag = 0.5;
        if (q.high <= 0) {
          q.high = 0;
          q.v = 0;
          q.state = 'lie';
          q.t = 0;
          this.on({ what: 'land', id: q.id });
        }
      } else if (q.state === 'go') {
        q.v = Math.min(5.2, q.v + 9 * dt);
        q.s += q.v * dt;
        q.wag += (1 - q.wag) * Math.min(1, dt * 14);
        if (q.s >= q.edge) {
          q.state = 'pop';
          q.t = 0;
          const e = q.body.head;
          this.on({ what: 'pop', id: q.id, x: e[0], z: e[2], n: this.out++ });
          if (!this.board.remaining && this.worms.every((o) => o.state === 'pop' || o.state === 'gone')) {
            this.state = 'clear';
            this.on({ what: 'clear' });
          }
        }
      } else if (q.state === 'pop') {
        q.s += q.v * dt * 0.5;
        if (q.t > 0.22) q.state = 'gone';
      } else if (q.state === 'bump') {
        // there and back in 0.55 seconds (a longer way takes a little longer)
        const long = 0.5 + q.room * 0.18;
        const u = q.t / long;
        q.s = u < 0.42 ? q.room * Math.sin((u / 0.42) * (Math.PI / 2)) : q.room * Math.max(0, 1 - (u - 0.42) / 0.5) ** 2;
        q.wag = 0.35;
        if (!q.told && u >= 0.4) {
          q.told = true;
          const o = this.worms.find((k) => k.id === q.by);
          if (o) o.hit = 0;
          this.on({ what: 'knock', id: q.id, by: q.by });
        }
        if (u >= 1) {
          q.s = 0;
          q.state = 'lie';
          if (this.bumps >= 2) this.show();
        }
      } else if (q.state === 'lie') {
        const w = q.hit < 0.7 ? 1 - q.hit / 0.7 : q.hop < 0.7 ? 0.7 : 0;
        q.wag += (w - q.wag) * Math.min(1, dt * 10);
        q.high = q.hop < 0.62 ? 0.42 * Math.abs(Math.sin((q.hop / 0.62) * 2 * Math.PI)) * (1 - q.hop) : 0;
      }
      if (q.s !== was || q.wag > 0.02) q.fresh = true;
    }
  }
}

/** Middle of the board's cells in the world of the meadow (x to the right, z towards the player). */
export const middleOf = (c: P3): [number, number] => [c[0] * CELL, c[2] * CELL];
