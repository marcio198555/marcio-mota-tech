// 5.0: the raft as a game: what the player sees and hears while his toy jumps about on the arrows (rules: raft.ts,
// picture: raft-show.ts, everything around it: island-play.ts).

import { stepOf } from './difficulty';
import { emit } from './events';
import { t } from './i18n';
import { GLIDE, clock } from './island-play';
import type { Game, IslandPlay } from './island-play';
import { calm } from './motion';
import { DECK, RAFTS, Raft, TILE, cellAt, raftLevel, raftStars } from './raft';
import { LOG_COLORS, RAFT_AT, RaftShow, toRaft, toWorld } from './raft-show';

const RAD = Math.PI / 180;

export class RaftGame implements Game {
  private raft!: Raft;
  private shown!: RaftShow;
  /** The raft before this one, on its way down. */
  private old: RaftShow | null = null;
  private n: number;
  private lastTile = 0;
  private cheer = 0;

  constructor(
    private readonly f: IslandPlay,
    n = 0,
  ) {
    this.n = n || Math.min(RAFTS, f.h.store.data.isle.raft.at);
    this.begin();
  }

  get film() {
    const deep = (this.raft.level.h * TILE) / 2;
    return this.raft.state === 'won' ? { zone: 1.2, blur: 1.7, wide: 13, reach: deep + 3.5 } : { zone: deep + 0.9, blur: 1.25, wide: 10, reach: deep + 3.5 };
  }

  get hero() {
    return this.raft.hero;
  }

  again(): void {
    this.begin();
  }

  next(): void {
    this.n = Math.min(RAFTS, this.n + 1);
    this.begin();
  }

  renew(): void {
    this.old = null;
    this.shown.renew();
  }

  free(): void {
    this.shown.free();
    this.old?.free();
    this.old = null;
  }

  private begin(): void {
    const { f } = this;
    const { h } = f;
    this.old?.free();
    this.old = this.shown ?? null;
    const raft = (this.raft = new Raft(raftLevel(this.n, 0, stepOf(h.store.data, 'isle')), LOG_COLORS));
    raft.calm = calm();
    raft.on = (e) => this.happened(e);
    raft.moved = (what, force) => f.felt(what, force, ...toWorld(raft.hero.x, raft.hero.z));
    this.shown = new RaftShow(raft, h.land, f.sea);
    // the toy comes down with the arrows
    const H = raft.hero;
    H.glide = GLIDE.test(h.hero);
    H.level = 0; // heights of the raft are counted from the calm sea
    H.y = 6.5;
    H.state = 'air';
    this.cheer = 0;
    this.camera();
    h.lift(0.02);
    f.say(t('raft.name', { n: this.n }), 1500, 'small');
  }

  private camera(): void {
    const { cam } = this.f.h;
    const L = this.raft.level;
    const wide = (L.w * TILE) / 2 + 0.34;
    const deep = (L.h * TILE) / 2;
    const pitch = 49 * RAD;
    const far = Math.max(7.6, cam.fit(wide, deep * Math.sin(pitch) * 1.25 + 0.9) + deep * Math.cos(pitch) * 0.8);
    cam.turnTo(RAFT_AT.yaw);
    Object.assign(cam.goal, { x: RAFT_AT.x, y: -1.0, z: RAFT_AT.z, pitch, far });
    cam.rate = 3.2;
  }

  step(dt: number): void {
    const { f, raft } = this;
    const { h } = f;
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    // up on the screen is away from the player, and the raft is turned as the camera is
    for (let i = 0; i < steps; i++) raft.step(dt / steps, f.stick.x, f.stick.y);
    if (this.old) {
      this.old.sink += dt / 0.7;
      if (this.old.sink >= 1) {
        this.old.free();
        this.old = null;
      } else this.old.list();
    }
    this.shown.list();
    f.count(`<b>${raft.left}</b><span>${clock(raft.time)}</span>`);
    const H = raft.hero;
    if (raft.state === 'won') {
      // it turns to the player and is glad
      this.cheer -= dt;
      if (this.cheer <= 0 && H.state === 'ground') {
        this.cheer = 0.62;
        H.jump(0.55);
        f.toy?.life.laugh();
      }
      H.yaw += (Math.round(H.yaw / (2 * Math.PI)) * 2 * Math.PI - H.yaw) * Math.min(1, dt * 6);
    }
    f.toy?.life.look(0, 0.1, 0.5);
    const floor = raft.floor(H.x, H.z);
    const at = raft.tileAt(H.x, H.z);
    const [x, z] = toWorld(H.x, H.z);
    f.wear(x, f.sea + H.y, z, H.yaw + RAFT_AT.yaw, floor === null ? null : f.sea + floor, at ? [at.sx, at.sz] : [0, 0]);
    // swimmers and ships keep away from the raft
    for (const d of h.life.all) if (d.part.role === 'sea' && (d.part.r ?? 0) > 4 && Math.hypot(d.x - RAFT_AT.x, d.z - RAFT_AT.z) < 9) d.way += Math.PI;
  }

  jump(): void {
    if (this.raft.state === 'build') return;
    this.raft.halt();
    this.raft.hero.jump();
  }

  /** A touch: on an arrow (the toy runs there and jumps onto it), else on the wood. */
  tap(px: number, py: number): void {
    const r = this.raft;
    if (r.state === 'won') return;
    const { cam } = this.f.h;
    const deck = this.f.sea + DECK + 0.1;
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
    this.f.h.native.haptic('tap');
    if (best >= 0) r.send(best);
    else r.sendTo(x, z);
  }

  private happened(e: Parameters<Raft['on']>[0]): void {
    const { f, raft } = this;
    const { h } = f;
    const now = h.show.clock;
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
        f.say(t('raft.go'), 700);
        if (this.n <= 2) f.hint(t(this.n === 1 ? 'raft.how.1' : 'raft.how.2'), 7000);
        break;
      case 'out':
        h.sfx.note(raft.level.arrows.length - raft.left - 1);
        h.sfx.whoosh();
        h.native.haptic('tap');
        if (e.chain >= 3) {
          f.say('×' + e.chain, 620, 'chain');
          h.sfx.combo(Math.min(4, e.chain - 2));
        }
        f.toy?.life.laugh();
        break;
      case 'blocked':
        h.sfx.bump();
        h.native.haptic('bump');
        f.shake(0.8);
        f.toy?.life.stagger(0.9);
        break;
      case 'bump':
        h.sfx.knock();
        break;
      case 'dive':
        f.wet.add(...toWorld(e.x, e.z), now, 1, calm());
        h.sfx.isle('splash', 0.4);
        break;
      case 'won':
        this.won();
        break;
    }
  }

  private won(): void {
    const { f, raft, n } = this;
    const { h } = f;
    const s = h.store.data.isle.raft;
    const stars = raftStars(raft.time, raft.par);
    const ms = Math.round(raft.time * 1000);
    const was = s.best[n] ?? 0;
    if (!was || ms < was) s.best[n] = ms;
    s.stars[n] = Math.max(s.stars[n] ?? 0, stars);
    if (n >= s.at) s.at = Math.min(RAFTS, n + 1);
    h.store.save();
    emit({ type: 'isle', raft: n });
    h.sfx.win();
    h.native.haptic('win');
    this.cheer = 0.15;
    // a wave runs through the wood, confetti flies
    raft.press(0, 0, 1.6);
    f.confetti(RAFT_AT.x, f.sea + DECK + 0.2, RAFT_AT.z, 150, raft.level.w * TILE, 1.1);
    // near the toy, the island behind it
    const [x, z] = toWorld(raft.hero.x, raft.hero.z);
    Object.assign(h.cam.goal, { x, y: f.sea + DECK + 0.55, z, far: Math.max(5.2, h.cam.fit(1.5, 1.6)), pitch: 17 * RAD });
    h.cam.rate = 2.6;
    f.end({ stars, title: t('raft.name', { n }), secs: raft.time, best: was / 1000, next: t('raft.next') });
  }
}
