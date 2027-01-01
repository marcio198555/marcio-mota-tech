// 3.0: clay toys on the screen: one canvas for the whole game that moves to where a toy is shown (the wake-up after a
// picture, the album, the demo page). It knows the camera, the finger, the clock and how fast this phone is.
//
// A slow phone draws fewer pixels; a toy that is left alone falls asleep and costs nothing any more; when the toy
// leaves, its memory goes too. Without WebGL 2 (or if the app died twice while a toy was starting) toysWork() is false
// and the game shows its pictures as before.

import { settling } from './back'; // 3.0.1
import { Pace, chip, fullChip, less, meetChip, slower } from './chip'; // 5.0
import { onSpare } from './kept';
import { goLite, lite } from './lite';
import { calm } from './motion';
import { canUnpack, loadToy, toyInfo } from './toy-data';
import type { ToyData } from './toy-data';
import { Life } from './toy-moves';
import { STUDIO, ToyStage, lin } from './toy3d';
import type { Actor, Camera, ToyMesh } from './toy3d';

const GUARD = 'fletch.toy';
const NO_CHIP = /swiftshader|llvmpipe|softpipe|software|emulator|basic render/i;
/** Distance of the camera: near enough for real depth. */
const FAR = 7.4;
/** 5.0: the lens and the shadows of the lands on this phone (lens.ts: 2 everything, 1 no blur, 0 none). */
export const filmLevel = (): number => (lite() ? 0 : modest() && !keep ? Math.min(1, chip().film) : chip().film);
/** 5.0: pixels of the screen for one of the page. */
export const sharpNow = (): number => Math.min(window.devicePixelRatio || 1, lite() ? 1 : modest() ? Math.min(2, chip().sharp) : chip().sharp);
/** 5.0: how large the picture of a figure may be on this phone (its longest side); `many`: several figures at once. */
export const skinFor = (many = false): number => (lite() ? 512 : modest() ? (many ? 512 : 1024) : many ? 1024 : 4096);
const modest = (): boolean => (navigator.hardwareConcurrency || 8) <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
const TAP_PX = 9;
const TAP_MS = 380;

/** The colours of the little studio: the one that differs most from the toy. */
const STAGES = ['#6A57E6', '#F0689F', '#EE9B32', '#2F9FE0', '#2FB287', '#8A6BF0'];

let shared: ToyStage | null = null;
/** 5.0: thirty pictures a second (a little less than 1/30: the clock of a screen is not exact). */
export const THIRTY = 30;
let touched = 0;
/** 5.0: nobody has touched the screen for some seconds. */
export const idle = (now: number, ms = 9000): boolean => now - touched > ms;
if (typeof window !== 'undefined' && window.addEventListener) for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(e, () => void (touched = performance.now()), { capture: true, passive: true });

/** 5.0: whose show it is right now. */
let onStage: ToyShow | null = null;
let refused = false;
/** Tests and films (?debug): any graphics chip will do, and the canvas can be read. */
let keep = false;

/** This phone shows no toys. */
export function noToys(): void {
  refused = true;
}

export function allowAnyChip(full = true): void {
  keep = true;
  if (full) fullChip(); // 5.0: whatever it costs
}

/**
 * 4.0: the stage has drawn a picture: this phone can do it. (The guard counts the starts of the stage and is cleared
 * by the first picture; a stage that never drew twice in a row is not started again for a while. Whoever draws with
 * the stage must say so, or the third start of the app would find the guard still counting.)
 */
export function stageDrew(): void {
  if (!keep) count(-1);
}

function count(add: number): number {
  try {
    const n = Number(localStorage.getItem(GUARD)) || 0;
    if (add < 0) localStorage.removeItem(GUARD);
    else if (add) localStorage.setItem(GUARD, String(n >= 6 ? 0 : n + add));
    return n;
  } catch {
    return 0;
  }
}

/** The stage, started on first use (its programs compile beside the game). Null: this phone shows no toys. */
export function toyStage(): ToyStage | null {
  if (shared || refused) return shared;
  try {
    const n = keep ? 0 : count(1);
    if (!canUnpack() || (n >= 2 && n < 6)) throw new Error('no toys here');
    const canvas = document.createElement('canvas');
    canvas.className = 'toy-canvas';
    canvas.width = canvas.height = 1;
    const stage = new ToyStage(canvas, keep);
    const info = stage.gl.getExtension('WEBGL_debug_renderer_info');
    if (!keep && info && NO_CHIP.test(String(stage.gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) throw new Error('no chip');
    meetChip(info ? String(stage.gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''); // 5.0
    if (!shared) onSpare(() => shared?.lens?.drop());
    shared = stage;
  } catch {
    refused = true;
  }
  return shared;
}

/**
 * Draws a toy once where nobody sees it: phones build their drawing programs at the first use, which takes a moment, and
 * that moment must not be the first picture of the film. Calls itself again until the programs are compiled.
 */
export function warmUp(data: ToyData, still: () => boolean, tries = 40): void {
  const stage = toyStage();
  if (!stage || !still() || stage.canvas.isConnected) return;
  try {
    if (!stage.ready()) {
      if (tries > 0) window.setTimeout(() => warmUp(data, still, tries - 1), 150);
      return;
    }
    stage.canvas.width = stage.canvas.height = 8;
    const mesh = stage.add(data);
    const pose = new Life(data).pose;
    const one = document.createElement('canvas');
    one.width = one.height = 2;
    one.getContext('2d')?.fillRect(0, 0, 2, 2);
    const cam: Camera = { eye: [0, 0, 7], look: [0, 0, 0], focal: 2 };
    stage.alpha = 1;
    stage.draw(cam, [{ mesh, pose, x: 0, z: 0, scale: 1 }]);
    stage.scenery(one, one);
    stage.draw(cam, []);
    stage.free(mesh);
    stage.rest();
  } catch {
    refused = true; // the graphics chip cannot do it: the pictures stay as they were
    shared = null;
  }
}

export function toysWork(): boolean {
  return !!toyStage();
}

const hue = (c: readonly number[]): number => Math.atan2(1.7320508 * (c[1] - c[2]), 2 * c[0] - c[1] - c[2]);

/** The colour of the studio for a toy. */
export function stageColor(key: string): string {
  const glow = toyInfo(key)?.glow ?? [1, 1, 1];
  const strong = (Math.max(...glow) - Math.min(...glow)) / (Math.max(...glow) || 1) > 0.25;
  if (!strong) return STAGES[(key.length + key.charCodeAt(0)) % STAGES.length];
  let best = STAGES[0];
  let far = -1;
  for (const s of STAGES) {
    const d = Math.abs(((hue(lin(s)) - hue(glow) + 9.42478) % 6.2831853) - 3.1415927);
    const v = Math.min(d, 2.2) + (s === STAGES[0] ? 0.25 : 0); // violet when several would do: the colour of the game
    if (v > far) {
      far = v;
      best = s;
    }
  }
  return best;
}

/** Whoever draws on the stage without a show of its own (the egg) takes it first: a show left running underneath
 * (the fox of the home screen, which the egg covers) would paint its toy into the same canvas. */
export function takeStage(): void {
  const was = onStage;
  onStage = null;
  was?.onStolen();
  was?.stop();
}

export interface ShownToy extends Actor {
  key: string;
  life: Life;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the camera looks: a point, how far from it, how steeply from above, and where on the screen the point appears. */
export interface Shot {
  at: [number, number, number];
  far: number;
  pitch: number;
  /** In pixels of the page. */
  x: number;
  y: number;
  /** Pixels of the page for one unit of the toy at that point. */
  px: number;
}

export class ToyShow {
  readonly stage: ToyStage;
  readonly toys: ShownToy[] = [];
  readonly props: Actor[] = [];
  /** Seconds since the show began. */
  clock = 0;
  /** 5.0: a race never becomes the light version of the game: told that the phone is slow, it leaves things out itself. */
  onSlow: (() => boolean) | null = null;
  /** 5.0: nothing here needs every picture of the screen while nobody touches it (the garage, the island without a game). */
  restful: () => boolean = () => false;
  /** 5.0: something is being loaded: a late picture says nothing about the phone. */
  quiet = false;
  private readonly pace = new Pace();
  private readonly born = performance.now();
  /** Races and island on the weakest phones: fewer pixels than the page has. */
  private coarse = 1;
  shot: Shot = { at: [0, 0, 0], far: FAR, pitch: 0.1, x: 0, y: 0, px: 100 };
  /** Called before every picture, `dt` seconds after the last one. */
  onFrame: (dt: number) => void = () => {};
  /** Called when a toy is touched (true: tapped, false: taken by the finger). */
  onTouch: (toy: ShownToy, tap: boolean) => void = () => {};
  /** The graphics chip was gone and has come back: textures that others gave to the stage must go there again. */
  onBack: () => void = () => {};
  /** Called now and then while all toys sleep and nothing is drawn. */
  onNap: () => void = () => {};
  /** 5.0: another show needs the stage (there is only one): this one must go. */
  onStolen: () => void = () => {};
  /** A touch while the finger may not play yet. */
  onTap: () => void = () => {};
  /** The finger may play with the toys. */
  open = true;
  private raf = 0;
  private last = 0;
  private w = 1;
  private h = 1;
  private sharp = 1;
  private seen = 0;
  private gone = false;
  private finger: { id: number; x: number; y: number; t0: number; moved: boolean; toy: ShownToy | null; at: number } | null = null;
  /** How far the finger may tilt the view. */
  tiltMost = 0.62;
  private tilt = 0;
  private tiltTo = 0;
  private readonly undo: (() => void)[] = [];

  constructor(
    readonly host: HTMLElement,
    stage: ToyStage,
  ) {
    this.stage = stage;
    onStage?.onStolen();
    onStage = this;
    const c = stage.canvas;
    host.append(c);
    this.sharp = sharpNow();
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
      // the chip has come back: everything goes there again
      for (const t of [...this.props, ...this.toys]) t.mesh = stage.add(t.mesh.data, t.mesh.most);
      this.onBack();
      this.play();
    };
    this.resize();
  }

  /** The size of the canvas in pixels of the page. */
  get width(): number {
    return this.w;
  }

  get height(): number {
    return this.h;
  }

  resize(): void {
    if (this.gone) return;
    const r = this.host.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    const c = this.stage.canvas;
    const W = Math.round(this.w * this.sharp);
    const H = Math.round(this.h * this.sharp);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    this.play();
  }

  add(data: ToyData, o: Partial<Actor> = {}): ShownToy {
    const life = new Life(data, this.toys.length * 13 + data.key.length + data.info.v);
    const toy: ShownToy = { key: data.key, life, pose: life.pose, mesh: this.stage.add(data, o.most ?? skinFor()), x: 0, z: 0, scale: 1, ...o };
    this.toys.push(toy);
    this.play();
    return toy;
  }

  /** Where a point of the toys' world is on the page. */
  spotOf(x: number, y: number, z: number, s: Shot = this.shot): [number, number] {
    const p = s.pitch + (s === this.shot ? this.tilt : 0);
    const [dx, dy, dz] = [x - s.at[0], y - s.at[1], z - s.at[2]];
    const far = s.far - dy * Math.sin(p) - dz * Math.cos(p);
    const k = (s.px * s.far) / Math.max(0.3, far);
    return [s.x + dx * k, s.y - (dy * Math.cos(p) - dz * Math.sin(p)) * k];
  }

  /** A thing without a life of its own. */
  prop(data: ToyData, o: Partial<Actor> = {}): Actor {
    const pose = new Life(data).pose;
    const thing: Actor = { mesh: this.stage.add(data), pose, x: 0, z: 0, scale: 1, ...o };
    this.props.push(thing);
    return thing;
  }

  /** The best shot of toys that stand between `left` and `right`, up to `top`, in this part of the page. */
  frame(free: Box, left: number, right: number, top: number, low = -1): Shot {
    const px = Math.min((free.w * 0.94) / (right - left), (free.h * 0.9) / (top - low + 0.32));
    return { at: [(left + right) / 2, (top + low) / 2, 0], far: FAR, pitch: 0.12, x: free.x + free.w / 2, y: free.y + free.h * 0.52, px };
  }

  /** The same for one toy, with room to turn and to hop. `feet`: where it stands on the page. */
  frameToy(free: Box, toy: ShownToy, low = -1, feet = 0): Shot {
    const { lo, hi } = toy.mesh.data.info;
    const wide = Math.max(Math.abs(lo[0]), Math.abs(hi[0]), Math.abs(lo[2]) * 0.92, Math.abs(hi[2]) * 0.92, 0.7) + 0.06;
    const shot = this.frame(free, -wide, wide, Math.max(hi[1], 0.5) + 0.12, low);
    if (feet) shot.y += feet - this.spotOf(0, -1, 0, shot)[1];
    return shot;
  }

  camera(): Camera {
    const s = this.shot;
    const p = s.pitch + this.tilt;
    this.stage.shift = [(2 * s.x) / this.w - 1, 1 - (2 * s.y) / this.h];
    return {
      eye: [s.at[0], s.at[1] + s.far * Math.sin(p), s.at[2] + s.far * Math.cos(p)],
      look: s.at,
      focal: (s.px * s.far) / this.h,
    };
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
    const lazy = this.toys.length > 0 && this.toys.every((t) => t.life.lazy) && !this.finger && Math.abs(this.tilt - this.tiltTo) < 0.002;
    // Standing about needs thirty pictures a second, whatever the screen can show (60, 90, 120).
    const slow = lazy || (this.restful() && idle(now));
    if (slow && dt < THIRTY) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.last = now;
    if (!slow && !keep) this.measure(dt);
    this.step(Math.min(dt, 80) / 1000);
    if (this.gone) return;
    if (this.toys.length && this.toys.every((t) => t.life.still) && !this.finger) {
      this.nap(); // all asleep
      return;
    }
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private nap(): void {
    window.setTimeout(() => {
      if (this.gone || this.raf) return;
      this.onNap();
      this.nap();
    }, 400);
  }

  /** Shows the picture `dt` seconds later. */
  step(dt: number): void {
    this.clock += dt;
    this.onFrame(dt);
    if (this.gone) return;
    this.tilt += (this.tiltTo - this.tilt) * Math.min(1, dt * 9);
    if (!this.finger) this.tiltTo *= Math.exp(-dt * 1.4);
    for (const t of this.toys) t.life.step(dt);
    if (this.stage.ready()) {
      this.stage.draw(this.camera(), this.props.length ? [...this.props, ...this.toys] : this.toys, this.clock);
      if (!this.seen++ && !keep) count(-1);
    }
  }

  /** A phone that cannot follow gets a simpler picture, in the order in which it is seen least (chip.ts). */
  private measure(dt: number): void {
    if (this.quiet || settling() || this.seen < 3 || (this.seen < 8 && performance.now() - this.born < 1500)) return this.pace.wait(1); // 3.0.1
    const steps = this.pace.add(dt);
    if (!steps) return;
    for (let n = steps; n > 0; n--) {
      // the scene leaves something out itself: fewer flowers, fewer leaves, before everything gets coarse
      if (chip().sharp <= 1.65 && (this.onSlow?.() || (!this.onSlow && this.stage.land3?.thinner?.()))) continue;
      if (less(chip())) slower(1);
      else if (this.onSlow && this.coarse > 0.76) this.coarse = Math.max(0.75, this.coarse * 0.86);
      else {
        if (!this.onSlow && !lite()) goLite();
        break;
      }
    }
    this.sharp = sharpNow() * this.coarse;
    this.resize();
  }

  // ---- the finger ---------------------------------------------------------------------

  /** Place on the toys' plane under a point of the page. */
  private spot(e: PointerEvent): [number, number] {
    const r = this.stage.canvas.getBoundingClientRect();
    const s = this.shot;
    return [s.at[0] + (e.clientX - r.left - s.x) / s.px, s.at[1] - (e.clientY - r.top - s.y) / s.px];
  }

  private under(x: number, y: number): ShownToy | null {
    let best: ShownToy | null = null;
    let near = 1;
    for (const t of this.toys) {
      const { lo, hi } = t.mesh.data.info;
      const foot = (t.y ?? -1) + t.pose.lift * t.scale;
      const mid = foot + ((lo[1] + hi[1]) / 2 + 1) * t.scale;
      const d = Math.hypot((x - t.x) / (Math.max(hi[0], -lo[0], 0.6) * t.scale + 0.12), (y - mid) / (((hi[1] - lo[1]) / 2) * t.scale + 0.12));
      if (d < near * 1.18) {
        near = Math.min(near, d);
        best = t;
      }
    }
    return best;
  }

  private look(x: number, y: number, secs: number): void {
    for (const t of this.toys) t.life.look((x - t.x) / t.scale, (y - (t.y ?? -1)) / t.scale - 1.1, secs);
  }

  private down(e: PointerEvent): void {
    e.preventDefault();
    if (!this.open) return this.onTap();
    if (this.finger) return;
    const [x, y] = this.spot(e);
    const alone = this.toys.length === 1 ? this.toys[0] : null;
    this.finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false, toy: this.under(x, y) ?? alone, at: performance.now() };
    try {
      this.stage.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* the finger is gone already */
    }
    this.look(x, y, 1);
    this.play();
  }

  private move(e: PointerEvent): void {
    if (!this.open) return;
    const [x, y] = this.spot(e);
    const f = this.finger;
    if (!f) {
      if (e.pointerType === 'mouse') this.look(x, y, 0.8);
      this.play();
      return;
    }
    if (f.id !== e.pointerId) return;
    this.look(x, y, 1);
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    if (!f.moved) {
      if (Math.hypot(dx, dy) < TAP_PX) return;
      f.moved = true;
      f.toy?.life.grab();
      if (f.toy) this.onTouch(f.toy, false);
    }
    const now = performance.now();
    if (f.toy) f.toy.life.drag(dx / (this.shot.px * f.toy.scale * 0.74), (now - f.at) / 1000);
    if (this.toys.length === 1) this.tiltTo = Math.max(-0.1, Math.min(this.tiltMost, this.tiltTo + dy * 0.0042));
    f.x = e.clientX;
    f.y = e.clientY;
    f.at = now;
    this.play();
  }

  private up(e: PointerEvent, ok: boolean): void {
    const f = this.finger;
    if (!f || f.id !== e.pointerId) return;
    this.finger = null;
    if (f.moved) {
      if (performance.now() - f.at > 90) f.toy?.life.drag(0, 0.02); // it was held still before
      f.toy?.life.release();
    } else if (ok && f.toy && performance.now() - f.t0 < TAP_MS) {
      const [x, y] = this.spot(e);
      const t = this.under(x, y);
      if (t) {
        t.life.poke((x - t.x) / t.scale, (y - (t.y ?? -1)) / t.scale - 1.1);
        this.onTouch(t, true);
      }
    }
    this.play();
  }

  // ---- extras -------------------------------------------------------------------------

  /** Confetti from a point: in the air for about three seconds. Calm: none. */
  confetti(colors: readonly string[], x: number, y: number, n = 80, power = 1): void {
    if (calm() || lite()) return;
    const d = new Float32Array(n * 12);
    let s = 11 + n;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.08 + 0.84 * r());
      const v = (2.6 + 4.6 * r()) * power;
      const c = lin(colors[i % colors.length]);
      d.set([x + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.3, (r() - 0.5) * 0.5, this.clock + r() * 0.06, Math.cos(a) * v * 0.8, Math.sin(a) * v, (r() - 0.35) * v * 0.7, 0.034 + 0.03 * r(), c[0], c[1], c[2], r()], i * 12);
    }
    this.stage.throwBits(d);
  }

  /** Leaves: the canvas and the memory of the toys go. */
  dispose(): void {
    if (this.gone) return;
    this.stop();
    this.gone = true;
    if (onStage === this) onStage = null;
    for (const f of this.undo) f();
    for (const t of [...this.props, ...this.toys]) this.stage.free(t.mesh);
    this.toys.length = this.props.length = 0;
    this.stage.onLost = () => {};
    this.stage.canvas.remove();
    this.stage.canvas.style.cssText = '';
    this.stage.rest();
  }
}

/** Loads a toy that can be shown here; null when it cannot. */
export async function fetchToyData(key: string): Promise<ToyData | null> {
  if (!toyInfo(key) || !toysWork()) return null;
  try {
    return await loadToy(key);
  } catch {
    return null;
  }
}

/** The room for a toy: the light of the studio, its floor in the colour of this toy. */
export function dress(stage: ToyStage, color: string): void {
  stage.setLook({ ...STUDIO, floor: lin(color) });
}

export type { ToyMesh };
