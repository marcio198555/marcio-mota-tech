// 5.0: the ground of the island for a toy that the player steers: how high it is, where the water begins, what one cannot
// walk through. It comes from the map that belongs to the land (tools/lands/l_island.py). No drawing here.

import type { Place } from './hero';
import type { IslandLife } from './island-life';

/** How deep a toy may wade. */
const WADE = 0.2;

/** Things one can stand on: middle, turn, half sizes, height of the wood along and across. */
interface Deck {
  x: number;
  z: number;
  sin: number;
  cos: number;
  a: number;
  b: number;
  high(along: number, across: number): number;
}

export class IsleGround implements Place {
  /** For every point of the map: distance to the next thing one cannot walk through. */
  private readonly far: Float32Array;
  private readonly n: number;
  private readonly half: number;
  private readonly decks: Deck[] = [];
  private readonly stage: [number, number];
  private readonly sea: number;

  constructor(readonly life: IslandLife) {
    const { map, info } = life;
    this.n = map.n;
    this.half = map.half;
    this.sea = info.level ?? -1.42;
    const v = info.village ?? [0, 0];
    this.stage = [v[0], -v[1]];
    const step = (2 * map.half) / (map.n - 1);
    this.far = distances(map.n, step, (i, j) => {
      if (map.kind[j * map.n + i] !== 5) return false;
      const [x, z] = this.at(i, j);
      return Math.hypot(x - this.stage[0], z - this.stage[1]) >= 1.2; // the stage can be climbed
    });
    // the foot of a steep side may be trodden on a little
    const side = distances(map.n, step, (i, j) => map.kind[j * map.n + i] === 4);
    for (let k = 0; k < side.length; k++) this.far[k] = Math.min(this.far[k], side[k] + 0.14);
    // the bridge over the pond and the landing stage (numbers of the scene: l_island.py)
    const p = info.pond?.at;
    if (p) this.deck(p[0], -(p[1] + 0.05), 28, 1.42 * 1.12, 1.42 * 0.42, (u) => -1.03 + 1.42 * (0.235 + 0.34 * (1 - Math.min(1, (u / (1.42 * 1.05)) ** 2))));
    const j = info.jetty;
    if (j) this.deck(j[0], -j[1], 180 - j[2] + 90, 1.3 * 1.36, 1.3 * 0.34, () => -1.3 + 1.3 * 0.472);
  }

  private at(i: number, j: number): [number, number] {
    const s = (2 * this.half) / (this.n - 1);
    return [i * s - this.half, -(j * s - this.half)];
  }

  /** `yaw` in degrees, as in the scene; `a` along its own x axis, `b` across. */
  private deck(x: number, z: number, yaw: number, a: number, b: number, high: Deck['high']): void {
    const r = (yaw * Math.PI) / 180;
    this.decks.push({ x, z, sin: Math.sin(r), cos: Math.cos(r), a, b, high });
  }

  private onDeck(x: number, z: number): number | null {
    for (const d of this.decks) {
      const [p, q] = [x - d.x, z - d.z];
      const u = p * d.cos - q * d.sin;
      const v = p * d.sin + q * d.cos;
      if (Math.abs(u) <= d.a && Math.abs(v) <= d.b) return d.high(u, v);
    }
    return null;
  }

  /** The bare ground or the bottom of the water. */
  private bare(x: number, z: number): number {
    return Math.hypot(x, z) > this.half - 0.2 ? -9 : this.life.ground(x, z);
  }

  floor(x: number, z: number): number | null {
    const deck = this.onDeck(x, z);
    if (deck !== null) return deck;
    if (Math.hypot(x - this.stage[0], z - this.stage[1]) < 0.87) return -0.8;
    const g = this.bare(x, z);
    return g < this.water(x, z) - WADE ? null : g;
  }

  /** Height of the water at a place. */
  water(x: number, z: number): number {
    const p = this.life.info.pond;
    if (p && Math.hypot(x - p.at[0], z + p.at[1]) < 1.9) return p.y;
    return this.sea;
  }

  /** Distance to the next thing that stands in the way. */
  clear(x: number, z: number): number {
    const { n, half, far } = this;
    const u = Math.max(0, Math.min(n - 1.001, ((x + half) / (2 * half)) * (n - 1)));
    const v = Math.max(0, Math.min(n - 1.001, ((-z + half) / (2 * half)) * (n - 1)));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const k = j * n + i;
    return (far[k] * (1 - a) + far[k + 1] * a) * (1 - b) + (far[k + n] * (1 - a) + far[k + n + 1] * a) * b;
  }

  /** Whoever comes too near to a tree or a house slides along it. */
  push(p: { x: number; z: number }, r: number): boolean {
    let done = false;
    const q = r * 0.62;
    for (let k = 0; k < 3; k++) {
      if (this.onDeck(p.x, p.z) !== null) break;
      const d = this.clear(p.x, p.z);
      if (d >= q) break;
      const e = 0.12;
      let gx = this.clear(p.x + e, p.z) - this.clear(p.x - e, p.z);
      let gz = this.clear(p.x, p.z + e) - this.clear(p.x, p.z - e);
      const l = Math.hypot(gx, gz);
      if (l < 1e-4) break;
      gx /= l;
      gz /= l;
      p.x += gx * (q - d + 0.004);
      p.z += gz * (q - d + 0.004);
      done = true;
    }
    // the toys that stand still
    for (const o of this.life.all) {
      if (o.part.role !== 'stand' && o.part.role !== 'perch') continue;
      if (o.y > 0.6 && o.key === 'owl') continue;
      const [dx, dz] = [p.x - o.x, p.z - o.z];
      const d = Math.hypot(dx, dz);
      const least = r * 0.6 + o.size * 0.55;
      if (d < least && d > 1e-4) {
        p.x += (dx / d) * (least - d);
        p.z += (dz / d) * (least - d);
        done = true;
      }
    }
    return done;
  }

  /** The same, but the wood of a bridge is always free. */
  room(x: number, z: number): number {
    return this.onDeck(x, z) !== null ? 9 : this.clear(x, z);
  }

  /** Can one walk here (dry, nothing in the way)? */
  free(x: number, z: number, room = 0.3): boolean {
    return this.floor(x, z) !== null && this.room(x, z) > room;
  }
}

/** Distance of every point to the nearest shut one (two passes over the map; as exact as one needs it here). */
export function distances(n: number, step: number, shut: (i: number, j: number) => boolean): Float32Array {
  const near = new Int32Array(n * n).fill(-1);
  const d = new Float32Array(n * n).fill(1e9);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (shut(i, j)) (near[j * n + i] = j * n + i), (d[j * n + i] = 0);
  const look = (i: number, j: number, a: number, b: number) => {
    const [x, y] = [i + a, j + b];
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const o = near[y * n + x];
    if (o < 0) return;
    const v = Math.hypot((o % n) - i, Math.floor(o / n) - j);
    const k = j * n + i;
    if (v < d[k]) {
      d[k] = v;
      near[k] = o;
    }
  };
  for (let r = 0; r < 2; r++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) for (const [a, b] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]) look(i, j, a, b);
      for (let i = n - 1; i >= 0; i--) look(i, j, 1, 0);
    }
    for (let j = n - 1; j >= 0; j--) {
      for (let i = n - 1; i >= 0; i--) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) look(i, j, a, b);
      for (let i = 0; i < n; i++) look(i, j, -1, 0);
    }
  }
  for (let k = 0; k < n * n; k++) d[k] = d[k] > 1e8 ? 99 : d[k] * step;
  return d;
}
