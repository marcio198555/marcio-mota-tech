// 3.0: the music box: plays a tune note by note, each time an arrow leaves the board.
//
// Every sound is worked out in the code (no audio files): a tine is a sum of dying sine waves, as on a real music
// box or a kalimba, plus the small knock of the pin on the wood. It is drawn once into a buffer, one buffer for
// three neighbouring notes, and from then on a note costs the phone next to nothing: a buffer, a volume.
//
//   tines, bass, soft chords -> volume of this board -> (a little of it through a small room) -> limiter -> speaker
//
// The limiter is a curve, not a compressor: a compressor would hold every sound back by 6 ms, and a note must start
// with the tap.

import { lite } from './lite';
import { Pacer } from './pacer';
import { above, bassOf, closing, flourish, middleOf, tonicOf, under } from './tunes';
import type { Score, Sound } from './tunes';

type Voice = Sound['voice'] | 'mute';

// ---- drawing the sounds ------------------------------------------------------------------------------------------------

/** Adds a sine of `f` Hz that dies away (down to 37 % after `tau` seconds): two multiplications per sample. */
function ring(out: Float32Array, rate: number, f: number, amp: number, tau: number): void {
  if (f > rate * 0.45) return;
  const w = (2 * Math.PI * f) / rate;
  const r = Math.exp(-1 / (tau * rate));
  const a = 2 * r * Math.cos(w);
  const b = r * r;
  let y1 = 0;
  let y2 = (-amp * Math.sin(w)) / r;
  const n = Math.min(out.length, Math.ceil(tau * rate * Math.log(amp / 1e-5)));
  for (let i = 0; i < n; i++) {
    out[i] += y1;
    const y = a * y1 - b * y2;
    y2 = y1;
    y1 = y;
  }
}

/** Adds a short breath of noise, always the same. */
function knock(out: Float32Array, rate: number, amp: number, tau: number, soft: number): void {
  let seed = 20261223;
  let low = 0;
  const n = Math.min(out.length, Math.ceil(tau * rate * 7));
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    low += ((seed / 0x3fffffff - 1) - low) * soft;
    out[i] += low * amp * Math.exp(-i / (tau * rate)) * Math.min(1, i / (0.0006 * rate));
  }
}

/** Length of a sound in seconds. */
function length(voice: Voice, midi: number): number {
  if (voice === 'mute') return 0.32;
  if (voice === 'pad') return 3.4;
  if (voice === 'bass') return 2.2;
  return Math.max(1.2, Math.min(2.6, 2.6 - (midi - 60) * 0.028));
}

/** One sound, from -1 to 1. */
export function draw(voice: Voice, midi: number, rate: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(length(voice, midi) * rate));
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  let rise = 0;
  if (voice === 'tine') {
    // The tone falls quickly at first, then sings on; a second one a hair higher makes it live.
    const sing = Math.max(0.3, 0.6 - (midi - 72) * 0.012);
    ring(out, rate, f, 0.6, 0.15);
    ring(out, rate, f, 0.34, sing);
    ring(out, rate, f * 1.0011, 0.1, sing);
    ring(out, rate, f * 2, 0.16, 0.24);
    ring(out, rate, f * 3.01, 0.05, 0.12);
    ring(out, rate, f * 4.02, 0.03, 0.07);
    // The steel: the next two ways a clamped tongue swings.
    ring(out, rate, f * 6.27, 0.12, 0.038);
    ring(out, rate, f * 17.55, 0.02, 0.01);
    // The wood.
    ring(out, rate, 196, 0.09, 0.024);
    ring(out, rate, 415, 0.05, 0.014);
    knock(out, rate, 0.1, 0.0035, 0.5);
  } else if (voice === 'bass') {
    // A long tine: small speakers only play its overtones, so they are strong.
    ring(out, rate, f, 0.62, 0.42);
    ring(out, rate, f * 2, 0.4, 0.3);
    ring(out, rate, f * 3, 0.2, 0.2);
    ring(out, rate, f * 4.01, 0.1, 0.13);
    ring(out, rate, f * 6.27, 0.04, 0.03);
    knock(out, rate, 0.05, 0.006, 0.12);
    rise = 0.003;
  } else if (voice === 'pad') {
    // Two soft voices slightly apart, that swell and die away.
    ring(out, rate, f * 0.9988, 0.5, 1.05);
    ring(out, rate, f * 1.0014, 0.5, 1.05);
    ring(out, rate, f * 2.001, 0.16, 0.8);
    ring(out, rate, f * 3, 0.05, 0.5);
    rise = 0.13;
  } else {
    // A finger on the tongue: a dull, short pluck.
    ring(out, rate, f, 0.8, 0.045);
    ring(out, rate, f * 2, 0.2, 0.022);
    ring(out, rate, 150, 0.4, 0.03);
    knock(out, rate, 0.5, 0.012, 0.07);
    rise = 0.0015;
  }
  const n = out.length;
  const up = Math.round(rise * rate);
  for (let i = 0; i < up; i++) out[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / up);
  const down = Math.round(n * 0.18);
  for (let i = 0; i < down; i++) out[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / down);
  let peak = 1e-6;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] /= peak;
  return out;
}

/** The echo of a small wooden room, left and right. */
function room(rate: number): Float32Array<ArrayBuffer>[] {
  const n = Math.round(1.25 * rate);
  let seed = 7;
  return [0, 1].map((side) => {
    const d = new Float32Array(n);
    let low = 0;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      const s = i / rate;
      // It gets darker while it fades, and starts a moment after the note.
      const open = 0.16 + 0.42 * Math.exp(-s / 0.18);
      low += ((seed / 0x3fffffff - 1) - low) * open;
      const from = 0.011 + side * 0.004;
      d[i] = s < from ? 0 : low * Math.exp(-(s - from) / 0.21) * Math.min(1, (s - from) / 0.012);
    }
    const end = Math.round(n * 0.2);
    for (let i = 0; i < end; i++) d[n - 1 - i] *= i / end;
    return d;
  });
}

/** One drawing serves three neighbouring notes: the middle one, and a half tone up and down. */
const zone = (midi: number): number => Math.round(midi / 3) * 3;

/** Low sounds need fewer samples: half of them are plenty, for the memory and for the time to draw them. */
const rateOf = (voice: Voice, rate: number): number => (voice === 'tine' ? rate : rate / 2);

/** Drawings that wait for the audio clock, which only starts with the first touch. */
const DRAWN = new Map<string, Float32Array<ArrayBuffer>>();

// ---- playing them ------------------------------------------------------------------------------------------------------

/** Volume of each voice. */
const LEVEL: Readonly<Record<Voice, number>> = { tine: 0.27, bass: 0.17, pad: 0.026, mute: 0.3 };
/** Never more sounds than this at a time: the oldest makes room. */
const MOST = 20;
/** Notes sounding, for the tests. */
interface Playing {
  voice: Voice;
  midi: number;
  /** Time of the audio clock at which it starts, and stops by itself. */
  start: number;
  stop: number;
  /** Number of its note in the tune; -1: not one of them. */
  note: number;
  src: AudioBufferSourceNode;
  vol: GainNode;
}

/** What a tap brought: the notes whose time is new, and when each one sounds (seconds from now). */
export interface Plan {
  first: number;
  last: number;
  wait: number[];
}

/** Higher notes sound louder to the ear: this evens them out. */
const even = (midi: number): number => Math.pow(10, (-2.3 * ((midi - 79) / 12)) / 20);

export class MusicBox {
  /** Sound switch of the settings. */
  enabled = true;
  /** The board in play. */
  private score: Score | null = null;
  private pacer: Pacer | null = null;
  private ctx: BaseAudioContext | null = null;
  private sum: AudioNode | null = null;
  private room: AudioNode | null = null;
  /** Volume of this board: it fades out when the player leaves. */
  private bus: GainNode | null = null;
  private playing: Playing[] = [];
  private readonly tones = new Map<string, AudioBuffer>();
  private todo: [Voice, number][] = [];
  private timer = 0;
  /** A chord (2) or a bass note (1) that was left out in a hurry comes with the next note that has time for it. */
  private due = 0;
  /** When the first note was given to a clock that stood still. */
  private asked = 0;

  /** The audio clock is there (after the first touch), or another one for a film. */
  attach(ctx: BaseAudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;
    this.tones.clear();
    this.playing = [];
    // Straight up to 0.6, then rounder and rounder: it never goes over 0.98.
    const limiter = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 1024 - 1) * 2;
      const v = Math.abs(x);
      curve[i] = Math.sign(x) * (v <= 0.6 ? v : 0.6 + 0.38 * Math.tanh((v - 0.6) / 0.38));
    }
    limiter.curve = curve;
    const half = ctx.createGain();
    half.gain.value = 0.5; // the curve covers -2 to 2
    half.connect(limiter);
    limiter.connect(ctx.destination);
    this.sum = half;
    this.room = null;
    if (!lite()) {
      const echo = ctx.createConvolver();
      const ir = room(ctx.sampleRate);
      const b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate);
      ir.forEach((d, c) => b.getChannelData(c).set(d));
      echo.buffer = b;
      const wet = ctx.createGain();
      wet.gain.value = 0.34;
      echo.connect(wet);
      wet.connect(half);
      this.room = echo;
    }
    this.bus = this.newBus();
  }

  private newBus(): GainNode | null {
    if (!this.ctx || !this.sum) return null;
    const g = this.ctx.createGain();
    g.connect(this.sum);
    if (this.room) g.connect(this.room);
    return g;
  }

  // ---- a board -----------------------------------------------------------------

  /** A board begins with this music (null: a board without a tune). `done`: arrows that are gone already. */
  start(score: Score | null, done = 0): void {
    this.hush();
    this.score = score;
    this.pacer = score ? new Pacer(score) : null;
    this.due = 0;
    if (!score) return;
    this.pacer?.skip(done);
    this.prepare(score);
  }

  get on(): boolean {
    return this.score !== null;
  }

  /** Arrow number `k` (from 0) leaves: its notes. The plan is the same with the sound off. */
  tap(k: number): Plan | null {
    const s = this.score;
    const p = this.pacer;
    if (!s || !p || k < 0 || k >= s.from.length - 1) return null;
    const now = performance.now() / 1000;
    const hurried = p.waiting(now);
    const [first, last] = p.tap(k, now);
    const wait: number[] = [];
    for (let i = first; i < last; i++) wait.push(Math.max(0, p.at[i] - now));
    if (this.ready()) {
      const t0 = (this.ctx as BaseAudioContext).currentTime;
      this.drop(first, t0);
      const share = k / Math.max(1, s.from.length - 2);
      for (let i = first; i < last; i++) this.note(s, i, t0 + wait[i - first], share, i < s.from[k] || (hurried > 3 && i > first), i + 1 < last ? wait[i + 1 - first] - wait[i - first] : 1);
    }
    return { first, last, wait };
  }

  /** One note of the tune with what belongs to it: the music grows richer as the board empties. */
  private note(s: Score, i: number, when: number, share: number, quick: boolean, next: number): void {
    const n = s.notes[i];
    const own = s.from.indexOf(i) >= 0;
    this.play('tine', n.midi, when, (own ? 1 : 0.84) * (0.92 + 0.1 * share) * (quick ? 0.82 : 1) * even(n.midi), i);
    if (!n.chord) return;
    const onBeat = Math.abs(n.pos - Math.round(n.pos)) < 0.01;
    if ((n.again > 0 || share > 0.55) && !quick && (onBeat || n.len >= 1)) {
      const m = under(n);
      this.play('tine', m, when + 0.006, 0.36 * even(m), i);
      if (n.again > 1 && n.midi <= 79) this.play('tine', n.midi + 12, when + 0.012, 0.16, i);
    }
    this.due = Math.max(this.due, n.turn);
    if (!this.due || next < 0.14) return;
    this.play('bass', bassOf(n.chord), when, 0.62 + 0.3 * share, i);
    if (this.due === 2) this.chord(middleOf(n.chord), when, 0.62 + 0.38 * share, i);
    this.due = 0;
  }

  /** A soft chord takes the place of the one before. */
  private chord(tones: readonly number[], when: number, vel: number, note: number): void {
    for (const v of this.playing) if (v.voice === 'pad' && v.start < when) this.damp(v, when, 0.14);
    for (const m of tones) this.play('pad', m, when, vel, note);
  }

  /** A blocked arrow: a dull, short pluck. The tune does not move. */
  dull(): void {
    if (!this.ready() || !this.score) return;
    const c = this.ctx as BaseAudioContext;
    this.play('mute', above(50, (tonicOf(this.score.tune.key) + this.score.tune.up) % 12), c.currentTime, 1, -1);
  }

  /**
   * The board is empty and its picture appears: the closing phrase once more, in tempo and with all its harmony.
   * Returns when its last note sounds and when it has rung out (seconds from now), or null without sound.
   */
  close(delay: number): { final: number; end: number } | null {
    if (!this.score || !this.ready()) return null;
    const c = closing(this.score.tune);
    const wait = this.sing(c.sounds, delay);
    return { final: wait + c.final, end: wait + c.end };
  }

  /** The end of a level: the chord of its tune. */
  cheer(delay = 0): void {
    if (this.score && this.ready()) this.sing(flourish(this.score.tune), delay);
  }

  /** Plays these sounds; returns how long it waits before the first one. */
  private sing(sounds: readonly Sound[], delay: number): number {
    // Never on top of notes that still wait: they first have their turn.
    const c = this.ctx as BaseAudioContext;
    const t0 = this.playing.reduce((t, v) => (v.voice === 'tine' ? Math.max(t, v.start + 0.12) : t), c.currentTime + delay);
    for (const s of sounds) {
      if (s.voice === 'pad') for (const v of this.playing) if (v.voice === 'pad' && v.start < t0 + s.at - 0.02) this.damp(v, t0 + s.at, 0.14);
      this.play(s.voice, s.midi, t0 + s.at, s.vel * (s.voice === 'tine' ? even(s.midi) : 1), -1);
    }
    return t0 - c.currentTime;
  }

  /** The player leaves the board: what still sounds fades away, and the tune is over. */
  hush(): void {
    this.score = null;
    this.pacer = null;
    window.clearTimeout(this.timer);
    this.todo = [];
    this.rest();
  }

  /** What still sounds fades away; the tune can go on (an ad is coming). */
  rest(): void {
    const c = this.ctx;
    if (!c || !this.bus || !this.playing.length) return;
    const t = c.currentTime;
    const old = this.bus;
    old.gain.setTargetAtTime(0, t, 0.09);
    for (const v of this.playing) {
      if (v.start > t + 0.3) this.silence(v);
      else if (v.stop > t + 0.6) v.src.stop(t + 0.6);
    }
    this.playing = [];
    window.setTimeout(() => old.disconnect(), 900);
    this.bus = this.newBus();
  }

  // ---- voices --------------------------------------------------------------------

  /**
   * Sounds can be scheduled. After the very first touch, or the first one after a phone call, the clock still stands
   * for a moment: a note given then is heard as soon as it runs, so that no arrow is mute. A clock that does not
   * start gets no more notes: they would all come at once later on.
   */
  private ready(): boolean {
    const c = this.ctx;
    if (!this.enabled || !c || !this.bus || c.state === 'closed') return false;
    if (c.state === 'running') {
      this.asked = 0;
      return true;
    }
    if (!this.asked) this.asked = performance.now();
    return performance.now() - this.asked < 600;
  }

  private play(voice: Voice, midi: number, when: number, vel: number, note: number): void {
    const c = this.ctx as BaseAudioContext;
    this.playing = this.playing.filter((v) => v.stop > c.currentTime);
    // The same tongue cannot swing twice; and there is a limit to how many swing at all.
    for (const v of this.playing) if (v.midi === midi && v.voice === voice && v.start <= when) this.damp(v, when, 0.012);
    while (this.playing.length >= MOST) this.damp(this.playing[0], c.currentTime, 0.03);
    const src = c.createBufferSource();
    src.buffer = this.tone(voice, zone(midi));
    src.playbackRate.value = Math.pow(2, (midi - zone(midi)) / 12);
    const vol = c.createGain();
    vol.gain.value = LEVEL[voice] * vel;
    src.connect(vol);
    vol.connect(this.bus as GainNode);
    src.start(when);
    this.playing.push({ voice, midi, start: when, stop: when + (src.buffer as AudioBuffer).duration + 0.05, note, src, vol });
  }

  /** Fades a sound out from `when` on, and forgets it. */
  private damp(v: Playing, when: number, tau: number): void {
    v.vol.gain.setTargetAtTime(0, Math.max(when, v.start), tau);
    v.src.stop(Math.max(when, v.start) + tau * 6);
    this.playing = this.playing.filter((x) => x !== v);
  }

  private silence(v: Playing): void {
    v.src.stop();
    v.vol.disconnect();
    this.playing = this.playing.filter((x) => x !== v);
  }

  /** Takes back the sounds of the notes from `note` on that have not started: they get another time. */
  private drop(note: number, now: number): void {
    for (const v of this.playing.slice()) if (v.note >= note && v.start > now + 0.001) this.silence(v);
  }

  // ---- drawings --------------------------------------------------------------------

  private tone(voice: Voice, z: number): AudioBuffer {
    const c = this.ctx as BaseAudioContext;
    const key = `${voice} ${z}`;
    let b = this.tones.get(key);
    if (!b) {
      const rate = rateOf(voice, c.sampleRate);
      const d = DRAWN.get(`${key} ${rate}`) ?? draw(voice, z, rate);
      DRAWN.delete(`${key} ${rate}`);
      b = c.createBuffer(1, d.length, rate);
      b.getChannelData(0).set(d);
      this.tones.set(key, b);
    }
    return b;
  }

  /** Draws the sounds of a tune while the board comes in, one at a time so that nothing stutters. */
  private prepare(s: Score): void {
    if (!this.enabled) return;
    const want = new Set<string>();
    this.todo = [];
    const add = (voice: Voice, midi: number) => {
      const key = `${voice} ${zone(midi)}`;
      if (want.has(key)) return;
      want.add(key);
      this.todo.push([voice, zone(midi)]);
    };
    for (const n of s.notes) {
      add('tine', n.midi);
      if (n.chord) {
        add('bass', bassOf(n.chord));
        for (const m of middleOf(n.chord)) add('pad', m);
      }
    }
    add('mute', above(50, (tonicOf(s.tune.key) + s.tune.up) % 12));
    for (const n of s.notes) if (n.chord) add('tine', under(n));
    for (const x of closing(s.tune).sounds) add(x.voice, x.midi);
    const step = () => {
      const next = this.todo.shift();
      if (!next) return;
      const [voice, z] = next;
      if (this.ctx) this.tone(voice, z);
      else {
        // No audio clock yet: nearly every phone will run it at 48000.
        const rate = rateOf(voice, 48000);
        const key = `${voice} ${z} ${rate}`;
        if (!DRAWN.has(key)) DRAWN.set(key, draw(voice, z, rate));
      }
      this.timer = window.setTimeout(step, 12);
    };
    this.timer = window.setTimeout(step, 30);
  }
}
