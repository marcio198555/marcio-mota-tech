// 3.0: the life of a clay toy. It breathes, looks around and blinks; it hops with squash and stretch, sings, dances,
// giggles when it is poked, spins under the finger and follows it with its eyes; left alone it falls asleep.
//
// Everything soft is a spring that is pushed and swings back; what a part does (tail, wings, wheels, smoke ...) comes
// from the name of its bone (tools/toys). step(dt) moves the clock, so films and tests can go picture by picture.

import { calm } from './motion';
import { STRIDE } from './toy-data';
import type { ToyData } from './toy-data';
import { MAX_BONES, setBones } from './toy3d';
import type { Moves, Pose } from './toy3d';

const TAU = Math.PI * 2;
const DT = 1 / 120;
/** How fast a toy falls (its own heights per second, twice): a small thing falls quickly. */
const G = 15;
/** Seconds without a touch: it falls asleep, then its picture stands still. */
const TIRED = 26;
const ASLEEP = 31;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** The same angle between -pi and pi. */
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const smooth = (x: number): number => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

/** Swings `f` times per second; `d`: 0 swings for ever, 1 does not swing. */
class Spring {
  v = 0;
  constructor(
    private readonly f: number,
    private readonly d: number,
    public x = 0,
  ) {}
  step(to: number, dt = DT): number {
    const w = TAU * this.f;
    this.v += (w * w * (to - this.x) - 2 * this.d * w * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

/** 5.0: a quiet wandering between -1 and 1 that never repeats: it goes somewhere, rests there for a while, goes on. */
class Drift {
  x = 0;
  private a = 0;
  private b = 0;
  private u = 1;
  private secs = 1;
  constructor(
    private readonly rnd: () => number,
    private readonly mean: number,
  ) {}
  step(): number {
    this.u += DT / this.secs;
    if (this.u >= 1) {
      this.u = 0;
      this.a = this.b;
      this.b = this.rnd() < 0.34 ? this.b * 0.9 + 0.1 * (this.rnd() * 2 - 1) : this.rnd() * 2 - 1;
      this.secs = this.mean * (0.45 + 1.2 * this.rnd());
    }
    const c = this.u;
    return (this.x = this.a + (this.b - this.a) * c * c * c * (c * (c * 6 - 15) + 10));
  }
}

type Three = [number, number, number];

/** 5.0: whatever hangs on a toy has a weight of its own: it stays behind when that what carries it starts, and swings on when it stops. */
interface Part {
  name: string;
  kind: string;
  /** Which one of its kind, and on which side of the toy (1 = the player's right). */
  i: number;
  side: number;
  high: boolean;
  /** Its root is beside the middle (a tail that comes round the body). */
  aside: boolean;
  /** The part that carries it (-1: the body), its place in a chain (0: the first). */
  up: number;
  link: number;
  /** Where it hangs, which way its weight lies from there (divided by its length); from there to its hand. */
  at: Three;
  pull: Three;
  /** An arm: its shoulder (a sculpted one may turn round another place), and from there to its hand. */
  root: Three;
  tip: Three;
  /** Swings per second, how fast that dies away, how heavy it is, how far it lets itself be thrown (degrees). */
  f: number;
  d: number;
  heavy: number;
  most: number;
  /** Turned by so many degrees (around the axes to the side, up, to the front), how fast, and where it wants to be. */
  x: Three;
  v: Three;
  to: Three;
  /** Speed of its own turning and of the place where it hangs, a moment ago. */
  w: Three;
  p: Three;
  cw: Three;
  a: Drift;
  b: Drift;
  /** Its own rhythm. */
  beat: number;
  /** An ear that twitches: how long still, until the next time. */
  flick: number;
  out: number[];
}

/** How soft the parts are: swings per second, damping, weight, how far they are thrown. */
const SOFT: Record<string, [number, number, number, number]> = {
  head: [1.7, 0.62, 0.3, 30],
  ear: [3.1, 0.24, 0.62, 30],
  tail: [1.45, 0.27, 0.85, 46],
  scarf: [1.7, 0.2, 0.9, 50],
  arm: [2.3, 0.4, 0.45, 40],
  wing: [2.7, 0.34, 0.45, 34],
  ant: [3.6, 0.13, 0.9, 40],
  fin: [2, 0.34, 0.5, 30],
  leaf: [2.3, 0.2, 0.75, 30],
  frond: [1.6, 0.2, 0.8, 24],
  flag: [1.7, 0.2, 0.8, 40],
  sail: [1.2, 0.3, 0.5, 16],
  hat: [3.4, 0.3, 0.4, 14],
  star: [2.6, 0.24, 0.6, 26],
  clapper: [1.5, 0.12, 0.9, 32],
  cherry: [2.4, 0.18, 0.8, 26],
  smoke: [0.9, 0.4, 0.7, 26],
  flame: [2.4, 0.3, 0.7, 26],
  spray: [1.8, 0.3, 0.6, 20],
  mane: [2.6, 0.24, 0.3, 9],
  meat: [2.4, 0.26, 0.3, 8],
};

/** Toys whose living copy is turned about its axis (tools/toys/toykit.py: TURN), in degrees. */
export const TURNED: Record<string, number> = { fish: -46, dolphin: -42, whale: -30, plane: -36, bus: 30, train: -30, tractor: -30, car: 24 };
/** They swim even when they stand. */
const SWIM = /^(fish|dolphin|whale)$/;

const KIND = /^(head|eye|mouth|smile|jaw|arm|wing|tail|ear|ant|fin|scarf|leaf|frond|wheel|prop|flame|smoke|lamp|flag|sail|lid|hat|star|clapper|beam|spray|mane|meat|cherry|button|roof|leg)/;

/** A part that is not to be seen. */
const AWAY = [0, 0, 0, 0.001, 0.001, 0.001];

/** The arm of a sculpted figure: where its shoulder is, and from there to its hand (measured on the points that go with this bone). */
function limb(d: ToyData, bone: number): { root: Three; tip: Three } | null {
  const { info } = d;
  const [u16, at] = [new Uint16Array(d.vertices), d.skin?.at];
  if (!at) return null;
  const [low, u8] = [new Uint8Array(d.vertices), [] as number[][]];
  for (let i = 0; i < info.v; i++) {
    const w = at[i * 4 + 2];
    const mine = (w & 255) === bone ? w >> 8 : (low[i * STRIDE + 6] & 31) === bone ? 255 - (w >> 8) : 0;
    if (mine > 150) u8.push([0, 1, 2].map((k) => info.lo[k] + (u16[(i * STRIDE) / 2 + k] / 65535) * info.size));
  }
  if (u8.length < 40) return null;
  const some = Math.max(8, Math.round(u8.length * 0.07));
  const mean = (score: (p: number[]) => number): Three => {
    const best = u8.map((p) => [score(p), p] as const).sort((a, b) => a[0] - b[0]).slice(0, some);
    return [0, 1, 2].map((k) => best.reduce((s, [, p]) => s + p[k], 0) / some) as Three;
  };
  const root = mean((p) => Math.abs(p[0]) - 0.9 * p[1]);
  const hand = mean((p) => -Math.hypot(p[0] - root[0], p[1] - root[1], p[2] - root[2]));
  return { root, tip: [hand[0] - root[0], hand[1] - root[1], hand[2] - root[2]] };
}

/** An arm whose hand is at a certain place (`G` from `o` on): the shortest way there. */
function hold(q: Part, m: number[], G: readonly number[], o: number): void {
  const v = q.tip;
  const long = Math.hypot(v[0], v[1], v[2]) || 1;
  const g = [G[o] - q.root[0], G[o + 1] - q.root[1], G[o + 2] - q.root[2]];
  const far = Math.hypot(g[0], g[1], g[2]) || 1;
  // first the shoulder comes forward, then the arm grows, mostly along itself
  const rho = clamp((far - clamp(far - long, 0, 0.16)) / long, 0.8, 1.5);
  const d = v.map((x) => Math.abs(x) / long);
  const [A, B] = [d[0] ** 4 + d[1] ** 4 + d[2] ** 4, d[0] ** 3 + d[1] ** 3 + d[2] ** 3];
  const t = rho > 1 ? (Math.sqrt(B * B - A * (1 - rho * rho)) - B) / A : 0;
  for (let i = 0; i < 3; i++) m[3 + i] = rho > 1 ? 1 + t * d[i] : rho;
  const w = v.map((x, i) => x * m[3 + i]);
  const now = Math.hypot(w[0], w[1], w[2]);
  const [a, b] = [w.map((x) => x / now), g.map((x) => x / far)];
  // the turn from a to b, then as three angles (first x, then y, then z)
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const k = 1 / Math.max(0.05, 1 + c);
  const R = (r: number, s: number): number => (r === s ? c : 0) + x[r] * x[s] * k + (r === s ? 0 : (r + 1) % 3 === s ? -x[(s + 1) % 3] : x[(r + 1) % 3]);
  m[0] = Math.atan2(R(2, 1), R(2, 2)) * 57.29578;
  m[1] = Math.asin(clamp(-R(2, 0), -1, 1)) * 57.29578;
  m[2] = Math.atan2(R(1, 0), R(0, 0)) * 57.29578;
  const rest = clamp(far - now, -0.1, 0.22);
  // (turned round its shoulder, not round the place where its clay was cut off)
  const e = [0, 1, 2].map((i) => q.root[i] - q.at[i]);
  for (let i = 0; i < 3; i++) m[6 + i] = b[i] * rest + e[i] - (R(i, 0) * m[3] * e[0] + R(i, 1) * m[4] * e[1] + R(i, 2) * m[5] * e[2]);
}

/** 5.0: what a toy does for itself when nobody asks anything of it. */
type Fidget = '' | 'tilt' | 'shake' | 'stretch' | 'sniff' | 'around' | 'bounce';

export class Life {
  readonly pose: Pose;
  /** Seconds since it woke up. */
  t = 0;
  /** 0 = eyes shut and quiet (before it wakes), 1 = awake. */
  awake = 1;
  /** It floats so high above the floor (the wake-up). */
  hover = 0;
  /** 5.0: the angle at which it stands when it is left alone (radians). */
  home = 0;
  /** No eyes yet. */
  blind = false;
  /** 5.0: it sits in a racing car: hands at the wheel, tail tucked in. How far it steers (-1 to 1, 1 = to its left), how hard it is pushed back, the wind in its face (1: at full speed). */
  drive: { steer: number; push: number; wind?: number; /** Where its hands hold the steering wheel, in its own measures: the left one (x, y, z), the right one. */ hands?: number[]; /** Gloves hold it: its own arms stay down. */ rest?: boolean } | null = null;
  /** Asleep and still: nothing needs to be drawn. */
  still = false;
  /** Called when it lands: how hard, 0 to 1. */
  onLand: (force: number) => void = () => {};

  private readonly parts: Part[] = [];
  /** The head, or a head that nobody sees: a toy in one piece turns as a whole. */
  private readonly skull: Part;
  private readonly moves: Moves = {};
  private readonly squash = new Spring(3.1, 0.24, 1);
  private readonly lean = new Spring(1.7, 0.42);
  private readonly bow = new Spring(1.9, 0.42);
  private readonly hips = new Spring(0.75, 0.9);
  private readonly twist = new Spring(2.6, 0.26);
  private readonly lookX = new Spring(8.5, 1);
  private readonly lookY = new Spring(8.5, 1);
  private readonly up = new Spring(1.6, 0.6);
  private readonly lids = new Spring(4.2, 1);
  private readonly ruffle = new Spring(4.2, 0.2);
  private readonly wander: Drift[];
  private seed: number;
  private left = 0;
  private lonely = 0;
  private readonly swims: boolean;
  /** Its chest swells (a car has none); how high it is. */
  private readonly chest: number;
  private readonly machine: boolean;
  // breath
  private breathT = 0;
  private breathHz = 0.28;
  private breathDeep = 1;
  private effort = 0;
  private breath = 0;
  // what it does for itself
  private fidget: Fidget = '';
  private fidgetT = 0;
  private fidgetFor = 0;
  private nextFidget = 5;
  private tilt = 0;
  private yawn = 0;
  private stand = 1;
  private standT = 3;
  // what pushes it from outside: not yet passed on, passed on in this moment
  private readonly shoved: Three = [0, 0, 0];
  private oldYaw = 0;
  private oldLift = 0;
  private yawV = 0;
  private liftV = 0;
  // hop
  private press = -1;
  private flight = -1;
  private airTime = 0;
  private height = 0;
  private turnBy = 0;
  private turnFrom = 0;
  /** Another hop waits for the landing. */
  private queue: { h: number; turn: number }[] = [];
  // turning
  private held = false;
  private yaw = 0;
  private spin = 0;
  private rest = 9;
  private dizzy = 0;
  private wound = 0;
  // eyes
  private nextBlink = 1.4;
  private blinkT = -1;
  private slow = 1;
  private gazeT = 0;
  private gx = 0;
  private gy = 0;
  private jitterT = 0.5;
  private jx = 0;
  private jy = 0;
  /** Where the head is on its way to: it follows the eyes a little later. */
  private hx = 0;
  private hy = 0;
  private finger = 0;
  private fx = 0;
  private fy = 0;
  // voice
  private song = 0;
  private wasOpen = false;
  private notes = 0;
  private singing = 0;
  private giggleT = 9;
  private pokes = 0;
  // the mouth: how far open, how wide, how much it smiles now; the sound it forms
  private jaw = 0;
  private wide = 0;
  private smile = 0;
  private vowel = 0;
  private broad: number | undefined;
  // dance
  private beat = 0;
  private beatT = 0;
  private beats = 0;
  private roll = 0;
  /** The wind that plays with ears, scarf and fur. */
  private gust = 0;

  constructor(private readonly data: ToyData, seed = 1) {
    this.seed = 1 + (seed * 7919) % 2147483646;
    const { bones, pivots, up, boxes, hi, lo } = data.info;
    const rnd = () => this.rnd();
    this.pose = { bones: new Float32Array(MAX_BONES * 12), squash: 1, lean: 0, twist: 0, yaw: 0, lift: 0, seam: 1, breath: 0, bow: 0, hips: 0, chest: 0.8, gust: [0, 0, 0], look: [0, 0], shut: 0, glad: 0, mouth: [0, 0, 0] };
    const make = (name: string, kind: string, at: Three, box: number[], carrier: number): Part => {
      const i = Number(/\d+$/.exec(name)?.[0] ?? 0);
      // its weight: from where it hangs to the middle of its clay
      const mid: Three = box?.length === 6 ? [(box[0] + box[3]) / 2 - at[0], (box[1] + box[4]) / 2 - at[1], (box[2] + box[5]) / 2 - at[2]] : [0, 0.3, 0];
      const long = Math.max(0.16, 2 * Math.hypot(...mid));
      const k = 1.5 / (long * Math.max(0.02, Math.hypot(...mid)));
      const [f, d, heavy, most] = SOFT[kind] ?? [2.6, 0.3, 0.5, 20];
      return {
        name, kind, i, side: at[0] < -0.001 ? -1 : 1, high: at[1] > 0, aside: Math.abs(at[0]) > 0.1, up: carrier, link: 0, at, pull: [mid[0] * k, mid[1] * k, mid[2] * k], root: at, tip: [mid[0] * 1.75, mid[1] * 1.75, mid[2] * 1.75],
        f: f * (0.94 + 0.12 * rnd()), d, heavy, most, x: [0, 0, 0], v: [0, 0, 0], to: [0, 0, 0], w: [0, 0, 0], p: [0, 0, 0], cw: [0, 0, 0],
        a: new Drift(rnd, 1.9), b: new Drift(rnd, 2.6), beat: rnd() * TAU, flick: 2 + 6 * rnd(), out: [0, 0, 0, 1, 1, 1, 0, 0, 0],
      };
    };
    const where = new Map<number, number>();
    bones.forEach((name, b) => {
      const kind = KIND.exec(name)?.[1] ?? '';
      if (!kind) return;
      const carrier = where.get(up[b]) ?? -1;
      const q = make(name, kind, pivots[b] as Three, boxes[b], carrier);
      if (carrier >= 0 && this.parts[carrier].kind === kind) q.link = this.parts[carrier].link + 1;
      // the tip of a tail is lighter and quicker than its root
      if (q.link) q.f *= 1 + 0.22 * q.link;
      if ((kind === 'arm' || kind === 'wing') && data.skin) Object.assign(q, limb(data, b) ?? {});
      this.moves[name] = q.out;
      where.set(b, this.parts.length);
      this.parts.push(q);
    });
    this.skull = this.parts.find((q) => q.kind === 'head') ?? make('head', 'head', [0, 0, 0], [], -1);
    this.wander = [2.4, 3.1, 2.7, 4.2, 3.4, 1.7].map((s) => new Drift(rnd, s));
    this.swims = SWIM.test(data.key);
    this.machine = this.parts.some((q) => q.kind === 'wheel' || q.kind === 'prop') || /^(castle|house|camera|crown|bell|gem|trophy|robot|rocket|ship|teapot|mug|ufo)$/.test(data.key);
    this.chest = this.has('head') ? clamp(this.skull.at[1] + 1 - 0.3, 0.35, 1.2) : (hi[1] + lo[1]) / 2 + 1;
    this.nextFidget = 3.5 + 4 * this.rnd();
    this.breathT = this.rnd();
    this.write();
  }

  has(bone: string): boolean {
    return !!this.moves[bone];
  }

  private rnd(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** In the air, or about to be. */
  get busy(): boolean {
    return this.press >= 0 || this.flight >= 0 || this.queue.length > 0;
  }

  /** It moves by itself only, and slowly: half the pictures per second are enough. */
  get lazy(): boolean {
    return !this.busy && !this.held && !this.beat && Math.abs(this.spin) < 0.1 && this.song < 0.05 && this.giggleT > 1.5 && Math.abs(this.squash.v) < 0.12 && this.fidget !== 'shake' && this.fidget !== 'bounce';
  }

  // ---- what others ask of it ------------------------------------------------------------

  /** A hop: `h` high, turning around itself on the way (in turns). */
  hop(h = 0.32, turn = 0): void {
    this.touch();
    if (calm()) {
      this.squash.v -= 0.5;
      if (turn) this.rest = 0;
      return;
    }
    this.jump(h, turn);
  }

  private jump(h: number, turn = 0): void {
    if (this.busy) {
      if (this.queue.length < 2) this.queue.push({ h, turn });
      return;
    }
    this.height = h;
    this.turnBy = turn * TAU;
    this.press = 0;
  }

  /** Falls from height `h` (the wake-up): lands with a squash. */
  drop(h: number, turn = 0): void {
    this.press = -1;
    this.hover = 0;
    this.height = h;
    this.airTime = Math.sqrt((8 * h) / G);
    this.flight = this.airTime / 2;
    this.turnBy = turn * TAU;
    this.turnFrom = this.yaw - this.turnBy / 2;
    this.squash.x = 1.1;
    this.squash.v = 0;
  }

  /** The toy lies on its back wall like a picture and swells up (0 to 1): no life of its own yet. */
  push(v: number): void {
    this.squash.v += v;
  }

  /** 5.0: it is steered by the player: whatever hangs on it swings up or down and to the side, its wheels roll on. */
  jolt(up: number, side = 0, roll = 0): void {
    this.shove(-side * 0.07, -up * 0.07, 0);
    this.roll += roll;
    this.lonely = Math.min(this.lonely, 4);
    this.still = false;
  }

  /** 5.0: that what carries it (a car, a raft) changes its speed, in its own heights per second: to its left side, up, ahead. */
  shove(side: number, up: number, ahead: number): void {
    this.shoved[0] = clamp(this.shoved[0] + side, -4, 4);
    this.shoved[1] = clamp(this.shoved[1] + up, -4, 4);
    this.shoved[2] = clamp(this.shoved[2] + ahead, -4, 4);
  }

  /** 5.0: it is dizzy for a moment. */
  stagger(secs = 0.9): void {
    this.touch();
    this.dizzy = Math.max(this.dizzy, secs);
  }

  /** 5.0: it laughs, without a hop. */
  laugh(): void {
    this.touch();
    this.giggleT = 0;
  }

  /** How far the mouth is open right now, 0 to 1: with every new note it bobs and leans to the other side. */
  sing(v: number, broad?: number): void {
    this.song = v;
    this.broad = broad;
    if (v > 0.06) {
      this.touch();
      this.singing = 0.45;
    }
    const open = v > 0.3;
    if (open && !this.wasOpen) {
      this.notes++;
      this.vowel = (this.vowel + 1 + Math.floor(this.rnd() * (VOWELS.length - 1))) % VOWELS.length;
      const k = (calm() ? 0.35 : 1) * (0.65 + 0.7 * this.rnd());
      this.squash.v += 1.1 * k;
      this.skull.v[2] += (this.notes % 2 ? 50 : -50) * k;
      this.skull.v[0] -= 34 * k;
      this.bow.v += 0.22 * k;
      this.lean.v += (this.notes % 2 ? 0.3 : -0.3) * k;
      for (const q of this.parts) if (q.kind === 'arm' || q.kind === 'wing') q.v[2] += q.side * 60 * k;
    }
    this.wasOpen = open;
  }

  /** Dances until dance(0): hops on every beat. */
  dance(bpm: number): void {
    this.beat = bpm > 0 ? 60 / bpm : 0;
    this.beatT = this.beat;
    this.beats = 0;
    if (bpm > 0) this.touch();
  }

  get dancing(): boolean {
    return this.beat > 0;
  }

  /** A tap at x, y (-1 to 1 across the toy): it hops and giggles, every time a little differently. */
  poke(x = 0, y = 0): void {
    this.touch();
    this.look(x, y, 1.1);
    this.giggleT = 0;
    this.squash.v -= calm() ? 0.5 : 1.5;
    this.lean.v += -x * 1.2;
    const n = this.pokes++ % 4;
    if (n === 1) this.skull.v[2] += 300 * (x < 0 ? 1 : -1);
    else if (n === 2) this.hop(0.42, x < 0 ? -1 : 1);
    else this.hop(n === 3 ? 0.6 : 0.26);
  }

  /** Looks at a point (-1 to 1 across the toy) for so many seconds. */
  look(x: number, y: number, secs = 0.6): void {
    this.fx = clamp(x, -1.6, 1.6);
    this.fy = clamp(y, -1.6, 1.6);
    this.finger = secs;
    this.lonely = Math.min(this.lonely, 4);
    this.still = false;
  }

  /** The finger holds it. */
  grab(): void {
    this.touch();
    this.held = true;
    this.spin = 0;
    this.wound = 0;
    this.squash.v -= 0.35;
  }

  /** The finger turned it by `a` radians in `dt` seconds. */
  drag(a: number, dt: number): void {
    if (!this.held) return;
    this.touch();
    this.kick(a / Math.max(dt, 0.004), 0.5);
    this.yaw += a;
    this.wound += Math.abs(a);
  }

  /** ... and lets it go: it spins on. */
  release(): void {
    this.held = false;
    this.rest = 0;
    this.spin = clamp(this.spin, -26, 26);
  }

  /** Turns to the player at once (or stands at another angle, in radians). */
  face(yaw = 0): void {
    this.yaw = this.oldYaw = yaw;
    this.spin = 0;
    this.rest = 9;
  }

  /** Shuts its eyes and keeps quiet, or opens them. */
  sleep(on: boolean): void {
    this.awake = on ? 0 : 1;
    if (on) this.lids.x = 1;
    else {
      this.touch();
      this.nextBlink = this.t + 0.55;
      this.gazeT = 1.6;
      this.gx = this.gy = 0;
    }
  }

  private touch(): void {
    if (this.lonely > TIRED && this.awake) this.squash.v += 0.9; // woken up
    this.lonely = 0;
    this.still = false;
    if (this.fidget !== 'shake') this.fidget = '';
    this.nextFidget = Math.max(this.nextFidget, 2.5);
  }

  /** The turning speed changes. */
  private kick(spin: number, take: number): void {
    this.spin += (spin - this.spin) * take;
  }

  // ---- the clock ------------------------------------------------------------------------

  /** Lets `dt` seconds pass. */
  step(dt: number): void {
    this.left += Math.min(dt, 0.1);
    while (this.left >= DT) {
      this.left -= DT;
      this.tick();
    }
    this.write();
  }

  private tick(): void {
    this.t += DT;
    this.lonely += DT;
    const quiet = calm() ? 0.4 : 1;
    const asleep = this.lonely > TIRED || !this.awake;
    if (this.lonely > ASLEEP && this.awake) this.still = true;
    for (const w of this.wander) w.step();
    this.hopping();
    this.dancing_(quiet);
    this.turning();
    if (!asleep && !this.drive) this.idle(quiet);
    else this.fidget = '';
    this.eyes(asleep, quiet);
    this.lips();
    this.breathe(asleep, quiet);
    this.body(asleep, quiet);
    this.carry(asleep, quiet);
    this.roll += (this.flight >= 0 ? 5 : 0) * DT;
  }

  /** Presses itself down, flies, lands. */
  private hopping(): void {
    if (this.press >= 0) {
      this.press += DT;
      const low = 1 - clamp(0.1 + this.height * 0.36, 0, 0.3);
      // it goes down quickly, and waits for the blink of an eye
      this.squash.x += (low - this.squash.x) * 0.19;
      this.squash.v = 0;
      this.bow.v += this.height * 9 * DT;
      if (this.press > 0.115 + 0.05 * Math.min(1, this.height * 2)) {
        this.press = -1;
        this.flight = 0;
        this.airTime = Math.sqrt((8 * this.height) / G);
        this.turnFrom = this.yaw;
        this.squash.v = 2.6 + 2.2 * this.height;
        this.bow.v -= 0.5 + this.height;
      }
    } else if (this.flight >= 0) {
      this.flight += DT;
      const u = this.flight / this.airTime;
      if (this.turnBy) this.yaw = this.turnFrom + this.turnBy * smooth(u * 1.02);
      if (u >= 1) {
        this.flight = -1;
        const force = clamp(this.height * 1.7, 0.15, 1);
        this.squash.v = -(1.6 + 3.4 * force);
        this.bow.v += 0.9 * force;
        this.roll += 2 * force;
        this.effort = Math.min(1, this.effort + 0.12 * force);
        if (this.turnBy) {
          this.yaw = wrap(this.turnFrom + this.turnBy);
          this.oldYaw = this.yaw - this.yawV * DT;
          this.turnBy = 0;
          this.rest = 9;
        }
        this.onLand(force);
        const next = this.queue.shift();
        if (next) {
          this.height = next.h;
          this.turnBy = next.turn * TAU;
          this.press = 0;
        }
      }
    }
    const u = this.flight >= 0 ? clamp(this.flight / this.airTime, 0, 1) : 0;
    this.pose.lift = this.flight >= 0 ? 4 * this.height * u * (1 - u) : this.hover;
  }

  /** Every beat a small hop to the other side, no two alike; now and then all the way round. */
  private dancing_(quiet: number): void {
    if (!this.beat) return;
    this.touch();
    this.beatT += DT;
    if (this.beatT < this.beat) return;
    this.beatT -= this.beat;
    this.beats++;
    const side = this.beats % 2 ? 1 : -1;
    const round = this.beats % 8 === 0;
    const k = 0.75 + 0.5 * this.rnd();
    this.lean.v += side * 1.4 * quiet * k;
    this.stand = side;
    this.skull.v[2] -= side * 60 * quiet * k;
    this.skull.v[0] += (this.beats % 4 === 3 ? -90 : 40) * quiet * k;
    if (!this.busy) this.jump(clamp(this.beat * this.beat * (round ? 0.8 : 0.36) * (round ? 1 : 0.8 + 0.4 * this.rnd()), 0.05, 0.4), round ? (this.beats % 16 ? 1 : -1) : 0);
  }

  /** Friction, then back to the player. */
  private turning(): void {
    if (this.held) return this.kick(0, 0.06);
    this.yaw += this.spin * DT;
    this.wound += Math.abs(this.spin) * DT;
    const slow = Math.exp(-1.5 * DT) * (Math.abs(this.spin) < 1.2 ? Math.exp(-3 * DT) : 1);
    this.kick(this.spin * slow, 1);
    if (Math.abs(this.spin) < 0.25) {
      if (this.wound > 20 && !calm()) this.dizzy = 1.5;
      this.wound = 0;
      this.rest += DT;
      const back = wrap(this.yaw - this.home);
      if (this.rest > 1.9 && Math.abs(back) > 0.02 && !this.busy) {
        if (Math.abs(back) > 0.5 && !calm()) this.jump(0.16 + 0.05 * Math.abs(back), -back / TAU);
        else this.yaw = this.home + back * Math.exp(-6 * DT);
      }
    }
  }

  /** Nobody asks anything of it: it tilts its head, stretches, sniffs, shakes itself, shifts its weight. */
  private idle(quiet: number): void {
    // from one leg to the other
    this.standT -= DT;
    if (this.standT <= 0) {
      this.stand = this.rnd() < 0.25 ? 0 : this.stand > 0 ? -0.6 - 0.4 * this.rnd() : 0.6 + 0.4 * this.rnd();
      this.standT = 3.5 + 6 * this.rnd();
    }
    if (this.singing > 0 || this.beat || this.held || this.busy || this.dizzy > 0 || Math.abs(this.spin) > 0.4) {
      this.fidget = '';
      this.nextFidget = Math.max(this.nextFidget, 2);
      return;
    }
    this.fidgetT += DT;
    if (this.fidget && this.fidgetT > this.fidgetFor) {
      this.fidget = '';
      this.nextFidget = 3 + 6 * this.rnd();
    }
    if (this.fidget) return;
    this.nextFidget -= DT;
    if (this.nextFidget > 0 || this.finger > 0 || quiet < 1) return;
    const soft = this.parts.some((q) => q.kind === 'ear' || q.kind === 'tail' || q.kind === 'mane');
    const r = this.rnd();
    const pick: Fidget = this.lonely > 17 && r < 0.6 ? 'stretch' : r < 0.3 ? 'tilt' : r < 0.45 ? 'around' : r < 0.62 ? (soft ? 'sniff' : 'tilt') : r < 0.78 ? (soft ? 'shake' : 'bounce') : r < 0.9 ? 'stretch' : 'bounce';
    this.fidget = pick;
    this.fidgetT = 0;
    this.fidgetFor = { '': 0, tilt: 1.6 + 1.4 * this.rnd(), shake: 0.95, stretch: 2.3, sniff: 1.5, around: 3.2, bounce: 0.2 }[pick];
    this.tilt = (this.rnd() < 0.5 ? -1 : 1) * (0.8 + 0.4 * this.rnd());
    if (pick === 'bounce') {
      this.jump(0.05 + 0.05 * this.rnd());
      if (this.rnd() < 0.5) this.jump(0.07);
    }
    if (pick === 'around') this.gazeT = 0;
    if (pick === 'tilt') [this.gx, this.gy, this.gazeT] = [0, 0, this.fidgetFor];
  }

  /** The eyes jump, the head follows them a little later; it blinks. */
  private eyes(asleep: boolean, quiet: number): void {
    this.finger -= DT;
    this.gazeT -= DT;
    if (this.gazeT <= 0) {
      const old = [this.gx, this.gy];
      const search = this.fidget === 'around';
      const away = search || this.rnd() > 0.62;
      const near = away && !search && Math.abs(this.gx) > 0.2 && this.rnd() < 0.45;
      if (near) {
        this.gx += (this.rnd() - 0.5) * 0.5;
        this.gy += (this.rnd() - 0.5) * 0.3;
      } else {
        const side = search ? (this.gx > 0 ? -1 : 1) : this.rnd() < 0.5 ? -1 : 1;
        this.gx = away ? side * (0.35 + 0.65 * this.rnd()) : 0;
        this.gy = away ? (this.rnd() * 2 - 0.85) * 0.5 : 0;
      }
      this.gazeT = search ? 0.6 + 0.5 * this.rnd() : away ? 0.6 + 1.5 * this.rnd() : 1.6 + 3.4 * this.rnd();
      // a great leap of the eyes hides behind a blink
      if (Math.hypot(this.gx - old[0], this.gy - old[1]) > 0.5 && this.rnd() < 0.6 && this.t > 2) this.nextBlink = Math.min(this.nextBlink, this.t + 0.01);
    }
    this.jitterT -= DT;
    if (this.jitterT <= 0) {
      this.jitterT = 0.35 + 1.1 * this.rnd();
      this.jx = (this.rnd() - 0.5) * 0.12;
      this.jy = (this.rnd() - 0.5) * 0.08;
    }
    const seen = this.finger > 0;
    const busy = this.singing > 0 || this.beat > 0;
    const lx = asleep ? 0 : seen ? this.fx : busy ? 0 : this.gx * quiet;
    const ly = asleep ? 0 : seen ? this.fy : busy ? 0.1 : this.gy * quiet;
    const late = 1 - Math.exp(-DT / 0.085);
    this.hx += (lx - this.hx) * late;
    this.hy += (ly - this.hy) * late;
    // what the head has already turned the eyes need not look any more
    this.lookX.step(clamp(1.35 * lx - (0.75 * this.skull.x[1]) / 24, -1.1, 1.1) + (asleep ? 0 : this.jx));
    this.lookY.step(clamp(1.3 * ly + (0.6 * this.skull.x[0]) / 15, -1.1, 1.1) + (asleep ? 0 : this.jy));
    if (this.t > this.nextBlink && this.blinkT < 0 && !asleep) {
      this.blinkT = 0;
      this.slow = this.rnd() < 0.12 ? 1.9 : 0.9 + 0.3 * this.rnd();
    }
    if (this.blinkT >= 0) {
      this.blinkT += DT / this.slow;
      if (this.blinkT > BLINK) {
        this.blinkT = -1;
        this.nextBlink = this.t + (this.rnd() < 0.16 ? 0.09 : 1.4 + 4.2 * this.rnd() * this.rnd() + 1.2 * this.rnd());
      }
    }
    const tired = this.awake && !this.drive ? smooth((this.lonely - TIRED + 4) / 4) * 0.55 : 0;
    this.lids.step(asleep || (this.giggleT < 0.5 && this.giggleT > 0.03) ? 1 : Math.max(tired, this.yawn > 0.3 ? 1 : 0));
  }

  /** The mouth forms the sounds: it opens quickly and closes softly, never at once; round for an « o », broad for an « e ». */
  private lips(): void {
    let open = 0;
    let wide = 0;
    let smile = 0.25 * clamp(this.up.x, 0, 1) + 0.12 * this.wander[4].x;
    const ha = this.giggleT;
    if (this.awake) {
      if (this.song > 0.04) {
        const [o, w] = this.broad === undefined ? VOWELS[this.vowel] : [1, this.broad]; // (5.0: the lips of what it really sings: clayvoice.ts)
        open = Math.pow(clamp(this.song, 0, 1), 0.85) * o;
        wide = w;
        smile = 0.3;
      }
      if (ha > 0.04 && ha < 1.05) {
        // ha, ha, ha: every one a little smaller
        const fall = Math.exp(-ha * 1.1);
        open = Math.max(open, (0.34 + 0.56 * Math.pow(Math.max(0, Math.sin((ha - 0.04) * TAU * 4.1)), 0.7)) * fall);
        wide = 0.6;
        smile = 1;
      }
      if (this.yawn > 0.02) {
        open = Math.max(open, 1.05 * this.yawn);
        wide = -0.8 * this.yawn;
        smile = 0;
      }
    }
    this.jaw += (open - this.jaw) * (1 - Math.exp(-DT / (open > this.jaw ? 0.042 : 0.085)));
    this.wide += (wide - this.wide) * (1 - Math.exp(-DT / 0.075));
    this.smile += (smile - this.smile) * (1 - Math.exp(-DT / 0.2));
  }

  /** In quickly, out slowly, a rest; deeper and faster after an effort. */
  private breathe(asleep: boolean, quiet: number): void {
    this.effort *= Math.exp(-DT / 5);
    this.breathT += DT * this.breathHz;
    if (this.breathT >= 1) {
      this.breathT -= 1;
      this.breathHz = asleep ? 0.19 + 0.02 * this.rnd() : 0.25 + 0.06 * this.rnd() + 0.75 * this.effort;
      this.breathDeep = (asleep ? 1.5 : 0.85 + 0.35 * this.rnd() + (this.rnd() < 0.06 ? 0.7 : 0)) * (1 + 0.6 * this.effort);
    }
    const u = this.breathT;
    const b = u < 0.38 ? smooth(u / 0.38) : u < 0.86 ? 1 - smooth(Math.sqrt((u - 0.38) / 0.48)) : 0;
    const fade = asleep && this.awake ? smooth((ASLEEP - this.lonely) / 4) : 1;
    this.breath = (b * this.breathDeep * fade + (this.fidget === 'stretch' ? 1.6 * bump(this.fidgetT / this.fidgetFor, 0.3, 0.6) : 0)) * quiet;
  }

  /** The whole body: squash, bends, weight. */
  private body(asleep: boolean, quiet: number): void {
    this.singing -= DT;
    this.giggleT += DT;
    this.dizzy -= DT;
    const drive = this.drive;
    const cheer = this.singing > 0 || this.beat > 0 ? 1 : this.giggleT < 0.7 ? 0.7 : this.flight >= 0 ? clamp(this.height * 2.2, 0, 1) : Math.min(1, Math.abs(this.spin) / 9);
    this.up.step(cheer * quiet);
    const f = this.fidget ? this.fidgetT / this.fidgetFor : 0;
    const long = this.fidget === 'stretch' ? bump(f, 0.28, 0.55) : 0;
    this.yawn = this.fidget === 'stretch' && this.lonely > 8 ? bump((f - 0.12) / 0.7, 0.35, 0.55) : 0;
    // how fast it turns and rises, and what comes from outside
    const lift = (this.pose.lift - this.oldLift) / DT;
    this.oldLift = this.pose.lift;
    const yawV = clamp((this.yaw - this.oldYaw) / DT, -40, 40);
    this.oldYaw = this.yaw;
    const S = this.shoved;
    const take: Three = [S[0] * 0.24, S[1] * 0.24, S[2] * 0.24];
    for (let k = 0; k < 3; k++) S[k] -= take[k];
    this.twist.v -= (yawV - this.yawV) * 0.1;
    this.yawV = yawV;
    this.liftV = lift;
    if (drive) {
      this.lean.v -= take[0] * 0.55;
      this.bow.v -= take[2] * 0.5;
      this.squash.v -= take[1] * 0.5;
    } else {
      this.lean.v -= take[0] * 0.3;
      this.bow.v -= take[2] * 0.3;
    }
    this.ruffle.v -= (take[1] + (this.press < 0 ? lift - this.was : 0)) * 1.5;
    this.was = lift;
    this.shoveNow = take;
    const fl = this.flight >= 0 ? clamp(this.flight / this.airTime, 0, 1) : 0;
    const flying = this.flight >= 0 ? 1 + 0.1 * Math.abs(2 * fl - 1) * Math.min(1, this.height * 2.4) : 1;
    if (this.press < 0) this.squash.step(flying + (this.machine ? 0.011 * (this.breath - 0.5) : 0.004 * this.breath) + 0.045 * long);
    this.squash.x = clamp(this.squash.x, 0.62, 1.34);
    const side = drive || asleep || this.machine ? 0 : this.stand * (this.beat ? 1.6 : 1);
    this.hips.step(0.034 * side * quiet);
    const [w0, w1] = this.wander;
    this.lean.step(drive ? 0.05 * this.lookX.x : (asleep ? 0.05 * (this.lonely > TIRED ? 1 : 0) : -0.035 * side + 0.022 * w0.x) * quiet + 0.045 * this.hx);
    this.bow.step(drive ? -0.07 * drive.push : (asleep ? 0.1 * (this.lonely > TIRED ? 1 : 0) : 0.02 * w1.x - 0.03 * this.hy - 0.09 * long) * quiet + 0.05 * this.song + (this.giggleT < 0.8 ? 0.05 : 0));
    this.twist.step((drive ? 0 : 0.03 * this.hx) + (this.fidget === 'shake' ? 0.17 * Math.sin(this.fidgetT * TAU * 6.4) * bump(f, 0.18, 0.4) : 0));
    this.ruffle.step(0);
    if (this.fidget === 'shake' && this.fidgetT < DT * 1.5) this.twist.v = 0;
    // the wind in its face
    const wind = drive?.wind ?? 0;
    this.gust += (wind - this.gust) * (1 - Math.exp(-DT * 3));
  }
  private was = 0;
  private shoveNow: Three = [0, 0, 0];

  /** Where every part wants to be, how much it stays behind, and how it swings there. */
  private carry(asleep: boolean, quiet: number): void {
    const { t, drive, skull } = this;
    const nap = this.lonely > TIRED ? 1 : 0; // before it wakes for the first time its face is straight: it lies on the picture
    const soft = asleep ? 0.3 : 1;
    const k = quiet * soft;
    const up = this.up.x;
    const happy = clamp(up, 0, 1);
    const g = this.giggleT < 0.9 ? Math.sin(this.giggleT * TAU * 6.5) * Math.exp(-this.giggleT * 3.4) : 0;
    const z = this.dizzy > 0 ? smooth(this.dizzy) : 0;
    const f = this.fidget ? this.fidgetT / this.fidgetFor : 0;
    const wind = this.gust * this.gust;
    const bamboo = this.data.info.bones.includes('bamboo');
    // ---- the head
    const turned = wrap(this.yaw - this.home);
    const back = Math.abs(turned) < 1.9 && !this.held && this.awake && !drive ? clamp(-turned * 28, -34, 34) : 0;
    const [, , w2, w3, w4, w5] = this.wander;
    const H = skull.to;
    H[0] = (asleep ? 13 * nap : -15 * this.hy + 2.4 * w2.x * quiet) - this.song * 7 + z * 9 * Math.sin(t * 9) - 1.1 * this.breath;
    H[1] = 24 * this.hx * 0.86 + back + (asleep ? 0 : 3.2 * w3.x * quiet);
    H[2] = (asleep ? 8 * nap : -5 * this.hx + 3.4 * w4.x * quiet) + g * 9 * quiet + z * 11 * Math.cos(t * 9) + 40 * this.hips.x;
    if (this.fidget === 'tilt') H[2] += 11 * this.tilt * bump(f, 0.16, 0.8);
    if (this.fidget === 'stretch') H[0] -= 15 * bump(f, 0.3, 0.6);
    if (this.fidget === 'shake') {
      H[1] += 24 * Math.sin(this.fidgetT * TAU * 6.4 - 0.7) * bump(f, 0.18, 0.45);
      H[0] += 7 * bump(f, 0.15, 0.6);
    }
    if (this.fidget === 'sniff') {
      H[0] -= 11 * bump(f, 0.2, 0.75) + 2.6 * Math.sin(this.fidgetT * TAU * 4.6) * bump(f, 0.25, 0.7);
      H[1] += 8 * this.tilt * bump(f, 0.5, 0.8);
    }
    if (drive) {
      // it looks into the curve before the car does, and holds its head upright in it
      H[0] = clamp(H[0], -8, 8) - 5 * drive.push + 3 * wind;
      H[1] = bamboo && !drive.hands ? 0 : clamp(H[1], -26, 26) + 21 * drive.steer;
      H[2] = clamp(H[2], -6, 6) + 7 * drive.steer;
    }
    // ---- the others
    for (const q of this.parts) {
      if (q === skull) continue;
      const a = q.a.step();
      const b = q.b.step();
      const s = q.side;
      const T = q.to;
      T[0] = T[1] = T[2] = 0;
      q.beat += DT * TAU * (0.9 + 0.2 * a);
      const flutter = wind * (Math.sin(t * 57 + q.beat * 0.3 + q.i) + 0.6 * Math.sin(t * 83 + s * 2 + q.link));
      switch (q.kind) {
        case 'arm':
          if (/\d$/.test(q.name)) {
            T[0] = 5 * k * a;
            T[2] = 5 * k * b + happy * 7 * Math.sin(q.beat * 1.5 + q.i);
          } else {
            T[2] = s * (up * 26 + 4 * k * a + 1.6 * this.breath + happy * 12 * Math.sin(q.beat * 2 + (s > 0 ? 0 : 1.7)));
            T[0] = 5 * k * b - 10 * happy;
            if (drive && !drive.rest && !(s < 0 && bamboo)) {
              T[0] = -66 - s * 15 * drive.steer;
              T[1] = -s * 14;
              T[2] = s * 6;
            }
          }
          break;
        case 'wing':
          if (!q.high) {
            T[2] = s * (up * 44 + 4 * k * a + 1.6 * this.breath + happy * 14 * Math.sin(q.beat * 2.2 + (s > 0 ? 0 : 0.5)));
            if (drive && !drive.rest) {
              T[0] = -48 - s * 15 * drive.steer;
              T[2] = s * 16;
            }
          }
          break;
        case 'tail': {
          // a wave runs along it: every link follows the one before a little later
          const l = q.link;
          const calm_ = this.swims ? 9 * Math.sin(q.beat * 0.62 - l * 0.9) : 11 * a * k * (l ? 0.7 : 1);
          T[1] = calm_ + happy * 13 * Math.sin(q.beat * 2.3 - l * 1.1) + 4 * b * k;
          T[0] = 5 * b * k - 5 * happy;
          if (l && !this.swims) T[2] = 5 * a * k;
          if (drive && q.aside && !l) T[1] = 82 + 5 * a; // beside the seat there is no room for it: it stands up behind the back
          if (drive && wind > 0.01) T[0] += 4 * flutter;
          break;
        }
        case 'ear': {
          // they listen; one of them twitches now and then
          q.flick -= DT;
          if (q.flick <= 0 && !asleep) {
            q.v[2] += s * (300 + 260 * this.rnd()) * quiet;
            q.v[0] -= 160 * this.rnd() * quiet;
            q.flick = this.rnd() < 0.3 ? 0.17 : 2.5 + 7 * this.rnd();
          }
          const listen = this.fidget === 'tilt' || this.fidget === 'around' || this.finger > 0 ? 1 : 0;
          T[2] = s * (5 * up + 3 * a * k - 5 * listen + (asleep ? 6 * nap : 0));
          T[0] = 3 * b * k + 3 * listen - (asleep ? 6 * nap : 0) - (drive ? 27 * wind - 3.4 * flutter : 0);
          if (drive) T[2] += s * 9 * wind;
          break;
        }
        case 'scarf':
          T[0] = 3 * a * k;
          T[2] = 4 * b * k;
          if (drive) {
            T[2] += -s * 34 * wind + 7 * flutter;
            T[0] += 9 * wind;
          }
          break;
        case 'ant':
          T[0] = 5 * a * k - (drive ? 34 * wind - 3 * flutter : 0);
          T[2] = s * 5 * b * k;
          break;
        case 'fin':
          T[2] = s * (this.swims ? 12 * Math.sin(q.beat * 0.8) : 9 * a * k) + s * up * 16;
          break;
        case 'leaf':
          T[0] = 4 * a * k;
          T[2] = s * (5 * b * k + up * 12);
          break;
        case 'frond':
          T[0] = 4 * a * k + 1.5 * w5.x;
          T[2] = 4 * b * k;
          break;
        case 'smoke':
          T[2] = 6 * a * quiet;
          break;
        case 'flag':
          T[1] = 16 * Math.sin(q.beat * 0.9 + q.i * 1.3) * (0.7 + 0.3 * b) * quiet;
          break;
        case 'sail':
          T[1] = 7 * a * quiet;
          break;
        case 'star':
          T[1] = 24 * a * quiet + happy * 40 * Math.sin(q.beat * 1.1);
          break;
        case 'clapper':
          T[2] = 5 * a * quiet + happy * 14 * Math.sin(q.beat * 2);
          break;
        case 'flame':
          T[2] = 4 * a * quiet;
          break;
        default:
          break;
      }
    }
    this.inertia();
  }

  /** What carries a part starts, stops, turns: the part keeps the speed it had. Then its own spring brings it back. */
  private inertia(): void {
    const lean = this.lean.v;
    const bow = this.bow.v;
    const sq = this.squash.v;
    const yaw = this.yawV;
    const out = this.shoveNow;
    const list = this.has('head') ? this.parts : [this.skull, ...this.parts];
    for (const q of list) {
      const [x, y, z] = q.at;
      const h = y + 1;
      let wx: number, wy: number, wz: number, px: number, py: number, pz: number;
      const c = q.up >= 0 ? this.parts[q.up] : null;
      if (c) {
        [wx, wy, wz] = c.w;
        const [dx, dy, dz] = [x - c.at[0], y - c.at[1], z - c.at[2]];
        px = c.p[0] + wy * dz - wz * dy;
        py = c.p[1] + wz * dx - wx * dz;
        pz = c.p[2] + wx * dy - wy * dx;
      } else {
        const tw = yaw + this.twist.v * h;
        [wx, wy, wz] = [(bow * h) / 2, tw, (-lean * h) / 2];
        px = (lean * h * h) / 4 + tw * z;
        py = this.liftV + sq * h;
        pz = (bow * h * h) / 4 - tw * x;
      }
      const ax = px - q.p[0] + (c ? 0 : out[0]);
      const ay = py - q.p[1] + (c ? 0 : out[1]);
      const az = pz - q.p[2] + (c ? 0 : out[2]);
      q.p[0] = px;
      q.p[1] = py;
      q.p[2] = pz;
      const [d0, d1, d2] = q.pull;
      const m = -q.heavy * 57.3;
      const dv: Three = [m * (wx - q.cw[0] + d1 * az - d2 * ay), m * (wy - q.cw[1] + d2 * ax - d0 * az), m * (wz - q.cw[2] + d0 * ay - d1 * ax)];
      // whoever hangs on it feels a push from outside too
      if (c) for (let i = 0; i < 3; i++) dv[i] += m * [d1 * out[2] - d2 * out[1], d2 * out[0] - d0 * out[2], d0 * out[1] - d1 * out[0]][i];
      q.cw[0] = wx;
      q.cw[1] = wy;
      q.cw[2] = wz;
      const om = TAU * q.f;
      for (let i = 0; i < 3; i++) {
        q.v[i] += clamp(dv[i], -900, 900) + (om * om * (q.to[i] - q.x[i]) - 2 * q.d * om * q.v[i]) * DT;
        q.v[i] = clamp(q.v[i], -1400, 1400);
        q.x[i] += q.v[i] * DT;
        const far = q.x[i] - q.to[i];
        // nothing breaks: at the end of its way it is caught softly
        if (Math.abs(far) > q.most) {
          q.x[i] = q.to[i] + Math.sign(far) * q.most;
          if (q.v[i] * far > 0) q.v[i] *= -0.2;
        }
      }
      q.w[0] = wx + q.v[0] / 57.3;
      q.w[1] = wy + q.v[1] / 57.3;
      q.w[2] = wz + q.v[2] / 57.3;
    }
  }

  // ---- bones ----------------------------------------------------------------------------

  /** Gloves hold the wheel: both arms of a sculpted figure lie close to its body, so that none comes through the side of the car. */
  private tuck(q: Part, m: number[]): void {
    if (q.root === q.at || !(this.has(q.name.slice(0, -1) + 'L') && this.has(q.name.slice(0, -1) + 'R'))) return;
    const l = Math.hypot(q.tip[0], q.tip[1], q.tip[2]);
    hold(q, m, [q.root[0] + q.side * 0.1 * l, q.root[1] - 0.93 * l, q.root[2] + 0.35 * l], 0);
  }

  private write(): void {
    const o = this.pose;
    const t = this.t;
    const calmer = calm() ? 0.4 : 1;
    const up = this.up.x;
    const happy = clamp(up, 0, 1);
    const sleepy = this.lonely > TIRED ? 0.3 : 1;
    const wave = (hz: number, off: number, amp: number) => amp * calmer * sleepy * Math.sin((t * hz + off) * TAU);
    const H = this.skull.x;
    o.squash = this.squash.x;
    o.lean = this.lean.x + clamp(-this.spin * 0.012, -0.12, 0.12);
    o.twist = clamp(this.twist.x - this.spin * 0.012, -0.3, 0.3);
    o.yaw = this.yaw;
    o.bow = clamp(this.bow.x, -0.5, 0.5);
    o.hips = this.hips.x;
    o.breath = this.machine ? 0 : 0.021 * this.breath;
    o.chest = this.chest;
    const G3 = o.gust as Three;
    G3[0] = (0.25 * this.gust + 0.09 * calmer) * this.wander[5].x;
    G3[1] = clamp(this.ruffle.x * 0.35, -0.9, 0.9);
    G3[2] = -this.gust;
    const blink = Math.max(clamp(this.lids.x, 0, 1), this.blinkT >= 0 ? shut(this.blinkT) : 0, this.awake ? clamp(-0.22 * this.lookY.x, 0, 0.2) : 0);
    o.seam = 1 - 0.8 * blink;
    const L2 = o.look as number[];
    L2[0] = this.lookX.x;
    L2[1] = this.lookY.x;
    o.shut = blink;
    o.glad = this.awake ? clamp(0.75 * happy + (this.giggleT < 0.9 ? 0.5 : 0), 0, 1) * (1 - blink) : 0;
    const sing = this.jaw;
    const open = sing > 0.03;
    const lips = o.mouth as number[];
    lips[0] = sing;
    lips[1] = this.wide;
    lips[2] = this.smile;
    const face = this.data.info.hd?.mouth;
    const drive = this.drive;
    if (drive) o.lean -= 0.05 * drive.steer;
    if (!this.has('head')) {
      // a toy in one piece turns and leans as a whole
      o.yaw += (H[1] * Math.PI * 0.6) / 180;
      o.lean -= H[2] * 0.006;
      o.bow += H[0] * 0.004;
    }
    if (this.data.info.bones.includes('bamboo')) this.moves.bamboo = drive?.hands ? AWAY : undefined;
    for (const q of this.parts) {
      const m = q.out;
      const s = q.side;
      const i = q.i;
      m[0] = q.x[0];
      m[1] = q.x[1];
      m[2] = q.x[2];
      m[3] = m[4] = m[5] = 1;
      m[6] = m[7] = m[8] = 0;
      switch (q.kind) {
        case 'eye':
          m[0] = m[1] = m[2] = 0;
          m[4] = Math.max(1 - blink, 0.08);
          m[3] = 1 + 0.1 * blink;
          m[6] = 0.019 * this.lookX.x;
          m[7] = 0.015 * this.lookY.x;
          if (this.blind) m[3] = m[4] = m[5] = 0.001;
          break;
        case 'mouth':
          m[0] = m[1] = m[2] = 0;
          if (open) {
            m[3] = (0.62 + 0.38 * Math.min(1, sing)) * (1 + 0.24 * this.wide);
            m[4] = Math.max(0.05, sing);
          } else m[3] = m[4] = m[5] = 0.001;
          break;
        case 'smile':
          m[0] = m[1] = m[2] = 0;
          if (open || this.blind) m[3] = m[4] = m[5] = 0.001;
          break;
        case 'jaw':
          m[0] = (face ? face[13] : this.data.info.hd?.beak ?? 24) * sing;
          m[1] = m[2] = 0;
          break;
        case 'arm':
          if (drive?.rest) this.tuck(q, m);
          else if (drive?.hands && !/\d$/.test(q.name)) hold(q, m, drive.hands, s > 0 ? 0 : 3);
          break;
        case 'wing':
          if (!q.high) {
            if (drive?.rest) this.tuck(q, m);
            else if (drive?.hands) hold(q, m, drive.hands, s > 0 ? 0 : 3);
          } else {
            // wings on the back: they whirr, sometimes faster, sometimes slower
            m[1] = s * (wave(9.5 + 0.001 * i, 0, (9 + 10 * happy) * (0.8 + 0.3 * q.a.x)) + q.x[1]);
            m[2] = q.x[2] + s * up * 8;
          }
          break;
        case 'tail':
          if (drive && q.aside && !q.link) m[3] = m[5] = 0.8;
          break;
        case 'wheel':
          m[0] = this.roll * 57.3;
          m[1] = m[2] = 0;
          break;
        case 'prop':
          m[0] = m[1] = 0;
          m[2] = (t * (1.3 + 4 * happy) * 360) % 360;
          break;
        case 'flame': {
          const f = Math.sin(t * 17 + i * 2.1) * 0.5 + Math.sin(t * 29 + i * 4.7) * 0.5;
          m[4] = 1 + (0.13 * f + 0.25 * happy) * calmer;
          m[3] = m[5] = 1 - 0.05 * f * calmer;
          m[2] = q.x[2] + 4 * Math.sin(t * 11 + i) * calmer;
          break;
        }
        case 'smoke': {
          const f = wave(0.42, i * 0.5, 1);
          m[3] = m[4] = m[5] = 1 + 0.07 * f + 0.12 * happy;
          m[7] = 0.025 * f + 0.03 * happy;
          break;
        }
        case 'lamp': {
          const f = Math.max(0, Math.sin((t * 0.45 - i / 10) * TAU));
          m[0] = m[1] = m[2] = 0;
          m[3] = m[4] = m[5] = 1 + 0.22 * f * f * f;
          break;
        }
        case 'lid':
        case 'roof':
          m[0] = m[1] = 0;
          m[7] = Math.max(0, 0.05 * sing + clamp(-this.ruffle.x, 0, 1) * 0.05);
          m[2] = s * wave(0.9, 0, 1.2) * happy;
          break;
        case 'hat':
          m[7] = clamp(-this.ruffle.x * 0.09, -0.01, 0.12);
          break;
        case 'beam':
          m[0] = m[1] = m[2] = 0;
          m[3] = m[5] = 1 + 0.05 * q.a.x + 0.12 * happy;
          break;
        case 'spray':
          m[4] = 1 + 0.05 * q.a.x + 0.2 * up + clamp(-this.ruffle.x * 0.12, -0.15, 0.2);
          m[3] = m[5] = 1 + 0.05 * up;
          break;
        case 'mane':
          m[3] = m[4] = m[5] = 1 + 0.012 * this.breath + 0.05 * up;
          break;
        case 'meat':
          m[0] = m[2] = 0;
          m[7] = clamp(-this.ruffle.x * 0.03, -0.03, 0.03);
          break;
        case 'button':
          m[0] = m[1] = m[2] = 0;
          m[7] = this.giggleT < 0.16 ? -0.03 : 0;
          break;
        case 'leg':
          m[0] = m[1] = m[2] = 0;
          break;
        default:
          break;
      }
    }
    setBones(this.data, this.moves, o.bones);
  }
}

/** The sounds a singing mouth forms: how far it opens, how wide it gets (a, o, e, u, i). */
const VOWELS: readonly [number, number][] = [[1, 0.1], [0.84, -0.6], [0.66, 0.55], [0.52, -0.9], [0.46, 0.9]];
/** Seconds of a blink; how far the lids are down: they fall quickly and rise slowly. */
const BLINK = 0.27;
const shut = (t: number): number => (t < 0.075 ? smooth(t / 0.075) : t < 0.105 ? 1 : 1 - smooth(Math.pow(clamp((t - 0.105) / (BLINK - 0.105), 0, 1), 0.75)));
/** 0, rises until `a`, stays until `b`, back to 0 at 1. */
const bump = (u: number, a: number, b: number): number => (u <= 0 || u >= 1 ? 0 : u < a ? smooth(u / a) : u < b ? 1 : 1 - smooth((u - b) / (1 - b)));
