// 5.0: the race on the screen: the clay road on its poles, the big arrows, the karts with their drivers, shadows, sparks.
// What happens there is worked out in race.ts, the line of the road in track.ts; the island draws what is listed here.

import { Crawler, ROOM } from './crawl';
import { thing } from './island3d';
import type { Island3D, Thing } from './island3d';
import type { Drawn } from './land3d';
import type { Race, Racer } from './race';
import { lin } from './toy3d';
import { TRACK_ROOM, WIDE } from './track';
import type { Spot, Track } from './track';

/** Half height of a kart, of its driver, and how high his feet are over the road. */
export const KART = 0.52;
export const DRIVER = 0.4;
export const SEAT = 0.13;
/** Half of the height of an arrow, and of its middle over the road. */
const SIGN = 0.47;
const HIGH = 0.68;
/** The golden arrow: one of its cells in units of the world, its length in cells, how high it carries a kart. */
const GOLD = 2.1;
const GOLD_LONG = 1.5;
const CARRY = 0.42;
/** They have wheels or wings of their own and need no kart. */
export const OWN = /^(car|bus|tractor|train|ufo|plane|rocket|ship|sailboat)$/;

/** Where a kart is: place on the road, turn, tilt. */
export interface Placed {
  x: number;
  y: number;
  z: number;
  yaw: number;
  roll: number;
  nod: number;
  /** Rise of the road to x and to z. */
  slope: [number, number];
}

export const placed = (track: Track, r: Racer): Placed => {
  const q = track.at(r.s);
  const e = track.at(r.s + 0.4);
  // it looks where it goes: along the road, and a little to the side it steers to
  const side = Math.max(-0.5, Math.min(0.5, r.du / Math.max(4, r.v)));
  const h = Math.hypot(q.t[0], q.t[2]) || 1;
  const x = e.t[0] + q.s[0] * side;
  const z = e.t[2] + q.s[2] * side;
  return {
    x: q.x + q.s[0] * r.u,
    y: q.y + q.s[1] * r.u + 0.03,
    z: q.z + q.s[2] * r.u,
    yaw: Math.atan2(x, z),
    roll: Math.atan(-q.s[1] / (Math.hypot(q.s[0], q.s[2]) || 1)) - r.roll,
    nod: Math.atan(-q.t[1] / h) + r.nod,
    slope: [-q.u[0] / q.u[1], -q.u[2] / q.u[1]],
  };
};

export class RaceShow {
  private road!: Thing;
  private line!: Thing;
  private readonly arch: Thing;
  private readonly piles: Thing[] = [];
  private readonly under: number[] = [];
  private readonly signs: Thing[] = [];
  private readonly spots: Spot[] = [];
  readonly karts: { kart: Thing | null; driver: Thing | null; at: Placed }[] = [];
  /** Boards at the bends, balloons: they never move. */
  private readonly deco: Thing[] = [];
  /** Little balconies beside the start, and who stands on them. */
  private readonly stands: { floor: Thing; fan: Thing | null; s: number; y: number }[] = [];
  private own: Drawn[] = [];
  /** The golden arrow under the first kart: how far it has come up (0 to 1), and where the kart was. */
  private gold!: { body: Crawler; mesh: Drawn; thing: Thing };
  up = 0;
  private trace: [number, number][] = [];

  constructor(
    private readonly track: Track,
    private readonly land: Island3D,
    sea: number,
  ) {
    this.renew();
    const a = track.at(1.4);
    this.arch = thing('arch', (WIDE + 0.62) / 0.92, { x: a.x, z: a.z, yaw: Math.atan2(a.t[0], a.t[2]), reach: 1.6 });
    this.arch.y = a.y - 0.3 + this.arch.size;
    // poles under both sides, and the dark strip on the water
    const n = Math.round(track.long / 5.2);
    for (let i = 0; i < n; i++) {
      const q = track.at((i + 0.5) * (track.long / n));
      for (const k of [-1, 1]) {
        const [x, y, z] = [q.x + q.s[0] * k * 1.25, q.y + q.s[1] * k * 1.25 - 0.42, q.z + q.s[2] * k * 1.25];
        if (this.below(x, y, z)) continue;
        const size = Math.max(0.75, (y - sea + 1.1) / 2);
        this.piles.push(thing('pile', size, { x, y: y - size, z, reach: 1.1 }));
      }
    }
    // boards on the outer kerb of every bend
    for (let w = 4; w < track.long - 4; w += 2.6) {
      const [p, q, r] = [track.at(w - 2), track.at(w), track.at(w + 2)];
      const turn = p.t[0] * r.t[2] - p.t[2] * r.t[0]; // above 0: to the right
      if (Math.abs(turn) < 0.52) continue;
      const k = turn > 0 ? -(WIDE + 0.13) : WIDE + 0.13;
      const yaw = Math.atan2(-q.t[0], -q.t[2]) + (turn > 0 ? 0.42 : -0.42);
      const b = thing(turn > 0 ? 'bend' : 'bend2', 0.44, { x: q.x + q.s[0] * k, z: q.z + q.s[2] * k, yaw, reach: 1.6 });
      b.y = q.y + q.s[1] * k + 0.1 + b.size;
      this.deco.push(b);
    }
    // balloons at the gate and along the road
    for (const [w, k] of [[1.4, -1], [1.4, 1], ...Array.from({ length: Math.floor(track.long / 24) }, (_, i) => [14 + i * 24, i % 2 ? 1 : -1])]) {
      const q = track.at(w);
      const gate = w === 1.4;
      const u = k * (WIDE + (gate ? 0.62 : 0.3));
      const b = thing('balloons', gate ? 0.75 : 0.62, { x: q.x + q.s[0] * u, z: q.z + q.s[2] * u, yaw: w, reach: 1.6 });
      b.y = q.y + q.s[1] * u + (gate ? 4.25 : 0.62);
      this.deco.push(b);
    }
    for (let i = 0; i < 12; i++) {
      const w = 3.4 + Math.floor(i / 2) * 1.06 - 6.4;
      const q = track.at(w);
      const k = (i % 2 ? 1 : -1) * (WIDE + 0.98);
      const floor = thing('dock', 0.52, { x: q.x + q.s[0] * k, y: q.y + q.s[1] * k * 0.4 + 0.12, z: q.z + q.s[2] * k, yaw: Math.atan2(q.t[0], q.t[2]), reach: 1.7 });
      this.stands.push({ floor, fan: null, s: w, y: floor.y });
    }
    const m = 46;
    for (let i = 0; i < m; i++) {
      const q = track.at((i / m) * track.long);
      const l = (track.long / m) * 0.95;
      const h = Math.hypot(q.s[0], q.s[2]);
      this.under.push(q.x + 0.35, sea + 0.02, q.z - 0.2, 0.42 / (1 + 0.3 * (q.y - sea)), q.t[0] * l, q.t[2] * l, (q.s[0] / h) * 2.5, (q.s[2] / h) * 2.5, 0, 0);
    }
  }

  /** Does another part of the road lie under this place? */
  private below(x: number, y: number, z: number): boolean {
    for (let w = 0; w < this.track.long; w += 0.8) {
      const q = this.track.at(w);
      if (q.y < y - 1.5 && Math.hypot(q.x - x, q.z - z) < WIDE + 0.6) return true;
    }
    return false;
  }

  /** A new race on the same road. `fans`: who looks on. */
  take(race: Race, own: string, fans: readonly string[]): void {
    this.up = 0;
    this.trace = [];
    this.stands.forEach((q, i) => {
      const k = fans[i % Math.max(1, fans.length)];
      const [cx, cz] = [this.track.at(q.s).x, this.track.at(q.s).z];
      q.fan = k ? thing(k, 0.4, { x: q.floor.x, z: q.floor.z, yaw: Math.atan2(cx - q.floor.x, cz - q.floor.z), reach: 1.5 }) : null;
    });
    this.signs.length = this.spots.length = 0;
    for (const g of race.signs) {
      const q = this.track.at(g.s);
      this.spots.push(q);
      this.signs.push(thing('way0', SIGN, { x: q.x + q.s[0] * g.u + q.u[0] * HIGH, z: q.z + q.s[2] * g.u + q.u[2] * HIGH, yaw: Math.atan2(-q.t[0], -q.t[2]), reach: 2.4 }));
    }
    this.karts.length = 0;
    race.racers.forEach((r, i) => {
      const free = OWN.test(r.key);
      this.karts.push({
        kart: free ? null : thing('kart' + i, KART, { reach: 1.5 }),
        driver: r.key === own ? null : thing(r.key, free ? DRIVER * 1.35 : DRIVER, { reach: 1.5 }),
        at: placed(this.track, r),
      });
    });
  }

  /** The chip has come back: the road again. */
  renew(): void {
    const { track, land } = this;
    const put = (m: { points: { data: ArrayBuffer }; index: Uint16Array }): Drawn => {
      const d = land.own(m.points.data, m.index, TRACK_ROOM.lo, TRACK_ROOM.size);
      this.own.push(d);
      return d;
    };
    this.own = [];
    // it lies along the road, under the kart, and follows where the kart has been
    const line = {
      at: (w: number, out: Float32Array) => {
        const q = track.at(w * GOLD);
        const u = this.aside(w * GOLD);
        const h = 0.3 * this.up + 0.02;
        for (let k = 0; k < 3; k++) {
          const c = k === 0 ? q.x : k === 1 ? q.y : q.z;
          out[k] = (c + q.s[k] * u + q.u[k] * h) / GOLD;
          out[3 + k] = q.t[k];
          out[6 + k] = q.u[k];
        }
      },
    };
    const body = new Crawler(line, GOLD_LONG, lin('#FFC21A'), 0.35);
    this.gold = { body, mesh: land.own(body.points.data, body.index, ROOM.lo, ROOM.size), thing: null as unknown as Thing };
    this.gold.thing = thing(this.gold.mesh, GOLD, { reach: 14, lit: 0.72 });
    this.own.push(this.gold.mesh);
    this.road = thing(put(track.mesh()), 1, { reach: 24 });
    this.line = thing(put(track.start(0)), 1, { reach: 24 });
  }

  /** How far aside the first kart was at the way `w`. */
  private aside(w: number): number {
    const T = this.trace;
    if (!T.length) return 0;
    let i = T.length - 1;
    while (i > 0 && T[i][0] > w) i--;
    const [a, b] = [T[i], T[Math.min(T.length - 1, i + 1)]];
    const k = b[0] > a[0] ? Math.max(0, Math.min(1, (w - a[0]) / (b[0] - a[0]))) : 0;
    return a[1] + (b[1] - a[1]) * k;
  }

  /** Lists everything for the next picture. `now`: seconds, `dt`: since the last one. */
  list(race: Race, now: number, dt: number, still: boolean): void {
    const { land, track } = this;
    const T = land.things;
    T.push(this.road, this.line, this.arch, ...this.piles, ...this.deco);
    // who looks on hops when a kart comes by, and all the time at the end
    const me = race.racers[0];
    const L = track.long;
    this.stands.forEach((q, i) => {
      T.push(q.floor);
      if (!q.fan) return;
      const near = race.racers.some((r) => Math.abs((((r.s - q.s) % L) + L * 1.5) % L - L / 2) < 7);
      const glad = race.state === 'over' || (race.state === 'race' && near) ? 1 : 0.25;
      const hop = still ? 0 : Math.abs(Math.sin(now * (5.2 + (i % 3) * 0.7) + i * 1.9)) * 0.34 * glad;
      q.fan.y = q.y + q.fan.size + hop;
      q.fan.squash = 1 - 0.14 * Math.max(0, 1 - hop / 0.08) * glad;
      T.push(q.fan);
      land.shades.push(q.floor.x, q.y + 0.012, q.floor.z, 0.55 / (1 + hop), 0.38, 0, 0, 0.38, 0, 0);
    });
    // the golden arrow
    this.trace.push([me.s, me.u]);
    while (this.trace.length > 2 && this.trace[1][0] < me.s - 6) this.trace.shift();
    this.up += ((me.ride > 0 ? 1 : 0) - this.up) * (1 - Math.exp(-dt * (me.ride > 0 ? 11 : 7)));
    if (this.up > 0.03) {
      const g = this.gold;
      g.body.lay((me.s - GOLD_LONG * GOLD * 0.3) / GOLD);
      land.moved(g.mesh, g.body.points.data);
      const p = this.karts[0].at;
      // it grows out of the road at the kart
      const k = Math.min(1, this.up * 1.25);
      Object.assign(g.thing, { size: GOLD * k, x: p.x * (1 - k), y: p.y * (1 - k), z: p.z * (1 - k) });
      T.push(g.thing);
    }
    for (let i = 0; i < this.under.length; i++) land.shades.push(this.under[i]);
    // the arrows
    race.signs.forEach((g, i) => {
      const q = this.signs[i];
      const at = this.spots[i];
      const bob = still ? 0 : 0.035 * Math.sin(now * 2.4 + g.row * 1.3 + g.u);
      let k = 1;
      if (g.hit < 0.2) k = g.hit < 0.09 ? 1 + 4 * g.hit : Math.max(0, 1.36 * (1 - (g.hit - 0.09) / 0.11));
      else if (g.hit < 1.4) k = 0;
      else if (g.hit < 1.75) {
        const u = (g.hit - 1.4) / 0.35;
        k = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // it pops up again
      }
      q.on = k > 0.02;
      if (!q.on) return;
      q.mesh = (race.c.plain ? 'gold' : 'way') + g.points;
      q.size = SIGN * k;
      q.y = at.y + at.s[1] * g.u + at.u[1] * HIGH + bob + q.size;
      // what is still missing of its quarter turn
      let d = (g.points - g.shown) % 4;
      if (d < -0.01) d += 4;
      q.roll = (d * Math.PI) / 2;
      q.lit = g.hit < 0.2 ? 0.95 : 0.5;
      T.push(q);
      const f = 0.34 * k;
      land.shades.push(at.x + at.s[0] * g.u, at.y + at.s[1] * g.u + 0.05, at.z + at.s[2] * g.u, f, at.s[0] * 0.55, at.s[2] * 0.55, at.t[0] * 0.26, at.t[2] * 0.26, -at.u[0] / at.u[1], -at.u[2] / at.u[1]);
    });
    // the karts
    race.racers.forEach((r, i) => {
      const K = this.karts[i];
      const p = (K.at = placed(track, r));
      const purr = still ? 0 : 0.012 * Math.sin(now * 47 + i * 2) * Math.min(1, 0.35 + r.v / 8);
      const y = p.y + r.y + (i ? 0 : CARRY * this.up);
      if (K.kart) {
        const q = K.kart;
        [q.x, q.z, q.yaw, q.roll, q.nod] = [p.x, p.z, p.yaw, p.roll, p.nod - (r.push > 0 || r.ride > 0 ? 0.05 : 0)];
        q.y = y + q.size;
        q.squash = 1 + purr;
        T.push(q);
      }
      if (K.driver) {
        const q = K.driver;
        [q.x, q.z, q.yaw, q.roll, q.nod] = [p.x, p.z, p.yaw, p.roll * 1.3, p.nod * 1.2];
        q.y = y + (K.kart ? SEAT : 0) + q.size;
        q.squash = 1 + purr * 2 + (r.y > 0 ? 0.06 : 0);
        T.push(q);
      }
      const k = (0.7 / (1 + 1.4 * r.y)) * (i ? 1 : 1 - 0.8 * this.up);
      const [sa, ca] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const w = 1 + 0.3 * r.y;
      land.shades.push(p.x, p.y + 0.02, p.z, k, sa * 0.78 * w, ca * 0.78 * w, ca * 0.62 * w, -sa * 0.62 * w, p.slope[0], p.slope[1]);
      land.shades.push(p.x, p.y + 0.021, p.z, k * 0.7, sa * 0.6 * w, ca * 0.6 * w, ca * 0.4 * w, -sa * 0.4 * w, p.slope[0], p.slope[1]);
    });
  }

  /** So much higher the first kart is while the golden arrow carries it. */
  get carried(): number {
    return CARRY * this.up;
  }

  free(): void {
    for (const d of this.own) this.land.away(d);
    this.own = [];
  }
}
