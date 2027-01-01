// 4.0: « Who is in the box? »: one box on the screen. The finger turns it; a touch sends an arrow off when its way is
// free; light falls through the hole on the toy inside. When the player knows who it is, all other arrows fly off to
// the rest of the tune, and the toy jumps out.
//
// This file is the box and its toy; what the player reads and the buttons are in box-ui.ts.

import { settling } from './back';
import { BoxBoard, makeBox } from './box';
import type { BoxShape } from './box';
import { BoxGL } from './box-gl';
import { BoxFx } from './box-fx';
import { Pace, chip, less, slower } from './chip'; // 5.0
import { THIRTY, idle, filmLevel, sharpNow, skinFor, stageDrew, takeStage } from './toy-show';
import { sideOf, spot } from './box-shape';
import type { P3 } from './box-shape';
import { goLite, lite } from './lite';
import { calm } from './motion';
import { lips } from './musicbox'; // 5.0
import type { ToyData } from './toy-data';
import { Life } from './toy-moves';
import { STRIP } from './toy-scene';
import { BALL, eggOf } from './egg';
import type { SkinName } from './box-skin';
import type { EggScene } from './egg-land';
import type { Scene } from './toy-scene';
import { STUDIO, lin } from './toy3d';
import type { Look } from './toy3d';
import type { Actor, Camera, Pose, ToyStage } from './toy3d';

const FAR = 7.4;
const TAP_PX = 10;
const TAP_MS = 420;
/** A side that is seen flatter than this only turns towards the player when it is touched. */
const FLAT = 0.42;
const TAU = Math.PI * 2;
/** Height of the landscape picture (0 top, 1 bottom) at which the box stands: there is still ground in front of it. */
const FEET = 0.85;

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const ease = (x: number): number => x * x * (3 - 2 * x);
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

/** 4.0: the room of the plain look: dark, one warm lamp from the front, a cool one from behind. */
const GALLERY: Look = {
  lamps: [
    { at: [-3.0, 4.4, 4.0], side: 3.0, watts: 520, color: lin('#FFE9CC') },
    { at: [4.6, 1.8, 2.4], side: 3.5, watts: 70, color: lin('#9DB4FF') },
    { at: [2.4, 3.4, -3.8], side: 2.2, watts: 380, color: lin('#DCE6FF') },
  ],
  skyTop: lin('#59607E'),
  skyLow: lin('#14151F'),
  sky: 0.55,
  floor: lin('#1E2030'),
  wall: 12,
};

type Fly = { kind: 'off'; t: number; spin: number; axis: P3; way: P3 } | { kind: 'no'; t: number; way: P3; by: number } | { kind: 'push'; t: number; way: P3 };

export interface BoxOptions {
  shape: BoxShape;
  seed: number;
  data: ToyData;
  colors: readonly string[];
  scene: Scene | null;
  /** 4.0: how round the box is: 0 = a box, 1 = an egg. */
  round?: number;
  /** 4.0: plain and noble: a ball of polished stone with arrows of gold in a dark room, a crystal inside and no toy. */
  pure?: boolean;
  /** 4.0.1, plain look: the colour of the crystal inside, and its cut. */
  gem?: string;
  gemCut?: number;
  /** 4.0: the land in real 3D around the box (then no picture), and how much it is night there (0 to 1). */
  land3?: EggScene | null;
  /** 5.0: what its pieces are made of. */
  skin?: SkinName;
  night?: number;
  /** An arrow leaves (its number in the order of leaving). `rush`: at the end, when all fly off. */
  onOff: (nth: number, piece: number, rush: boolean) => void;
  onBlocked: (piece: number, by: number) => void;
  /** The box is open and the toy has landed outside. */
  onFree: () => void;
  onLand: (hard: number) => void;
  onTurn: () => void;
  /** The toy was touched. */
  onPoke: () => void;
  /** 4.0: a finger rests on an arrow to see its way (`free`: nothing is in its way). */
  onPeek?: (free: boolean) => void;
  /** How far the mouth is open. */
  mouth: () => number;
}


export class BoxPlay {
  readonly board: BoxBoard;
  readonly life: Life;
  clock = 0;
  /** Arrows the player has sent off. */
  used = 0;
  open = false;
  /** The box is open, the toy is free. */
  freed = false;
  private box: BoxGL;
  private readonly toy: Actor;
  private readonly pose: Pose;
  private readonly cell: number;
  private readonly flying = new Map<number, Fly>();
  private yaw = 0.62;
  private spin = 0;
  private pitch = 0.2;
  private pitchTo = 0.2;
  private turnTo: number | null = null;
  /** The toy looks away from the first side the player sees; it turns round when enough is open. */
  private away: number;
  private awayTo: number;
  private raf = 0;
  private last = 0;
  private gone = false;
  private w = 1;
  private h = 1;
  private sharp: number;
  private readonly pace = new Pace();
  private since = 0;
  private born = 0;
  private seen = 0;
  private free = { y: 0, h: 1 };
  private finger: { id: number; x: number; y: number; x0: number; y0: number; t0: number; at: number; moved: boolean; piece: number } | null = null;
  private drop = 1.5;
  /** 4.0: the camera flies in over the land: 1 = far, high and to the side; 0 = it has come. */
  private intro = 0;
  /** 4.0: the cell of the egg that was touched last is seen too much from the side to be sure. */
  private pickedFlat = false;
  /** 4.0: ... and how the egg must stand to show that cell from the front. */
  private pickedYaw = 0;
  /** 4.0: until the next small shake of the egg: someone lives in there. */
  private stir = 4;
  /** 4.0: two fingers bring it nearer (1 to 2.3) and move it up and down; `two`: the second finger and where the two began. */
  private near = 1;
  private nearTo = 1;
  private pan = 0;
  private two: { id: number; x: number; y: number; far0: number; near0: number; mid0: number; pan0: number } | null = null;
  /** 4.0: a finger rests on an arrow: it leans the way it would go, and the arrow in its way glows red. Nothing is counted. */
  private peeked: { piece: number; by: number } | null = null;
  /** 4.0.1 (second round): the same arrow was touched twice while blocked: its way and what stands in it stay lit a moment. */
  private shown: { piece: number; by: number; t: number } | null = null;
  private lastNo = -1;
  /** 4.0, plain look: how far the crystal has risen (0 to 1). */
  private risen = 0;
  private fall = 0;
  private squash = 0;
  private squashV = 0;
  private landed = false;
  private rush: { order: number[]; wait: number; gap: number } | null = null;
  /** 4.0: the special effects (none when the player turned the effects off). */
  private fx: BoxFx | null = null;
  /** 4.0: good arrows one after the other, and the seconds since the last of them. */
  private run = 0;
  private runAge = 9;
  private dustIn = 0.5;
  /** Where each flying arrow was a picture ago, and the arrows whose trail is seen (they left a side the player looks at). */
  private readonly trailAt = new Map<number, [number, number]>();
  private readonly trailOn = new Set<number>();
  private shone = 0;
  private zoom = 0;
  private hinted = -1;
  private readonly undo: (() => void)[] = [];
  private nth = 0;
  private idle = 0;

  constructor(
    readonly host: HTMLElement,
    readonly stage: ToyStage,
    private readonly o: BoxOptions,
  ) {
    const { shape } = o;
    this.board = makeBox(shape, o.seed);
    this.cell = Math.min(2.75 / Math.max(shape.w, shape.d), 3.15 / shape.h);
    this.box = new BoxGL(stage, this.board, this.cell, o.colors, o.pure ? 'clay' : o.skin);
    this.box.round = o.round ?? 0;
    if (o.pure) {
      this.box.pure = true;
      this.box.form = BALL;
      this.box.core.glow = 0.75;
      if (o.gem) this.box.setGem(o.gem, o.gemCut ?? 0);
      this.box.core.size = 0.3 * Math.min(o.shape.w, o.shape.h, o.shape.d) * this.cell;
    }
    if ((o.land3 || o.pure) && !calm()) {
      this.intro = 1;
      this.drop = 7; // it falls out of the sky while the camera comes
    }
    stage.guest = this.box;
    this.life = new Life(o.data, o.seed + 5);
    const L = this.life.pose;
    this.pose = { bones: L.bones, squash: 1, lean: 0, twist: 0, yaw: 0, lift: 0, seam: 1 };
    const { lo, hi } = o.data.info;
    // it must be able to turn inside
    const round = Math.max(Math.hypot(Math.max(-lo[0], hi[0]), Math.max(-lo[2], hi[2]) * 0.8), 0.8);
    const room = (Math.min(shape.w, shape.d) / 2 - 0.42) * this.cell;
    // (an egg is narrow at the top: the toy is a little smaller in it)
    const scale = Math.min(room / round, ((shape.h - 0.75) * this.cell) / (hi[1] + 1)) * (1 - 0.14 * (o.round ?? 0));
    this.toy = { mesh: stage.add(o.data, skinFor()), pose: this.pose, x: 0, z: 0, scale };
    this.away = this.awayTo = Math.PI * (0.75 + 0.5 * ((o.seed * 0.618) % 1));
    this.sharp = sharpNow();
    takeStage();
    const c = stage.canvas;
    host.append(c);
    if (!calm()) this.fx = new BoxFx(host);
    const on = (el: EventTarget, name: string, f: (e: never) => void) => {
      el.addEventListener(name, f as EventListener);
      this.undo.push(() => el.removeEventListener(name, f as EventListener));
    };
    on(c, 'pointerdown', (e: PointerEvent) => this.down(e));
    on(c, 'pointermove', (e: PointerEvent) => this.move(e));
    on(c, 'pointerup', (e: PointerEvent) => this.up(e, true));
    on(c, 'pointercancel', (e: PointerEvent) => this.up(e, false));
    on(window, 'resize', () => this.resize());
    on(document, 'visibilitychange', () => (document.hidden ? this.stop() : this.play()));
    stage.onLost = (back) => {
      if (!back) return this.stop();
      this.toy.mesh = stage.add(o.data, skinFor());
      this.box.build();
      this.look();
      this.play();
    };
    this.look();
    this.resize();
  }

  private look(): void {
    const { stage, o } = this;
    stage.land3 = o.land3 ?? null;
    if (o.land3) {
      stage.night = o.land3.hour ?? o.night ?? 0;
      stage.setLook(o.land3.look(stage.night));
      this.box.dim = o.land3.dim ?? [0, 0, 0];
      // flowers and grass make room where the box stands
      const { w, d } = this.board.shape;
      o.land3.room = [0, 0, 0.74 * Math.max(w, d) * this.cell + 0.25, 0.9];
    } else if (o.scene) {
      stage.setLook(o.scene.look);
      stage.scenery(o.scene.soft, o.scene.strip, STRIP, o.scene.ground);
    } else if (o.pure) stage.setLook(GALLERY);
    else stage.setLook({ ...STUDIO, floor: lin('#6A57E6') });
    stage.alpha = 1;
  }

  /** The part of the page between the title and the buttons, in pixels of the page. */
  space(y: number, h: number): void {
    this.free = { y, h };
    this.play();
  }

  resize(): void {
    if (this.gone) return;
    const r = this.host.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    if (this.free.h <= 1) this.free = { y: this.h * 0.14, h: this.h * 0.68 };
    const c = this.stage.canvas;
    const W = Math.round(this.w * this.sharp);
    const H = Math.round(this.h * this.sharp);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    this.fx?.resize(this.w, this.h);
    this.play();
  }

  // ---- the camera ---------------------------------------------------------------------

  /** Pixels per unit, the point the camera looks at, and where that point is on the page. */
  private shot(): { px: number; at: P3; x: number; y: number } {
    const { w, h, d } = this.board.shape;
    // its corners come nearer when it turns. 4.0.1: an egg or a ball has no corners: it may fill more of the width
    // (it was three quarters of the screen: its arrows were smaller than they had to be, above all on the hard ones)
    const wide = ((this.o.round ?? 0) > 0.5 || this.o.pure ? 1.42 : 1.62) * Math.max(w, d) * this.cell;
    const tall = h * this.cell + 0.5;
    const px0 = Math.min((this.w * 0.95) / wide, (this.free.h * 0.96) / tall);
    // the toy alone may come nearer
    const { lo, hi } = this.o.data.info;
    const s = this.toy.scale;
    const tw = Math.max(0.8, hi[0], -lo[0]) * 2.35 * s;
    let px1 = Math.min((this.w * 0.88) / tw, (this.free.h * 0.8) / ((hi[1] + 1.15) * s));
    const k = ease(clamp(this.zoom, 0, 1));
    const mid0 = -1 + (h * this.cell) / 2;
    let mid1 = -1 + ((hi[1] + 1) * s) / 2;
    if (this.o.pure) {
      // the crystal alone: a third of the height of the page, where it floats
      const g = this.box.core.size;
      px1 = Math.min((this.w * 0.88) / (g * 3.2), (this.free.h * 0.8) / (g * 4.4));
      mid1 = mid0 + 0.25;
    }
    const px = px0 * (px1 / px0) ** k * this.near;
    return { px, at: [0, mid0 + (mid1 - mid0) * k + this.pan, 0], x: this.w / 2, y: this.free.y + this.free.h * (0.56 + 0.04 * k) };
  }

  camera(): Camera {
    const s = this.shot();
    const p = this.pitch;
    this.stage.shift = [(2 * s.x) / this.w - 1, 1 - (2 * s.y) / this.h];
    if (this.o.scene && !this.o.land3) this.placeLand(s);
    if (this.intro > 0) {
      // from far, high and from the side, in one bow, down to where the player sits
      const k = ease(this.intro);
      const far = FAR * (1 + 1.35 * k);
      const up = p + 0.5 * k;
      const side = -0.6 * k;
      return {
        eye: [s.at[0] + far * Math.cos(up) * Math.sin(side), s.at[1] + far * Math.sin(up), s.at[2] + far * Math.cos(up) * Math.cos(side)],
        look: [s.at[0], s.at[1] + 0.9 * k, s.at[2]],
        focal: (s.px * FAR) / this.h,
      };
    }
    return { eye: [s.at[0], s.at[1] + FAR * Math.sin(p), s.at[2] + FAR * Math.cos(p)], look: s.at, focal: (s.px * FAR) / this.h };
  }

  /** Where a point of the world is on the page. */
  spotOf(x: number, y: number, z: number): [number, number] {
    const s = this.shot();
    const p = this.pitch;
    const [dx, dy, dz] = [x - s.at[0], y - s.at[1], z - s.at[2]];
    const far = FAR - dy * Math.sin(p) - dz * Math.cos(p);
    const k = (s.px * FAR) / Math.max(0.3, far);
    return [s.x + dx * k, s.y - (dy * Math.cos(p) - dz * Math.sin(p)) * k];
  }

  /** The landscape is a picture: its ground stays under the box. */
  private placeLand(_s: unknown): void {
    const feet = this.spotOf(0, -1, 0)[1];
    const size = Math.max(this.w * 2.08, this.h * 1.2) * (1 + 0.1 * ease(clamp(this.zoom, 0, 1)));
    // turning the box moves the land a little: depth without a second picture
    const sway = 0.02 * Math.sin(this.yaw);
    this.stage.landBox = [(this.w / 2 - size / 4) / this.w + sway, (feet - FEET * size) / this.h, size / 2 / this.w, size / this.h, FEET, 0.985];
  }

  // ---- the clock ----------------------------------------------------------------------

  play(): void {
    if (this.raf || this.gone || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly tick = (): void => {
    this.raf = 0;
    if (this.gone) return;
    const now = performance.now();
    const dt = now - this.last;
    // 5.0: the egg waits for a finger: thirty pictures a second are enough
    const slow = this.open && this.seen > 60 && idle(now);
    if (slow && dt < THIRTY) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.last = now;
    if (slow) this.pace.wait(1);
    else if (!settling() && this.seen > 2 && (this.seen > 8 || now - this.born > 1500)) this.measure(dt);
    else this.pace.wait(1);
    // 5.0: the film of the landing begins with the first picture, and it lasts as long on a slow phone as on a fast one
    if (!this.seen) {
      if (!this.since) this.since = now;
      if (!this.stage.ready() && now - this.since < 9000) {
        this.raf = requestAnimationFrame(this.tick);
        return;
      }
      this.born = now;
    }
    let left = dt;
    if (!this.open && this.seen > 2) for (left = Math.min(dt, 1200); left > 60 && !this.open; left -= 30) this.film(0.03);
    this.step(Math.min(left, 60) / 1000);
    if (!this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  };

  private measure(dt: number): void {
    const steps = this.pace.add(dt);
    if (!steps) return;
    for (let n = steps; n > 0; n--) {
      if (chip().sharp <= 1.65 && this.o.land3?.thinner?.()) continue;
      if (less(chip())) slower(1);
      else {
        if (!lite()) goLite();
        break;
      }
    }
    this.sharp = sharpNow();
    this.resize();
  }

  /** Lets `dt` seconds pass and draws. */
  step(dt: number): void {
    this.clock += dt;
    this.idle += dt;
    // 4.0.2: while the egg is being solved its land steps back; it is all colour again when the toy comes out
    const land = this.o.land3;
    if (land) land.calm += ((this.open && !this.rush && !this.freed ? 1 : 0) - land.calm) * Math.min(1, dt * 2.4);
    const g = this.finger;
    if (g && !g.moved && !this.peeked && g.piece >= 0 && this.open && !this.freed && !this.rush && !this.board.gone[g.piece] && performance.now() - g.t0 > 300) {
      this.peeked = { piece: g.piece, by: this.board.blocker(g.piece) };
      this.o.onPeek?.(this.peeked.by < 0);
    }
    if (this.peeked && (!g || g.moved)) this.peeked = null;
    if (this.shown && ((this.shown.t -= dt) <= 0 || this.board.gone[this.shown.piece] || this.board.gone[this.shown.by])) this.shown = null;
    this.film(dt);
    this.alive(dt);
    this.turn(dt);
    this.fly(dt);
    this.toyStep(dt);
    if (this.freed) {
      this.zoom = Math.min(1, this.zoom + dt / 0.7);
      this.nearTo = 1; // the whole feast is seen
    }
    if (!this.two) {
      this.near += (this.nearTo - this.near) * Math.min(1, dt * 8);
      this.pan = this.panIn(this.pan);
    }
    if (!this.stage.ready()) return;
    this.heart(dt);
    const cam = this.camera();
    if (this.o.land3?.far) cam.far = this.o.land3.far;
    if (this.o.land3) {
      // 5.0: the egg is sharp, the land around it soft, as in a photograph from near
      const level = filmLevel();
      this.stage.filmed = level > 0;
      if (level) {
        const q = this.stage.glass();
        q.level = level;
        Object.assign(q.focus, { at: Math.hypot(cam.eye[0] - cam.look[0], cam.eye[1] - cam.look[1], cam.eye[2] - cam.look[2]), zone: 1.9, blur: 1.15, wide: 12, glow: this.o.land3.far ? [0.24, 0.4] : [0.2, 0.52] });
      }
    }
    this.stage.draw(cam, this.o.pure ? [] : [this.toy], this.clock);
    this.effects(dt);
    if (!this.seen++) stageDrew(); // the first picture: the stage works on this phone
  }

  // ---- 4.0: special effects (box-fx.ts) -------------------------------------------------

  /** Where arrow `i` is on the page right now (its middle, as it is drawn), and whether its side looks at the player. */
  private spotOfPiece(i: number): { x: number; y: number; seen: boolean } {
    const { w, h, d } = this.board.map.shape;
    const e = eggOf(this.box.mid[i], [w / 2, h / 2, d / 2], this.box.round, this.box.form);
    const m = this.box.parts[i].m;
    const l = [0, 1, 2].map((r) => m[r * 4] * e[0] + m[r * 4 + 1] * e[1] + m[r * 4 + 2] * e[2] + m[r * 4 + 3]);
    const c = Math.cos(this.yaw);
    const q = Math.sin(this.yaw);
    const at: P3 = [(l[0] * c + l[2] * q) * this.cell + this.box.at[0], l[1] * this.cell + this.box.at[1] + this.box.lift, (l[2] * c - l[0] * q) * this.cell + this.box.at[2]];
    const o = this.box.out[i];
    const out: P3 = [o[0] * c + o[2] * q, o[1], o[2] * c - o[0] * q];
    const eye = this.camera().eye;
    const seen = out[0] * (eye[0] - at[0]) + out[1] * (eye[1] - at[1]) + out[2] * (eye[2] - at[2]) > 0;
    const [x, y] = this.spotOf(at[0], at[1], at[2]);
    return { x, y, seen };
  }

  /** Lights behind the arrows that fly, dust in the quiet room, the rays of the end; then the sheet is painted. */
  private effects(dt: number): void {
    const fx = this.fx;
    if (!fx) return;
    this.runAge += dt;
    if (this.runAge > 2.4) this.run = 0;
    if (!lite()) {
      for (const [i, f] of this.flying) {
        if (f.kind !== 'off' || f.t < 0.03 || f.t > 0.85) continue;
        const s = this.spotOfPiece(i);
        const was = this.trailAt.get(i);
        this.trailAt.set(i, [s.x, s.y]);
        if (!was || !this.trailOn.has(i)) continue;
        // a light every dozen pixels of its way, however few pictures the phone draws
        const far = Math.hypot(s.x - was[0], s.y - was[1]);
        const n = Math.min(14, Math.max(1, Math.round(far / 12)));
        const color = this.o.colors[this.board.pieces[i].dir];
        for (let k = 1; k <= n; k++) {
          const x = was[0] + ((s.x - was[0]) * k) / n;
          const y = was[1] + ((s.y - was[1]) * k) / n;
          if (x < -30 || x > this.w + 30 || y < -30 || y > this.h + 30) continue;
          fx.trail(x, y, color, 1 - 0.55 * (f.t / 0.85));
        }
      }
      for (const i of this.trailAt.keys()) if (!this.flying.has(i)) (this.trailAt.delete(i), this.trailOn.delete(i));
    }
    if (this.o.pure && this.open && !this.freed) {
      // a little dust floats in the light around the ball
      this.dustIn -= dt;
      if (this.dustIn <= 0) {
        this.dustIn = 0.7;
        const s = this.shot();
        const half = Math.min(this.w * 0.46, s.px * 2.1);
        fx.dust(s.x - half, s.y - half, s.x + half, s.y + half * 0.8, '#e8c46e', 2);
      }
    }
    if (this.freed) {
      // the rays shine behind the prize for a while, then fade
      this.shone += dt;
      const on = Math.min(1, this.shone / 0.5) * Math.max(0, 1 - Math.max(0, this.shone - 3.2) / 1.6);
      const s = this.shot();
      const [x, y] = this.o.pure ? this.spotOf(0, s.at[1] + this.box.core.lift, 0) : this.spotOf(this.toy.x, s.at[1], this.toy.z);
      fx.shine(x, y, on, this.o.pure ? '#ffe2a0' : '#fff3c4', Math.max(this.w, this.h) * 0.62);
    }
    fx.step(dt);
  }

  /** An arrow takes off: sparks and a ring in its colour; a run of good arrows gets its word. */
  private fxOff(i: number, rush: boolean): void {
    const fx = this.fx;
    if (!fx) return;
    const s = this.spotOfPiece(i);
    if (!s.seen) return; // behind the egg: nothing to see
    const color = this.o.colors[this.board.pieces[i].dir];
    this.trailOn.add(i);
    const px = this.shot().px * this.cell;
    if (rush) {
      fx.burst(s.x, s.y, color, 6, 0.7);
      fx.flash(s.x, s.y, color, px * 0.8, 0.18);
      return;
    }
    this.run = this.runAge <= 2.4 ? this.run + 1 : 1;
    this.runAge = 0;
    fx.flash(s.x, s.y, color, px * 1.5, 0.24);
    fx.burst(s.x, s.y, color, 14 + Math.min(14, this.run * 2), 0.85 + Math.min(0.5, this.run * 0.06));
    fx.ring(s.x, s.y, color, px * (1.1 + Math.min(0.9, this.run * 0.1)), 0.5, 4.5);
    if (this.run >= 3) fx.word(s.x, s.y - px * 0.7, `×${this.run}`, this.run >= 8 ? '#ffd166' : '#ffffff', 26 + Math.min(14, this.run));
  }

  /** The arrow cannot leave: a red ring on the one in its way. */
  private fxNo(by: number): void {
    const fx = this.fx;
    if (!fx) return;
    this.run = 0;
    const s = this.spotOfPiece(by);
    if (!s.seen) return;
    const px = this.shot().px * this.cell;
    fx.flash(s.x, s.y, '#ff5a5a', px * 1.3, 0.28);
    fx.ring(s.x, s.y, '#ff5a5a', px * 1.15, 0.45, 5);
    fx.burst(s.x, s.y, '#ff7a6a', 8, 0.5);
  }

  /** It has landed: a ring of dust on the ground. */
  private fxLand(): void {
    const fx = this.fx;
    if (!fx) return;
    const [x, y] = this.spotOf(0, -1, 0);
    const wide = this.shot().px * Math.max(this.board.shape.w, this.board.shape.d) * this.cell;
    fx.ring(x, y, this.o.pure ? '#e8c46e' : '#ffffff', wide * 1.05, 0.7, 4, 0.3);
    fx.ring(x, y, this.o.pure ? '#fff3cf' : '#fff3c4', wide * 0.7, 0.5, 2, 0.3);
  }

  /** Everything is open: sparks to all sides, and the rays come on. */
  private fxFree(): void {
    const fx = this.fx;
    if (!fx) return;
    const s = this.shot();
    const [x, y] = this.spotOf(0, s.at[1], 0);
    fx.feast(x, y, this.o.pure ? ['#ffe2a0', '#fff3cf', '#e8c46e', '#ffffff'] : ['#ffd166', '#ff7f72', '#79ccff', '#b5e352', '#ffffff'], Math.min(this.w, this.h) * 0.75);
    this.shone = 0;
  }

  /** 4.0, plain look: the crystal turns slowly; when it is free it rises and shines. */
  private heart(dt: number): void {
    if (!this.o.pure) return;
    const c = this.box.core;
    c.turn += dt * (this.freed ? 0.9 : 0.35);
    const to = this.freed ? 1 : 0;
    this.risen += (to - this.risen) * Math.min(1, dt * 2.2);
    c.glow = 0.75 + 0.12 * Math.sin(this.clock * 1.7) + 0.6 * this.risen;
    c.lift = this.risen * (0.25 + 0.05 * Math.sin(this.clock * 1.3));
  }

  /** 4.0: now and then the closed egg shakes a little: someone lives in there. */
  private alive(dt: number): void {
    if (!this.open || this.freed || this.rush || this.finger || this.flying.size || this.box.round < 0.5 || this.o.pure || calm()) return;
    this.stir -= dt;
    if (this.stir > 0) return;
    this.stir = 3.5 + 3 * Math.random();
    this.squashV -= 0.85;
    this.spin += (Math.random() < 0.5 ? -1 : 1) * 0.5;
  }

  /** The box falls onto the ground, softly squashed. */
  /** The camera comes, the egg falls out of the sky. */
  private film(dt: number): void {
    if (this.intro > 0) this.intro = Math.max(0, this.intro - dt / 2);
    this.arrive(dt);
  }

  private arrive(dt: number): void {
    if (!this.landed && this.intro > 0.52) {
      this.box.lift = 60; // still above the clouds
      return;
    }
    if (!this.landed) {
      if (calm()) this.drop = 0;
      this.fall += 13 * dt;
      this.drop -= this.fall * dt;
      if (this.drop <= 0) {
        this.drop = 0;
        this.squashV = calm() ? 0 : -1.5;
        this.landed = true;
        this.open = true;
        this.fxLand();
        this.o.onLand(1);
        this.life.sleep(false);
      }
    }
    this.squashV += (-260 * this.squash - 15 * this.squashV) * dt;
    this.squash += this.squashV * dt;
    this.box.lift = this.drop;
  }

  private turn(dt: number): void {
    if (this.turnTo !== null) {
      const d = wrap(this.turnTo - this.yaw);
      this.yaw += d * Math.min(1, dt * 9);
      if (Math.abs(d) < 0.01) this.turnTo = null;
    } else if (!this.finger) {
      this.yaw += this.spin * dt;
      this.spin *= Math.exp(-dt * 3.2);
      if (Math.abs(this.spin) < 0.02) this.spin = 0;
    }
    this.pitch += (this.pitchTo - this.pitch) * Math.min(1, dt * 10);
    if (this.freed) this.pitchTo = 0.14;
    this.box.yaw = this.yaw;
    const h = this.board.shape.h * this.cell;
    this.box.at = [0, -1 + h / 2, 0];
  }

  /** Matrices of the arrows: at rest, pushed, shaken or in the air. */
  private fly(dt: number): void {
    const { box } = this;
    const s = this.squash;
    for (let i = 0; i < box.parts.length; i++) {
      const q = box.parts[i];
      const f = this.flying.get(i);
      const lit = this.peeked ?? this.shown;
      const peek = lit && (lit.piece === i ? 1 : lit.by === i ? 2 : 0);
      if (!f && !s && q.m[0] === 1 && !q.white && !q.red && this.hinted !== i && !peek) continue;
      const c = box.mid[i];
      let move: P3 = [0, 0, 0];
      let ang = 0;
      let axis: P3 = [0, 1, 0];
      let big = 1;
      if (f) {
        f.t += dt;
        if (f.kind === 'off') {
          const t = f.t;
          const out = box.out[i];
          const lift = 0.62 * (1 - Math.exp(-t * 14));
          const run = Math.max(0, t - 0.05);
          const go = 5 * run + 26 * run * run;
          const sink = 7 * run * run * run * 4;
          move = [0, 1, 2].map((k) => out[k] * (lift + 1.4 * run) + f.way[k] * go) as P3;
          move[1] -= sink;
          ang = f.spin * run * run * 7;
          axis = f.axis;
          big = 1 - 0.35 * clamp((t - 0.5) / 0.4, 0, 1);
          q.air = clamp(t * 9, 0, 1);
          q.white = Math.max(0, 0.5 - t * 4);
          box.setOpen(i, clamp(t / 0.22, 0, 1));
          if (t > 0.95) {
            q.hidden = true;
            this.flying.delete(i);
          }
        } else if (f.kind === 'no') {
          const k = f.t / 0.5;
          const d = 0.2 * Math.sin(Math.min(1, k * 2.4) * Math.PI) * (1 - k) + 0.035 * Math.sin(k * 40) * (1 - k);
          move = f.way.map((v) => v * d) as P3;
          q.red = Math.max(0, 1 - k * 1.1);
          if (k >= 1) this.flying.delete(i);
        } else {
          const k = f.t / 0.36;
          const d = 0.07 * Math.sin(Math.min(1, k) * Math.PI);
          move = f.way.map((v) => v * d) as P3;
          q.white = 0.4 * Math.max(0, 1 - k);
          if (k >= 1) this.flying.delete(i);
        }
      } else {
        q.white = Math.max(0, q.white - dt * 3);
        q.red = Math.max(0, q.red - dt * 3);
      }
      if (this.hinted === i) q.white = 0.35 + 0.3 * Math.sin(this.clock * 6);
      if (peek === 1 && !f) {
        q.white = 0.3;
        move = this.way(i).map((v) => v * (0.1 + 0.03 * Math.sin(this.clock * 7))) as P3;
      } else if (peek === 2 && !f) q.red = 1.35 + 0.55 * Math.sin(this.clock * 9); // (second round: was a steady 0.7: too pale to see)
      // turn around the middle, then the squash of the whole box (its feet stay on the floor)
      const [x, y, z] = axis;
      const co = Math.cos(ang);
      const si = Math.sin(ang);
      const v = 1 - co;
      const R = [co + x * x * v, x * y * v - z * si, x * z * v + y * si, y * x * v + z * si, co + y * y * v, y * z * v - x * si, z * x * v - y * si, z * y * v + x * si, co + z * z * v];
      const foot = -this.board.shape.h / 2;
      const sy = 1 + s;
      const sx = 1 / Math.sqrt(sy);
      for (let r = 0; r < 3; r++) {
        const g = r === 1 ? sy : sx;
        const t = c[r] + move[r] - big * (R[r * 3] * c[0] + R[r * 3 + 1] * c[1] + R[r * 3 + 2] * c[2]);
        q.m[r * 4] = R[r * 3] * big * g;
        q.m[r * 4 + 1] = R[r * 3 + 1] * big * g;
        q.m[r * 4 + 2] = R[r * 3 + 2] * big * g;
        q.m[r * 4 + 3] = r === 1 ? foot + (t - foot) * g : t * g;
      }
    }
    if (this.rush) {
      const r = this.rush;
      r.wait -= dt;
      while (r.wait <= 0 && r.order.length) {
        this.off(r.order.shift() as number, true);
        r.gap = Math.max(0.045, r.gap * 0.93);
        r.wait += r.gap;
      }
      if (!r.order.length && !this.freed && r.wait < -0.28) {
        this.rush = null;
        this.freed = true;
        this.fxFree();
        this.leap();
      }
    }
    if (this.board.left === 0) box.there = Math.max(0, box.there - dt * 4);
    if (!box.there && this.stage.guest && !this.flying.size && !this.o.pure) this.stage.guest = null; // (the crystal is drawn with the box)
  }

  /** The toy inside: it stands in the box and turns with it, breathes, listens, and turns round when it is found. */
  private toyStep(dt: number): void {
    const { life, pose, box } = this;
    const open = box.openness;
    if (!this.freed && open > 0.3) this.awayTo = 0;
    this.away += wrap(this.awayTo - this.away) * Math.min(1, dt * 2.2);
    life.sing(this.freed || open > 0.02 ? this.o.mouth() : 0, lips()[1]);
    life.step(dt);
    const L = life.pose;
    pose.squash = L.squash * (1 + 0.5 * this.squash);
    pose.lean = L.lean;
    pose.twist = L.twist;
    pose.seam = L.seam;
    pose.lift = L.lift + this.box.lift / this.toy.scale; // (with its egg, also while that is still above the clouds)
    if (this.freed) this.stand += wrap(0 - this.stand) * Math.min(1, dt * 6);
    else this.stand = this.yaw + this.away;
    pose.yaw = this.stand + L.yaw;
  }
  private stand = 0;

  /** It jumps for joy, turning to the player. */
  private leap(): void {
    this.stand = wrap(this.stand);
    this.life.onLand = (hard) => {
      this.life.onLand = () => {};
      this.o.onLand(hard);
      this.o.onFree();
    };
    this.life.hop(calm() ? 0.1 : 0.75, 1);
    this.life.look(0, 0.12, 2);
  }

  // ---- the arrows ---------------------------------------------------------------------

  /** The way an arrow points, in the space of the box. */
  private way(i: number): P3 {
    const p = this.board.pieces[i];
    const s = sideOf(this.board.map, this.board.map.cells[p.cells[p.cells.length - 1]].f);
    return p.dir === 0 ? (s.v.map((v) => -v) as P3) : p.dir === 1 ? s.u : p.dir === 2 ? s.v : (s.u.map((v) => -v) as P3);
  }

  private off(i: number, rush = false): void {
    this.board.take(i);
    if (this.hinted === i) this.hinted = -1;
    const way = this.way(i);
    const o = this.box.out[i];
    const axis: P3 = [way[1] * o[2] - way[2] * o[1], way[2] * o[0] - way[0] * o[2], way[0] * o[1] - way[1] * o[0]];
    const l = Math.hypot(axis[0], axis[1], axis[2]);
    this.flying.set(i, { kind: 'off', t: 0, spin: (i % 2 ? 1 : -1) * (0.7 + 0.5 * ((i * 0.37) % 1)), axis: l > 0.1 ? (axis.map((v) => v / l) as P3) : [0, 1, 0], way });
    if (!rush) this.used++;
    this.fxOff(i, rush);
    this.o.onOff(this.nth++, i, rush);
    this.o.land3?.cheer?.(rush ? 0.08 : 0.16 + 0.05 * Math.min(6, this.run)); // 5.0: the toys on the stands
  }

  /**
   * 4.0.1: the arrows the player had taken off before he left, gone at once and without a sound. An arrow that cannot
   * leave on this board ends the list: then it was kept for another board. The last arrow is never taken here.
   */
  restore(list: readonly number[]): number {
    let n = 0;
    for (const i of list) {
      if (!Number.isInteger(i) || i < 0 || i >= this.board.pieces.length || this.board.left <= 1 || !this.board.free(i)) break;
      this.board.take(i);
      this.box.parts[i].hidden = true;
      this.box.setOpen(i, 1);
      this.used++;
      this.nth++;
      n++;
    }
    return n;
  }

  /** The player touches this arrow. */
  tap(i: number): void {
    if (!this.open || this.rush || this.freed || this.board.gone[i]) return;
    this.idle = 0;
    this.hinted = -1;
    const by = this.board.blocker(i);
    if (by < 0) {
      this.lastNo = -1;
      this.shown = null;
      this.off(i);
      // it peeps out of a new hole
      const h = this.box.openness;
      if (h > 0.02) this.life.look(0, 0.1, 1.2);
      return;
    }
    const way = this.way(i);
    this.flying.set(i, { kind: 'no', t: 0, way, by });
    if (!this.flying.has(by)) this.flying.set(by, { kind: 'push', t: 0, way });
    this.fxNo(by);
    // (second round) twice on the same arrow: the player has not seen what blocks it: it stays red for a moment
    this.shown = this.lastNo === i ? { piece: i, by, t: 2.2 } : null;
    this.lastNo = i;
    this.o.onBlocked(i, by);
  }

  /** An arrow that can leave, best on a side the player sees: it glows. */
  hint(): number {
    const f = this.board.frees();
    if (!f.length) return -1;
    let best = f[0];
    let most = -9;
    for (const i of f) {
      const p = this.board.pieces[i];
      const v = this.facing(this.board.map.cells[p.cells[p.cells.length - 1]].f) + p.cells.length * 0.02;
      if (v > most) {
        most = v;
        best = i;
      }
    }
    this.hinted = best;
    const p = this.board.pieces[best];
    if (most < FLAT) this.face(this.board.map.cells[p.cells[p.cells.length - 1]].f);
    return best;
  }

  /** Everything flies off, the toy comes out. */
  release(): void {
    if (this.rush || this.freed) return;
    this.hinted = -1;
    this.spin = 0;
    this.awayTo = 0;
    this.rush = { order: this.board.rest(), wait: 0.12, gap: calm() ? 0.05 : 0.15 };
  }

  /** How much a side looks at the player: 1 straight, 0 from the edge. */
  private facing(f: number): number {
    if (f === 4) return Math.sin(this.pitch);
    const n = sideOf(this.board.map, f).n;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    return (n[2] * c - n[0] * s) * Math.cos(this.pitch);
  }

  /** Turns this side to the player (not quite straight: a corner stays in sight). */
  private face(f: number): void {
    if (f === 4) {
      this.pitchTo = 0.85;
      return;
    }
    const at = [0, -Math.PI / 2, Math.PI, Math.PI / 2][f];
    const d = wrap(this.yaw - at);
    this.turnTo = at + (d < 0 ? -0.3 : 0.3);
    this.spin = 0;
  }

  // ---- the finger ---------------------------------------------------------------------

  /** Which arrow is under a point of the page: [arrow, side], arrow -1: none. */
  pick(px: number, py: number): [number, number] {
    if (this.intro > 0) return [-1, -1]; // the camera is still on its way
    if (this.box.round > 0.01) return this.pickRound(px, py);
    const s = this.shot();
    const p = this.pitch;
    const x = (px - s.x) / (s.px * FAR);
    const y = (s.y - py) / (s.px * FAR);
    // the ray through this point, in the world ...
    const eye: P3 = [s.at[0], s.at[1] + FAR * Math.sin(p), s.at[2] + FAR * Math.cos(p)];
    const d: P3 = [x, y * Math.cos(p) - Math.sin(p) / 1, -y * Math.sin(p) - Math.cos(p)];
    // ... and in the box
    const c = Math.cos(this.yaw);
    const q = Math.sin(this.yaw);
    const turn = (v: P3): P3 => [v[0] * c - v[2] * q, v[1], v[2] * c + v[0] * q];
    const e = turn([eye[0], eye[1] - this.box.at[1], eye[2]]).map((v) => v / this.cell) as P3;
    const r = turn(d);
    const { map } = this.board;
    let near = Infinity;
    let hit: [number, number] = [-1, -1];
    for (let f = 0; f < (map.shape.lid ? 5 : 4); f++) {
      const S = sideOf(map, f);
      const rn = r[0] * S.n[0] + r[1] * S.n[1] + r[2] * S.n[2];
      if (rn >= -1e-6) continue; // seen from behind
      const h = S.o[0] * S.n[0] + S.o[1] * S.n[1] + S.o[2] * S.n[2];
      const k = (h - (e[0] * S.n[0] + e[1] * S.n[1] + e[2] * S.n[2])) / rn;
      const at = [e[0] + r[0] * k - S.o[0], e[1] + r[1] * k - S.o[1], e[2] + r[2] * k - S.o[2]];
      const u = at[0] * S.u[0] + at[1] * S.u[1] + at[2] * S.u[2];
      const v = at[0] * S.v[0] + at[1] * S.v[1] + at[2] * S.v[2];
      const W = map.wide(f);
      const H = map.high(f);
      const m = 0.35; // a finger is thick
      if (u < -m || v < -m || u > W + m || v > H + m || k > near) continue;
      const inside = u >= 0 && v >= 0 && u <= W && v <= H;
      if (!inside && hit[1] >= 0) continue;
      // the arrow of this cell, or the nearest one if the finger is on a hole beside it
      let who = -1;
      let best = 0.5;
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const cell = map.id(f, i, j);
          if (cell < 0 || this.board.owner[cell] < 0) continue;
          const dd = Math.hypot(Math.max(i - u, 0, u - i - 1), Math.max(j - v, 0, v - j - 1));
          if (dd < best) {
            best = dd;
            who = this.board.owner[cell];
          }
        }
      if (inside) near = k;
      hit = [who, f];
    }
    return hit;
  }

  /** 4.0: the same on an egg: the cell whose middle, as it is seen on the page, is nearest to the finger. */
  private pickRound(px: number, py: number): [number, number] {
    const { map } = this.board;
    const { w, h, d } = map.shape;
    const half: P3 = [w / 2, h / 2, d / 2];
    const c = Math.cos(this.yaw);
    const q = Math.sin(this.yaw);
    const s = this.shot();
    const p = this.pitch;
    const eye: P3 = [s.at[0], s.at[1] + FAR * Math.sin(p), s.at[2] + FAR * Math.cos(p)];
    const world = (e: P3): P3 => [(e[0] * c + e[2] * q) * this.cell + this.box.at[0], e[1] * this.cell + this.box.at[1], (e[2] * c - e[0] * q) * this.cell + this.box.at[2]];
    let best = 0.8 * this.cell * s.px; // a finger is thick
    let hit: [number, number] = [-1, -1];
    let flat = false;
    map.cells.forEach((cell, id) => {
      const who = this.board.owner[id];
      if (who < 0 || this.board.gone[who]) return;
      const S = sideOf(map, cell.f);
      const e = eggOf(spot(S, cell.x + 0.5, cell.y + 0.5, 0), half, this.box.round, this.box.form);
      const a = world(e);
      const b = world(eggOf(spot(S, cell.x + 0.5, cell.y + 0.5, 0.3), half, this.box.round, this.box.form));
      // seen from behind: the outside of this cell looks away from the eye
      const out: P3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const to: P3 = [eye[0] - a[0], eye[1] - a[1], eye[2] - a[2]];
      const seen = (out[0] * to[0] + out[1] * to[1] + out[2] * to[2]) / (Math.hypot(out[0], out[1], out[2]) * Math.hypot(to[0], to[1], to[2]) || 1);
      if (seen <= 0) return;
      const at = this.spotOf(a[0], a[1], a[2]);
      const far = Math.hypot(at[0] - px, at[1] - py);
      if (far < best) {
        best = far;
        hit = [who, cell.f];
        flat = seen < 0.22;
        this.pickedYaw = -Math.atan2(e[0], e[2]);
      }
    });
    this.pickedFlat = flat;
    return hit;
  }

  private down(e: PointerEvent): void {
    e.preventDefault();
    const r = this.stage.canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    if (this.finger) {
      // a second finger: the two bring the egg nearer and move it up and down; nothing is tapped
      const f = this.finger;
      if (this.two || this.freed || this.intro > 0) return;
      f.moved = true;
      this.two = { id: e.pointerId, x, y, far0: Math.max(24, Math.hypot(x - f.x, y - f.y)), near0: this.nearTo, mid0: (y + f.y) / 2, pan0: this.pan };
      this.spin = 0;
      try {
        this.stage.canvas.setPointerCapture(e.pointerId);
      } catch {
        /* the finger is gone already */
      }
      return;
    }
    this.finger = { id: e.pointerId, x, y, x0: x, y0: y, t0: performance.now(), at: performance.now(), moved: false, piece: this.pick(x, y)[0] };
    this.spin = 0;
    this.turnTo = null;
    this.idle = 0;
    try {
      this.stage.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* the finger is gone already */
    }
    this.play();
  }

  private move(e: PointerEvent): void {
    const f = this.finger;
    const r = this.stage.canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    const t = this.two;
    if (f && t && (e.pointerId === f.id || e.pointerId === t.id)) {
      if (e.pointerId === t.id) [t.x, t.y] = [x, y];
      else [f.x, f.y] = [x, y];
      this.nearTo = clamp((t.near0 * Math.hypot(t.x - f.x, t.y - f.y)) / t.far0, 1, 2.3);
      this.near = this.nearTo;
      const px = this.shot().px;
      this.pan = this.panIn(t.pan0 + ((t.y + f.y) / 2 - t.mid0) / px);
      f.at = performance.now();
      return;
    }
    if (!f || f.id !== e.pointerId) return;
    if (!f.moved) {
      if (Math.hypot(x - f.x0, y - f.y0) < TAP_PX) return;
      f.moved = true;
      this.o.onTurn();
    }
    const now = performance.now();
    const dx = x - f.x;
    const dy = y - f.y;
    const dt = Math.max(0.004, (now - f.at) / 1000);
    if (this.freed) this.life.drag(dx / (this.w * 0.28), dt);
    else {
      const a = dx / (this.w * 0.3);
      this.yaw += a;
      this.spin = this.spin * 0.6 + (a / dt) * 0.4;
      this.pitchTo = clamp(this.pitchTo + dy * 0.004, -0.04, this.board.shape.lid ? 1.05 : 0.34);
    }
    f.x = x;
    f.y = y;
    f.at = now;
  }

  /** How far up or down it may be moved: only as far as being nearer has pushed it off the page. */
  private panIn(v: number): number {
    const room = 0.5 * this.board.shape.h * this.cell * (1 - 1 / this.near);
    return clamp(v, -room, room);
  }

  private up(e: PointerEvent, ok: boolean): void {
    const f = this.finger;
    const t = this.two;
    if (f && t && (e.pointerId === f.id || e.pointerId === t.id)) {
      // one of the two is lifted: the other goes on turning, and taps nothing
      if (e.pointerId === f.id) [f.id, f.x, f.y] = [t.id, t.x, t.y];
      f.moved = true;
      f.at = performance.now();
      this.two = null;
      return;
    }
    if (!f || f.id !== e.pointerId) return;
    this.finger = null;
    const now = performance.now();
    if (f.moved) {
      if (now - f.at > 90) this.spin = 0;
      this.spin = clamp(this.spin, -9, 9);
      if (this.freed) this.life.release();
      return;
    }
    if (!ok || now - f.t0 > TAP_MS) return;
    if (this.freed) {
      this.life.poke((f.x0 - this.w / 2) / (this.w * 0.3), 0.1);
      this.o.onPoke();
      return;
    }
    const [i, side] = this.pick(f.x0, f.y0);
    // too flat to be sure which arrow is meant: it turns that side to the player (on an egg each cell looks its own way)
    if (side >= 0 && this.box.round > 0.01) {
      if (this.pickedFlat) {
        if (side === 4) this.pitchTo = 0.85;
        else {
          this.turnTo = this.pickedYaw; // exactly this cell comes to the front
          this.spin = 0;
        }
        return;
      }
    } else if (side >= 0 && this.facing(side) < FLAT) return this.face(side);
    if (i >= 0) this.tap(i);
    else if (side >= 0 && this.box.openness > 0.05) {
      this.life.poke(0, 0.1);
      this.o.onPoke();
    }
  }

  confetti(colors: readonly string[], n = 90): void {
    if (calm() || lite()) return;
    const d = new Float32Array(n * 12);
    let s = 11 + n;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.08 + 0.84 * r());
      const v = 2.6 + 4.6 * r();
      const c = lin(colors[i % colors.length]);
      d.set([(r() - 0.5) * 0.5, -0.2 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.5, this.clock + r() * 0.06, Math.cos(a) * v * 0.8, Math.sin(a) * v, (r() - 0.35) * v * 0.7, 0.034 + 0.03 * r(), c[0], c[1], c[2], r()], i * 12);
    }
    this.stage.throwBits(d);
  }

  /** Seconds since the player last did something. */
  get waiting(): number {
    return this.idle;
  }

  dispose(): void {
    if (this.gone) return;
    this.stop();
    this.gone = true;
    for (const f of this.undo) f();
    this.stage.free(this.toy.mesh);
    this.box.free();
    this.stage.guest = null;
    if (this.o.land3) this.o.land3.calm = 0; // (4.0.2: the land is shared: whoever shows it next gets it in full colour)
    this.stage.land3 = null;
    this.stage.filmed = false; // 5.0
    this.stage.lens?.drop();
    this.stage.onLost = () => {};
    this.stage.canvas.remove();
    this.fx?.dispose();
    this.fx = null;
    this.stage.rest();
  }
}
