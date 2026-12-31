// 3.0: the music box: plays the tune of a board, a bite each time an arrow leaves.
//
// The instruments are recordings (see samples.ts). Until they are here, and on phones that cannot spare the memory,
// every sound is worked out in the code: a tine is a sum of dying sine waves, as on a real music box, plus the small
// knock of the pin on the wood, drawn once into a buffer. Either way a note costs the phone next to nothing.
//
//   notes -> volume of this board -> (a little of it through a small room) -> limiter -> speaker
//   soft strings in the key of the tune, that step back while a bite sounds -^
//
// The limiter is a curve, not a compressor: a compressor would hold every sound back by 6 ms, and a note must start
// with the tap. Nothing here waits for a timer: everything is written ahead on the audio clock.

import { Space } from './space';
import type { Instrument } from './bank';
import { lipsAt, phrase, register, sing, utter } from './clayvoice';
import type { Mood, Sung, Throat } from './clayvoice';
import { lite } from './lite';
import { Pacer } from './pacer';
import { Samples, pick } from './samples';
import { above, around, bassOf, closing, flourish, homeOf, middleOf, passage, richness, under, whole } from './tunes';
import type { Note, Role, Score, Sound, Tune } from './tunes';
import type { Company } from './worldmusic'; // 5.0

type Voice = 'tine' | 'bass' | 'pad' | 'mute';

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

/** What a sound is for: the parts of the music, the echo of a line, the strings behind the board, a blocked arrow. */
type Part = Role | 'echo' | 'bed' | 'mute';
/** Volume of a singing toy, and of the instrument that plays the same notes with it, compared with playing alone. */
const VOICE = 0.38;
const BESIDE = 0.42;

/** Volume of each part, with recordings, and with the sounds of the code (which of them plays it). */
const LEVEL: Readonly<Record<Part, number>> = { lead: 0.87, second: 0.28, bass: 0.5, chord: 0.17, fan: 0.48, echo: 0.42, bed: 0.12, mute: 0.4 };
const DRAWN_LEVEL: Readonly<Record<Part, readonly [Voice, number]>> = {
  lead: ['tine', 0.36], second: ['tine', 0.12], bass: ['bass', 0.2], chord: ['pad', 0.035], fan: ['tine', 0.17], echo: ['tine', 0.17], bed: ['pad', 0], mute: ['mute', 0.38],
};
/** No more sounds than this at a time: the oldest makes room. */
const MOST = 30;
/** The echo of a line waits at least this long after its last touch, and at most so long (seconds). */
const ECHO_SOON = 0.95;
const ECHO_LATE = 1.3;
/** The strings behind the board while a bite sounds, compared with their own volume. */
const BACK = 0.3;

interface Playing {
  part: Part;
  midi: number;
  /** Times of the audio clock: start, and when it stops by itself. */
  start: number;
  stop: number;
  /** Number of its note in the tune; -1: not one of them. */
  note: number;
  src: AudioBufferSourceNode;
  vol: GainNode;
  heard: Heard | null;
}

/** What was really played, for films and tests: time of the audio clock, instrument, note. */
export interface Heard {
  t: number;
  part: Part | 'voice';
  midi: number;
  by: string;
  vel: number;
}

/** What a tap brought: the notes whose time is new, and when each one sounds (seconds from now). */
export interface Plan {
  first: number;
  last: number;
  wait: number[];
  /** The line that was finished: the music box repeats it, note by note, unless the next arrow comes first. */
  echo: { first: number; last: number; wait: number[] } | null;
}

/** Higher notes sound louder to the ear: this evens out the sounds of the code. */
const even = (midi: number): number => Math.pow(10, (-2.3 * ((midi - 79) / 12)) / 20);

let box: MusicBox | null = null;
/** For the picture: how far the mouth of the toy is open right now, 0 (closed, or it does not sing) to 1. */
export const mouth = (): number => (box ? box.mouth() : 0);
/** 5.0: how far it is open, and how broad (-1 round to 1). */
export const lips = (): [number, number] => (box ? box.lips() : [0, 0]);

export class MusicBox {
  /** Sound switch of the settings. */
  enabled = true;
  /** Soft strings behind the board (the Music switch). */
  strings = true;
  /** Set by films and tests: every sound is written down here. */
  heard: Heard[] | null = null;
  readonly samples = new Samples();
  /** 5.0: the band of the world (worldmusic.ts). While it plays, the arrows play only the tune: chords and bass are its part. */
  company: Company | null = null;
  /** The board in play. */
  private score: Score | null = null;
  private pacer: Pacer | null = null;
  private ctx: BaseAudioContext | null = null;
  private sum: AudioNode | null = null;
  private room: AudioNode | null = null;
  /** Volume of this board: it fades out when the player leaves. */
  private bus: GainNode | null = null;
  private space: Space | null = null;
  private phones = false;
  /** Volume of the echo of a line, and of the strings: they make way for the arrows. */
  private echo: GainNode | null = null;
  private bed: { gain: GainNode; src: AudioBufferSourceNode[] } | null = null;
  private playing: Playing[] = [];
  private readonly tones = new Map<string, AudioBuffer>();
  private todo: [Voice, number][] = [];
  private timer = 0;
  private late = 0;
  /** A chord (2) or a bass note (1) that was left out in a hurry comes with the next note that has time for it. */
  private due = 0;
  /** When the first note was given to a clock that stood still. */
  private asked = 0;
  private begun = false;
  /** The toy that sings: when its song starts, on the clock of the picture (seconds). */
  private song: { throat: Throat; sung: Sung[]; t0: number; stop: ((now: number) => void) | null } | null = null;
  /** When the toy of the album has finished (milliseconds on the clock of the page). */
  private until = 0;

  constructor() {
    box = this;
  }

  /** The audio clock is there (after the first touch), or another one for a film. */
  attach(ctx: BaseAudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;
    this.tones.clear();
    this.playing = [];
    this.echo = null;
    this.bed = null;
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
    this.space = null;
    this.room = null;
    if (!lite()) {
      const echo = ctx.createConvolver();
      const ir = room(ctx.sampleRate);
      const b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate);
      ir.forEach((d, c) => b.getChannelData(c).set(d));
      echo.buffer = b;
      const wet = ctx.createGain();
      wet.gain.value = 0.3;
      echo.connect(wet);
      wet.connect(half);
      this.room = echo;
    }
    this.bus = this.newBus();
    if (!lite()) this.samples.attach(ctx);
  }

  /** Headphones are on (and the player wants the sound around his head). */
  setPhones(on: boolean): void {
    this.phones = on;
    if (this.space) this.space.phones = on;
  }

  /** The next arrow flies out there: x -1 (left) to 1 (right), y -1 (down) to 1 (up). */
  spot(x: number, y: number): void {
    this.space?.from(x, y);
  }

  private newBus(): GainNode | null {
    if (!this.ctx || !this.sum) return null;
    const g = this.ctx.createGain();
    // 3.0: through the space around the player (space.ts); the echo of the room stays where it is.
    if (!this.space) {
      this.space = new Space(this.ctx, this.sum);
      this.space.phones = this.phones;
    }
    g.connect(this.space.input);
    if (this.room) g.connect(this.room);
    return g;
  }

  /** 5.0: the band plays under this board right now. */
  private get joined(): boolean {
    return !!this.company?.live;
  }

  /** The key of the music on this board: its tonic (0 = C), or null without a tune. */
  get home(): number | null {
    return this.score ? homeOf(this.score.tune) : null;
  }

  /** 3.0: the key is a minor one. */
  get minor(): boolean {
    return !!this.score && this.score.tune.key.endsWith('m');
  }

  // ---- a board -----------------------------------------------------------------

  /**
   * A board begins with this music (null: a board without a tune). `done`: arrows that are gone already.
   * `next`: it follows another one by itself: the last chord rings out under it, longer when both are in the same key.
   */
  start(score: Score | null, done = 0, next = false): void {
    const same = !!score && !!this.score && homeOf(score.tune) === homeOf(this.score.tune);
    this.hush(next ? (same ? 1.1 : 0.45) : 0);
    this.score = score;
    this.pacer = score ? new Pacer(score) : null;
    this.due = 0;
    if (!score) return;
    this.pacer?.skip(done);
    this.prepare(score);
  }

  /** Arrow number `k` (from 0) leaves: its bite. The plan is the same with the sound off. */
  tap(k: number): Plan | null {
    const s = this.score;
    const p = this.pacer;
    if (!s || !p || k < 0 || k >= s.from.length - 1) return null;
    const now = performance.now() / 1000;
    const hurried = p.waiting(now);
    const band = this.joined ? this.company : null; // 5.0
    const clock = band && this.ctx ? this.ctx.currentTime - now : 0;
    p.snap = band ? (t) => band.snap(t + clock) - clock : null;
    const [first, last] = p.tap(k, now);
    const wait: number[] = [];
    for (let i = first; i < last; i++) wait.push(Math.max(0, p.at[i] - now));
    // The end of a line, but not of the tune: the music box repeats it.
    const l = s.lines.indexOf(last) - 1;
    let echo: Plan['echo'] = null;
    if (l >= 0 && l < s.lines.length - 2 && !band) { // (5.0: the band fills the silence)
      const a = s.lines[l];
      const from = Math.max(wait[wait.length - 1] + 0.55, Math.min(ECHO_LATE, Math.max(ECHO_SOON, p.pace * 1.15)));
      echo = { first: a, last, wait: s.notes.slice(a, last).map((n) => from + (n.at - s.notes[a].at) * s.beat) };
    }
    if (this.ready()) {
      const t0 = (this.ctx as BaseAudioContext).currentTime;
      this.stopEcho(t0);
      const begun = this.drop(first, t0);
      for (let i = first; i < last; i++) if (!begun.has(i)) this.note(s, i, t0 + wait[i - first], i < s.from[k] || (hurried > 3 && i > first), i + 1 < last ? wait[i + 1 - first] - wait[i - first] : 1);
      let end = wait[wait.length - 1] + 0.7;
      if (echo) {
        this.repeat(s, l, t0 + echo.wait[0]);
        end = echo.wait[echo.wait.length - 1] + 0.9;
      }
      this.stepBack(t0, end);
    }
    return { first, last, wait, echo };
  }

  /** One note of the tune, and the harmony of its line. */
  private note(s: Score, i: number, when: number, quick: boolean, next: number): void {
    const n = s.notes[i];
    if (!n) return; // never a sound without its note
    const own = s.from.indexOf(i) >= 0;
    this.play('lead', n.midi, when, (own ? 1 : 0.88) * (quick ? 0.82 : 1), n.len * s.beat, i);
    if (this.joined) {
      // 5.0: the band has the harmony; from the third line on the octave shines along with the strong notes
      this.due = 0;
      if (n.line > 1 && n.pos < 0.01 && n.midi < 85) this.play('second', n.midi + 12, when + 0.006, 0.55, n.len * s.beat, i);
      return;
    }
    const opening = s.lines.indexOf(i) >= 0;
    const rich = richness(n.line, s.lines.length - 1);
    this.due = Math.max(this.due, opening ? 2 : n.turn);
    const hurry = next < 0.14;
    for (const x of around({ ...n, turn: hurry ? 0 : (this.due as Note['turn']) }, quick ? Math.min(2, rich) : rich, false, s.beat)) {
      if (x.role === 'chord') this.changeChord(when);
      this.play(x.role, x.midi, when + x.at, x.vel, x.len, i);
    }
    if (!hurry) this.due = 0;
  }

  /** The music box repeats line `l`, softly, from `when` on. */
  private repeat(s: Score, l: number, when: number): void {
    const c = this.ctx as BaseAudioContext;
    const bus = this.newBus();
    if (!bus) return;
    this.echo = bus;
    bus.gain.setValueAtTime(1, c.currentTime);
    const rich = Math.min(2, richness(l + 1, s.lines.length - 1));
    for (const x of passage(s.notes, s.lines[l], s.lines[l + 1], rich, s.beat)) {
      this.play(x.role === 'lead' ? 'echo' : x.role, x.midi, when + x.at, x.role === 'lead' ? x.vel : x.vel * 0.55, x.len, -2, bus);
    }
  }

  /** The next arrow plays: the echo stops at once. */
  private stopEcho(now: number): void {
    if (!this.echo) return;
    const bus = this.echo;
    this.echo = null;
    bus.gain.setTargetAtTime(0, now, 0.02);
    for (const v of this.playing.slice()) {
      if (v.note !== -2) continue;
      if (v.start > now + 0.001) this.silence(v);
      else {
        v.src.stop(now + 0.16);
        this.playing = this.playing.filter((x) => x !== v);
      }
    }
    window.setTimeout(() => bus.disconnect(), 600);
  }

  /** Chords take turns: the one before fades out. */
  private changeChord(when: number): void {
    for (const v of this.playing) if (v.part === 'chord' && v.start < when - 0.03) this.damp(v, when, 0.16);
  }

  /** A blocked arrow: a dull, short pluck. The tune does not move. */
  dull(): void {
    if (!this.ready() || !this.score) return;
    this.play('mute', above(50, homeOf(this.score.tune)), (this.ctx as BaseAudioContext).currentTime, 1, 0.1, -1);
  }

  /**
   * The board is empty and its picture appears: the closing phrase once more, in tempo and with all its harmony.
   * With a throat the toy sings it. Returns when it starts, when its last note sounds and when it has rung out (seconds
   * from now); null without sound: then only the mouth of the toy moves.
   */
  close(delay: number, throat: Throat | null = null): { start: number; final: number; end: number } | null {
    if (!this.score) return null;
    const c = closing(this.score.tune);
    if (!this.ready()) {
      if (throat) this.voice(throat, c.sounds, delay, false);
      return null;
    }
    const wait = this.all(c.sounds, delay, throat);
    this.company?.hush(wait + c.end, 0); // 5.0: its own tempo and harmony: the band listens
    this.space?.circle((this.ctx as BaseAudioContext).currentTime + wait, c.final + 0.5); // 3.0: once around the head
    this.stepBack((this.ctx as BaseAudioContext).currentTime, wait + c.end + 60);
    return { start: wait, final: wait + c.final, end: wait + c.end };
  }

  /** The end of a level: the chord of its tune. (5.0: with the band: the chord of the moment, quickly up, in its rhythm.) */
  cheer(delay = 0): void {
    if (!this.score || !this.ready()) return;
    const c = this.ctx as BaseAudioContext;
    const chord = this.joined ? this.company?.chord(c.currentTime + delay + 0.1) : null;
    if (chord) this.run(chord, c.currentTime + delay);
    else this.all(flourish(this.score.tune), delay);
  }

  /** 5.0: six tones of a chord, one after the other up into the light. */
  private run(chord: readonly number[], from: number): void {
    const up: number[] = [];
    for (let m = 67; up.length < 6 && m < 96; m++) if (chord.indexOf(m % 12) >= 0) up.push(m);
    up.forEach((midi, i) => this.play('lead', midi, from + 0.02 + i * 0.062, 0.72 - i * 0.04, 1.2, -1));
  }

  /** 5.0: one note on the instrument of the world, for boards without a tune (`i`: how high on the ladder of the chord). */
  climb(by: Instrument, i: number, home: number): boolean {
    if (!this.ready() || !this.bus) return false;
    const c = this.ctx as BaseAudioContext;
    this.voice1 = by;
    const chord = this.company?.chord(c.currentTime) ?? null;
    // the five notes that always fit; on a beat of the band rather one of its chord
    const five = [0, 2, 4, 7, 9].map((x) => (x + home) % 12);
    const steps: number[] = [];
    for (let m = above(62, home); m < 94; m++) if (five.indexOf(m % 12) >= 0) steps.push(m);
    const k = i < steps.length ? i : steps.length - 1 - ((i - steps.length) % 3);
    let midi = steps[Math.max(0, k)];
    if (chord && i % 2 === 0 && chord.indexOf(midi % 12) < 0) for (const d of [2, -2, 3, -3, 1]) if (chord.indexOf((midi + d) % 12) >= 0) {
      midi += d;
      break;
    }
    this.play('lead', midi, c.currentTime, 0.95, 0.5, -1);
    return true;
  }
  private voice1: Instrument = 'box';

  /** 5.0: these instruments are needed soon (a world without tunes). */
  bring(names: readonly Instrument[]): void {
    if (!this.score) this.samples.want(names);
  }

  /** A toy of the album is touched: it sings its tune, as soon as its instruments are there (they get a second). */
  perform(t: Tune, throat: Throat | null = null): void {
    this.hush();
    this.score = { tune: t, form: '', notes: [], from: [0], lines: [0], beat: 60 / t.tempo, beats: 0 };
    this.samples.want(this.players(t));
    this.until = Infinity;
    const patience = performance.now() + 1000;
    const go = () => {
      if (!lite() && !this.samples.complete && performance.now() < patience) {
        this.timer = window.setTimeout(go, 50);
        return;
      }
      const w = whole(t);
      let wait = 0.12;
      if (this.ready()) wait = this.all(w.sounds, wait, throat);
      else if (throat) this.voice(throat, w.sounds, wait, false);
      this.until = performance.now() + (wait + w.end) * 1000;
      this.company?.hush(wait + w.end, 0); // 5.0: the band listens
    };
    go();
  }

  /** A toy of the album is singing, or about to. */
  get performing(): boolean {
    return performance.now() < this.until;
  }

  /** How far the mouth of the singing toy is open right now, 0 to 1. Also with the sound off: then it sings in silence. */
  mouth(): number {
    return this.lips()[0];
  }

  /** 5.0: also how broad the lips are: round for an « o », broad for an « i ». */
  lips(): [number, number] {
    const s = this.song;
    return s ? lipsAt(s.throat, s.sung, performance.now() / 1000 - s.t0) : [0, 0];
  }

  /** 5.0: a toy laughs, yawns, says hello: its own voice, without a song (one that sings goes on singing). `vol`: 1 = near. */
  react(mood: Mood, throat: Throat, vol = 1): boolean {
    if (this.performing) return true;
    if (!this.ready() || !this.bus) return false;
    const now = performance.now();
    if (now - this.said < 420) return true;
    this.said = now;
    const c = this.ctx as AudioContext;
    const sung = utter(mood, throat, this.moods++);
    const t0 = c.currentTime + 0.02;
    const last = sung[sung.length - 1];
    this.song?.stop?.(c.currentTime);
    const stop = sing(c, this.bus, throat, sung, t0, VOICE * vol * { laugh: 2.1, yawn: 1.5, hello: 1.1, wow: 1.4, ouch: 1.8 }[mood]); // (short sounds need more to be heard)
    this.company?.hush(last.at + last.len, 0.55);
    if (this.heard) for (const n of sung) this.heard.push({ t: t0 + n.at, part: 'voice', midi: n.midi, by: n.word ?? throat.word, vel: n.vel });
    this.song = { throat, sung, t0: now / 1000 + 0.02 + Math.min(0.25, c.outputLatency || c.baseLatency || 0), stop };
    return true;
  }
  private said = -1000;
  private moods = 0;

  /** The toy sings the tune of these sounds, `wait` seconds from now. */
  private voice(throat: Throat, sounds: readonly Sound[], wait: number, aloud: boolean): void {
    const lead = sounds.filter((x) => x.role === 'lead');
    const up = register(lead.map((x) => x.midi), throat.size);
    // The last note is held until the chord has opened.
    const sung = phrase(throat, lead.map((x, i) => ({ at: x.at, len: i === lead.length - 1 ? Math.max(1.25, x.len) : x.len, midi: x.midi + up, vel: x.vel })));
    const c = this.ctx as AudioContext | null;
    // The ear is a little behind the clock: the mouth waits for the sound.
    const late = aloud && c ? Math.min(0.25, c.outputLatency || c.baseLatency || 0) : 0;
    let stop = null;
    if (aloud && c && this.bus) {
      const t0 = c.currentTime + wait;
      stop = sing(c, this.bus, throat, sung, t0, VOICE);
      if (this.heard) for (const n of sung) this.heard.push({ t: t0 + n.at, part: 'voice', midi: n.midi, by: throat.word, vel: n.vel });
    }
    this.song = { throat, sung, t0: performance.now() / 1000 + wait + late, stop };
  }

  /** Plays these sounds, sung by a toy if it has a throat; returns how long it waits before the first one. */
  private all(sounds: readonly Sound[], delay: number, throat: Throat | null = null): number {
    // Never on top of notes that still wait: they first have their turn.
    const c = this.ctx as BaseAudioContext;
    const t0 = this.playing.reduce((t, v) => (v.part === 'lead' ? Math.max(t, v.start + 0.12) : t), c.currentTime + delay);
    for (const s of sounds) {
      if (s.role === 'chord') this.changeChord(t0 + s.at);
      this.play(s.role, s.midi, t0 + s.at, throat && s.role === 'lead' ? s.vel * BESIDE : s.vel, s.len, -1);
    }
    if (throat) this.voice(throat, sounds, t0 - c.currentTime, true);
    return t0 - c.currentTime;
  }

  /** The player leaves the board: what still sounds fades away, and the tune is over. */
  hush(ring = 0): void {
    this.until = 0;
    this.score = null;
    this.pacer = null;
    window.clearTimeout(this.timer);
    this.todo = [];
    this.rest(ring);
  }

  /** What still sounds fades away; the tune can go on (an ad is coming). `ring`: seconds that it may go on sounding first. */
  rest(ring = 0): void {
    this.song?.stop?.(this.ctx?.currentTime ?? 0);
    this.song = null;
    const c = this.ctx;
    if (!c || !this.bus) return;
    const t = c.currentTime;
    this.stopEcho(t);
    if (this.bed) {
      this.bed.gain.gain.cancelScheduledValues(t);
      this.bed.gain.gain.setTargetAtTime(0, t, 0.25);
      for (const x of this.bed.src) x.stop(t + 1.6);
      this.bed = null;
    }
    if (!this.playing.length) return;
    const old = this.bus;
    old.gain.setTargetAtTime(0, t + ring, ring ? 0.2 : 0.09);
    for (const v of this.playing) {
      if (v.start > t + (ring || 0.3)) this.silence(v);
      else if (v.stop > t + ring * 2 + 0.6) v.src.stop(t + ring * 2 + 0.6);
    }
    this.playing = [];
    window.setTimeout(() => old.disconnect(), 900 + ring * 2000);
    this.bus = this.newBus();
  }

  // ---- the strings behind the board ------------------------------------------------

  /** Tonic and fifth of the tune, very soft: they never rub against a note of it. */
  private bedOn(): void {
    const c = this.ctx as BaseAudioContext;
    const s = this.score;
    const all = this.samples.get('bed');
    if (this.bed || !this.strings || !s || !all || !this.sum) return;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.connect(this.sum);
    const src = [above(46, homeOf(s.tune)), above(52, homeOf(s.tune) + 7)].map((midi, k) => {
      const { row, speed } = pick('bed', midi);
      const x = c.createBufferSource();
      x.buffer = all.buffer;
      x.playbackRate.value = speed;
      x.loop = true;
      x.loopStart = all.shift + row[1] + 0.05;
      x.loopEnd = x.loopStart + row[2];
      const v = c.createGain();
      v.gain.value = LEVEL.bed * (k ? 0.8 : 1);
      x.connect(v);
      v.connect(gain);
      x.start(c.currentTime, x.loopStart + k * 1.7);
      return x;
    });
    this.bed = { gain, src };
  }

  /** They step back for the next `secs` seconds, then come forward again, slowly. */
  private stepBack(now: number, secs: number): void {
    if (this.joined) return; // 5.0
    this.bedOn();
    if (!this.bed) return;
    const g = this.bed.gain.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(BACK, now, 0.06);
    g.setTargetAtTime(1, now + secs, 0.9);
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

  /** Who plays a part of this tune. */
  private by(part: Part): Instrument | null {
    const t = this.score?.tune;
    if (!t && part === 'lead') return this.voice1; // 5.0
    if (!t || part === 'mute') return null;
    if (part === 'chord') return 'strings';
    if (part === 'fan') return 'harp';
    if (part === 'echo') return t.dry ? t.band[0] : 'box';
    if (part === 'bed') return 'bed';
    return t.band[part === 'lead' ? 0 : part === 'bass' ? 1 : 2];
  }

  /** The instruments of a tune, the most important first. */
  private players(t: Tune): Instrument[] {
    return [t.band[0], 'strings', 'box', 'bed', t.band[1], t.band[2], 'harp'];
  }

  private play(part: Part, midi: number, when: number, vel: number, len: number, note: number, bus = this.bus): void {
    const c = this.ctx as BaseAudioContext;
    this.playing = this.playing.filter((v) => v.stop > c.currentTime);
    // The same string cannot sound twice; and there is a limit to how many sound at all.
    const busy = this.playing.filter((v) => v.start <= when && v.stop > when);
    const dry = this.score?.tune.dry && (part === 'lead' || part === 'echo');
    for (const v of busy) if (v.part === part && (dry || v.midi === midi)) this.damp(v, when, 0.02);
    if (busy.length >= MOST) this.damp(busy[0], when, 0.04);
    const src = c.createBufferSource();
    const vol = c.createGain();
    const g = vol.gain;
    const name = this.by(part);
    const real = name ? this.samples.get(name) : null;
    let stop: number;
    if (name && real) {
      const { row, speed } = pick(name, midi);
      const loud = LEVEL[part] * vel * row[3];
      src.buffer = real.buffer;
      src.playbackRate.value = speed;
      stop = when + row[2] / speed;
      if (part === 'chord' || name === 'flute' || name === 'strings') {
        // Bowed or blown: they swell, last as long as they are needed, and breathe out.
        g.setValueAtTime(0, when);
        g.setTargetAtTime(loud, when, part === 'chord' ? 0.11 : 0.03);
        const hold = part === 'chord' ? Math.max(len, 2.4) : Math.max(0.25, len * 0.95);
        g.setTargetAtTime(0, when + hold, part === 'chord' ? 0.55 : 0.11);
        stop = Math.min(stop, when + hold + (part === 'chord' ? 2.8 : 0.7));
      } else {
        // Struck or plucked: it rings on after its time, but not into everything that follows.
        g.setValueAtTime(loud, when);
        g.setTargetAtTime(0, when + Math.max(0.35, len) + 0.75, 0.42);
        stop = Math.min(stop, when + Math.max(0.35, len) + 3.2);
      }
      src.start(when, Math.max(0, real.shift + row[1]), row[2]);
      src.stop(stop);
    } else {
      const [voice, level] = DRAWN_LEVEL[part];
      src.buffer = this.tone(voice, zone(midi));
      src.playbackRate.value = Math.pow(2, (midi - zone(midi)) / 12);
      g.value = level * vel * (voice === 'tine' ? even(midi) : 1);
      stop = when + (src.buffer as AudioBuffer).duration + 0.05;
      src.start(when);
    }
    src.connect(vol);
    vol.connect(bus as GainNode);
    let heard: Heard | null = null;
    if (this.heard) this.heard.push((heard = { t: when, part, midi, by: name && real ? name : 'code', vel }));
    this.playing.push({ part, midi, start: when, stop, note, src, vol, heard });
  }

  /** Fades a sound out from `when` on. It stays in the list: as long as it has not started, it can still be taken back. */
  private damp(v: Playing, when: number, tau: number): void {
    const t = Math.max(when, v.start);
    const end = t + tau * 6;
    if (end >= v.stop) return;
    v.vol.gain.cancelScheduledValues(t);
    v.vol.gain.setTargetAtTime(0, t, tau);
    v.src.stop(end);
    v.stop = end;
  }

  /** It has not started: it never will. */
  private silence(v: Playing): void {
    v.src.stop();
    v.vol.disconnect();
    this.playing = this.playing.filter((x) => x !== v);
    if (this.heard && v.heard) this.heard = this.heard.filter((x) => x !== v.heard);
  }

  /**
   * Takes back the sounds of the notes from `note` on that have not started: they get another time. The two clocks are
   * not exactly alike: returns the notes that are starting at this very moment, they are not played again.
   */
  private drop(note: number, now: number): Set<number> {
    const begun = new Set<number>();
    for (const v of this.playing) if (v.note >= note && v.part === 'lead' && v.start <= now + 0.006) begun.add(v.note);
    for (const v of this.playing.slice()) if (v.note >= note && !begun.has(v.note)) this.silence(v);
    return begun;
  }

  // ---- drawings and recordings ---------------------------------------------------------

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

  /** While the board comes in: the sounds of its tune, the recordings if there is room for them. */
  private prepare(s: Score): void {
    if (!this.enabled) return;
    if (!lite()) {
      // The very first board first gets on the screen in peace.
      window.clearTimeout(this.late);
      this.late = window.setTimeout(() => this.samples.want(this.players(s.tune)), this.begun ? 0 : 900);
      this.begun = true;
      if (this.players(s.tune).every((n) => this.samples.get(n))) return;
    }
    const want = new Set<string>();
    this.todo = [];
    const add = (voice: Voice, midi: number) => {
      const key = `${voice} ${zone(midi)}`;
      if (want.has(key)) return;
      want.add(key);
      this.todo.push([voice, zone(midi)]);
    };
    for (const n of s.notes) add('tine', n.midi);
    add('mute', above(50, homeOf(s.tune)));
    for (const n of s.notes) {
      if (!n.chord) continue;
      add('bass', bassOf(n.chord));
      for (const m of middleOf(n.chord)) add('pad', m);
      add('tine', under(n));
    }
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
