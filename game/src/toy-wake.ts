// 3.0: the wake-up. The board is empty, its picture is painted: the tiles swell and melt into the face of a clay toy,
// the camera steps back and shows a whole little character, which lands with a squash, opens its eyes, looks at the
// player and sings the closing phrase. Then it stays: it can be turned and poked while the dialog with "Next" is there.
//
// The picture is known to sit exactly on the face of the toy (assets/toys/fit.json, tools/toys/fit.py), so the first
// picture of the film is the board itself. A tap goes straight to the end; calm(): no journey, the toy is simply there.

import { settling } from './back'; // 3.0.1
import fits from '../assets/toys/fit.json';
import { calm } from './motion';
import type { Picture } from './pictures';
import type { ToyData } from './toy-data';
import { FEET, STRIP, loadScene } from './toy-scene';
import type { Scene } from './toy-scene';
import { STAND_H, STAND_R, standData } from './toy-stand';
import { ToyShow, dress, fetchToyData, stageColor, toyStage, warmUp } from './toy-show';
import type { Box, ShownToy, Shot } from './toy-show';

const FIT = fits as unknown as Record<string, number[]>;

// Seconds from the first picture of the film.
const MELT = [0.02, 0.5];
const SWELL = [0.1, 0.5];
const GROW = [0.26, 0.7];
const ROOM = [0.12, 0.42];
const BACK = [0.1, 1.16];
const DROP = 0.8;
const EYES = 1.3;
const SING = 1.66;
const SHEET = 1.8;
/** Height from which it falls. */
const HIGH = 0.5;
const CONFETTI = ['#FFD166', '#FF7F72', '#79CCFF', '#B5E352', '#D3BDFF', '#FFFFFF'];

/** Dark pieces of confetti look like dirt. */
const bright = (hex: string): boolean => {
  const n = parseInt(hex.slice(1), 16);
  return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) > 118;
};
const part = (t: number, [a, b]: number[]): number => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = (x: number): number => x * x * (3 - 2 * x);
/** 0 to 1, a little beyond and back. */
const over = (x: number): number => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export interface WakeOptions {
  picture: Picture;
  /** Where the finished picture is on the page. */
  rect: Box;
  /** How far the mouth is open (0 to 1), asked before every picture. */
  mouth: () => number;
  /** False: the player is somewhere else, the toy goes. */
  alive: () => boolean;
  /** It has landed. */
  onLand: () => void;
  /** The toy goes: the board may show itself again. */
  onLeave: () => void;
  /** A tap before the end. */
  onTap: () => void;
}

export class WakeUp {
  private data: ToyData | null = null;
  private want = '';
  /** The landscape it will stand in, ready before it is needed. */
  private scene: Scene | null = null;
  /** Pixels per unit when it has landed. */
  private px0 = 1;
  private show: ToyShow | null = null;
  private toy: ShownToy | null = null;
  private o: WakeOptions | null = null;
  private t = 0;
  private from: Shot | null = null;
  private to: Shot | null = null;
  private free: Box | null = null;
  private moved = 1;
  private landed = false;
  private sang = false;
  private sheet: HTMLElement | null = null;
  private leaving = 0;
  /** The visit that was asked for last: one that loads late never takes the place of a later one. */
  private asked = 0;

  /** `host`: the element that holds the page of the game. */
  constructor(private readonly host: HTMLElement) {}

  /** A picture board opens: its toy, and the landscape at `url` behind it, are loaded while the player plays. */
  prepare(key: string, url = '', night = false): void {
    if (this.want === key && (this.scene?.url ?? '') === url) return;
    this.want = key;
    this.data = this.data?.key === key ? this.data : null;
    if (this.scene?.url !== url) this.scene = null;
    if (!FIT[key]) return;
    // not in the first second: the board has its own film then; 3.0.1: nor while the phone is still putting an ad away
    window.setTimeout(() => {
      if (this.want !== key) return;
      void fetchToyData(key).then((d) => {
        if (this.want === key) this.data = d;
        if (d) warmUp(d, () => this.want === key && !this.show);
        if (d && url && !this.scene)
          void loadScene(url, night).then((s) => {
            if (this.want === key) this.scene = s;
          });
      });
    }, 1200 + settling());
  }

  /** The toy of this picture can wake up right now. */
  ready(key: string): boolean {
    return !!this.data && this.data.key === key && !!toyStage()?.ready(true);
  }

  /** The toy is on the screen. */
  get on(): boolean {
    return !!this.show && !this.leaving;
  }

  /** Starts the film. Returns when it sings and when the dialog may come, in ms from now. */
  start(o: WakeOptions): { sing: number; sheet: number } {
    const data = this.data as ToyData;
    this.leave(true);
    const show = new ToyShow(this.host, toyStage() as NonNullable<ReturnType<typeof toyStage>>);
    this.show = show;
    this.o = o;
    this.t = 0;
    this.landed = false;
    this.sang = false;
    this.sheet = null;
    this.free = null;
    this.moved = 1;
    this.host.classList.add('toy-on');
    const land = this.scene;
    if (land) {
      show.stage.setLook(land.look);
      show.stage.scenery(land.soft, land.strip, STRIP, land.ground);
      show.tiltMost = 0.3; // the landscape is a picture: it cannot be seen from above
    } else dress(show.stage, stageColor(data.key));
    show.onBack = () => {
      if (this.scene) show.stage.scenery(this.scene.soft, this.scene.strip, STRIP, this.scene.ground);
      if (this.toy) this.toy.picture = undefined; // that film is over
    };
    const toy = show.add(data);
    this.toy = toy;
    toy.life.sleep(true);
    const p = o.picture;
    const px = new Uint8Array(p.w * p.h * 4);
    p.colors.forEach((c, k) => {
      const n = parseInt(c.slice(1), 16);
      for (let i = 0; i < p.cells.length; i++) if (p.cells[i] === k + 1) px.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4);
    });
    const fit = FIT[data.key];
    toy.picture = { tex: show.stage.picture(px, p.w, p.h), w: p.w, h: p.h, fit, wake: [1, 1, 1, 0] };
    const scale = o.rect.w / fit[2];
    this.to = this.shotIn(this.space());
    this.px0 = this.to.px;
    // the camera stands where the picture on the toy covers the picture on the board
    this.from = { at: [fit[0] + fit[2] / 2, fit[1] + fit[3] / 2, 0.24], far: Math.max(2.2, ((this.to.px * this.to.far) / scale) || 5), pitch: 0, x: o.rect.x + o.rect.w / 2, y: o.rect.y + o.rect.h / 2, px: scale };
    toy.life.onLand = () => {
      if (this.landed) return;
      this.landed = true;
      show.confetti([...p.colors.filter(bright), ...CONFETTI], 0, -0.2, 76, 1);
      o.onLand();
    };
    show.onFrame = (dt) => this.frame(dt);
    show.onNap = () => !o.alive() && this.leave();
    show.open = false;
    show.onTap = o.onTap;
    const c = show.stage.canvas; // the pixels underneath do not end where the toy does: a very short change
    c.style.opacity = '0';
    c.style.transitionDuration = '0.11s';
    void c.offsetWidth;
    c.style.opacity = '1';
    if (calm()) this.finish();
    this.apply();
    show.step(0);
    show.play();
    return calm() ? { sing: 350, sheet: 500 } : { sing: SING * 1000, sheet: SHEET * 1000 };
  }

  /**
   * The album: the toy on a small clay stand above the dialog. It is loaded first; without it the dialog shows the
   * picture as before. `poked`: it was tapped.
   */
  visit(key: string, o: { mouth: () => number; alive: () => boolean; poked: () => void }): void {
    const stage = FIT[key] ? toyStage() : null;
    if (!stage) return;
    this.leave(true);
    this.host.classList.add('toy-on');
    const mine = ++this.asked;
    const start = (data: ToyData | null) => {
      if (mine !== this.asked) return;
      if (this.show || !o.alive() || !data || !stage.ready(true)) {
        if (!this.show) this.host.classList.remove('toy-on'); // the picture is there instead
        return;
      }
      const show = new ToyShow(this.host, stage);
      this.show = show;
      this.t = 99;
      this.from = null;
      this.free = null;
      this.moved = 1;
      dress(stage, stageColor(key));
      stage.alpha = 1;
      show.prop(standData('#FFF1DC'));
      const toy = show.add(data, { y: STAND_H - 1, disc: STAND_R });
      this.toy = toy;
      const none = () => {};
      this.o = { ...o, picture: null as unknown as Picture, rect: { x: 0, y: 0, w: 0, h: 0 }, onLand: none, onLeave: none, onTap: none };
      show.onTouch = (_, tap) => tap && o.poked();
      show.onNap = () => !o.alive() && this.leave();
      show.onFrame = (dt) => this.frame(dt);
      toy.life.drop(calm() ? 0.01 : 0.34);
      const c = stage.canvas;
      c.style.opacity = '0';
      void c.offsetWidth;
      c.style.opacity = '1';
      show.play();
    };
    void fetchToyData(key).then(start);
  }

  /** A tap: straight to the toy that stands there and looks at the player. */
  finish(): void {
    const life = this.toy?.life;
    if (!life || !this.show || this.t >= SHEET) return;
    this.t = SHEET;
    life.face(0);
    life.sleep(false);
    if (!this.landed) life.drop(calm() ? 0.001 : 0.12);
    this.show.open = true;
  }

  /** The dialog has opened: the toy moves to the free place above it. */
  above(sheet: HTMLElement | null): void {
    this.sheet = sheet;
    this.free = null;
  }

  /** The free part of the page: above the dialog when there is one. */
  private space(): Box {
    const show = this.show as ToyShow;
    const s = this.sheet;
    const box = s?.isConnected ? (s.offsetParent as HTMLElement | null) : null;
    const top = 26;
    if (s && box && s.offsetHeight > 0) {
      // where the dialog will lie once it has slid in (the layout knows it already): the toy moves together with it
      const left = box.offsetLeft + s.offsetLeft;
      const y = box.offsetTop + s.offsetTop;
      if (left > show.width * 0.36) return { x: 8, y: top, w: left - 16, h: show.height - top - 26 }; // held sideways
      return { x: 0, y: top, w: show.width, h: Math.max(120, y - top - 6) };
    }
    return { x: 0, y: show.height * 0.1, w: show.width, h: show.height * 0.8 };
  }

  /** The toy in this part of the page: on the ground of its landscape, or in the middle of the studio. */
  private shotIn(free: Box): Shot {
    const show = this.show as ToyShow;
    const toy = this.toy as ShownToy;
    if (toy.disc) return show.frameToy(free, toy, -1);
    const sheet = !!this.sheet?.isConnected;
    return show.frameToy(free, toy, -1, sheet ? free.y + free.h - Math.min(22, free.h * 0.07) : show.height * (this.scene ? 0.885 : 0.8));
  }

  private frame(dt: number): void {
    const { show, toy, o } = this;
    if (!show || !toy || !o) return;
    if (this.leaving) {
      this.leaving += dt;
      if (this.leaving > 0.24) this.gone();
      return;
    }
    if (!o.alive()) {
      this.leave();
      return;
    }
    const was = this.t;
    this.t += dt;
    const passed = (at: number) => was < at && this.t >= at;
    if (passed(DROP)) toy.life.drop(HIGH);
    if (passed(EYES)) {
      toy.life.sleep(false);
      toy.life.look(0, 0.12, 1.2);
    }
    if (passed(SHEET)) show.open = true;
    const open = this.t > EYES ? o.mouth() : 0;
    toy.life.sing(open);
    this.sang = this.sang || open > 0;
    if (passed(SING + 0.5) && !this.sang) toy.life.hop(0.26); // nothing to sing: it hops for joy
    // the place above the dialog, looked up again while the dialog slides in
    const f = this.space();
    if (!this.free || Math.abs(f.h - this.free.h) > 1 || Math.abs(f.w - this.free.w) > 1) {
      this.free = f;
      const first = !this.from;
      this.from = this.t > BACK[1] ? { ...show.shot } : this.from;
      this.to = this.shotIn(f);
      if (first) this.from = this.to;
      this.moved = this.t > BACK[1] ? 0 : this.moved;
    }
    this.moved = Math.min(1, this.moved + dt / 0.42);
    this.apply();
  }

  /** Everything that follows from the time. */
  private apply(): void {
    const { show, toy, from, to, t } = this;
    if (!show || !toy || !from || !to) return;
    const pic = toy.picture;
    if (pic) {
      const flat = 1 - over(part(t, SWELL));
      const hide = 1 - over(part(t, GROW));
      const flash = Math.sin(Math.PI * part(t, [0, 0.46]));
      pic.wake[0] = 1 - part(t, MELT);
      pic.wake[1] = Math.max(-0.16, flat);
      pic.wake[2] = Math.max(-0.05, hide);
      pic.wake[3] = 0.42 * flash * flash;
      if (t >= GROW[1] + 0.02 && t >= MELT[1]) {
        show.stage.gl.deleteTexture(pic.tex);
        toy.picture = undefined;
      }
    }
    show.stage.alpha = ease(part(t, ROOM));
    const k = t > BACK[1] ? 1 - (1 - this.moved) ** 3 : ease(part(t, BACK)); // away from the dialog at once
    const s = show.shot;
    // the way back in equal steps of size, so that it does not start with a jerk
    const far = from.far * (to.far / from.far) ** k;
    s.at = [mix(from.at[0], to.at[0], k), mix(from.at[1], to.at[1], k), mix(from.at[2], to.at[2], k)];
    s.pitch = mix(from.pitch, to.pitch, k);
    s.x = mix(from.x, to.x, k);
    s.y = mix(from.y, to.y, k);
    s.px = from.px * (to.px / from.px) ** k;
    s.far = far;
    if (this.scene && this.o?.picture) this.placeLand();
    // it floats until it falls
    if (t < DROP) toy.life.hover = HIGH * ease(part(t, [GROW[0], DROP]));
    toy.life.blind = t < 0.36;
  }

  /** The landscape is far away: in the close-up it moves only a little; from the landing on its ground stays under the feet. */
  private placeLand(): void {
    const show = this.show as ToyShow;
    const W = show.width;
    const H = show.height;
    const feet = show.spotOf(0, -1, 0)[1];
    const end = show.spotOf(0, -1, 0, this.to as Shot)[1];
    const lock = ease(part(this.t, [0.6, 1.06]));
    const y = mix(end + (feet - end) * 0.2, feet, lock);
    const near = this.t > BACK[1] ? (show.shot.px / this.px0) ** 0.4 : 1;
    // never narrower than the screen: on a short phone the toy becomes small under the dialog
    const size = Math.max(W * 2.02, Math.max(W * 2.08, H * 1.2) * mix(1.12, 1, lock) * near);
    show.stage.landBox = [(W / 2 - size / 4) / W, (y - FEET * size) / H, size / 2 / W, size / H, FEET];
  }

  /** The toy goes (`now`: at once), and its memory with it. */
  leave(now = false): void {
    if (!this.show) return;
    if (now) return this.gone();
    if (this.leaving) return;
    this.leaving = 0.001;
    this.o?.onLeave();
    this.show.open = false;
    this.show.stage.canvas.style.opacity = '0';
    this.host.classList.remove('toy-on');
    this.show.play();
    window.setTimeout(() => this.leaving && this.gone(), 400); // a hidden page draws nothing
  }

  private gone(): void {
    this.leaving = 0;
    this.o?.onLeave();
    const pic = this.toy?.picture;
    if (pic) this.show?.stage.gl.deleteTexture(pic.tex);
    this.show?.dispose();
    this.show = null;
    this.toy = null;
    this.o = null;
    this.sheet = null;
    this.host.classList.remove('toy-on');
  }
}
