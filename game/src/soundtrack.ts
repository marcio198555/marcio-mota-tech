// 4.0: music that plays on and on under the game. Our own pieces, played on recordings of real instruments
// (assets/sound/music, made by tools outside the game; the recordings are named in SOURCES.txt there).
//
// A loop file holds one loop and then its own first half second again: the player turns round inside the file, at
// a place where the music is the same before and after, so nothing is heard. Loops of one tempo that start from the
// same moment stay bar on bar: one can fade into the other at any time.

import { unpack } from './unpack';

/** Seconds of one turn of each loop. */
const LOOPS: Readonly<Record<string, number>> = {
  'prairie-theme': 71.111111, // second version: bright, with a beat (108 and 84 beats a minute)
  'prairie-bed': 53.333333,
  'pur-theme': 91.428571,
  // 5.0: the races
  'race-beach': 75.789478458,
  'race-mill': 66.666666667,
  'race-snow': 71.351360544,
  'race-city': 75,
  'race-canyon': 64,
  'race-sweet': 68.571428571,
  'race-jungle': 72.727278912,
  'race-space': 72,
  'race-manor': 65.753424036,
  'race-castle': 64,
  'race-reef': 65.084739229,
  'race-clouds': 69.565215420,
  'race-garage': 68.571428571,
  'race-podium': 32.542380952,
};
/** 5.0: these have a tempo and a key of their own: they begin with their first bar, alone, and whatever played before leaves. */
const alone = (name: string): boolean => name.startsWith('race-');
const TURN = 0.2;

interface Voice {
  gain: GainNode;
  src: AudioBufferSourceNode | null;
}

export class Soundtrack {
  enabled = true;
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly files = new Map<string, Promise<AudioBuffer | null>>();
  private readonly voices = new Map<string, Voice>();
  /** 5.0: how fast the loops run (1 = as recorded; faster is higher too). */
  private pace = 1;
  /** When bar 1 of the loops began. */
  private epoch = -1;
  private wanted: Record<string, number> = {};

  attach(ctx: AudioContext, to: AudioNode): void {
    if (this.ctx) return;
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.85;
    this.out.connect(to);
    if (Object.keys(this.wanted).length) this.play(this.wanted);
  }

  private file(name: string): Promise<AudioBuffer | null> {
    let f = this.files.get(name);
    if (!f) {
      const ctx = this.ctx as AudioContext;
      f = fetch(`assets/sound/music/${name}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('none'))))
        .then((b) => unpack(ctx, b))
        .catch(() => null);
      this.files.set(name, f);
    }
    return f;
  }

  /** 5.0: one loop of the races at this level; `fresh`: from its first bar again, even if it plays already. */
  solo(name: string, level: number, fade = 1.2, fresh = false): void {
    if (fresh) this.end(name, 0.12);
    this.play({ [name]: level }, fade);
  }

  /** 5.0: the loop is unpacked now, so that it can begin at once when it is needed. */
  ready(name: string): void {
    if (this.ctx && this.enabled) void this.file(name);
  }

  /** Loops of the races that were unpacked and are not wanted any more. */
  private forget(): void {
    for (const name of this.files.keys()) if (alone(name) && LOOPS[name] && !(name in this.wanted) && !this.voices.has(name)) this.files.delete(name);
  }

  /** 5.0: this loop fades away, stops and leaves the memory. */
  private end(name: string, fade: number): void {
    const { ctx } = this;
    const v = this.voices.get(name);
    if (!ctx || !v) return;
    this.voices.delete(name);
    v.gain.gain.cancelScheduledValues(ctx.currentTime);
    v.gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
    window.setTimeout(() => {
      try {
        v.src?.stop();
      } catch {
        /* it never started */
      }
      v.gain.disconnect();
      // 4.0: a loop is some thirty megabytes once it is unpacked: it leaves the memory with its music (it is read
      // again from its small file when the music comes back)
      if (!(name in this.wanted) && !this.voices.has(name)) this.files.delete(name);
    }, fade * 1000 + 600);
    if (!this.voices.size) this.epoch = -1;
  }

  /** These loops at these levels (0 to 1); every other loop fades away. Asked before the first touch, it starts with it. */
  play(levels: Readonly<Record<string, number>>, fade = 1.6): void {
    this.wanted = { ...levels };
    const { ctx, out } = this;
    if (!ctx || !out || !this.enabled) return;
    const now = ctx.currentTime;
    const own = Object.keys(levels).some(alone);
    this.forget();
    for (const [name, v] of [...this.voices]) {
      if (name in levels) continue;
      if (own || alone(name)) this.end(name, fade);
      else v.gain.gain.setTargetAtTime(0, now, fade / 3);
    }
    for (const [name, level] of Object.entries(levels)) {
      const turn = LOOPS[name];
      if (!turn) continue;
      let v = this.voices.get(name);
      if (!v) {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(out);
        v = { gain, src: null };
        this.voices.set(name, v);
        const voice = v;
        if (own) this.epoch = -1;
        void this.file(name).then((buf) => {
          if (!buf || voice.src || this.voices.get(name) !== voice) return;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.loopStart = TURN;
          src.loopEnd = TURN + turn;
          src.playbackRate.value = this.pace; // 5.0
          src.connect(voice.gain);
          const at = ctx.currentTime + 0.05;
          if (this.epoch < 0) this.epoch = at;
          src.start(at, (at - this.epoch) % turn);
          voice.src = src;
        });
      }
      v.gain.gain.setTargetAtTime(level, now, fade / 3);
    }
  }

  /** 5.0: beats since the first bar of what is playing (`bpm`: of that music); -1: nothing plays yet. */
  beats(bpm: number): number {
    const { ctx } = this;
    if (!ctx || this.epoch < 0 || !this.enabled || ctx.state !== 'running') return -1;
    return Math.max(0, ((ctx.currentTime - this.epoch) * bpm * this.pace) / 60);
  }

  /** 5.0: the last round of a duel: everything a little faster (and higher by as much). 1: as usual again. */
  tempo(rate: number): void {
    if (rate === this.pace) return;
    this.pace = rate;
    const ctx = this.ctx;
    if (!ctx) return;
    for (const v of this.voices.values()) v.src?.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.12);
  }

  /** 5.0: how fast it runs right now (1: as recorded). */
  get speed(): number {
    return this.pace;
  }

  /** The arrows sing: the music steps back for a moment. */
  duck(): void {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(0.5, now, 0.05);
    out.gain.setTargetAtTime(0.85, now + 0.9, 0.5);
  }

  /** A short piece, once (assets/sound/music/<name>.mp3). */
  once(name: string, level = 1): void {
    const { ctx, out } = this;
    if (!ctx || !out || !this.enabled) return;
    void this.file(name).then((buf) => {
      if (!buf) return;
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = level;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(out);
      src.start();
    });
  }

  /** Everything fades away and stops. */
  stop(fade = 0.8): void {
    this.wanted = {};
    this.pace = 1; // 5.0
    for (const name of [...this.voices.keys()]) this.end(name, fade);
    this.forget();
    this.epoch = -1;
  }
}
