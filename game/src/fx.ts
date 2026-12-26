// 2.0: Tiny ambient particle layer used behind the board (world backdrop) and
// for the light winter snow. At most `max` shapes, ~30 images a second, nothing
// runs when calm() is on, when the screen is hidden or when the layer is off.

import { onLost2d } from './back'; // 3.0.1
import { dprUpTo, lite } from './lite'; // 2.1
import { calm } from './motion';
import type { Motif } from './worlds';

type Kind = 'fall' | 'rise' | 'drift' | 'twinkle' | 'rain';
const KIND: Record<Motif, Kind> = {
  leaves: 'fall',
  bubbles: 'rise',
  sand: 'drift',
  snow: 'fall',
  embers: 'rise',
  neon: 'drift',
  petals: 'fall',
  stars: 'twinkle',
  clouds: 'drift',
  rain: 'rain',
  sprinkles: 'fall',
  crystals: 'twinkle',
  sparkles: 'twinkle',
};

// 3.0: every floating thing is painted once, as a small picture with light and shade, and then only moved. It
// floats in one of three distances: small and slow far away, clear in the middle, large and out of focus close to
// the eye.
const BOX = 96; // pixels of such a picture; the thing itself is about 60 wide
const FAR = [0.5, 1, 2.3]; // size and speed of the three distances
const PALE = [0.6, 1, 0.5]; // and how solid they are
const painted = new Map<string, HTMLCanvasElement>();

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `c` on its way to `d` (0 to 1), with transparency. */
function between(c: string, d: string, k: number, a = 1): string {
  const [x, y] = [hex(c), hex(d)];
  return `rgba(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')},${a})`;
}

function paint(m: Motif, color: string, far: number): HTMLCanvasElement {
  const key = `${m}${color}${far}`;
  const have = painted.get(key);
  if (have) return have;
  const out = document.createElement('canvas');
  out.width = out.height = BOX;
  const c = out.getContext('2d');
  painted.set(key, out);
  if (!c) return out;
  if (far === 2 && 'filter' in c) c.filter = 'blur(4px)';
  c.translate(BOX / 2, BOX / 2);
  c.lineCap = c.lineJoin = 'round';
  const light = between(color, '#ffffff', 0.55);
  const dark = between(color, '#000000', 0.22);
  const shade = c.createLinearGradient(-18, -24, 18, 26);
  shade.addColorStop(0, light);
  shade.addColorStop(0.5, color);
  shade.addColorStop(1, dark);
  /** A soft ball of light: strong in the middle, nothing at the edge. */
  const glow = (r: number, middle: string, ring: string, edge: string, x = 0, y = 0) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, middle);
    g.addColorStop(0.45, ring);
    g.addColorStop(1, edge);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const none = between(color, color, 0, 0);
  switch (m) {
    case 'leaves': {
      const [r, g] = hex(color);
      c.fillStyle = c.strokeStyle = shade;
      c.lineWidth = 3;
      c.beginPath();
      if (r > g * 1.15) {
        // autumn: a maple leaf
        const lobes = [[165, 0.62], [205, 0.96], [270, 1.05], [335, 0.96], [375, 0.62]] as const;
        lobes.forEach(([deg, k], i) => {
          const at = (d: number, q: number): [number, number] => [Math.cos((d * Math.PI) / 180) * 27 * q, Math.sin((d * Math.PI) / 180) * 27 * q];
          if (!i) c.moveTo(...at(125, 0.3));
          c.lineTo(...at(deg - 13, k * 0.68));
          c.lineTo(...at(deg, k));
          c.lineTo(...at(deg + 13, k * 0.68));
          c.lineTo(...at(i < 4 ? (deg + lobes[i + 1][0]) / 2 : 415, i < 4 ? 0.42 : 0.3));
        });
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(0, -20);
        c.lineTo(0, 30);
      } else {
        c.moveTo(-28, 0);
        c.quadraticCurveTo(-4, -24, 28, 0);
        c.quadraticCurveTo(-4, 20, -28, 0);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(-34, 2);
        c.quadraticCurveTo(-6, -3, 18, 0);
      }
      c.strokeStyle = between(color, '#ffffff', 0.5, 0.75);
      c.lineWidth = 2.4;
      c.stroke();
      break;
    }
    case 'petals':
      c.fillStyle = shade;
      c.beginPath();
      c.moveTo(-26, 0);
      c.bezierCurveTo(-14, -24, 14, -22, 25, -7);
      c.lineTo(20, 0);
      c.lineTo(25, 7);
      c.bezierCurveTo(14, 18, -14, 18, -26, 0);
      c.fill();
      break;
    case 'bubbles': {
      const g = c.createRadialGradient(0, 0, 12, 0, 0, 27);
      g.addColorStop(0, 'rgba(255,255,255,.04)');
      g.addColorStop(0.72, between(color, '#ffffff', 0.7, 0.16));
      g.addColorStop(0.93, between(color, '#ffffff', 0.75, 0.75));
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 27, 0, 6.283);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath();
      c.ellipse(-10, -12, 7, 4, -0.7, 0, 6.283);
      c.fill();
      c.beginPath();
      c.arc(12, 13, 2.2, 0, 6.283);
      c.fill();
      break;
    }
    case 'embers':
      glow(30, 'rgba(255,250,215,1)', between(color, '#ffffff', 0.1, 0.62), none);
      break;
    case 'neon':
    case 'sprinkles':
      c.shadowColor = color;
      c.shadowBlur = m === 'neon' ? 14 : 0;
      c.strokeStyle = m === 'neon' ? between(color, '#ffffff', 0.35) : shade;
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(-18, 0);
      c.lineTo(18, 0);
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,.7)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-17, -2.6);
      c.lineTo(15, -2.6);
      c.stroke();
      break;
    case 'stars':
    case 'sparkles':
      glow(26, between(color, '#ffffff', 0.6, 0.75), between(color, '#ffffff', 0.2, 0.14), none);
      c.fillStyle = between(color, '#ffffff', 0.7);
      c.beginPath();
      c.moveTo(0, -30);
      for (let i = 1; i <= 4; i++) {
        const q = (i * Math.PI) / 2 - Math.PI / 2;
        c.quadraticCurveTo(0, 0, Math.cos(q) * 30, Math.sin(q) * 30);
      }
      c.fill();
      break;
    case 'crystals': {
      const [w, h] = [17, 28];
      const facets: [number, number[]][] = [[0.75, [0, -h, -w, -5, -3, 2]], [0.35, [0, -h, w, -5, -3, 2]], [0.12, [-w, -5, 0, h, -3, 2]], [0, [w, -5, 0, h, -3, 2]]];
      for (const [k, q] of facets) {
        c.fillStyle = k ? between(color, '#ffffff', k, 0.95) : dark;
        c.beginPath();
        c.moveTo(q[0], q[1]);
        c.lineTo(q[2], q[3]);
        c.lineTo(q[4], q[5]);
        c.fill();
      }
      break;
    }
    case 'clouds':
      for (const [x, y, r] of [[-20, 5, 20], [0, -4, 27], [21, 5, 21], [3, 9, 24]] as const) glow(r, 'rgba(255,255,255,.5)', 'rgba(255,255,255,.26)', 'rgba(255,255,255,0)', x, y);
      break;
    case 'rain': {
      const g = c.createLinearGradient(-4, -40, 0, 34);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, between(color, '#ffffff', 0.6, 0.95));
      c.strokeStyle = g;
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(4, -38);
      c.lineTo(-3, 32);
      c.stroke();
      break;
    }
    case 'sand':
      glow(15, between(color, '#ffffff', 0.45, 0.95), between(color, '#ffffff', 0.3, 0.5), none);
      break;
    default: // snow
      glow(24, 'rgba(255,255,255,1)', 'rgba(255,255,255,.72)', 'rgba(255,255,255,0)');
  }
  return out;
}

const all: Fx[] = [];
let hooked = false;

export class Fx {
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly sz: Float32Array;
  private readonly rot: Float32Array;
  private readonly ph: Float32Array;
  private readonly ci: Uint8Array;
  private readonly far: Uint8Array;
  private n = 0;
  private motif: Motif = 'snow';
  private colors: readonly string[] = ['#ffffff'];
  private w = 0;
  private h = 0;
  private wanted = false;
  private running = false;
  private raf = 0;
  private last = 0;
  private time = 0;
  /** Number of frames drawn (used by tests). */
  frames = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly max: number,
    private readonly alpha = 0.5,
  ) {
    this.ctx = canvas.getContext('2d');
    onLost2d(canvas, () => painted.clear()); // 3.0.1: the kept pictures may be empty too
    this.x = new Float32Array(max);
    this.y = new Float32Array(max);
    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.sz = new Float32Array(max);
    this.rot = new Float32Array(max);
    this.ph = new Float32Array(max);
    this.ci = new Uint8Array(max);
    this.far = new Uint8Array(max);
    all.push(this);
    if (!hooked && typeof document !== 'undefined') {
      hooked = true;
      document.addEventListener('visibilitychange', () => all.forEach((f) => f.sync()));
    }
  }

  get active(): boolean {
    return this.running;
  }

  get count(): number {
    return this.n;
  }

  setMotif(motif: Motif, colors: readonly string[], count: number): void {
    this.motif = motif;
    this.colors = colors.length ? colors : ['#ffffff'];
    this.n = Math.min(this.max, count);
    this.resize();
    for (let i = 0; i < this.n; i++) this.spawn(i, true);
  }

  resize(): void {
    if (this.asleep) return;
    const w = this.canvas.clientWidth || 360;
    const h = this.canvas.clientHeight || 640;
    const k = dprUpTo(2); // 2.1: small things stay crisp on dense screens
    if (w !== this.w || h !== this.h || this.canvas.width !== Math.round(w * k)) {
      this.w = w;
      this.h = h;
      this.canvas.width = Math.round(w * k);
      this.canvas.height = Math.round(h * k);
      this.ctx?.setTransform(k, 0, 0, k, 0, 0);
    }
  }

  /** 3.0.1: during an ad: no picture in memory. */
  rest(on: boolean): void {
    this.asleep = on;
    if (on) {
      this.sync();
      this.canvas.width = this.canvas.height = 1;
      painted.clear();
    } else {
      this.resize();
      this.sync();
    }
  }
  private asleep = false;

  /** Switches the layer on or off; it only really runs when allowed (not calm, not hidden). */
  want(on: boolean): void {
    this.wanted = on;
    this.sync();
  }

  /** Call after anything that may change whether it is allowed to run. */
  sync(): void {
    const go = this.wanted && !this.asleep && !calm() && !lite() && !document.hidden && this.n > 0;
    if (go && !this.running) {
      this.running = true;
      this.last = 0;
      this.raf = requestAnimationFrame(this.tick);
    } else if (!go && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
    if (!go && this.ctx && this.w) this.ctx.clearRect(0, 0, this.w, this.h);
  }

  private spawn(i: number, anywhere: boolean): void {
    const k = KIND[this.motif];
    const r = Math.random;
    const d = (this.far[i] = r() < 0.12 ? 2 : r() < 0.45 ? 1 : 0);
    const q = FAR[d];
    const pace = 0.6 + 0.4 * q;
    this.x[i] = r() * this.w;
    this.sz[i] = (3.2 + r() * 3.6) * q;
    this.rot[i] = r() * 6.28;
    this.ph[i] = r() * 6.28;
    this.ci[i] = Math.floor(r() * this.colors.length);
    this.vx[i] = (r() - 0.5) * 14 * pace;
    if (k === 'fall') {
      this.vy[i] = (14 + r() * 22) * pace;
      this.y[i] = anywhere ? r() * this.h : -26;
    } else if (k === 'rise') {
      this.vy[i] = -(10 + r() * 20) * pace;
      this.y[i] = anywhere ? r() * this.h : this.h + 26;
    } else if (k === 'rain') {
      this.vy[i] = (170 + r() * 90) * pace;
      this.vx[i] = -18 * pace;
      this.sz[i] *= 1.25;
      this.y[i] = anywhere ? r() * this.h : -26;
    } else if (k === 'drift') {
      this.vx[i] = (8 + r() * 14) * pace;
      this.vy[i] = (r() - 0.5) * 4;
      this.y[i] = r() * this.h;
      if (this.motif === 'clouds') {
        this.sz[i] = 26 + r() * 34;
        this.vx[i] *= 0.6;
        this.y[i] *= 0.55; // in the sky, not on the meadow
      }
      if (!anywhere) this.x[i] = -this.sz[i] * 1.6;
    } else {
      this.vx[i] = (r() - 0.5) * 3;
      this.vy[i] = (r() - 0.5) * 3;
      this.y[i] = r() * this.h;
    }
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    if (now - this.last < 33) return;
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0.033;
    this.last = now;
    this.time += dt;
    this.step(dt);
    this.draw();
    this.frames++;
  };

  private step(dt: number): void {
    const k = KIND[this.motif];
    for (let i = 0; i < this.n; i++) {
      this.x[i] += this.vx[i] * dt + (k === 'fall' || k === 'rise' ? Math.sin(this.time + this.ph[i]) * 8 * dt : 0);
      this.y[i] += this.vy[i] * dt;
      this.rot[i] += dt * 0.8;
      const m = 34 + this.sz[i] * 1.6;
      if (this.y[i] > this.h + m || this.y[i] < -m || this.x[i] > this.w + m || this.x[i] < -m) this.spawn(i, false);
    }
  }

  private draw(): void {
    const c = this.ctx;
    if (!c) return;
    const k = c.canvas.width / this.w;
    c.setTransform(k, 0, 0, k, 0, 0); // 3.0.1: a canvas that comes back empty has forgotten its scale
    c.clearRect(0, 0, this.w, this.h);
    const m = this.motif;
    const kind = KIND[m];
    for (let i = 0; i < this.n; i++) {
      const d = this.far[i];
      let a = this.alpha * PALE[d];
      let turn = 0;
      let flat = 1;
      if (kind === 'twinkle') a *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 1.6 + this.ph[i]));
      if (m === 'leaves' || m === 'petals' || m === 'sprinkles' || m === 'neon') {
        // it turns over while it falls: from the side it looks thin
        turn = this.rot[i];
        flat = 0.35 + 0.65 * Math.abs(Math.cos(this.time * 0.9 + this.ph[i]));
      } else if (m === 'crystals') turn = Math.sin(this.time * 0.5 + this.ph[i]) * 0.4;
      c.globalAlpha = Math.min(1, a);
      const s = (this.sz[i] * BOX) / 60; // half the picture, in points
      const [co, si] = [Math.cos(turn) * k, Math.sin(turn) * k];
      c.setTransform(co, si, -si * flat, co * flat, this.x[i] * k, this.y[i] * k);
      c.drawImage(paint(m, this.colors[this.ci[i]], m === 'clouds' ? 1 : d), -s, -s, 2 * s, 2 * s);
    }
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
  }
}
