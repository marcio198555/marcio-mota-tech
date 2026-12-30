// 4.0: music that plays on and on under the game. Our own pieces, played on recordings of real instruments
// (assets/sound/music, made by tools outside the game; the recordings are named in SOURCES.txt there).
//
// A loop file holds one loop and then its own first half second again: the player turns round inside the file, at
// a place where the music is the same before and after, so nothing is heard. Loops of one tempo that start from the
// same moment stay bar on bar: one can fade into the other at any time.

/** Seconds of one turn of each loop. */
const LOOPS: Readonly<Record<string, number>> = { 'prairie-theme': 71.111111, 'prairie-bed': 53.333333, 'pur-theme': 91.428571 }; // second version: bright, with a beat (108 and 84 beats a minute)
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
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null);
      this.files.set(name, f);
    }
    return f;
  }

  /** These loops at these levels (0 to 1); every other loop fades away. Asked before the first touch, it starts with it. */
  play(levels: Readonly<Record<string, number>>, fade = 1.6): void {
    this.wanted = { ...levels };
    const { ctx, out } = this;
    if (!ctx || !out || !this.enabled) return;
    const now = ctx.currentTime;
    for (const [name, v] of this.voices) if (!(name in levels)) v.gain.gain.setTargetAtTime(0, now, fade / 3);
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
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [name, v] of this.voices) {
      v.gain.gain.setTargetAtTime(0, now, fade / 3);
      const src = v.src;
      window.setTimeout(() => {
        try {
          src?.stop();
        } catch {
          /* it never started */
        }
        v.gain.disconnect();
        // 4.0: a loop is some thirty megabytes once it is unpacked: it leaves the memory with its music (it is read
        // again from its small file when the music comes back)
        if (!(name in this.wanted) && !this.voices.has(name)) this.files.delete(name);
      }, fade * 1000 + 600);
      this.voices.delete(name);
    }
    this.epoch = -1;
  }
}
