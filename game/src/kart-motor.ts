// 5.0: what goes on sounding while one drives: the engine of every car with a voice of its own (a small one that buzzes, one that
// screams, a duck that putters, a rocket), the wheels on whatever lies under them, a slide, the wind, a neighbour, the stands.
// The sounds lie in the set « wheels » (soundbank.ts); without it kart-sound.ts makes simpler ones.

import type { SoundBank, SoundLoop } from './soundbank';

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

interface Motor {
  /** Turns a second of its two recordings: slow, and with the foot down. */
  f: readonly [number, number];
  /** Turns a second when it idles, and at the top. */
  turn: readonly [number, number];
  gears: number;
  vol: number;
  horn: string;
}

const MOTORS: Readonly<Record<string, Motor>> = {
  kart: { f: [92, 128], turn: [58, 205], gears: 4, vol: 0.5, horn: 'hornquick' },
  formula: { f: [150, 236], turn: [92, 400], gears: 7, vol: 0.42, horn: 'hornquick' },
  gt: { f: [68, 96], turn: [42, 158], gears: 5, vol: 0.6, horn: 'hornbrass' },
  duck: { f: [27, 40], turn: [16, 50], gears: 1, vol: 0.6, horn: 'hornduck' },
  buggy: { f: [58, 84], turn: [34, 130], gears: 4, vol: 0.52, horn: 'horntoot' },
  retro: { f: [34, 52], turn: [21, 78], gears: 3, vol: 0.58, horn: 'horntoot' },
  shark: { f: [74, 112], turn: [46, 178], gears: 1, vol: 0.55, horn: 'horndeep' },
  monster: { f: [30, 46], turn: [19, 70], gears: 3, vol: 0.66, horn: 'horndeep' },
  rocketcar: { f: [48, 70], turn: [38, 96], gears: 1, vol: 0.55, horn: 'hornzip' },
  golden: { f: [110, 165], turn: [70, 250], gears: 1, vol: 0.5, horn: 'hornzip' },
};

/** Under the wheels: on the road, beside it. */
const GROUND: Readonly<Record<string, readonly [string, string]>> = {
  beach: ['hum', 'sand'],
  mill: ['hum', 'grass'],
  snow: ['snow', 'snow'],
  city: ['hum', 'stone'],
  canyon: ['gravel', 'gravel'],
  sweet: ['hum', 'snow'],
  jungle: ['gravel', 'grass'],
  space: ['metal', 'metal'],
  manor: ['stone', 'grass'],
  castle: ['stone', 'gravel'],
  reef: ['sand', 'sand'],
  clouds: ['hum', 'snow'],
};
const HARD = ['hum', 'stone', 'wood', 'metal'];

export interface Ride {
  v: number;
  slide: number;
  push: boolean;
  air: boolean;
  ready: number;
  near: number;
  side: number;
  rough: boolean;
  /** What the road is made of there: 1 wood, -1 ice, -3 glass and light, 0 the usual one of its land. */
  kind?: number;
  /** The car that is near. */
  who?: string;
}

export class KartMotor {
  private car = 'kart';
  private course = 'beach';
  private low: SoundLoop | null = null;
  private high: SoundLoop | null = null;
  private beside: SoundLoop | null = null;
  private besideOf = '';
  private wheels: SoundLoop | null = null;
  private wheelsOf = '';
  private skid: SoundLoop | null = null;
  private skidOf = '';
  private wind: SoundLoop | null = null;
  private folk: SoundLoop | null = null;
  private rev = 0;
  private gear = 0;
  private lift = 0;

  constructor(
    private readonly bank: SoundBank,
    private readonly clock: () => number,
  ) {}

  get horn(): string {
    return this.hornOf(this.car);
  }

  hornOf(car: string): string {
    return (MOTORS[car] ?? MOTORS.kart).horn;
  }

  ride(car: string, course: string): void {
    if (car !== this.car) {
      this.low?.stop();
      this.high?.stop();
      this.low = this.high = null;
    }
    this.car = MOTORS[car] ? car : 'kart';
    this.course = course;
    this.rev = 0;
    this.gear = 0;
  }

  stop(): void {
    for (const l of [this.low, this.high, this.beside, this.wheels, this.skid, this.wind, this.folk]) l?.stop();
    this.low = this.high = this.beside = this.wheels = this.skid = this.wind = this.folk = null;
    this.besideOf = this.wheelsOf = this.skidOf = '';
  }

  /** The stands. False: its sounds are not there. */
  crowd(loud: number, side: number): boolean {
    this.folk ??= loud > 0.02 ? this.bank.loop('wheels', 'crowd', true) : null;
    const f = this.folk;
    if (!f) return loud <= 0.02;
    const now = this.clock();
    f.gain.setTargetAtTime(0.75 * loud * loud, now, 0.25);
    f.cut.setTargetAtTime(700 + 9000 * loud * loud, now, 0.2);
    f.pan?.setTargetAtTime(clamp(side, -0.7, 0.7), now, 0.2);
    return true;
  }

  /** Every picture. False: its sounds are not there. */
  drive(o: Ride): boolean {
    const m = MOTORS[this.car];
    this.low ??= this.bank.loop('wheels', `e-${this.car}-lo`);
    this.high ??= this.bank.loop('wheels', `e-${this.car}-hi`);
    const { low, high } = this;
    if (!low || !high) return false;
    const now = this.clock();
    // gears: the pitch climbs, falls at the change, climbs again; the first one is long
    const n = m.gears;
    const from = (g: number) => (g <= 0 ? 0 : (g + 0.35) / (n + 0.35));
    while (this.gear < n - 1 && o.v > from(this.gear + 1)) {
      this.gear++;
      this.lift = 1;
    }
    while (this.gear > 0 && o.v < from(this.gear) - 0.05) this.gear--;
    const part = clamp((o.v - from(this.gear)) / (from(this.gear + 1) - from(this.gear)), 0, 1.15);
    const base = n > 1 ? 0.3 + (0.22 * this.gear) / n : 0.12;
    let want = o.ready > 0 ? 0.08 + 0.75 * o.ready : this.gear === 0 && n > 1 ? 0.06 + 0.86 * part : base + (0.92 - base) * part;
    if (o.push) want += 0.16;
    if (o.air) want += 0.14;
    this.rev += (want - this.rev) * (want > this.rev ? 0.16 : 0.24);
    this.lift *= 0.8;
    const turn = m.turn[0] * (m.turn[1] / m.turn[0]) ** clamp(this.rev, 0, 1.2);
    const open = clamp((this.rev - 0.25) / 0.5, 0, 1);
    const loud = m.vol * (0.5 + 0.38 * Math.min(1, this.rev) + (o.push ? 0.14 : 0)) * (1 - 0.45 * this.lift);
    low.rate.setTargetAtTime(turn / m.f[0], now, 0.025);
    high.rate.setTargetAtTime(turn / m.f[1], now, 0.025);
    low.gain.setTargetAtTime(loud * Math.cos((open * Math.PI) / 2), now, 0.05);
    high.gain.setTargetAtTime(loud * Math.sin((open * Math.PI) / 2), now, 0.05);
    const cut = 1500 + 7000 * Math.min(1, this.rev) + (o.push ? 3000 : 0);
    low.cut.setTargetAtTime(cut, now, 0.05);
    high.cut.setTargetAtTime(cut, now, 0.05);
    this.other(o, now);
    this.ground(o, now);
    return true;
  }

  private other(o: Ride, now: number): void {
    const who = o.who && MOTORS[o.who] ? o.who : 'kart';
    if (who !== this.besideOf && (!this.beside || o.near < 0.15)) {
      this.beside?.stop();
      this.beside = null;
      this.besideOf = who;
    }
    this.beside ??= this.bank.loop('wheels', `e-${this.besideOf}-hi`, true);
    const b = this.beside;
    if (!b) return;
    const m = MOTORS[this.besideOf];
    const turn = m.turn[0] * (m.turn[1] / m.turn[0]) ** (0.35 + 0.4 * o.v);
    b.rate.setTargetAtTime((turn / m.f[1]) * (1 + 0.05 * o.side), now, 0.08);
    b.gain.setTargetAtTime(0.4 * m.vol * o.near * o.near, now, 0.08);
    b.cut.setTargetAtTime(700 + 5000 * o.near, now, 0.08);
    b.pan?.setTargetAtTime(clamp(o.side, -0.8, 0.8), now, 0.08);
  }

  private ground(o: Ride, now: number): void {
    const [road, side] = GROUND[this.course] ?? GROUND.mill;
    const k = o.kind ?? 0;
    const on = o.rough ? side : k > 0.5 ? 'wood' : k < -2 ? 'metal' : k < -0.5 ? 'ice' : road;
    if (on !== this.wheelsOf) {
      this.wheels?.stop();
      this.wheels = null;
      this.wheelsOf = on;
    }
    this.wheels ??= this.bank.loop('wheels', on);
    if (this.wheels) {
      this.wheels.rate.setTargetAtTime(0.55 + 0.75 * o.v, now, 0.08);
      this.wheels.gain.setTargetAtTime(o.air ? 0 : (o.rough ? 0.6 : on === 'wood' ? 0.45 : on === 'hum' ? 0.16 : 0.24) * Math.min(1, o.v * 1.5), now, 0.06);
    }
    const skid = HARD.indexOf(on) >= 0 ? 'squeal' : 'scrub';
    if (skid !== this.skidOf) {
      this.skid?.stop();
      this.skid = null;
      this.skidOf = skid;
    }
    this.skid ??= this.bank.loop('wheels', skid);
    if (this.skid) {
      this.skid.rate.setTargetAtTime(0.82 + 0.28 * o.v + 0.1 * o.slide, now, 0.08);
      this.skid.gain.setTargetAtTime(o.air ? 0 : (skid === 'squeal' ? 0.24 : 0.5) * o.slide, now, 0.05);
    }
    this.wind ??= this.bank.loop('wheels', 'wind');
    if (this.wind) {
      this.wind.rate.setTargetAtTime(0.7 + 0.6 * o.v + (o.air ? 0.15 : 0), now, 0.15);
      this.wind.gain.setTargetAtTime(0.22 * o.v * o.v + (o.push ? 0.16 : 0) + (o.air ? 0.1 : 0), now, 0.12);
    }
  }
}
