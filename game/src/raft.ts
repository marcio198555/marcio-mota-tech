// 5.0: the raft: a board of arrows as big as the toys, on a raft of wooden tiles that bob on the sea. The player's toy runs
// about on it and jumps onto an arrow: off it crawls, over the edge and into the water, if nothing lies in its way.
// Rules and movement only (no drawing, no page), so that a robot can play every raft in a test.

import type { Step } from './difficulty';
import { Board } from './board';
import { Crawler, LIE, Line, dive, rounded } from './crawl';
import type { P3 } from './crawl';
import { generateOnce } from './gen';
import type { GenParams } from './gen';
import { Hero } from './hero';
import type { Place } from './hero';
import { RNG, hash32 } from './rng';
import { buildMask } from './shapes';
import { DX, DY } from './types';
import type { Level, ShapeName } from './types';

/** Width of a tile in the world of the island, and how high the wood stands over the calm sea. */
export const TILE = 0.84;
export const DECK = 0.3;
/** Seconds of dizziness after an arrow that could not leave. */
export const DIZZY = 0.7;
export const RAFTS = 60;

// ---- the boards ----------------------------------------------------------------------------------------------------------

const SIZES: readonly (readonly [number, number, number])[] = [
  // from raft, width, height
  // (narrow and long: a phone is held upright, so the tiles stay big)
  [1, 3, 4], [2, 4, 4], [3, 4, 5], [5, 4, 6], [8, 5, 6], [14, 5, 7], [24, 6, 7], [36, 6, 8], [50, 6, 9],
];
const SHAPES: readonly ShapeName[] = ['rect', 'plus', 'rect', 'round', 'ring', 'hexagon', 'rect', 'diamond', 'heart', 'frame', 'round', 'hourglass'];

/** Which raft of the medium row this one is built like: easy grows half as fast, hard and expert start further on. */
const AHEAD: readonly number[] = [0, 0, 16, 36];

export function raftParams(n: number, seed = 0, step: Step = 1): GenParams {
  const m = step === 0 ? Math.ceil(n / 2) : n + AHEAD[step];
  let k = 0;
  while (k + 1 < SIZES.length && m >= SIZES[k + 1][0]) k++;
  const [, w, h] = SIZES[k];
  const shape = m < 6 ? 'rect' : SHAPES[n % SHAPES.length];
  const big = shape === 'rect' ? 0 : 1; // other shapes have fewer cells
  return {
    n,
    w: Math.min(7, w + big),
    h: Math.min(9, h + big),
    shape,
    difficulty: 'normal',
    lenMin: 2,
    lenMax: m < 3 ? 2 : m < 12 ? 3 : m < 30 ? 4 : 5,
    freeTarget: Math.max(step === 3 ? 0.2 : 0.3, 0.62 - m * 0.008),
    straight: 0.6,
    seed: step === 1 ? hash32(seed, n, 0x5af7) : hash32(seed, n, 0x5af7, step),
  };
}

/** The raft with this number; the same on every phone (never change this once it is out). */
export function raftLevel(n: number, seed = 0, step: Step = 1): Level {
  const p = raftParams(n, seed, step);
  let best: Level | null = null;
  let least = Infinity;
  for (let i = 0; i < 12; i++) {
    const l = generateOnce(p, hash32(p.seed, i));
    const cells = l.arrows.reduce((a, x) => a + x.cells.length, 0);
    const b = new Board(l);
    // empty tiles are dull, and so are moments with only one free arrow
    let v = (l.cellCount - cells) * 1.4;
    while (b.remaining > 1) {
      const free = b.freeArrows();
      if (!free.length) break;
      if (free.length === 1) v += 1.2;
      b.remove(b.bestHint());
    }
    if (b.remaining > 1) continue;
    if (v < least) [least, best] = [v, l];
  }
  return best as Level;
}

/** Middle of a cell on the raft. */
export const cellAt = (l: { w: number; h: number }, c: number): [number, number] => [((c % l.w) - (l.w - 1) / 2) * TILE, (Math.floor(c / l.w) - (l.h - 1) / 2) * TILE];

/** Seconds that a quick player needs: always to the nearest arrow that is free. */
export function parOf(l: Level): number {
  const b = new Board(l);
  let [x, z] = [0, 0];
  let t = 0;
  while (b.remaining) {
    let near = 1e9;
    let id = -1;
    let to: [number, number] = [0, 0];
    for (const i of b.freeArrows())
      for (const c of (b.get(i) as { cells: number[] }).cells) {
        const q = cellAt(l, c);
        const d = Math.hypot(q[0] - x, q[1] - z);
        if (d < near) [near, id, to] = [d, i, q];
      }
    if (id < 0) return 999;
    b.remove(id);
    t += Math.max(0, near - 0.5) / 4.7 + 0.62;
    [x, z] = to;
  }
  return t;
}

/** Three, two or one star. */
export const raftStars = (secs: number, par: number): number => (secs <= par * 1.45 + 2 ? 3 : secs <= par * 2.4 + 5 ? 2 : 1);

// ---- the raft --------------------------------------------------------------------------------------------------------------

export interface Tile {
  c: number;
  x: number;
  z: number;
  /** Height over its calm place, and its speed. */
  y: number;
  v: number;
  /** 0: deep in the water, 1: in its place. */
  up: number;
  /** When it comes up (seconds after the raft began). */
  at: number;
  /** Slopes to x and to z. */
  sx: number;
  sz: number;
}

export interface Log {
  id: number;
  body: Crawler;
  color: number;
  /** Way of its tail along its line, speed. */
  s: number;
  v: number;
  state: 'sky' | 'lie' | 'go' | 'bump' | 'gone';
  t: number;
  /** Height over the deck while it falls from the sky; when it falls. */
  high: number;
  at: number;
  /** How far it gets before it hits something (blocked), and what it hits. */
  room: number;
  by: number;
  /** Way at which its head leaves the raft, and at which it meets the water. */
  edge: number;
  wet: number;
  told: number;
  /** Its middle, and how it lies on the tiles that bob: height, slopes. */
  mid: P3;
  y: number;
  sx: number;
  sz: number;
  /** 0 to 1: it shines (somebody stands on it). */
  shine: number;
  /** Seconds since another arrow ran into it (9: long ago). */
  hit: number;
  /** The points must be laid again. */
  fresh: boolean;
}

export type RaftEvent =
  | { what: 'tile' | 'drop' | 'go' | 'won' }
  | { what: 'out'; id: number; chain: number; x: number; z: number }
  | { what: 'blocked'; id: number; by: number; x: number; z: number }
  | { what: 'dive'; id: number; x: number; z: number }
  | { what: 'bump'; id: number };

export class Raft implements Place {
  readonly board: Board;
  readonly tiles: Tile[] = [];
  readonly logs: Log[] = [];
  readonly hero: Hero;
  readonly par: number;
  /** 'build': tiles and arrows arrive; 'play'; 'won'. */
  state: 'build' | 'play' | 'won' = 'build';
  /** Seconds since the raft began, and seconds of play. */
  clock = 0;
  time = 0;
  slips = 0;
  chain = 0;
  private lastOut = -9;
  /** Seconds until one may play. */
  readonly ready: number;
  on: (e: RaftEvent) => void = () => {};
  private readonly tileOf: Int16Array;
  private readonly byId = new Map<number, Log>();
  /** Where the player sent the toy: an arrow (touch), and the tiles on the way. */
  private goal = -1;
  private way: number[] = [];
  calm = false;

  constructor(
    readonly level: Level,
    colors: readonly (readonly number[])[],
    quick = false,
  ) {
    const { w, h } = level;
    this.board = new Board(level);
    this.par = parOf(level);
    this.tileOf = new Int16Array(w * h).fill(-1);
    const cells = new Set<number>(maskOf(level));
    let last = 0;
    for (const c of [...cells].sort((a, b) => a - b)) {
      const [x, z] = cellAt(level, c);
      const at = quick ? 0 : 0.1 + Math.hypot(x, z) * 0.16 + (hash32(c, level.seed) % 100) * 0.0012;
      last = Math.max(last, at);
      this.tileOf[c] = this.tiles.length;
      this.tiles.push({ c, x, z, y: quick ? 0 : -1.5, v: 0, up: quick ? 1 : 0, at, sx: 0, sz: 0 });
    }
    // neighbours get different colours
    const paint: number[] = [];
    const near = (id: number): Set<number> => {
      const s = new Set<number>();
      for (const c of level.arrows.find((a) => a.id === id)?.cells ?? [])
        for (let d = 0; d < 4; d++) {
          const [x, y] = [(c % w) + DX[d], Math.floor(c / w) + DY[d]];
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const o = this.board.owner[y * w + x];
          if (o >= 0 && o !== id) s.add(o);
        }
      return s;
    };
    const used = new Array(colors.length).fill(0);
    level.arrows.forEach((a) => {
      const taken = new Set([...near(a.id)].map((o) => paint[o]));
      let best = 0;
      let least = 1e9;
      for (let k = 0; k < colors.length; k++) {
        const v = used[k] + (taken.has(k) ? 100 : 0) + (hash32(level.seed, a.id, k) % 10) * 0.1;
        if (v < least) [least, best] = [v, k];
      }
      paint[a.id] = best;
      used[best]++;
    });
    level.arrows.forEach((a, i) => {
      const pts = a.cells.map((c) => cellAt(level, c).map((v) => v / TILE) as [number, number]);
      const flat = rounded(pts, LIE);
      const long = new Line(flat).long;
      const { points, edge } = this.wayOut(flat, a.cells[a.cells.length - 1], a.dir);
      const line = new Line(points);
      const body = new Crawler(line, long, colors[paint[a.id]]);
      body.lay(0);
      const mid: P3 = [0, 0, 0];
      for (const q of pts) (mid[0] += (q[0] * TILE) / pts.length), (mid[2] += (q[1] * TILE) / pts.length);
      const log: Log = { id: a.id, body, color: paint[a.id], s: 0, v: 0, state: quick ? 'lie' : 'sky', t: 0, high: quick ? 0 : 7, at: last + 0.35 + i * 0.055, room: 0, by: -1, edge: long + edge, wet: long + edge + 1.15, told: 0, mid, y: 0, sx: 0, sz: 0, shine: 0, hit: 9, fresh: true };
      this.logs.push(log);
      this.byId.set(a.id, log);
    });
    this.ready = quick ? 0 : last + 0.35 + level.arrows.length * 0.055 + 0.75;
    this.hero = new Hero(this);
    this.hero.on = (what, force) => this.felt(what, force);
    const start = this.middle();
    this.hero.set(start[0], start[1], 0);
  }

  /** The tile nearest to the middle. */
  private middle(): [number, number] {
    let best = this.tiles[0];
    for (const t of this.tiles) if (Math.hypot(t.x, t.z - 0.2) < Math.hypot(best.x, best.z - 0.2)) best = t;
    return [best.x, best.z];
  }

  /** The line of an arrow: its cells, on over the raft (in a leap over water between tiles), over the edge and down. */
  private wayOut(flat: P3[], head: number, dir: number): { points: P3[]; edge: number } {
    const { w, h } = this.level;
    const [dx, dz] = [DX[dir], DY[dir]];
    let [x, y] = [head % w, Math.floor(head / w)];
    const pts = [...flat];
    const at = (cx: number, cy: number): [number, number] => [cx - (w - 1) / 2, cy - (h - 1) / 2];
    let lastTile = 0;
    let steps = 0;
    const has: boolean[] = [];
    for (;;) {
      x += dx;
      y += dz;
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      steps++;
      const on = this.tileOf[y * w + x] >= 0;
      has[steps] = on;
      if (on) lastTile = steps;
    }
    const [hx, hz] = at(head % w, Math.floor(head / w));
    let long = 0;
    for (let k = 1; k <= lastTile; k++) {
      if (has[k]) {
        pts.push([hx + dx * k, LIE, hz + dz * k]);
        long++;
        continue;
      }
      // water: a leap from tile to tile
      let e = k;
      while (!has[e]) e++;
      const [a, b] = [k - 1 + 0.35, e - 0.35];
      const tall = 0.28 + 0.16 * (e - k);
      for (let q = 0; q <= 10; q++) {
        const u = q / 10;
        pts.push([hx + dx * (a + (b - a) * u), LIE + 4 * tall * u * (1 - u), hz + dz * (a + (b - a) * u)]);
      }
      pts.push([hx + dx * e, LIE, hz + dz * e]);
      long += e - k + 1 + tall * 1.2;
      k = e;
    }
    return { points: dive(pts, 0.42, 1.05, 7), edge: long + 0.42 };
  }

  tileAt(x: number, z: number): Tile | null {
    const { w, h } = this.level;
    const cx = Math.round(x / TILE + (w - 1) / 2);
    const cy = Math.round(z / TILE + (h - 1) / 2);
    if (cx < 0 || cy < 0 || cx >= w || cy >= h) return null;
    const i = this.tileOf[cy * w + cx];
    return i < 0 ? null : this.tiles[i];
  }

  /** For the toy: the wood under it (and the arrow that lies there). */
  floor(x: number, z: number): number | null {
    let t = this.tileAt(x, z);
    if (!t) {
      // its feet are wide: a little over the edge still holds
      for (const [a, b] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) if ((t = this.tileAt(x + a, z + b))) break;
    }
    if (!t || t.up < 0.9) return null;
    const id = this.board.owner[t.c];
    const l = id >= 0 ? this.byId.get(id) : undefined;
    return DECK + t.y + t.sx * (x - t.x) + t.sz * (z - t.z) + (l && l.state !== 'sky' && this.over(l, x, z) ? 0.17 : 0);
  }

  /** The point lies over the clay of an arrow. */
  private over(l: Log, x: number, z: number): boolean {
    const cells = this.board.get(l.id)?.cells ?? [];
    for (let i = 0; i < cells.length; i++) {
      const a = cellAt(this.level, cells[i]);
      const b = i + 1 < cells.length ? cellAt(this.level, cells[i + 1]) : a;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k) < 0.2) return true;
    }
    return false;
  }

  /** The arrow under a place, -1: none. */
  arrowAt(x: number, z: number): number {
    const t = this.tileAt(x, z);
    return t ? this.board.owner[t.c] : -1;
  }

  // ---- what the player wants ----------------------------------------------------------------------------------------------

  /** The toy shall run to this arrow and jump onto it. */
  send(id: number): void {
    if (this.state !== 'play' || !this.board.get(id)) return;
    this.goal = id;
    this.way = this.route(id);
  }

  /** The toy shall run to this place. */
  sendTo(x: number, z: number): void {
    const t = this.tileAt(x, z);
    if (!t || this.state === 'build') return;
    this.goal = -1;
    this.way = this.path([t.c]);
  }

  halt(): void {
    this.goal = -1;
    this.way = [];
  }

  get sent(): number {
    return this.goal;
  }

  private route(id: number): number[] {
    return this.path(this.board.get(id)?.cells ?? []);
  }

  /** The shortest way over the tiles to one of these cells; a gap of one tile can be jumped. */
  private path(to: readonly number[]): number[] {
    const { w, h } = this.level;
    const start = this.tileAt(this.hero.x, this.hero.z) ?? this.tiles.reduce((a, b) => (Math.hypot(b.x - this.hero.x, b.z - this.hero.z) < Math.hypot(a.x - this.hero.x, a.z - this.hero.z) ? b : a));
    const far = new Float32Array(w * h).fill(1e9);
    const from = new Int16Array(w * h).fill(-1);
    const open = new Set<number>([start.c]);
    far[start.c] = 0;
    const aim = new Set(to);
    while (open.size) {
      let c = -1;
      for (const o of open) if (c < 0 || far[o] < far[c]) c = o;
      open.delete(c);
      if (aim.has(c)) {
        const out = [c];
        while (from[out[0]] >= 0) out.unshift(from[out[0]]);
        return out;
      }
      const [x, y] = [c % w, Math.floor(c / w)];
      for (let dx = -2; dx <= 2; dx++)
        for (let dy = -2; dy <= 2; dy++) {
          if ((!dx && !dy) || (Math.abs(dx) === 2 && dy && Math.abs(dy) !== 2) || (Math.abs(dy) === 2 && dx && Math.abs(dx) !== 2)) continue;
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (this.tileOf[n] < 0) continue;
          const long = Math.hypot(dx, dy);
          if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) {
            // only over water, and only straight or straight across
            if (this.tileOf[(y + dy / 2) * w + x + dx / 2] >= 0) continue;
          } else if (dx && dy && this.tileOf[y * w + nx] < 0 && this.tileOf[ny * w + x] < 0) continue;
          const d = far[c] + long + (long >= 2 ? 0.7 : 0);
          if (d < far[n] - 1e-6) {
            far[n] = d;
            from[n] = c;
            open.add(n);
          }
        }
    }
    return [];
  }

  // ---- every picture --------------------------------------------------------------------------------------------------------

  /** `dt` seconds later; `wx`, `wz`: the stick (length 0 to 1), as directions of the raft. */
  step(dt: number, wx = 0, wz = 0): void {
    this.clock += dt;
    this.water(dt);
    this.fall(dt);
    if (this.state === 'build' && this.clock >= this.ready) {
      this.state = 'play';
      this.on({ what: 'go' });
    }
    if (this.state === 'play') this.time += dt;
    const force = Math.min(1, Math.hypot(wx, wz));
    const H = this.hero;
    let [x, z] = [0, 0];
    if (force > 0.12) {
      this.halt();
      const v = force < 0.6 ? H.walk : H.run;
      [x, z] = [(wx / Math.hypot(wx, wz)) * v, (wz / Math.hypot(wx, wz)) * v];
    } else if (this.way.length) [x, z] = this.follow();
    if (this.state !== 'build' || H.state !== 'ground') H.step(dt, x, z);
    else H.y = this.floor(H.x, H.z) ?? H.y;
    this.crawl(dt);
    // the arrow under the toy shines
    const under = H.state === 'ground' && this.state === 'play' ? this.arrowAt(H.x, H.z) : -1;
    const aim = this.goal >= 0 ? this.goal : under;
    for (const l of this.logs) l.shine += ((l.id === aim && l.state === 'lie' ? 1 : 0) - l.shine) * Math.min(1, dt * 12);
  }

  /** The toy on its way to the arrow it was sent to. */
  private follow(): [number, number] {
    const H = this.hero;
    if (H.busy) return [0, 0];
    if (this.goal >= 0 && !this.board.get(this.goal)) this.halt();
    // straight to a tile further on, if there is wood all the way
    let k = 0;
    for (let i = this.way.length - 1; i > 0; i--)
      if (this.dry(H.x, H.z, ...cellAt(this.level, this.way[i]))) {
        k = i;
        break;
      }
    if (H.state === 'ground') this.way.splice(0, k);
    if (!this.way.length) return [0, 0];
    const end = this.way.length === 1;
    const [tx, tz] = cellAt(this.level, this.way[0]);
    const [dx, dz] = [tx - H.x, tz - H.z];
    const d = Math.hypot(dx, dz);
    if (end && this.goal >= 0) {
      if (H.state === 'ground' && d < 0.6) {
        H.jump(0.42); // onto it
        H.vx = dx / 0.36;
        H.vz = dz / 0.36;
      }
      if (H.state === 'air') {
        // it comes down in the middle of the tile
        const secs = Math.max(0.05, (H.vy + Math.sqrt(Math.max(0, H.vy * H.vy + 48 * Math.max(0, H.y - DECK - 0.17)))) / 24);
        H.vx = dx / secs;
        H.vz = dz / secs;
        const v = Math.hypot(H.vx, H.vz);
        if (v > 6) (H.vx *= 6 / v), (H.vz *= 6 / v);
        return [H.vx, H.vz];
      }
    }
    if (d < (end ? 0.06 : 0.22)) {
      this.way.shift();
      if (!this.way.length) return [0, 0];
    }
    // water ahead: jump at the edge
    if (H.state === 'ground' && !this.dry(H.x, H.z, tx, tz) && !this.tileAt(H.x + (dx / d) * 0.34, H.z + (dz / d) * 0.34)) H.jump(0.8);
    const v = end && this.goal < 0 ? Math.min(H.run, d * 9 + 0.4) : H.run;
    return [(dx / (d || 1)) * v, (dz / (d || 1)) * v];
  }

  /** There is wood all the way between two places. */
  private dry(x0: number, z0: number, x1: number, z1: number): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12));
    for (let i = 0; i <= n; i++) if (!this.tileAt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
    return true;
  }

  /** The tiles bob on the waves; whoever stands on one presses it down. */
  private water(dt: number): void {
    const t = this.clock;
    const H = this.hero;
    const deep = this.calm ? 0.35 : 1;
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const under = H.state === 'ground' ? this.tileAt(H.x, H.z) : null;
    const { w, h } = this.level;
    for (const q of this.tiles) {
      if (q.up < 1 && t >= q.at) {
        if (!q.up) {
          q.v = 7.5;
          q.up = 0.01;
        }
        if (q.y > -0.05) {
          if (q.up < 1) this.on({ what: 'tile' });
          q.up = 1;
        }
      }
    }
    for (let s = 0; s < n; s++) {
      const e = dt / n;
      for (const q of this.tiles) {
        if (!q.up) continue;
        const wave = (0.026 * Math.sin(t * 1.25 + q.x * 1.1 + q.z * 0.5) + 0.018 * Math.sin(t * 1.9 - q.z * 1.4 + q.x * 0.3)) * deep;
        const load = q === under ? -0.055 : 0;
        // a little of what the neighbours do
        let near = 0;
        let m = 0;
        const [cx, cy] = [q.c % w, Math.floor(q.c / w)];
        for (let d = 0; d < 4; d++) {
          const [nx, ny] = [cx + DX[d], cy + DY[d]];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const o = this.tileOf[ny * w + nx];
          if (o < 0 || this.tiles[o].up < 1) continue;
          near += this.tiles[o].y - q.y;
          m++;
        }
        q.v += ((wave + load - q.y) * 95 - q.v * 7.5 + (q.up >= 1 ? near * 34 : 0)) * e;
        q.y += q.v * e;
      }
    }
    // slopes from the neighbours
    for (const q of this.tiles) {
      const [cx, cy] = [q.c % w, Math.floor(q.c / w)];
      const at = (x: number, y: number): number => {
        const o = x < 0 || y < 0 || x >= w || y >= h ? -1 : this.tileOf[y * w + x];
        return o < 0 || this.tiles[o].up < 1 ? q.y : this.tiles[o].y;
      };
      q.sx = ((at(cx + 1, cy) - at(cx - 1, cy)) / (2 * TILE)) * 0.6 + (q === under ? (H.x - q.x) * -0.16 : 0);
      q.sz = ((at(cx, cy + 1) - at(cx, cy - 1)) / (2 * TILE)) * 0.6 + (q === under ? (H.z - q.z) * -0.16 : 0);
    }
  }

  /** Something falls onto a tile: it dips, and its neighbours feel it. */
  press(x: number, z: number, v: number): void {
    for (const q of this.tiles) {
      const d = Math.hypot(q.x - x, q.z - z) / TILE;
      if (d < 2.6) q.v -= v * Math.exp(-d * d * 0.9);
    }
  }

  /** The arrows fall out of the sky onto the raft. */
  private fall(dt: number): void {
    for (const l of this.logs) {
      if (l.state !== 'sky' || this.clock < l.at) continue;
      l.v += 30 * dt;
      l.high -= l.v * dt;
      if (l.high <= 0) {
        l.high = 0;
        l.v = 0;
        l.state = 'lie';
        this.press(l.mid[0], l.mid[2], 0.85);
        this.on({ what: 'drop' });
      }
    }
  }

  private crawl(dt: number): void {
    const H = this.hero;
    for (const l of this.logs) {
      l.t += dt;
      l.hit += dt;
      if (l.state === 'go') {
        l.v = Math.min(12.5, l.v + 30 * dt);
        l.s += l.v * dt;
        l.fresh = true;
        const long = l.body.long;
        // whoever stands in its way hops over it
        if (l.s < l.edge && H.state === 'ground') {
          const p = l.body.head;
          if (Math.hypot(p[0] * TILE - H.x, p[2] * TILE - H.z) < 0.5) H.toss(0.4);
        }
        if (l.told < 1 && l.s + long >= l.wet) {
          l.told = 1;
          this.on({ what: 'dive', id: l.id, x: l.body.head[0] * TILE, z: l.body.head[2] * TILE });
        }
        if (l.told < 2 && l.s >= l.wet) {
          l.told = 2;
          this.on({ what: 'dive', id: l.id, x: l.body.tail[0] * TILE, z: l.body.tail[2] * TILE });
        }
        if (l.s > l.wet + 2.6) {
          l.state = 'gone';
          if (this.state === 'play' && !this.board.remaining && this.logs.every((o) => o.state === 'gone' || o.s > o.wet)) this.win();
        }
      } else if (l.state === 'bump') {
        // forward until it hits, then back again
        const t = l.t;
        const A = 0.13;
        const B = 0.42;
        const was = l.s;
        l.s = t < A ? l.room * (t / A) ** 1.5 : t < B ? l.room * (1 - (t - A) / (B - A)) ** 2 : 0;
        l.fresh = l.fresh || was !== l.s;
        if (l.told < 1 && t >= A) {
          l.told = 1;
          const by = this.byId.get(l.by);
          if (by) by.hit = 0;
          this.on({ what: 'bump', id: l.id });
        }
        if (t >= B) {
          l.state = 'lie';
          l.s = 0;
          l.fresh = true;
        }
      }
      if (l.state === 'lie' || l.state === 'bump' || l.state === 'sky') this.settle(l);
      else {
        l.y *= Math.exp(-dt * 5);
        l.sx *= Math.exp(-dt * 6);
        l.sz *= Math.exp(-dt * 6);
      }
    }
    if (this.state === 'play' && !this.board.remaining && this.logs.every((o) => o.state === 'gone' || (o.state === 'go' && o.s > o.wet))) this.win();
  }

  /** How an arrow lies on its tiles. */
  private settle(l: Log): void {
    const cells = this.board.get(l.id)?.cells;
    if (!cells) return;
    let [mx, mz, my] = [0, 0, 0];
    const Q = cells.map((c) => this.tiles[this.tileOf[c]]);
    for (const q of Q) (mx += q.x / Q.length), (mz += q.z / Q.length), (my += q.y / Q.length);
    let [xx, zz, xy, zy] = [0.35, 0.35, 0, 0];
    for (const q of Q) {
      const [a, b, c] = [q.x - mx, q.z - mz, q.y - my];
      xx += a * a;
      zz += b * b;
      xy += a * c;
      zy += b * c;
    }
    l.sx = xy / xx;
    l.sz = zy / zz;
    l.y = my - l.sx * mx - l.sz * mz;
  }

  // ---- what happens ----------------------------------------------------------------------------------------------------------

  private felt(what: string, force: number): void {
    const H = this.hero;
    if (what === 'land') {
      this.press(H.x, H.z, 0.35 + 0.85 * force);
      const id = this.arrowAt(H.x, H.z);
      const wanted = this.goal;
      if (this.state === 'play' && id >= 0 && force > 0.25) {
        // sent to an arrow: only that one counts, not the one it hops over
        const there = wanted >= 0 && (this.board.get(wanted)?.cells ?? []).some((c) => Math.hypot(cellAt(this.level, c)[0] - H.x, cellAt(this.level, c)[1] - H.z) < 0.5);
        if (wanted < 0 || there) {
          this.halt();
          this.stomp(wanted < 0 ? id : wanted);
        }
      }
    } else if (what === 'step') this.press(H.x, H.z, 0.16);
    else if (what === 'fall') {
      this.halt();
      this.chain = 0;
    }
    this.moved(what, force);
  }

  /** Told about every step of the toy. */
  moved: (what: string, force: number) => void = () => {};

  /** The toy has jumped onto an arrow. */
  stomp(id: number): void {
    const l = this.byId.get(id);
    const H = this.hero;
    if (!l || l.state !== 'lie' || !this.board.get(id)) return;
    const p = this.board.probe(id);
    if (p.free) {
      this.board.remove(id);
      l.state = 'go';
      l.v = 2.2;
      l.t = 0;
      this.chain = this.clock - this.lastOut < 1.7 ? this.chain + 1 : 1;
      this.lastOut = this.clock;
      H.toss(0.3);
      this.on({ what: 'out', id, chain: this.chain, x: H.x, z: H.z });
      return;
    }
    this.slips++;
    this.chain = 0;
    l.state = 'bump';
    l.t = 0;
    l.told = 0;
    // up to the arrow in its way (their clay is not as wide as the cells)
    l.room = p.steps + 0.24;
    l.by = p.blocker;
    H.dizzy = DIZZY;
    H.press(3);
    this.on({ what: 'blocked', id, by: p.blocker, x: H.x, z: H.z });
  }

  private win(): void {
    if (this.state === 'won') return;
    this.state = 'won';
    this.halt();
    this.on({ what: 'won' });
  }

  get left(): number {
    return this.board.remaining;
  }
}

/** The cells of a board: all that belong to an arrow, and the empty ones of its shape (they are tiles too). */
export function maskOf(l: Level): number[] {
  const out = new Set<number>();
  for (const a of l.arrows) for (const c of a.cells) out.add(c);
  buildMask(l.shape, l.w, l.h, new RNG(l.seed)).forEach((v, c) => v && out.add(c));
  return [...out];
}
