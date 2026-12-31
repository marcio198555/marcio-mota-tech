// 5.0: hide and seek as a game: the camera that walks behind the toy, the faces of those who hide, their calls (rules:
// seek.ts, everything around it: island-play.ts).

import { stepOf } from './difficulty';
import { emit } from './events';
import { around } from './hero';
import { t } from './i18n';
import { GLIDE } from './island-play';
import type { Game, IslandPlay } from './island-play';
import type { Dweller } from './island-life';
import { IsleGround } from './isle-ground';
import { calm } from './motion';
import { hash32 } from './rng';
import { Seek, seekStars } from './seek';

const RAD = Math.PI / 180;
/** They come over when too few toys live on the island. */
const VISITORS = ['rabbit', 'panda', 'teddy', 'koala', 'catface', 'penguin', 'frog', 'dogface'];

export class SeekGame implements Game {
  private seek!: Seek;
  private readonly ground: IsleGround;
  private readonly me: Dweller | null;
  private round = 0;
  /** Where the toy was sent (a ring shows it). */
  private aim: { x: number; z: number; t: number } | null = null;
  private readonly bubble: HTMLElement;
  private calling: { x: number; y: number; z: number; t: number } | null = null;
  private cheer = 0;
  private beat = 0;
  private readonly visitors: Dweller[] = [];

  constructor(private readonly f: IslandPlay) {
    const { life } = f.h;
    this.ground = new IsleGround(life);
    this.me = life.of(f.h.hero) ?? null;
    this.bubble = document.createElement('div');
    this.bubble.className = 'ip-bubble';
    this.bubble.hidden = true;
    f.ui.append(this.bubble);
    this.begin();
    f.hint(t('seek.how'), 7000);
  }

  readonly film = { zone: 2.6, blur: 1.05, wide: 9, reach: 8 };

  get hero() {
    return this.seek.hero;
  }

  again(): void {
    this.begin();
  }
  next(): void {
    this.begin();
  }
  renew(): void {
    /* nothing of its own lies on the chip */
  }

  free(): void {
    const { life } = this.f.h;
    this.seek.free();
    this.f.h.land.sight = [0, 0, 0, 0];
    for (const v of this.visitors) life.all.splice(life.all.indexOf(v), 1);
    if (this.me) life.letGo(this.me);
    this.bubble.remove();
  }

  private begin(): void {
    const { f } = this;
    const { h } = f;
    this.seek?.free();
    const seed = hash32(Math.floor(Date.now() / 1000), ++this.round);
    // five who can walk, others every time
    const who = h.life.all
      .filter((d) => d !== this.me && (d.part.role === 'walk' || d.part.role === 'beach') && !d.home)
      .map((d, i) => ({ d, v: hash32(seed, i) }))
      .sort((a, b) => a.v - b.v)
      .slice(0, 5)
      .map((o) => o.d);
    // a young island has fewer than five: others come over to play
    for (const k of VISITORS) {
      if (who.length >= 5) break;
      if (k === h.hero || h.life.of(k) || !h.land.has(k)) continue;
      const d = h.life.add(k);
      this.visitors.push(d);
      who.push(d);
    }
    const v = h.life.info.village ?? [0, 0];
    const start: [number, number] = [v[0], -v[1] + 1.75];
    const s = (this.seek = new Seek(h.life, this.ground, who, start, seed, stepOf(h.store.data, 'isle')));
    s.hero.glide = GLIDE.test(h.hero);
    s.hero.on = (what, force) => f.felt(what, force, s.hero.x, s.hero.z, s.hero.level);
    s.on = (e) => this.happened(e);
    this.aim = null;
    this.calling = null;
    this.bubble.hidden = true;
    this.cheer = 0;
    f.count(s.hiders.map((q) => `<img src="assets/pics/t/${q.d.key}.webp" alt="" data-k="${q.d.key}">`).join(''));
    f.say(t('seek.name'), 1600, 'small');
    // the camera comes down behind the toy
    h.cam.turnTo(0.25);
    h.cam.rate = 2.4;
    this.camera(0.4);
  }

  /** Behind the toy; it turns with it, but never while the toy comes towards the player. */
  private camera(dt: number): void {
    const { cam, life } = this.f.h;
    const H = this.seek.hero;
    const g = cam.goal;
    const tall = this.seek.state === 'won';
    if (H.speed > 1 && this.seek.state === 'play' && dt < 0.3) {
      const diff = around(g.yaw, Math.atan2(H.vx, H.vz) + Math.PI);
      const k = Math.abs(diff) > 2.2 ? 0 : Math.min(1, H.speed / H.run);
      g.yaw += Math.max(-1, Math.min(1, diff * 1.2)) * k * dt * (this.f.stick.held ? 1 : 1.5);
    }
    g.x = H.x + H.vx * 0.26;
    g.z = H.z + H.vz * 0.26;
    g.y = H.y + (H.state === 'air' ? 0.3 : 0.55);
    // a tree or a house between the toy and the eye: from higher above
    let pitch = (tall ? 24 : 33) * RAD;
    const [sx, sz] = [Math.sin(g.yaw), Math.cos(g.yaw)];
    for (let s = 0.35; s < 2.6; s += 0.15) {
      const [x, z] = [H.x + sx * s, H.z + sz * s];
      if (life.kind(x, z) === 5 && Math.hypot(x - 0.65, z - 0.55) > 1.3) {
        pitch = Math.max(pitch, Math.min(64 * RAD, Math.atan2(1.25, s)));
        break;
      }
      const up = life.floor(x, z) - H.y;
      if (up > 0.5) pitch = Math.max(pitch, Math.min(64 * RAD, Math.atan2(up + 0.5, s)));
    }
    g.pitch += (pitch - g.pitch) * Math.min(1, dt * 3);
    g.far = tall ? Math.max(5.4, cam.fit(1.75, 2)) : Math.max(6.4, cam.fit(2.0, 2.6));
    if (dt < 0.3 && cam.rate < 5) cam.rate += dt * 1.4;
  }

  step(dt: number): void {
    const { f, seek: s } = this;
    const { h } = f;
    const { cam, land } = h;
    const steps = Math.max(1, Math.ceil(dt / 0.025));
    const [a, b] = [Math.sin(cam.yaw), Math.cos(cam.yaw)];
    const wx = b * f.stick.x + a * f.stick.y;
    const wz = -a * f.stick.x + b * f.stick.y;
    for (let i = 0; i < steps; i++) s.step(dt / steps, wx, wz);
    this.camera(dt);
    const H = s.hero;
    // trees between the eye and the toy crouch
    land.sight = [H.x, H.y + 0.45, H.z, Math.min(1, land.sight[3] + dt * 2)];
    if (s.state === 'won') {
      this.cheer -= dt;
      if (this.cheer <= 0 && H.state === 'ground') {
        this.cheer = 0.58;
        H.jump(0.5);
        f.toy?.life.laugh();
      }
      H.yaw += around(H.yaw, cam.yaw) * Math.min(1, dt * 6);
    }
    // the one it stands for has left the crowd: the living toy takes its place
    const ground = this.ground.floor(H.x, H.z);
    const e = 0.16;
    const slope = [0, 1].map((k) => {
      const p = this.ground.floor(H.x + (k ? 0 : e), H.z + (k ? e : 0));
      const m = this.ground.floor(H.x - (k ? 0 : e), H.z - (k ? e : 0));
      return p === null || m === null ? 0 : Math.max(-0.8, Math.min(0.8, (p - m) / (2 * e)));
    });
    f.toy?.life.look(0, 0.1, 0.5);
    f.wear(H.x, H.y, H.z, H.yaw, ground, slope, !this.me, !this.me);
    if (this.me) {
      this.me.size = H.size;
      h.life.guide(this.me, H.x, H.z, Math.max(0, H.y + H.lift - (ground ?? H.y)), H.yaw, 1, 0, ground ?? H.y);
      this.me.on = 0;
      this.me.shade = H.state === 'wet' ? 0 : 1;
      this.me.slope = [slope[0], slope[1]];
    }
    // warm or cold: a ring under the toy
    const near = s.state === 'play' ? s.nearest() : null;
    if (near && near.far < 6.5 && H.state === 'ground') {
      const warm = Math.max(0, Math.min(1, 1 - (near.far - 1) / 5.5));
      this.beat += dt * (0.6 + 1.9 * warm);
      const c = warm < 0.5 ? [0.35 + 1.3 * warm, 0.72, 1 - 1.2 * warm] : [1, 0.72 - 0.9 * (warm - 0.5), 0.4 - 0.5 * (warm - 0.5)];
      if (ground !== null) land.auras.push({ x: H.x, y: ground + 0.03, z: H.z, wide: 0.75 + 0.35 * warm, u: this.beat % 1, k: 0.35 + 0.5 * warm, color: c, slope: [slope[0], slope[1]] });
    }
    if (this.aim) {
      this.aim.t += dt;
      if (!s.way.length || this.aim.t > 6) this.aim = null;
      else land.auras.push({ x: this.aim.x, y: (this.ground.floor(this.aim.x, this.aim.z) ?? -1) + 0.03, z: this.aim.z, wide: 0.6, u: (this.aim.t * 1.6) % 1, k: 0.9, color: [1, 0.86, 0.35], slope: [0, 0] });
    }
    this.call(dt);
  }

  /** The face of the one who calls, over its hiding place, or at the edge of the picture in its direction. */
  private call(dt: number): void {
    const c = this.calling;
    if (!c) return;
    c.t += dt;
    if (c.t > 1.9) {
      this.calling = null;
      this.bubble.hidden = true;
      return;
    }
    const { cam } = this.f.h;
    let [x, y, w] = cam.spot(c.x, c.y + 1.15, c.z);
    const [m, top, low] = [44, 112, 150];
    if (w < 0.3) {
      // behind the camera
      x = cam.w - x;
      y = cam.h;
    }
    x = Math.max(m, Math.min(cam.w - m, x));
    y = Math.max(top, Math.min(cam.h - low, y));
    this.bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  jump(): void {
    if (this.seek.state !== 'play') return;
    this.seek.hero.jump();
  }

  tap(px: number, py: number): void {
    const { cam, native } = this.f.h;
    const s = this.seek;
    if (s.state !== 'play') return;
    const g = cam.ground(px, py, (x, z) => this.ground.floor(x, z) ?? this.ground.water(x, z));
    if (!g) return;
    native.haptic('tap');
    // a touch on somebody who hides: go there
    for (const h of s.hiders) if (!h.found && Math.hypot(h.x - g[0], h.z - g[2]) < 0.9) [g[0], g[2]] = [h.x, h.z];
    s.send(g[0], g[2]);
    const e = s.way[s.way.length - 1];
    this.aim = e ? { x: e[0], z: e[1], t: 0 } : null;
  }

  private happened(e: Parameters<Seek['on']>[0]): void {
    const { f, seek: s } = this;
    const { h } = f;
    switch (e.what) {
      case 'pass':
        h.sfx.isle('giggle', e.d.size, e.d.key);
        break;
      case 'call': {
        const far = Math.hypot(e.h.x - s.hero.x, e.h.z - s.hero.z);
        h.sfx.isle('meet', 0.3 + 0.03 * Math.min(12, far), e.h.d.key);
        this.calling = { x: e.h.x, y: this.ground.floor(e.h.x, e.h.z) ?? -1, z: e.h.z, t: 0 };
        this.bubble.innerHTML = `<i></i><i></i><img src="assets/pics/t/${e.h.d.key}.webp" alt="">`;
        this.bubble.hidden = false;
        this.call(0);
        break;
      }
      case 'found': {
        h.sfx.note(e.n * 2);
        h.sfx.isle('giggle', e.h.d.size, e.h.d.key);
        h.native.haptic('win');
        f.confetti(e.h.x, (this.ground.floor(e.h.x, e.h.z) ?? -1) + 0.4, e.h.z, 46, 0, 0.75);
        f.say(t('seek.found', { n: e.n }), 900, 'small');
        f.ui.querySelector(`.ip-count [data-k="${e.h.d.key}"]`)?.classList.add('on');
        f.toy?.life.laugh();
        if (this.calling && Math.hypot(this.calling.x - e.h.x, this.calling.z - e.h.z) < 0.1) {
          this.calling = null;
          this.bubble.hidden = true;
        }
        break;
      }
      case 'won': {
        const save = h.store.data.isle.seek;
        const stars = seekStars(s.time, s.par);
        const was = save.best;
        const ms = Math.round(s.time * 1000);
        if (!was || ms < was) save.best = ms;
        save.wins++;
        h.store.save();
        emit({ type: 'isle', seek: save.wins });
        h.sfx.win();
        this.cheer = 0.5;
        f.confetti(s.hero.x, s.hero.y + 0.3, s.hero.z, 130, 2.4, 1.05);
        f.end({ stars, title: t('seek.all'), secs: s.time, best: was / 1000, next: t('seek.next') }, 2.6);
        if (!calm()) h.cam.rate = 3;
        break;
      }
    }
  }
}
