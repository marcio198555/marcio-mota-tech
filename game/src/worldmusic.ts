// 5.0: the music of the worlds. Every world has a piece of its own, played by a small band (made by us, see
// assets/sound/music/SOURCES.txt). It lies in one file, in parts that fit on top of each other: the calm BED, the BEAT, the
// LIFT (strings, voices: the band opens up) and the LEAD (its tune). This file is their conductor: a board begins calmly, the
// beat comes in when one plays, the rest while it goes well; a slip and the band holds its breath for a moment; the last arrow
// brings one bar that turns round, and the piece begins again from the top, with everything. Parts come and go at the lines of
// the bars, and now and then one of them rests, so that one can listen for a long time.
//
// The arrows play along: whoever makes a note asks here for the key, the chord of the moment and the next place in the rhythm.
//
// One piece at a time is in the memory (some 40 megabytes unpacked, half as much on a weak phone). Without its file (the
// smallest web versions) the soft music that the code invents plays as before (music.ts).

import type { Sfx } from './audio';
import type { Instrument } from './bank';
import { lite } from './lite';
import { Music } from './music';
import { PIECES } from './pieces';
import type { Piece } from './pieces';
import { shiftOf } from './samples';
import { unpack } from './unpack';

type Layer = 'bed' | 'beat' | 'lift' | 'lead';
const LAYERS: readonly Layer[] = ['bed', 'beat', 'lift', 'lead'];
/** A loop turns round this long after its first bar, where the file holds the same sound twice. */
const TURN = 0.12;
/** Volume of the whole band, compared with the files. */
const BAND = 1.35;
/** From how warm on a layer plays, and below what it leaves again. */
const WARM: Readonly<Record<Layer, readonly [number, number]>> = { bed: [0, -1], beat: [1, 0.5], lift: [1.9, 1.3], lead: [2.6, 1.9] };
/** What plays where nothing is played: which layers, for how many bars, round and round. */
const STROLL: readonly (readonly [string, number])[] = [
  ['bed lead', 8], ['bed beat lift lead', 16], ['bed beat', 8], ['bed beat lift', 8], ['bed', 8], ['bed beat', 8], ['bed beat lift lead', 8], ['bed beat lift', 8], ['bed', 8],
];

/** A piece that is playing. */
interface Band {
  id: string;
  piece: Piece;
  buffer: AudioBuffer;
  /** How much later than written everything lies in the unpacked file. */
  shift: number;
  /** Where the music is: at the time `t0` of the audio clock its bar 1 was `p0` seconds ago. */
  t0: number;
  p0: number;
  bus: GainNode;
  gain: Record<Layer, GainNode>;
  src: AudioBufferSourceNode[];
  /** Layers that sound (or will at the next line). */
  on: Set<Layer>;
  /** A layer is on its way in: it sounds from this moment (audio clock) on. */
  due: Partial<Record<Layer, number>>;
  pump: GainNode | null;
}

/** What the arrows ask for. */
export interface Company {
  /** The band plays under this board. */
  readonly live: boolean;
  /** The next place in the rhythm near `t` (audio clock). */
  snap(t: number): number;
  /** The tones of the chord that sounds at `t` (half tones above C). */
  chord(t: number): readonly number[] | null;
  /** Somebody else has something to say: the band steps back for `secs` seconds, down to `to`. */
  hush(secs: number, to?: number): void;
}

export class WorldMusic implements Company {
  /** The music that the code invents, for when there is no file. */
  private readonly plain = new Music();
  private band: Band | null = null;
  /** Unpacked, or on its way: one piece. */
  private file: { id: string; got: Promise<{ buffer: AudioBuffer; shift: number } | null> } | null = null;
  private readonly none = new Set<string>();
  private filter: BiquadFilterNode | null = null;
  private duck: GainNode | null = null;
  private out: GainNode | null = null;
  private ctx: AudioContext | null = null;
  private wish = '';
  private wanted = false;
  private hidden = false;
  private held = false;
  private back = false;
  private timer = 0;
  private token = 0;
  private pace = 1;
  /** 0 to 3: how well it goes. */
  private heat = 0;
  /** A board is being played (else the band strolls through its parts). */
  private game = false;
  /** The arrows carry a tune of their own: the band leaves the melody to them. */
  private solo = false;
  private touched = 0;
  private beaten = 0;
  /** Bars (counted from the start) until which a layer rests, and since when it plays without a rest. */
  private rest: Partial<Record<Layer, number>> = {};
  private since: Partial<Record<Layer, number>> = {};
  private strollAt = 0;
  private soft = false;
  private quietTill = 0;

  constructor(private readonly sfx: Sfx) {}

  // ---- the switches of the game: the same as those of music.ts ------------------------------------------------------------

  unlock(): void {
    this.plain.unlock();
    this.sync();
  }

  /** Sound and music switches of the settings: it plays when both are on. */
  setWanted(on: boolean): void {
    this.wanted = on;
    this.sync();
  }

  /** The app went to the background (or came back). */
  setHidden(h: boolean): void {
    this.hidden = h;
    this.plain.setHidden(h);
    this.sync();
  }

  /** An ad is on screen (or finished). */
  hold(h: boolean): void {
    this.held = h;
    this.plain.hold(h);
    this.sync();
  }

  /** Something else makes music now (a card, a race, a toy of the album that sings), or has finished. */
  stepBack(b: boolean): void {
    if (b === this.back) return;
    this.back = b;
    this.sync();
  }

  /**
   * The piece of this place, and the mood of the invented music for when it is missing. `board`: the arrows bring a tune
   * ('own': that of the piece, 'song': another one, '': only notes that climb); null: no board, the band strolls.
   */
  place(id: string, mood: string, board: 'own' | 'song' | '' | null): void {
    this.plain.setMood(mood);
    this.tuned = !!board;
    this.solo = !!board;
    const game = board !== null;
    if (game !== this.game) {
      this.game = game;
      this.strollAt = this.bar();
      if (!game) this.heat = 0;
    }
    if (id !== this.wish) {
      this.wish = id;
      this.heat = Math.min(this.heat, 1.2);
    }
    this.sync();
  }
  private tuned = false;

  /** The band plays (or is just beginning). */
  get live(): boolean {
    return !!this.band && this.may();
  }

  /** There is music, or it is on its way. */
  get playing(): boolean {
    return this.may() && (this.timer !== 0 || this.plain.playing);
  }

  get mood(): string {
    return this.plain.mood;
  }

  /** For tests and for the curious. */
  get state(): { id: string; layers: string[]; bar: number; heat: number; piece: string } {
    const b = this.band;
    return { id: this.wish, layers: b ? LAYERS.filter((l) => b.on.has(l)) : [], bar: Math.floor(this.bar()), heat: this.heat, piece: b ? b.id : '' };
  }

  private may(): boolean {
    return this.wanted && !this.hidden && !this.held && !this.back;
  }

  // ---- what happens on the board ----------------------------------------------------------------------------------------------

  /** A board begins; `flow`: it follows another one by itself. */
  board(flow: boolean): void {
    this.touched = performance.now();
    if (!this.tuned) this.sfx.box.bring([this.voice]); // the instrument for single notes
    if (!flow) this.heat = Math.min(this.heat, 0.6);
    else this.heat = Math.max(1.2, this.heat * 0.9);
  }

  /** An arrow has left, the `chain`th in a row without a slip; `share` of the board is done. */
  good(chain: number, share: number): void {
    this.touched = performance.now();
    this.heat = Math.min(3, this.heat + 0.17 + 0.03 * Math.min(6, chain));
    if (share > 0.7) this.heat = Math.max(this.heat, 1.4); // the end of a board drives on
    const b = this.band;
    const c = this.ctx;
    if (!b || !c || !b.on.has('lead')) return;
    if (this.solo) {
      // after a win the band had the tune; now the arrows have one again
      if (c.currentTime > this.quietTill) {
        this.leadTill = 0;
        this.leave('lead', c.currentTime + 0.1);
      }
    } else {
      // the tune of the band makes room for the notes of the player
      const g = b.gain.lead.gain;
      g.cancelScheduledValues(c.currentTime);
      g.setTargetAtTime(0.45, c.currentTime, 0.03);
      g.setTargetAtTime(this.level('lead', b), c.currentTime + 0.5, 0.35);
    }
  }

  /** A blocked arrow: the band holds its breath, as if somebody had closed a door, and comes back within a bar. */
  slip(): void {
    this.touched = performance.now();
    this.heat = Math.max(0.7, this.heat - 1.2);
    const f = this.filter;
    const c = this.ctx;
    if (!f || !c || !this.band) return;
    const t = c.currentTime;
    f.frequency.cancelScheduledValues(t);
    f.frequency.setTargetAtTime(420, t, 0.02);
    f.frequency.setTargetAtTime(this.open(), t + 0.28, 0.45);
    for (const l of ['lead', 'lift'] as const) this.leave(l, t + 0.02);
  }

  /** The last arrow is out: one bar that turns round, on the next beat, and the piece from the top with the whole band. */
  win(): void {
    const b = this.band;
    const c = this.ctx;
    this.heat = 3;
    this.beaten++;
    this.touched = performance.now();
    if (!b || !c || !this.may()) return;
    const beat = 60 / b.piece.bpm;
    const pos = this.pos(b, c.currentTime + 0.05);
    const at = this.when(b, (Math.floor(pos / beat) + 1) * beat);
    const [from, secs] = b.piece.win;
    // What plays makes room exactly there.
    for (const l of LAYERS) {
      const g = b.gain[l].gain;
      g.cancelScheduledValues(c.currentTime);
      g.setValueAtTime(b.on.has(l) ? this.level(l, b) : 0, Math.max(c.currentTime, at - 0.03));
      g.linearRampToValueAtTime(0, at + 0.02);
    }
    this.shot(b, from, secs, at, 1);
    // The next bar 1 is one bar later: new players on the same instruments.
    const old = b.src;
    const next = at + (b.piece.beats * beat) / this.pace;
    for (const s of old) s.stop(at + 0.1);
    this.start(b, next);
    this.quietTill = next;
    this.rest = {};
    this.since = {};
    for (const l of LAYERS) this.enter(l, next, 0.012);
    this.leadTill = this.solo ? 8 : 16;
  }
  /** After a win the band may play its tune for so many bars, even when the arrows bring one of their own. */
  private leadTill = 0;

  /**
   * The flight that opens a world has begun and plays its own sound (audio.ts, world): the band is silent until it lands,
   * `secs` from now, and there stands bar 1 of the piece.
   */
  film(secs: number): void {
    const b = this.band;
    const c = this.ctx;
    if (!c) return;
    const now = c.currentTime;
    this.landing = this.quietTill = now + secs;
    if (!b) return;
    if (b.id !== this.wish) {
      this.dismiss(b, 0.4);
      this.band = null;
      return;
    }
    for (const l of LAYERS) {
      b.gain[l].gain.cancelScheduledValues(now);
      b.gain[l].gain.setTargetAtTime(0, now, 0.06);
    }
    for (const s of b.src) s.stop(now + 0.4);
    this.start(b, this.landing);
    this.enter('bed', this.landing, 0.01);
  }
  /** Audio clock: the piece must not begin before. */
  private landing = 0;

  /** A dialog lies over everything: the music goes on behind the glass. */
  private open(): number {
    return this.soft ? 900 : 20000;
  }

  /** Blitz: the last seconds run faster (1: as usual). */
  tempo(rate: number): void {
    const b = this.band;
    const c = this.ctx;
    if (rate === this.pace) return;
    if (b && c) {
      const beat = 60 / b.piece.bpm;
      const at = this.when(b, (Math.floor(this.pos(b, c.currentTime + 0.04) / beat) + 1) * beat);
      const p = this.pos(b, at);
      for (const s of b.src) s.playbackRate.setValueAtTime(rate, at);
      b.t0 = at;
      b.p0 = p;
    }
    this.pace = rate;
  }

  // ---- for those who play along ----------------------------------------------------------------------------------------------------

  /** Tonic of the piece that plays here (half tones above C), or null. */
  get home(): number | null {
    const p = PIECES[this.wish];
    return p && !this.none.has(this.wish) ? p.home : null;
  }

  /** What the arrows are played on here. */
  get voice(): Instrument {
    return PIECES[this.wish]?.voice ?? 'box';
  }

  /** There is a piece of this name. */
  has(id: string): boolean {
    return !!PIECES[id] && !this.none.has(id);
  }

  /** The piece of this place: a tune for the arrows is brought into its key (also when the music is off: it may be switched on). */
  pieceFor(id: string): Piece | null {
    return this.has(id) ? PIECES[id] : null;
  }

  snap(t: number): number {
    const b = this.band;
    if (!b) return t;
    const pair = (b.piece.pair * 60) / b.piece.bpm; // two small steps, the second one a little late when the piece swings
    const pos = this.pos(b, t);
    const k = Math.floor(pos / pair);
    const near = [k * pair, (k + b.piece.swing) * pair, (k + 1) * pair];
    let best = near[0];
    for (const x of near) if (Math.abs(x - pos) < Math.abs(best - pos)) best = x;
    return this.when(b, best);
  }

  /** The tones of the chord that sounds at `t` (half tones above C). */
  chord(t: number): readonly number[] | null {
    const b = this.band;
    if (!b) return null;
    const { bpm, beats, chords } = b.piece;
    const bar = this.pos(b, t) / ((beats * 60) / bpm);
    const row = chords[((Math.floor(bar) % chords.length) + chords.length) % chords.length];
    return row[Math.min(row.length - 1, Math.floor((bar - Math.floor(bar)) * row.length))];
  }

  // ---- the band ------------------------------------------------------------------------------------------------------------------------

  /** Seconds of music since bar 1, at the time `t` of the audio clock. */
  private pos(b: Band, t: number): number {
    return b.p0 + (t - b.t0) * this.pace;
  }

  private when(b: Band, pos: number): number {
    return b.t0 + (pos - b.p0) / this.pace;
  }

  private secs(b: Band): number {
    return (b.piece.beats * 60) / b.piece.bpm;
  }

  private bar(): number {
    const b = this.band;
    return b && this.ctx ? this.pos(b, this.ctx.currentTime) / this.secs(b) : 0;
  }

  /** Alone the bed may be a little louder, in the whole band it makes room. */
  private level(l: Layer, b: Band): number {
    const n = b.on.size;
    if (l === 'bed') return n <= 1 ? 1.45 : n === 2 ? 1.15 : 0.95;
    if (l === 'beat') return n <= 2 ? 1.05 : 0.95;
    return l === 'lead' && this.game && this.solo ? 0.9 : 1;
  }

  private sync(): void {
    const stage = this.sfx.stage;
    if (stage && stage.ctx !== this.ctx) this.build(stage.ctx, stage.out);
    const c = this.ctx;
    const able = !!this.wish && !!PIECES[this.wish] && !this.none.has(this.wish);
    const play = this.may() && able && !!c;
    // The invented music: only where no piece can play, and never under a tune of the arrows.
    this.plain.setWanted(this.wanted && !able);
    this.plain.stepBack(this.back || this.tuned);
    if (!c || !this.out) return;
    if (play && c.state !== 'running' && !this.hidden) c.resume().catch(() => undefined);
    const token = ++this.token;
    if (!play) {
      if (this.timer) {
        window.clearInterval(this.timer);
        this.timer = 0;
      }
      const slow = this.back && !this.hidden && !this.held;
      this.out.gain.cancelScheduledValues(c.currentTime);
      this.out.gain.setTargetAtTime(0, c.currentTime, slow ? 0.25 : 0.05);
      // It waits a little in case it is only for a moment, then it leaves the memory.
      window.setTimeout(() => {
        if (this.token !== token) return;
        if (this.band) this.dismiss(this.band, 0.05);
        this.band = null;
        if (this.back || !this.wanted) this.file = null;
      }, slow ? 1600 : 700);
      return;
    }
    this.out.gain.cancelScheduledValues(c.currentTime);
    this.out.gain.setTargetAtTime(BAND, c.currentTime, 0.2);
    if (!this.timer) this.timer = window.setInterval(() => this.tick(), 200);
    if (this.band?.id === this.wish) return;
    const id = this.wish;
    void this.load(id).then((got) => {
      if (!got) {
        this.none.add(id);
        if (this.wish === id) this.sync();
        return;
      }
      if (this.wish !== id || !this.may() || this.band?.id === id || this.ctx !== c) return;
      this.change(id, got.buffer, got.shift);
    });
  }

  private build(ctx: AudioContext, to: AudioNode): void {
    this.ctx = ctx;
    this.band = null;
    this.file = null;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.duck = ctx.createGain();
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 20000;
    this.filter.Q.value = 0.5;
    this.filter.connect(this.duck);
    this.duck.connect(this.out);
    this.out.connect(to);
  }

  private load(id: string): Promise<{ buffer: AudioBuffer; shift: number } | null> {
    if (this.file?.id === id) return this.file.got;
    const ctx = this.ctx as AudioContext;
    const got = fetch(`assets/sound/music/w-${id}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('none'))))
      .then((raw) => unpack(ctx, raw))
      .then((buffer) => ({ buffer, shift: shiftOf(buffer.getChannelData(0), buffer.sampleRate) }))
      .catch(() => null);
    this.file = { id, got };
    return got;
  }

  /** The next world: its piece is read while the last board of this one is still on. */
  ready(id: string): void {
    if (PIECES[id] && this.may() && !this.none.has(id) && !lite()) void fetch(`assets/sound/music/w-${id}.mp3`).catch(() => undefined);
  }

  /** Another piece: the old one fades at its next beat, the new one begins with its bar 1. */
  private change(id: string, buffer: AudioBuffer, shift: number): void {
    const c = this.ctx as AudioContext;
    const old = this.band;
    let at = c.currentTime + 0.08;
    if (old) {
      const beat = 60 / old.piece.bpm;
      at = Math.max(at, this.when(old, (Math.floor(this.pos(old, at) / beat) + 1) * beat));
      this.dismiss(old, 0.5, at);
      at += 0.12;
    }
    at = Math.max(at, this.landing);
    const piece = PIECES[id];
    const bus = c.createGain();
    bus.connect(this.filter as AudioNode);
    const node = () => {
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(bus);
      return g;
    };
    const b: Band = { id, piece, buffer, shift, t0: at, p0: 0, bus, gain: { bed: node(), beat: node(), lift: node(), lead: node() }, src: [], on: new Set(), due: {}, pump: null };
    this.band = b;
    this.pace = 1;
    this.rest = {};
    this.since = {};
    this.strollAt = 0;
    this.leadTill = 0;
    this.quietTill = this.landing;
    this.start(b, at);
    this.enter('bed', at, 0.25);
    if (!this.game && !this.solo) this.enter('lead', at, 0.25);
    else if (this.heat > 1.1) this.enter('beat', at, 0.02);
  }

  /** All the loops begin together at `at`, silently: from then on it is only a matter of opening them. */
  private start(b: Band, at: number): void {
    const c = this.ctx as AudioContext;
    b.t0 = at;
    b.p0 = 0;
    b.src = [];
    for (const l of LAYERS) {
      const [from, bars] = b.piece[l];
      const s = c.createBufferSource();
      s.buffer = b.buffer;
      s.loop = true;
      s.loopStart = from + b.shift + TURN;
      s.loopEnd = s.loopStart + bars * this.secs(b);
      s.playbackRate.value = this.pace;
      s.connect(b.gain[l]);
      s.start(at, Math.max(0, from + b.shift));
      b.src.push(s);
    }
    b.on = new Set();
    b.due = {};
    this.breathe(b, at);
  }

  /** The kick of the beat pushes the soft parts a little out of its way, four times a bar. */
  private breathe(b: Band, at: number): void {
    const depth = b.piece.pump;
    if (!depth || lite()) return;
    const c = this.ctx as AudioContext;
    const rate = 8000;
    const beat = 60 / b.piece.bpm;
    const curve = c.createBuffer(1, Math.ceil(beat * rate) + 8, rate);
    const d = curve.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = (i / rate) % beat;
      d[i] = -Math.min(1, t / 0.008) * Math.exp(-Math.max(0, t - 0.02) / (beat * 0.26));
    }
    const s = c.createBufferSource();
    s.buffer = curve;
    s.loop = true;
    s.loopStart = 0;
    s.loopEnd = beat;
    s.playbackRate.value = this.pace;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(g);
    g.connect(b.gain.bed.gain);
    g.connect(b.gain.lift.gain);
    s.start(at);
    b.src.push(s);
    b.pump = g;
  }

  private dismiss(b: Band, fade: number, at = 0): void {
    const c = this.ctx as AudioContext;
    const t = Math.max(c.currentTime, at);
    b.bus.gain.setTargetAtTime(0, t, fade / 3);
    for (const s of b.src) {
      try {
        s.stop(t + fade * 2 + 0.1);
      } catch {
        /* it never began */
      }
    }
    window.setTimeout(() => b.bus.disconnect(), (t - c.currentTime + fade * 2 + 0.3) * 1000);
  }

  /** Plays a part of the file once. */
  private shot(b: Band, from: number, secs: number, at: number, loud: number): void {
    const c = this.ctx as AudioContext;
    const s = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = loud;
    s.buffer = b.buffer;
    s.playbackRate.value = this.pace;
    s.connect(g);
    g.connect(b.bus);
    s.start(at, Math.max(0, from + b.shift), secs);
  }

  private enter(l: Layer, at: number, rise: number): void {
    const b = this.band;
    if (!b || b.on.has(l)) return;
    b.on.add(l);
    b.due[l] = at;
    this.since[l] = Math.round(this.pos(b, at) / this.secs(b));
    const g = b.gain[l].gain;
    const from = Math.max((this.ctx as AudioContext).currentTime, at - rise);
    g.cancelScheduledValues(from);
    g.setValueAtTime(0, from);
    g.linearRampToValueAtTime(this.level(l, b), at + 0.004);
    this.balance(b, at);
    if (l === 'beat' && b.pump) b.pump.gain.setTargetAtTime(b.piece.pump, at, 0.02);
  }

  private leave(l: Layer, at: number): void {
    const b = this.band;
    if (!b || !b.on.has(l) || l === 'bed') return;
    b.on.delete(l);
    delete b.due[l];
    delete this.since[l];
    const g = b.gain[l].gain;
    g.cancelScheduledValues(at - 0.05);
    g.setTargetAtTime(0, at - 0.05, l === 'beat' ? 0.03 : 0.12);
    this.balance(b, at);
    if (l === 'beat' && b.pump) b.pump.gain.setTargetAtTime(0, at, 0.1);
  }

  /** Who plays already gets a little softer or louder when others come or go. */
  private balance(b: Band, at: number): void {
    for (const l of b.on) if ((b.due[l] ?? 0) < at - 0.01) b.gain[l].gain.setTargetAtTime(this.level(l, b), at, 0.2);
  }

  /** Which layers should play now. */
  private want(bar: number): Set<Layer> {
    const b = this.band as Band;
    const out = new Set<Layer>(['bed']);
    if (!this.game) {
      let k = bar - this.strollAt;
      const all = STROLL.reduce((s, x) => s + x[1], 0);
      k = ((k % all) + all) % all;
      for (const [names, bars] of STROLL) {
        if (k < bars) {
          for (const l of LAYERS) if (names.indexOf(l) >= 0) out.add(l);
          break;
        }
        k -= bars;
      }
      return out;
    }
    for (const l of ['beat', 'lift', 'lead'] as const) {
      const [up, down] = WARM[l];
      let yes = this.heat >= (b.on.has(l) ? down : up);
      if (l === 'lead' && this.solo && bar >= this.leadTill) yes = false; // the melody belongs to the arrows
      if (bar < (this.rest[l] ?? 0)) yes = false;
      if (yes) out.add(l);
    }
    return out;
  }

  private tick(): void {
    const b = this.band;
    const c = this.ctx;
    // a page or a dialog over the game: the music is behind it
    const over = document.querySelector('#modal:not(.hidden)') !== null;
    if (over !== this.soft && this.filter && c) {
      this.soft = over;
      this.filter.frequency.setTargetAtTime(this.open(), c.currentTime, over ? 0.12 : 0.25);
    }
    if (!b || !c || c.state !== 'running') return;
    // Who thinks for a long time is left in peace, little by little.
    if (this.game) {
      const idle = (performance.now() - this.touched) / 1000;
      if (idle > 14) this.heat = Math.max(idle > 45 ? 0.3 : 1.1, this.heat - 0.012);
    }
    const now = c.currentTime;
    if (now < this.quietTill) return;
    const len = this.secs(b);
    const pos = this.pos(b, now);
    const bar = Math.floor(pos / len) + 1; // the bar that comes next (counted from 0)
    const line = this.when(b, bar * len);
    if (line - now > 0.45) return; // only shortly before a line: until then everything may change
    // Nobody plays without a rest: after a long time a layer pauses for some bars.
    for (const [l, most, pause] of [['lead', 32, 16], ['lift', 40, 8], ['beat', 72, 4]] as const) {
      if (this.game && b.on.has(l) && bar - (this.since[l] ?? bar) >= most) this.rest[l] = bar + pause;
    }
    const want = this.want(bar);
    for (const l of LAYERS) {
      if (b.on.has(l) && !want.has(l) && (l !== 'lead' || bar % 4 === 0 || !this.game)) this.leave(l, line);
      if (b.on.has(l) || !want.has(l)) continue;
      if (l === 'lead' && bar % 8) continue; // a tune begins with its first bar
      if (l === 'lift' && bar % 2) continue;
      if (l === 'beat') {
        // a bar of rising air first
        const cue = this.cue;
        if (cue && cue.bar === bar) this.enter('beat', line, 0.012);
        else if (!cue || cue.bar < bar) {
          this.cue = { bar: bar + 1 };
          const [from, secs] = b.piece.rise;
          this.shot(b, from, secs, line, 0.8);
        }
        continue;
      }
      if (l === 'lift' && !b.on.has('beat') && this.game) continue;
      this.enter(l, line, l === 'lead' ? 0.02 : 0.15);
    }
  }
  private cue: { bar: number } | null = null;

  /** Somebody sings or a fanfare sounds: the band steps back for `secs` seconds. */
  hush(secs: number, to = 0.25): void {
    const d = this.duck;
    const c = this.ctx;
    if (!d || !c) return;
    const t = c.currentTime;
    d.gain.cancelScheduledValues(t);
    d.gain.setTargetAtTime(to, t, 0.08);
    d.gain.setTargetAtTime(1, t + secs, 0.4);
  }
}
