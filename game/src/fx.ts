// 2.0: Tiny ambient particle layer used behind the board (world backdrop) and
// for the light winter snow. At most `max` shapes, ~30 images a second, nothing
// runs when calm() is on, when the screen is hidden or when the layer is off.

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
    this.x = new Float32Array(max);
    this.y = new Float32Array(max);
    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.sz = new Float32Array(max);
    this.rot = new Float32Array(max);
    this.ph = new Float32Array(max);
    this.ci = new Uint8Array(max);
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

  /** Switches the layer on or off; it only really runs when allowed (not calm, not hidden). */
  want(on: boolean): void {
    this.wanted = on;
    this.sync();
  }

  /** Call after anything that may change whether it is allowed to run. */
  sync(): void {
    const go = this.wanted && !calm() && !lite() && !document.hidden && this.n > 0;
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
    this.x[i] = r() * this.w;
    this.sz[i] = 2 + r() * 4;
    this.rot[i] = r() * 6.28;
    this.ph[i] = r() * 6.28;
    this.ci[i] = Math.floor(r() * this.colors.length);
    this.vx[i] = (r() - 0.5) * 14;
    if (k === 'fall') {
      this.vy[i] = 14 + r() * 22;
      this.y[i] = anywhere ? r() * this.h : -10;
    } else if (k === 'rise') {
      this.vy[i] = -(10 + r() * 20);
      this.y[i] = anywhere ? r() * this.h : this.h + 10;
    } else if (k === 'rain') {
      this.vy[i] = 150 + r() * 80;
      this.vx[i] = -18;
      this.y[i] = anywhere ? r() * this.h : -20;
    } else if (k === 'drift') {
      this.vx[i] = 8 + r() * 14;
      this.vy[i] = (r() - 0.5) * 4;
      this.y[i] = r() * this.h;
      if (this.motif === 'clouds') this.sz[i] = 14 + r() * 14;
      if (!anywhere) this.x[i] = -30;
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
      if (this.y[i] > this.h + 24 || this.y[i] < -30 || this.x[i] > this.w + 40 || this.x[i] < -40) this.spawn(i, false);
    }
  }

  private draw(): void {
    const c = this.ctx;
    if (!c) return;
    c.clearRect(0, 0, this.w, this.h);
    const m = this.motif;
    for (let i = 0; i < this.n; i++) {
      const s = this.sz[i];
      c.fillStyle = c.strokeStyle = this.colors[this.ci[i]];
      let a = this.alpha;
      if (KIND[m] === 'twinkle') a *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 1.6 + this.ph[i]));
      c.globalAlpha = a;
      const x = this.x[i];
      const y = this.y[i];
      switch (m) {
        case 'bubbles':
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(x, y, s * 1.4, 0, 6.283);
          c.stroke();
          break;
        case 'rain':
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 2, y + 10);
          c.stroke();
          break;
        case 'leaves':
        case 'petals':
          c.beginPath();
          c.ellipse(x, y, s * 1.5, s * 0.75, this.rot[i], 0, 6.283);
          c.fill();
          break;
        case 'clouds':
          c.globalAlpha = a * 0.5;
          c.beginPath();
          c.ellipse(x, y, s * 2.6, s, 0, 0, 6.283);
          c.fill();
          break;
        case 'crystals':
          c.beginPath();
          c.moveTo(x, y - s * 1.6);
          c.lineTo(x + s, y);
          c.lineTo(x, y + s * 1.6);
          c.lineTo(x - s, y);
          c.closePath();
          c.fill();
          break;
        case 'sparkles':
        case 'stars':
          c.fillRect(x - s * 0.2, y - s, s * 0.4, s * 2);
          c.fillRect(x - s, y - s * 0.2, s * 2, s * 0.4);
          break;
        case 'neon':
        case 'sprinkles':
          c.save();
          c.translate(x, y);
          c.rotate(this.rot[i]);
          c.fillRect(-s * 1.3, -s * 0.35, s * 2.6, s * 0.7);
          c.restore();
          break;
        default:
          c.beginPath();
          c.arc(x, y, m === 'sand' ? s * 0.4 : m === 'snow' ? s * 0.7 : s * 0.6, 0, 6.283);
          c.fill();
      }
    }
    c.globalAlpha = 1;
  }
}
