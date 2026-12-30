// 5.0: the race of the arrows: four toys in clay karts, three laps around the island. Every few metres three big arrows
// stand across the road. The one that points up gives a push, and every further one makes the kart faster; the one that
// points down holds it back, those that point aside shove it there. Rules only, no page: a robot can drive in a test.

import { RNG, hash32 } from './rng';
import { ROADS, WIDE } from './track';

export const LAPS = 3;
export const COURSES = 20;
/** Middle of the lanes beside the middle one, and how far aside a kart may go. */
export const LANE = 1.12;
const EDGE = WIDE - 0.4;
/** Between two rows of arrows. */
const ROW = 9.4;
/** So many good arrows one after the other, and a golden arrow comes and carries the kart; for so many seconds. */
export const RIDE = 5;
export const RIDE_FOR = 2.3;
/** An arrow that was hit is back after so many seconds. */
const BACK = 1.6;

/** 0 up, 1 right, 2 down, 3 left (a quarter turn each). */
export type Points = 0 | 1 | 2 | 3;

export interface Sign {
  row: number;
  /** Way on the lap, and how far aside. */
  s: number;
  u: number;
  points: Points;
  /** Seconds since somebody hit it (99: it stands). */
  hit: number;
  /** It turns by a quarter every so many seconds (0: never); its clock. */
  turns: number;
  t: number;
  /** The angle in which it is shown (quarter turns; it follows `points`). */
  shown: number;
}

export interface Racer {
  key: string;
  /** Way since the start (below 0: before the line), how far aside, speed. */
  s: number;
  u: number;
  v: number;
  /** Speed to the side. */
  du: number;
  /** Good arrows one after the other. */
  chain: number;
  /** Seconds that are left of the ride on the golden arrow. */
  ride: number;
  /** Seconds of push and of brake that are left. */
  push: number;
  brake: number;
  /** Where it is shoved, and how long still. */
  shove: number;
  shoved: number;
  /** Height over the road while it hops. */
  y: number;
  vy: number;
  /** Seconds at which it was through (0: not yet). */
  done: number;
  /** For toys that drive by themselves. */
  base: number;
  skill: number;
  lane: number;
  seen: number;
  /** Its clay leans into what it does: roll, nod. */
  roll: number;
  nod: number;
}

export type RaceEvent = { what: 'arrow'; who: number; sign: Sign; points: Points } | { what: 'lap'; who: number; lap: number } | { what: 'done'; who: number; rank: number } | { what: 'bump'; a: number; b: number } | { what: 'hop' | 'land' | 'ride' | 'off'; who: number };

export interface Course {
  n: number;
  /** Which road, and whether it is driven the other way round. */
  road: number;
  back: boolean;
  /** By night, with the light of the lighthouse. */
  night: boolean;
  /** Speed of everybody, skill and pace of the rivals. */
  base: number;
  skill: number;
  pace: number;
  /** Share of the rows whose arrows turn, and how fast. */
  turning: number;
  secs: number;
  /** All arrows have the same colour (else the good ones are green). */
  plain: boolean;
}

export const course = (n: number): Course => ({
  n,
  road: (n - 1) % ROADS.length,
  back: Math.floor((n - 1) / ROADS.length) % 2 === 1,
  night: Math.floor((n - 1) / ROADS.length) % 3 === 2,
  base: 7.2 + 0.07 * Math.min(20, n),
  skill: Math.min(0.95, 0.4 + 0.034 * n),
  pace: 0.93 + 0.0135 * Math.min(20, n),
  turning: n < 4 ? 0 : Math.min(0.55, 0.12 + 0.03 * n),
  secs: Math.max(0.75, 1.3 - 0.03 * n),
  plain: n >= 6,
});

export class Race {
  readonly signs: Sign[] = [];
  readonly racers: Racer[] = [];
  readonly rows: number;
  state: 'count' | 'race' | 'over' = 'count';
  /** Seconds since the start signal. */
  time = 0;
  /** Where the player wants to be (aside). */
  aim = 0;
  on: (e: RaceEvent) => void = () => {};
  private readonly rng: RNG;

  constructor(
    readonly c: Course,
    /** Length of a lap. */
    readonly long: number,
    keys: readonly string[],
    seed: number,
  ) {
    this.rng = new RNG(hash32(seed, c.n, 0x7ace));
    this.rows = Math.floor((long - 13) / ROW);
    for (let r = 0; r < this.rows; r++) {
      const turns = this.rng.chance(c.turning) ? c.secs : 0;
      const way = this.roll(turns > 0);
      for (let k = 0; k < 3; k++) this.signs.push({ row: r, s: 13 + r * ROW, u: (k - 1) * LANE, points: way[k], hit: 99, turns, t: 0, shown: way[k] });
    }
    keys.forEach((key, i) => {
      const front = i % 2 ? 1 : -1;
      const rival = i > 0;
      // the player starts behind the others: there is somebody to overtake
      const place = rival ? 3 - i : 3;
      this.racers.push({ key, s: -1.5 - place * 1.25, u: rival ? front * 0.75 : place % 2 ? 0.75 : -0.75, v: 0, du: 0, chain: 0, ride: 0, push: 0, brake: 0, shove: 0, shoved: 0, y: 0, vy: 0, done: 0, base: rival ? c.base * (c.pace + 0.022 * (i - 2)) : c.base, skill: rival ? Math.min(0.96, c.skill + 0.06 * (i - 2)) : 1, lane: 0, seen: -1, roll: 0, nod: 0 });
    });
    this.aim = this.racers[0].u;
  }

  /** Three directions: always one that is good, sometimes two; never the same picture everywhere. */
  private roll(turning: boolean): Points[] {
    const r = this.rng;
    if (turning) {
      const a = r.int(4) as Points;
      return [a, ((a + 1 + r.int(2)) % 4) as Points, ((a + 3) % 4) as Points];
    }
    const good = r.chance(0.24) ? 2 : 1;
    const way: Points[] = [0, 0, 0];
    for (let k = good; k < 3; k++) way[k] = r.chance(0.55) ? 2 : r.chance(0.5) ? 1 : 3;
    return r.shuffle(way);
  }

  go(): void {
    if (this.state !== 'count') return;
    this.state = 'race';
    for (const r of this.racers) r.v = 3;
  }

  /** The kart of the player hops. */
  hop(who = 0): void {
    const r = this.racers[who];
    if (r.y > 0 || r.ride > 0 || this.state === 'count') return;
    r.vy = 5.6;
    r.y = 0.001;
    this.on({ what: 'hop', who });
  }

  lapOf(r: Racer): number {
    return Math.max(1, Math.min(LAPS, Math.floor(r.s / this.long) + 1));
  }

  /** 1 = first. */
  rankOf(who: number): number {
    const me = this.racers[who];
    let n = 1;
    this.racers.forEach((r, i) => {
      if (i === who) return;
      if (me.done ? r.done > 0 && r.done < me.done : r.done > 0 || r.s > me.s) n++;
    });
    return n;
  }

  step(dt: number): void {
    if (this.state !== 'count') this.time += dt;
    for (const g of this.signs) {
      g.hit += dt;
      if (g.turns) {
        g.t += dt;
        if (g.t >= g.turns) {
          g.t -= g.turns;
          g.points = ((g.points + 1) % 4) as Points;
        }
      }
      let d = (g.points - g.shown) % 4;
      if (d < -0.01) d += 4;
      g.shown += d * Math.min(1, dt * 14);
    }
    if (this.state === 'count') return;
    this.racers.forEach((r, i) => this.drive(r, i, dt));
    this.jostle(dt);
  }

  private drive(r: Racer, i: number, dt: number): void {
    const me = this.racers[0];
    if (i > 0 || r.done) this.think(r, dt);
    // speed
    r.push = Math.max(0, r.push - dt);
    r.brake = Math.max(0, r.brake - dt);
    if (r.ride > 0) {
      r.ride -= dt;
      if (r.ride <= 0) {
        r.ride = 0;
        r.push = 0.8;
        this.on({ what: 'off', who: i });
      }
    }
    let want = r.base * (1 + 0.075 * Math.min(6, r.chain)) + (r.ride > 0 ? 6.2 : r.push > 0 ? 3.4 : 0);
    if (i > 0 && !me.done) {
      // nobody runs away for good, nobody is lost
      const gap = r.s - me.s;
      want *= gap > 7 ? Math.max(0.88, 1 - (gap - 7) * 0.012) : gap < -6 ? Math.min(1.26, 1 + (-gap - 6) * 0.013) : 1;
    }
    if (r.brake > 0) want *= 0.5;
    if (r.done) want = Math.min(want, i ? 5 : 3.4);
    const was = r.v;
    r.v += Math.max(-26 * dt, Math.min((r.ride > 0 ? 30 : r.push > 0 ? 22 : 9) * dt, want - r.v));
    // aside
    const aim = Math.max(-EDGE, Math.min(EDGE, i === 0 && !r.done ? this.aim : r.lane));
    let du = Math.max(-1, Math.min(1, (aim - r.u) * 3.2)) * (i === 0 ? 6.2 : 3.4);
    if (r.shoved > 0) {
      r.shoved -= dt;
      du = r.shove * 5.2;
      if (i === 0) this.aim = r.u + r.shove * 0.1;
      else r.lane = r.u;
    }
    r.du += (du - r.du) * Math.min(1, dt * 14);
    r.u = Math.max(-EDGE, Math.min(EDGE, r.u + r.du * dt));
    // over the road
    if (r.y > 0 || r.vy > 0) {
      r.vy -= 17 * dt;
      r.y += r.vy * dt;
      if (r.y <= 0) {
        r.y = r.vy = 0;
        this.on({ what: 'land', who: i });
      }
    }
    r.roll += (Math.max(-0.3, Math.min(0.3, -r.du * 0.05)) - r.roll) * Math.min(1, dt * 9);
    r.nod += (Math.max(-0.16, Math.min(0.2, ((was - r.v) / Math.max(dt, 1e-4)) * 0.006)) - r.nod) * Math.min(1, dt * 7);
    const before = r.s;
    r.s += r.v * dt;
    this.meet(r, i, before);
    const lap = Math.floor(r.s / this.long);
    if (before >= 0 && lap > Math.floor(before / this.long)) {
      if (lap >= LAPS && !r.done) {
        r.done = this.time;
        const rank = this.racers.filter((o) => o.done > 0).length;
        this.on({ what: 'done', who: i, rank });
        if (i === 0) this.state = 'over';
      } else if (lap < LAPS) this.on({ what: 'lap', who: i, lap: lap + 1 });
    }
  }

  /** Arrows on the way of this moment. */
  private meet(r: Racer, i: number, before: number): void {
    const L = this.long;
    const [a, b] = [before % L, r.s % L];
    if (before < 0) return;
    for (const g of this.signs) {
      const through = a <= b ? g.s > a && g.s <= b : g.s > a || g.s <= b;
      if (!through) continue;
      if (g.hit > BACK && Math.abs(g.u - r.u) < (r.ride > 0 ? 1.0 : 0.62) && r.y < 0.5) {
        if (r.ride > 0) g.hit = 0; // nothing stops the golden arrow
        else this.take(r, i, g);
      }
      // behind the player the row gets new arrows
      if (i === 0 && g.u > 0) {
        const row = this.signs.filter((o) => o.row === g.row);
        const way = this.roll(row[0].turns > 0);
        row.forEach((o, k) => this.later.push({ g: o, p: way[k], at: this.time + 1.4 }));
      }
    }
    if (i === 0 && this.later.length)
      this.later = this.later.filter((o) => {
        if (this.time < o.at) return true;
        o.g.points = o.p;
        return false;
      });
  }
  private later: { g: Sign; p: Points; at: number }[] = [];

  private take(r: Racer, i: number, g: Sign): void {
    g.hit = 0;
    if (r.done) return;
    const p = g.points;
    if (p === 0) {
      r.chain++;
      r.push = 0.75 + 0.05 * Math.min(6, r.chain);
      r.brake = 0;
      if (i === 0 && r.chain % RIDE === 0) {
        r.ride = RIDE_FOR;
        r.shoved = 0;
        this.on({ what: 'arrow', who: i, sign: g, points: p });
        this.on({ what: 'ride', who: i });
        return;
      }
    } else if (p === 2) {
      r.chain = 0;
      r.push = 0;
      r.brake = 0.55;
    } else {
      r.shove = p === 1 ? 1 : -1;
      r.shoved = 0.2;
    }
    this.on({ what: 'arrow', who: i, sign: g, points: p });
  }

  /** A toy that drives by itself looks for the good arrow of the next row. */
  private think(r: Racer, dt: number): void {
    const at = ((r.s % this.long) + this.long) % this.long;
    let next: Sign | null = null;
    for (const g of this.signs) if (g.s > at + 0.3 && (!next || g.s < next.s)) next = g;
    if (!next || next.s - at > 8.5) return;
    if (r.seen !== next.row) {
      r.seen = next.row;
      const row = this.signs.filter((g) => g.row === (next as Sign).row);
      const good = row.filter((g) => g.points === 0 && g.hit > BACK);
      const pick = good.length && this.rng.chance(r.skill) ? this.rng.pick(good) : this.rng.pick(row);
      r.lane = pick.u + (this.rng.next() - 0.5) * 0.3;
    }
    void dt;
  }

  /** Karts do not drive through each other. */
  private jostle(dt: number): void {
    const R = this.racers;
    for (let a = 0; a < R.length; a++)
      for (let b = a + 1; b < R.length; b++) {
        const [p, q] = [R[a], R[b]];
        const [ds, du] = [q.s - p.s, q.u - p.u];
        if (Math.abs(ds) > 1.05 || Math.abs(du) > 0.78 || Math.abs(p.y - q.y) > 0.5) continue;
        const side = du >= 0 ? 1 : -1;
        const w = (0.78 - Math.abs(du)) * 7 * dt;
        const share = p.ride > 0 ? 0 : a === 0 ? 0.35 : 0.5; // the player keeps his line
        p.u = Math.max(-EDGE, Math.min(EDGE, p.u - side * w * share));
        q.u = Math.max(-EDGE, Math.min(EDGE, q.u + side * w * (1 - share)));
        const [back, front] = ds > 0 ? [p, q] : [q, p];
        if (Math.abs(du) < 0.5 && back.v > front.v && a > 0) back.v = Math.max(front.v, back.v - 14 * dt);
        if (Math.abs(p.du - q.du) > 2.4 || Math.abs(p.v - q.v) > 2.5) this.on({ what: 'bump', a, b });
      }
  }
}

/** The last one gets none, and the next course stays closed. */
export const raceStars = (rank: number): number => Math.max(0, 4 - rank);
