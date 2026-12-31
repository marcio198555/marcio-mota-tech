// 5.0: the game for the littlest ones on the screen: the meadow in the sea, stones, arrows with eyes, toys that hop out and
// dance, a friend who looks on (rules: nest.ts, everything around it: island-play.ts). Every finger that comes down counts
// at once; there is nothing to read, nothing to lose, no way out but the lock for grown-ups.

import { throatOf } from './clayvoice';
import { ROOM } from './crawl';
import { Hero } from './hero';
import { t } from './i18n';
import type { Game, IslandPlay } from './island-play';
import { thing } from './island3d';
import type { Thing } from './island3d';
import type { Drawn } from './land3d';
import { calm } from './motion';
import { CELL, FIRST, HIGHEST, Nest, ROUND, middleOf, tiny } from './nest';
import type { Worm } from './nest';
import { RAFT_AT, toRaft, toWorld } from './raft-show';
import { hash32 } from './rng';
import { lin } from './toy3d';
import { treat } from './treats';
import type { Treat } from './treats';
import { tuneOfPicture } from './tunes';

const RAD = Math.PI / 180;
const COLORS = ['#FF4568', '#1C98FF', '#12BE76', '#FFC400', '#9A5BFF', '#FF8630'].map((c) => lin(c));
/** Half of the width of the meadow. */
const MEADOW = 4.1;
/** The board lies a little behind the middle of the meadow: in front there is room to dance. */
const BACK = -0.55;
/** Who hops out first: friends that every child knows. */
const FRIENDS = ['rabbit', 'teddy', 'frog', 'penguin', 'panda', 'catface', 'dogface', 'lion', 'koala', 'owl', 'bee', 'unicorn', 'crab', 'turtle', 'ladybug', 'octopus', 'fox', 'dolphin', 'whale', 'fish'];
const REST = ['strawberry', 'apple', 'car', 'donut', 'robot', 'cupcake', 'train', 'pineapple', 'sunflower', 'ghost', 'icecream', 'cherries', 'bus', 'heart', 'watermelon', 'mushroom', 'rocket', 'cake', 'snowman', 'tulip', 'tractor', 'gift', 'plane', 'burger', 'soccer', 'pumpkin', 'santa', 'crown', 'avocado', 'ufo', 'shell', 'sailboat'];
/** The children go to sleep after so many seconds of play. */
export const BEDTIME = 15 * 60;

const HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 34V11.500a5 5 0 0 1 10 0V28l12.500 2.600a7.500 7.500 0 0 1 5.900 8.600l-2 11.300A11.500 11.500 0 0 1 40.100 60h-8.300a12 12 0 0 1-9.700-4.900L11.300 40.600a5.200 5.200 0 0 1 7.800-6.800L25 39Z" fill="#fff" stroke="#1d2462" stroke-width="3.400" stroke-linejoin="round"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="3" fill="currentColor" stroke="none"/><path d="M8 10.500V7.800a4 4 0 0 1 8 0v2.700"/></svg>';

/** A toy that came out of an arrow. */
interface Guest {
  key: string;
  body: Thing;
  /** Where it came out and where it goes (of the meadow), seconds since then. */
  from: [number, number];
  to: [number, number];
  t: number;
  hops: number;
  state: 'hop' | 'stand' | 'fly';
  /** Seconds since it was touched. */
  poke: number;
  told: number;
  balloon: Thing;
}

export class LittleGame implements Game {
  readonly hero: Hero;
  private nest!: Nest;
  private meshes: { worm: Worm; mesh: Drawn; body: Thing; eyes: [Thing, Thing]; blink: number; look: number }[] = [];
  private pads: { body: Thing; at: number; x: number; z: number }[] = [];
  private guests: Guest[] = [];
  private readonly ground = thing('meadow', MEADOW, { x: RAFT_AT.x, z: RAFT_AT.z, yaw: RAFT_AT.yaw, reach: 1.3 });
  private readonly arrow = thing('gold1', 0.95, { reach: 2.6 });
  private giant: { body: Thing; t: number } | null = null;
  /** Boards of this visit, seconds since the board was cleared. */
  private count = 0;
  private done = -1;
  private played = 0;
  private asleep = -1;
  private bumpsOfBoard = 0;
  private readonly hand: HTMLElement;
  private readonly lock: HTMLElement;
  private holding = 0;
  private seen: [number, number] = [0, 0.3];
  private friendHop = 9;
  private friendAt: [number, number] = [0, -2];
  private bag: string[] = [];
  /** Between two rounds: balloons, music, hide and seek. */
  private treat: Treat | null = null;
  private treated = true;
  /** Tests: this one next. */
  wanted: number | null = null;
  private sparks: number[] = [];

  constructor(private readonly f: IslandPlay) {
    this.hero = new Hero({ floor: () => 0 });
    this.hero.size = 0.46;
    this.ground.y = f.sea + 0.52;
    this.hand = document.createElement('div');
    this.hand.className = 'ip-hand';
    this.hand.innerHTML = HAND;
    this.lock = document.createElement('button');
    this.lock.className = 'ip-lock';
    this.lock.setAttribute('type', 'button');
    this.lock.setAttribute('aria-label', t('little.lock'));
    this.lock.innerHTML = `<i></i>${LOCK}<span>${t('little.hold')}</span>`;
    f.ui.append(this.hand, this.lock);
    this.lock.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.holding = performance.now();
      this.lock.classList.add('on');
    });
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) this.lock.addEventListener(k, () => this.letGo());
    f.h.sfx.music.play({ 'prairie-bed': 0.55 }, 1.2);
    f.h.light(0); // always a sunny day, until they go to sleep
    this.begin();
  }

  readonly film = { zone: 3.4, blur: 1.5, wide: 12, reach: 6.5 };

  private lockT = 0;

  private letGo(): void {
    this.holding = 0;
    this.lock.style.setProperty('--u', '0');
    window.clearTimeout(this.lockT);
    this.lockT = window.setTimeout(() => this.holding || this.lock.classList.remove('on'), 1400);
  }

  /** The way back of the phone: only the lock shows itself. */
  locked(): boolean {
    this.lock.classList.add('on');
    this.letGo();
    return true;
  }

  again(): void {
    /* there is no such button here */
  }
  next(): void {
    /* it goes on by itself */
  }
  jump(): void {
    /* nobody jumps */
  }
  tap(): void {
    /* see touch() */
  }

  renew(): void {
    for (const m of this.meshes) {
      m.mesh = this.f.h.land.own(m.worm.body.points.data, m.worm.body.index, ROOM.lo, ROOM.size);
      m.body.mesh = m.mesh;
    }
  }

  free(): void {
    this.away();
    this.f.h.land.throwSparks(new Float32Array(0));
    this.f.h.sfx.box.hush();
    this.hand.remove();
    this.lock.remove();
  }

  private away(): void {
    for (const m of this.meshes) this.f.h.land.away(m.mesh);
    this.meshes = [];
  }

  // ---- a board ------------------------------------------------------------------------------------------------------------------

  private begin(): void {
    const { h } = this.f;
    const S = h.store.data.isle.little;
    this.away();
    this.treat = null;
    this.treated = false;
    const seed = hash32(S.boards, 0x11771e);
    const board = S.boards < FIRST.length ? FIRST[S.boards] : tiny(S.step, seed);
    const nest = (this.nest = new Nest(board, COLORS, seed));
    nest.on = (e) => this.happened(e);
    this.done = -1;
    this.bumpsOfBoard = 0;
    const { w, h: rows } = nest.level;
    this.pads = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < w; x++) {
        const [a, b] = [(x - (w - 1) / 2) * CELL, (y - (rows - 1) / 2) * CELL + BACK];
        const [wx, wz] = toWorld(a, b);
        this.pads.push({ body: thing('pad', CELL * 0.475, { x: wx, z: wz, yaw: RAFT_AT.yaw, reach: 1.6 }), at: 0.05 + Math.hypot(a, b - BACK) * 0.09, x: a, z: b });
      }
    for (const worm of nest.worms) {
      const mesh = h.land.own(worm.body.points.data, worm.body.index, ROOM.lo, ROOM.size);
      const body = thing(mesh, CELL, { yaw: RAFT_AT.yaw, reach: 7 });
      const eye = () => thing('eye', 0.142, { yaw: RAFT_AT.yaw, reach: 1.5 });
      this.meshes.push({ worm, mesh, body, eyes: [eye(), eye()], blink: 1 + Math.random() * 3, look: 0 });
    }
    // the friend sits behind the board
    this.friendAt = [0, BACK - (rows / 2) * CELL - 0.62];
    this.friendHop = 0;
    // the camera: the board, the friend behind it, the dancers in front
    this.frame(Math.max((w / 2) * CELL + 0.3, 1.72), this.slot(nest.worms.length > 4 ? 4 : 0)[1] + 0.35, this.friendAt[1] - 0.5);
  }

  /** Something else for once. */
  private surprise(): void {
    const S = this.f.h.store.data.isle.little;
    this.away();
    this.pads = [];
    this.treated = true;
    this.done = -1;
    const turn = this.wanted ?? Math.max(0, Math.floor(S.boards / ROUND) - 1);
    this.treat = treat(
      {
        f: this.f,
        top: this.ground.y,
        tall: this.f.h.cam.h > this.f.h.cam.w * 1.1,
        pick: () => this.pick(),
        hop: () => {
          this.friendHop = 0;
          this.f.toy?.life.laugh();
        },
        home: (key, x, z) => this.guests.push({ key, body: thing(key, 0.46, { yaw: RAFT_AT.yaw, reach: 1.6 }), from: [x, z], to: [x, z], t: -Math.random() * 0.5, hops: 0, state: 'fly', poke: 9, told: 0, balloon: thing('balloons', 0.62, { reach: 1.6 }) }),
        point: (at) => this.pointAt(at),
      },
      turn,
    );
    const R = this.treat.room;
    this.friendAt = [0, R.back - 0.25];
    this.friendHop = 0;
    this.frame(R.half, R.front, R.back - 0.5, R.high);
  }

  private pointAt(at: { x: number; y: number; z: number } | null): void {
    this.hand.classList.toggle('on', !!at);
    if (!at) return;
    const [x, y] = this.f.h.cam.spot(at.x, at.y, at.z);
    this.hand.style.transform = `translate(${x.toFixed(0)}px, ${(y + 16).toFixed(0)}px)`;
  }

  /** The camera shows so much of the meadow: `half` of the width, from front to back, `high` at the back. */
  private frame(half: number, front: number, back: number, high = 0.9): void {
    const { h } = this.f;
    const { cam } = h;
    const tall = cam.h > cam.w * 1.1;
    const [x, z] = toWorld(0, (front + back) / 2);
    const y = this.ground.y;
    cam.turnTo(RAFT_AT.yaw);
    Object.assign(cam.goal, { x, z, y: y + 0.15, pitch: (tall ? 50 : 40) * RAD });
    const P: [number, number, number][] = [];
    for (const [px, pz, up] of [[half, front, 0], [half, back, 0], [half * 0.8, back, high], [half * 0.9, front, 0.5]])
      for (const s of [-1, 1]) {
        const [a, b] = toWorld(px * s, pz);
        P.push([a, y + up, b]);
      }
    cam.rate = 2.6;
    h.lift(cam.hold(P, 10, Math.max(12, cam.h * (tall ? 0.1 : 0.04)), Math.max(10, cam.h * (tall ? 0.12 : 0.03))));
  }

  /** Where the i-th toy dances: two rows in front of the board. */
  private slot(i: number): [number, number] {
    const n = this.nest.worms.length;
    const row = Math.floor(i / 4);
    const inRow = Math.min(4, n - row * 4);
    const z = BACK + (this.nest.level.h / 2) * CELL + 0.62 + row * 0.8;
    return [((i % 4) - (inRow - 1) / 2) * 0.98 + (row % 2 && inRow === 4 ? 0.12 : 0), z];
  }

  /** The next toy: nobody comes twice before all have been there. */
  private pick(): string {
    const { land } = this.f.h;
    if (!this.bag.length) {
      const mix = (l: string[], s: number) => l.map((k, i) => ({ k, v: hash32(s, i, Date.now() >> 12) })).sort((a, b) => a.v - b.v).map((o) => o.k);
      this.bag = [...mix(FRIENDS, 1), ...mix(REST, 2)].filter((k) => land.has(k) && k !== this.f.h.hero);
    }
    return this.bag.shift() ?? 'teddy';
  }

  // ---- fingers -----------------------------------------------------------------------------------------------------------------------

  /** Every finger that comes down, at once. */
  touch(px: number, py: number): void {
    const { cam, sfx, native } = this.f.h;
    if (this.asleep >= 0) {
      sfx.isle('giggle', 0.5, this.f.h.hero);
      return;
    }
    const top = this.ground.y;
    const e = cam.eye();
    const d = cam.ray(px, py);
    if (d[1] > -0.02) return;
    // a toy first: they stand up from the ground
    let who: Guest | null = null;
    let near = 1;
    for (const g of this.guests) {
      if (g.state === 'fly') continue;
      const [x, y, w, k] = cam.spot(g.body.x, g.body.y, g.body.z);
      if (w < 0.3) continue;
      const q = Math.hypot(px - x, py - y) / Math.max(34, g.body.size * k * 1.15);
      if (q < near) [near, who] = [q, g];
    }
    const [hx, hy, , hk] = cam.spot(this.f.toy?.x ?? 0, (this.f.toy?.y ?? 0) + 0.45, this.f.toy?.z ?? 0);
    const friend = Math.hypot(px - hx, py - hy) < Math.max(38, 0.5 * hk);
    const k = (top + 0.12 - e[1]) / d[1];
    const [x, z] = toRaft(e[0] + d[0] * k, e[2] + d[2] * k);
    this.seen = [Math.max(-1, Math.min(1, (x - this.friendAt[0]) / 2.4)), Math.max(-0.2, Math.min(0.8, (z - this.friendAt[1]) / 6))];
    if (this.treat) {
      if (friend && !this.treat.over) {
        this.friendHop = 0;
        this.f.toy?.life.laugh();
        sfx.isle('giggle', 0.45, this.f.h.hero);
      } else this.treat.touch(px, py, x, z);
      return;
    }
    const q = this.nest.near(x / CELL, (z - BACK) / CELL);
    if (q && (!who || near > 0.8)) {
      native.haptic('tap');
      this.nest.touch(q);
      return;
    }
    if (who) {
      who.poke = 0;
      native.haptic('tap');
      sfx.isle('giggle', who.body.size * 1.2, who.key);
      this.f.confetti(who.body.x, who.body.y + 0.3, who.body.z, 9, 0.2, 0.55);
      return;
    }
    if (friend) {
      this.friendHop = 0;
      this.f.toy?.life.laugh();
      sfx.isle('giggle', 0.45, this.f.h.hero);
      return;
    }
    if (this.done > 1.6) return this.onward();
    // grass: a little plop, somebody looks there
    sfx.isle('land', 0.3);
    for (const m of this.meshes) m.look = 1.2;
  }

  private onward(): void {
    if (this.done < 0) return;
    this.done = -1;
    this.f.h.sfx.box.hush();
    for (const g of this.guests)
      if (g.state !== 'fly') {
        g.state = 'fly';
        g.t = -Math.random() * 0.5;
        g.from = [...g.to];
      }
    this.f.h.sfx.whoosh();
    if (this.count % ROUND === 0 && !this.treated) this.surprise();
    else this.begin();
  }

  // ---- what happens ---------------------------------------------------------------------------------------------------------------------

  private happened(e: Parameters<Nest['on']>[0]): void {
    const { f } = this;
    const { h } = f;
    switch (e.what) {
      case 'land':
        h.sfx.isle('land', 0.4);
        break;
      case 'go':
        h.sfx.isle('giggle', 0.34, h.hero);
        f.toy?.life.laugh();
        this.hand.classList.remove('on');
        break;
      case 'stuck':
        h.sfx.click();
        break;
      case 'knock':
        h.sfx.knock();
        h.native.haptic('bump');
        this.bumpsOfBoard++;
        break;
      case 'show':
        h.sfx.isle('meet', 0.5);
        break;
      case 'pop': {
        const [x, z] = middleOf([e.x, 0, e.z]);
        const key = this.pick();
        const from: [number, number] = [x, z + BACK];
        const body = thing(key, 0.01, { yaw: RAFT_AT.yaw, reach: 1.6 });
        this.guests.push({ key, body, from, to: this.slot(e.n), t: 0, hops: Math.hypot(from[0] - this.slot(e.n)[0], from[1] - this.slot(e.n)[1]) > 2.4 ? 3 : 2, state: 'hop', poke: 9, told: 0, balloon: thing('balloons', 0.62, { reach: 1.6 }) });
        h.sfx.pop();
        h.sfx.note(e.n * 2);
        h.native.haptic('tap');
        const [wx, wz] = toWorld(...from);
        f.confetti(wx, this.ground.y + 0.4, wz, 26, 0.3, 0.7);
        this.friendHop = 0;
        break;
      }
      case 'clear':
        this.cleared();
        break;
    }
  }

  private cleared(): void {
    const { h } = this.f;
    const S = h.store.data.isle.little;
    // two boards without a bump: a little more; four bumps: a little less (nobody is told)
    if (this.bumpsOfBoard === 0) S.calm++;
    else S.calm = 0;
    if (S.boards >= FIRST.length - 1) {
      if (S.calm >= 2 && S.step < HIGHEST) [S.step, S.calm] = [S.step + 1, 0];
      else if (this.bumpsOfBoard >= 4 && S.step > 0) S.step--;
    }
    S.boards++;
    S.toys += this.nest.worms.length;
    h.store.save();
    this.count++;
    this.done = 0;
    window.setTimeout(() => {
      if (this.done < 0) return;
      const last = this.guests[this.guests.length - 1];
      if (last) h.sfx.box.perform(tuneOfPicture(last.key), throatOf(last.key));
    }, 850);
    if (this.count % ROUND === 0) {
      // the end of a round: a giant looks out of the sea, and sparks fly
      const last = this.guests[this.guests.length - 1];
      const [x, z] = toWorld(0, -7.3);
      this.giant = { body: thing(last?.key ?? 'teddy', 2.0, { x, z, yaw: RAFT_AT.yaw, reach: 1.6 }), t: 0 };
      h.sfx.win();
      this.fireworks();
    } else h.sfx.round();
  }

  private fireworks(): void {
    if (calm()) return;
    const now = this.f.h.show.clock;
    const C = [[1, 0.35, 0.45], [1, 0.8, 0.3], [0.35, 0.7, 1], [0.4, 0.95, 0.6], [0.75, 0.55, 1]];
    for (let b = 0; b < 6; b++) {
      const [x, z] = toWorld((Math.random() - 0.5) * 7, -6 - Math.random() * 3);
      const y = 2.4 + Math.random() * 2;
      const c = C[b % 5];
      for (let i = 0; i < 46; i++) {
        const [u, a] = [Math.random() * 2 - 1, Math.random() * 6.283];
        const r = Math.sqrt(1 - u * u) * 3.4;
        this.sparks.push(x, y, z, now + 0.5 + b * 0.42, r * Math.cos(a), u * 3.4, r * Math.sin(a), 0.11, c[0], c[1], c[2], Math.random());
      }
    }
    this.sparks = this.sparks.slice(-12 * 400);
    this.f.h.land.throwSparks(new Float32Array(this.sparks));
  }

  // ---- every picture ------------------------------------------------------------------------------------------------------------------------

  step(dt: number): void {
    const { f, nest } = this;
    const { h } = f;
    const { land } = h;
    const now = h.show.clock;
    const T = land.things;
    const top = this.ground.y;
    this.played += dt;
    const n = Math.max(1, Math.ceil(dt / 0.02));
    if (!this.treat) for (let i = 0; i < n; i++) nest.step(dt / n);
    // the lock of the grown-ups
    if (this.holding > 0) {
      const held = (performance.now() - this.holding) / 1000; // (by the clock: a slow phone shows few pictures)
      this.lock.style.setProperty('--u', String(Math.min(1, held / 2.6)));
      if (held > 2.6) {
        this.holding = 0;
        return h.end();
      }
    }
    T.push(this.ground);
    const wide = MEADOW * 1.12;
    land.shades.push(RAFT_AT.x + 0.3, f.sea + 0.02, RAFT_AT.z, 0.5, wide, 0, 0, wide, 0, 0);
    // stones come up one after the other
    for (const p of this.pads) {
      const u = Math.max(0, Math.min(1, (nest.clock - p.at) / 0.34));
      const k = u <= 0 ? 0 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
      if (k <= 0.02) continue;
      p.body.size = CELL * 0.475 * k;
      p.body.y = top + 0.045;
      T.push(p.body);
    }
    this.big(dt);
    if (this.treat) {
      this.treat.step(dt, now);
      this.toys(dt, now);
      this.friend(dt, now);
      if (this.asleep >= 0) this.asleep += dt;
      else if (this.treat.over) {
        this.pointAt(null);
        if (this.played > BEDTIME) this.night();
        else this.begin();
      }
      return;
    }
    this.worms(dt, now);
    this.toys(dt, now);
    this.friend(dt, now);
    // the clay hand comes after a while: « touch here »
    const wait = nest.state === 'play' && nest.idle > 0 && nest.shown >= 2 && this.asleep < 0;
    const free = wait ? this.meshes.find((m) => m.worm.state === 'lie' && nest.board.canLeave(m.worm.id)) : undefined;
    this.pointAt(free ? free.eyes[0] : null);
    // cleared: they dance, then an arrow says « on »
    if (this.done >= 0) {
      this.done += dt;
      if (this.done > 2.6) {
        const a = this.arrow;
        const k = 1 + 0.12 * Math.sin(now * 6);
        const u = Math.min(1, (this.done - 2.6) / 0.3);
        a.size = 0.95 * k * u;
        const [x, z] = toWorld(0.12 * Math.sin(now * 6), BACK);
        Object.assign(a, { x, z, y: top + 1.05 + a.size, yaw: RAFT_AT.yaw });
        T.push(a);
      }
      if (this.done > 10) {
        if (this.played > BEDTIME) this.night();
        else this.onward();
      }
    }
    if (this.asleep >= 0) this.asleep += dt;
  }

  /** At the end of a round somebody very big looks out of the sea. */
  private big(dt: number): void {
    const { land } = this.f.h;
    const { f } = this;
    const T = land.things;
    const G = this.giant;
    if (G) {
      G.t += dt;
      const u = Math.min(1, G.t / 1.1);
      const down = Math.max(0, G.t - 5.4) / 1.2;
      G.body.y = f.sea - 2.9 + 3.25 * (1 - (1 - u) ** 3) * (1 - Math.min(1, down) ** 2) + 0.12 * Math.sin(G.t * 3);
      G.body.roll = 0.09 * Math.sin(G.t * 3.1);
      G.body.squash = 1 + 0.03 * Math.sin(G.t * 6.2);
      T.push(G.body);
      land.ripples.push({ x: G.body.x, y: f.sea, z: G.body.z, u: (G.t * 0.5) % 1, wide: 4.4 });
      if (down >= 1) this.giant = null;
    }
  }

  /** The arrows and their eyes. */
  private worms(dt: number, now: number): void {
    const { land } = this.f.h;
    const T = land.things;
    const top = this.ground.y + 0.07;
    for (const m of this.meshes) {
      const { worm: q, body } = m;
      if (q.state === 'gone' || (q.state === 'sky' && this.nest.clock < q.at)) continue;
      if (q.fresh) {
        q.body.lay(q.s);
        land.moved(m.mesh, q.body.points.data);
        q.fresh = false;
      }
      const [ox, oz] = toWorld(0, BACK);
      // as it turns into a toy it shrinks into its head
      const k = q.state === 'pop' ? Math.max(0.02, 1 - q.t / 0.2) : 1;
      const hd = q.body.head;
      const [hx, hz] = toWorld(hd[0] * CELL, hd[2] * CELL + BACK);
      body.size = CELL * k;
      body.x = ox * k + hx * (1 - k);
      body.z = oz * k + hz * (1 - k);
      const breath = q.state === 'lie' && !calm() ? 0.03 * Math.sin(now * 2.3 + q.id * 1.7) : 0;
      const hit = q.hit < 0.5 ? Math.sin((q.hit / 0.5) * Math.PI) : 0;
      body.squash = 1 + breath + 0.10 * hit;
      body.y = top + q.high * CELL + 0.1 * hit;
      body.lit = 0.5 + (q.hop < 0.7 ? 0.28 * (1 - q.hop / 0.7) : 0) + 0.2 * hit;
      T.push(body);
      // shadows under it
      const pts = 1 + Math.ceil(q.body.long / 0.55);
      for (let i = 0; i < pts && q.state !== 'pop'; i++) {
        const u = i / Math.max(1, pts - 1);
        const [a, b] = [q.body.tail, hd];
        const cells = this.nest.board.get(q.id)?.cells;
        let [x, z] = [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u];
        if (cells && q.s < 0.05) {
          const c = cells[Math.min(cells.length - 1, Math.round(u * (cells.length - 1)))];
          x = (c % this.nest.level.w) - (this.nest.level.w - 1) / 2;
          z = Math.floor(c / this.nest.level.w) - (this.nest.level.h - 1) / 2;
        }
        const [wx, wz] = toWorld(x * CELL, z * CELL + BACK);
        const far = 1 + 0.6 * q.high;
        land.shades.push(wx + 0.04, top + 0.012, wz, 0.5 / (1 + 1.2 * q.high), 0.40 * far, 0, 0, 0.40 * far, 0, 0);
      }
      // two eyes on its head; they blink, and look where somebody touched
      m.blink -= dt;
      if (m.blink < -0.13) m.blink = 1.6 + Math.random() * 3.4;
      m.look = Math.max(0, m.look - dt);
      const tl = q.body.tail;
      let [tx, tz] = [hd[0] - tl[0], hd[2] - tl[2]];
      const a = this.nest.level.arrows[q.id];
      if (a) [tx, tz] = [[0, 1, 0, -1][a.dir] ?? tx, [-1, 0, 1, 0][a.dir] ?? tz];
      const wide = q.hop < 0.8 || q.hit < 0.8 || q.state === 'go' ? 1.22 : 1;
      m.eyes.forEach((e, i) => {
        const s = i ? 1 : -1;
        const [x, z] = toWorld((hd[0] + tz * 0.155 * s * -1 - tx * 0.03) * CELL, (hd[2] + tx * 0.155 * s - tz * 0.03) * CELL + BACK);
        e.size = 0.142 * k * wide;
        e.x = x;
        e.z = z;
        e.y = body.y + (hd[1] + 0.16) * CELL * body.squash * k + 0.05;
        e.mesh = m.blink < 0 || (q.state === 'go' && q.s < 0.5) ? 'lid' + q.color : 'eye'; // it blinks; it giggles with its eyes shut
        const away = q.state === 'go' ? 0.35 * Math.sin(now * 22 + i) : 0.5 * Math.sin(now * 0.7 + q.id * 2.1) * (m.look ? 0 : 1);
        e.yaw = RAFT_AT.yaw + away;
        e.nod = 0;
        e.lit = 0.6;
        T.push(e);
      });
    }
  }

  /** The toys that came out: they hop to the front, dance, and fly home with balloons. */
  private toys(dt: number, now: number): void {
    const { f } = this;
    const { h } = f;
    const { land } = h;
    const top = this.ground.y;
    const music = h.sfx.box.performing;
    this.guests = this.guests.filter((g) => g.state !== 'fly' || g.t < 3.4);
    this.guests.forEach((g, i) => {
      g.t += dt;
      g.poke += dt;
      const q = g.body;
      let [x, z] = g.to;
      let up = 0;
      let squash = 1;
      let roll = 0;
      let yaw = RAFT_AT.yaw;
      let size = 0.46;
      if (g.state === 'hop') {
        const step = 0.4;
        const all = step * g.hops;
        const u = Math.min(1, g.t / all);
        const k = Math.min(1, g.t / 0.26);
        size *= k * (1 + 0.35 * Math.sin(k * Math.PI));
        x = g.from[0] + (g.to[0] - g.from[0]) * u;
        z = g.from[1] + (g.to[1] - g.from[1]) * u;
        const w = (u * g.hops) % 1;
        up = u < 1 ? 4 * w * (1 - w) * 0.72 : 0;
        squash = 1 - 0.2 * Math.max(0, 1 - w / 0.16) + (w > 0.16 ? 0.05 : 0);
        const no = Math.floor(u * g.hops);
        if (no > g.told) {
          g.told = no;
          h.sfx.isle('land', 0.42);
        }
        yaw += (1 - u) * 6.283 * (i % 2 ? 1 : -1);
        if (u >= 1) {
          g.state = 'stand';
          g.t = 0;
        }
      } else if (g.state === 'stand') {
        const beat = now * (music ? 2.5 : 1.5) + i * 0.5;
        const b = beat % 1;
        const glad = this.done >= 0 && !calm() ? 1 : 0;
        up = glad * 4 * b * (1 - b) * 0.34;
        squash = 1 - glad * 0.16 * Math.max(0, 1 - Math.min(b, 1 - b) / 0.14) + 0.018 * Math.sin(now * 2 + i);
        roll = glad * 0.13 * Math.sin(beat * Math.PI);
        if (g.poke < 0.8) {
          const w = g.poke / 0.8;
          up = 4 * w * (1 - w) * 0.85;
          yaw += w * 6.283;
        }
      } else {
        // home by air: a bunch of balloons lifts it, over the sea to the big island
        const u = Math.max(0, g.t);
        up = 0.55 * u * u + 0.1 * u;
        z = g.from[1] - 0.75 * u * u;
        x = g.from[0] + 0.25 * Math.sin(u * 2 + i);
        roll = 0.12 * Math.sin(u * 4 + i);
        size *= Math.max(0.02, Math.min(1, (3.4 - g.t) / 0.5));
      }
      const [wx, wz] = toWorld(x, z);
      Object.assign(q, { x: wx, z: wz, y: top + up + size, size, squash, roll, yaw, nod: g.state === 'hop' ? 0 : -0.3 });
      land.things.push(q);
      if (g.state === 'fly' && g.t > 0) {
        const k = Math.min(1, g.t / 0.3);
        Object.assign(g.balloon, { x: wx, z: wz, y: q.y + size + 0.55 * k, size: 0.62 * k, yaw: RAFT_AT.yaw + i, roll: roll * 0.6 });
        land.things.push(g.balloon);
      } else if (g.state !== 'fly') land.shades.push(wx + 0.04, top + 0.014, wz, 0.55 / (1 + 1.4 * up), size * (1 + 0.4 * up), 0, 0, size * (1 + 0.4 * up), 0, 0);
    });
  }

  /** The living toy of the player looks on, laughs and hops. */
  private friend(dt: number, now: number): void {
    const { f } = this;
    const H = this.hero;
    this.friendHop += dt;
    const w = this.friendHop / 0.5;
    H.lift = w < 1 ? 4 * w * (1 - w) * 0.42 : this.done >= 0 && !calm() ? 0.2 * Math.abs(Math.sin(now * 5)) : 0;
    H.squash = w < 1 ? 1 + 0.08 * Math.sin(w * 6.28) : 1;
    H.lean = this.done >= 0 ? 0.1 * Math.sin(now * 5) : 0;
    const [x, z] = toWorld(...this.friendAt);
    f.wear(x, this.ground.y, z, RAFT_AT.yaw, this.ground.y);
    if (this.asleep < 0) f.toy?.life.look(this.seen[0], 0.55 - this.seen[1], 0.6);
  }

  /** Enough for today: it gets dark, the friend falls asleep. */
  private night(): void {
    this.done = -1;
    this.asleep = 0;
    const { h } = this.f;
    h.light(1);
    h.sfx.music.stop(3);
    h.sfx.box.hush();
    this.f.toy?.life.sleep(true);
    this.f.ui.classList.add('sleep');
  }
}
