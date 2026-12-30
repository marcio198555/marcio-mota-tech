// 5.0: life on the island of the toys, without any drawing: who lives where, how they walk, swim, fly and drive, how they sleep,
// meet each other and dance. The land and its map come from tools/lands/l_island.py; island3d.ts draws what is worked out here.
// x to the right, z towards the player, y up; the floor of the village is y = -1, a toy is 2 x size high.

import type { Figure } from './island3d';
import type { LandInfo, LandMap } from './land-data';

export type Role = 'walk' | 'beach' | 'stand' | 'perch' | 'road' | 'rails' | 'sea' | 'pond' | 'air' | 'moor';

interface Part {
  role: Role;
  size: number;
  /** Sea and air: how far from the shore or from the middle of its circle, height, speed. */
  r?: number;
  h?: number;
  v?: number;
  /** Middle of the circle of a flyer, or the area of a walker: x, distance. */
  at?: [number, number];
  /** Its front is on its side (ships). */
  side?: boolean;
  /** Seconds between two jumps out of the water. */
  jump?: number;
  /** Walks sideways (the crab). */
  crab?: boolean;
}

const walk = (size = 0.4, at?: [number, number]): Part => ({ role: 'walk', size, at });

/** What every toy does on the island. */
export const PARTS: Record<string, Part> = {
  castle: { role: 'stand', size: 1.12 },
  house: { role: 'stand', size: 0.9 },
  tree: { role: 'stand', size: 0.62 },
  palm: { role: 'stand', size: 0.95 },
  cactus: { role: 'stand', size: 0.5 },
  sunflower: { role: 'stand', size: 0.6 },
  rose: { role: 'stand', size: 0.46 },
  tulip: { role: 'stand', size: 0.46 },
  clover: { role: 'stand', size: 0.4 },
  mushroom: { role: 'stand', size: 0.46 },
  leaf: { role: 'stand', size: 0.42 },
  pumpkin: { role: 'stand', size: 0.46 },
  rocket: { role: 'stand', size: 0.8 },
  snowman: { role: 'stand', size: 0.55 },
  owl: { role: 'perch', size: 0.32 },
  car: { role: 'road', size: 0.38, v: 1.0 },
  bus: { role: 'road', size: 0.52, v: 0.8 },
  tractor: { role: 'road', size: 0.44, v: 0.55 },
  train: { role: 'rails', size: 0.5, v: 1.25 },
  whale: { role: 'sea', size: 0.95, r: 6.2, v: 0.55, jump: 21 },
  dolphin: { role: 'sea', size: 0.5, r: 2.7, v: 1.2, jump: 6.5 },
  ship: { role: 'sea', size: 1.05, r: 9.4, v: -0.42, side: true },
  sailboat: { role: 'sea', size: 0.78, r: 4.3, v: 0.34, side: true },
  octopus: { role: 'moor', size: 0.52, at: [6.35, -9.0] },
  fish: { role: 'pond', size: 0.24, v: 0.5, jump: 5 },
  plane: { role: 'air', size: 0.72, r: 9.2, h: 5.6, v: 2.3, at: [0.4, 0.2] },
  ufo: { role: 'air', size: 0.56, r: 1.5, h: 4.3, v: 0.5, at: [6.4, 3.4] },
  bee: { role: 'air', size: 0.24, r: 0.95, h: 1.05, v: 0.8, at: [-5.0, -3.9] },
  ladybug: { role: 'air', size: 0.22, r: 1.0, h: 0.95, v: 0.6, at: [3.7, -5.3] },
  ghost: { role: 'air', size: 0.4, r: 2.3, h: 0.75, v: 0.45, at: [-2.2, 6.7] },
  crab: { role: 'beach', size: 0.32, crab: true },
  turtle: { role: 'beach', size: 0.36 },
  penguin: { role: 'beach', size: 0.38 },
  shell: { role: 'beach', size: 0.3 },
  frog: walk(0.34, [-5.2, -1.5]),
  lion: walk(0.44),
  unicorn: walk(0.46),
  dogface: walk(),
  catface: walk(),
  fox: walk(0.42),
  panda: walk(0.42),
  koala: walk(0.38, [4.2, 3.6]),
  rabbit: walk(0.38),
  teddy: walk(),
  robot: walk(0.42),
  santa: walk(0.42),
};
/** Everything else hops about in and around the village. */
const COMMON: Part = { role: 'walk', size: 0.34, at: [0.65, -0.55] };

export const partOf = (key: string): Part => PARTS[key] ?? COMMON;

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The shorter way from one direction to another. */
const turnTo = (from: number, to: number) => ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI;

type Doing = 'stay' | 'go' | 'sleep' | 'dance' | 'held' | 'fall' | 'game';

export interface Dweller extends Figure {
  part: Part;
  seed: number;
  doing: Doing;
  /** Seconds left of what it does, and since when. */
  left: number;
  since: number;
  /** Walkers: way to go, place of the step under way (0 to 1), steps left. */
  to: [number, number];
  from: [number, number];
  step: number;
  /** Direction it wants to look in. */
  want: number;
  /** A hop on the spot: 0 to 1, height, turn; -1: none. */
  hop: number;
  high: number;
  spin: number;
  /** Along its road, circle or rails. */
  way: number;
  speed: number;
  /** Where the player has put it. */
  home: [number, number] | null;
  /** Who it is talking to. */
  friend: Dweller | null;
  /** Height above its ground while it falls (a toy that arrives), and its speed. */
  drop: number;
  fall: number;
}

/** Length and time of one step of a walker of size 0.4. */
const STEP = 0.4;
const STEP_S = 0.4;

export class IslandLife {
  readonly all: Dweller[] = [];
  /** Seconds since the island was opened. */
  time = 0;
  /** 0 = day, 1 = night. */
  night = 0;
  /** They dance around the stage; the beat of the music (beats since it began). */
  party = false;
  beat = 0;
  /** Quiet mode: nobody hops high, nothing races. */
  calm = false;
  /** So much farther out (and up) than usual the swimmers, ships and flyers are: something lies in their way. */
  out = 0;
  /** Told when somebody lands, honks, splashes. */
  onSound: (what: 'land' | 'splash' | 'honk' | 'meet', d: Dweller) => void = () => {};
  private readonly road: Track;
  private readonly rails: Track;
  private readonly hole: [number, number];
  private seed = 1;

  constructor(
    readonly info: LandInfo,
    readonly map: LandMap,
  ) {
    this.road = new Track(info.road ?? [0, 0, 1, 0, 1, 1]);
    this.rails = new Track(info.rails ?? [0, 0, 1, 0, 1, 1]);
    const h = info.hole ?? [0, 0, 0, 0];
    this.hole = [this.rails.near(h[0], -h[1]), this.rails.near(h[2], -h[3])];
  }

  private rnd(): number {
    return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  }

  // ---- the ground ---------------------------------------------------------------------

  /** Height of the ground (or of the bottom of the sea) at a place. */
  ground(x: number, z: number): number {
    const { n, half, height } = this.map;
    const u = clamp(((x + half) / (2 * half)) * (n - 1), 0, n - 1.001);
    const v = clamp(((-z + half) / (2 * half)) * (n - 1), 0, n - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const k = j * n + i;
    return (height[k] * (1 - a) + height[k + 1] * a) * (1 - b) + (height[k + n] * (1 - a) + height[k + n + 1] * a) * b - 1;
  }

  /** What is there: 0 sea, 1 free, 2 pond, 3 rails, 4 the steep side of the hill, 5 something stands there. */
  kind(x: number, z: number): number {
    const { n, half, kind } = this.map;
    const i = Math.round(((x + half) / (2 * half)) * (n - 1));
    const j = Math.round(((-z + half) / (2 * half)) * (n - 1));
    return i < 0 || j < 0 || i >= n || j >= n ? 0 : kind[j * n + i];
  }

  /** Distance to the shore, positive on the land. */
  shore(x: number, z: number): number {
    return this.coast(Math.atan2(x, -z)) - Math.hypot(x, z);
  }

  /** Distance of the shore from the middle in a direction (0 = away from the player). */
  coast(a: number): number {
    const c = this.info.coast ?? [10];
    const u = ((((a + Math.PI) / TAU) % 1) + 1) % 1 * c.length;
    const i = Math.floor(u) % c.length;
    return c[i] + (c[(i + 1) % c.length] - c[i]) * (u - Math.floor(u));
  }

  /** The highest thing one can stand on: ground, or the water. */
  floor(x: number, z: number): number {
    return Math.max(this.ground(x, z), (this.info.level ?? -1.42));
  }

  private lightAt(x: number, z: number, out: Float32Array): void {
    const { m, half, light } = this.map;
    const u = clamp(((x + half) / (2 * half)) * (m - 1), 0, m - 1.001);
    const v = clamp(((-z + half) / (2 * half)) * (m - 1), 0, m - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const k = (j * m + i) * 9;
    const r = m * 9;
    for (let c = 0; c < 9; c++) out[c] = ((light[k + c] * (1 - a) + light[k + 9 + c] * a) * (1 - b) + (light[k + r + c] * (1 - a) + light[k + r + 9 + c] * a) * b) / 255;
  }

  // ---- who is there -------------------------------------------------------------------

  /** Puts the toys on the island. `homes`: where the player has put them (x, z). */
  settle(keys: readonly string[], homes: Record<string, [number, number]> = {}, seed = 1): void {
    this.seed = 1 + (Math.abs(Math.round(seed)) % 2147483000);
    this.all.length = 0;
    for (const key of keys) this.add(key, homes[key]);
  }

  add(key: string, home?: [number, number]): Dweller {
    const part = partOf(key);
    const d: Dweller = {
      key, part, x: 0, y: 0, z: 0, size: part.size, yaw: 0, squash: 1, bend: 0, roll: 0, nod: 0, light: new Float32Array(9), up: 0, shade: 1, slope: [0, 0], on: 1, px: 0,
      seed: this.rnd() * 100, doing: 'stay', left: 1 + this.rnd() * 5, since: 0, to: [0, 0], from: [0, 0], step: 0, want: 0, hop: -1, high: 0, spin: 0, way: this.rnd(), speed: 0, home: null, friend: null, drop: 0, fall: 0,
    };
    this.all.push(d);
    const fixed = this.info.homes?.[key];
    if (home && this.fits(d, home[0], home[1])) {
      d.home = home;
      [d.x, d.z] = home;
      d.yaw = d.want = Math.atan2(0 - d.x, 14 - d.z) * 0.6;
    } else if (part.role === 'stand' || part.role === 'perch') {
      const at = part.role === 'perch' ? this.info.roofs?.[1] : fixed;
      if (at) [d.x, d.z] = [at[0], -at[1]];
      else [d.x, d.z] = this.spot(d) ?? [0, 0];
      const v = this.info.village ?? [0, 0];
      d.yaw = d.want = part.role === 'perch' ? 0.2 : Math.atan2(v[0] - d.x, -v[1] - d.z + 5);
    } else if (part.role === 'walk' || part.role === 'beach') {
      const s = this.spot(d);
      if (s) [d.x, d.z] = s;
      d.yaw = d.want = (this.rnd() - 0.5) * 2;
    } else if (part.role === 'moor') [d.x, d.z] = [part.at?.[0] ?? 0, -(part.at?.[1] ?? 0)];
    // cars do not start inside each other
    if (part.role === 'road') d.way = this.all.filter((o) => o.part.role === 'road').length * 0.31;
    this.place(d, 0);
    return d;
  }

  of(key: string): Dweller | undefined {
    return this.all.find((d) => d.key === key);
  }

  /** Can this toy live here? The player may put a toy wherever something like it can be. */
  fits(d: { key: string; size: number }, x: number, z: number): boolean {
    const role = partOf(d.key).role;
    const k = this.kind(x, z);
    if (role === 'walk' || role === 'beach' || role === 'stand' || role === 'perch') {
      if (k !== 1 || this.shore(x, z) < 0.35) return false;
      const w = role === 'stand' ? d.size * 0.55 : d.size * 0.4;
      for (let i = 0; i < 6; i++) {
        const q = this.kind(x + w * Math.cos((i * TAU) / 6), z + w * Math.sin((i * TAU) / 6));
        if (q === 0 || q === 2 || q === 5) return false;
      }
      return !this.all.some((o) => o.key !== d.key && o.part.role === 'stand' && Math.hypot(o.x - x, o.z - z) < (o.size + d.size) * 0.55);
    }
    return false;
  }

  /** A free place in the area of a walker. */
  private spot(d: Dweller, near?: [number, number], reach = 3): [number, number] | null {
    const beach = d.part.role === 'beach';
    const at = d.home ?? (d.part.at ? [d.part.at[0], -d.part.at[1]] : null);
    for (let i = 0; i < 40; i++) {
      let x: number;
      let z: number;
      if (near) {
        const a = this.rnd() * TAU;
        const r = (0.35 + 0.65 * this.rnd()) * reach;
        [x, z] = [near[0] + r * Math.sin(a), near[1] + r * Math.cos(a)];
      } else if (beach && !d.home) {
        const a = this.rnd() * TAU - Math.PI;
        const r = this.coast(a) - 0.6 - this.rnd() * 0.7;
        [x, z] = [r * Math.sin(a), -r * Math.cos(a)];
      } else {
        const a = this.rnd() * TAU;
        const r = Math.sqrt(this.rnd()) * (at ? (d.home ? 1.8 : 3.4) : 7);
        [x, z] = [(at?.[0] ?? 0) + r * Math.sin(a), (at?.[1] ?? 0) + r * Math.cos(a)];
      }
      if (this.kind(x, z) !== 1) continue;
      const s = this.shore(x, z);
      if (beach && !d.home ? s < 0.45 || s > 1.45 : s < 1.6 && !d.home) continue;
      if (this.all.some((o) => o !== d && o.y < 1 && Math.hypot(o.x - x, o.z - z) < 0.55 * (o.size + d.size) + 0.1)) continue;
      return [x, z];
    }
    return null;
  }

  /** Nothing stands between two places. */
  private clear(x0: number, z0: number, x1: number, z1: number): boolean {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.14);
    for (let i = 1; i <= n; i++) if (this.kind(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n) !== 1) return false;
    return true;
  }

  // ---- what they do -------------------------------------------------------------------

  /** `dt` seconds later. */
  step(dt: number): void {
    this.time += dt;
    for (const d of this.all) {
      d.since += dt;
      this.live(d, dt);
      this.place(d, dt);
    }
  }

  /** A hop on the spot. */
  jump(d: Dweller, high = 0.3, spin = 0): void {
    if (d.hop >= 0 || d.doing === 'held' || d.doing === 'fall') return;
    d.hop = 0;
    d.high = this.calm ? Math.min(high, 0.08) : high;
    d.spin = spin;
    if (d.doing === 'sleep') this.wake(d);
  }

  wake(d: Dweller): void {
    if (d.doing !== 'sleep') return;
    d.doing = 'stay';
    d.left = 4 + this.rnd() * 6;
  }

  /** A game moves this toy: where it is now, how high over the ground, where it looks. `ground`: what it stands on, if that is not the bare ground. */
  guide(d: Dweller, x: number, z: number, lift: number, yaw: number, squash = 1, roll = 0, ground: number | null = null): void {
    d.doing = 'game';
    d.lead = true;
    d.friend = null;
    d.hop = -1;
    d.x = x;
    d.z = z;
    d.yaw = d.want = yaw;
    d.squash = squash;
    d.roll = roll;
    d.nod = d.bend = 0;
    d.wet = undefined;
    const g = ground ?? this.floor(x, z);
    d.up = lift;
    d.y = g + d.size + lift;
    const e = 0.16;
    d.slope = ground === null ? [clamp((this.ground(x + e, z) - this.ground(x - e, z)) / (2 * e), -1, 1), clamp((this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e), -1, 1)] : [0, 0];
    d.shade = 1;
    this.lightAt(x, z, d.light);
    if (Math.hypot(x, z) > this.map.half * 0.98) d.light[0] = d.light[1] = d.light[2] = 1;
  }

  /** The game lets it go: it goes on with its own life. */
  letGo(d: Dweller): void {
    if (d.doing !== 'game') return;
    d.doing = 'stay';
    d.lead = false;
    d.left = 1 + this.rnd() * 2;
    d.size = d.part.size;
    d.on = 1;
    if (d.part.role === 'road') d.way = this.road.near(d.x, d.z);
    if (d.part.role === 'rails') d.way = this.rails.near(d.x, d.z);
  }

  /** Whoever stands in the way of a running toy hops aside. True: somebody did. */
  makeWay(x: number, z: number, vx: number, vz: number, not: Dweller | null = null): Dweller | null {
    const v = Math.hypot(vx, vz);
    if (v < 0.5) return null;
    for (const d of this.all) {
      if (d === not || (d.part.role !== 'walk' && d.part.role !== 'beach') || d.doing === 'game' || d.doing === 'held' || d.doing === 'fall' || d.doing === 'dance') continue;
      const [dx, dz] = [d.x - x, d.z - z];
      if (Math.hypot(dx, dz) > 0.62 || (d.doing === 'go' && d.step > 0 && d.step < 2)) continue;
      const side = dx * vz - dz * vx > 0 ? 1 : -1;
      for (const s of [side, -side]) {
        const to: [number, number] = [d.x + (s * vz * 0.75 + vx * 0.25) / v, d.z + (-s * vx * 0.75 + vz * 0.25) / v];
        if (this.kind(to[0], to[1]) !== 1) continue;
        this.wake(d);
        d.friend = null;
        d.from = [d.x, d.z];
        d.to = to;
        d.step = 0.001;
        d.doing = 'go';
        d.want = d.yaw;
        return d;
      }
    }
    return null;
  }

  /** Looks at a place, for a moment. */
  lookAt(d: Dweller, x: number, z: number, secs = 3): void {
    d.want = Math.atan2(x - d.x, z - d.z);
    d.left = Math.max(d.left, secs);
    if (d.doing === 'go' && d.step === 0) d.doing = 'stay';
  }

  /** It stays where it is and looks at somebody (every picture, as long as it is wanted). */
  attend(d: Dweller, x: number, z: number): void {
    if (d.doing === 'go' || d.doing === 'sleep' || d.doing === 'dance') d.doing = 'stay';
    if (d.doing !== 'stay') return;
    d.friend = null;
    d.want = Math.atan2(x - d.x, z - d.z);
    d.left = Math.max(d.left, 1);
  }

  /** « Come here! »: up to four walkers near by come hopping to a place. How many. */
  call(x: number, z: number): number {
    if (this.party || this.kind(x, z) === 0) return 0;
    const near = this.all
      .filter((d) => (d.part.role === 'walk' || d.part.role === 'beach') && (d.doing === 'stay' || d.doing === 'go' || d.doing === 'sleep') && !d.home && Math.hypot(d.x - x, d.z - z) < 4.5)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    let n = 0;
    const from = this.rnd() * TAU;
    for (const d of near) {
      if (n >= 4) break;
      const a = from + (n * TAU) / 4;
      const r = 0.35 + d.size * 0.8;
      const to: [number, number] = [x + r * Math.sin(a), z + r * Math.cos(a)];
      if (this.kind(to[0], to[1]) !== 1 || !this.clear(d.x, d.z, to[0], to[1])) continue;
      this.wake(d);
      d.friend = null;
      d.from = [d.x, d.z];
      d.to = to;
      d.step = 0;
      d.doing = 'go';
      n++;
    }
    return n;
  }

  /** The finger holds it: it floats at this place. */
  hold(d: Dweller, x: number, z: number): void {
    d.doing = 'held';
    d.friend = null;
    d.hop = -1;
    [d.x, d.z] = [x, z];
  }

  /** The finger lets go: it stays there when it can; false: it goes back to `back`. */
  put(d: Dweller, back: [number, number]): boolean {
    const ok = this.fits(d, d.x, d.z);
    if (ok) d.home = [d.x, d.z];
    else [d.x, d.z] = back;
    d.doing = 'fall';
    d.drop = ok ? 0.55 : 0.9;
    d.fall = 0;
    return ok;
  }

  /** A new toy falls out of the sky onto the island. */
  arrive(key: string, x: number, z: number): Dweller {
    const d = this.of(key) ?? this.add(key);
    if (d.part.role === 'walk' || d.part.role === 'beach') [d.x, d.z] = [x, z];
    if (d.part.role !== 'road' && d.part.role !== 'rails' && d.part.role !== 'sea' && d.part.role !== 'pond' && d.part.role !== 'air' && d.part.role !== 'moor') {
      d.doing = 'fall';
      d.drop = 7;
      d.fall = 0;
    }
    return d;
  }

  /** Places around the stage for everybody who can walk. */
  gather(): void {
    const v = this.info.village ?? [0, 0];
    const guests = this.all.filter((d) => (d.part.role === 'walk' || d.part.role === 'beach') && !d.home);
    guests.sort((a, b) => a.size - b.size); // the small ones in front
    const rings = [1.42, 2.05, 2.62, 3.12, 4.35, 4.95];
    let r = 0;
    let used = 0;
    let room = Math.floor((TAU * rings[0]) / 0.72);
    for (const d of guests) {
      for (let tries = 0; tries < 200; tries++) {
        if (used >= room) {
          r = Math.min(r + 1, rings.length - 1);
          used = 0;
          room = Math.floor((TAU * rings[r]) / 0.74);
        }
        const a = ((used++ + (r % 2) * 0.5) / room) * TAU;
        const [x, z] = [v[0] + rings[r] * 1.04 * Math.sin(a), -v[1] + rings[r] * 0.96 * Math.cos(a)];
        if (this.kind(x, z) !== 1) continue;
        d.to = [x, z];
        d.from = [d.x, d.z];
        d.doing = 'dance';
        d.step = 0;
        d.friend = null;
        break;
      }
    }
  }

  private scatter(): void {
    for (const d of this.all)
      if (d.doing === 'dance') {
        d.doing = 'stay';
        d.left = 1 + this.rnd() * 6;
      }
  }

  dance(on: boolean): void {
    if (on === this.party) return;
    this.party = on;
    if (on) this.gather();
    else this.scatter();
  }

  private live(d: Dweller, dt: number): void {
    const R = d.part.role;
    d.left -= dt;
    if (d.hop >= 0) {
      const long = 0.36 + 0.42 * Math.sqrt(d.high);
      const was = d.hop;
      d.hop += dt / long;
      if (was < 0.84 && d.hop >= 0.84) this.onSound('land', d);
      if (d.hop >= 1) {
        d.hop = -1;
        d.yaw += d.spin;
        d.want += d.spin;
        d.spin = 0;
      }
    }
    if (d.doing === 'held' || d.doing === 'game') return;
    if (d.doing === 'fall') {
      d.fall += dt * 9;
      d.drop -= d.fall * dt;
      if (d.drop <= 0) {
        d.drop = 0;
        d.doing = 'stay';
        d.left = 2 + this.rnd() * 3;
        d.hop = 0.84; // it lands: flat, then up again
        d.high = 0.12;
        this.onSound('land', d);
      }
      return;
    }
    if (R !== 'walk' && R !== 'beach' && R !== 'stand' && R !== 'perch') return;
    const tired = this.night > 0.75 && !this.party && !d.friend && (d.seed * 7) % 1 < 0.6;
    if (d.doing === 'sleep') {
      if (!tired) this.wake(d);
      return;
    }
    if (d.doing === 'dance') return;
    if (tired && d.left <= 0 && d.doing === 'stay' && d.hop < 0) {
      d.doing = 'sleep';
      d.since = 0;
      return;
    }
    if (d.doing === 'go' || d.left > 0 || d.hop >= 0) return;
    // something new
    const luck = this.rnd();
    if (d.friend) {
      d.friend = null;
      d.left = 0.5 + this.rnd();
      return;
    }
    if (R === 'stand' || R === 'perch') {
      d.left = 5 + this.rnd() * 14;
      if (luck < 0.35 && !this.calm && d.size < 0.7) this.jump(d, 0.1 + 0.1 * this.rnd());
      else if (R === 'perch') d.want = (this.rnd() - 0.5) * 3;
      return;
    }
    if (luck < 0.14) {
      this.jump(d, 0.16 + 0.2 * this.rnd(), luck < 0.04 ? TAU * (luck < 0.02 ? 1 : -1) : 0);
      d.left = 1.2 + this.rnd() * 3;
      return;
    }
    if (luck < 0.30) {
      d.want += (this.rnd() - 0.5) * 2.6;
      d.left = 1 + this.rnd() * 3;
      return;
    }
    if (luck < 0.44) {
      // somebody near by: they look at each other and hop
      const f = this.all.find((o) => o !== d && !o.friend && o.doing === 'stay' && (o.part.role === 'walk' || o.part.role === 'beach') && Math.hypot(o.x - d.x, o.z - d.z) < 1.9);
      if (f) {
        d.friend = f;
        f.friend = d;
        d.left = f.left = 3 + this.rnd() * 2;
        d.want = Math.atan2(f.x - d.x, f.z - d.z);
        f.want = Math.atan2(d.x - f.x, d.z - f.z);
        this.jump(d, 0.2);
        this.onSound('meet', d);
        return;
      }
    }
    const t = this.spot(d, d.home ? undefined : [d.x, d.z], 2.6);
    if (t && this.clear(d.x, d.z, t[0], t[1])) {
      d.to = t;
      d.from = [d.x, d.z];
      d.doing = 'go';
      d.step = 0;
    } else d.left = 0.4 + this.rnd();
  }

  /** Walks a step; true when it has arrived. */
  private walk(d: Dweller, dt: number, pace = 1): boolean {
    const k = d.size / 0.4;
    const [dx, dz] = [d.to[0] - d.from[0], d.to[1] - d.from[1]];
    const long = Math.hypot(dx, dz);
    if (long < 0.02) return true;
    const n = Math.max(1, Math.round(long / (STEP * k)));
    const heading = Math.atan2(dx, dz) + (d.part.crab ? Math.PI / 2 : 0);
    d.want = heading;
    if (Math.abs(turnTo(d.yaw, heading)) > 0.9 && d.step === 0) return false; // turns first
    const before = d.step;
    d.step += (dt * pace) / (STEP_S * Math.sqrt(k));
    if (Math.floor(d.step) > Math.floor(before) && d.px > 30) this.onSound('land', d);
    const i = Math.min(Math.floor(d.step), n);
    const u = Math.min(d.step, n) - i;
    const g = (i + smooth(0.16, 0.84, u)) / n;
    d.x = d.from[0] + dx * Math.min(1, g);
    d.z = d.from[1] + dz * Math.min(1, g);
    return d.step >= n;
  }

  /** Shape of a hop at the moment u: height (0 to 1) and how tall the toy is. */
  private static hopping(u: number, high: number): [number, number] {
    const a = 0.16;
    if (u < a) return [0, 1 - 0.16 * Math.sin((u / a) * Math.PI * 0.5)];
    if (u > 1 - a) return [0, 1 - 0.17 * Math.cos(((u - 1 + a) / a) * Math.PI * 0.5)];
    const t = (u - a) / (1 - 2 * a);
    return [4 * t * (1 - t), 1 + 0.10 * Math.min(1, high * 3) * Math.abs(1 - 2 * t)];
  }

  /** Where everybody is now, and how it holds itself. */
  private place(d: Dweller, dt: number): void {
    if (d.doing === 'game') return;
    const t = this.time + d.seed;
    const P = d.part;
    const calm = this.calm;
    d.roll = d.nod = d.bend = 0;
    d.squash = 1;
    let lift = 0;
    let base: number | null = null;
    switch (P.role) {
      case 'road':
      case 'rails': {
        const T = P.role === 'road' ? this.road : this.rails;
        let go = P.v ?? 1;
        if (P.role === 'road')
          for (const o of this.all) {
            if (o === d || Math.hypot(o.x - d.x, o.z - d.z) > 1.5) continue;
            // somebody on the road ahead: wait, and honk
            const [ax, az] = [o.x - d.x, o.z - d.z];
            const ahead = ax * Math.sin(d.yaw) + az * Math.cos(d.yaw);
            const beside = Math.abs(ax * Math.cos(d.yaw) - az * Math.sin(d.yaw));
            if (ahead > 0.1 && ahead < 1.35 && beside < 0.42 && o.up < 0.5) {
              go = 0;
              if (d.speed > 0.3 && o.part.role !== 'road' && d.px > 40) this.onSound('honk', d);
            }
          }
        if (calm) go *= 0.6;
        d.speed += (go - d.speed) * Math.min(1, dt * 3);
        d.way = (d.way + (d.speed * dt) / T.long + 1) % 1;
        const [x, z, a] = T.at(d.way);
        [d.x, d.z] = [x, z];
        const turn = turnTo(d.yaw, a);
        d.yaw += dt ? turn * Math.min(1, dt * 7) : turn;
        d.roll = clamp(turn * 0.8, -0.12, 0.12);
        d.squash = 1 + 0.018 * Math.sin(t * 17) * Math.min(1, d.speed);
        if (P.role === 'rails') {
          base = -0.93;
          const [a0, a1] = this.hole;
          const inside = a0 < a1 ? d.way < a0 || d.way > a1 : d.way < a0 && d.way > a1;
          d.shade = inside ? 0 : 1;
        }
        break;
      }
      case 'sea': {
        const way = -(P.v ?? 0.5) * (calm ? 0.5 : 1);
        d.way += (way * dt) / (this.coast(d.way) + (P.r ?? 4) + this.out);
        const R = this.coast(d.way) * 0.35 + 10.2 * 0.65 + (P.r ?? 4) + this.out;
        const [x, z] = [R * Math.sin(d.way), -R * Math.cos(d.way)];
        const heading = d.way + (way > 0 ? Math.PI / 2 : -Math.PI / 2);
        // a direction on the ground: way to the right of the middle is x = sin, z = -cos
        const [vx, vz] = [Math.cos(d.way) * Math.sign(way), Math.sin(d.way) * Math.sign(way)];
        void heading;
        d.yaw = Math.atan2(vx, vz) + (P.side ? -Math.PI / 2 * Math.sign(way) : 0);
        [d.x, d.z] = [x, z];
        d.wet = this.info.level ?? -1.42;
        d.girth = P.side ? 1.15 : 0.95;
        base = d.wet - d.size * (P.side ? 0.22 : 0.62);
        lift = 0.035 * Math.sin(t * 1.1);
        d.roll = 0.05 * Math.sin(t * 0.9);
        d.nod = 0.04 * Math.sin(t * 0.7);
        if (!P.side) d.bend = 0.16 * Math.sin(t * (key(d) === 'whale' ? 1.6 : 4));
        if (P.jump && !calm) {
          const every = this.party ? P.jump * 0.45 : P.jump;
          const u = (t % every) / (key(d) === 'whale' ? 2.6 : 1.5);
          if (u < 1) {
            lift += Math.sin(u * Math.PI) * d.size * 2.5;
            d.nod += -Math.cos(u * Math.PI) * 0.75;
            if (d.hop < 0 && u > 0.9) {
              d.hop = 0.99; // once per jump
              this.onSound('splash', d);
            }
          }
        }
        d.shade = 0;
        break;
      }
      case 'moor': {
        d.wet = this.info.level ?? -1.42;
        d.girth = 0.8;
        base = d.wet - d.size * 0.55;
        lift = 0.06 * Math.sin(t * 1.2);
        d.yaw = 0.5 + 0.3 * Math.sin(t * 0.3);
        d.roll = 0.07 * Math.sin(t * 0.8);
        d.shade = 0;
        break;
      }
      case 'pond': {
        const p = this.info.pond;
        d.way += ((P.v ?? 0.5) * dt) / 0.8;
        const [vx, vz] = [Math.cos(d.way), -Math.sin(d.way)];
        [d.x, d.z] = [(p?.at[0] ?? 0) + 0.72 * Math.sin(d.way), -(p?.at[1] ?? 0) + 0.72 * Math.cos(d.way)];
        d.yaw = Math.atan2(vx, vz);
        d.wet = p?.y ?? -1.1;
        d.girth = 0.7;
        base = d.wet - d.size * 1.05;
        d.bend = 0.3 * Math.sin(t * 6);
        const u = (t % (P.jump ?? 6)) / 0.9;
        if (u < 1 && !calm) {
          lift = Math.sin(u * Math.PI) * 0.75;
          d.nod = -Math.cos(u * Math.PI) * 0.9;
        }
        d.shade = 0;
        break;
      }
      case 'air': {
        const [cx, cz] = [P.at?.[0] ?? 0, -(P.at?.[1] ?? 0)];
        const r = P.r ?? 2;
        d.way += ((P.v ?? 1) * (calm ? 0.6 : 1) * dt) / r;
        const w = r * (1 + 0.12 * Math.sin(d.way * 2 + d.seed));
        [d.x, d.z] = [cx + w * Math.sin(d.way), cz + w * Math.cos(d.way)];
        const yaw = Math.atan2(Math.cos(d.way), -Math.sin(d.way));
        const steady = key(d) === 'ufo' || key(d) === 'ghost';
        d.yaw = steady ? 0.4 * Math.sin(t * 0.4) : yaw;
        if (key(d) === 'plane') {
          d.roll = -0.30;
          d.nod = 0.05 * Math.sin(t * 0.7);
        } else if (key(d) === 'ufo') d.roll = 0.12 * Math.sin(t * 1.3);
        base = Math.max(this.floor(d.x, d.z), -1);
        lift = (P.h ?? 2) + 0.6 * this.out + 0.12 * Math.sin(t * 1.5) * (steady ? 1.4 : 1);
        d.shade = 0.8;
        break;
      }
      default: {
        // on their feet
        if (d.doing === 'go') {
          if (this.walk(d, dt, calm ? 0.7 : 1)) {
            d.doing = 'stay';
            d.left = 1.5 + this.rnd() * 6;
          } else if (d.step > 0) {
            const u = d.step % 1;
            const [h, q] = IslandLife.hopping(u, 0.15);
            lift = h * d.size * (calm ? 0.12 : 0.34);
            d.squash = q;
            d.roll = 0.09 * Math.sin(d.step * Math.PI);
          }
        } else if (d.doing === 'dance') {
          if (d.step >= 0 && !this.walk(d, dt, 2.1)) {
            const [h, q] = IslandLife.hopping(d.step % 1, 0.15);
            lift = h * d.size * 0.4;
            d.squash = q;
          } else {
            d.step = -1; // arrived: from now on the music leads
            const v = this.info.village ?? [0, 0];
            d.want = Math.atan2(v[0] - d.x, -v[1] - d.z);
            const b = this.beat + (Math.round(d.seed) % 2);
            const two = b % 2;
            if (!calm && two < 1) {
              const [h, q] = IslandLife.hopping(two, 0.3);
              lift = h * d.size * 0.62;
              d.squash = q;
            } else d.squash = 1 + 0.07 * Math.sin(two * TAU);
            d.roll = 0.16 * Math.sin(b * Math.PI);
            const turnAt = Math.floor(b / 8) % 4 === 3 ? smooth(0, 4, b % 8) * TAU : 0;
            d.yaw = d.want + turnAt;
          }
        } else if (d.doing === 'sleep') {
          const s = smooth(0, 1.2, d.since);
          d.squash = 1 - 0.10 * s + 0.018 * Math.sin(t * 1.3);
          d.nod = 0.16 * s;
          d.roll = 0.06 * s * Math.sin(d.seed);
        } else if (d.doing === 'held') {
          lift = 0.55;
          d.squash = 1.06 + 0.03 * Math.sin(t * 7);
          d.roll = 0.14 * Math.sin(t * 5);
        } else if (d.doing === 'fall') {
          lift = d.drop;
          d.squash = 1 + Math.min(0.12, d.fall * 0.02);
        } else {
          d.squash = 1 + 0.014 * Math.sin(t * 2.2);
          if (P.role === 'stand' && d.size < 0.7) d.roll = 0.035 * Math.sin(t * 1.4) * (this.party ? 2.4 : 1);
        }
        const turn = turnTo(d.yaw, d.want);
        if (d.hop < 0 || !d.spin) d.yaw += turn * (dt ? Math.min(1, dt * 7) : 1);
        d.shade = 1;
        if (P.role === 'perch' && !d.home) {
          const roof = this.info.roofs?.[1];
          if (roof) base = roof[2] - 0.02;
        }
      }
    }
    if (d.hop >= 0 && P.role !== 'sea') {
      const [h, q] = IslandLife.hopping(Math.min(1, d.hop), d.high);
      lift += h * d.high * Math.max(1, d.size * 1.6);
      d.squash *= q;
      if (d.spin) d.yaw += (d.spin * dt) / (0.36 + 0.42 * Math.sqrt(d.high)) - 0;
    }
    if (d.hop >= 1) d.hop = -1;
    if (P.role === 'sea' && d.hop >= 0) d.hop = -1;
    const g = base ?? this.floor(d.x, d.z);
    d.up = lift;
    d.y = g + d.size + lift;
    if (P.role !== 'sea' && P.role !== 'pond' && P.role !== 'moor') {
      const e = 0.16;
      const flat = P.role === 'rails' || P.role === 'perch';
      d.slope = flat ? [0, 0] : [clamp((this.ground(d.x + e, d.z) - this.ground(d.x - e, d.z)) / (2 * e), -1, 1), clamp((this.ground(d.x, d.z + e) - this.ground(d.x, d.z - e)) / (2 * e), -1, 1)];
    }
    this.lightAt(d.x, d.z, d.light);
    if (Math.hypot(d.x, d.z) > this.map.half * 0.98 || d.up > 1.6) d.light[0] = d.light[1] = d.light[2] = 1;
  }
}

const key = (d: Dweller): string => d.key;

/** A closed line on the ground, walked at an even pace. */
export class Track {
  readonly long: number;
  private readonly p: [number, number][] = [];
  private readonly s: number[] = [0];

  /** x, distance, x, distance ... */
  constructor(line: readonly number[]) {
    for (let i = 0; i + 1 < line.length; i += 2) this.p.push([line[i], -line[i + 1]]);
    const n = this.p.length;
    for (let i = 0; i < n; i++) this.s.push(this.s[i] + Math.hypot(this.p[(i + 1) % n][0] - this.p[i][0], this.p[(i + 1) % n][1] - this.p[i][1]));
    this.long = this.s[n];
  }

  /** Place and direction at u (0 to 1). */
  at(u: number): [number, number, number] {
    const n = this.p.length;
    const w = (((u % 1) + 1) % 1) * this.long;
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.s[mid] <= w) lo = mid;
      else hi = mid - 1;
    }
    const [a, b] = [this.p[lo], this.p[(lo + 1) % n]];
    const k = (w - this.s[lo]) / Math.max(1e-6, this.s[lo + 1] - this.s[lo]);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])];
  }

  /** The place of the line nearest to a point (0 to 1). */
  near(x: number, z: number): number {
    let best = 0;
    let far = 1e9;
    this.p.forEach((q, i) => {
      const d = Math.hypot(q[0] - x, q[1] - z);
      if (d < far) [far, best] = [d, this.s[i] / this.long];
    });
    return best;
  }
}
