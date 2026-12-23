// 3.0: the tune for the eyes, because most people play without sound: a very thin row of notes under the progress bar.
// It is the melody itself, note by note, high notes higher; each one takes the colour of the arrow that played it, at
// the very moment it sounds. And the title of the tune, small, in the dialog at the end.

import { t } from './i18n';
import { dprUpTo } from './lite';
import { calm } from './motion';
import type { Plan } from './musicbox';
import type { Score } from './tunes';

/** A note jumps up a little when it sounds. */
const POP_MS = 260;

export class NoteRow {
  private readonly ctx: CanvasRenderingContext2D | null;
  private score: Score | null = null;
  /** When each note was lit (ms, same clock as the frames): Infinity = not yet, 0 = long ago. */
  private when = new Float64Array(0);
  private color: string[] = [];
  private raf = 0;
  /** Colour of the notes that have not been played. */
  private pale = '';

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d');
  }

  /** A board begins (null: without a tune). `done`: arrows that are gone already, their notes in `color`. */
  show(score: Score | null, done = 0, color = ''): void {
    this.score = score;
    this.canvas.classList.toggle('hidden', !score);
    this.canvas.parentElement?.classList.toggle('tuned', !!score);
    if (!score) return;
    const n = score.notes.length;
    this.when = new Float64Array(n).fill(Infinity);
    this.color = new Array<string>(n).fill(color);
    this.fill(done, color);
    this.resize();
  }

  /** The notes of the first `arrows` arrows are played. */
  fill(arrows: number, color: string): void {
    if (!this.score) return;
    const to = this.score.from[Math.max(0, Math.min(arrows, this.score.from.length - 1))];
    for (let i = 0; i < to; i++) {
      if (this.when[i] < Infinity) continue;
      this.when[i] = 0;
      this.color[i] = color;
    }
    this.draw();
  }

  /** An arrow of this colour leaves: its notes light up when they sound. */
  light(plan: Plan, own: number, color: string): void {
    const now = performance.now();
    for (let i = 0; i < plan.first; i++) {
      if (this.when[i] < Infinity) continue;
      this.when[i] = 0; // arrows that left without a touch
      this.color[i] = color;
    }
    for (let i = plan.first; i < plan.last; i++) {
      this.when[i] = calm() ? 0 : now + plan.wait[i - plan.first] * 1000;
      if (i >= own) this.color[i] = color;
    }
    this.draw();
  }

  /** Notes lit so far (tests). */
  get lit(): number {
    const now = performance.now();
    return this.score ? this.when.reduce((n, w) => n + (w <= now ? 1 : 0), 0) : 0;
  }

  resize(): void {
    if (!this.score) return;
    const c = this.canvas;
    const k = dprUpTo(3);
    const w = Math.round(c.clientWidth * k);
    const h = Math.round(c.clientHeight * k);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    this.pale = getComputedStyle(c).color;
    this.draw();
  }

  private draw(): void {
    window.cancelAnimationFrame(this.raf);
    this.raf = 0;
    const g = this.ctx;
    const s = this.score;
    const c = this.canvas;
    if (!g || !s || !c.width) return;
    const k = c.width / Math.max(1, c.clientWidth);
    const w = c.clientWidth;
    const h = c.clientHeight;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    let low = Infinity;
    let high = -Infinity;
    for (const n of s.notes) {
      low = Math.min(low, n.midi);
      high = Math.max(high, n.midi);
    }
    // The heads are as big as the row allows, and never touch.
    const step = (w - 8) / s.beats;
    let near = Infinity;
    for (let i = 1; i < s.notes.length; i++) near = Math.min(near, s.notes[i].at - s.notes[i - 1].at);
    const rx = Math.max(1.15, Math.min(2.5, near * step * 0.46, (w / s.notes.length) * 0.42));
    const ry = rx * 0.8;
    const top = ry + 1.2;
    const room = h - top - ry - 0.6;
    const rtl = document.documentElement.dir === 'rtl';
    const now = performance.now();
    let more = false;
    for (let i = 0; i < s.notes.length; i++) {
      const n = s.notes[i];
      const x = 4 + n.at * step;
      const y = top + room * (high === low ? 0.5 : (high - n.midi) / (high - low));
      const age = now - this.when[i];
      const on = age >= 0;
      if (this.when[i] < Infinity && age < POP_MS) more = true;
      const pop = on && age < POP_MS ? 1 + 0.9 * (1 - age / POP_MS) * (1 - age / POP_MS) : 1;
      g.fillStyle = on ? this.color[i] || this.pale : this.pale;
      g.beginPath();
      g.ellipse(rtl ? w - x : x, y, rx * pop, ry * pop, -0.35, 0, Math.PI * 2);
      g.fill();
    }
    if (more) this.raf = requestAnimationFrame(() => this.draw());
  }
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The title of the tune, small, for the dialog at the end ('' when the board had none). */
export function tuneLine(score: Score | null | undefined): string {
  return score ? `<p class="tune-line"><i>♪</i> ${esc(t('tune.' + score.tune.id))}</p>` : '';
}
