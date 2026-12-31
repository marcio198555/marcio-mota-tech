// 3.0: the recorded instruments of the music box (assets/sound/<name>.mp3, see bank.ts). They come after the first
// board is on the screen, the ones of its tune first. Until an instrument is here, or when it cannot be loaded, the
// music box plays the sounds it works out by itself: the game never waits for a file and never goes silent.

import { BANK } from './bank';
import type { Instrument } from './bank';
import { roomy } from './kept';
import { unpack } from './unpack';

export interface Loaded {
  buffer: AudioBuffer;
  /** How much later than written the notes start in this buffer (seconds): every decoder adds its own silence. */
  shift: number;
}

/** Decoded instruments take memory: only so many are kept (a tune needs four or five). */
const KEEP = 6;

/** Where the first note starts, compared with the 0.05 s it was given. */
export function shiftOf(d: Float32Array, rate: number): number {
  const n = Math.min(d.length, Math.round(rate * 0.4));
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
  if (top < 1e-4) return 0;
  let i = 0;
  while (Math.abs(d[i]) < top * 0.03) i++;
  // Never cut into the note: a breath earlier.
  return Math.max(-0.05, i / rate - 0.05 - 0.0015);
}

export class Samples {
  private readonly files = new Map<Instrument, ArrayBuffer>();
  private readonly loaded = new Map<Instrument, Loaded>();
  private readonly busy = new Set<string>();
  private ctx: BaseAudioContext | null = null;
  private wish: Instrument[] = [];
  /** A page opened straight from a folder may not read files: the tests that do so hear the worked-out sounds. */
  private readonly able = typeof location !== 'undefined' && location.protocol.startsWith('http');

  attach(ctx: BaseAudioContext): void {
    if (ctx !== this.ctx) this.loaded.clear();
    this.ctx = ctx;
    this.next();
  }

  /** These instruments are needed soon, the first ones first. */
  want(names: readonly Instrument[]): void {
    this.wish = [...new Set(names)];
    this.next();
  }

  get(name: Instrument): Loaded | null {
    return this.loaded.get(name) ?? null;
  }

  /** Everything asked for is ready (films and tests wait for it). */
  get complete(): boolean {
    return this.wish.every((n) => this.loaded.has(n));
  }

  /** One file or one decoding at a time, so that nothing stutters. */
  private next(): void {
    if (!this.able || this.busy.size) return;
    const file = this.wish.find((n) => !this.files.has(n));
    const raw = this.ctx ? this.wish.find((n) => this.files.has(n) && !this.loaded.has(n)) : undefined;
    if (raw) this.decode(raw);
    else if (file) this.fetch(file);
  }

  private done(key: string, failed: Instrument | null): void {
    this.busy.delete(key);
    if (failed) this.wish = this.wish.filter((n) => n !== failed); // not again for this board
    this.next();
  }

  private fetch(name: Instrument): void {
    const key = 'file ' + name;
    this.busy.add(key);
    fetch(`assets/sound/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        this.files.set(name, b);
        this.done(key, null);
      })
      .catch(() => this.done(key, name));
  }

  private decode(name: Instrument): void {
    const ctx = this.ctx as BaseAudioContext;
    const key = 'sound ' + name;
    this.busy.add(key);
    const ok = (buffer: AudioBuffer) => {
      if (ctx === this.ctx) {
        this.loaded.set(name, { buffer, shift: shiftOf(buffer.getChannelData(0), buffer.sampleRate) });
        for (const old of [...this.loaded.keys()]) if (this.loaded.size > KEEP && this.wish.indexOf(old) < 0) this.loaded.delete(old);
      }
      this.done(key, null);
    };
    if (roomy() < 3) return void unpack(ctx, (this.files.get(name) as ArrayBuffer).slice(0)).then(ok, () => this.done(key, name)); // 5.0: fewer samples where memory is short
    // Old web views only know the form with two functions. The bytes are copied: decoding uses them up.
    const p = ctx.decodeAudioData((this.files.get(name) as ArrayBuffer).slice(0), ok, () => this.done(key, name)) as Promise<AudioBuffer> | undefined;
    if (p && p.catch) p.catch(() => undefined);
  }
}

/** The recording closest to a note: its row in the table, and how fast it is played. */
export function pick(name: Instrument, midi: number): { row: readonly [number, number, number, number]; speed: number } {
  // The plates of the glockenspiel are played an octave lower: that is what makes them a music box.
  const near = midi + (name === 'box' ? 12.5 : 0);
  const rows = BANK[name] as readonly (readonly [number, number, number, number])[];
  let row = rows[0];
  for (const r of rows) if (Math.abs(r[0] - near) < Math.abs(row[0] - near)) row = r;
  return { row, speed: Math.pow(2, (midi - row[0]) / 12) };
}
