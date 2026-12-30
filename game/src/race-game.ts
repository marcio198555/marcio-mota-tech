// 5.0: the race as a game: the finger that steers, the camera behind the kart, places and laps, words and sounds (rules:
// race.ts, picture: race-show.ts, everything around it: island-play.ts).

import { emit } from './events';
import { Hero, around } from './hero';
import { t } from './i18n';
import { clock } from './island-play';
import type { Game, IslandPlay } from './island-play';
import { calm } from './motion';
import { COURSES, LANE, LAPS, RIDE, Race, course, raceStars } from './race';
import { DRIVER, OWN, RaceShow, SEAT } from './race-show';
import { hash32 } from './rng';
import { ROADS, Track } from './track';

const RAD = Math.PI / 180;
/** Who drives against the player. */
const RIVALS = ['panda', 'fox', 'lion', 'robot', 'penguin', 'rabbit', 'frog', 'koala', 'unicorn', 'owl', 'teddy', 'crab', 'octopus', 'dogface', 'catface', 'bee', 'pineapple', 'snowman'];
/** So near the signal one has to jump for a start like a rocket (seconds). */
const EXACT = 0.3;
const GOLD = [1, 0.72, 0.2];
const BLUE = [0.35, 0.75, 1];

export class RaceGame implements Game {
  private track!: Track;
  private show!: RaceShow;
  private laid = '';
  private race!: Race;
  private n: number;
  readonly hero: Hero;
  /** Seconds since this race was called; the signal comes at `go`. */
  private at = 0;
  private go = 0;
  private told = 4;
  private wish = -9;
  private place = 0;
  private sparks: number[] = [];
  private nextSpark = 0;
  private cheer = 0;
  private fast = 0;
  private round = 0;
  private bumped = 0;
  private readonly order: HTMLElement;
  private readonly rush: HTMLElement;

  constructor(
    private readonly f: IslandPlay,
    n = 0,
  ) {
    const { h } = f;
    this.n = n || Math.min(COURSES, h.store.data.isle.race.at);
    this.hero = new Hero({ floor: () => 0 });
    this.hero.size = OWN.test(h.hero) ? DRIVER * 1.35 : DRIVER;
    this.rush = document.createElement('div');
    this.rush.className = 'ip-rush';
    this.order = document.createElement('div');
    this.order.className = 'ip-order';
    f.ui.prepend(this.rush);
    f.ui.append(this.order);
    h.life.out = 7;
    this.begin(true);
  }

  get film() {
    const near = this.race.state !== 'race';
    return near ? { zone: 1.9, blur: 1.3, wide: 11, reach: 9 } : { zone: 7, blur: 0.75, wide: 9, reach: 10 };
  }

  again(): void {
    this.begin(false);
  }

  next(): void {
    this.n = Math.min(COURSES, this.n + 1);
    this.begin(true);
  }

  renew(): void {
    this.show.renew();
  }

  free(): void {
    const { h } = this.f;
    h.life.out = 0;
    h.land.figures = h.life.all;
    h.land.sight = [0, 0, 0, 0];
    h.light(null);
    h.sfx.purr(-1);
    h.sfx.music.tempo(1);
    h.land.throwSparks(new Float32Array(0));
    h.cam.focal = 0.78;
    this.show.free();
    this.order.remove();
    this.rush.remove();
  }

  private begin(first: boolean): void {
    const { f } = this;
    const { h } = f;
    const seed = hash32(Math.floor(Date.now() / 1000), ++this.round);
    const others = RIVALS.filter((k) => k !== h.hero && h.land.has(k))
      .map((k, i) => ({ k, v: hash32(this.n * 131, i) })) // every course has its own rivals
      .sort((a, b) => a.v - b.v)
      .slice(0, 3)
      .map((o) => o.k);
    const c = course(this.n);
    const lie = `${c.road} ${c.back}`;
    if (lie !== this.laid) {
      this.laid = lie;
      this.show?.free();
      this.track = new Track(f.sea, ROADS[c.road], c.back);
      this.show = new RaceShow(this.track, h.land, f.sea);
    }
    h.light(c.night ? 1 : 0);
    const race = (this.race = new Race(c, this.track.long, [h.hero, ...others], seed));
    race.on = (e) => this.happened(e);
    const fans = RIVALS.filter((k) => k !== h.hero && !others.includes(k) && h.land.has(k)).sort((a, b) => hash32(seed, RIVALS.indexOf(a)) - hash32(seed, RIVALS.indexOf(b)));
    this.show.take(race, h.hero, fans);
    // who drives or looks on is not at home on the island meanwhile
    const busy = new Set([h.hero, ...others, ...fans.slice(0, 12)]);
    h.land.figures = h.life.all.filter((d) => !busy.has(d.key));
    this.at = 0;
    this.go = first ? 4.1 : 2.3;
    this.told = 4;
    this.wish = -9;
    this.place = 0;
    this.cheer = 0;
    this.sparks = [];
    h.sfx.music.tempo(1);
    this.order.innerHTML = race.racers.map((r, i) => `<img src="assets/pics/t/${r.key}.webp" alt="" class="${i ? '' : 'me'}">`).join('');
    this.ranks();
    this.view(9, first);
    f.say(t('race.road.' + ROADS[c.road].id), 1700, 'small');
    if (first && this.n === 1) f.hint(t('race.how.1'), 8000);
    else if (first && this.n === 2) f.hint(t('race.how.2'), 8000);
    else if (first && this.n === 4) f.hint(t('race.how.4'), 7000);
    else if (first && this.n === 6) f.hint(t('race.how.6'), 7000);
  }

  // ---- the camera ------------------------------------------------------------------------------------------------------------

  /** `front`: it looks into the faces of the drivers (before the start, and after the end). */
  private view(dt: number, front: boolean): void {
    const { cam } = this.f.h;
    const { track, race } = this;
    const me = race.racers[0];
    const g = cam.goal;
    const tall = cam.h > cam.w * 1.1;
    if (front) {
      const over = race.state === 'over';
      const p = this.show.karts[0].at;
      const q = track.at(over ? me.s : -3.3);
      Object.assign(g, over ? { x: p.x, y: p.y + 0.5, z: p.z } : { x: q.x, y: q.y + 0.42, z: q.z });
      const yaw = Math.atan2(q.t[0], q.t[2]) + (over ? 0.42 : 0.13);
      g.pitch = (over ? 13 : 12) * RAD;
      g.far = over ? Math.max(4.4, cam.fit(1.3, 1.5)) : Math.max(5.6, cam.fit(1.75, 1.8));
      if (dt > 1) cam.set({ ...g, yaw: yaw - 0.35, far: g.far * 1.25 });
      cam.turnTo(yaw);
      cam.rate = over ? 3 : 1.6;
      if (over) {
        // it stays with the kart, only the turn glides
        const k = 1 - Math.exp(-dt * 12);
        cam.x += (g.x - cam.x) * k;
        cam.y += (g.y - cam.y) * k;
        cam.z += (g.z - cam.z) * k;
      }
      return;
    }
    // behind the kart, a little over it, looking ahead along the road
    const q = track.at(me.s + 1.7);
    const w = track.at(me.s + 5.2);
    const x = q.x + q.s[0] * me.u * 0.72;
    const z = q.z + q.s[2] * me.u * 0.72;
    const y = q.y + q.s[1] * me.u * 0.72 + 0.62 + me.y * 0.35 + this.show.carried * 0.6;
    const yaw = Math.atan2(-(q.t[0] + w.t[0]), -(q.t[2] + w.t[2]));
    const far = (tall ? Math.max(6.1, cam.fit(1.62, 2)) : 5.4) * (1 - 0.05 * this.fast);
    // the place goes with the kart at once; only turn and tilt glide
    const k = dt > 1 ? 1 : 1 - Math.exp(-dt * 13);
    const s = dt > 1 ? 1 : 1 - Math.exp(-dt * 5.5);
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * (dt > 1 ? 1 : 1 - Math.exp(-dt * 8));
    cam.z += (z - cam.z) * k;
    cam.yaw += around(cam.yaw, yaw) * s;
    cam.far += (far - cam.far) * s;
    const pitch = (tall ? 18.5 : 17) * RAD - Math.asin(q.t[1]) * 0.55;
    cam.pitch += (pitch - cam.pitch) * s;
    Object.assign(g, { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, far: cam.far });
  }

  // ---- every picture ------------------------------------------------------------------------------------------------------------

  step(dt: number): void {
    const { f, race } = this;
    const { h } = f;
    this.at += dt;
    const me = race.racers[0];
    if (race.state === 'count') {
      const left = this.go - this.at;
      const n = Math.ceil(left / 0.62);
      if (n < this.told && n > 0 && n <= 3) {
        this.told = n;
        f.say(String(n), 560);
        h.sfx.count(false);
      }
      if (left <= 0) {
        race.go();
        f.say(t('raft.go'), 700);
        h.sfx.count(true);
        f.hint('');
        if (this.at - this.wish < EXACT) this.rocket();
      }
    }
    // keys steer too
    if (!f.stick.held && f.stick.x) this.steer(f.stick.x * dt * 4.6);
    const steps = Math.max(1, Math.ceil(dt / 0.017));
    for (let i = 0; i < steps; i++) race.step(dt / steps);
    this.fast += ((me.ride > 0 ? 1.7 : me.push > 0 ? 1 : 0) - this.fast) * (1 - Math.exp(-dt * 6));
    this.view(dt, race.state === 'over' || (race.state === 'count' && this.go > 3 && this.at < 1.75));
    h.cam.focal = 0.78 * (1 - 0.13 * (calm() ? 0 : this.fast));
    this.rush.style.opacity = calm() ? '0' : Math.min(1, 0.7 * this.fast).toFixed(2);
    const now = h.show.clock;
    this.show.list(race, now, dt, calm());
    // the toy of the player sits in the first kart
    const p = this.show.karts[0].at;
    const H = this.hero;
    H.lift = 0;
    H.squash = 1 + (me.y > 0 ? 0.06 : 0) + (calm() ? 0 : 0.02 * Math.sin(now * 47));
    H.lean = p.roll * 1.2;
    f.wear(p.x, p.y + me.y + this.show.carried + (this.show.karts[0].kart ? SEAT : 0), p.z, p.yaw, null, [0, 0], false);
    h.land.sight = [p.x, p.y + me.y + 0.55, p.z, 1]; // no tree, and nobody who flies by, between the eye and the kart
    f.toy?.life.look(Math.max(-0.8, Math.min(0.8, me.du * 0.12)), 0.05, 0.5);
    if (race.state === 'over') {
      this.cheer -= dt;
      if (this.cheer <= 0 && race.rankOf(0) <= 3) {
        this.cheer = 0.75;
        f.toy?.life.laugh();
        me.vy = 3.2;
        me.y = Math.max(me.y, 0.001);
      }
    }
    h.sfx.purr(race.state === 'over' ? 0.25 : race.state === 'count' ? 0.12 + 0.2 * Math.max(0, Math.sin(this.at * 5)) : Math.min(1.5, me.v / 11 + (me.push > 0 || me.ride > 0 ? 0.18 : 0)));
    this.trailing(dt, now);
    this.ranks();
    const lap = race.lapOf(me);
    f.count(`<b>${this.place}</b><i class="laps">${Array.from({ length: LAPS }, (_, k) => `<u class="${k < lap - 1 || me.done ? 'on' : k === lap - 1 ? 'now' : ''}"></u>`).join('')}</i><span>${clock(me.done || race.time)}</span>`);
  }

  /** Sparks behind every kart that has a push. */
  private trailing(dt: number, now: number): void {
    if (calm()) return;
    this.nextSpark -= dt;
    if (this.nextSpark > 0) return;
    this.nextSpark = 0.028;
    let n = 0;
    this.race.racers.forEach((r, i) => {
      if (r.push <= 0 && r.ride <= 0) return;
      const p = this.show.karts[i].at;
      const [sa, ca] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      for (const k of [-0.13, 0.13]) {
        const c = r.ride > 0 || r.chain < 4 ? GOLD : BLUE;
        this.sparks.push(p.x - sa * 0.62 + ca * k, p.y + r.y + 0.24, p.z - ca * 0.62 - sa * k, now - 0.25, sa * r.v * 0.35 + (Math.random() - 0.5) * 1.3, 0.5 + Math.random() * 0.9, ca * r.v * 0.35 + (Math.random() - 0.5) * 1.3, 0.05 + 0.05 * Math.random(), c[0], c[1], c[2], Math.random());
        n++;
      }
    });
    if (!n) return;
    if (this.sparks.length > 12 * 260) this.sparks.splice(0, this.sparks.length - 12 * 260);
    this.f.h.land.throwSparks(new Float32Array(this.sparks));
  }

  /** The faces of the four, the first one on top. */
  private ranks(): void {
    const { race } = this;
    race.racers.forEach((_, i) => {
      const n = race.rankOf(i);
      if (!i && n !== this.place) this.place = n;
      const e = this.order.children[i] as HTMLElement | undefined;
      const s = `translateY(${(n - 1) * 46}px)`;
      if (e && e.style.transform !== s) e.style.transform = s;
    });
  }

  // ---- the finger ---------------------------------------------------------------------------------------------------------------

  private steer(d: number): void {
    const { race } = this;
    race.aim = Math.max(-1.32, Math.min(1.32, race.aim + d));
  }

  /** A finger that moves takes the kart along: less than half of the picture is the whole road. */
  drag(dx: number): void {
    this.f.hint('');
    this.steer((dx * 2.64) / (Math.min(this.f.h.cam.w, 620) * 0.4));
  }

  /** A short touch: one lane to that side. */
  tap(x: number): void {
    const { race } = this;
    if (race.state === 'count') return void (this.wish = this.at);
    const lane = Math.round(race.aim / LANE) + (x < this.f.h.cam.w / 2 ? -1 : 1);
    race.aim = Math.max(-1, Math.min(1, lane)) * LANE;
  }

  jump(): void {
    const { race } = this;
    if (race.state === 'count') return void (this.wish = this.at);
    if (race.state === 'race' && race.time < EXACT && race.racers[0].push <= 0) return this.rocket();
    race.hop();
  }

  private rocket(): void {
    const { f, race } = this;
    race.racers[0].push = 1.25;
    f.say(t('race.rocket'), 900, 'small');
    f.h.sfx.combo(2);
    f.h.native.haptic('win');
  }

  // ---- what happens -----------------------------------------------------------------------------------------------------------------

  private happened(e: Parameters<Race['on']>[0]): void {
    const { f, race } = this;
    const { h } = f;
    const life = f.toy?.life;
    if (e.what === 'arrow') {
      if (e.who) return;
      const me = race.racers[0];
      if (e.points === 0) {
        h.sfx.note(Math.min(14, me.chain - 1));
        h.sfx.whoosh();
        h.native.haptic('tap');
        life?.jolt(-22, 0, 0.6);
        if (me.chain >= 2 && me.chain % RIDE) f.say('×' + me.chain, 560, 'chain');
      } else if (e.points === 2) {
        h.sfx.bump();
        h.native.haptic('bump');
        life?.jolt(30);
        life?.stagger(0.5);
        f.shake(0.7);
      } else {
        h.sfx.knock();
        h.native.haptic('tap');
        life?.jolt(8, 0, e.points === 1 ? 1 : -1);
        // the finger goes on from where the kart is now
      }
    } else if (e.what === 'ride') {
      // the golden arrow comes up under the kart
      f.say(t('race.gold'), 1250, 'chain small');
      h.sfx.combo(4);
      h.native.haptic('win');
      life?.laugh();
      life?.jolt(-40);
      const p = this.show.karts[0].at;
      f.confetti(p.x, p.y + 0.3, p.z, 40, 0.6, 0.8);
      f.shake(0.35);
    } else if (e.what === 'off') {
      h.sfx.whoosh();
      life?.jolt(26);
    } else if (e.what === 'lap') {
      if (e.who) return;
      h.sfx.count(true);
      if (e.lap === LAPS) {
        f.say(t('race.last'), 1300, 'small');
        h.sfx.music.tempo(1.07);
      } else f.say(`${e.lap}/${LAPS}`, 900);
    } else if (e.what === 'bump') {
      if (e.a && e.b) return;
      if (race.time - this.bumped < 0.5) return;
      this.bumped = race.time;
      h.sfx.knock();
      life?.jolt(14, 0, 0.6);
    } else if (e.what === 'hop' && !e.who) {
      h.sfx.isle('take', 0.5);
      life?.jolt(-30);
    } else if (e.what === 'land' && !e.who && race.state === 'race') {
      h.sfx.isle('land', 0.5);
      life?.jolt(26);
    } else if (e.what === 'done' && !e.who) this.done(e.rank);
  }

  private done(rank: number): void {
    const { f, race, n } = this;
    const { h } = f;
    const s = h.store.data.isle.race;
    const stars = raceStars(rank);
    const time = race.racers[0].done;
    const ms = Math.round(time * 1000);
    const was = s.best[n] ?? 0;
    if (!was || ms < was) s.best[n] = ms;
    s.stars[n] = Math.max(s.stars[n] ?? 0, stars);
    if (stars && n >= s.at) s.at = Math.min(COURSES, n + 1);
    h.store.save();
    if (stars) emit({ type: 'isle', race: n });
    h.sfx.music.tempo(1);
    h.native.haptic('win');
    if (rank === 1) h.sfx.win();
    else h.sfx.round();
    f.say(t('race.place.' + rank), 1500, 'small');
    const p = this.show.karts[0].at;
    if (rank <= 3) f.confetti(p.x, p.y + 0.4, p.z, rank === 1 ? 170 : 90, 3, 1.1);
    this.cheer = 0.9;
    f.end({ stars, title: t('race.place.' + rank), secs: time, best: was / 1000, next: t('race.next'), retry: !stars }, 2.6);
  }
}
