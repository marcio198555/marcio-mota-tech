// 2.0.1: ambient music, made on the fly with the Web Audio API (no audio files).
// Soft pads and sparse plucks in a pentatonic mode, about 70 beats a minute, with a few moods:
// home, one per world, the daily challenge and a livelier one for Blitz. It has its own audio
// context (started on the first touch), a lookahead scheduler that stops whenever the music is
// paused (app hidden, ad on screen, switch off), and a low master volume with fades.

import { hash32 } from './rng';

interface Mood {
  /** Frequency of the tonic. */
  root: number;
  bpm: number;
  minor: boolean;
  /** Chance of a pluck on each eighth note. */
  pluck: number;
  /** Octave shift of the plucks (0 = around the tonic). */
  oct: number;
  /** Volume of the pads. */
  pad: number;
  /** Soft pulse on the beat (Blitz). */
  pulse: boolean;
  /** Root degree of each of the four chords. */
  prog: readonly number[];
}

const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
const TONICS = [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 174.61]; // G3 A3 B3 C4 D4 E4 F3
const PROGS: readonly (readonly number[])[] = [
  [0, 3, 4, 1],
  [0, 4, 3, 1],
  [3, 0, 4, 2],
  [0, 2, 4, 3],
];

/** The mood for a key: 'home', 'daily', 'rush' or 'w<number>' (a world of the map). */
export function moodOf(key: string): Mood {
  if (key === 'rush') return { root: 261.63, bpm: 118, minor: false, pluck: 0.6, oct: 1, pad: 0.7, pulse: true, prog: [0, 3, 4, 2] };
  if (key === 'daily') return { root: 293.66, bpm: 78, minor: false, pluck: 0.34, oct: 1, pad: 0.9, pulse: false, prog: [0, 4, 3, 1] };
  if (key === 'home') return { root: 261.63, bpm: 66, minor: false, pluck: 0.2, oct: 1, pad: 1, pulse: false, prog: [0, 3, 4, 1] };
  const w = Number(key.slice(1)) || 1;
  const h = hash32(w, 0x3e51c);
  return {
    root: TONICS[h % TONICS.length],
    bpm: 62 + (h % 15),
    minor: ((h >> 5) & 3) === 0,
    pluck: 0.22 + ((h >> 8) % 9) / 50,
    oct: 1,
    pad: 1,
    pulse: false,
    prog: PROGS[(h >> 12) % PROGS.length],
  };
}

/** Final level of the music before the compressor: low, so the sound effects stay clear. */
const LEVEL = 0.4;
const LOOKAHEAD = 1.2;

function degreeFreq(root: number, minor: boolean, deg: number): number {
  const sc = minor ? MINOR : MAJOR;
  const o = Math.floor(deg / 5);
  const i = ((deg % 5) + 5) % 5;
  return root * Math.pow(2, (sc[i] + 12 * o) / 12);
}

/** Graph and scheduler on one audio context (live, or offline for tests). */
class Engine {
  readonly master: GainNode;
  private readonly bus: GainNode;
  private readonly pads: GainNode;
  private step = 0;
  /** Time of the next eighth note. */
  next = 0;
  private walk = 5;
  mood: Mood = moodOf('home');

  constructor(readonly ctx: BaseAudioContext) {
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 14;
    comp.ratio.value = 6;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    this.master.connect(comp);
    comp.connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    // A soft echo behind the plucks.
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1800;
    delay.connect(tone);
    tone.connect(fb);
    fb.connect(delay);
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    tone.connect(wet);
    wet.connect(this.master);
    this.delayIn = delay;
    this.pads = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    this.pads.connect(lp);
    lp.connect(this.bus);
  }

  private readonly delayIn: DelayNode;

  private voice(type: OscillatorType, f: number, t: number, a: number, hold: number, rel: number, vol: number, out: AudioNode): void {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + a + hold + rel + 0.05);
  }

  /** Schedules everything that falls before `until` (context time). */
  schedule(until: number): void {
    while (this.next < until) {
      this.note(this.next);
      this.next += 30 / this.mood.bpm; // an eighth note
      this.step++;
    }
  }

  private note(t: number): void {
    const m = this.mood;
    const beat = 60 / m.bpm;
    const st = this.step;
    const r = new RNGLite(hash32(st, Math.round(m.root * 10), 0x4d5e));
    if (st % 8 === 0) {
      // A chord every bar: three notes of the mode and a low root.
      const d = m.prog[Math.floor(st / 8) % 4];
      const len = beat * 4;
      for (const k of [0, 2, 4]) {
        const f = degreeFreq(m.root, m.minor, d + k);
        this.voice('sine', f, t, 1.3, len - 1.3, 1.9, 0.05 * m.pad, this.pads);
        this.voice('triangle', f * 1.004, t, 1.5, len - 1.5, 2.1, 0.03 * m.pad, this.pads);
      }
      this.voice('sine', degreeFreq(m.root, m.minor, d) / 2, t, 0.6, len - 0.6, 1.6, 0.07 * m.pad, this.bus);
    }
    if (m.pulse && st % 2 === 0) {
      const d = m.prog[Math.floor(st / 8) % 4];
      this.voice('sine', degreeFreq(m.root, m.minor, d) / 2, t, 0.005, 0.03, 0.22, st % 4 === 0 ? 0.1 : 0.06, this.bus);
    }
    const strong = st % 4 === 0 ? 1.5 : st % 2 === 0 ? 1 : 0.65;
    if (r.next() < m.pluck * strong) {
      // The melody wanders up and down the scale in small steps.
      this.walk += r.next() < 0.5 ? -1 - (r.next() < 0.3 ? 1 : 0) : 1 + (r.next() < 0.3 ? 1 : 0);
      if (this.walk < 3) this.walk = 3 + (3 - this.walk);
      if (this.walk > 11) this.walk = 11 - (this.walk - 11);
      const f = degreeFreq(m.root, m.minor, this.walk + 5 * (m.oct - 1));
      const g = this.ctx.createGain();
      g.connect(this.bus);
      g.connect(this.delayIn);
      this.voice('triangle', f, t, 0.006, 0.02, 0.9, 0.07, g);
      this.voice('sine', f * 2, t, 0.004, 0.01, 0.4, 0.025, g);
    }
  }

  /** Fades the master volume to `v` (time constant `tc` seconds). */
  fade(v: number, tc: number): void {
    const p = this.master.gain;
    const now = this.ctx.currentTime;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.setTargetAtTime(v, now, tc);
  }
}

/** A very small seeded generator (the music must be the same every time for the same mood and step). */
class RNGLite {
  constructor(private s: number) {}
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export class Music {
  private engine: Engine | null = null;
  private timer = 0;
  private wanted = false;
  private hidden = false;
  private held = false;
  private moodKey = 'home';
  private token = 0;

  /** True while the music is being scheduled (tests read it). */
  get playing(): boolean {
    return this.timer !== 0;
  }

  /** From a touch handler: the browser only allows sound after a touch. */
  unlock(): void {
    if (!this.wanted || this.engine) {
      this.sync();
      return;
    }
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.engine = new Engine(new Ctor());
      this.engine.mood = moodOf(this.moodKey);
    } catch {
      this.engine = null;
    }
    this.sync();
  }

  /** Sound effects and music switches of the settings: music plays when both are on. */
  setWanted(on: boolean): void {
    this.wanted = on;
    this.sync();
  }

  setMood(key: string): void {
    this.moodKey = key;
    if (this.engine) this.engine.mood = moodOf(key);
  }

  /** The app went to the background (or came back). */
  setHidden(h: boolean): void {
    this.hidden = h;
    this.sync();
  }

  /** An ad is on screen (or finished). */
  hold(h: boolean): void {
    this.held = h;
    this.sync();
  }

  private sync(): void {
    const e = this.engine;
    const play = this.wanted && !this.hidden && !this.held && e !== null;
    if (play && e && !this.timer) {
      const token = ++this.token;
      void (e.ctx as AudioContext).resume();
      e.next = Math.max(e.next, e.ctx.currentTime + 0.1);
      e.fade(LEVEL, 0.6);
      e.schedule(e.ctx.currentTime + LOOKAHEAD);
      this.timer = window.setInterval(() => {
        if (this.token === token) e.schedule(e.ctx.currentTime + LOOKAHEAD);
      }, 250);
    } else if (!play && this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
      const token = ++this.token;
      if (e) {
        e.fade(0, 0.12);
        window.setTimeout(() => {
          if (this.token === token && e.ctx.state === 'running') void (e.ctx as AudioContext).suspend();
        }, 700);
      }
    }
  }

  /** Test helper: renders `seconds` of a mood offline and reports the loudest sample. */
  static async renderOffline(seconds: number, key: string): Promise<{ peak: number; rms: number; seconds: number }> {
    const rate = 22050;
    const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
    const e = new Engine(ctx);
    e.mood = moodOf(key);
    e.master.gain.setValueAtTime(LEVEL, 0);
    e.next = 0.05;
    e.schedule(seconds);
    const buf = await ctx.startRendering();
    let peak = 0;
    let sum = 0;
    let n = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const a = Math.abs(d[i]);
        if (a > peak) peak = a;
        sum += d[i] * d[i];
        n++;
      }
    }
    return { peak, rms: Math.sqrt(sum / Math.max(1, n)), seconds: buf.duration };
  }
}
