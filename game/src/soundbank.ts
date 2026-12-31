// 5.0: the little sounds and those of the races: one file per set (assets/sound/fx/<set>.mp3, built in layers by tools outside the
// game; soundbank-list.ts says where each one lies). They go to the desk of the game (audio.ts). As long as a file is not there, `play`
// says no, and whoever asked makes the sound himself, as before.

import { FX } from './soundbank-list';
import { shiftOf } from './samples';
import { unpack } from './unpack';

type Desk = { ctx: AudioContext; out: AudioNode };
export type SoundSet = 'race' | 'wheels' | 'small' | `air-${string}`;
type Row = readonly [number, number, number?];

interface Sheet {
  ctx: AudioContext;
  buf: AudioBuffer | null;
  shift: number;
}

export interface SoundOptions {
  /** 1: as loud as it was made. */
  vol?: number;
  /** Faster and higher (2: an octave). */
  rate?: number;
  /** -1 left to 1 right. */
  pan?: number;
  /** Seconds from now. */
  delay?: number;
  /** Nothing above so many hertz: far away, or behind something. */
  cut?: number;
}

/** A sound that goes on: an engine, wheels, wind. */
export interface SoundLoop {
  readonly rate: AudioParam;
  readonly gain: AudioParam;
  readonly cut: AudioParam;
  readonly pan: AudioParam | null;
  stop(): void;
}

const bank = FX as unknown as Partial<Record<SoundSet, Readonly<Record<string, Row>>>>;

export class SoundBank {
  private readonly sheets = new Map<SoundSet, Sheet>();
  /** Files that are not there: not asked again. */
  private readonly none = new Set<SoundSet>();

  /** `stage`: where sounds go, also while the clock stands (for unpacking); `desk`: null while it is quiet. */
  constructor(
    private readonly stage: () => Desk | null,
    private readonly desk: () => Desk | null,
  ) {}

  /** Read and unpacked now, so that every sound of the set is there at once. */
  ready(set: SoundSet): void {
    const ctx = this.stage()?.ctx;
    if (!ctx || !bank[set] || this.none.has(set) || this.sheets.get(set)?.ctx === ctx) return;
    const sheet: Sheet = { ctx, buf: null, shift: 0 };
    this.sheets.set(set, sheet);
    fetch(`assets/sound/fx/${set}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('none'))))
      .then((raw) => unpack(ctx, raw))
      .then((buf) => {
        sheet.shift = shiftOf(buf.getChannelData(0), buf.sampleRate);
        sheet.buf = buf;
      })
      .catch(() => {
        this.none.add(set);
        this.sheets.delete(set);
      });
  }

  /** They are there. */
  has(set: SoundSet): boolean {
    return !!this.sheets.get(set)?.buf;
  }

  /** Its sounds are not needed for a while: it leaves the memory. */
  forget(set: SoundSet): void {
    this.sheets.delete(set);
  }

  private find(set: SoundSet, name: string): { d: Desk; sheet: Sheet; row: Row } | null {
    const d = this.desk();
    const row = bank[set]?.[name];
    const sheet = this.sheets.get(set);
    return d && row && sheet?.buf && sheet.ctx === d.ctx ? { d, sheet, row } : null;
  }

  /** Once. False: it is not there (yet). */
  play(set: SoundSet, name: string, o: SoundOptions = {}): boolean {
    const f = this.find(set, name);
    if (!f) return false;
    const { ctx, out } = f.d;
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    s.buffer = f.sheet.buf;
    s.playbackRate.value = o.rate ?? 1;
    g.gain.value = o.vol ?? 1;
    let last: AudioNode = s;
    if (o.cut) {
      const c = ctx.createBiquadFilter();
      c.type = 'lowpass';
      c.frequency.value = o.cut;
      last.connect(c);
      last = c;
    }
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      last.connect(p);
      last = p;
    }
    last.connect(g);
    g.connect(out);
    s.onended = () => g.disconnect();
    s.start(ctx.currentTime + (o.delay ?? 0), f.row[0] + f.sheet.shift, f.row[1]);
    return true;
  }

  /** Round and round, silent at first. Null: it is not there (yet). */
  loop(set: SoundSet, name: string, pan = false): SoundLoop | null {
    const f = this.find(set, name);
    if (!f) return null;
    const { ctx, out } = f.d;
    const s = ctx.createBufferSource();
    const c = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = f.sheet.buf;
    s.loop = true;
    // the file holds a little more on both sides: the turn stands inside, where both ends are the same sound
    s.loopStart = f.row[0] + f.sheet.shift + 0.02;
    s.loopEnd = s.loopStart + f.row[1];
    c.type = 'lowpass';
    c.frequency.value = 18000;
    g.gain.value = 0;
    s.connect(c);
    c.connect(g);
    let p: StereoPannerNode | null = null;
    if (pan && ctx.createStereoPanner) {
      p = ctx.createStereoPanner();
      g.connect(p);
      p.connect(out);
    } else g.connect(out);
    s.start(ctx.currentTime, s.loopStart + Math.random() * f.row[1]);
    return {
      rate: s.playbackRate,
      gain: g.gain,
      cut: c.frequency,
      pan: p ? p.pan : null,
      stop: () => {
        g.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
        try {
          s.stop(ctx.currentTime + 0.4);
        } catch {
          /* it has ended already */
        }
        window.setTimeout(() => (p ?? g).disconnect(), 600);
      },
    };
  }
}
