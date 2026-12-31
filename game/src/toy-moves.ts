// 3.0: the life of a clay toy. It breathes, looks around and blinks; it hops with squash and stretch, sings, dances,
// giggles when it is poked, spins under the finger and follows it with its eyes; left alone it falls asleep.
//
// Everything soft is a spring that is pushed and swings back; what a part does (tail, wings, wheels, smoke ...) comes
// from the name of its bone (tools/toys). step(dt) moves the clock, so films and tests can go picture by picture.

import { calm } from './motion';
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

interface Part {
  name: string;
  kind: string;
  /** Which one of its kind, and on which side of the toy (1 = the player's right). */
  i: number;
  side: number;
  high: boolean;
  /** Its root is beside the middle (a tail that comes round the body). */
  aside: boolean;
  bounce: Spring;
  sway: Spring;
  out: number[];
}

/** Toys whose living copy is turned about its axis (tools/toys/toykit.py: TURN), in degrees. */
export const TURNED: Record<string, number> = { fish: -46, dolphin: -42, whale: -30, plane: -36, bus: 30, train: -30, tractor: -30, car: 24 };

const KIND = /^(head|eye|mouth|smile|jaw|arm|wing|tail|ear|ant|fin|leaf|frond|wheel|prop|flame|smoke|lamp|flag|sail|lid|hat|star|clapper|beam|spray|mane|meat|cherry|button|roof|leg)/;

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
  /** 5.0: it sits in a racing car: hands at the wheel, tail tucked in. How far it steers (-1 to 1, 1 = to its left), how hard it is pushed back. */
  drive: { steer: number; push: number } | null = null;
  /** Asleep and still: nothing needs to be drawn. */
  still = false;
  /** Called when it lands: how hard, 0 to 1. */
  onLand: (force: number) => void = () => {};

  private readonly parts: Part[] = [];
  private readonly moves: Moves = {};
  private readonly squash = new Spring(3.1, 0.24, 1);
  private readonly lean = new Spring(2.1, 0.45);
  private readonly headX = new Spring(1.9, 0.55);
  private readonly headY = new Spring(1.9, 0.62);
  private readonly headZ = new Spring(1.7, 0.4);
  private readonly lookX = new Spring(3.4, 0.9);
  private readonly lookY = new Spring(3.4, 0.9);
  private readonly up = new Spring(1.8, 0.5);
  private readonly lids = new Spring(5, 1);
  private seed: number;
  private left = 0;
  private lonely = 0;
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
  private gazeT = 0;
  private gx = 0;
  private gy = 0;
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
  // dance
  private beat = 0;
  private beatT = 0;
  private beats = 0;
  private roll = 0;

  constructor(private readonly data: ToyData, seed = 1) {
    this.seed = 1 + (seed * 7919) % 2147483646;
    const { bones, pivots } = data.info;
    this.pose = { bones: new Float32Array(MAX_BONES * 12), squash: 1, lean: 0, twist: 0, yaw: 0, lift: 0, seam: 1 };
    bones.forEach((name, b) => {
      const kind = KIND.exec(name)?.[1] ?? '';
      if (!kind) return;
      const i = Number(/\d+$/.exec(name)?.[0] ?? 0);
      const out = [0, 0, 0, 1, 1, 1, 0, 0, 0];
      this.moves[name] = out;
      const x = pivots[b][0];
      this.parts.push({ name, kind, i, side: x < -0.001 ? -1 : 1, high: pivots[b][1] > 0, aside: Math.abs(x) > 0.1, bounce: new Spring(2.5 + 0.45 * (b % 4), 0.2), sway: new Spring(1.6 + 0.3 * (b % 3), 0.24), out });
    });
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

  /** It moves by itself only: half the pictures per second are enough. */
  get lazy(): boolean {
    return !this.busy && !this.held && !this.beat && Math.abs(this.spin) < 0.1 && this.song < 0.05 && this.giggleT > 1.5 && Math.abs(this.squash.v) < 0.12;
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
    for (const p of this.parts) {
      p.bounce.v += up;
      p.sway.v += side;
    }
    this.roll += roll;
    this.lonely = Math.min(this.lonely, 4);
    this.still = false;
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
  sing(v: number): void {
    this.song = v;
    if (v > 0.06) {
      this.touch();
      this.singing = 0.45;
    }
    const open = v > 0.3;
    if (open && !this.wasOpen) {
      this.notes++;
      const k = calm() ? 0.35 : 1;
      this.squash.v += 1.25 * k;
      this.headZ.v += (this.notes % 2 ? 62 : -62) * k;
      for (const p of this.parts) p.bounce.v += 5 * k;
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
    if (n === 1) this.headZ.v += 300 * (x < 0 ? 1 : -1);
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
    this.yaw = yaw;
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
  }

  /** The turning speed changes: whatever hangs on the toy stays behind for a moment. */
  private kick(spin: number, take: number): void {
    const now = this.spin + (spin - this.spin) * take;
    const d = clamp(now - this.spin, -8, 8);
    for (const p of this.parts) p.sway.v -= d * 9;
    this.spin = now;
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

    // hop: press down, fly, land
    let press = 1;
    if (this.press >= 0) {
      this.press += DT;
      press = 1 - clamp(0.1 + this.height * 0.36, 0, 0.3);
      if (this.press > 0.13) {
        this.press = -1;
        this.flight = 0;
        this.airTime = Math.sqrt((8 * this.height) / G);
        this.turnFrom = this.yaw;
        this.squash.v = 2.6 + 2.2 * this.height;
        for (const p of this.parts) p.bounce.v -= 14 + 16 * this.height;
      }
    } else if (this.flight >= 0) {
      this.flight += DT;
      const u = this.flight / this.airTime;
      if (this.turnBy) this.yaw = this.turnFrom + this.turnBy * smooth(u * 1.02);
      if (u >= 1) {
        this.flight = -1;
        const force = clamp(this.height * 1.7, 0.15, 1);
        this.squash.v = -(1.6 + 3.4 * force);
        for (const p of this.parts) p.bounce.v += 18 + 26 * force;
        this.roll += 2 * force;
        if (this.turnBy) {
          this.yaw = wrap(this.turnFrom + this.turnBy);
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
    const flying = this.flight >= 0 ? 1 + 0.1 * Math.abs(2 * u - 1) * Math.min(1, this.height * 2.4) : 1;

    // dance: every beat a small hop, to the other side; now and then all the way round
    if (this.beat) {
      this.touch();
      this.beatT += DT;
      if (this.beatT >= this.beat) {
        this.beatT -= this.beat;
        this.beats++;
        const round = this.beats % 8 === 0;
        this.lean.v += (this.beats % 2 ? 1 : -1) * 1.5 * quiet;
        this.headZ.v += (this.beats % 2 ? -70 : 70) * quiet;
        if (!this.busy) this.hop(clamp(this.beat * this.beat * (round ? 0.8 : 0.36), 0.05, 0.4), round ? (this.beats % 16 ? 1 : -1) : 0);
      }
    }

    // turning: friction, then back to the player
    if (!this.held) {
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
          if (Math.abs(back) > 0.5 && !calm()) this.hop(0.16 + 0.05 * Math.abs(back), -back / TAU);
          else this.yaw = this.home + back * Math.exp(-6 * DT);
        }
      }
    } else this.kick(0, 0.06);

    // eyes: at the finger, else at the player, else somewhere
    this.finger -= DT;
    this.gazeT -= DT;
    if (this.gazeT <= 0) {
      const away = this.rnd() > 0.55;
      this.gx = away ? (this.rnd() * 2 - 1) * 0.9 : 0;
      this.gy = away ? (this.rnd() * 2 - 1) * 0.5 : 0;
      this.gazeT = away ? 0.7 + this.rnd() * 1.3 : 1.4 + this.rnd() * 2.6;
      if (away && this.rnd() < 0.4 && this.t > 2) this.nextBlink = Math.min(this.nextBlink, this.t + 0.02);
    }
    const seen = this.finger > 0;
    const busy = this.singing > 0 || this.beat > 0;
    const lx = asleep ? 0 : seen ? this.fx : busy ? 0 : this.gx * quiet;
    const ly = asleep ? 0 : seen ? this.fy : busy ? 0.1 : this.gy * quiet;
    this.lookX.step(lx);
    this.lookY.step(ly);
    if (this.t > this.nextBlink && this.blinkT < 0 && !asleep) this.blinkT = 0;
    if (this.blinkT >= 0) {
      this.blinkT += DT;
      if (this.blinkT > 0.17) {
        this.blinkT = -1;
        this.nextBlink = this.t + (this.rnd() < 0.18 ? 0.12 : 1.7 + this.rnd() * 3);
      }
    }

    // voice
    this.singing -= DT;
    this.giggleT += DT;
    this.dizzy -= DT;
    const cheer = this.singing > 0 || this.beat > 0 ? 1 : this.giggleT < 0.7 ? 0.7 : this.flight >= 0 ? clamp(this.height * 2.2, 0, 1) : Math.min(1, Math.abs(this.spin) / 9);
    this.up.step(cheer * quiet);
    this.lids.step(asleep || (this.giggleT < 0.5 && this.giggleT > 0.03) ? 1 : 0);

    // the body
    const breath = asleep ? 0.016 * Math.sin(this.t * TAU * 0.2) * smooth((ASLEEP - this.lonely) / 4) : 0.011 * Math.sin(this.t * TAU * 0.27);
    if (this.press >= 0) {
      this.squash.x += (press - this.squash.x) * 0.16;
      this.squash.v = 0;
    } else this.squash.step(flying + breath * quiet);
    this.squash.x = clamp(this.squash.x, 0.62, 1.34);
    this.lean.step((asleep ? 0.05 * (this.lonely > TIRED ? 1 : 0) : 0.03 * Math.sin(this.t * TAU * 0.13)) * quiet + (seen ? 0.05 * this.lookX.x : 0));
    const turned = wrap(this.yaw);
    const back = Math.abs(turned) < 1.9 && !this.held && this.awake ? clamp(-turned * 28, -34, 34) : 0;
    const g = this.giggleT < 0.9 ? Math.sin(this.giggleT * TAU * 6.5) * Math.exp(-this.giggleT * 3.4) : 0;
    const z = this.dizzy > 0 ? smooth(this.dizzy) : 0;
    const nod = this.lonely > TIRED ? 1 : 0; // before it wakes for the first time its face is straight: it lies on the picture
    this.headX.step((asleep ? 9 * nod : -15 * this.lookY.x) - this.song * 7 + z * 9 * Math.sin(this.t * 9));
    this.headY.step(24 * this.lookX.x + back);
    this.headZ.step((asleep ? 6 * nod : -4 * this.lookX.x + 2.5 * Math.sin(this.t * TAU * 0.17) * quiet) + g * 9 * quiet + z * 11 * Math.cos(this.t * 9));
    for (const p of this.parts) {
      p.bounce.step(0);
      p.sway.step(0);
    }
    this.roll += (this.flight >= 0 ? 5 : 0) * DT;
  }

  // ---- bones ----------------------------------------------------------------------------

  private write(): void {
    const o = this.pose;
    const t = this.t;
    const calmer = calm() ? 0.4 : 1;
    const up = this.up.x;
    const happy = clamp(up, 0, 1);
    o.squash = this.squash.x;
    o.lean = this.lean.x + clamp(-this.spin * 0.012, -0.12, 0.12);
    o.twist = clamp(-this.spin * 0.022, -0.3, 0.3);
    o.yaw = this.yaw;
    const blink = Math.max(clamp(this.lids.x, 0, 1), this.blinkT >= 0 ? Math.sin((Math.PI * this.blinkT) / 0.17) : 0);
    o.seam = 1 - 0.8 * blink;
    const laugh = this.giggleT > 0.05 && this.giggleT < 0.75 ? 0.3 + 0.35 * Math.abs(Math.sin(this.giggleT * TAU * 3.2)) : 0;
    const sing = this.awake ? Math.max(this.song, laugh) : 0;
    const open = sing > 0.06;
    const sleepy = this.lonely > TIRED ? 0.3 : 1;
    const wave = (hz: number, off: number, amp: number) => amp * calmer * sleepy * Math.sin((t * hz + off) * TAU);
    const noHead = !this.has('head');
    const drive = this.drive;
    if (drive) o.lean -= 0.07 * drive.steer;
    if (noHead) {
      // a toy in one piece turns and leans as a whole
      o.yaw += (this.headY.x * Math.PI * 0.6) / 180;
      o.lean -= this.headZ.x * 0.006;
    }
    for (const p of this.parts) {
      const m = p.out;
      const b = p.bounce.x;
      const w = p.sway.x;
      const s = p.side;
      const i = p.i;
      m[0] = m[1] = m[2] = m[6] = m[7] = m[8] = 0;
      m[3] = m[4] = m[5] = 1;
      switch (p.kind) {
        case 'head':
          m[0] = this.headX.x;
          m[1] = this.headY.x;
          m[2] = this.headZ.x;
          if (drive) {
            m[0] = clamp(m[0], -6, 6) - 7 * drive.push;
            m[1] = this.has('bamboo') || this.data.info.bones.includes('bamboo') ? 0 : clamp(m[1], -14, 14) + 20 * drive.steer;
            m[2] = clamp(m[2], -5, 5) + 9 * drive.steer;
          }
          break;
        case 'eye': {
          m[4] = Math.max(1 - blink, 0.08);
          m[3] = 1 + 0.1 * blink;
          m[6] = 0.017 * this.lookX.x;
          m[7] = 0.014 * this.lookY.x;
          if (this.blind) m[3] = m[4] = m[5] = 0.001;
          break;
        }
        case 'mouth':
          if (open) {
            m[3] = 0.55 + 0.45 * sing;
            m[4] = sing;
          } else m[3] = m[4] = m[5] = 0.001;
          break;
        case 'smile':
          if (open || this.blind) m[3] = m[4] = m[5] = 0.001;
          break;
        case 'jaw':
          m[0] = 24 * sing;
          break;
        case 'arm':
          if (/\d$/.test(p.name)) {
            m[0] = wave(0.33, i * 0.29, 5) + b * 0.5;
            m[2] = wave(0.29, i * 0.41, 5) + w * 0.7 + happy * wave(1.5, i / 8, 7);
          } else {
            m[2] = s * (up * 26 + b * 1.3 + wave(0.27, s * 0.2, 4) + happy * wave(2, s * 0.25, 13)) + w * 0.8;
            m[0] = -w * 0.5;
            if (drive && !(s < 0 && this.data.info.bones.includes('bamboo'))) {
              m[0] = -66 - s * 15 * drive.steer + b * 0.3;
              m[1] = -s * 14;
              m[2] = s * 6;
            }
          }
          break;
        case 'wing':
          if (p.high) {
            // wings on the back: they whirr
            m[1] = s * (wave(9.5, 0, 9 + 10 * happy) + b * 0.8);
            m[2] = s * (b * 1.2 + up * 8);
          } else m[2] = s * (up * 44 + b * 1.9 + wave(0.27, 0, 4) + happy * wave(2.2, 0, 15)) + w * 0.8;
          if (drive && !p.high) {
            m[0] = -48 - s * 15 * drive.steer + b * 0.3;
            m[2] = s * 16;
          }
          break;
        case 'tail':
          m[1] = wave(0.5, 0, 7) + happy * wave(2.4, 0, 12) + w * 1.3;
          m[0] = b * 0.9 + wave(0.35, 0.3, 3);
          m[2] = b * 0.35;
          if (drive && p.aside) {
            // beside the seat there is no room for it: it stands up behind the back
            m[1] = 82 + wave(0.5, 0, 5) + clamp(w, -8, 8);
            m[3] = m[5] = 0.8;
          }
          break;
        case 'ear':
          m[2] = s * (b * 1.5 + 5 * up) + (Math.sin(t * 0.9 + s) > 0.985 ? s * 7 * Math.sin(t * 60) : 0);
          m[0] = b * 0.8 + w * 0.4;
          break;
        case 'ant':
          m[0] = b * 1.7 + wave(0.6, s * 0.2, 4);
          m[2] = s * wave(0.45, 0.1, 4) + w * 1.5;
          break;
        case 'fin':
          m[2] = s * (wave(0.8, 0, 12) + up * 16 + b * 1.4);
          break;
        case 'leaf':
          m[0] = b * 1.2 + wave(0.4, s * 0.1, 3);
          m[2] = s * (b * 1.1 + wave(0.36, 0, 4) + up * 12) + w * 0.9;
          break;
        case 'frond':
          m[0] = b * 0.7 + wave(0.3, i * 0.37, 3.5);
          m[2] = wave(0.27, i * 0.21, 3.5) + w * 0.8;
          break;
        case 'wheel':
          m[0] = this.roll * 57.3;
          break;
        case 'prop':
          m[2] = (t * (1.3 + 4 * happy) * 360) % 360;
          break;
        case 'flame': {
          const f = Math.sin(t * 17 + i * 2.1) * 0.5 + Math.sin(t * 29 + i * 4.7) * 0.5;
          m[4] = 1 + (0.13 * f + 0.25 * happy) * calmer;
          m[3] = m[5] = 1 - 0.05 * f * calmer;
          m[2] = (5 * Math.sin(t * 11 + i) + w * 0.6) * calmer;
          break;
        }
        case 'smoke': {
          const f = wave(0.42, i * 0.5, 1);
          m[3] = m[4] = m[5] = 1 + 0.07 * f + 0.12 * happy;
          m[7] = 0.025 * f + 0.03 * happy;
          m[2] = wave(0.27, i * 0.3, 5) + w * 0.6;
          break;
        }
        case 'lamp': {
          const f = Math.max(0, Math.sin((t * 0.45 - i / 10) * TAU));
          m[3] = m[4] = m[5] = 1 + 0.22 * f * f * f;
          break;
        }
        case 'flag':
          m[1] = wave(0.9, i * 0.21, 16) + w * 0.9;
          break;
        case 'sail':
          m[1] = wave(0.23, 0, 6) + w * 0.6;
          break;
        case 'lid':
        case 'roof':
          m[7] = Math.max(0, 0.05 * sing + 0.004 * b);
          m[2] = s * wave(0.9, 0, 1.2) * happy;
          break;
        case 'hat':
          m[7] = clamp(-b * 0.006, -0.01, 0.12);
          m[2] = w * 0.5 + b * 0.4;
          break;
        case 'star':
          m[1] = wave(0.2, 0, 24) + happy * 40 * Math.sin(t * 6);
          m[2] = b * 0.7;
          break;
        case 'clapper':
          m[2] = wave(0.7, 0, 5) + happy * wave(2, 0, 14) + w * 1.4;
          m[0] = b * 0.7;
          break;
        case 'beam':
          m[3] = m[5] = 1 + wave(0.6, 0, 0.05) + 0.12 * happy;
          break;
        case 'spray':
          m[4] = 1 + wave(0.7, 0, 0.05) + 0.2 * up + b * 0.008;
          m[3] = m[5] = 1 + 0.05 * up;
          m[2] = w * 0.6;
          break;
        case 'mane':
          m[3] = m[4] = m[5] = 1 + wave(0.27, 0.1, 0.012) + 0.05 * up + b * 0.003;
          break;
        case 'meat':
          m[7] = clamp(-b * 0.0025, -0.03, 0.03);
          m[1] = w * 0.5;
          break;
        case 'cherry':
          m[2] = b * 0.9 + w * 0.8;
          m[0] = b * 0.5;
          break;
        case 'button':
          m[7] = this.giggleT < 0.16 ? -0.03 : 0;
          break;
        default:
          break;
      }
    }
    setBones(this.data, this.moves, o.bones);
  }
}
