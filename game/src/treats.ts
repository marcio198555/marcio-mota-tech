// 5.0: between the rounds of the littlest ones (little-game.ts) something else happens on their meadow, in turn:
//   air:    toys come down on balloons; a touch, the balloon bursts, and they land with a bounce
//   music:  eight stones that sound; one shines after the other, and an old song comes out of it
//   peep:   toys sit behind bushes and look out now and then; a touch, and they jump out
// Nothing can go wrong there, and all three end by themselves when nobody touches anything.

import type { IslandPlay } from './island-play';
import { thing } from './island3d';
import type { Thing } from './island3d';
import { calm } from './motion';
import { RAFT_AT, toWorld } from './raft-show';

export type TreatKind = 'air' | 'music' | 'peep';
export const TREATS: readonly TreatKind[] = ['air', 'music', 'peep'];

/** Old songs that belong to everybody, as steps of the scale (0 to 7), and how long each note is. */
export const SONGS: readonly { id: string; notes: number[]; long: number[] }[] = [
  { id: 'twinkle', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], long: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2] },
  { id: 'frere', notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4], long: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2] },
  { id: 'clair', notes: [0, 0, 0, 1, 2, 1, 0, 2, 1, 1, 0], long: [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 3] },
  { id: 'mary', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4], long: [1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2] },
  { id: 'ode', notes: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1], long: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2] },
];

export interface TreatHost {
  readonly f: IslandPlay;
  /** Height of the grass. */
  readonly top: number;
  /** The screen stands: there is room in the depth. */
  readonly tall: boolean;
  /** The next toy. */
  pick(): string;
  /** The friend behind the meadow hops. */
  hop(): void;
  /** A toy flies home from there (place on the meadow). */
  home(key: string, x: number, z: number): void;
  /** The clay hand points there (null: it goes). */
  point(at: { x: number; y: number; z: number } | null): void;
}

export interface Treat {
  /** All is done: the next board may come. */
  over: boolean;
  /** What the camera has to show: half of the width, from front to back. */
  readonly room: { half: number; front: number; back: number; high: number };
  step(dt: number, now: number): void;
  /** A finger: on the screen, and on the grass. */
  touch(px: number, py: number, x: number, z: number): void;
}

/** A toy that stands, drops, hops, dances. */
interface Mate {
  key: string;
  body: Thing;
  x: number;
  z: number;
  /** Height of its feet over the grass, speed upwards. */
  y: number;
  v: number;
  size: number;
  /** Seconds since it landed, was touched. */
  land: number;
  poke: number;
}

const mate = (key: string, x: number, z: number, y: number, size = 0.48): Mate => ({ key, body: thing(key, size, { yaw: RAFT_AT.yaw, reach: 1.6 }), x, z, y, v: 0, size, land: 9, poke: 9 });

abstract class Base implements Treat {
  over = false;
  abstract readonly room: Treat['room'];
  protected t = 0;
  /** Seconds since everything was done. */
  protected done = -1;
  protected idle = 0;

  constructor(protected readonly h: TreatHost) {}

  abstract step(dt: number, now: number): void;
  abstract touch(px: number, py: number, x: number, z: number): void;

  /** Draws a toy where it is; `glad`: it dances; `side`: it looks away by so much. */
  protected show(m: Mate, dt: number, now: number, i: number, glad: number, yaw = 0, shade = true): void {
    const { f, top } = this.h;
    const { land } = f.h;
    m.land += dt;
    m.poke += dt;
    let up = 0;
    let turn = yaw;
    let squash = 1 + 0.018 * Math.sin(now * 2 + i);
    let roll = 0;
    if (glad && !calm()) {
      const b = (now * 2.1 + i * 0.5) % 1;
      up = glad * 4 * b * (1 - b) * 0.3;
      squash = 1 - glad * 0.15 * Math.max(0, 1 - Math.min(b, 1 - b) / 0.14);
      roll = glad * 0.12 * Math.sin((now * 2.1 + i * 0.5) * Math.PI);
    }
    if (m.land < 0.3) squash *= 1 - 0.34 * Math.sin((m.land / 0.3) * Math.PI);
    if (m.poke < 0.8) {
      const w = m.poke / 0.8;
      up += 4 * w * (1 - w) * 0.8;
      turn += w * 6.283;
    }
    const [x, z] = toWorld(m.x, m.z);
    Object.assign(m.body, { x, z, y: top + m.y + up + m.size, size: m.size, squash, roll, yaw: RAFT_AT.yaw + turn, nod: -0.24 });
    land.things.push(m.body);
    if (!shade) return;
    const high = Math.max(0, m.y + up);
    land.shades.push(x + 0.04, top + 0.014, z, 0.55 / (1 + 0.9 * high), m.size * (1 + 0.25 * high), 0, 0, m.size * (1 + 0.25 * high), 0, 0);
  }

  /** How near a finger is to a thing on the screen (below 1: on it). */
  protected near(px: number, py: number, b: Thing, wide = 1.15, least = 40): number {
    const [x, y, w, k] = this.h.f.h.cam.spot(b.x, b.y, b.z);
    return w < 0.3 ? 9 : Math.hypot(px - x, py - y) / Math.max(least, b.size * k * wide);
  }

  protected giggle(m: Mate): void {
    const { f } = this.h;
    m.poke = 0;
    f.h.native.haptic('tap');
    f.h.sfx.isle('giggle', m.size * 1.1);
    f.confetti(m.body.x, m.body.y + 0.3, m.body.z, 9, 0.2, 0.55);
  }

  /** Everybody goes home, and the next board comes. */
  protected leave(all: Mate[]): void {
    for (const m of all) this.h.home(m.key, m.x, m.z);
    this.h.f.h.sfx.whoosh();
    this.over = true;
  }
}

// ---- balloons -----------------------------------------------------------------------------------------------------------------------

class Air extends Base {
  readonly room: Treat['room'];
  private readonly all: (Mate & { ball: Thing; held: boolean; at: number; hang: number; ph: number })[] = [];
  private free = 0;

  constructor(h: TreatHost) {
    super(h);
    this.room = h.tall ? { half: 1.7, front: 2.1, back: -1.7, high: 2.5 } : { half: 3.4, front: 1.3, back: -1.3, high: 2.4 };
    const X = h.tall ? [-1.1, 1.15, 0.05, -0.95, 0.9, -0.05] : [-2.9, 1.9, -0.8, -1.7, 2.9, 0.7];
    const Z = h.tall ? [-0.9, -0.95, -0.1, 0.95, 1.05, 2.0] : [-0.2, -0.5, -0.1, 0.8, 0.5, 0.9];
    const H = h.tall ? [1.55, 1.35, 1.0, 0.55, 0.7, 0.25] : [0.9, 1.1, 1.0, 0.4, 0.7, 0.2];
    for (let i = 0; i < 6; i++) {
      const m = mate(h.pick(), X[i], Z[i], 7);
      this.all.push({ ...m, ball: thing('float' + i, 0.62, { yaw: RAFT_AT.yaw, reach: 1.7 }), held: true, at: 0.3 + i * 0.6, hang: H[i], ph: i * 1.9 });
    }
    h.f.h.sfx.whoosh();
  }

  step(dt: number, now: number): void {
    this.t += dt;
    this.idle += dt;
    const { f, top } = this.h;
    const { land, sfx } = f.h;
    let first: (typeof this.all)[number] | null = null;
    this.all.forEach((m, i) => {
      if (this.t < m.at) return;
      if (m.held) {
        // it sinks to where it hangs, sways, and after a while comes down by itself
        const late = Math.max(0, this.t - 24 - i * 1.6);
        const goal = Math.max(0, m.hang - late * 0.5) + (calm() ? 0 : 0.16 * Math.sin(now * 0.9 + m.ph));
        m.y += (goal - m.y) * (1 - Math.exp(-dt * 1.25));
        m.x += calm() ? 0 : 0.10 * Math.cos(now * 0.55 + m.ph) * dt;
        if (late > 0 && m.y < 0.06) this.burst(m);
        if (!first) first = m;
      } else if (m.y > 0 || m.v > 0) {
        m.v -= 9.5 * dt;
        m.y += m.v * dt;
        if (m.y <= 0) {
          m.y = 0;
          m.land = 0;
          sfx.isle('land', 0.42);
          m.v = m.v < -2 ? -m.v * 0.42 : 0;
        }
      }
      const glad = m.held ? 0 : this.done >= 0 ? 1 : m.y <= 0 ? 0.4 : 0;
      this.show(m, dt, now, i, glad, m.held && !calm() ? 0.5 * Math.sin(now * 0.7 + m.ph) : 0);
      if (!m.held) return;
      const sway = calm() ? 0 : 0.16 * Math.sin(now * 0.9 + m.ph + 0.8);
      m.body.roll = -sway * 0.8;
      Object.assign(m.ball, { x: m.body.x, z: m.body.z, y: top + m.y + m.size * 1.86 + 0.6, roll: sway, yaw: m.body.yaw });
      land.things.push(m.ball);
    });
    this.h.point(first && this.idle > 5 && this.t > 5 ? (first as Mate).body : null);
    if (this.free === this.all.length) {
      if (this.done < 0) {
        this.done = 0;
        sfx.round();
        this.h.hop();
      }
      this.done += dt;
      if (this.done > 4.2) this.leave(this.all);
    }
  }

  private burst(m: (typeof this.all)[number]): void {
    const { f } = this.h;
    m.held = false;
    m.v = 1.2;
    this.idle = 0;
    f.h.sfx.pop();
    f.h.sfx.note(this.free * 2);
    f.h.native.haptic('tap');
    f.confetti(m.ball.x, m.ball.y + 0.25, m.ball.z, 26, 0.3, 0.7);
    this.free++;
    this.h.hop();
  }

  touch(px: number, py: number): void {
    let best: (typeof this.all)[number] | null = null;
    let near = 1;
    for (const m of this.all) {
      if (this.t < m.at) continue;
      const q = Math.min(this.near(px, py, m.body, 1.2), m.held ? this.near(px, py, { ...m.ball, y: m.ball.y + 0.26 }, 0.75) : 9);
      if (q < near) [near, best] = [q, m];
    }
    if (!best) return;
    if (best.held) this.burst(best);
    else this.giggle(best);
  }
}

// ---- stones that sound --------------------------------------------------------------------------------------------------------------------

/** Half tones of the scale. */
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
const WIDE = 0.94;

class Music extends Base {
  readonly room = { half: 1.86, front: 1.85, back: -1.55, high: 0.5 };
  private readonly keys: { body: Thing; x: number; z: number; hit: number }[] = [];
  private readonly all: Mate[] = [];
  private readonly song: (typeof SONGS)[number];
  /** The note that comes next; after the last one the song is played once more by itself. */
  private at = 0;
  private again = -1;
  private wait = 0;
  private free = 0;

  constructor(h: TreatHost, turn: number) {
    super(h);
    this.song = SONGS[turn % SONGS.length];
    for (let i = 0; i < 8; i++) {
      const x = ((i % 4) - 1.5) * WIDE;
      const z = 0.55 + (1 - Math.floor(i / 4)) * WIDE; // the low ones in front
      const [wx, wz] = toWorld(x, z);
      this.keys.push({ body: thing('key' + i, WIDE * 0.47, { x: wx, z: wz, yaw: RAFT_AT.yaw, reach: 1.6 }), x, z, hit: 9 });
    }
    for (let i = 0; i < 4; i++) this.all.push(mate(h.pick(), (i - 1.5) * 0.98, -0.72, 0));
  }

  step(dt: number, now: number): void {
    this.t += dt;
    this.idle += dt;
    const { f, top } = this.h;
    const { land } = f.h;
    // nobody touches: after a while the song goes on by itself, slowly
    if (this.again < 0 && this.idle > 9 && this.t > 9) this.strike(this.song.notes[this.at], true);
    if (this.again >= 0) {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.again < this.song.notes.length) {
          this.sound(this.song.notes[this.again]);
          this.wait = 0.3 * this.song.long[this.again];
          this.again++;
        } else if (this.done < 0) {
          this.done = 0;
          f.h.sfx.round();
          this.h.hop();
        }
      }
    }
    const next = this.again < 0 && this.t > 1.2 ? this.song.notes[this.at] : -1;
    this.keys.forEach((k, i) => {
      k.hit += dt;
      const u = Math.max(0, Math.min(1, (this.t - 0.1 - i * 0.07) / 0.34));
      const grow = u <= 0 ? 0 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
      if (grow < 0.02) return;
      const down = k.hit < 0.22 ? Math.sin((k.hit / 0.22) * Math.PI) : 0;
      const call = i === next ? 0.5 + 0.5 * Math.sin(now * 6.5) : 0;
      k.body.size = WIDE * 0.47 * grow * (1 + 0.05 * call);
      k.body.y = top + 0.1 - 0.075 * down + (calm() ? 0 : 0.11 * call);
      k.body.lit = 0.5 + 0.34 * call + 0.4 * down;
      land.things.push(k.body);
    });
    this.all.forEach((m, i) => {
      if (m.v || m.y > 0) {
        m.v -= 13 * dt;
        m.y = Math.max(0, m.y + m.v * dt);
        if (m.y === 0) [m.v, m.land] = [0, 0];
      }
      this.show(m, dt, now, i, this.done >= 0 ? 1 : 0);
    });
    this.h.point(next >= 0 && this.idle > 4.5 ? this.keys[next].body : null);
    if (this.done >= 0) {
      this.done += dt;
      if (this.done > 4) this.leave(this.all);
    }
  }

  private sound(i: number): void {
    const { f } = this.h;
    const k = this.keys[i];
    k.hit = 0;
    f.h.sfx.xylo(SCALE[i]);
    this.all[this.free++ % this.all.length].v = 3.1; // somebody hops with it
    f.confetti(k.body.x, k.body.y + 0.2, k.body.z, 6, 0.16, 0.5);
  }

  private strike(i: number, alone = false): void {
    this.sound(i);
    if (this.again >= 0) return;
    if (i !== this.song.notes[this.at]) return;
    this.at++;
    this.idle = alone ? 8.35 : 0;
    if (this.at < this.song.notes.length) return;
    // the whole song once more, all of them dance to it
    this.again = 0;
    this.wait = 0.9;
    this.h.hop();
  }

  touch(px: number, py: number, x: number, z: number): void {
    for (const m of this.all) if (this.near(px, py, m.body, 1.05) < 0.9) return this.giggle(m);
    let best = -1;
    let near = WIDE * 0.72;
    this.keys.forEach((k, i) => {
      const q = Math.hypot(x - k.x, z - k.z);
      if (q < near) [near, best] = [q, i];
    });
    if (best < 0) return;
    this.h.f.h.native.haptic('tap');
    this.strike(best);
  }
}

// ---- who sits behind the bush? -----------------------------------------------------------------------------------------------------------------

class Peep extends Base {
  readonly room: Treat['room'];
  private readonly all: (Mate & { bush: Thing; bx: number; bz: number; shake: number; peep: number; out: number })[] = [];
  private free = 0;
  private next = 1.4;

  constructor(h: TreatHost) {
    super(h);
    this.room = h.tall ? { half: 1.66, front: 2.3, back: -1.7, high: 0.7 } : { half: 3.2, front: 1.5, back: -1.3, high: 0.6 };
    const P = h.tall ? [[-1.1, -0.95], [1.15, -0.85], [0, 0.3], [-1.1, 1.55], [1.1, 1.65]] : [[-2.6, 0.0], [-1.2, -0.7], [0.25, 0.35], [1.4, -0.65], [2.7, 0.1]];
    for (const [x, z] of P) {
      const [wx, wz] = toWorld(x, z);
      this.all.push({ ...mate(h.pick(), x, z - 0.34, -1.1, 0.46), bush: thing('hide', 0.62, { x: wx, z: wz, yaw: RAFT_AT.yaw, reach: 1.5 }), bx: x, bz: z, shake: 9, peep: 9, out: -1 });
    }
  }

  step(dt: number, now: number): void {
    this.t += dt;
    this.idle += dt;
    const { f, top } = this.h;
    const { land, sfx } = f.h;
    // one of them looks out for a moment
    this.next -= dt;
    const left = this.all.filter((m) => m.out < 0);
    if (this.next <= 0 && left.length) {
      const m = left[Math.floor(Math.random() * left.length)];
      m.peep = 0;
      m.shake = 0;
      sfx.isle('giggle', 0.32);
      this.next = 1.7 + Math.random() * 1.2;
    }
    if (left.length && this.idle > 11) this.found(left[0]);
    this.all.forEach((m, i) => {
      m.shake += dt;
      m.peep += dt;
      const u = Math.max(0, Math.min(1, (this.t - i * 0.12) / 0.36));
      const grow = u <= 0 ? 0 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
      if (grow < 0.02) return;
      const w = m.shake < 0.7 && !calm() ? (1 - m.shake / 0.7) * Math.sin(m.shake * 34) : 0;
      m.bush.size = 0.62 * grow;
      m.bush.y = top + m.bush.size - 0.06;
      m.bush.roll = 0.09 * w;
      m.bush.squash = 1 + 0.05 * Math.abs(w);
      land.things.push(m.bush);
      land.shades.push(m.bush.x + 0.05, top + 0.013, m.bush.z, 0.5 * grow, 0.72, 0, 0, 0.55, 0, 0);
      if (m.out < 0) {
        // only its eyes come over the bush
        const up = m.peep < 1.1 ? Math.sin((m.peep / 1.1) * Math.PI) ** 0.6 : 0;
        m.y = -0.55 + 0.72 * up;
        if (up > 0.02) this.show(m, dt, now, i, 0, 0.25 * Math.sin(now * 3 + i), false);
        return;
      }
      if (m.out < 0.62) {
        // over the bush in one jump
        const q = m.out / 0.62;
        m.x = m.bx;
        m.z = m.bz - 0.34 + 1.02 * q;
        m.y = 0.17 * (1 - q) + 4 * q * (1 - q) * 1.05;
        if (m.out + dt >= 0.62) {
          m.y = 0;
          m.land = 0;
          sfx.isle('land', 0.42);
        }
      }
      m.out += dt;
      this.show(m, dt, now, i, this.done >= 0 ? 1 : m.out > 0.7 ? 0.35 : 0);
    });
    this.h.point(left.length && this.idle > 5 ? left[0].bush : null);
    if (this.free === this.all.length) {
      if (this.done < 0 && this.all.every((m) => m.out > 0.62)) {
        this.done = 0;
        sfx.round();
        this.h.hop();
      }
      if (this.done >= 0) {
        this.done += dt;
        if (this.done > 4.2) this.leave(this.all);
      }
    }
  }

  private found(m: (typeof this.all)[number]): void {
    const { f } = this.h;
    m.out = 0;
    m.shake = 0;
    this.idle = 0;
    f.h.sfx.isle('meet', 0.4);
    f.h.sfx.note(this.free * 2);
    f.h.native.haptic('tap');
    f.confetti(m.bush.x, m.bush.y + 0.4, m.bush.z, 22, 0.34, 0.7);
    this.free++;
    this.h.hop();
  }

  touch(px: number, py: number): void {
    let best: (typeof this.all)[number] | null = null;
    let near = 1;
    for (const m of this.all) {
      const q = m.out < 0 ? this.near(px, py, m.bush, 1.15) : this.near(px, py, m.body, 1.1);
      if (q < near) [near, best] = [q, m];
    }
    if (!best) return;
    if (best.out < 0) this.found(best);
    else if (best.out > 0.7) this.giggle(best);
  }
}

export function treat(h: TreatHost, turn: number): Treat {
  const kind = TREATS[turn % TREATS.length];
  return kind === 'air' ? new Air(h) : kind === 'music' ? new Music(h, Math.floor(turn / TREATS.length)) : new Peep(h);
}
