// 5.0: the race on the screen: the clay road on its poles, the big arrows, the karts with their drivers, shadows, sparks.
// What happens there is worked out in race.ts, the line of the road in track.ts; the island draws what is listed here.

import { thing } from './island3d';
import type { Island3D, Thing } from './island3d';
import type { Drawn } from './land3d';
import type { Race, Racer } from './race';
import { TRACK_ROOM, WIDE } from './track';
import type { Spot, Track } from './track';

/** Half height of a kart, of its driver, and how high his feet are over the road. */
export const KART = 0.52;
export const DRIVER = 0.4;
export const SEAT = 0.13;
/** Half of the height of an arrow, and of its middle over the road. */
const SIGN = 0.47;
const HIGH = 0.68;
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
  private own: Drawn[] = [];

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
        const size = Math.max(0.75, (y - sea + 1.1) / 2);
        this.piles.push(thing('pile', size, { x, y: y - size, z, reach: 1.1 }));
      }
    }
    const m = 46;
    for (let i = 0; i < m; i++) {
      const q = track.at((i / m) * track.long);
      const l = (track.long / m) * 0.95;
      const h = Math.hypot(q.s[0], q.s[2]);
      this.under.push(q.x + 0.35, sea + 0.02, q.z - 0.2, 0.42 / (1 + 0.3 * (q.y - sea)), q.t[0] * l, q.t[2] * l, (q.s[0] / h) * 2.5, (q.s[2] / h) * 2.5, 0, 0);
    }
  }

  /** A new race on the same road. */
  take(race: Race, own: string): void {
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
    this.road = thing(put(track.mesh()), 1, { reach: 24 });
    this.line = thing(put(track.start(0)), 1, { reach: 24 });
  }

  /** Lists everything for the next picture. `now`: seconds. */
  list(race: Race, now: number, still: boolean): void {
    const { land, track } = this;
    const T = land.things;
    T.push(this.road, this.line, this.arch, ...this.piles);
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
      const y = p.y + r.y;
      if (K.kart) {
        const q = K.kart;
        [q.x, q.z, q.yaw, q.roll, q.nod] = [p.x, p.z, p.yaw, p.roll, p.nod - (r.push > 0 ? 0.05 : 0)];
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
      const k = 0.7 / (1 + 1.4 * r.y);
      const [sa, ca] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const w = 1 + 0.3 * r.y;
      land.shades.push(p.x, p.y + 0.02, p.z, k, sa * 0.78 * w, ca * 0.78 * w, ca * 0.62 * w, -sa * 0.62 * w, p.slope[0], p.slope[1]);
      land.shades.push(p.x, p.y + 0.021, p.z, k * 0.7, sa * 0.6 * w, ca * 0.6 * w, ca * 0.4 * w, -sa * 0.4 * w, p.slope[0], p.slope[1]);
    });
  }

  free(): void {
    for (const d of this.own) this.land.away(d);
    this.own = [];
  }
}
