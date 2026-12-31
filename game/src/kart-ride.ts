// 5.0: how a car rides on its springs: each wheel follows the ground where it is (ramps, kerbs, every small bump of grass and sand), the
// body floats over the four of them, leans out of the bend, dives when it brakes, sits down when it is pushed, comes to rest with a swing;
// tyres get flat under the load; an engine that waits shakes everything a little. Nothing here changes the race: it is only how it looks.

import type { WheelInfo } from './cars3d';

/** Springs of one car: strength and brake of the four together, how hard it is to roll and to nod. */
const K = 176;
const C = 7.6;
const ROLL = 0.12;
const NOD = 0.26;
/** How far a wheel hangs down in the air, how far it can go up (units of the world). */
const HANG = -0.058;
const TOP = 0.085;

/** How much each car leans and dives, how hard its springs are: a kart hardly gives, a truck on giant wheels swings slowly. */
export const SWAY: Record<string, [number, number]> = { kart: [0.55, 1.5], formula: [0.5, 1.6], gt: [0.85, 1.1], duck: [1.4, 0.75], buggy: [1.5, 0.7], retro: [1.2, 0.8], shark: [1, 1], monster: [1.75, 0.5], rocketcar: [1.05, 0.95], golden: [0.8, 1.15] };

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** Unrest without a rhythm: the same place has always the same height. */
const hash = (i: number, j: number): number => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const [u, v] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)];
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - 0.5;
}

/** How wild the ground beside the road is in some lands (1 = as everywhere). */
export const WILD: Record<string, number> = { canyon: 1.35, jungle: 1.2, beach: 0.9, snow: 0.7, city: 0.6, clouds: 0.5 };

/** Height of the ground beside its smooth shape: `rough` = beside the road. */
export function bumps(s: number, u: number, rough: boolean, kerb: number): number {
  if (rough) return 0.085 * noise(s * 1.15, u * 1.3) + 0.045 * noise(s * 2.9 + 40, u * 3.1);
  const road = 0.010 * noise(s * 0.8, u * 1.1) + 0.007 * noise(s * 3.3 + 9, u * 2.3);
  // stones of the kerb: a step up, and one after the other
  return kerb > 0 ? road + 0.045 * kerb + 0.016 * kerb * noise(s * 1.12 + 0.5, 3.5) * 2 : road;
}

export interface RideOn {
  wheels: readonly WheelInfo[];
  /** Height of the ground at a wheel (to the left, ahead; units of the world), over the plane on which the car stands. */
  ground: (x: number, z: number) => number;
  air: boolean;
  /** How it is pushed: to its right (a bend to the right), ahead. */
  right: number;
  ahead: number;
  /** 1 = the engine runs and it stands; the clock. */
  idle: number;
  time: number;
  /** How much of all that is shown (calm display: little). */
  much: number;
  /** Turn of the front wheels. */
  steer: number;
  /** One of SWAY. */
  sway?: readonly [number, number];
}

export class Ride {
  /** The body over the road (world), leaned, nodding. */
  heave = 0;
  roll = 0;
  nod = 0;
  /** Turn of the steering wheel. */
  helm = 0;
  /** For CarShown: how much higher each wheel is in the car, how flat its tyre is. */
  readonly drop = new Float32Array(4);
  readonly load = new Float32Array(4).fill(0.03);
  private vh = 0;
  private vr = 0;
  private vn = 0;
  private vs = 0;
  private readonly y = [0, 0, 0, 0];
  private readonly vy = [0, 0, 0, 0];
  private readonly g = [0, 0, 0, 0];
  private readonly own = Math.random() * 100;
  private rev = 0;
  private revAt = 0.4;
  private fresh = true;

  /** How much gas its driver gives right now while it stands (0 to 1.6). */
  get revs(): number {
    return this.rev;
  }

  /** A push from outside: up, to the side, to the front (speeds). */
  kick(up: number, side = 0, front = 0): void {
    this.vh += up;
    this.vr += side;
    this.vn += front;
  }

  /** Its driver steps on the gas once while it stands. */
  blip(): void {
    this.rev = 1.6;
    this.vr += 0.42;
    this.vn -= 0.30;
  }

  /** It lands: so fast it came down. */
  land(speed: number): void {
    this.vh -= speed;
    this.vr += (Math.random() - 0.5) * 0.7 * speed;
    this.vn += (Math.random() - 0.35) * 0.8 * speed;
  }

  step(dt: number, size: number, o: RideOn): void {
    const w = o.wheels;
    if (!w.length || dt <= 0) return;
    const { y, vy, g } = this;
    // front left, front right, back left, back right
    const at = (i: number): [number, number] => {
      const q = w[Math.min(w.length - 1, i >> 1)];
      return [(i & 1 ? -q.x : q.x) * size, q.z * size];
    };
    const P = [at(0), at(1), at(2), at(3)];
    for (let i = 0; i < 4; i++) {
      g[i] = o.air ? -1 : o.ground(P[i][0], P[i][1]) * (0.4 + 0.6 * o.much);
    }
    if (this.fresh) for (let i = 0; i < 4; i++) y[i] = Math.max(HANG, g[i]);
    this.fresh = false;
    // the engine: it never shakes twice the same way; now and then its driver plays with it
    const t = o.time + this.own;
    if (o.idle > 0) {
      this.revAt -= dt;
      if (this.revAt < 0) {
        this.revAt = 0.35 + Math.random() * 1.3;
        this.rev = 0.5 + Math.random() * 0.7;
        this.vr += (0.10 + 0.10 * Math.random()) * o.much * o.idle;
      }
    }
    this.rev *= Math.exp(-dt * 4.5);
    const shake = o.idle * o.much * (0.55 + this.rev);
    const [lean, hard] = o.sway ?? [1, 1];
    const [spring, damp] = [K * hard, C * Math.sqrt(hard)];
    // so many radians for each metre per second and second, whatever the car's width and length are
    const [px, pz] = [(P[0][0] ** 2 + P[2][0] ** 2) / 2, (P[0][1] ** 2 + P[2][1] ** 2) / 2];
    const [pushR, pushN] = [(-o.right * 0.0058 * lean * o.much * spring * px) / ROLL, (-o.ahead * 0.0040 * lean * o.much * spring * pz) / NOD];
    const n = Math.min(6, Math.max(1, Math.ceil(dt / 0.0085)));
    const h = Math.min(dt, 0.05) / n;
    for (let k = 0; k < n; k++) {
      // in the air the body floats where it was, the wheels hang down
      let [fh, fr, fn] = [o.air ? -spring * HANG - 24 * this.heave - 4 * this.vh : 0, pushR, pushN];
      for (let i = 0; i < 4; i++) {
        const [x, z] = P[i];
        const [body, vb] = [this.heave + x * this.roll - z * this.nod, this.vh + x * this.vr - z * this.vn];
        const f = (spring / 4) * (y[i] - body) + (damp / 4) * (vy[i] - vb);
        fh += f;
        fr += (f * x) / ROLL;
        fn -= (f * z) / NOD;
        // the wheel: on the ground it goes with it; where the ground falls away it hangs down after it
        const low = Math.max(g[i], body + HANG);
        const old = y[i];
        if (y[i] <= low + 0.002 || low > y[i]) y[i] += (low - y[i]) * (1 - Math.exp(-h * 75));
        else {
          vy[i] -= (22 + 30 * Math.max(0, y[i] - body + 0.03)) * h;
          y[i] = Math.max(low, y[i] + vy[i] * h);
        }
        y[i] = Math.min(y[i], body + TOP);
        vy[i] = (y[i] - old) / h;
      }
      this.vh += fh * h;
      this.vr += fr * h;
      this.vn += fn * h;
      this.heave = clamp(this.heave + this.vh * h, -0.085, 0.09);
      this.roll = clamp(this.roll + this.vr * h, -0.17, 0.17);
      this.nod = clamp(this.nod + this.vn * h, -0.13, 0.13);
    }
    const e = shake > 0 ? noise(t * 31, 1.5) * 2 : 0;
    const q = shake > 0 ? noise(t * 24, 7.5) * 2 : 0;
    this.shown[0] = this.heave + 0.0030 * shake * e;
    this.shown[1] = this.roll + 0.0062 * shake * q;
    this.shown[2] = this.nod + 0.0030 * shake * noise(t * 27, 4.5) * 2;
    for (let i = 0; i < 4; i++) {
      const [x, z] = P[i];
      const press = o.air ? -1 : (y[i] - (this.heave + x * this.roll - z * this.nod)) / 0.05;
      this.load[i] += (clamp(o.air ? 0 : 0.030 + 0.024 * press, 0.004, 0.085) - this.load[i]) * (1 - Math.exp(-dt * 26));
      this.drop[i] = (y[i] - this.shown[0]) / size - (x / size) * Math.sin(this.shown[1]) + (z / size) * Math.sin(this.shown[2]);
    }
    // hands that never hold quite still
    const goal = o.steer * 1.55 + 0.07 * o.much * noise(t * 1.7, 11.5) * (1 - o.idle) + 0.03 * noise(t * 5.1, 2.5) * o.much;
    const om = 6.2832 * 3.4;
    this.vs += ((goal - this.helm) * om * om - 2 * 0.62 * om * this.vs) * Math.min(dt, 0.03);
    this.helm += this.vs * Math.min(dt, 0.03);
  }

  /** The body as it is drawn: height, lean, nod (with the shaking of the engine). */
  readonly shown = [0, 0, 0];
}
