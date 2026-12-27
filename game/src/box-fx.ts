// 4.0: the special effects of the game in 3D: sparks where an arrow takes off, a trail of light behind it while it
// flies, rings, the word of a run of good arrows, dust that floats around the ball, and rays of light at the end.
// They are painted on a sheet of their own that lies over the 3D picture (a plain 2D canvas): nothing here touches
// the 3D drawing, and a phone that is too slow simply gets fewer of them (lite), a player who turned the effects
// off gets none (the sheet is not even made, see box-play.ts).

import { lite } from './lite';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds lived, and seconds to live. */
  t: number;
  life: number;
  size: number;
  color: string;
  /** How much it falls (pixels per second squared) and how fast it slows down. */
  fall: number;
  drag: number;
  /** A mote of dust twinkles instead of fading. */
  twinkle: number;
}

interface Ring {
  x: number;
  y: number;
  t: number;
  life: number;
  from: number;
  to: number;
  color: string;
  wide: number;
  /** 1: a circle; less: flat, as seen on the ground. */
  flat: number;
}

interface Word {
  x: number;
  y: number;
  t: number;
  life: number;
  text: string;
  color: string;
  size: number;
}

const MOST = 420;

export class BoxFx {
  readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D | null;
  private sparks: Spark[] = [];
  private rings: Ring[] = [];
  private words: Word[] = [];
  private readonly glows = new Map<string, HTMLCanvasElement>();
  private w = 1;
  private h = 1;
  private dpr = 1;
  private clock = 0;
  private dirty = false;
  /** The rays of the end: where, how strong (0 to 1), which colour. */
  private rays = { x: 0, y: 0, on: 0, color: '#ffe9a8', size: 0 };
  private seed = 7;

  constructor(host: HTMLElement) {
    const c = document.createElement('canvas');
    c.className = 'box-fx';
    c.setAttribute('aria-hidden', 'true');
    host.append(c);
    this.canvas = c;
    this.g = c.getContext('2d');
  }

  /** A number from 0 to 1 (its own little generator: the effects never change the game). */
  private r(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  resize(w: number, h: number): void {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, lite() ? 1 : 2);
    const W = Math.round(this.w * this.dpr);
    const H = Math.round(this.h * this.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.dirty = true;
  }

  /** A soft ball of light in this colour, white in its middle (drawn once, then only copied). */
  private glow(color: string): HTMLCanvasElement {
    let c = this.glows.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.16, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.3, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.globalAlpha = 1;
      g.fillRect(0, 0, 64, 64);
      // the colour stop is opaque: let it fade to nothing at the rim
      g.globalCompositeOperation = 'destination-in';
      const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(0.3, 'rgba(0,0,0,0.85)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, 64, 64);
    }
    this.glows.set(color, c);
    return c;
  }

  private add(s: Spark): void {
    if (this.sparks.length >= (lite() ? MOST / 3 : MOST)) this.sparks.shift();
    this.sparks.push(s);
  }

  /** Sparks fly apart from this point. `power`: how far (1 is an arrow that takes off). */
  burst(x: number, y: number, color: string, n: number, power = 1): void {
    const many = lite() ? Math.ceil(n / 2) : n;
    for (let i = 0; i < many; i++) {
      const a = this.r() * Math.PI * 2;
      const v = (70 + 250 * this.r()) * power;
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * power, t: 0, life: 0.5 + 0.55 * this.r(), size: (9 + 13 * this.r()) * Math.min(1.25, 0.75 + 0.4 * power), color, fall: 260, drag: 2.6, twinkle: 0 });
    }
  }

  /** A short flash of light at this point. */
  flash(x: number, y: number, color: string, size: number, life = 0.22): void {
    this.add({ x, y, vx: 0, vy: 0, t: 0, life, size, color, fall: 0, drag: 0, twinkle: 0 });
  }

  /** One light left behind by a flying arrow. */
  trail(x: number, y: number, color: string, size = 1): void {
    this.add({ x: x + (this.r() - 0.5) * 5, y: y + (this.r() - 0.5) * 5, vx: (this.r() - 0.5) * 20, vy: (this.r() - 0.5) * 20, t: 0, life: 0.4 + 0.3 * this.r(), size: (13 + 9 * this.r()) * size, color, fall: 0, drag: 1.5, twinkle: 0 });
  }

  /** A ring that grows and fades. `flat` below 1: it lies on the ground. */
  ring(x: number, y: number, color: string, to: number, life = 0.5, wide = 3, flat = 1): void {
    if (this.rings.length > 24) this.rings.shift();
    this.rings.push({ x, y, t: 0, life, from: to * 0.18, to, color, wide, flat });
  }

  /** A short word that rises and fades (the run of good arrows). */
  word(x: number, y: number, text: string, color: string, size = 30): void {
    // one word at a time: the one before makes room at once
    for (const o of this.words) o.life = Math.min(o.life, o.t + 0.12);
    this.words.push({ x: Math.max(40, Math.min(this.w - 40, x)), y: Math.max(70, y), t: 0, life: 0.95, text, color, size });
  }

  /** Dust in the air of the quiet room: `n` motes somewhere in this box of the page. */
  dust(x0: number, y0: number, x1: number, y1: number, color: string, n: number): void {
    if (lite()) return;
    for (let i = 0; i < n; i++) {
      this.add({ x: x0 + (x1 - x0) * this.r(), y: y0 + (y1 - y0) * this.r(), vx: (this.r() - 0.5) * 10, vy: -4 - 10 * this.r(), t: 0, life: 5 + 4 * this.r(), size: 3 + 4 * this.r(), color, fall: 0, drag: 0, twinkle: 1.5 + 3 * this.r() });
    }
  }

  /** The end: sparks to all sides in these colours, two rings, and the rays come on. */
  feast(x: number, y: number, colors: readonly string[], size: number): void {
    const n = lite() ? 24 : 78;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.r() * 0.3;
      const v = (0.6 + 1.5 * this.r()) * size;
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.9 + 0.9 * this.r(), size: 6 + 12 * this.r(), color: colors[i % colors.length], fall: 150, drag: 1.5, twinkle: 0 });
    }
    this.ring(x, y, colors[0], size * 0.95, 0.8, 5);
    this.ring(x, y, '#ffffff', size * 0.6, 0.55, 3);
  }

  /** The rays behind the prize: called every frame while they shine, with their place of the moment. */
  shine(x: number, y: number, on: number, color: string, size: number): void {
    this.rays = { x, y, on: Math.max(0, Math.min(1, on)), color, size };
    if (on > 0) this.dirty = true;
  }

  get busy(): boolean {
    return this.sparks.length + this.rings.length + this.words.length > 0 || this.rays.on > 0;
  }

  /** Lets `dt` seconds pass and paints the sheet (only while something is on it). */
  step(dt: number): void {
    const g = this.g;
    if (!g) return;
    this.clock += dt;
    if (!this.busy) {
      if (this.dirty) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.dirty = false;
      }
      return;
    }
    this.dirty = true;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);

    // the rays: long thin wedges of light that turn slowly
    const R = this.rays;
    if (R.on > 0.01 && !lite()) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.translate(R.x, R.y);
      g.rotate(this.clock * 0.22);
      const len = R.size;
      const grad = g.createRadialGradient(0, 0, len * 0.08, 0, 0, len);
      grad.addColorStop(0, R.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      const beams = 10;
      for (let i = 0; i < beams; i++) {
        const a = (i / beams) * Math.PI * 2;
        const half = (i % 2 ? 0.07 : 0.11) * (0.8 + 0.2 * Math.sin(this.clock * 1.3 + i));
        g.globalAlpha = R.on * (i % 2 ? 0.2 : 0.3);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a - half) * len, Math.sin(a - half) * len);
        g.lineTo(Math.cos(a + half) * len, Math.sin(a + half) * len);
        g.closePath();
        g.fill();
      }
      g.restore();
    }

    // rings
    g.globalCompositeOperation = 'lighter';
    this.rings = this.rings.filter((o) => {
      o.t += dt;
      const k = o.t / o.life;
      if (k >= 1) return false;
      const e = 1 - (1 - k) * (1 - k);
      g.globalAlpha = (1 - k) * 0.85;
      g.strokeStyle = o.color;
      g.lineWidth = Math.max(0.6, o.wide * (1 - k));
      g.beginPath();
      g.ellipse(o.x, o.y, o.from + (o.to - o.from) * e, (o.from + (o.to - o.from) * e) * o.flat, 0, 0, Math.PI * 2);
      g.stroke();
      return true;
    });

    // sparks, lights of the trails and dust
    this.sparks = this.sparks.filter((s) => {
      s.t += dt;
      if (s.t >= s.life) return false;
      const slow = Math.max(0, 1 - s.drag * dt);
      s.vx *= slow;
      s.vy = s.vy * slow + s.fall * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const k = s.t / s.life;
      let a = k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88;
      if (s.twinkle) a *= 0.35 + 0.3 * Math.sin(this.clock * s.twinkle + s.x);
      const r = s.size * (s.twinkle ? 1 : 1 - 0.45 * k);
      g.globalAlpha = Math.max(0, Math.min(1, a));
      g.drawImage(this.glow(s.color), s.x - r, s.y - r, r * 2, r * 2);
      return true;
    });

    // words
    g.globalCompositeOperation = 'source-over';
    this.words = this.words.filter((o) => {
      o.t += dt;
      const k = o.t / o.life;
      if (k >= 1) return false;
      const pop = k < 0.18 ? 0.6 + 0.6 * (k / 0.18) : 1.2 - 0.2 * Math.min(1, (k - 0.18) / 0.2);
      g.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      g.font = `800 ${Math.round(o.size * pop)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const y = o.y - 46 * (1 - (1 - k) * (1 - k));
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(10,12,28,0.8)';
      g.strokeText(o.text, o.x, y);
      g.fillStyle = o.color;
      g.fillText(o.text, o.x, y);
      return true;
    });
    g.globalAlpha = 1;
  }

  dispose(): void {
    this.sparks = [];
    this.rings = [];
    this.words = [];
    this.canvas.remove();
  }
}
