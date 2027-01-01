// 5.0: the rules of the kart races. Eight karts on a closed road; a place is (s, u, h): along the lap, right of the middle, over
// the road (kart-road.ts). They steer, slide round bends and get a push for it, jump over ramps, bump each other, pop balloons
// with surprises, collect golden arrows. The other drivers feel the same road and the same laws.
//
// Steps of 1/60 second, its own dice: the same inputs give the same race (tests, ghosts). No picture and no sound: what happens
// is told in `events`.

import { Road, spot, turn } from './kart-road';

export const STEP = 1 / 60;
export const KARTS = 8;
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface KartInput {
  /** -1 left, 1 right. */
  steer: number;
  /** The slide button is held; pressed right now. */
  drift: boolean;
  hop: boolean;
  /** Uses the surprise; throws it behind. */
  item: boolean;
  back: boolean;
  brake: number;
}

export const still = (): KartInput => ({ steer: 0, drift: false, hop: false, item: false, back: false, brake: 0 });

/** What a balloon holds. */
export type Item = 'turbo' | 'turbo3' | 'arrow' | 'arrow3' | 'honey' | 'bubble' | 'spring' | 'magnet' | 'cloud' | 'gold' | 'boomer' | 'paint' | 'whirl' | 'snow';
export const ITEMS: readonly Item[] = ['turbo', 'turbo3', 'arrow', 'arrow3', 'honey', 'bubble', 'spring', 'magnet', 'cloud', 'gold', 'boomer', 'paint', 'whirl', 'snow'];

/** Chances by place: the leader, the field, the last ones. */
const CHANCE: Record<Item, [number, number, number]> = {
  turbo: [12, 18, 10],
  turbo3: [0, 11, 24],
  arrow: [6, 16, 8],
  arrow3: [0, 8, 12],
  honey: [30, 7, 0],
  bubble: [26, 8, 5],
  spring: [5, 7, 5],
  magnet: [10, 5, 1],
  cloud: [0, 2, 7],
  gold: [0, 0, 20],
  // the arrow that comes back, the paint balloon, the whirlwind, the snowball
  boomer: [10, 9, 3],
  paint: [2, 13, 10],
  whirl: [0, 6, 9],
  snow: [4, 10, 8],
};

/** The four classes, from the smallest children to champions. */
export interface RaceClass {
  /** Top speed, units per second. */
  speed: number;
  /** How good and how cunning the others are, 0 to 1. */
  skill: number;
  /** Help with steering: with the switch on, and off. */
  help: number;
  bare: number;
  /** How the others wait and hurry for a person: always so much slower; at most so much more when ahead; at most so much faster when behind, from so far. */
  ease: number;
  wait: number;
  hurry: number;
  from: number;
}
export const CLASSES: readonly RaceClass[] = [
  { speed: 12.2, skill: 0.2, help: 0.9, bare: 0.35, ease: 0.072, wait: 0.16, hurry: 0.04, from: 18 },
  { speed: 14.2, skill: 0.58, help: 0.7, bare: 0.3, ease: 0.036, wait: 0.12, hurry: 0.058, from: 10 },
  { speed: 16.2, skill: 0.88, help: 0.6, bare: 0.3, ease: 0.008, wait: 0.085, hurry: 0.07, from: 8 },
  { speed: 17.8, skill: 1, help: 0.52, bare: 0.2, ease: -0.012, wait: 0.1, hurry: 0.115, from: 4 },
];

/** How a car differs from the others: 1 = as all. */
export interface CarStats {
  speed: number;
  pull: number;
  turn: number;
  slide: number;
  weight: number;
}

export const CARS: Record<string, CarStats> = {
  kart: { speed: 1.0, pull: 1.0, turn: 1.0, slide: 1.0, weight: 1.0 },
  duck: { speed: 0.985, pull: 1.12, turn: 1.05, slide: 1.0, weight: 0.85 },
  buggy: { speed: 0.99, pull: 1.06, turn: 1.02, slide: 0.96, weight: 1.05 },
  gt: { speed: 1.015, pull: 0.96, turn: 0.98, slide: 1.06, weight: 1.0 },
  retro: { speed: 1.02, pull: 0.92, turn: 0.96, slide: 1.02, weight: 1.05 },
  shark: { speed: 1.01, pull: 1.0, turn: 1.0, slide: 1.04, weight: 1.05 },
  formula: { speed: 1.03, pull: 0.94, turn: 1.0, slide: 0.98, weight: 0.95 },
  monster: { speed: 0.995, pull: 0.96, turn: 0.97, slide: 0.94, weight: 1.35 },
  rocketcar: { speed: 1.035, pull: 0.9, turn: 0.95, slide: 1.0, weight: 1.0 },
  golden: { speed: 1.03, pull: 1.02, turn: 1.02, slide: 1.06, weight: 1.0 },
};

export interface Mind {
  /** 0 to 1. */
  skill: number;
  /** Its own pace, its habit of driving beside the best line. */
  pace: number;
  aside: number;
  /** Seconds until it uses what it holds. */
  wait: number;
  /** Where it goes round something: to the right by so much, for so long. */
  dodge: number;
  dodgeT: number;
  sliding: boolean;
  /** How it drives: 0 daring, 1 careful, 2 tricky. */
  style: number;
  /** A mistake: seconds left of it, and to which side. */
  slip: number;
  slipSide: number;
}

export interface Kart {
  i: number;
  toy: string;
  car: string;
  stats: CarStats;
  /** null: a person. */
  mind: Mind | null;
  s: number;
  u: number;
  /** Over the road, and how fast that grows. */
  h: number;
  vh: number;
  air: boolean;
  airT: number;
  v: number;
  /** Heading against the road, to the right. */
  psi: number;
  /** Way since the first start line (negative on the grid). */
  way: number;
  lap: number;
  place: number;
  /** Steering as it is carried out. */
  steer: number;
  /** Slide: side (0: none), how long, its charge (0 to 3), angle of the car against its way. */
  slide: number;
  slideT: number;
  charge: number;
  level: number;
  skew: number;
  /** A push: seconds left, how strong; where it came from. */
  push: number;
  pushK: number;
  coins: number;
  /** All golden arrows it has picked up. */
  gold: number;
  item: Item | null;
  uses: number;
  /** Seconds until the balloon shows what it held. */
  roll: number;
  next: Item | null;
  /** Hit: seconds it still spins; pressed flat; its bubble; its golden ride; magnet; under a cloud. */
  spin: number;
  spinT: number;
  bubble: number;
  ride: number;
  magnet: number;
  rain: number;
  /** Paint over the eyes; rolled flat by a snowball: seconds left. */
  splash: number;
  flat: number;
  /** Nothing can hit it for so long. */
  safe: number;
  trick: number;
  tricks: number;
  /** Air behind another one. */
  tow: number;
  rough: boolean;
  /** Seconds since the start when it was through (null: still driving). */
  done: number | null;
  laps: number[];
  /** How it turns while it is in the air. */
  bumpT: number;
  /** For the picture: how the last step moved it. */
  ds: number;
  du: number;
  /** Online: another phone drives it (kart-net.ts says where it is); nothing here may hit or push it. */
  remote?: boolean;
}

export type ShotKind = 'arrow' | 'straight' | 'boomer' | 'paint' | 'whirl' | 'snow';
/** Why somebody is hit. */
export type Hit = 'arrow' | 'honey' | 'ride' | 'cloud' | 'boomer' | 'paint' | 'whirl' | 'snow';

export interface Shot {
  id: number;
  kind: ShotKind;
  /** Over the road (a paint balloon flies in an arc); how big a snowball has grown. */
  h: number;
  r: number;
  /** A boomerang: how far it is from who threw it, along the road, which way it was thrown, and where across it started and swings. */
  rel: number;
  dir: number;
  u0: number;
  swing: number;
  /** Who has been hit by it already (one bit each). */
  met: number;
  /** A boomerang thrown for the second time: it is not caught again. */
  once: boolean;
  s: number;
  u: number;
  v: number;
  by: number;
  /** Whom it follows. */
  to: number;
  t: number;
  dead: boolean;
}

export interface Puddle {
  id: number;
  s: number;
  u: number;
  by: number;
  t: number;
  dead: boolean;
  kind: 'honey' | 'paint';
}

export interface Balloon {
  s: number;
  u: number;
  /** Seconds until it is there again (0: it is there). */
  gone: number;
}

export type KartEvent =
  | { k: 'count'; n: number }
  | { k: 'go' }
  | { k: 'start'; i: number }
  | { k: 'hop'; i: number }
  | { k: 'slide'; i: number }
  | { k: 'level'; i: number; n: number }
  | { k: 'push'; i: number; n: number; from: 'slide' | 'pad' | 'item' | 'trick' | 'start' | 'tow' }
  | { k: 'jump'; i: number }
  | { k: 'trick'; i: number }
  | { k: 'land'; i: number; hard: number }
  | { k: 'wall'; i: number; hard: number }
  | { k: 'bump'; i: number; j: number; hard: number }
  | { k: 'coin'; i: number; n: number }
  | { k: 'lose'; i: number; n: number }
  | { k: 'pop'; i: number; n: number }
  | { k: 'got'; i: number; item: Item }
  | { k: 'use'; i: number; item: Item }
  | { k: 'hit'; i: number; by: number; how: Hit }
  | { k: 'catch'; i: number }
  | { k: 'saved'; i: number }
  | { k: 'shotdead'; id: number; s: number; u: number }
  | { k: 'lap'; i: number; n: number; time: number }
  | { k: 'done'; i: number; place: number };

export interface RaceSetup {
  road: Road;
  start: number;
  laps: number;
  items: readonly number[];
  pads: readonly number[][];
  coins: readonly [number, number][];
  /** 0 calm, 1 quick, 2 wild. */
  speed: number;
  /** How good the others are, 0 to 1. */
  skill: number;
  /** Help with steering, 0 to 1. */
  help: number;
  drivers: { toy: string; car: string; person: boolean }[];
  seed: number;
  /** Without balloons and others (against the clock). */
  plain?: boolean;
}

/** Top speeds of the four classes (units per second). */
export const SPEEDS = CLASSES.map((c) => c.speed);
/** The help with steering in a class, with the switch on or off: one place, for every class there is. */
export const helpOf = (speed: number, on: boolean): number => {
  const c = CLASSES[speed] ?? CLASSES[1];
  return on ? c.help : c.bare;
};
const G = 17;
const TURN = 1.95;
const LEVELS = [0.7, 1.6, 2.7];
const PUSHES = [0.55, 1.0, 1.6];
/** A kart is so long and so wide (from its middle). */
const LONG = 0.82;
const WIDE = 0.55;

/** The best line: as straight as the road allows, away from its edges. */
export function racingLine(road: Road, edge = 1.05): Float32Array {
  const n = road.n;
  const o = new Float32Array(n);
  const w = spot();
  const [P, R] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  const most = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    road.at(i * road.ds, w);
    P.set(w.p, i * 3);
    R.set(w.R, i * 3);
    most[i] = Math.max(0.2, w.hw - edge);
  }
  for (const [step, times] of [[24, 60], [14, 90], [8, 120], [4, 90]] as const)
    for (let q = 0; q < times; q++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i - step + n) % n, (i + step) % n];
        let d = 0;
        for (let c = 0; c < 3; c++) d += ((P[a * 3 + c] + R[a * 3 + c] * o[a] + P[b * 3 + c] + R[b * 3 + c] * o[b]) / 2 - P[i * 3 + c] - R[i * 3 + c] * o[i]) * R[i * 3 + c];
        o[i] = clamp(o[i] + d * 0.5, -most[i], most[i]);
      }
  return o;
}

/** Rows of golden arrows: along the best line, from side to side, in arcs. [s, u] each. */
export function coinRows(road: Road, line: Float32Array, start: number, items: readonly number[], seed = 3): [number, number][] {
  const out: [number, number][] = [];
  let q = seed;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) rnd();
  let s = 22;
  while (s < road.L - 16) {
    const kind = Math.floor(rnd() * 3);
    const n = 5 + Math.floor(rnd() * 3);
    if (!items.some((x) => Math.abs(road.gap(x, start + s + n)) < n + 7) && !road.ramps.some((r) => Math.abs(road.gap(r.s, start + s + n)) < n + 8)) {
      const w = spot();
      const side = rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const at = road.wrap(start + s + i * 1.9);
        road.at(at, w);
        const best = line[Math.floor(at / road.ds) % road.n];
        const room = w.hw - 0.75;
        const u = kind === 0 ? best : kind === 1 ? side * room * 0.75 * Math.sin((i / (n - 1) - 0.5) * Math.PI) : side * room * 0.62;
        out.push([at, clamp(u, -room, room)]);
      }
    }
    s += n * 1.9 + 11 + rnd() * 15;
  }
  // a secret: where a wide lawn lets one cut a bend, three arrows wait out on the grass, on the inner side
  const wide: number[] = [];
  const w = spot();
  for (let at = 0; at < road.L; at += 1) {
    road.at(at, w);
    if (Math.min(w.left, w.right) >= 5) wide.push(at);
  }
  if (wide.length) {
    const mid = wide[wide.length >> 1];
    const side = line[Math.floor(mid / road.ds) % road.n] < 0 ? -1 : 1;
    for (let i = -1; i <= 1; i++) {
      const at = road.wrap(mid + i * 2.2);
      road.at(at, w);
      out.push([at, side * (w.hw + 2.8)]);
    }
  }
  return out;
}

/** Where a kart is and how it moves: only ever finite numbers. */
const SOUND = ['s', 'u', 'v', 'psi', 'way', 'du', 'ds', 'skew', 'h', 'vh', 'steer'] as const;

export class Race {
  readonly karts: Kart[] = [];
  readonly balloons: Balloon[] = [];
  readonly coins: Balloon[] = [];
  readonly shots: Shot[] = [];
  readonly puddles: Puddle[] = [];
  readonly events: KartEvent[] = [];
  readonly line: Float32Array;
  readonly road: Road;
  /** Seconds: below 0 before the start. */
  t = -4.2;
  over = false;
  /** A flash that wets everybody before the one who made it: seconds left. */
  private count = 4;
  private seed: number;
  private ids = 1;
  private readonly at = spot();
  private readonly top: number;

  constructor(readonly o: RaceSetup) {
    const { road } = o;
    this.road = road;
    this.line = racingLine(road);
    this.seed = 1 + ((o.seed * 7919) % 2147483646);
    for (let i = 0; i < 5; i++) this.rnd();
    this.top = SPEEDS[o.speed] ?? SPEEDS[1];
    if (!o.plain) for (const s of o.items) {
      road.at(s, this.at);
      const n = 5;
      const w = this.at.hw - 0.75;
      for (let i = 0; i < n; i++) this.balloons.push({ s, u: -w + (2 * w * i) / (n - 1), gone: 0 });
    }
    for (const [s, u] of o.coins) this.coins.push({ s, u, gone: 0 });
    const rest = o.drivers.length;
    o.drivers.forEach((d, i) => {
      const back = 2.4 + i * 1.75;
      const s = road.wrap(o.start - back);
      const pace = 1 - 0.012 * ((i * 5) % rest);
      this.karts.push({
        i, toy: d.toy, car: d.car, stats: CARS[d.car] ?? CARS.kart, mind: d.person ? null : { skill: o.skill, pace, aside: (this.rnd() - 0.5) * 1.3, wait: 2, dodge: 0, dodgeT: 0, sliding: false, style: o.plain ? 0 : i % 3, slip: 0, slipSide: 1 },
        s, u: i % 2 ? 1.35 : -1.35, h: 0, vh: 0, air: false, airT: 0, v: 0, psi: 0, way: -back, lap: 0, place: i + 1, steer: 0, slide: 0, slideT: 0, charge: 0, level: 0, skew: 0, push: 0, pushK: 1, coins: 0, gold: 0,
        item: null, uses: 0, roll: 0, next: null, spin: 0, spinT: 1, bubble: 0, ride: 0, magnet: 0, rain: 0, splash: 0, flat: 0, safe: 0, trick: 0, tricks: 0, tow: 0, rough: false, done: null, laps: [], bumpT: 0, ds: 0, du: 0,
      });
    });
  }

  rnd(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** The best place across the road at s. */
  best(s: number): number {
    return this.line[Math.floor(this.road.wrap(s) / this.road.ds) % this.road.n];
  }

  /** One step. `input`: what the person with this number does. */
  step(input: (i: number) => KartInput): void {
    const was = this.t;
    this.t += STEP;
    if (this.t < 0) {
      const n = Math.ceil(-this.t);
      if (n < this.count && n <= 3) {
        this.count = n;
        this.events.push({ k: 'count', n });
      }
    } else if (was < 0) this.events.push({ k: 'go' });
    const kept = this.karts.map((k) => SOUND.map((f) => k[f]));
    for (const k of this.karts) {
      if (k.remote) continue;
      const own = k.mind ? null : input(k.i);
      const q = k.done !== null || !own ? this.think(k) : own;
      if (this.t < 0) {
        this.grid(k, q);
        continue;
      }
      this.drive(k, q);
    }
    if (this.t < 0) return;
    this.meet();
    this.things();
    // never a number that is none: one bad value would spread to everything and stay. The kart keeps what it had
    this.karts.forEach((k, i) => SOUND.forEach((f, n) => Number.isFinite(k[f]) || (k[f] = kept[i][n])));
    this.rank();
  }

  /** Before the start: whoever presses in the right moment gets a push. */
  private grid(k: Kart, q: KartInput): void {
    k.steer += (q.steer - k.steer) * 0.2;
    if (q.hop && k.trick === 0) k.trick = this.t > -0.42 ? 2 : this.t > -1.6 ? 1 : 0;
    if (k.mind && this.t > -0.05 && k.trick === 0) k.trick = this.rnd() < 0.25 + 0.4 * k.mind.skill ? 2 : 3;
  }

  // ---- a kart on the road ---------------------------------------------------------------------------------------------------

  private drive(k: Kart, q: KartInput): void {
    const { road } = this;
    const dt = STEP;
    const w = road.at(k.s, this.at);
    if (this.t < STEP * 1.5) {
      // the start: a push for who pressed in time
      if (k.trick === 2) this.shove(k, 0.9, 1.34, 'start', 1);
      k.trick = 0;
      this.events.push({ k: 'start', i: k.i });
    }
    for (const n of ['push', 'spin', 'bubble', 'ride', 'magnet', 'rain', 'splash', 'flat', 'safe', 'bumpT'] as const) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt);
    const hit = k.spin > 0;
    const ride = k.ride > 0;
    // steering is carried out quickly, not at once
    const want = hit ? 0 : clamp(q.steer, -1, 1);
    k.steer += (want - k.steer) * (1 - Math.exp(-dt * (Math.abs(want) > Math.abs(k.steer) ? 11 : 15)));
    // ---- slide
    const quick = k.v > this.top * 0.5;
    if (q.hop && !k.air && !hit && !ride) {
      k.vh = 2.5;
      k.air = true;
      k.airT = 0;
      k.trick = 0;
      this.events.push({ k: 'hop', i: k.i });
    } else if (q.hop && k.air && k.airT > 0.02 && k.trick === 0 && k.tricks > 0) {
      k.trick = 1; // a trick over a ramp
      this.events.push({ k: 'trick', i: k.i });
    }
    if (!k.slide && q.drift && quick && !hit && !ride && Math.abs(k.steer) > 0.22 && !k.rough && (!k.air || k.airT > 0.12)) {
      k.slide = Math.sign(k.steer);
      k.slideT = 0;
      k.charge = 0;
      k.level = 0;
      this.events.push({ k: 'slide', i: k.i });
    }
    if (k.slide) {
      const stop = !q.drift || !quick || hit || ride || k.rough;
      if (stop) this.unslide(k, !hit && !k.rough && !ride);
      else if (!k.air) {
        k.slideT += dt;
        k.charge += dt * (0.86 + 0.42 * clamp(k.steer * k.slide, 0, 1)) * k.stats.slide;
        const n = LEVELS.filter((x) => k.charge >= x).length;
        if (n > k.level) {
          k.level = n;
          this.events.push({ k: 'level', i: k.i, n });
        }
      }
    }
    // ---- which way it points
    const pace = clamp(k.v / 6, 0, 1);
    let rate = k.steer * TURN * k.stats.turn * pace * (1 - 0.16 * smooth(this.top * 0.8, this.top * 1.4, k.v));
    if (k.slide) rate = k.slide * (1.22 + 0.98 * clamp(k.steer * k.slide, -1, 1)) * pace * k.stats.turn;
    if (k.air) rate *= 0.45;
    if (hit) rate = 0;
    const bend = w.k * k.v * Math.cos(k.psi) / Math.max(0.35, 1 - w.k * k.u);
    let help = this.o.help;
    if (k.mind || k.done !== null) help = 0.55;
    if (ride) help = 1;
    if (hit) help = 0.9;
    k.psi += (rate - bend * (1 - help * (k.slide ? 0.35 : 1))) * dt;
    // it straightens by itself when nobody steers
    k.psi -= k.psi * (1.5 * help + (hit ? 1.2 : 0) + (ride ? 3 : 0)) * (1 - Math.min(1, Math.abs(k.steer))) * dt * (k.slide ? 0.2 : 1);
    if (help > 0.7 && !k.slide) k.psi = clamp(k.psi, -0.72, 0.72);
    // the help keeps a person on the road: strongly in the calm class, hardly in the wild one, not at all without it
    const hold = k.mind || k.done !== null || hit || ride || k.air ? 0 : clamp((this.o.help - 0.45) / 0.41, 0, 1);
    if (hold > 0) {
      const side = k.u + k.v * Math.sin(k.psi) * 0.42 > 0 ? 1 : -1;
      const over = side * (k.u + k.v * Math.sin(k.psi) * 0.42) - (w.hw - 0.8);
      if (over > 0 && k.psi * side > -0.12) k.psi -= side * Math.min(1, over / 0.9) * 4.2 * hold * hold * (k.slide ? 0.7 : 1) * dt;
    }
    k.psi = clamp(turn(k.psi), -1.25, 1.25);
    k.skew += ((k.slide ? k.slide * (0.34 + 0.16 * clamp(k.steer * k.slide, 0, 1)) : 0) - k.skew) * (1 - Math.exp(-dt * 9));
    // ---- how fast
    let top = this.top * k.stats.speed * (1 + 0.0055 * k.coins);
    if (k.mind) top *= k.mind.pace * this.band(k);
    else if (k.done !== null) top *= 0.86;
    if (k.rough && !ride && !(k.push > 0) && !(k.bubble > 0)) top *= k.car === 'monster' || k.car === 'buggy' ? 0.68 : 0.56;
    if (k.rain > 0) top *= 0.72;
    if (k.flat > 0 && !ride) top *= 0.64;
    if (k.splash > 0 && !ride) top *= 0.94;
    if (k.slide) top *= 0.985;
    if (q.brake > 0) top *= 1 - 0.75 * q.brake;
    if (k.push > 0) top *= k.pushK;
    if (ride) top = this.top * 1.62;
    if (hit) top = 0;
    const pull = k.push > 0 || ride ? 5.2 : 1.25 * k.stats.pull + 1.6 * smooth(6, 0, k.v);
    const slow = hit ? 2.6 : k.rough ? 3.4 : q.brake > 0 ? 3 : 1.15;
    k.v += (top - k.v) * (1 - Math.exp(-dt * (top > k.v ? pull : slow)));
    if (k.v < 0.02) k.v = 0;
    // ---- where it goes
    const c = Math.max(0.35, 1 - w.k * k.u);
    const ds = ((k.v * Math.cos(k.psi)) / c) * dt;
    const du = k.v * Math.sin(k.psi) * dt;
    const [g0] = road.ramp(k.s, k.u);
    k.ds = ds;
    k.du = du;
    k.s = road.wrap(k.s + ds);
    k.u += du;
    k.way += ds;
    const n = road.at(k.s, this.at);
    // ---- the edges
    const most = k.u > 0 ? n.hw + n.right - WIDE : n.hw + n.left - WIDE;
    if (Math.abs(k.u) > most) {
      const side = Math.sign(k.u);
      const hard = Math.abs(Math.sin(k.psi)) * k.v;
      k.u = side * most;
      if (k.psi * side > 0) {
        k.psi *= -0.28;
        k.v *= 1 - clamp(hard / 16, 0, 0.42);
        if (hard > 1.2 && k.bumpT <= 0) {
          this.events.push({ k: 'wall', i: k.i, hard });
          k.bumpT = 0.35;
          if (k.slide) this.unslide(k, false);
        }
      }
    }
    const off = Math.abs(k.u) - n.hw;
    k.rough = off > 0.12 && !k.air && n.kind < 0.5;
    // ---- up and down
    const [g, steep] = road.ramp(k.s, k.u);
    if (k.air) {
      k.airT += dt;
      k.vh -= G * dt;
      k.h += k.vh * dt;
      if (k.h <= g) {
        const hard = -k.vh;
        k.h = g;
        k.vh = 0;
        k.air = false;
        if (k.airT > 0.2) this.events.push({ k: 'land', i: k.i, hard });
        if (k.trick === 1 && k.tricks > 0) this.shove(k, 0.85, 1.32, 'trick', 1);
        k.trick = k.tricks = 0;
      }
    } else if (g0 > g + 0.05 && g0 > 0.25) {
      // over the end of a ramp
      const [, was] = road.ramp(k.s - ds * 1.01, k.u);
      k.h = g0;
      k.air = true;
      k.airT = 0;
      k.vh = Math.max(3.2, k.v * Math.max(was, steep) * 1.55);
      k.trick = 0;
      k.tricks = 1;
      this.events.push({ k: 'jump', i: k.i });
      if (k.mind && this.rnd() < 0.35 + 0.5 * k.mind.skill) k.trick = 1;
    } else k.h = g;
    // ---- lap
    const lap = Math.floor(k.way / road.L) + 1;
    if (lap > k.lap) {
      k.lap = lap;
      if (lap > 1) {
        const time = this.t - k.laps.reduce((a, b) => a + b, 0);
        k.laps.push(time);
        if (k.done === null) {
          if (lap > this.o.laps) {
            k.done = this.t;
            this.rank();
            this.events.push({ k: 'done', i: k.i, place: k.place });
          } else this.events.push({ k: 'lap', i: k.i, n: lap, time });
        }
      }
    }
    // ---- what it holds
    if (k.roll > 0) {
      k.roll -= dt;
      if (k.roll <= 0 && k.next) {
        k.item = k.next;
        k.uses = k.item === 'turbo3' || k.item === 'arrow3' ? 3 : 1;
        k.next = null;
        this.events.push({ k: 'got', i: k.i, item: k.item });
        if (k.mind) k.mind.wait = 1 + this.rnd() * 4;
      }
    }
    if (q.item && k.item && !hit && k.done === null) this.use(k, q.back);
  }

  private unslide(k: Kart, good: boolean): void {
    if (good && k.level > 0) this.shove(k, PUSHES[k.level - 1] * (0.9 + 0.1 * k.stats.slide), 1.24 + 0.05 * k.level, 'slide', k.level);
    // the car goes where it points now
    k.psi += k.skew * 0.25;
    k.slide = 0;
    k.charge = k.level = 0;
  }

  private shove(k: Kart, secs: number, much: number, from: 'slide' | 'pad' | 'item' | 'trick' | 'start' | 'tow', n: number): void {
    if (k.push > 0 && k.pushK > much) secs *= 0.6;
    // a push blows the paint away and puffs a flat kart up again
    if (from !== 'tow') [k.splash, k.flat] = [k.splash * 0.4, 0];
    k.push = Math.max(k.push, secs);
    k.pushK = Math.max(k.push > secs ? k.pushK : 0, much);
    this.events.push({ k: 'push', i: k.i, n, from });
  }

  /** The others wait a little for a person who is far behind, and hurry when the person is far away; among themselves they stay
   *  close; in the person's last lap the field draws together. */
  private band(k: Kart): number {
    let gap = 0;
    let n = 0;
    let last = false;
    let lead = 0;
    for (const p of this.karts) {
      lead = Math.max(lead, p.way - k.way);
      if (p.mind || p.done !== null) continue;
      gap = k.way - p.way;
      last ||= p.lap >= this.o.laps;
      n++;
    }
    if (!n) return 1;
    const c = CLASSES[this.o.speed] ?? CLASSES[1];
    const tight = last ? 1.35 : 1;
    const pack = 1 + Math.min(0.045, Math.max(0, lead - 10) * 0.001);
    if (gap > 0) return pack * (1 - c.ease - Math.min(c.wait * tight, Math.max(0, gap - (last ? 2 : 4)) * 0.0028 * tight));
    return pack * (1 - c.ease + Math.min(c.hurry * tight, Math.max(0, -gap - c.from / tight) * 0.0016 * tight));
  }

  // ---- things ---------------------------------------------------------------------------------------------------------------

  /** Online: a surprise that was used on another phone starts here too, from where its kart was then. */
  launch(k: Kart, item: Item, back: boolean, s: number, u: number, v: number, again = false): void {
    const was = [k.s, k.u, k.v, k.item, k.uses] as const;
    // (again: a boomerang that had come back; it is not caught a second time)
    [k.s, k.u, k.v, k.item, k.uses] = [s, u, v, item, again ? -1 : 1];
    this.use(k, back);
    [k.s, k.u, k.v, k.item, k.uses] = was;
  }

  private use(k: Kart, back: boolean): void {
    const it = k.item as Item;
    this.events.push({ k: 'use', i: k.i, item: it });
    // (uses -1: a boomerang that came back; it does not come into the hand a second time)
    const again = k.uses < 0;
    if (--k.uses <= 0) k.item = null;
    const fire = (kind: ShotKind) => {
      const seeks = (kind === 'arrow' || kind === 'paint') && !back;
      const ahead = seeks ? this.karts.filter((o) => o.i !== k.i && o.done === null && o.place < k.place).sort((a, b) => b.place - a.place)[0] : undefined;
      const fast = Math.max(k.v, this.top);
      const v = kind === 'whirl' ? (back ? 2 : fast + 2.5) : kind === 'snow' ? (back ? -6 : fast + 4) : kind === 'paint' ? (back ? -5 : fast + 10) : back ? -14 : fast + 12.5;
      const from = back ? -1.4 : 1.4;
      this.shots.push({ id: this.ids++, kind, h: 0, r: kind === 'snow' ? 0.45 : 0, rel: from, dir: back ? -1 : 1, u0: k.u, swing: (k.u > 0 ? -1 : 1) * 2.1, met: 0, once: again, s: this.road.wrap(k.s + from), u: k.u, v, by: k.i, to: ahead ? ahead.i : -1, t: 0, dead: false });
    };
    if (it === 'turbo' || it === 'turbo3') this.shove(k, 1.15, 1.42, 'item', 3);
    else if (it === 'arrow') fire('arrow');
    else if (it === 'arrow3') fire('straight');
    else if (it === 'boomer' || it === 'paint' || it === 'whirl' || it === 'snow') fire(it);
    else if (it === 'honey') this.puddles.push({ id: this.ids++, s: this.road.wrap(k.s - 1.7), u: k.u, by: k.i, t: 0, dead: false, kind: 'honey' });
    else if (it === 'bubble') k.bubble = 9;
    else if (it === 'magnet') k.magnet = 8;
    else if (it === 'gold') {
      k.ride = 6.2;
      k.slide = 0;
      k.spin = 0;
    } else if (it === 'spring') {
      k.air = true;
      k.airT = 0;
      k.vh = 7.6;
      k.trick = 1;
      k.tricks = 1;
      this.events.push({ k: 'jump', i: k.i });
    } else if (it === 'cloud')
      for (const o of this.karts)
        if (o.i !== k.i && o.place < k.place && o.done === null && !o.remote) {
          if (o.bubble > 0 || o.ride > 0) {
            o.bubble = 0;
            this.events.push({ k: 'saved', i: o.i });
          } else {
            o.rain = 3.6;
            this.events.push({ k: 'hit', i: o.i, by: k.i, how: 'cloud' });
          }
        }
  }

  /** A kart is hit: it turns around itself and loses some golden arrows (paint only blinds, a snowball rolls it flat). */
  private strike(k: Kart, by: number, how: Exclude<Hit, 'cloud'>): void {
    if (k.remote || k.ride > 0 || k.safe > 0 || k.spin > 0 || k.done !== null) return;
    if (k.bubble > 0) {
      k.bubble = 0;
      k.safe = 0.7;
      this.events.push({ k: 'saved', i: k.i });
      return;
    }
    if (how === 'paint') {
      k.splash = 4.2;
      k.safe = 1;
      k.v *= 0.82;
      this.events.push({ k: 'hit', i: k.i, by, how });
      return;
    }
    k.spin = k.spinT = how === 'honey' ? 0.95 : how === 'snow' ? 0.7 : how === 'whirl' ? 1.35 : 1.2;
    k.safe = k.spin + 1.5;
    if (how === 'snow') k.flat = 2.6;
    if (k.slide) this.unslide(k, false);
    k.push = 0;
    if (how !== 'honey' && how !== 'snow' && !k.air) {
      k.air = true;
      k.airT = 0;
      k.vh = how === 'whirl' ? 8.2 : 5;
      k.tricks = 0;
    }
    const n = Math.min(3, k.coins);
    k.coins -= n;
    this.events.push({ k: 'hit', i: k.i, by, how });
    if (n) this.events.push({ k: 'lose', i: k.i, n });
  }

  /** What is coming at this kart from behind: the nearest thing, how far it still is, and on which side (-1 left, 1 right). */
  threat(i: number): { kind: ShotKind | 'ride'; far: number; side: number } | null {
    const k = this.karts[i];
    let best: { kind: ShotKind | 'ride'; far: number; side: number } | null = null;
    const see = (kind: ShotKind | 'ride', s: number, u: number, most: number) => {
      const far = this.road.gap(s, k.s);
      if (far > 0.3 && far < most && (!best || far < best.far)) best = { kind, far, side: clamp((u - k.u) / 1.6, -1, 1) };
    };
    for (const q of this.shots) {
      if (q.by === i && !(q.kind === 'snow' || q.kind === 'whirl')) continue;
      if (q.to === i) see(q.kind, q.s, q.u, 40);
      else if (q.to < 0 && q.v > k.v + 0.5 && (q.kind !== 'paint') && Math.abs(q.u - k.u) < 2.6) see(q.kind, q.s, q.u, 17);
    }
    for (const o of this.karts) if (o.i !== i && o.ride > 0) see('ride', o.s, o.u, 18);
    return best;
  }

  /** Karts that touch, and the air behind one that drives ahead. */
  private meet(): void {
    const { karts, road } = this;
    for (const a of karts) {
      let tow = false;
      for (const b of karts) {
        if (a.i === b.i) continue;
        const ds = road.gap(a.s, b.s);
        const du = b.u - a.u;
        if (ds > 1.6 && ds < 7.5 && Math.abs(du) < 0.8 && a.v > this.top * 0.7 && !b.air) tow = true;
        if (b.i < a.i) continue;
        if (Math.abs(b.h - a.h) > 1) continue;
        const [x, y] = [ds / (2 * LONG), du / (2 * WIDE)];
        const d = Math.hypot(x, y);
        if (d >= 1) continue;
        // apart, the lighter one more
        const m = b.stats.weight * (b.ride > 0 ? 6 : 1);
        const n = a.stats.weight * (a.ride > 0 ? 6 : 1);
        // online: only the own kart is pushed, and only half as hard by one that is far away
        const [pa, pb] = a.remote ? [0, b.remote ? 0 : 0.5 * (n / (m + n))] : b.remote ? [0.5 * (m / (m + n)), 0] : [m / (m + n), n / (m + n)];
        const out = (1 - d) * 0.5;
        const l = Math.max(d, 0.05);
        const [ex, ey] = [x / l, y / l || (a.i % 2 ? 0.1 : -0.1)];
        const sideways = ey * out * 2 * WIDE;
        a.u -= sideways * pa;
        b.u += sideways * pb;
        const along = ex * out * 2 * LONG * 0.6;
        a.s = road.wrap(a.s - along * pa);
        a.way -= along * pa;
        b.s = road.wrap(b.s + along * pb);
        b.way += along * pb;
        const hard = Math.abs(a.v * Math.sin(a.psi) - b.v * Math.sin(b.psi)) + Math.abs(a.v - b.v) * Math.abs(ex);
        if (Math.abs(ey) > 0.5) {
          a.psi -= ey * 0.05 * pa * Math.min(3, hard);
          b.psi += ey * 0.05 * pb * Math.min(3, hard);
        } else if (a.v !== b.v) {
          const t = (a.v + b.v) / 2;
          a.v += (t - a.v) * pa * 0.5;
          b.v += (t - b.v) * pb * 0.5;
        }
        if (a.ride > 0 && b.ride <= 0) this.strike(b, a.i, 'ride');
        else if (b.ride > 0 && a.ride <= 0) this.strike(a, b.i, 'ride');
        else if (hard > 0.8 && a.bumpT <= 0 && b.bumpT <= 0) {
          this.events.push({ k: 'bump', i: a.i, j: b.i, hard });
          a.bumpT = b.bumpT = 0.3;
        }
      }
      a.tow = tow && a.spin <= 0 ? a.tow + STEP : Math.max(0, a.tow - STEP * 2);
      if (a.tow > 1.15) {
        a.tow = 0;
        this.shove(a, 0.7, 1.2, 'tow', 1);
      }
    }
  }

  private things(): void {
    const { karts, road, balloons, coins, shots, puddles } = this;
    const dt = STEP;
    for (const b of balloons) if (b.gone > 0) b.gone = Math.max(0, b.gone - dt);
    for (const c of coins) if (c.gone > 0) c.gone = Math.max(0, c.gone - dt);
    for (const k of karts) {
      if (k.done !== null && k.mind) continue;
      const free = !k.item && k.roll <= 0;
      for (let n = 0; n < balloons.length; n++) {
        const b = balloons[n];
        if (b.gone > 0 || k.h > 1.5) continue;
        const d = road.gap(k.s, b.s);
        if (Math.abs(d) > 1.0 || Math.abs(b.u - k.u) > 0.86) continue;
        b.gone = 3;
        this.events.push({ k: 'pop', i: k.i, n });
        if (free && k.done === null && !k.remote) {
          k.next = this.draw(k);
          k.roll = 1.15;
        }
      }
      const reach = k.magnet > 0 ? 3.4 : 0.82;
      for (let n = 0; n < coins.length; n++) {
        const c = coins[n];
        if (c.gone > 0 || k.h > 1.3) continue;
        const d = road.gap(k.s, c.s);
        if (Math.abs(d) > (k.magnet > 0 ? 2.6 : 0.95) || Math.abs(c.u - k.u) > reach) continue;
        c.gone = 14;
        k.coins = Math.min(10, k.coins + 1);
        k.gold++;
        this.events.push({ k: 'coin', i: k.i, n });
      }
      if (!k.air && !k.remote) for (const [s, u] of this.o.pads) {
        const d = road.gap(s, k.s);
        if (d > -0.3 && d < 2.6 && Math.abs(k.u - u) < 1.05 && !(k.push > 0.75)) this.shove(k, 0.95, 1.38, 'pad', 2);
      }
      for (const p of puddles) {
        if (p.dead || k.h > 0.45 || (p.by === k.i && p.t < 1)) continue;
        if (Math.abs(road.gap(k.s, p.s)) < 0.95 && Math.abs(p.u - k.u) < 0.86) {
          p.dead = true;
          this.strike(k, p.by, p.kind);
        }
      }
    }
    for (const p of puddles) {
      p.t += dt;
      if (p.t > 45) p.dead = true;
    }
    for (const q of shots) {
      this.fly(q);
      if (q.dead) this.events.push({ k: 'shotdead', id: q.id, s: q.s, u: q.u });
    }
    for (const list of [shots, puddles] as { dead: boolean }[][]) for (let i = list.length - 1; i >= 0; i--) if (list[i].dead) list.splice(i, 1);
  }

  /** One step of a thing that flies or rolls. */
  private fly(q: Shot): void {
    const { karts, road, puddles } = this;
    const dt = STEP;
    q.t += dt;
    const to = q.to >= 0 ? karts[q.to] : null;
    road.at(q.s, this.at);
    let along = q.v * dt;
    if (q.kind === 'boomer') {
      // away from who threw it, slower and slower, then back, in a long curve
      const own = karts[q.by];
      const vr = q.dir * (30 - 24 * q.t);
      q.rel += vr * dt;
      q.v = own.v + vr;
      const u = q.u0 + q.swing * Math.sin(Math.PI * clamp(q.t / 2.5, 0, 1));
      q.u += clamp((q.t > 1.7 ? own.u + (u - own.u) * clamp((2.5 - q.t) / 0.8, 0, 1) : u) - q.u, -8 * dt, 8 * dt);
      along = road.gap(q.s, road.wrap(own.s + q.rel));
      // back in the hand: it may be thrown once more
      if (q.t > 1.4 && q.dir * q.rel <= 0.5) {
        q.dead = true;
        if (Math.abs(q.u - own.u) < 1.3 && own.spin <= 0) {
          if (!own.item && own.roll <= 0 && own.done === null && !q.once) {
            own.item = 'boomer';
            own.uses = -1;
          }
          this.events.push({ k: 'catch', i: q.by });
        }
      }
      if (q.t > 4) q.dead = true;
    } else if (to) {
      const d = road.gap(q.s, to.s);
      const aim = d < 9 && d > -1 ? to.u : this.best(q.s + 5);
      q.u += clamp(aim - q.u, -7 * dt, 7 * dt);
      if (q.kind === 'paint') q.h += (clamp(d * 0.2, 0, 2.7) * smooth(0, 0.35, q.t) - q.h) * (1 - Math.exp(-dt * 9));
      if (to.done !== null || (d < -2 && q.t > 1)) q.to = -1;
    } else if (q.kind === 'whirl') {
      q.u += clamp(q.u0 * Math.max(0, 1 - q.t) + 1.9 * Math.sin(q.t * 2.6 + q.id) - q.u, -5 * dt, 5 * dt);
      if (q.t > 6) q.dead = true;
    } else if (q.kind === 'snow') {
      q.r = Math.min(1.45, 0.45 + 0.32 * q.t);
      if (q.v > 0) q.u += clamp(this.best(q.s + 5) - q.u, -1.6 * dt, 1.6 * dt);
      if (q.t > 5.5) q.dead = true;
    } else {
      if (q.kind === 'arrow') q.u += clamp(this.best(q.s + 5) - q.u, -4 * dt, 4 * dt);
      if (q.kind === 'paint') {
        // nobody to fly to: it falls and leaves a splash of paint on the road
        q.h = Math.max(0, 1.5 * Math.sin((Math.PI * q.t) / 0.6));
        if (q.t >= 0.6) {
          q.dead = true;
          puddles.push({ id: this.ids++, s: q.s, u: q.u, by: q.by, t: 0, dead: false, kind: 'paint' });
          return;
        }
      }
    }
    q.s = road.wrap(q.s + along / Math.max(0.4, 1 - this.at.k * q.u));
    const most = this.at.hw + (q.u > 0 ? this.at.right : this.at.left) - 0.25;
    if (Math.abs(q.u) > most) q.u = Math.sign(q.u) * most;
    if (q.t > 6) q.dead = true;
    if (q.dead) return;
    const wide = q.kind === 'snow' ? 0.3 + q.r * 0.75 : q.kind === 'whirl' ? 0.95 : 0.78;
    for (const k of karts) {
      if ((k.i === q.by && (q.kind === 'boomer' || q.t < 0.9)) || k.done !== null || q.met & (1 << k.i)) continue;
      // one jumps over an arrow, a ball of snow the higher the bigger it is; a whirlwind reaches high; a paint balloon in the air flies over
      if (q.kind === 'paint' ? q.h > 1.1 || (q.to >= 0 && q.to !== k.i) || k.h > 1.1 : k.h > (q.kind === 'whirl' ? 2 : q.kind === 'snow' ? q.r * 0.9 : 1.1)) continue;
      if (Math.abs(road.gap(q.s, k.s)) < (q.kind === 'snow' ? 0.7 + q.r * 0.5 : 1.05) && Math.abs(q.u - k.u) < wide) {
        q.met |= 1 << k.i;
        this.strike(k, q.by, q.kind === 'straight' ? 'arrow' : q.kind);
        // whirlwinds, boomerangs and big balls of snow go on; a boomerang strikes two at most on one flight
        if (q.kind === 'boomer' && (q.met & (q.met - 1)) !== 0) q.met = -1;
        if (q.kind === 'arrow' || q.kind === 'straight' || q.kind === 'paint' || (q.kind === 'snow' && q.r < 1.1)) q.dead = true;
        break;
      }
    }
    if (q.dead) return;
    if (q.kind === 'arrow' || q.kind === 'straight') {
      for (const p of puddles) if (!p.dead && Math.abs(road.gap(q.s, p.s)) < 0.7 && Math.abs(q.u - p.u) < 0.7) q.dead = p.dead = true;
      // an arrow bursts a snowball and stops a boomerang
      for (const o of this.shots) if (!o.dead && (o.kind === 'snow' || o.kind === 'boomer') && o.by !== q.by && Math.abs(road.gap(q.s, o.s)) < 0.9 + o.r && Math.abs(q.u - o.u) < 0.7 + o.r) {
        q.dead = o.dead = true;
        this.events.push({ k: 'shotdead', id: o.id, s: o.s, u: o.u });
      }
    }
  }

  /** What is in the balloon: who is behind gets more help. */
  private draw(k: Kart): Item {
    const back = this.karts.length > 1 ? (k.place - 1) / (this.karts.length - 1) : 0;
    const w = ITEMS.map((it) => {
      const [a, b, c] = CHANCE[it];
      return back < 0.5 ? a + (b - a) * back * 2 : b + (c - b) * (back * 2 - 1);
    });
    let r = this.rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) {
      r -= w[i];
      if (r <= 0) return ITEMS[i];
    }
    return 'turbo';
  }

  private rank(): void {
    const order = [...this.karts].sort((a, b) => (a.done !== null || b.done !== null ? (a.done ?? 1e9) - (b.done ?? 1e9) || b.way - a.way : b.way - a.way));
    order.forEach((k, i) => (k.place = i + 1));
    if (!this.over && this.karts.every((k) => k.mind || k.done !== null)) this.over = true;
  }

  // ---- the others -----------------------------------------------------------------------------------------------------------

  private readonly mindInput = still();

  /** What a driver without a person does (also for a person who is through). */
  private think(k: Kart): KartInput {
    const q = this.mindInput;
    q.drift = q.hop = q.item = q.back = false;
    q.brake = 0;
    const m: Mind = k.mind ?? { skill: 0.8, pace: 1, aside: 0, wait: 9, dodge: 0, dodgeT: 0, sliding: false, style: 1, slip: 0, slipSide: 1 };
    const { road } = this;
    const look = 4.2 + k.v * 0.36;
    road.at(k.s + look, this.at);
    const room = this.at.hw - 0.85;
    let aim = this.best(k.s + look) + m.aside * smooth(0.06, 0.0, Math.abs(road.bend(k.s + look)));
    // round what lies on the road, and round who is slower
    if (m.dodgeT > 0) m.dodgeT -= STEP;
    else if (this.t > 0) {
      m.dodge = 0;
      const seen = 9 + 5 * m.skill;
      for (const p of this.puddles) {
        const d = road.gap(k.s, p.s);
        if (d > 0 && d < seen && Math.abs(p.u - k.u) < 1.15) {
          m.dodge = p.u > 0 ? -1.5 : 1.5;
          m.dodgeT = 0.7;
        }
      }
      for (const o of this.karts) {
        const d = road.gap(k.s, o.s);
        if (o.i !== k.i && d > 0.6 && d < 5 && Math.abs(o.u - k.u) < 1.05 && (o.v < k.v - 0.4 || o.spin > 0)) {
          m.dodge = o.u > k.u ? -1.35 : 1.35;
          if (Math.abs(k.u + m.dodge) > room) m.dodge *= -1;
          m.dodgeT = 0.55;
        }
      }
      // round a whirlwind or a ball of snow that lies ahead or comes from behind
      for (const o of this.shots) {
        if ((o.kind !== 'whirl' && o.kind !== 'snow') || o.by === k.i) continue;
        const d = road.gap(k.s, o.s);
        if (d > -9 * m.skill && d < seen && Math.abs(o.u - k.u) < 1.3 + o.r && this.rnd() < 0.02 + 0.1 * m.skill) {
          m.dodge = o.u > k.u ? -1.7 : 1.7;
          if (Math.abs(k.u + m.dodge) > room) m.dodge *= -1;
          m.dodgeT = 0.6;
        }
      }
      // a balloon, when its hands are empty
      if (!k.item && k.roll <= 0 && !m.dodge) {
        let near = 1e9;
        for (const b of this.balloons) {
          const d = road.gap(k.s, b.s);
          if (b.gone > 0 || d < 1 || d > 16) continue;
          const off = Math.abs(b.u - k.u);
          if (off < near && off < 2.4) {
            near = off;
            m.dodge = clamp(b.u - aim, -2.4, 2.4);
            m.dodgeT = 0.12;
          }
        }
      }
    }
    aim = clamp(aim + m.dodge, -room, room);
    const want = Math.atan2(aim - k.u, look * 0.72);
    const c = Math.max(0.35, 1 - this.at.k * k.u);
    const feed = (road.bend(k.s + k.v * 0.12) * k.v * (1 - 0.55)) / c / TURN;
    q.steer = clamp((want - k.psi) * 2.6 + feed, -1, 1);
    // long bends: it slides like anybody else
    const now = road.bend(k.s + 2.5);
    const later = road.bend(k.s + 9);
    if (!m.sliding) {
      if (m.skill > 0.25 && m.slip <= 0 && Math.abs(now) > (m.style === 1 ? 0.066 : 0.052) && now * later > 0 && Math.abs(later) > 0.04 && k.v > this.top * 0.75 && !k.air && !k.rough && Math.abs(k.steer) > 0.3 && k.steer * now > 0 && !m.dodge) m.sliding = true;
    } else if (Math.abs(now) < 0.03 || now * k.slide < 0 || k.slideT > 2.9 || Math.abs(k.u) > room + 0.5 || (k.slide && k.psi * k.slide > 0.55)) m.sliding = false;
    q.drift = m.sliding && m.skill > 0.25;
    if (q.drift && k.slide) q.steer = clamp(((want - k.psi) * 2.6 + (now * k.v) / c / 1.0 - k.slide * 1.22) * k.slide, -1, 1) * k.slide;
    // human mistakes: a bend taken too wide, a moment of not looking
    if (!this.o.plain && k.mind && this.t > 0) {
      if (m.slip > 0) {
        m.slip -= STEP;
        q.steer = clamp(q.steer * 0.45 + m.slipSide * 0.34, -1, 1);
      } else if (this.rnd() < STEP * (1.05 - m.skill) * [0.16, 0.05, 0.1][m.style]) {
        m.slip = 0.35 + 0.6 * this.rnd();
        m.slipSide = this.rnd() < 0.5 ? -1 : 1;
      }
    }
    // what it holds
    if (k.item && this.t > 0) {
      m.wait -= STEP * [1.7, 0.8, 1][m.style];
      // the cunning one waits for somebody worth it
      if (m.wait <= 0) {
        const straight = Math.abs(road.bend(k.s + 6)) < 0.03;
        const it = k.item;
        let ahead = 99;
        let behind = 99;
        for (const o of this.karts) {
          if (o.i === k.i || o.done !== null) continue;
          const d = road.gap(k.s, o.s);
          if (d > 0 && d < ahead && (Math.abs(o.u - k.u) < 1.7 || it === 'arrow' || it === 'paint')) ahead = d;
          if (d < 0 && -d < behind && Math.abs(o.u - k.u) < 1.5) behind = -d;
        }
        const thrown = it === 'arrow' || it === 'arrow3' || it === 'boomer' || it === 'paint' || it === 'snow' || it === 'whirl';
        // who is chased throws behind
        const back = thrown && m.skill > 0.45 && m.style !== 1 && behind < 7 && behind > 1.5 && (ahead > 18 || (m.style === 2 && behind < ahead));
        const careless = m.wait < -9 - 4 * m.skill;
        const now =
          it === 'turbo' || it === 'turbo3' || it === 'gold' || it === 'spring' ? straight && k.flat <= 0 || k.splash > 0 || k.flat > 0 :
          thrown ? (back && it !== 'paint' && it !== 'whirl') || (ahead < (it === 'paint' || it === 'arrow' ? 26 : 16) && (straight || m.style === 0 || it === 'paint')) :
          it === 'honey' ? behind < (m.style === 2 ? 6 : 10) && behind > 1 :
          it === 'bubble' && m.style === 1 ? !!this.threat(k.i) || m.wait < -5 :
          true;
        if (now || careless) {
          q.item = true;
          q.back = back && it !== 'paint' && it !== 'whirl';
          m.wait = it === 'turbo3' || it === 'arrow3' ? 1.2 + this.rnd() * 1.6 : 2;
        }
      }
    }
    return q;
  }

  /** Points of a cup for a place. */
  static points(place: number): number {
    return [15, 12, 10, 8, 6, 4, 2, 1][place - 1] ?? 0;
  }
}

export { TAU, WIDE, LONG, LEVELS };
