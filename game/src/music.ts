// 2.0.1: ambient music, made on the fly with the Web Audio API (no audio files).
//
// Soft pads under a slow melody of plucks and bells in a pentatonic mode (every note fits
// every chord, so nothing ever sounds wrong). The melody is written in short phrases: a
// motif, its echo a step higher or lower, and a quiet answer that lands on the chord, so it
// sounds composed rather than random, and it never loops exactly.
//
// Moods: 'home' (calm), one per world of the map, 'daily' and a livelier one for Blitz.
// A new mood starts at the next bar, so changes are smooth. The music has its own audio
// context (made on the first touch), a lookahead scheduler that stops whenever the music is
// paused (app hidden, ad on screen, switch off), a low master level with fades and a
// limiter. Music.renderOffline() renders a mood offline so tests can check the levels.

import { hash32 } from './rng';

interface Mood {
  /** Frequency of the tonic. */
  root: number;
  bpm: number;
  minor: boolean;
  /** Scale degree (0-4, pentatonic) of the root of each chord, one chord per bar. */
  prog: readonly number[];
  /** 0..1: how many notes the melody plays. */
  density: number;
  /** Cut-off of the melody filter (Hz): lower is softer. */
  bright: number;
  /** 0..1: share of bell notes in the melody (the rest are soft plucks). */
  bell: number;
  /** Soft low pulse on the beat (Blitz). */
  pulse: boolean;
  /** Volume of the pads (1 = normal). */
  pad: number;
}

const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
// Tonics, all in a comfortable middle register: G3 A3 Bb3 C4 D4 Eb4 F3.
const TONICS = [196.0, 220.0, 233.08, 261.63, 293.66, 311.13, 174.61];
const PROGS: readonly (readonly number[])[] = [
  [0, 3, 4, 2],
  [0, 4, 3, 1],
  [3, 0, 4, 1],
  [0, 2, 3, 4],
  [0, 3, 1, 4],
];

/** The mood for a key: 'home', 'daily', 'rush' or 'w<number>' (a world of the map, 1-based). */
export function moodOf(key: string): Mood {
  if (key === 'rush') return { root: 261.63, bpm: 104, minor: false, prog: [0, 3, 4, 2], density: 0.62, bright: 3600, bell: 0.3, pulse: true, pad: 0.8 };
  if (key === 'daily') return { root: 293.66, bpm: 74, minor: false, prog: [0, 4, 3, 1], density: 0.42, bright: 2600, bell: 0.55, pulse: false, pad: 0.9 };
  // 2.1: winter boards: only soft chords in G. (3.0: heard when Melodies are off; else the board plays its carol.)
  if (key === 'winter') return { root: 196, bpm: 60, minor: false, prog: [0, 3, 0, 3], density: 0, bright: 2200, bell: 0, pulse: false, pad: 0.9 };
  if (key === 'home') return { root: 261.63, bpm: 66, minor: false, prog: [0, 3, 4, 1], density: 0.32, bright: 2200, bell: 0.4, pulse: false, pad: 1 };
  const w = Math.max(1, Math.floor(Number(key.slice(1))) || 1);
  // Unsigned shifts only: hash32 may set the top bit.
  const h = hash32(w, 0x3e51c) >>> 0;
  return {
    root: TONICS[h % TONICS.length],
    bpm: 62 + ((h >>> 4) % 13),
    minor: ((h >>> 8) & 3) === 0,
    prog: PROGS[(h >>> 11) % PROGS.length],
    density: 0.3 + ((h >>> 15) % 6) / 40,
    bright: 1900 + ((h >>> 19) % 5) * 250,
    bell: 0.25 + ((h >>> 23) % 5) / 10,
    pulse: false,
    pad: 1,
  };
}

/** Final level of the music, before the limiter: low, so the sound effects stay clear. */
export const MUSIC_LEVEL = 0.42;
const LOOKAHEAD = 1.0;

function freqOf(root: number, minor: boolean, deg: number): number {
  const sc = minor ? MINOR : MAJOR;
  const o = Math.floor(deg / 5);
  const i = ((deg % 5) + 5) % 5;
  return root * Math.pow(2, (sc[i] + 12 * o) / 12);
}

/** A very small seeded generator. */
class Rand {
  constructor(private s: number) {}
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length) % a.length];
  }
}

/** Rhythms of one bar of melody, in eighth notes (0-7), from sparse to busy. */
const RHYTHMS: readonly (readonly number[])[] = [
  [0, 4],
  [0, 3, 6],
  [2, 4, 6],
  [0, 2, 4],
  [0, 3, 4, 6],
  [0, 2, 3, 5, 6],
  [0, 1, 2, 4, 6, 7],
];

/** Graph and scheduler on one audio context (live, or offline for tests). */
/** Exported for the tests: they listen to what it plays. */
export class Engine {
  readonly master: GainNode;
  private readonly bus: GainNode;
  private readonly pads: GainNode;
  private readonly lead: BiquadFilterNode;
  private readonly delay: DelayNode;
  private readonly rand: Rand;
  /** Eighth note counter since the start. */
  private step = 0;
  /** Time of the next eighth note. */
  next = 0;
  mood: Mood = moodOf('home');
  private pending: Mood | null = null;
  /** Melody: degree of the last note, and the current phrase. */
  private deg = 7;
  private motif: { at: number; d: number }[] = [];

  constructor(readonly ctx: BaseAudioContext, seed: number) {
    this.rand = new Rand(seed);
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    // Safety limiter: nothing reaches the speaker above about -3 dB.
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -12;
    lim.knee.value = 6;
    lim.ratio.value = 12;
    lim.attack.value = 0.003;
    lim.release.value = 0.25;
    this.master.connect(lim);
    lim.connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    // Pads: warm, through a low-pass filter.
    this.pads = ctx.createGain();
    const padLp = ctx.createBiquadFilter();
    padLp.type = 'lowpass';
    padLp.frequency.value = 1000;
    padLp.Q.value = 0.5;
    this.pads.connect(padLp);
    padLp.connect(this.bus);
    // Melody: low-pass per mood, plus a soft echo (dotted quarter).
    this.lead = ctx.createBiquadFilter();
    this.lead.type = 'lowpass';
    this.lead.frequency.value = this.mood.bright;
    this.lead.connect(this.bus);
    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.68;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1500;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    this.lead.connect(this.delay);
    this.delay.connect(tone);
    tone.connect(fb);
    fb.connect(this.delay);
    tone.connect(wet);
    wet.connect(this.master);
    this.applyMood();
  }

  /** The new mood starts at the next bar. */
  setMood(m: Mood): void {
    this.pending = m;
  }

  private applyMood(): void {
    const m = this.mood;
    const t = this.ctx.currentTime;
    this.lead.frequency.setTargetAtTime(m.bright, t, 0.5);
    this.delay.delayTime.setTargetAtTime(Math.min(1.8, (3 * 30) / m.bpm), t, 0.3);
  }

  private env(g: GainNode, t: number, a: number, hold: number, rel: number, vol: number): number {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    if (hold > 0) g.gain.setValueAtTime(vol, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
    return t + a + hold + rel + 0.05;
  }

  private osc(type: OscillatorType, f: number, t: number, end: number, out: AudioNode, detune = 0): void {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    if (detune) o.detune.value = detune;
    o.connect(out);
    o.start(t);
    o.stop(end);
  }

  /** One pad note: a sine and a slightly detuned triangle, slow in, slow out. */
  private padNote(f: number, t: number, len: number, vol: number): void {
    const g = this.ctx.createGain();
    g.connect(this.pads);
    const end = this.env(g, t, 1.4, Math.max(0, len - 1.4), 2.2, vol);
    this.osc('sine', f, t, end, g);
    this.osc('triangle', f, t, end, g, 6);
  }

  /** One melody note: a soft pluck or a small bell (two sines, frequency modulated). */
  private leadNote(f: number, t: number, vol: number, bell: boolean): void {
    const ctx = this.ctx;
    const g = ctx.createGain();
    let out: AudioNode = this.lead;
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = (this.rand.next() - 0.5) * 0.7;
      p.connect(this.lead);
      out = p;
    }
    g.connect(out);
    if (bell) {
      const end = this.env(g, t, 0.004, 0, 1.6, vol);
      const car = ctx.createOscillator();
      car.frequency.value = f;
      const mod = ctx.createOscillator();
      mod.frequency.value = f * 3.5;
      const idx = ctx.createGain();
      idx.gain.setValueAtTime(f * 1.2, t);
      idx.gain.exponentialRampToValueAtTime(f * 0.02, t + 0.9);
      mod.connect(idx);
      idx.connect(car.frequency);
      car.connect(g);
      mod.start(t);
      car.start(t);
      mod.stop(end);
      car.stop(end);
    } else {
      const end = this.env(g, t, 0.008, 0.02, 0.9, vol);
      this.osc('triangle', f, t, end, g);
      const g2 = ctx.createGain();
      g2.gain.value = 0.35;
      g2.connect(g);
      this.osc('sine', f * 2, t, Math.min(end, t + 0.5), g2);
    }
  }

  /** Schedules everything that falls before `until` (context time). */
  schedule(until: number): void {
    while (this.next < until) {
      if (this.step % 8 === 0 && this.pending) {
        this.mood = this.pending;
        this.pending = null;
        this.applyMood();
      }
      this.note(this.next);
      this.next += 30 / this.mood.bpm; // an eighth note
      this.step++;
    }
  }

  private note(t: number): void {
    const m = this.mood;
    const st = this.step;
    const pos = st % 8;
    const bar = Math.floor(st / 8);
    const chord = m.prog[bar % m.prog.length];
    const beat = 60 / m.bpm;
    if (pos === 0) {
      // The chord of the bar: three tones of the mode, and a low root.
      for (const k of [0, 2, 4]) this.padNote(freqOf(m.root, m.minor, chord + k), t, beat * 4, 0.034 * m.pad);
      const g = this.ctx.createGain();
      g.connect(this.bus);
      const end = this.env(g, t, 0.5, beat * 3, 1.6, 0.06 * m.pad);
      this.osc('sine', freqOf(m.root, m.minor, chord) / 2, t, end, g);
      this.phrase(bar, chord);
    }
    if (m.pulse && pos % 2 === 0) {
      const g = this.ctx.createGain();
      g.connect(this.bus);
      const end = this.env(g, t, 0.006, 0.02, 0.2, pos === 0 ? 0.11 : 0.06);
      this.osc('sine', freqOf(m.root, m.minor, chord) / 2, t, end, g);
    }
    for (const n of this.motif) {
      if (n.at !== pos) continue;
      const f = freqOf(m.root, m.minor, n.d);
      const bell = this.rand.next() < m.bell;
      this.leadNote(f, t, (pos % 4 === 0 ? 0.075 : 0.058) * (bell ? 0.9 : 1), bell);
    }
  }

  /** Writes the melody of one bar: motif (bar 1), echo (bar 2), new idea (bar 3), answer (bar 4). */
  private phrase(bar: number, chord: number): void {
    const m = this.mood;
    const r = this.rand;
    const part = bar % 4;
    if (m.density <= 0) {
      this.motif = []; // 2.1: chords alone
      return;
    }
    const busy = Math.min(RHYTHMS.length - 1, Math.floor(m.density * RHYTHMS.length + r.next() * 1.5));
    // A bar of rest now and then lets the music breathe.
    if (part !== 0 && r.next() > 0.55 + m.density * 0.5) {
      this.motif = [];
      return;
    }
    if (part === 1 && this.motif.length) {
      // Echo: the same rhythm and contour, one step up or down.
      const shift = r.next() < 0.5 ? -1 : 1;
      this.motif = this.motif.map((n) => ({ at: n.at, d: this.clamp(n.d + shift) }));
      return;
    }
    const rhythm = part === 3 ? RHYTHMS[Math.min(1, busy)] : RHYTHMS[busy];
    const out: { at: number; d: number }[] = [];
    let d = this.deg;
    for (let i = 0; i < rhythm.length; i++) {
      const at = rhythm[i];
      const last = i === rhythm.length - 1;
      if (at === 0 || (part === 3 && last)) {
        // Strong beat, and the end of a phrase: a tone of the chord, near the last note.
        const tones = [chord, chord + 2, chord + 4, chord + 5, chord + 7, chord + 9];
        let best = tones[0];
        for (const x of tones) if (Math.abs(x - d) < Math.abs(best - d) || (Math.abs(x - d) === Math.abs(best - d) && r.next() < 0.5)) best = x;
        d = best;
      } else {
        // Small steps, now and then a leap of two.
        const step = r.next() < 0.75 ? 1 : 2;
        d += r.next() < 0.5 ? -step : step;
      }
      d = this.clamp(d);
      out.push({ at, d });
    }
    this.deg = d;
    this.motif = out;
  }

  /** Keeps the melody between the tonic and about an octave and a half above. */
  private clamp(d: number): number {
    if (d < 5) return 5 + (5 - d);
    if (d > 13) return 13 - (d - 13);
    return d;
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

export class Music {
  private engine: Engine | null = null;
  private timer = 0;
  private wanted = false;
  private hidden = false;
  private held = false;
  private back = false;
  private moodKey = 'home';
  private token = 0;

  /** True while the music is being scheduled (tests read it). */
  get playing(): boolean {
    return this.timer !== 0;
  }

  get mood(): string {
    return this.moodKey;
  }

  /** From a touch handler: the browser only allows sound after a touch. */
  unlock(): void {
    if (this.wanted && !this.engine) {
      try {
        const Ctor: typeof AudioContext | undefined =
          window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctor) {
          this.engine = new Engine(new Ctor(), (Math.random() * 0x7fffffff) | 0);
          this.engine.mood = moodOf(this.moodKey);
        }
      } catch {
        this.engine = null;
      }
    }
    this.sync();
  }

  /** Sound effects and music switches of the settings: music plays when both are on. */
  setWanted(on: boolean): void {
    this.wanted = on;
    this.sync();
  }

  setMood(key: string): void {
    if (key === this.moodKey) return;
    this.moodKey = key;
    if (this.engine) this.engine.setMood(moodOf(key));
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

  /** 3.0: a board plays its own tune: this music goes away gently, and comes back after it. */
  stepBack(b: boolean): void {
    if (b === this.back) return;
    this.back = b;
    this.sync();
  }

  private sync(): void {
    const e = this.engine;
    const play = this.wanted && !this.hidden && !this.held && !this.back && e !== null;
    if (play && e && !this.timer) {
      const token = ++this.token;
      const ctx = e.ctx as AudioContext;
      try {
        if (ctx.state !== 'running') void ctx.resume();
      } catch {
        /* resumed on the next touch */
      }
      e.next = Math.max(e.next, ctx.currentTime + 0.1);
      e.fade(MUSIC_LEVEL, 0.8);
      e.schedule(ctx.currentTime + LOOKAHEAD);
      this.timer = window.setInterval(() => {
        if (this.token === token) e.schedule(ctx.currentTime + LOOKAHEAD);
      }, 250);
    } else if (!play && this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
      const token = ++this.token;
      if (e) {
        const gently = this.back && !this.hidden && !this.held && this.wanted; // 3.0
        e.fade(0, gently ? 0.3 : 0.12);
        window.setTimeout(() => {
          const ctx = e.ctx as AudioContext;
          if (this.token === token && ctx.state === 'running') void ctx.suspend();
        }, gently ? 1800 : 700);
      }
    }
  }

  /** Test helper: renders `seconds` of a mood offline; reports the loudest sample and the loudness. */
  static async renderOffline(seconds: number, key: string, seed = 1): Promise<{ peak: number; rms: number; seconds: number; jump: number }> {
    const rate = 22050;
    const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
    const e = new Engine(ctx, seed);
    e.mood = moodOf(key);
    e.master.gain.setValueAtTime(MUSIC_LEVEL, 0);
    e.next = 0.05;
    e.schedule(seconds);
    const buf = await ctx.startRendering();
    let peak = 0;
    let sum = 0;
    let n = 0;
    // Largest jump between two samples: a click would show up as a big one.
    let jump = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const a = Math.abs(d[i]);
        if (a > peak) peak = a;
        if (i > 0) jump = Math.max(jump, Math.abs(d[i] - d[i - 1]));
        sum += d[i] * d[i];
        n++;
      }
    }
    return { peak, rms: Math.sqrt(sum / Math.max(1, n)), seconds: buf.duration, jump };
  }
}
