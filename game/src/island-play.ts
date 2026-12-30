// 5.0: the games on the island. Here is what all of them share: the player's toy, alive and steered by the thumb, the
// camera, the counter above, the countdown, the card at the end. The rules of a game are elsewhere (raft.ts).

import type { Sfx } from './audio';
import { esc } from './duel-ui';
import { emit } from './events';
import { t } from './i18n';
import { ICON } from './icons';
import type { Island3D } from './island3d';
import type { IslandLife } from './island-life';
import { calm } from './motion';
import type { Native } from './native';
import type { Orbit } from './orbit';
import { DECK, RAFTS, Raft, TILE, cellAt, raftLevel, raftStars } from './raft';
import { LOG_COLORS, RAFT_AT, RaftShow, Splashes, toRaft, toWorld } from './raft-show';
import { sign } from './signs';
import { Stick } from './stick';
import type { Store } from './store';
import { fetchToyData } from './toy-show';
import type { ShownToy, ToyShow } from './toy-show';
import type { Camera } from './toy3d';
import { trail } from './trail';

export type GameKind = 'raft';

export interface PlayHost {
  page: HTMLElement;
  show: ToyShow;
  land: Island3D;
  life: IslandLife;
  cam: Orbit;
  store: Store;
  sfx: Sfx;
  native: Native;
  /** The toy of the player. */
  hero: string;
  /** The place one looks at stands so much higher than the middle of the picture (halves of its height). */
  lift(v: number): void;
  /** Back to the island. */
  end(): void;
}

const RAD = Math.PI / 180;
/** Toys whose living copy is turned about its axis (tools/toys/toykit.py: TURN), in degrees. */
const TURNED: Record<string, number> = { fish: -46, dolphin: -42, whale: -30, plane: -36, bus: 30, train: -30, tractor: -30, car: 24 };
/** They roll or float instead of hopping. */
const GLIDE = /^(car|bus|tractor|train|ufo|ghost|plane|bee|ladybug|sailboat|ship)$/;

const clock = (s: number): string => {
  const d = Math.floor(s * 10);
  return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')}.${d % 10}`;
};

export class IslandPlay {
  private readonly ui: HTMLElement;
  private readonly stick: Stick;
  private toy: ShownToy | null = null;
  private raft: Raft | null = null;
  private shown: RaftShow | null = null;
  /** The raft before this one, on its way down. */
  private old: RaftShow | null = null;
  private readonly wet: Splashes;
  private n = 1;
  private closed = false;
  private text = '';
  private shake = 0;
  private stars = 0;
  private endAt = -1;
  private record = false;
  private said = 0;
  private lastTile = 0;
  private cheer = 0;
  private hinted = false;

  constructor(private readonly h: PlayHost) {
    this.wet = new Splashes(h.land.info?.level ?? -1.42);
    const ui = (this.ui = document.createElement('div'));
    ui.className = 'ip';
    ui.innerHTML = `
<header class="ip-top"><button type="button" class="is-b" data-ip="back" aria-label="${esc(t('common.back'))}">${ICON.back}</button>
<div class="ip-count" role="status"><b></b><i></i><span></span></div>
<button type="button" class="is-b" data-ip="again" aria-label="${esc(t('play.again'))}">${ICON.restart}</button></header>
<div class="ip-say" aria-live="polite"></div>
<div class="ip-hint" role="status"></div>
<button type="button" class="ip-jump" data-ip="jump" aria-label="${esc(t('play.jump'))}">${ICON.jump}</button>
<section class="ip-end" hidden></section>`;
    h.page.append(ui);
    this.stick = new Stick(ui, { tap: (x, y) => this.tap(x, y), jump: () => this.jump() });
    ui.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ip]');
      if (b?.dataset.ip !== 'jump') return;
      e.preventDefault();
      h.sfx.unlock();
      this.jump();
    });
    ui.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ip]');
      if (!b) return;
      h.sfx.unlock();
      switch (b.dataset.ip) {
        case 'back':
          h.sfx.click();
          return this.back();
        case 'again':
          h.sfx.click();
          return this.raftNow(this.n);
        case 'next':
          h.sfx.click();
          return this.raftNow(Math.min(RAFTS, this.n + 1));
      }
    });
    h.page.classList.add('playing');
  }

  // ---- begin and end --------------------------------------------------------------------------------------------------------

  async start(kind: GameKind, n = 0): Promise<boolean> {
    trail('game ' + kind);
    const { h } = this;
    const [ok, data] = await Promise.all([h.land.games(), fetchToyData(h.hero)]);
    if (this.closed || !ok || !data) return false;
    this.toy = h.show.add(data, { x: 0, z: 0, y: -40, scale: 0.42, bare: true });
    h.show.stage.bitLow = (h.land.info?.level ?? -1.42) + 0.02;
    this.h.sfx.music.play({ 'prairie-theme': 0.62 }, 0.8);
    this.raftNow(n || Math.min(RAFTS, h.store.data.isle.raft.at));
    return true;
  }

  back(): void {
    this.h.end();
  }

  free(): void {
    this.closed = true;
    const { h } = this;
    this.stick.free();
    this.shown?.free();
    this.old?.free();
    this.shown = this.old = null;
    h.land.things = [];
    h.land.shades = [];
    h.land.ripples = [];
    h.show.stage.bitLow = -0.985;
    if (this.toy) {
      const i = h.show.toys.indexOf(this.toy);
      if (i >= 0) h.show.toys.splice(i, 1);
      h.show.stage.free(this.toy.mesh);
    }
    h.sfx.music.stop(0.6);
    h.page.classList.remove('playing');
    this.ui.remove();
  }

  /** The chip was taken away and has come back. */
  renew(): void {
    void this.h.land.games();
    this.shown?.renew();
    this.old = null;
  }

  private raftNow(n: number): void {
    const { h } = this;
    this.old?.free();
    this.old = this.shown;
    this.n = n;
    const raft = new Raft(raftLevel(n), LOG_COLORS);
    raft.calm = calm();
    raft.on = (e) => this.happened(e);
    raft.moved = (what, force) => this.felt(what, force);
    this.raft = raft;
    this.shown = new RaftShow(raft, h.land, h.land.info?.level ?? -1.42);
    // the toy comes down with the arrows
    const H = raft.hero;
    H.glide = GLIDE.test(h.hero);
    H.level = 0; // heights of the raft are counted from the calm sea
    H.y = 6.5;
    H.state = 'air';
    this.stick.rest();
    this.stars = 0;
    this.endAt = -1;
    this.record = false;
    this.cheer = 0;
    const e = this.ui.querySelector<HTMLElement>('.ip-end');
    if (e) e.hidden = true;
    this.ui.classList.remove('over');
    this.frameCamera();
    h.lift(0.02);
    this.say(t('raft.name', { n }), 1500, 'small');
    this.text = '';
    this.count();
    this.hinted = false;
  }

  private frameCamera(): void {
    const { cam } = this.h;
    const L = this.raft?.level;
    if (!L) return;
    const wide = (L.w * TILE) / 2 + 0.34;
    const deep = (L.h * TILE) / 2;
    const pitch = 49 * RAD;
    const far = Math.max(7.6, cam.fit(wide, deep * Math.sin(pitch) * 1.25 + 0.9) + deep * Math.cos(pitch) * 0.8);
    cam.turnTo(RAFT_AT.yaw);
    Object.assign(cam.goal, { x: RAFT_AT.x, y: -1.0, z: RAFT_AT.z, pitch, far });
    cam.rate = 3.2;
  }

  // ---- every picture ----------------------------------------------------------------------------------------------------------

  /** `dt` seconds later (before the camera moves). */
  frame(dt: number): void {
    const { h, raft, toy } = this;
    if (!raft || !this.shown) return;
    const now = h.show.clock;
    // the stick: up on the screen is away from the player, and the raft is turned as the camera is
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < steps; i++) raft.step(dt / steps, this.stick.x, this.stick.y);
    h.land.things.length = 0;
    h.land.shades.length = 0;
    h.land.ripples.length = 0;
    if (this.old) {
      this.old.sink += dt / 0.7;
      if (this.old.sink >= 1) {
        this.old.free();
        this.old = null;
      } else this.old.list();
    }
    this.shown.list();
    this.wet.show(h.land, now);
    this.count();
    if (toy) this.wear(toy, raft, dt);
    if (raft.state === 'won') this.after(dt);
    this.shake = Math.max(0, this.shake - dt * 3);
    // swimmers and ships keep away from the raft
    for (const d of h.life.all) {
      if (d.part.role !== 'sea' || (d.part.r ?? 0) < 4) continue;
      if (Math.hypot(d.x - RAFT_AT.x, d.z - RAFT_AT.z) < 9) d.way += Math.PI;
    }
  }

  /** The living toy goes where the hero is. */
  private wear(toy: ShownToy, raft: Raft, dt: number): void {
    const { h } = this;
    const H = raft.hero;
    const base = (h.land.info?.level ?? -1.42) + DECK;
    const foot = base + H.y - DECK;
    const [x, z] = toWorld(H.x, H.z);
    toy.x = x;
    toy.z = z;
    toy.y = foot + H.lift;
    toy.scale = H.size;
    const yaw = H.yaw + RAFT_AT.yaw - (TURNED[h.hero] ?? 0) * RAD;
    const life = toy.life;
    if (raft.state === 'won') {
      // it turns to the player and is glad
      this.cheer -= dt;
      if (this.cheer <= 0 && H.state === 'ground') {
        this.cheer = 0.62;
        H.jump(0.55);
        life.laugh();
      }
      H.yaw += (Math.round(H.yaw / (2 * Math.PI)) * 2 * Math.PI - H.yaw) * Math.min(1, dt * 6);
    }
    life.look(0, 0.1, 0.5);
    const p = toy.pose; // written afresh by its own life before every picture
    this.dress = () => {
      p.yaw += yaw;
      p.squash *= H.squash;
      p.lean += H.lean;
    };
    // its shadow
    const f = raft.floor(H.x, H.z);
    const ground = f === null ? (h.land.info?.level ?? -1.42) + 0.01 : base + f - DECK;
    const up = Math.max(0, toy.y - ground);
    if (H.state !== 'wet') {
      const t = raft.tileAt(H.x, H.z);
      const k = 0.62 / (1 + 1.1 * up);
      const r = H.size * (1.05 + 0.4 * up);
      h.land.shades.push(x + 0.04, ground + 0.012, z - 0.02, k, r, 0, 0, r, t ? t.sx : 0, t ? t.sz : 0);
      h.land.shades.push(x + 0.02, ground + 0.013, z, k * 0.8, r * 0.62, 0, 0, r * 0.62, 0, 0);
    }
  }

  /** What the toy does by itself is written just before it is drawn; what the player does comes on top. */
  dress: () => void = () => {};

  /** The camera of this picture. */
  look(c: Camera): Camera {
    if (this.shake > 0 && !calm()) {
      const s = this.shake * this.shake * 0.09;
      const q = this.h.show.clock * 41;
      c.look = [c.look[0] + s * Math.sin(q), c.look[1] + s * Math.sin(q * 1.31 + 1), c.look[2]];
    }
    return c;
  }

  // ---- what the player does ---------------------------------------------------------------------------------------------------

  down(id: number, x: number, y: number): void {
    this.hint('');
    this.stick.down(id, x, y);
  }
  move(id: number, x: number, y: number): void {
    this.stick.move(id, x, y);
  }
  up(id: number, x: number, y: number, ok: boolean): void {
    this.stick.up(id, x, y, ok);
  }

  private jump(): void {
    const r = this.raft;
    if (!r || r.state === 'build') return;
    r.halt();
    r.hero.jump();
  }

  /** A touch: on an arrow (the toy runs there and jumps onto it), else on the wood. */
  private tap(px: number, py: number): void {
    const r = this.raft;
    if (!r || r.state === 'won') return;
    const { cam, land } = this.h;
    const deck = (land.info?.level ?? -1.42) + DECK + 0.1;
    const e = cam.eye();
    const d = cam.ray(px, py);
    if (d[1] > -0.02) return;
    const k = (deck - e[1]) / d[1];
    const [x, z] = toRaft(e[0] + d[0] * k, e[2] + d[2] * k);
    let best = -1;
    let near = TILE * 0.62;
    for (const l of r.logs) {
      if (l.state !== 'lie' && l.state !== 'bump') continue;
      const cells = r.board.get(l.id)?.cells ?? [];
      for (let i = 0; i < cells.length; i++) {
        const a = cellAt(r.level, cells[i]);
        const b = i + 1 < cells.length ? cellAt(r.level, cells[i + 1]) : a;
        const [ux, uz] = [b[0] - a[0], b[1] - a[1]];
        const q = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1)));
        const far = Math.hypot(x - a[0] - ux * q, z - a[1] - uz * q);
        if (far < near) [near, best] = [far, l.id];
      }
    }
    this.h.native.haptic('tap');
    if (best >= 0) r.send(best);
    else r.sendTo(x, z);
  }

  // ---- what happens -------------------------------------------------------------------------------------------------------------

  private happened(e: Parameters<Raft['on']>[0]): void {
    const { h, raft } = this;
    const now = h.show.clock;
    if (!raft) return;
    switch (e.what) {
      case 'tile':
        if (now - this.lastTile > 0.05) h.sfx.isle('land', 0.5);
        this.lastTile = now;
        break;
      case 'drop':
        if (now - this.lastTile > 0.04) h.sfx.knock();
        this.lastTile = now;
        break;
      case 'go':
        h.sfx.count(true);
        this.say(t('raft.go'), 700);
        if (this.n <= 2 && !this.hinted) {
          this.hinted = true;
          this.hint(t(this.n === 1 ? 'raft.how.1' : 'raft.how.2'), 7000);
        }
        break;
      case 'out':
        h.sfx.note(raft.level.arrows.length - raft.left - 1);
        h.sfx.whoosh();
        h.native.haptic('tap');
        if (e.chain >= 3) {
          this.say('×' + e.chain, 620, 'chain');
          h.sfx.combo(Math.min(4, e.chain - 2));
        }
        this.toy?.life.laugh();
        break;
      case 'blocked':
        h.sfx.bump();
        h.native.haptic('bump');
        this.shake = 0.8;
        this.toy?.life.stagger(0.9);
        break;
      case 'bump':
        h.sfx.knock();
        break;
      case 'dive': {
        const [x, z] = toWorld(e.x, e.z);
        this.wet.add(x, z, now, 1, calm());
        h.sfx.isle('splash', 0.4);
        break;
      }
      case 'won':
        this.won();
        break;
    }
  }

  /** Every step of the toy. */
  private felt(what: string, force: number): void {
    const { h, raft, toy } = this;
    if (!raft) return;
    const H = raft.hero;
    const life = toy?.life;
    if (what === 'step') {
      life?.jolt(9 * force, 0, 0.5);
      if (h.show.clock - this.lastTile > 0.12) h.sfx.isle('land', 0.26);
      this.lastTile = h.show.clock;
    } else if (what === 'jump') {
      life?.jolt(-34);
      h.sfx.isle('take', 0.5);
    } else if (what === 'land') {
      life?.jolt(20 + 30 * force);
      if (force > 0.4) h.sfx.isle('land', 0.55);
    } else if (what === 'fall') {
      const [x, z] = toWorld(H.x, H.z);
      this.wet.add(x, z, h.show.clock, 0.7, calm());
      h.sfx.isle('splash', 0.3);
      h.native.haptic('bump');
      this.say(t('raft.splash'), 800, 'small');
      life?.stagger(1);
    } else if (what === 'back') {
      life?.jolt(26);
      h.sfx.isle('land', 0.4);
    }
  }

  private won(): void {
    const { h, raft } = this;
    if (!raft) return;
    const s = h.store.data.isle.raft;
    const secs = raft.time;
    this.stars = raftStars(secs, raft.par);
    const ms = Math.round(secs * 1000);
    const was = s.best[this.n] ?? 0;
    this.record = was > 0 && ms < was;
    if (!was || ms < was) s.best[this.n] = ms;
    s.stars[this.n] = Math.max(s.stars[this.n] ?? 0, this.stars);
    if (this.n >= s.at) s.at = Math.min(RAFTS, this.n + 1);
    h.store.save();
    emit({ type: 'isle', raft: this.n });
    h.sfx.win();
    h.native.haptic('win');
    this.endAt = 1.5;
    this.cheer = 0.15;
    // a wave runs through the wood, confetti flies
    raft.press(0, 0, 1.6);
    const list: number[] = [];
    const colors = [[1, 0.42, 0.55], [1, 0.82, 0.4], [0.35, 0.77, 1], [0.37, 0.89, 0.63], [0.72, 0.61, 1]].map((c) => c.map((v) => v ** 2.2));
    const base = (h.land.info?.level ?? -1.42) + DECK;
    if (!calm())
      for (let i = 0; i < 150; i++) {
        const a = i * 2.39996;
        const [x, z] = toWorld((Math.random() - 0.5) * raft.level.w * TILE, (Math.random() - 0.5) * raft.level.h * TILE);
        const c = colors[i % colors.length];
        list.push(x, base + 0.2, z, h.show.clock + Math.random() * 0.25, Math.cos(a) * 1.4 * Math.random(), 5 + 4 * Math.random(), Math.sin(a) * 1.4 * Math.random(), 0.05, c[0], c[1], c[2], Math.random());
      }
    if (list.length) h.show.stage.throwBits(new Float32Array(list));
    // near the toy, the island behind it
    const [x, z] = toWorld(raft.hero.x, raft.hero.z);
    Object.assign(h.cam.goal, { x, y: (h.land.info?.level ?? -1.42) + DECK + 0.55, z, far: Math.max(5.2, h.cam.fit(1.5, 1.6)), pitch: 17 * RAD });
    h.cam.rate = 2.6;
  }

  private after(dt: number): void {
    if (this.endAt < 0) return;
    this.endAt -= dt;
    if (this.endAt > 0) return;
    this.endAt = -1;
    const s = this.h.store.data.isle.raft;
    const e = this.ui.querySelector<HTMLElement>('.ip-end');
    if (!e || !this.raft) return;
    const star = (k: number) => `<i class="${k < this.stars ? 'on' : ''}" style="--k:${k}">${sign('star')}</i>`;
    e.innerHTML = `<div class="ip-stars">${[0, 1, 2].map(star).join('')}</div>
<h2>${esc(t('raft.name', { n: this.n }))}</h2>
<p><b>${clock(this.raft.time)}</b>${this.record ? `<em>${esc(t('raft.record'))}</em>` : `<span>${esc(t('raft.best', { t: clock((s.best[this.n] ?? 0) / 1000) }))}</span>`}</p>
<div class="ip-acts"><button type="button" class="main" data-ip="next">${ICON.play}<span>${esc(t('raft.next'))}</span></button><button type="button" data-ip="again">${ICON.restart}<span>${esc(t('play.again'))}</span></button><button type="button" data-ip="back">${ICON.home}<span>${esc(t('isle.name'))}</span></button></div>`;
    e.hidden = false;
    this.ui.classList.add('over');
    this.h.lift(Math.min(0.5, (e.offsetHeight + 20) / Math.max(1, this.h.cam.h)));
    this.h.sfx.round();
  }

  // ---- words ----------------------------------------------------------------------------------------------------------------------

  private count(): void {
    const r = this.raft;
    if (!r) return;
    const s = `${r.left}|${clock(r.time)}`;
    if (s === this.text) return;
    this.text = s;
    const c = this.ui.querySelector('.ip-count');
    if (!c) return;
    (c.children[0] as HTMLElement).textContent = `${r.left}`;
    (c.children[2] as HTMLElement).textContent = clock(r.time);
  }

  /** A word in the middle of the picture. */
  private say(text: string, ms: number, cls = ''): void {
    const s = this.ui.querySelector<HTMLElement>('.ip-say');
    if (!s) return;
    const b = document.createElement('b');
    b.className = cls;
    b.textContent = text;
    b.style.animationDuration = ms + 'ms';
    s.replaceChildren(b);
    window.clearTimeout(this.said);
    this.said = window.setTimeout(() => b.remove(), ms);
  }

  private hintTimer = 0;
  private hint(text: string, ms = 5000): void {
    const s = this.ui.querySelector<HTMLElement>('.ip-hint');
    if (!s) return;
    window.clearTimeout(this.hintTimer);
    s.classList.toggle('on', !!text);
    if (!text) return;
    s.textContent = text;
    this.hintTimer = window.setTimeout(() => s.classList.remove('on'), ms);
  }
}
