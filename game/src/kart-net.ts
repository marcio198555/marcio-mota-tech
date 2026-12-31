// 5.0: a race over the net, the part without screen and without server: what a phone says about its karts (a short line of
// letters), how the others are drawn from that (a forecast along the road), what can be believed, who drives the computer
// drivers, and how the room's dice make the same grid on every phone. See team/online/DESIGN.md; tests: test/kart-net.test.ts.

import { ITEMS, SPEEDS, STEP, WIDE } from './kart';
import type { Item, Kart, Hit } from './kart';
import { spot, turn } from './kart-road';
import type { Road } from './kart-road';

export const SEATS = 8;
/** What travels and how it is read; phones with another number do not meet (raise it when the format changes). */
export const PROTO = 1;
/** So long without a word, and the computer takes the seat (s). */
export const SILENT = 3;
/** An event travels again in every packet for so long (s): a lost or late packet loses nothing. */
const REPEAT = 2.5;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

// ---- letters ----------------------------------------------------------------------------------------------------------------

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** A whole number as `n` letters. */
function put(v: number, n: number): string {
  let x = clamp(Math.round(Number.isFinite(v) ? v : 0), 0, 64 ** n - 1);
  let s = '';
  for (let i = 0; i < n; i++, x = Math.floor(x / 64)) s = ABC[x % 64] + s;
  return s;
}

/** Reads letters one field after the other. */
class Reader {
  at = 0;
  bad = false;
  constructor(private readonly s: string) {}
  get(n: number): number {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const d = ABC.indexOf(this.s[this.at++] ?? ' ');
      if (d < 0) this.bad = true;
      v = v * 64 + Math.max(0, d);
    }
    return v;
  }
  get done(): boolean {
    return this.at >= this.s.length;
  }
}

// ---- a packet ---------------------------------------------------------------------------------------------------------------

/** What is known of a kart at one moment. */
export interface Sample {
  seat: number;
  way: number;
  u: number;
  h: number;
  v: number;
  psi: number;
  steer: number;
  air: boolean;
  /** -1, 0, 1 and the charge of the slide. */
  slide: number;
  level: number;
  spin: boolean;
  bubble: boolean;
  ride: boolean;
  rain: boolean;
  rough: boolean;
  push: boolean;
  magnet: boolean;
  /** Paint over the eyes; rolled flat by a snowball. */
  splash: boolean;
  flat: boolean;
  /** Its phone goes away (screen off, another app): the computer may take over at once. */
  away: boolean;
  coins: number;
  item: Item | null;
  /** Its race is over: after so many milliseconds. */
  done: number | null;
}

export type NetEvent =
  | { k: 'use'; seat: number; t: number; item: Item; back: boolean; again: boolean; s: number; u: number; v: number; to: number }
  | { k: 'hit'; seat: number; t: number; by: number; how: Hit }
  | { k: 'saved'; seat: number; t: number };

export interface Packet {
  /** Race time of the sender (s). */
  t: number;
  karts: Sample[];
  events: (NetEvent & { n: number })[];
}

const HOW: readonly Hit[] = ['arrow', 'honey', 'ride', 'cloud', 'boomer', 'paint', 'whirl', 'snow'];

export function sampleOf(k: Kart, seat: number, away = false): Sample {
  return {
    seat, way: k.way, u: k.u, h: k.h, v: k.v, psi: k.psi, steer: k.steer, air: k.air, slide: k.slide, level: k.level,
    spin: k.spin > 0, bubble: k.bubble > 0, ride: k.ride > 0, rain: k.rain > 0, rough: k.rough, push: k.push > 0, magnet: k.magnet > 0, splash: k.splash > 0, flat: k.flat > 0,
    away, coins: k.coins, item: k.item, done: k.done === null ? null : Math.round(k.done * 1000),
  };
}

const sampleText = (q: Sample): string => {
  let f = 0;
  const bit = (v: boolean, n: number) => (f |= (v ? 1 : 0) << n);
  bit(q.air, 0);
  f |= (q.slide < 0 ? 1 : q.slide > 0 ? 2 : 0) << 1;
  f |= clamp(q.level, 0, 3) << 3;
  [q.spin, q.bubble, q.ride, q.rain, q.rough, q.push, q.magnet, q.away, q.done !== null].forEach((v, i) => bit(v, 5 + i));
  f |= clamp(q.coins, 0, 15) << 14;
  return (
    put(q.seat, 1) + put((q.way + 200) * 50, 3) + put((q.u + 40) * 50, 2) + put(q.h * 10, 1) + put(q.v * 50, 2) + put(((q.psi + 1.6) / 3.2) * 63, 1) +
    put((q.steer + 1) * 31, 1) + put(f, 3) + put(q.item ? ITEMS.indexOf(q.item) + 1 : 0, 1) + put((q.splash ? 1 : 0) + (q.flat ? 2 : 0), 1) + (q.done !== null ? put(q.done, 4) : '')
  );
};

function sampleFrom(r: Reader): Sample {
  const seat = r.get(1);
  const way = r.get(3) / 50 - 200;
  const u = r.get(2) / 50 - 40;
  const h = r.get(1) / 10;
  const v = r.get(2) / 50;
  const psi = (r.get(1) / 63) * 3.2 - 1.6;
  const steer = r.get(1) / 31 - 1;
  const f = r.get(3);
  const item = ITEMS[r.get(1) - 1] ?? null;
  const more = r.get(1);
  const bit = (n: number) => ((f >> n) & 1) === 1;
  const sl = (f >> 1) & 3;
  return {
    seat, way, u, h, v, psi, steer, air: bit(0), slide: sl === 1 ? -1 : sl === 2 ? 1 : 0, level: (f >> 3) & 3, spin: bit(5), bubble: bit(6), ride: bit(7), rain: bit(8),
    rough: bit(9), push: bit(10), magnet: bit(11), splash: (more & 1) === 1, flat: (more & 2) === 2, away: bit(12), coins: (f >> 14) & 15, item, done: bit(13) ? r.get(4) : null,
  };
}

const eventText = (e: NetEvent & { n: number }): string => {
  const head = put(e.n, 2) + put(e.seat, 1) + put((e.t + 10) * 100, 3);
  if (e.k === 'use') return 'u' + head + put(ITEMS.indexOf(e.item), 1) + put((e.back ? 1 : 0) + (e.again ? 2 : 0), 1) + put(e.s * 50, 3) + put((e.u + 40) * 50, 2) + put((e.v + 40) * 50, 2) + put(e.to + 1, 1);
  if (e.k === 'hit') return 'h' + head + put(e.by, 1) + put(HOW.indexOf(e.how), 1);
  return 's' + head;
};

function eventFrom(s: string): (NetEvent & { n: number }) | null {
  const r = new Reader(s.slice(1));
  const n = r.get(2);
  const seat = r.get(1);
  const t = r.get(3) / 100 - 10;
  let e: (NetEvent & { n: number }) | null = null;
  if (s[0] === 'u') {
    const item = ITEMS[r.get(1)];
    const how = r.get(1);
    const [at, u, v, to] = [r.get(3) / 50, r.get(2) / 50 - 40, r.get(2) / 50 - 40, r.get(1) - 1];
    if (item) e = { k: 'use', n, seat, t, item, back: (how & 1) === 1, again: (how & 2) === 2, s: at, u, v, to };
  } else if (s[0] === 'h') {
    const [by, how] = [r.get(1), HOW[r.get(1)]];
    if (how) e = { k: 'hit', n, seat, t, by, how };
  } else if (s[0] === 's') e = { k: 'saved', n, seat, t };
  return r.bad || !r.done || seat >= SEATS ? null : e;
}

export function writePacket(p: Packet): string {
  return put((p.t + 10) * 100, 3) + '.' + p.karts.map(sampleText).join('.') + p.events.map((e) => '~' + eventText(e)).join('');
}

/** What a line says; whatever is damaged in it is left out. Null: nothing of it can be read. */
export function readPacket(s: unknown): Packet | null {
  if (typeof s !== 'string' || s.length > 600) return null;
  const [body, ...events] = s.split('~');
  const [time, ...karts] = body.split('.');
  const head = new Reader(time);
  const t = head.get(3) / 100 - 10;
  if (head.bad || time.length !== 3) return null;
  const out: Packet = { t, karts: [], events: [] };
  for (const part of karts.slice(0, SEATS)) {
    const r = new Reader(part);
    const q = sampleFrom(r);
    if (!r.bad && r.done && r.at === part.length && q.seat < SEATS) out.karts.push(q);
  }
  for (const part of events.slice(0, 32)) {
    const e = eventFrom(part);
    if (e) out.events.push(e);
  }
  return out;
}

/** The events of this phone, repeated for a while. */
export class Outbox {
  private n = 0;
  private list: (NetEvent & { n: number })[] = [];
  add(e: NetEvent): void {
    this.list.push({ ...e, n: (this.n = (this.n + 1) % 4096) });
    if (this.list.length > 14) this.list.shift();
  }
  now(t: number): (NetEvent & { n: number })[] {
    this.list = this.list.filter((e) => t - e.t < REPEAT);
    return this.list;
  }
}

/** Each event of another phone once. */
export class Inbox {
  private readonly seen = new Map<string, number>();
  fresh(from: number, e: NetEvent & { n: number }): boolean {
    const key = `${from}.${e.n}`;
    const was = this.seen.get(key);
    if (was !== undefined && Math.abs(was - e.t) < 0.02) return false;
    this.seen.set(key, e.t);
    return true;
  }
}

// ---- what can be believed ---------------------------------------------------------------------------------------------------

/** Nothing on wheels is faster than this in a class (golden ride, push, best car: all together). */
export const fastest = (speed: number): number => (SPEEDS[speed] ?? SPEEDS[SPEEDS.length - 1]) * 1.85;

/**
 * Watches one kart: a place that nobody can have reached is not believed. (A phone with a changed game can still drive a
 * little too well; it cannot jump ahead or finish before the road allows.)
 */
export class Judge {
  private way = NaN;
  private t = 0;
  /** How often it has said something impossible. */
  wrong = 0;
  constructor(private readonly top: number) {}

  take(q: Sample, t: number): boolean {
    if (q.v > this.top * 1.05) return this.no();
    if (!Number.isNaN(this.way) && q.way - this.way > this.top * Math.max(0, t - this.t) + 7) return this.no();
    if (Number.isNaN(this.way) && q.way > this.top * Math.max(0, t) + 7) return this.no();
    [this.way, this.t] = [q.way, t];
    return true;
  }

  private no(): boolean {
    this.wrong++;
    return false;
  }

  /** A time that can be driven at all (ms): not faster than the fastest, and not later than now. */
  possible(ms: number, laps: number, L: number, now: number): boolean {
    return ms >= ((laps * L) / this.top) * 1000 && ms <= now * 1000 + 3000;
  }

  /** A finish time (ms) that the road allows: not faster than the fastest, and the kart has been seen near the end. */
  finish(ms: number, laps: number, L: number): boolean {
    return ms >= ((laps * L) / this.top) * 1000 && (this.way || 0) > laps * L - 40;
  }
}

// ---- the others on the road ---------------------------------------------------------------------------------------------------

/**
 * Draws a kart that another phone drives. From the last word it is forecast along the road to now; the picture moves with
 * the kart's own speed and is drawn gently to the forecast, so nothing ever jumps.
 */
export class Follower {
  last: Sample | null = null;
  /** Race time of the last word. */
  t = -99;
  /** How long the next spin lasts (what has hit it says so). */
  spinFor = 1.2;
  private readonly at = spot();

  hear(q: Sample, t: number): boolean {
    if (t <= this.t) return false;
    this.last = q;
    this.t = t;
    return true;
  }

  /** One step of the rules (1/60 s). `now`: race time of this phone. */
  step(k: Kart, road: Road, start: number, now: number): void {
    const q = this.last;
    if (k.bumpT > 0) k.bumpT = Math.max(0, k.bumpT - STEP);
    k.safe = 0;
    if (!q || now < 0) return;
    const age = clamp(now - this.t, 0, 1.2);
    // after a silence it rolls out instead of driving on for ever
    const v = q.v * (1 - clamp((age - 0.6) / 0.8, 0, 1));
    const w = road.at(k.s, this.at);
    const c = Math.max(0.35, 1 - w.k * k.u);
    const along = (q.v * Math.cos(q.psi)) / c;
    const want = q.way + along * (Math.min(age, 0.6) + clamp(age - 0.6, 0, 0.4) * 0.5);
    const side = q.u + q.v * Math.sin(q.psi) * Math.min(age, 0.25) * 0.7;
    const [way0, u0] = [k.way, k.u];
    const soft = 1 - Math.exp(-STEP * 7);
    let way = k.way + ((v * Math.cos(k.psi)) / c) * STEP;
    const off = want - way;
    // the further off, the quicker it catches up, but never in a jump; only after a long silence is it there at once
    const most = (5 + Math.abs(off) * 1.4) * STEP;
    way = Math.abs(off) > 25 ? want : way + clamp(off * soft, -most, most);
    // never a visible step backwards while it drives: it waits instead
    if (way < way0 && q.v > 3 && way0 - way < 3) way = way0;
    k.way = way;
    k.s = road.wrap(start + way);
    k.u += (v * Math.sin(k.psi) * STEP);
    k.u += (side - k.u) * soft;
    const n = road.at(k.s, this.at);
    k.u = clamp(k.u, -(n.hw + n.left - WIDE), n.hw + n.right - WIDE);
    k.v += (v - k.v) * (1 - Math.exp(-STEP * 9));
    k.psi += turn(q.psi - k.psi) * (1 - Math.exp(-STEP * 9));
    k.steer += (q.steer - k.steer) * (1 - Math.exp(-STEP * 10));
    const [ground] = road.ramp(k.s, k.u);
    const h = Math.max(ground, q.air ? q.h : ground);
    k.h += (h - k.h) * (1 - Math.exp(-STEP * 11));
    k.airT = q.air ? k.airT + STEP : 0;
    k.air = q.air;
    k.ds = (k.way - way0);
    k.du = k.u - u0;
    k.slide = q.slide;
    k.level = q.level;
    k.slideT = q.slide ? k.slideT + STEP : 0;
    k.skew += ((q.slide ? q.slide * (0.34 + 0.16 * clamp(q.steer * q.slide, 0, 1)) : 0) - k.skew) * (1 - Math.exp(-STEP * 9));
    if (q.spin) {
      if (k.spin <= 0 && !this.spun) k.spin = k.spinT = this.spinFor;
      else k.spin = Math.max(0, k.spin - STEP);
      this.spun = true;
    } else {
      this.spun = false;
      this.spinFor = 1.2;
      k.spin = 0;
    }
    k.bubble = q.bubble ? 1 : 0;
    k.ride = q.ride ? 1 : 0;
    k.rain = q.rain ? 1 : 0;
    k.magnet = q.magnet ? 1 : 0;
    k.splash = q.splash ? 1 : 0;
    k.flat = q.flat ? 1 : 0;
    k.push = q.push ? 0.2 : 0;
    k.pushK = q.push ? 1.34 : 1;
    k.rough = q.rough;
    k.coins = q.coins;
    if (q.item !== k.item) k.uses = q.item === 'turbo3' || q.item === 'arrow3' ? 3 : 1;
    k.item = q.item;
    k.lap = Math.max(k.lap, Math.floor(k.way / road.L) + 1);
  }
  private spun = false;
}

// ---- who does what ------------------------------------------------------------------------------------------------------------

/** How often a phone speaks (ms), by the number of people in the race; 0: nobody would listen. */
export const sendEvery = (people: number): number => (people <= 1 ? 0 : people === 2 ? 125 : people <= 4 ? 165 : 200);

/** Who drives the computer drivers: the first seat whose person is there (-1: nobody). */
export const hostOf = (present: readonly boolean[]): number => present.indexOf(true);

/** The room's dice: the same number gives the same on every phone. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mixed = <T>(a: readonly T[], rnd: () => number): T[] => a.map((v) => [rnd(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

/** The grid of a race: which seat starts where (index = place on the grid, value = seat). */
export const gridOf = (seed: number): number[] => mixed([0, 1, 2, 3, 4, 5, 6, 7], dice(seed ^ 0x5f3759df));

/** The computer drivers of the free seats: a toy, a car and a name's number for every seat (those of people are not used). */
export function computers(seed: number, toys: readonly string[], cars: readonly string[], names: number): { toy: string; car: string; name: number }[] {
  const rnd = dice(seed ^ 0x2545f491);
  const t = mixed(toys, rnd);
  const c = mixed(cars, rnd);
  return Array.from({ length: SEATS }, (_, i) => ({ toy: t[i % t.length], car: c[i % c.length], name: Math.floor(rnd() * names) }));
}

// ---- the code for a friend ------------------------------------------------------------------------------------------------------

/** Ten arrows (0 up, 1 right, 2 down, 3 left): the room (0-999) and a secret of ten bits. */
export function friendCode(room: number, secret: number): string {
  let v = (room % 1000) * 1024 + (secret % 1024);
  let s = '';
  for (let i = 0; i < 10; i++, v = Math.floor(v / 4)) s = String(v % 4) + s;
  return s;
}

/** The room of a code; -1: this is no code. */
export function roomOfCode(code: string): number {
  if (!/^[0-3]{10}$/.test(code)) return -1;
  const room = Math.floor(parseInt(code, 4) / 1024);
  return room < 1000 ? room : -1;
}
