// 3.0: two things only a musical card needs: its letters modelled in clay when the last arrow is out, and what flies in
// the sky while the toy sings (fireworks at New Year, hearts, petals, confetti, clover leaves). Drawn by the phone
// itself: nothing to load.

import type { CardPicture, Occasion } from './cards';
import { dprUpTo } from './lite';

/** Average over a square of 2 r + 1 pixels, in place, `times` times (three times is nearly a soft round blur). */
function soften(a: Float32Array, n: number, r: number, times: number): void {
  const line = new Float32Array(n);
  const k = 1 / (2 * r + 1);
  for (let t = 0; t < times; t++) {
    for (let pass = 0; pass < 2; pass++) {
      const step = pass ? n : 1;
      const jump = pass ? 1 : n;
      for (let i = 0; i < n; i++) {
        let sum = 0;
        const o = i * jump;
        for (let j = 0; j < n; j++) line[j] = a[o + j * step];
        for (let j = -r; j <= r; j++) sum += line[Math.max(0, Math.min(n - 1, j))];
        for (let j = 0; j < n; j++) {
          a[o + j * step] = sum * k;
          sum += line[Math.min(n - 1, j + r + 1)] - line[Math.max(0, j - r)];
        }
      }
    }
  }
}

/** Side of the drawing in cells of the board: the letters with a little air for their edge and shadow (Picture.hd). */
export const claySide = (p: Pick<CardPicture, 'w' | 'h' | 'hd'>): number => Math.max(p.w, p.h) * (p.hd ?? 1.02);

/**
 * The letters of a card as thick, soft clay on a clear square of `n` pixels. Their height grows from the edge to the
 * middle of a stroke like a sausage; a light from the upper left does the rest.
 */
export function clayLetters(p: CardPicture, n: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = out.height = n;
  const g = out.getContext('2d', { willReadFrequently: true });
  if (!g) return out;
  const side = claySide(p);
  const k = n / side;
  const ox = ((side - p.w) / 2) * k;
  const oy = ((side - p.h) / 2) * k;
  // Colour of every place, a little wider than the letters and with soft borders: drawn small, then enlarged.
  const s = 6;
  const small = document.createElement('canvas');
  small.width = (p.w + 2) * s;
  small.height = (p.h + 2) * s;
  const q = small.getContext('2d');
  if (!q) return out;
  const each = (run: (x: number, y: number, c: string) => void) => p.cells.forEach((v, i) => v && run(i % p.w, Math.floor(i / p.w), p.colors[v - 1]));
  for (const grow of [s / 2, 0]) {
    each((x, y, c) => {
      q.fillStyle = c;
      q.fillRect((x + 1) * s - grow, (y + 1) * s - grow, s + 2 * grow, s + 2 * grow);
    });
  }
  g.imageSmoothingEnabled = true;
  g.drawImage(small, ox - k, oy - k, (p.w + 2) * k, (p.h + 2) * k);
  const paint = g.getImageData(0, 0, n, n);
  // The outline: cells grown a little, then every corner rounded.
  const GROW = 0.2;
  g.clearRect(0, 0, n, n);
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineJoin = 'round';
  g.lineWidth = 2 * GROW * k;
  g.beginPath();
  each((x, y) => g.rect(ox + x * k, oy + y * k, k, k));
  g.fill();
  g.stroke();
  const mask = g.getImageData(0, 0, n, n).data;
  const m = n * n;
  const shape = new Float32Array(m);
  for (let i = 0; i < m; i++) shape[i] = mask[i * 4 + 3] / 255;
  soften(shape, n, Math.max(1, Math.round(k * 0.13)), 2);
  // Distance to the edge, in two sweeps.
  const d = new Float32Array(m);
  const D = Math.SQRT2;
  for (let i = 0; i < m; i++) d[i] = shape[i] > 0.5 ? 1e6 : 0;
  for (let y = 1; y < n - 1; y++) for (let x = 1, i = y * n + 1; x < n - 1; x++, i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - n] + 1, d[i - n - 1] + D, d[i - n + 1] + D);
  for (let y = n - 2; y > 0; y--) for (let x = n - 2, i = y * n + n - 2; x > 0; x--, i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + n] + 1, d[i + n + 1] + D, d[i + n - 1] + D);
  const R = (0.5 + GROW) * k;
  const high = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    if (!d[i]) continue;
    const u = Math.min(1, d[i] / R);
    high[i] = R * (Math.sqrt(1 - (1 - u) * (1 - u)) + 0.12 * Math.min(2, d[i] / R));
  }
  soften(high, n, Math.max(1, Math.round(k * 0.07)), 2);
  // A soft shadow under it.
  const shade = shape.slice();
  soften(shade, n, Math.max(1, Math.round(k * 0.16)), 2);
  const px = paint.data;
  const L = [-0.42, -0.62, 0.66];
  const H = [-0.23, -0.34, 0.91];
  const drop = Math.round(k * 0.2);
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++, i++) {
      const o = i * 4;
      const a = Math.max(0, Math.min(1, (shape[i] - 0.5) * k * 0.55 + 0.5));
      const under = y >= drop ? shade[i - drop * n] * 0.42 : 0;
      if (a <= 0) {
        px[o] = 8;
        px[o + 1] = 10;
        px[o + 2] = 34;
        px[o + 3] = under * 255;
        continue;
      }
      const gx = x && x < n - 1 ? (high[i + 1] - high[i - 1]) * 0.5 : 0;
      const gy = y && y < n - 1 ? (high[i + n] - high[i - n]) * 0.5 : 0;
      const l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const lit = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) * l);
      const spot = Math.max(0, (-gx * H[0] - gy * H[1] + H[2]) * l);
      const s2 = spot * spot;
      const s8 = s2 * s2 * s2 * s2;
      const gleam = s8 * s8 * s8 * 74;
      const back = Math.max(0, gy * l) * 0.1; // light that the ground throws back
      const v = 0.5 + 0.68 * lit + back;
      const all = a + under * (1 - a);
      for (let c = 0; c < 3; c++) px[o + c] = Math.min(255, px[o + c] * v + gleam * (0.35 + 0.65 * lit));
      px[o + 3] = all * 255;
    }
  }
  g.putImageData(paint, 0, 0);
  return out;
}

/** The same as an image that comes a moment later (without waiting for it); `made` gets its address in the memory of the page. */
export function clayImage(p: CardPicture, n: number, made: (url: string) => void): HTMLImageElement {
  const img = new Image();
  try {
    clayLetters(p, n).toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      made(url);
      img.src = url;
    });
  } catch {
    /* no memory for it: the letters stay as they are */
  }
  return img;
}

// ---- the sky ---------------------------------------------------------------------------------------------------------

type Kind = 'spark' | 'paper' | 'heart' | 'petal' | 'leaf';
const FOR: Readonly<Record<Occasion, { kind: Kind; colors: readonly string[] }>> = {
  newyear: { kind: 'spark', colors: ['#FFD76A', '#FF8FB8', '#8FE3FF', '#C9A8FF', '#A8F0B8', '#FFF3D0'] },
  birthday: { kind: 'paper', colors: ['#FF9DC2', '#FFCD38', '#79CCFF', '#B5E352', '#D3BDFF'] },
  thinking: { kind: 'heart', colors: ['#FF7F72', '#FF9DC2', '#EE3E42', '#FFD0DC'] },
  thanks: { kind: 'petal', colors: ['#FFCD38', '#FFB04A', '#FF9DC2', '#FFF3D9'] },
  luck: { kind: 'leaf', colors: ['#62C746', '#B5E352', '#2F9A45', '#FFCD38'] },
};

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
  spin: number;
  color: string;
}

const HEART = 'M0 .42C-.62 .02-.5-.44-.2-.44-.06-.44 0-.32 0-.24 0-.32.06-.44.2-.44.5-.44.62.02 0 .42Z';

export class Sky {
  private readonly g: CanvasRenderingContext2D | null;
  private bits: Bit[] = [];
  private flashes: { x: number; y: number; t: number; color: string }[] = [];
  private raf = 0;
  private at = 0;
  private dpr = 1;
  private shape: Path2D | null = null;
  private readonly look: { kind: Kind; colors: readonly string[] };

  constructor(private readonly canvas: HTMLCanvasElement, occasion: Occasion, private readonly night: boolean) {
    this.g = canvas.getContext('2d');
    this.look = FOR[occasion];
    this.dpr = dprUpTo(2);
    canvas.width = Math.round(canvas.clientWidth * this.dpr);
    canvas.height = Math.round(canvas.clientHeight * this.dpr);
    if (this.look.kind === 'heart') this.shape = new Path2D(HEART);
  }

  /** One note of the song: fireworks somewhere in the sky, or a handful of hearts from the toy (`x`, `y`: 0 to 1 of the page). */
  note(i: number, last: boolean, x: number, y: number): void {
    const { kind, colors } = this.look;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const u = Math.min(w, h);
    const now = performance.now();
    if (kind === 'spark') {
      // The places take turns, so that two in a row are never side by side; the last note has three of them.
      const spots = [[0.2, 0.16], [0.8, 0.12], [0.5, 0.07], [0.14, 0.4], [0.88, 0.36], [0.34, 0.1], [0.68, 0.2]];
      for (let k = 0; k < (last ? 3 : 1); k++) {
        const [sx, sy] = spots[(i * 3 + k * 2) % spots.length];
        const color = colors[(i + k * 2) % colors.length];
        const second = colors[(i + k * 2 + 3) % colors.length];
        const n = last ? 24 : 22;
        const push = u * (last ? 0.86 : 0.7);
        this.flashes.push({ x: sx * w, y: sy * h, t: now + k * 90, color });
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 + i;
          const v = push * (j % 2 ? 1 : 0.62);
          this.add(sx * w, sy * h, Math.cos(a) * v, Math.sin(a) * v, now + k * 90, 1150 + (j % 3) * 150, u * 0.0125, j % 2 ? color : second);
        }
      }
    } else {
      const n = last ? 16 : 5;
      for (let j = 0; j < n; j++) {
        const a = -Math.PI / 2 + ((j + 0.5) / n - 0.5) * 2.1 + Math.sin(i * 7 + j) * 0.2;
        const v = u * (0.75 + 0.5 * Math.abs(Math.sin(i * 3 + j * 5)));
        this.add(x * w, y * h, Math.cos(a) * v, Math.sin(a) * v, now, 1500 + 100 * (j % 5), u * (kind === 'paper' ? 0.022 : 0.05) * (0.8 + 0.4 * ((i + j) % 3) * 0.5), colors[(i + j) % colors.length]);
      }
    }
    if (!this.raf) {
      this.at = now;
      this.raf = requestAnimationFrame(() => this.frame());
    }
  }

  private add(x: number, y: number, vx: number, vy: number, born: number, life: number, size: number, color: string): void {
    if (this.bits.length > 130) this.bits.shift();
    this.bits.push({ x, y, vx, vy, born, life, size, spin: vx * 0.004, color });
  }

  private frame(): void {
    const g = this.g;
    this.raf = 0;
    if (!g) return;
    const now = performance.now();
    // Small steps: the picture is the same on a phone that draws ten times a second.
    const dt = Math.min(0.4, (now - this.at) / 1000);
    this.at = now;
    const spark = this.look.kind === 'spark';
    const u = Math.min(this.canvas.width, this.canvas.height);
    for (let left = dt; left > 0; left -= 0.02) {
      const s = Math.min(left, 0.02);
      const slow = Math.exp(-(spark ? 2.6 : 1.7) * s);
      for (const b of this.bits) {
        if (now - left * 1000 < b.born) continue;
        b.vx *= slow;
        b.vy = b.vy * slow + u * (spark ? 0.2 : 0.62) * s;
        b.x += b.vx * s;
        b.y += b.vy * s;
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.draw(g, now);
    this.bits = this.bits.filter((b) => now - b.born < b.life);
    this.flashes = this.flashes.filter((f) => now - f.t < 260);
    if (this.bits.length && !document.hidden) this.raf = requestAnimationFrame(() => this.frame());
  }

  private draw(g: CanvasRenderingContext2D, now: number): void {
    const spark = this.look.kind === 'spark';
    const u = Math.min(this.canvas.width, this.canvas.height);
    g.globalCompositeOperation = spark && this.night ? 'lighter' : 'source-over';
    for (const f of this.flashes) {
      const v = (now - f.t) / 260;
      if (v < 0) continue;
      const r = u * (0.08 + 0.2 * v);
      const c = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      c.addColorStop(0, f.color);
      c.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = (1 - v) * 0.7;
      g.fillStyle = c;
      g.fillRect(f.x - r, f.y - r, 2 * r, 2 * r);
    }
    g.lineCap = 'round';
    for (const b of this.bits) {
      const v = (now - b.born) / b.life;
      if (v < 0) continue;
      g.globalAlpha = Math.min(1, (1 - v) * (spark ? 1.6 : 3));
      if (spark) {
        const all = g.globalAlpha;
        g.strokeStyle = b.color;
        g.lineWidth = b.size * (1.2 - v);
        g.globalAlpha = all * 0.55;
        g.beginPath();
        g.moveTo(b.x - b.vx * 0.2, b.y - b.vy * 0.2);
        g.lineTo(b.x, b.y);
        g.stroke();
        g.globalAlpha = all;
        g.beginPath();
        g.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
        g.lineTo(b.x, b.y);
        g.stroke();
        continue;
      }
      g.fillStyle = b.color;
      const turn = b.spin + Math.sin(now / 260 + b.born) * 0.5;
      const c = Math.cos(turn) * b.size;
      const s = Math.sin(turn) * b.size;
      g.setTransform(c, s, -s, c, b.x, b.y);
      if (this.look.kind === 'paper') g.fillRect(-0.5, -0.8 * Math.abs(Math.cos(now / 170 + b.born)), 1, 1.6 * Math.abs(Math.cos(now / 170 + b.born)) + 0.1);
      else if (this.shape) g.fill(this.shape);
      else {
        g.beginPath();
        if (this.look.kind === 'petal') g.ellipse(0, 0, 0.22, 0.42, 0, 0, Math.PI * 2);
        else
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + 0.78;
            g.moveTo(0, 0);
            g.arc(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.22, 0, Math.PI * 2);
          }
        g.fill();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  /** Calm display: a few fireworks (or a few hearts) that hang still in the sky. */
  still(): void {
    const g = this.g;
    if (!g) return;
    const { kind, colors } = this.look;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const u = Math.min(w, h);
    const t = performance.now();
    const spots = [[0.16, 0.13], [0.85, 0.1], [0.1, 0.38], [0.9, 0.34]];
    spots.forEach(([x, y], i) => {
      const n = kind === 'spark' ? 14 : 3;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + i;
        const r = u * (kind === 'spark' ? (j % 2 ? 0.1 : 0.065) : 0.05);
        this.add(x * w + Math.cos(a) * r, y * h + Math.sin(a) * r, Math.cos(a) * u * 0.4, Math.sin(a) * u * 0.4, t, 1e9, u * (kind === 'spark' ? 0.011 : kind === 'paper' ? 0.02 : 0.045), colors[(i + j) % colors.length]);
      }
    });
    this.draw(g, t);
    this.bits = [];
  }

  /** For the picture that messengers show (tools/card_art.py): the sky in full bloom, standing still. */
  art(): void {
    const g = this.g;
    if (!g) return;
    const { kind, colors } = this.look;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const t = performance.now();
    const spots = [[0.12, 0.24, 1], [0.88, 0.2, 1.05], [0.29, 0.1, 0.62], [0.735, 0.42, 0.55], [0.225, 0.52, 0.5]];
    spots.forEach(([x, y, big], i) => {
      const n = kind === 'spark' ? 30 : 6;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + i;
        const r = h * big * (kind === 'spark' ? (j % 3 ? 0.21 : 0.13) : 0.1 + 0.05 * (j % 3));
        this.add(x * w + Math.cos(a) * r, y * h + Math.sin(a) * r, Math.cos(a) * h * big * 0.55, Math.sin(a) * h * big * 0.55, t, 1e9, h * (kind === 'spark' ? 0.0085 : kind === 'paper' ? 0.026 : 0.06), colors[(i + (j % 3 ? 0 : 2)) % colors.length]);
      }
    });
    this.draw(g, t);
    this.bits = [];
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.bits = [];
  }
}
