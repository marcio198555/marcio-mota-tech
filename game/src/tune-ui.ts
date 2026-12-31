// 3.0: the tune for the eyes, because most people play without sound: the progress bar is a line of notes. It is the
// melody itself, high notes higher; each one takes the colour of the arrow that played it, at the very moment it
// sounds, and the notes of a line nod once more when the music box repeats it. The title of the tune stays secret
// until the end (it would give the picture away): then it stands small in the dialog. In the album a touch on a painted
// picture makes it sing.

import { onLost2d } from './back'; // 3.0.1
import { throatOf } from './clayvoice';
import { t, hasText } from './i18n';
import { dprUpTo } from './lite';
import { calm } from './motion';
import type { MusicBox, Plan } from './musicbox';
import { tuneOfPicture } from './tunes';
import type { Score } from './tunes';

/** A note jumps up a little when it sounds. */
const POP_MS = 260;

export class NoteRow {
  private readonly ctx: CanvasRenderingContext2D | null;
  private score: Score | null = null;
  /** When each note was lit (ms, same clock as the frames): Infinity = not yet, 0 = long ago. */
  private when = new Float64Array(0);
  /** When the echo of its line plays a note again (0: never). */
  private nod = new Float64Array(0);
  private color: string[] = [];
  private raf = 0;
  /** Colour of the notes that have not been played. */
  private pale = '';

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d');
    onLost2d(canvas, () => this.draw()); // 3.0.1
  }

  /** A board begins (null: without a tune). `done`: arrows that are gone already, their notes in `color`. */
  show(score: Score | null, done = 0, color = ''): void {
    this.score = score;
    this.canvas.classList.toggle('hidden', !score);
    this.canvas.parentElement?.classList.toggle('tuned', !!score);
    if (!score) return;
    const n = score.notes.length;
    this.when = new Float64Array(n).fill(Infinity);
    this.nod = new Float64Array(n);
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
    // The echo of the line before is over.
    for (let i = 0; i < this.nod.length; i++) if (this.nod[i] > now) this.nod[i] = 0;
    const e = plan.echo;
    if (e && !calm()) for (let i = e.first; i < e.last; i++) this.nod[i] = now + e.wait[i - e.first] * 1000;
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
    const rx = Math.max(1.3, Math.min(3, near * step * 0.46, (w / s.notes.length) * 0.45));
    const ry = rx * 0.78;
    // With enough room every note has its stem.
    const stem = rx > 1.9 ? 6.5 : 0;
    const top = ry + stem + 0.8;
    const room = h - top - ry - 0.8;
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
      let pop = on && age < POP_MS ? 1 + 0.9 * (1 - age / POP_MS) * (1 - age / POP_MS) : 1;
      let up = 0;
      const nod = this.nod[i] ? now - this.nod[i] : -1;
      if (nod < POP_MS && this.nod[i]) {
        more = true;
        if (nod >= 0) {
          pop = 1 + 0.35 * (1 - nod / POP_MS);
          up = Math.sin((nod / POP_MS) * Math.PI) * 2;
        }
      }
      const X = rtl ? w - x : x;
      g.fillStyle = on ? this.color[i] || this.pale : this.pale;
      g.beginPath();
      g.ellipse(X, y - up, rx * pop, ry * pop, -0.35, 0, Math.PI * 2);
      if (stem) g.rect(X + rx * 0.62, y - up - stem, Math.max(0.8, rx * 0.36), stem);
      g.fill();
    }
    if (more) this.raf = requestAnimationFrame(() => this.draw());
  }
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The title of a tune in the album: a touch makes the toy sing it, or stop. */
export function tuneButton(key: string): string {
  return `<button type="button" class="tune-line tune-play"><i>♪</i> ${esc(t('tune.' + tuneOfPicture(key).id))}</button>`;
}

/**
 * The painted picture of the album sings its tune: at once when it opens, then at every touch of the picture or of the
 * title. `quiet`: the music of the game makes room for it. Returns what makes it stop.
 */
export function toySings(sheet: HTMLElement, key: string, box: MusicBox, quiet: (on: boolean) => void): () => void {
  const hero = sheet.querySelector('.pic-hero') as HTMLElement | null;
  const title = sheet.querySelector('.tune-play') as HTMLElement | null;
  let raf = 0;
  const stop = () => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    box.hush();
    quiet(false);
    title?.classList.remove('on');
    if (hero) hero.style.transform = '';
  };
  // It stretches with every note; the sheet may close in many ways: without its picture it falls silent.
  const frame = () => {
    if (!hero?.isConnected || !box.performing) {
      stop();
      return;
    }
    const m = calm() ? 0 : box.mouth();
    hero.style.transform = m ? `scale(${(1 - 0.03 * m).toFixed(4)}, ${(1 + 0.05 * m).toFixed(4)})` : '';
    raf = requestAnimationFrame(frame);
  };
  const play = () => {
    quiet(true);
    box.perform(tuneOfPicture(key), throatOf(key));
    title?.classList.add('on');
    raf = requestAnimationFrame(frame);
  };
  for (const e of [hero, title]) e?.addEventListener('click', () => (raf ? stop() : play()));
  play();
  return stop;
}

/** 4.0.2: the title of a tune, '' when it has none (the five notes of the plain style: « ♪ tune.pure » stood on the screen). */
export function tuneTitle(id: string): string {
  const key = id.startsWith('w-') ? 'journey.world.' + id.slice(2) : 'tune.' + id; // 5.0: the tune of a world is called like its world
  return hasText(key) ? t(key) : '';
}

/** The title of the tune, small, for the dialog at the end ('' when the board had none). */
export function tuneLine(score: Score | null | undefined): string {
  const title = score ? tuneTitle(score.tune.id) : '';
  return title ? `<p class="tune-line"><i>♪</i> ${esc(title)}</p>` : '';
}
