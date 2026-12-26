// 2.1: the painting. Draws a hidden picture under the arrows, one tile per cell: neutral at
// first, then each tile pops into colour just behind the arrow that slides away. When the
// board is empty the tiles close up into one crisp image, with a small bounce and a light sweep.
//
// BoardView owns one of these for a picture board and calls draw() before the arrows and
// over() after them. No object is created per frame: all state sits in typed arrays.

import { still2d } from './back'; // 3.0.1
import { hdImage, hdReady } from './hd';
import { calm } from './motion';
import type { Picture } from './pictures';

/** Neutral colours of the tiles that are not painted yet. */
export interface TileLook {
  tile: string;
  edge: string;
  /** Strength of the halo behind the finished picture. */
  halo: number;
}

/** A tile grows into its colour in this time (soft overshoot). */
const POP_MS = 190;
/** Tiles show up from the middle when the board appears. */
const INTRO_SPREAD = 170;
const INTRO_MS = 210;
// Moments of the finale, one after another.
const FILL_MS = 240;
const CLOSE_MS = 380;
const BOUNCE_MS = 460;
const SWEEP_WAIT = 170;
const SWEEP_MS = 880;
const STARS_MS = 1200;
// The pixel picture gives way to its 3D drawing: a flash, a pop, then a shine that slides over it.
const HD_AT = 330;
const HD_MS = 460;
const SHINE_AT = 640;
const SHINE_MS = 560;
/** Side of the drawing, compared with the longer side of the picture. */
const HD_SIZE = 1.02;
/** Space around a tile and roundness of its corners, in cells. */
const GAP = 0.045;
const ROUND = 0.2;
const EDGE = 0.07;
/** A tile that is not painted yet is smaller than a painted one: clear in every colour. */
const GREY = 0.76;
/** Paint sparks and, at the end, square confetti. */
const MAX_BITS = 46;

const NEVER = Infinity;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOut(u: number): number {
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

/** 0 to 1 with a small overshoot. */
function backOut(u: number): number {
  const c = 1.9;
  const v = u - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
}

/** The same colour, darker (k < 1). */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** The picture at one pixel per cell, to be drawn bigger without smoothing. */
export function pixelImage(p: Picture, flat?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = p.w;
  c.height = p.h;
  const ctx = still2d(c); // 3.0.1
  if (ctx) {
    for (let i = 0; i < p.cells.length; i++) {
      const k = p.cells[i];
      if (!k) continue;
      ctx.fillStyle = flat ?? p.colors[k - 1];
      ctx.fillRect(i % p.w, Math.floor(i / p.w), 1, 1);
    }
  }
  return c;
}

/** One tile of the mosaic; old web views without roundRect get square corners. */
export function tilePath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  if (r > 0.4 && typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export class PicturePaint {
  /** Called once for every tile that takes its colour (tests count them). */
  tiles = 0;
  /** When each cell starts to take its colour: NEVER = still neutral, 0 = long done. */
  private readonly at: Float64Array;
  /** Cells whose colour is coming or growing. */
  private readonly pending: Int16Array;
  private pendingN = 0;
  private readonly popped: Uint8Array;
  /** Cells painted for good since the last takeFresh(). */
  private fresh: number[] = [];
  /** Cells of each colour. */
  private readonly byColor: Int16Array[] = [];
  private readonly edges: string[] = [];
  private readonly all: Int16Array;
  /** Distance from the middle, 0 to 1. */
  private readonly far: Float32Array;
  private readonly image: HTMLCanvasElement;
  private halo: HTMLCanvasElement | null = null;
  private covered = 0;
  private introT0 = 0;
  /** Time the gaps start to close (0: the board is still played). */
  private closeT0 = 0;
  private burst = false;
  private calmEnd = false;
  private readonly hd: HTMLImageElement;
  /** The drawing was here in time for the finale. */
  private hdOn = false;
  /** 3.0: a clay toy takes over: the picture stops at its closed tiles. */
  private plain = false;
  private shine: HTMLCanvasElement | null = null;
  // sparks and confetti, in cells from the top left of the picture
  private readonly bx = new Float32Array(MAX_BITS);
  private readonly by = new Float32Array(MAX_BITS);
  private readonly bvx = new Float32Array(MAX_BITS);
  private readonly bvy = new Float32Array(MAX_BITS);
  private readonly bs = new Float32Array(MAX_BITS);
  private readonly bt = new Float64Array(MAX_BITS);
  private readonly bl = new Float32Array(MAX_BITS);
  private readonly bc = new Uint8Array(MAX_BITS);
  private bitN = 0;
  /** Cells on the outline that twinkle at the end. */
  private readonly glints: number[] = [];
  // place of the picture on screen at the last draw
  private x0 = 0;
  private y0 = 0;
  private cs = 1;

  constructor(readonly pic: Picture, now: number) {
    const n = pic.cells.length;
    this.at = new Float64Array(n).fill(NEVER);
    this.popped = new Uint8Array(n);
    this.pending = new Int16Array(pic.count);
    const lists: number[][] = pic.colors.map(() => []);
    const all: number[] = [];
    this.far = new Float32Array(n);
    const cx = pic.w / 2;
    const cy = pic.h / 2;
    const max = Math.hypot(cx, cy) || 1;
    for (let i = 0; i < n; i++) {
      const k = pic.cells[i];
      if (!k) continue;
      lists[k - 1].push(i);
      all.push(i);
      this.far[i] = Math.hypot((i % pic.w) + 0.5 - cx, Math.floor(i / pic.w) + 0.5 - cy) / max;
    }
    this.all = Int16Array.from(all);
    lists.forEach((l, k) => {
      this.byColor.push(Int16Array.from(l));
      this.edges.push(shade(pic.colors[k], 0.8));
    });
    this.image = pixelImage(pic);
    this.hd = hdImage(pic.key);
    this.introT0 = calm() ? 0 : now;
    this.pickGlints();
  }

  /** Share of the picture already uncovered, 0 to 1. */
  get share(): number {
    return this.covered / this.pic.count;
  }

  /** The finale has started. */
  get closing(): boolean {
    return this.closeT0 > 0;
  }

  /** The arrow on these cells slides away: they take their colour from the tail to the head, as its tail passes. */
  leave(cells: readonly number[], t0: number, dur: number, total: number): void {
    const still = calm();
    for (let i = 0; i < cells.length; i++) {
      // The tail of a flying arrow is `total * u * u` cells along its way (see BoardView.draw).
      this.reveal(cells[i], still ? 0 : t0 + dur * Math.sqrt((i + 0.45) / total));
    }
  }

  /** Paints these cells at once, without any animation (tests, screenshots, still pictures). */
  fill(cells: readonly number[]): void {
    for (const c of cells) this.reveal(c, 0);
  }

  private reveal(c: number, when: number): void {
    if (!this.pic.cells[c] || this.at[c] !== NEVER) return;
    this.at[c] = when;
    this.covered++;
    if (when > 0) this.pending[this.pendingN++] = c;
    else {
      this.popped[c] = 1;
      this.tiles++;
      this.fresh.push(c);
    }
  }

  /**
   * The last arrow is out: cells no arrow covered fill in, then the picture closes up.
   * Returns when things happen, in ms from now, so that sounds and dialogs can follow.
   */
  finish(now: number, plain = false): { close: number; crisp: number; end: number } {
    this.plain = plain;
    this.calmEnd = calm();
    if (this.calmEnd) {
      for (let i = 0; i < this.all.length; i++) this.reveal(this.all[i], 0);
      for (let i = 0; i < this.pendingN; i++) this.at[this.pending[i]] = 0;
      this.pendingN = 0;
      this.closeT0 = 1;
      this.bitN = 0;
      return { close: 0, crisp: 0, end: 350 };
    }
    let left = 0;
    for (let i = 0; i < this.all.length; i++) {
      const c = this.all[i];
      if (this.at[c] !== NEVER) continue;
      this.reveal(c, now + 30 + this.far[c] * FILL_MS * 0.7);
      left++;
    }
    const close = left ? FILL_MS + 60 : 110;
    this.closeT0 = now + close;
    return { close, crisp: close + CLOSE_MS, end: close + CLOSE_MS + Math.max(SWEEP_WAIT + SWEEP_MS, HD_AT + SHINE_AT + SHINE_MS) };
  }

  /** Jumps to the finished picture (the player taps to go on). */
  skip(now: number): void {
    if (!this.closing || this.calmEnd) return;
    this.closeT0 = Math.min(this.closeT0, now - CLOSE_MS - BOUNCE_MS - SWEEP_WAIT - SWEEP_MS - STARS_MS);
    for (let i = 0; i < this.pendingN; i++) this.at[this.pending[i]] = 0;
  }

  // ---- drawing --------------------------------------------------------------
  // Between the arrival of the board and the finale, BoardView keeps the tiles that stand still on a canvas of
  // their own: still() paints them all, painted() adds the new ones, move() draws only those that are popping.

  /** The tiles arrive or close up: draw() must be used. */
  busy(now: number): boolean {
    return this.closing || (this.introT0 > 0 && now - this.introT0 < INTRO_SPREAD + INTRO_MS);
  }

  /** Strength of the plate under the tiles: it fades away while they close up. */
  plateAlpha(now: number): number {
    return this.closeT0 ? (this.calmEnd ? 0 : 1 - clamp01((now - this.closeT0) / 260)) : 1;
  }

  /**
   * 2.1: with this set, painted tiles are little cushions in 3D on a canvas over the grey ones; it adds one
   * (its middle, half its side and the radius of its corners in screen pixels, white from 0 to 1).
   */
  cushion: ((x: number, y: number, half: number, round: number, color: string, white: number, alpha: number) => void) | null = null;

  /** Adds every painted tile through `cushion`: at rest, popping, closing up, then fading behind the 3D drawing. */
  cushions(now: number): void {
    const add = this.cushion;
    if (!add) return;
    const p = this.pic;
    const cs = this.cs;
    const since = this.closeT0 ? now - this.closeT0 : -1;
    const close = since < 0 ? 0 : this.calmEnd ? 1 : easeInOut(clamp01(since / CLOSE_MS));
    const late = since - CLOSE_MS;
    let alpha = 1;
    if (this.hdOn) alpha = this.calmEnd ? 0 : 1 - clamp01((late - HD_AT) / (HD_MS * 0.42));
    if (alpha <= 0) return;
    let k = 1;
    if (close >= 1 && !this.calmEnd && late < BOUNCE_MS) {
      const u = late / BOUNCE_MS;
      k = 1 + 0.085 * Math.sin(u * Math.PI * 2.1) * (1 - u) * (1 - u) * 1.9;
    }
    const mx = this.x0 + (p.w * cs) / 2;
    const my = this.y0 + (p.h * cs) / 2;
    const half = cs * k * (0.5 - GAP * (1 - close));
    const round = cs * (0.27 - 0.12 * close);
    const sweep = this.hdOn || this.calmEnd || close < 1 ? -1 : (late - SWEEP_WAIT) / SWEEP_MS;
    const band = 3.4;
    const front = sweep > 0 && sweep < 1 ? -band + (p.w + p.h * 0.55 + band * 2) * (0.35 * sweep + 0.65 * sweep * sweep * (3 - 2 * sweep)) : NEVER;
    for (let i = 0; i < this.all.length; i++) {
      const c = this.all[i];
      if (!this.popped[c]) continue;
      const cx = (c % p.w) + 0.5;
      const cy = Math.floor(c / p.w) + 0.5;
      const u = (now - this.at[c]) / POP_MS;
      let s = half;
      let white = 0;
      if (u < 1) {
        s = half * (0.35 + 0.65 * backOut(Math.max(0, u)));
        white = 0.75 * (1 - u) * (1 - u);
      }
      if (front !== NEVER) {
        const d = Math.abs(cx + cy * 0.55 - front) / band;
        if (d < 1) white = Math.max(white, 0.8 * (1 - d) * Math.sqrt(1 - d));
      }
      add(mx + (this.x0 + cx * cs - mx) * k, my + (this.y0 + cy * cs - my) * k, s, Math.min(round, s * 0.6), p.colors[p.cells[c] - 1], white, alpha);
    }
  }

  /** The cells painted for good since the last call. */
  takeFresh(): number[] {
    const f = this.fresh;
    if (f.length) this.fresh = [];
    return f;
  }

  /** Every tile that stands still: the grey ones (also under those that are popping), then the painted ones. */
  still(ctx: CanvasRenderingContext2D, x0: number, y0: number, cs: number, look: TileLook, now: number): void {
    const s = cs * (1 - 2 * GAP) * GREY;
    const o = (cs - s) / 2;
    const grey: number[] = [];
    const done: number[] = [];
    for (let i = 0; i < this.all.length; i++) {
      const c = this.all[i];
      if (this.popped[c] && now - this.at[c] >= POP_MS) done.push(c);
      else grey.push(c);
    }
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (const c of grey) tilePath(ctx, x0 + (c % this.pic.w) * cs + o, y0 + Math.floor(c / this.pic.w) * cs + o + (pass ? 0 : cs * EDGE), s, s, cs * ROUND);
      ctx.fillStyle = pass ? look.tile : look.edge;
      ctx.fill();
    }
    this.painted(ctx, x0, y0, cs, done);
  }

  /** These cells in their colour, with a darker lower edge. */
  painted(ctx: CanvasRenderingContext2D, x0: number, y0: number, cs: number, cells: readonly number[]): void {
    if (this.cushion) return;
    const gap = cs * GAP;
    const size = cs - 2 * gap;
    const e = cs * EDGE;
    for (let k = 0; k < this.byColor.length; k++) {
      const list = cells.filter((c) => this.pic.cells[c] === k + 1);
      if (!list.length) continue;
      for (let pass = e > 0.3 ? 0 : 1; pass < 2; pass++) {
        ctx.beginPath();
        for (const c of list) tilePath(ctx, x0 + (c % this.pic.w) * cs + gap, y0 + Math.floor(c / this.pic.w) * cs + gap + (pass ? 0 : e), size, size, cs * ROUND);
        ctx.fillStyle = pass ? this.pic.colors[k] : this.edges[k];
        ctx.fill();
      }
    }
  }

  /** Only what moves while the board is played. True while something does. */
  move(ctx: CanvasRenderingContext2D, x0: number, y0: number, cs: number, now: number): boolean {
    this.x0 = x0;
    this.y0 = y0;
    this.cs = cs;
    this.settle(now);
    const gap = cs * GAP;
    this.pops(ctx, now, cs - 2 * gap, cs * ROUND);
    return this.pendingN > 0 || this.bitN > 0;
  }

  /** Tiles that are popping: bigger than their place for a moment, and white hot at first. */
  private pops(ctx: CanvasRenderingContext2D, now: number, size: number, r: number): void {
    if (this.cushion) return;
    const cs = this.cs;
    for (let i = 0; i < this.pendingN; i++) {
      const c = this.pending[i];
      const u = (now - this.at[c]) / POP_MS;
      if (u < 0 || u >= 1) continue;
      const s = size * (0.35 + 0.65 * backOut(u));
      const o = (cs - s) / 2;
      ctx.fillStyle = this.pic.colors[this.pic.cells[c] - 1];
      ctx.beginPath();
      tilePath(ctx, this.x0 + (c % this.pic.w) * cs + o, this.y0 + Math.floor(c / this.pic.w) * cs + o, s, s, r);
      ctx.fill();
      ctx.globalAlpha = 0.75 * (1 - u) * (1 - u);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /** Tiles, halo and finished image. `x0`, `y0`: top left of the picture; `cs`: size of a cell. True while something moves. */
  draw(ctx: CanvasRenderingContext2D, x0: number, y0: number, cs: number, look: TileLook, now: number, dpr: number): boolean {
    this.x0 = x0;
    this.y0 = y0;
    this.cs = cs;
    this.settle(now);
    const since = this.closeT0 ? now - this.closeT0 : -1;
    const close = since < 0 ? 0 : this.calmEnd ? 1 : easeInOut(clamp01(since / CLOSE_MS));
    if (close >= 1) {
      this.crisp(ctx, look, since - CLOSE_MS, dpr);
      return !this.calmEnd && since < CLOSE_MS + SWEEP_WAIT + Math.max(SWEEP_MS, STARS_MS);
    }
    if (close > 0) {
      this.glow(ctx, look.halo * close, 1);
      // The image comes in under the gaps, so that no seam shows while they close.
      ctx.globalAlpha = close * close;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.image, x0, y0, cs * this.pic.w, cs * this.pic.h);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 1;
    }
    const introAge = this.introT0 ? now - this.introT0 : NEVER;
    const intro = introAge < INTRO_SPREAD + INTRO_MS;
    const gap = cs * GAP * (1 - close);
    const size = cs - 2 * gap;
    const r = cs * ROUND * (1 - close);
    const e = cs * EDGE * (1 - close);
    // Neutral tiles: a darker lower edge first, then the face.
    if (this.covered < this.pic.count || this.pendingN) {
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let i = 0; i < this.all.length; i++) {
          const c = this.all[i];
          if (this.popped[c] && now - this.at[c] > POP_MS * 0.5) continue;
          let k = 1;
          if (intro) {
            k = clamp01((introAge - this.far[c] * INTRO_SPREAD) / INTRO_MS);
            if (k <= 0) continue;
            k = backOut(k);
          }
          const s = size * k * GREY;
          const o = (cs - s) / 2;
          tilePath(ctx, x0 + (c % this.pic.w) * cs + o, y0 + Math.floor(c / this.pic.w) * cs + o + (pass ? 0 : e), s, s, r * k);
        }
        ctx.fillStyle = pass ? look.tile : look.edge;
        ctx.fill();
      }
    }
    // Painted tiles, one path per colour.
    for (let k = 0; !this.cushion && k < this.byColor.length; k++) {
      const list = this.byColor[k];
      for (let pass = e > 0.3 ? 0 : 1; pass < 2; pass++) {
        let any = false;
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (!this.popped[c] || now - this.at[c] < POP_MS) continue;
          any = true;
          tilePath(ctx, x0 + (c % this.pic.w) * cs + gap, y0 + Math.floor(c / this.pic.w) * cs + gap + (pass ? 0 : e), size, size, r);
        }
        if (!any) break;
        ctx.fillStyle = pass ? this.pic.colors[k] : this.edges[k];
        ctx.fill();
      }
    }
    this.pops(ctx, now, size, r);
    return this.pendingN > 0 || intro || this.closing || this.bitN > 0;
  }

  /** Tiles whose time has come: a spark or two, and off the waiting list once grown. */
  private settle(now: number): void {
    for (let i = this.pendingN - 1; i >= 0; i--) {
      const c = this.pending[i];
      const age = now - this.at[c];
      if (age < 0) continue;
      if (!this.popped[c]) {
        this.popped[c] = 1;
        this.tiles++;
        if (!this.closing && age < 200) this.splash(c, now);
      }
      if (age >= POP_MS) {
        this.pending[i] = this.pending[--this.pendingN];
        this.fresh.push(c);
      }
    }
  }

  /** The finished picture: one image, a bounce, a pixel light that sweeps across, a few glints. */
  private crisp(ctx: CanvasRenderingContext2D, look: TileLook, since: number, dpr: number): void {
    const p = this.pic;
    if (!this.burst) {
      this.burst = true;
      if (!this.calmEnd && since < 200) this.confetti();
    }
    if (!this.hdOn && !this.plain && hdReady(this.hd) && (this.calmEnd || since < HD_AT)) this.hdOn = true;
    const age = this.calmEnd ? NEVER : since - HD_AT;
    if (this.hdOn && age >= HD_MS * 0.4) {
      this.drawing(ctx, look, since, age);
      return;
    }
    let k = 1;
    if (!this.calmEnd && since < BOUNCE_MS) {
      const u = since / BOUNCE_MS;
      k = 1 + 0.085 * Math.sin(u * Math.PI * 2.1) * (1 - u) * (1 - u) * 1.9;
    }
    this.glow(ctx, look.halo, k);
    // Whole device pixels, so that every cell is sharp.
    const cs = this.cs * k;
    const snap = (v: number) => Math.round(v * dpr) / dpr;
    const x0 = snap(this.x0 + ((this.cs - cs) * p.w) / 2);
    const y0 = snap(this.y0 + ((this.cs - cs) * p.h) / 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.image, x0, y0, snap(cs * p.w), snap(cs * p.h));
    ctx.imageSmoothingEnabled = true;
    if (this.calmEnd || this.plain) return;
    if (this.hdOn) {
      if (age > 0) this.drawing(ctx, look, since, age);
      return;
    }
    const u = (since - SWEEP_WAIT) / SWEEP_MS;
    if (u > 0 && u < 1) {
      // The light moves cell by cell, like the picture itself.
      const slope = 0.55;
      const band = 3.4;
      const front = -band + (p.w + p.h * slope + band * 2) * (0.35 * u + 0.65 * u * u * (3 - 2 * u));
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < this.all.length; i++) {
        const c = this.all[i];
        const x = c % p.w;
        const y = Math.floor(c / p.w);
        const d = Math.abs(x + 0.5 + (y + 0.5) * slope - front) / band;
        if (d >= 1) continue;
        ctx.globalAlpha = 0.8 * (1 - d) * Math.sqrt(1 - d);
        const X = snap(x0 + x * cs);
        const Y = snap(y0 + y * cs);
        ctx.fillRect(X, Y, snap(x0 + (x + 1) * cs) - X, snap(y0 + (y + 1) * cs) - Y);
      }
      ctx.globalAlpha = 1;
    }
    this.twinkle(ctx, since, x0, y0, cs);
  }

  /** Glints just outside the outline, one after another. */
  private twinkle(ctx: CanvasRenderingContext2D, since: number, x0: number, y0: number, cs: number): void {
    const p = this.pic;
    for (let i = 0; i < this.glints.length; i++) {
      const v = (since - 100 - i * 170) / 560;
      if (v <= 0 || v >= 1) continue;
      const c = this.glints[i];
      const gx = (c % p.w) + 0.5;
      const gy = Math.floor(c / p.w) + 0.5;
      const away = 0.95 / (Math.hypot(gx - p.w / 2, gy - p.h / 2) || 1);
      this.glint(
        ctx,
        x0 + (gx + (gx - p.w / 2) * away) * cs,
        y0 + (gy + (gy - p.h / 2) * away) * cs,
        cs * (0.42 + 0.3 * (i % 2)) * Math.sin(v * Math.PI),
      );
    }
  }

  /** The 3D drawing of the picture: it pops out of a flash of light, then a shine slides over it. */
  private drawing(ctx: CanvasRenderingContext2D, look: TileLook, since: number, age: number): void {
    const p = this.pic;
    const X = this.x0 + (p.w * this.cs) / 2;
    const Y = this.y0 + (p.h * this.cs) / 2;
    const side = Math.max(p.w, p.h) * this.cs * (p.hd ?? HD_SIZE); // 3.0
    const u = clamp01(age / HD_MS);
    if (u >= 0.4) this.glow(ctx, look.halo * 1.25, 1.12);
    const s = side * (u < 1 ? 0.55 + 0.45 * backOut(u) : 1);
    ctx.globalAlpha = clamp01(u * 3.2);
    ctx.drawImage(this.hd, X - s / 2, Y - s / 2, s, s);
    ctx.globalAlpha = 1;
    if (this.calmEnd) return;
    if (u < 1) {
      // The flash: strongest in the middle of the change.
      const f = Math.sin(Math.min(1, u * 1.15) * Math.PI);
      if (f > 0) {
        const r = side * (0.5 + 0.35 * u);
        const g = ctx.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, `rgba(255,255,255,${0.95 * f})`);
        g.addColorStop(0.5, `rgba(255,255,255,${0.55 * f})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(X - r, Y - r, 2 * r, 2 * r);
      }
    }
    const v = (since - SHINE_AT) / SHINE_MS;
    if (v > 0 && v < 1) this.shineOver(ctx, v, X, Y, s);
    this.twinkle(ctx, since - 160, this.x0, this.y0, this.cs);
  }

  /** A band of light that only touches the drawing. */
  private shineOver(ctx: CanvasRenderingContext2D, v: number, X: number, Y: number, s: number): void {
    const n = 360;
    const c = this.shine ?? document.createElement('canvas');
    if (!this.shine) {
      c.width = c.height = n;
      this.shine = c;
    }
    const g = c.getContext('2d');
    if (!g) return;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, n, n);
    g.drawImage(this.hd, 0, 0, n, n);
    g.globalCompositeOperation = 'source-in';
    const e = v * v * (3 - 2 * v);
    const m = -n * 0.35 + e * n * 2.1;
    const band = g.createLinearGradient(m - 90, 0, m + 90, 70);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band;
    g.fillRect(0, 0, n, n);
    ctx.drawImage(c, X - s / 2, Y - s / 2, s, s);
  }

  private glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const t = r * 0.2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5);
    ctx.lineTo(x + t, y - t);
    ctx.lineTo(x + r * 1.5, y);
    ctx.lineTo(x + t, y + t);
    ctx.lineTo(x, y + r * 1.5);
    ctx.lineTo(x - t, y + t);
    ctx.lineTo(x - r * 1.5, y);
    ctx.lineTo(x - t, y - t);
    ctx.closePath();
    ctx.fill();
  }

  /** Soft light of the picture's main colour behind it. */
  private glow(ctx: CanvasRenderingContext2D, alpha: number, k: number): void {
    if (alpha <= 0) return;
    if (!this.halo) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = still2d(c); // 3.0.1
      if (g) {
        const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
        const m = parseInt(this.pic.main.slice(1), 16);
        const rgb = `${m >> 16},${(m >> 8) & 255},${m & 255}`;
        grad.addColorStop(0, `rgba(${rgb},0.95)`);
        grad.addColorStop(0.45, `rgba(${rgb},0.42)`);
        grad.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
      }
      this.halo = c;
    }
    const s = (this.pic.w + this.pic.h) * this.cs * 0.9 * k;
    const X = this.x0 + (this.pic.w * this.cs) / 2;
    const Y = this.y0 + (this.pic.h * this.cs) / 2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.halo, X - s / 2, Y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }

  /** Paint sparks and confetti, above the arrows. True while some are flying. */
  over(ctx: CanvasRenderingContext2D, now: number): boolean {
    for (let i = this.bitN - 1; i >= 0; i--) {
      const age = now - this.bt[i];
      if (age >= this.bl[i]) {
        this.drop(i);
        continue;
      }
      if (age < 0) continue;
      const s = age / 1000;
      const u = age / this.bl[i];
      const x = this.bx[i] + this.bvx[i] * s;
      const y = this.by[i] + this.bvy[i] * s + 17 * s * s;
      const size = this.bs[i] * this.cs * (1 - u * 0.45);
      ctx.globalAlpha = u < 0.55 ? 1 : (1 - u) / 0.45;
      ctx.fillStyle = this.pic.colors[this.bc[i]];
      ctx.fillRect(this.x0 + x * this.cs - size / 2, this.y0 + y * this.cs - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    return this.bitN > 0;
  }

  // ---- sparks ----------------------------------------------------------------

  private drop(i: number): void {
    const j = --this.bitN;
    if (i === j) return;
    this.bx[i] = this.bx[j];
    this.by[i] = this.by[j];
    this.bvx[i] = this.bvx[j];
    this.bvy[i] = this.bvy[j];
    this.bs[i] = this.bs[j];
    this.bt[i] = this.bt[j];
    this.bl[i] = this.bl[j];
    this.bc[i] = this.bc[j];
  }

  private bit(x: number, y: number, vx: number, vy: number, size: number, life: number, color: number, now: number): void {
    if (this.bitN >= MAX_BITS) return;
    const i = this.bitN++;
    this.bx[i] = x;
    this.by[i] = y;
    this.bvx[i] = vx;
    this.bvy[i] = vy;
    this.bs[i] = size;
    this.bt[i] = now;
    this.bl[i] = life;
    this.bc[i] = color;
  }

  /** A tile takes its colour: one or two tiny drops of it. */
  private splash(c: number, now: number): void {
    const x = (c % this.pic.w) + 0.5;
    const y = Math.floor(c / this.pic.w) + 0.5;
    const n = Math.random() < 0.45 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 2.2 + Math.random() * 3.4;
      this.bit(x + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, Math.cos(a) * v, Math.sin(a) * v - 2.6, 0.13 + Math.random() * 0.12, 300 + Math.random() * 190, this.pic.cells[c] - 1, now);
    }
  }

  /** Square confetti in the colours of the picture, from its outline outwards. */
  private confetti(): void {
    const now = performance.now();
    const p = this.pic;
    const rim: number[] = [];
    for (let i = 0; i < this.all.length; i++) if (this.onRim(this.all[i])) rim.push(this.all[i]);
    for (let i = 0; i < 38; i++) {
      const c = rim[Math.floor(Math.random() * rim.length)];
      const x = (c % p.w) + 0.5;
      const y = Math.floor(c / p.w) + 0.5;
      const a = Math.atan2(y - p.h / 2, x - p.w / 2) + (Math.random() - 0.5) * 0.7;
      const v = 5 + Math.random() * 9;
      this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v - 4.5, 0.22 + Math.random() * 0.3, 700 + Math.random() * 520, p.cells[c] - 1, now + Math.random() * 60);
    }
  }

  private onRim(c: number): boolean {
    const p = this.pic;
    const x = c % p.w;
    const y = Math.floor(c / p.w);
    return x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1 || !p.cells[c - 1] || !p.cells[c + 1] || !p.cells[c - p.w] || !p.cells[c + p.w];
  }

  /** Four cells spread around the outline, always the same for a picture. */
  private pickGlints(): void {
    const p = this.pic;
    for (const a of [-2.35, -0.7, 2.5, 0.55]) {
      let best = -1;
      let far = -1;
      for (let i = 0; i < this.all.length; i++) {
        const c = this.all[i];
        const x = (c % p.w) + 0.5 - p.w / 2;
        const y = Math.floor(c / p.w) + 0.5 - p.h / 2;
        const d = x * Math.cos(a) + y * Math.sin(a);
        if (d > far) {
          far = d;
          best = c;
        }
      }
      if (best >= 0 && this.glints.indexOf(best) < 0) this.glints.push(best);
    }
  }
}
