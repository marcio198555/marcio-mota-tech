// 5.0: the toy that the player steers himself: it runs, turns, hops, jumps and falls into the water, on the island and on
// the raft. Only movement here, no drawing and no page: what it stands on comes from a Place, so that a robot can play
// the same games in a test.

export interface Place {
  /** Height of what one can stand on here; null: nothing (water). */
  floor(x: number, z: number): number | null;
  /** Pushes a circle out of what stands in its way; true: it has been pushed. */
  push?(p: { x: number; z: number }, r: number): boolean;
}

export type HeroEvent = 'step' | 'jump' | 'land' | 'fall' | 'back';

const G = 24;
/** How far below the edge it falls before it is wet. */
const WET = 0.34;
const TAU = Math.PI * 2;

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** The shorter way from one direction to another. */
export const around = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export class Hero {
  x = 0;
  z = 0;
  /** Height of its feet. */
  y = 0;
  /** Direction it looks in (0: towards the player). */
  yaw = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  /** 'ground', 'air', 'wet' (it swims a moment), 'home' (it flies back to where it stood). */
  state: 'ground' | 'air' | 'wet' | 'home' = 'ground';
  /** Steps per second when it walks and when it runs. */
  walk = 2.6;
  run = 4.7;
  /** Half of its height. */
  size = 0.42;
  /** Seconds in which it cannot do anything (it is dizzy). */
  dizzy = 0;
  /** How it holds itself: height of its hop, squash, lean in a curve. */
  lift = 0;
  squash = 1;
  lean = 0;
  /** It rolls on wheels or floats: no hops. */
  glide = false;
  /** Height of a jump. */
  high = 0.95;
  on: (what: HeroEvent, force: number) => void = () => {};
  /** The last place where it stood well. */
  readonly safe = { x: 0, z: 0 };
  private phase = 0;
  private since = 0;
  /** Time after an edge in which it can still jump, and how long a wish to jump is kept. */
  private grace = 0;
  private wish = 0;
  private from = { x: 0, y: 0, z: 0 };
  private squashV = 0;
  private bent = 1;

  constructor(readonly place: Place) {}

  /** Puts it somewhere. */
  set(x: number, z: number, yaw = this.yaw): void {
    this.x = this.safe.x = x;
    this.z = this.safe.z = z;
    this.yaw = yaw;
    this.y = this.place.floor(x, z) ?? 0;
    this.vx = this.vz = this.vy = 0;
    this.state = 'ground';
    this.dizzy = 0;
    this.lift = 0;
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  get busy(): boolean {
    return this.state === 'wet' || this.state === 'home' || this.dizzy > 0;
  }

  /** It would like to jump; `high`: another height than usual. */
  jump(high = this.high): void {
    this.wish = 0.15;
    this.next = high;
  }
  private next = 0.95;

  /** It is thrown up (a bump, an arrow under its feet). */
  toss(high: number): void {
    if (this.state !== 'ground' && this.state !== 'air') return;
    this.vy = Math.sqrt(2 * G * high);
    this.state = 'air';
    this.grace = 0;
    this.lift = 0;
  }

  /** It is squeezed for a moment (above 0: flat). */
  press(v: number): void {
    this.squashV -= v;
  }

  /** `dt` seconds later. `wx`, `wz`: where the player wants it to go, in steps per second. */
  step(dt: number, wx = 0, wz = 0): void {
    this.since += dt;
    // the squash is a spring
    this.squashV += ((1 - this.bent) * 260 - this.squashV * 17) * dt;
    this.bent = clamp(this.bent + this.squashV * dt, 0.62, 1.3);
    this.squash = this.bent;
    if (this.state === 'wet') return this.swim(dt);
    if (this.state === 'home') return this.fly(dt);
    if (this.dizzy > 0) {
      this.dizzy = Math.max(0, this.dizzy - dt);
      wx = wz = 0;
    }
    const floor = this.place.floor(this.x, this.z);
    // on the ground it obeys at once, in the air a little
    const over = this.state === 'air' && floor === null && this.vy < -1.5; // it falls into the water: too late to steer
    if (over) wx = wz = 0;
    const k = 1 - Math.exp(-dt * (this.state === 'ground' ? 13 : 5));
    this.vx += (wx - this.vx) * k;
    this.vz += (wz - this.vz) * k;
    const want = Math.hypot(wx, wz);
    if (want > 0.15) {
      const to = Math.atan2(wx, wz);
      const turn = around(this.yaw, to);
      this.yaw += turn * (1 - Math.exp(-dt * 14));
      this.lean += (clamp(-turn * 0.32, -0.2, 0.2) - this.lean) * (1 - Math.exp(-dt * 9));
    } else this.lean *= Math.exp(-dt * 9);
    const [x0, z0] = [this.x, this.z];
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.place.push?.(this, this.size * 0.82);
    if (this.steep()) {
      // a step: it hops up by itself; a wall: along it, or not at all
      const up = (this.place.floor(this.x, this.z) ?? 0) - this.y;
      if (this.state === 'ground' && up < 0.75 && Math.hypot(wx, wz) > 0.8) this.jump(up + 0.28);
      const z1 = this.z;
      this.z = z0;
      if (this.steep()) {
        this.x = x0;
        this.z = z1;
        if (this.steep()) this.z = z0;
      }
      if (this.x === x0) this.vx *= 0.2;
      if (this.z === z0) this.vz *= 0.2;
    }
    this.wish -= dt;
    this.grace -= dt;
    const here = this.place.floor(this.x, this.z);
    if (this.state === 'ground') {
      if (here === null || here < this.y - 0.3) {
        // over the edge: it can still jump for a moment
        this.state = 'air';
        this.vy = 0;
        this.vx *= 0.55; // it falls beside the edge, not far out
        this.vz *= 0.55;
        this.grace = 0.12;
      } else {
        this.y = here;
        this.grace = 0.12;
        this.gait(dt);
        if (want > 0.3) {
          this.safe.x = this.x - this.vx * 0.12;
          this.safe.z = this.z - this.vz * 0.12;
        }
      }
    }
    if (this.wish > 0 && this.dizzy <= 0 && (this.state === 'ground' || this.grace > 0)) {
      this.wish = this.grace = 0;
      this.state = 'air';
      this.vy = Math.sqrt(2 * G * this.next);
      this.lift = 0;
      this.squashV += 2.6;
      this.on('jump', 1);
    }
    if (this.state === 'air') {
      this.vy -= G * dt;
      this.y += this.vy * dt;
      this.lift = 0;
      if (here !== null && this.y <= here && this.vy <= 0 && (floor !== null || this.y > here - 0.4)) {
        const force = Math.min(1, -this.vy / 7);
        this.y = here;
        this.vy = 0;
        this.state = 'ground';
        this.phase = 0;
        this.squashV -= 3.4 * force;
        this.on('land', force);
      } else if (here === null && this.y < this.level - WET) {
        this.state = 'wet';
        this.since = 0;
        this.vx *= 0.3;
        this.vz *= 0.3;
        this.on('fall', 1);
      }
    }
  }

  /** Height of the water. */
  level = -1.42;
  /** So high it walks up without a jump. */
  climb = 0.34;

  private steep(): boolean {
    const f = this.place.floor(this.x, this.z);
    return f !== null && f > this.y + (this.state === 'air' ? 0.22 : this.climb);
  }

  /** Small hops, longer and quicker the faster it goes. */
  private gait(dt: number): void {
    const v = this.speed;
    if (v < 0.25) {
      // it comes to rest at the end of its hop
      if (this.phase % 1 > 0.02) {
        const was = Math.floor(this.phase);
        this.phase += dt * 5;
        if (Math.floor(this.phase) > was) this.phase = 0;
      }
    } else {
      const long = 0.42 + 0.115 * v;
      const was = Math.floor(this.phase);
      this.phase += (v * dt) / long;
      if (Math.floor(this.phase) > was) {
        this.on('step', Math.min(1, v / this.run));
        if (!this.glide) this.squashV -= 0.5;
      }
    }
    const u = this.phase % 1;
    const tall = this.glide ? 0.012 : 0.05 + 0.028 * Math.min(v, this.run);
    this.lift = 4 * u * (1 - u) * tall;
  }

  /** It paddles, then a wave carries it back. */
  private swim(dt: number): void {
    const t = this.since;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.vx *= Math.exp(-dt * 3);
    this.vz *= Math.exp(-dt * 3);
    this.y = this.level - this.size * 1.05 + 0.10 * Math.sin(t * 9) * Math.exp(-t * 1.2) - 0.34 * Math.exp(-t * 7);
    this.yaw += dt * 5 * Math.exp(-t * 2);
    this.lift = 0;
    if (t > 0.75) {
      this.from = { x: this.x, y: this.y, z: this.z };
      this.state = 'home';
      this.since = 0;
    }
  }

  private fly(dt: number): void {
    const u = Math.min(1, this.since / 0.62);
    const e = this.safe;
    const floor = this.place.floor(e.x, e.z) ?? this.y;
    this.x = this.from.x + (e.x - this.from.x) * u;
    this.z = this.from.z + (e.z - this.from.z) * u;
    this.y = this.from.y + (floor - this.from.y) * u + 4 * u * (1 - u) * 1.25;
    this.yaw += dt * 10 * (1 - u);
    if (u < 1) return;
    this.vx = this.vz = this.vy = 0;
    this.y = floor;
    this.state = 'ground';
    this.phase = 0;
    this.squashV -= 3;
    this.on('back', 1);
  }
}
