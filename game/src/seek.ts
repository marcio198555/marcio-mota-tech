// 5.0: hide and seek on the island: five toys hide behind trees, houses and rocks, the player's toy looks for them. Now
// and then one of them calls. Whoever is found comes along in a row behind the seeker. Rules and movement only, no page.

import type { Step } from './difficulty';
import { Hero, around } from './hero';
import type { Dweller, IslandLife } from './island-life';
import { IsleGround } from './isle-ground';
import { hash32 } from './rng';

type P2 = [number, number];

/** A net of points over the island, for finding ways. */
const NET = 0.34;

/** The way from one place to another around everything (empty: there is none). The last point is the place itself, or the nearest one that can be reached. */
export function wayTo(g: IsleGround, x0: number, z0: number, x1: number, z1: number): P2[] {
  const R = 12.4;
  const n = Math.ceil((2 * R) / NET) + 1;
  const at = (k: number): P2 => [(k % n) * NET - R, Math.floor(k / n) * NET - R];
  const of = (x: number, z: number) => Math.max(0, Math.min(n - 1, Math.round((z + R) / NET))) * n + Math.max(0, Math.min(n - 1, Math.round((x + R) / NET)));
  const high = new Float32Array(n * n).fill(NaN);
  const floor = (k: number): number => {
    if (Number.isNaN(high[k])) {
      const [x, z] = at(k);
      const f = g.floor(x, z);
      high[k] = f === null || g.room(x, z) < 0.24 ? -99 : f;
    }
    return high[k];
  };
  const start = of(x0, z0);
  let goal = of(x1, z1);
  if (floor(goal) < -90) {
    // not a place to stand: the nearest one that is
    let best = -1;
    let near = 1e9;
    for (let k = 0; k < n * n; k++) {
      const [x, z] = at(k);
      const d = Math.hypot(x - x1, z - z1);
      if (d < near && d < 3 && floor(k) > -90) [near, best] = [d, k];
    }
    if (best < 0) return [];
    goal = best;
  }
  const [gx, gz] = at(goal);
  const cost = new Float32Array(n * n).fill(1e9);
  const from = new Int32Array(n * n).fill(-1);
  const heap: [number, number][] = [[0, start]];
  const push = (f: number, k: number) => {
    let i = heap.push([f, k]) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop() as [number, number];
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  cost[start] = 0;
  let nearest = start;
  let left = 1e9;
  const y0 = g.floor(x0, z0) ?? -1;
  if (floor(start) < -90) high[start] = y0;
  while (heap.length) {
    const [, k] = pop();
    const [x, z] = at(k);
    const d = Math.hypot(x - gx, z - gz);
    if (d < left) [left, nearest] = [d, k];
    if (k === goal) break;
    const [i, j] = [k % n, Math.floor(k / n)];
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        if ((!a && !b) || i + a < 0 || j + b < 0 || i + a >= n || j + b >= n) continue;
        const m = (j + b) * n + i + a;
        const h = floor(m);
        const up = h - floor(k);
        if (h < -90 || up > 0.72 || up < -0.8) continue;
        const c = cost[k] + Math.hypot(a, b) * NET + (up > 0.3 ? 0.8 : 0);
        if (c < cost[m] - 1e-5) {
          cost[m] = c;
          from[m] = k;
          const [mx, mz] = at(m);
          push(c + Math.hypot(mx - gx, mz - gz), m);
        }
      }
  }
  const raw: P2[] = [];
  for (let k = nearest; k >= 0 && raw.length < 900; k = from[k]) raw.unshift(at(k));
  if (nearest === goal && g.free(x1, z1, 0.24)) raw.push([x1, z1]);
  if (raw.length) raw[0] = [x0, z0];
  // straight wherever nothing is in between
  const out: P2[] = [];
  let i = 0;
  while (i < raw.length - 1) {
    let k = raw.length - 1;
    while (k > i + 1 && !straight(g, raw[i], raw[k])) k--;
    out.push(raw[k]);
    i = k;
  }
  return out;
}

function straight(g: IsleGround, a: P2, b: P2): boolean {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (long > 9) return false;
  const n = Math.max(1, Math.ceil(long / 0.12));
  let y = g.floor(a[0], a[1]) ?? -99;
  for (let i = 1; i <= n; i++) {
    const [x, z] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    const f = g.floor(x, z);
    if (f === null || g.room(x, z) < 0.23 || Math.abs(f - y) > 0.3) return false;
    y = f;
  }
  return true;
}

/** Good places to hide: close to a tree, a house, a rock; not on the way of cars and trains. */
export function hidingPlaces(g: IsleGround, seed: number): P2[] {
  const { life } = g;
  const v = life.info.village ?? [0, 0];
  const list: { p: P2; v: number }[] = [];
  let i = 0;
  for (let x = -10.5; x <= 10.5; x += 0.3)
    for (let z = -10.5; z <= 10.5; z += 0.3) {
      i++;
      const c = g.clear(x, z);
      if (c < 0.3 || c > 0.52 || life.kind(x, z) !== 1 || life.shore(x, z) < 0.7) continue;
      const r = Math.hypot((x - v[0]) / 1.06, z + v[1]);
      if (r < 4.3) continue;
      // best where something stands between the place and the village
      const [dx, dz] = [v[0] - x, -v[1] - z];
      const l = Math.hypot(dx, dz);
      let behind = false;
      for (let q = 0.3; q < 1.3; q += 0.15) if (g.clear(x + (dx / l) * q, z + (dz / l) * q) < 0.06) behind = true;
      list.push({ p: [x, z], v: (behind ? 0 : 1e10) + hash32(seed, i) });
    }
  list.sort((a, b) => a.v - b.v);
  const out: P2[] = [];
  const [sx, sz] = [v[0], -v[1] + 1.6];
  for (const { p } of list) {
    if (out.length >= 24) break;
    if (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.7)) continue;
    const w = wayTo(g, sx, sz, p[0], p[1]);
    const e = w[w.length - 1];
    if (!e || Math.hypot(e[0] - p[0], e[1] - p[1]) > 0.5) continue; // nobody gets there
    out.push(p);
  }
  return out;
}

export interface Hider {
  d: Dweller;
  x: number;
  z: number;
  found: boolean;
  /** Seconds since it was found; since it called. */
  t: number;
  called: number;
  /** Which way it looks. */
  yaw: number;
}

export type SeekEvent = { what: 'call' | 'found'; h: Hider; n: number } | { what: 'won' } | { what: 'pass'; d: Dweller };

/** How near one must come. */
const NEAR = 1.05;
/** Seconds between two calls, by step: the harder, the more one has to search alone. */
const CALL: readonly number[] = [3.8, 5.5, 8.5, 13];

export class Seek {
  readonly hiders: Hider[] = [];
  readonly hero: Hero;
  time = 0;
  state: 'play' | 'won' = 'play';
  par = 40;
  on: (e: SeekEvent) => void = () => {};
  /** The way the player's toy walks by itself (somebody touched a place). */
  way: P2[] = [];
  private stuck = 0;
  private next = 3.2;
  private readonly trail: { x: number; z: number; y: number; yaw: number }[] = [];
  private party = 0;

  constructor(
    readonly life: IslandLife,
    readonly ground: IsleGround,
    who: readonly Dweller[],
    start: P2,
    seed: number,
    readonly hard: Step = 1,
  ) {
    this.hero = new Hero(ground);
    this.hero.set(start[0], start[1], 0);
    const spots = hidingPlaces(ground, seed);
    // five of them, far from each other
    let from: P2 = start;
    let long = 0;
    const taken: P2[] = [];
    for (const d of who) {
      let best: P2 | null = null;
      let most = -1;
      for (const s of spots) {
        if (taken.includes(s)) continue;
        const v = Math.min(5, ...taken.map((q) => Math.hypot(q[0] - s[0], q[1] - s[1]))) + (hash32(seed, d.key.length, Math.round(s[0] * 10), Math.round(s[1] * 10)) % 100) * 0.02;
        if (v > most) [most, best] = [v, s];
      }
      if (!best) break;
      taken.push(best);
      this.hiders.push({ d, x: best[0], z: best[1], found: false, t: 0, called: 9, yaw: Math.atan2(-best[0], -best[1]) + (hash32(seed, taken.length) % 100) * 0.02 - 1 });
      long += Math.hypot(best[0] - from[0], best[1] - from[1]);
      from = best;
    }
    this.par = Math.max(18, (long / 4.4) * 1.35 + this.hiders.length * 1.6);
  }

  get found(): number {
    return this.hiders.filter((h) => h.found).length;
  }

  /** The next one that is still hidden, and how far. */
  nearest(): { h: Hider; far: number } | null {
    let out: { h: Hider; far: number } | null = null;
    for (const h of this.hiders) {
      if (h.found) continue;
      const far = Math.hypot(h.x - this.hero.x, h.z - this.hero.z);
      if (!out || far < out.far) out = { h, far };
    }
    return out;
  }

  send(x: number, z: number): void {
    this.way = wayTo(this.ground, this.hero.x, this.hero.z, x, z);
    this.stuck = 0;
  }

  /** `wx`, `wz`: the stick, already turned into directions of the island (length 0 to 1). */
  step(dt: number, wx = 0, wz = 0): void {
    const H = this.hero;
    if (this.state === 'play') this.time += dt;
    H.level = this.ground.water(H.x, H.z);
    const force = Math.min(1, Math.hypot(wx, wz));
    let [x, z] = [0, 0];
    if (force > 0.12) {
      this.way = [];
      const v = (force < 0.6 ? H.walk : H.run) / Math.hypot(wx, wz);
      [x, z] = [wx * v, wz * v];
    } else if (this.way.length) [x, z] = this.follow(dt);
    H.step(dt, x, z);
    // what it leaves behind: the others come along there
    const last = this.trail[0];
    if (H.state !== 'home' && H.state !== 'wet' && (!last || Math.hypot(last.x - H.x, last.z - H.z) > 0.1)) {
      this.trail.unshift({ x: H.x, z: H.z, y: H.y, yaw: H.yaw });
      if (this.trail.length > 260) this.trail.pop();
    }
    const who = this.life.makeWay(H.x, H.z, H.vx, H.vz);
    if (who) this.on({ what: 'pass', d: who });
    this.look(dt);
    this.lead(dt);
  }

  private follow(dt: number): P2 {
    const H = this.hero;
    if (H.busy) return [0, 0];
    const [tx, tz] = this.way[0];
    const [dx, dz] = [tx - H.x, tz - H.z];
    const d = Math.hypot(dx, dz);
    const end = this.way.length === 1;
    if (d < (end ? 0.08 : 0.25)) {
      this.way.shift();
      this.stuck = 0;
      return [0, 0];
    }
    // it does not get on: it gives up
    this.stuck = H.speed < 0.5 ? this.stuck + dt : 0;
    if (this.stuck > 0.9) {
      this.way = [];
      return [0, 0];
    }
    const v = end ? Math.min(H.run, d * 7 + 0.5) : H.run;
    return [(dx / d) * v, (dz / d) * v];
  }

  /** Is somebody near enough to be found? Who calls? */
  private look(dt: number): void {
    const H = this.hero;
    let hidden = 0;
    for (const h of this.hiders) {
      h.t += dt;
      h.called += dt;
      if (h.found) continue;
      hidden++;
      if (this.state === 'play' && H.state !== 'wet' && Math.hypot(h.x - H.x, h.z - H.z) < NEAR) {
        h.found = true;
        h.t = 0;
        hidden--;
        this.next = Math.max(this.next, 3.5);
        this.on({ what: 'found', h, n: this.found });
      }
    }
    if (this.state !== 'play') return;
    if (!hidden) {
      this.state = 'won';
      this.on({ what: 'won' });
      return;
    }
    this.next -= dt;
    if (this.next > 0) return;
    this.next = CALL[this.hard];
    // the one that has kept quiet longest, the nearer ones first
    let best: Hider | null = null;
    let most = -1;
    for (const h of this.hiders) {
      if (h.found) continue;
      const v = Math.min(20, h.called) * 1.3 - Math.hypot(h.x - H.x, h.z - H.z);
      if (!best || v > most) [most, best] = [v, h];
    }
    if (best) {
      best.called = 0;
      this.on({ what: 'call', h: best, n: this.found });
    }
  }

  /** Where the hidden ones and those who come along are now. */
  private lead(dt: number): void {
    const H = this.hero;
    let n = 0;
    if (this.state === 'won') this.party += dt;
    for (const h of this.hiders) {
      const d = h.d;
      const small = Math.min(d.part.size, 0.4);
      if (!h.found) {
        // it crouches; when it calls it peeps out
        const peep = h.called < 0.9 ? Math.sin((h.called / 0.9) * Math.PI) : 0;
        d.size = small * 0.92;
        this.life.guide(d, h.x, h.z, 0.16 * peep, h.yaw, 0.86 + 0.16 * peep + 0.02 * Math.sin(this.time * 2.4 + h.x), 0.12 * peep * Math.sin(this.time * 14), this.ground.floor(h.x, h.z));
        continue;
      }
      n++;
      d.size = small;
      if (h.t < 0.75) {
        // « here I am! »
        const u = h.t / 0.75;
        this.life.guide(d, h.x, h.z, 4 * u * (1 - u) * 0.85, h.yaw + around(h.yaw, Math.atan2(H.x - h.x, H.z - h.z)) * Math.min(1, u * 2) + (u < 1 ? 2 * Math.PI * u : 0), 1.06 - 0.12 * Math.abs(1 - 2 * u), 0, this.ground.floor(h.x, h.z));
        continue;
      }
      let to: { x: number; z: number; y: number; yaw: number };
      if (this.party > 0) {
        // all around the player's toy
        const a = ((n - 1) * 2 * Math.PI) / this.hiders.length + this.party * 0.9;
        const x = H.x + 1.15 * Math.sin(a);
        const z = H.z + 1.15 * Math.cos(a);
        const f = this.ground.floor(x, z);
        to = f === null || Math.abs(f - H.y) > 0.8 ? { x: H.x, z: H.z, y: H.y, yaw: a } : { x, z, y: f, yaw: Math.atan2(H.x - x, H.z - z) };
      } else {
        const k = Math.min(this.trail.length - 1, Math.round((0.35 + n * 0.72) / 0.1));
        to = this.trail[Math.max(0, k)] ?? { x: H.x, z: H.z, y: H.y, yaw: H.yaw };
      }
      const [dx, dz] = [to.x - d.x, to.z - d.z];
      const far = Math.hypot(dx, dz);
      const v = Math.min(far * 7, 6.4);
      const x = d.x + (far > 1e-4 ? (dx / far) * Math.min(far, v * dt) : 0);
      const z = d.z + (far > 1e-4 ? (dz / far) * Math.min(far, v * dt) : 0);
      d.step += dt * (v > 0.6 ? 3.6 : this.party > 0 ? 2.2 : 0);
      if (v <= 0.6 && !this.party) d.step = Math.ceil(d.step - 0.02);
      const u = d.step % 1;
      const yaw = d.yaw + around(d.yaw, v > 0.6 ? Math.atan2(dx, dz) : to.yaw) * Math.min(1, dt * 9);
      this.life.guide(d, x, z, 4 * u * (1 - u) * (this.party > 0 ? 0.34 : 0.15), yaw, 1 + 0.07 * (u - 0.5) * (v > 0.6 ? 1 : 0), 0, this.ground.floor(x, z) ?? to.y);
    }
  }

  /** Everybody goes home. */
  free(): void {
    for (const h of this.hiders) this.life.letGo(h.d);
  }
}

export const seekStars = (secs: number, par: number): number => (secs <= par * 1.5 ? 3 : secs <= par * 2.6 ? 2 : 1);
