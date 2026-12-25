// Sound effects, made on the fly with the Web Audio API: no audio files.
// Each arrow that leaves plays the next note of a five-note scale, so a quick
// run of good moves turns into a little rising melody.

import { MusicBox } from './musicbox'; // 3.0

const SCALE = [0, 2, 4, 7, 9];
const BASE = 392; // G4

export class Sfx {
  enabled = true;
  /** 3.0: the arrows of a board play a tune on it. */
  readonly box = new MusicBox();
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private flight: GainNode | null = null; // 3.0
  private noiseBuf: AudioBuffer | null = null; // 2.0.1 DYNAMIC:

  /** Browsers only allow sound after a touch: call this from a touch handler. */
  unlock(): void {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const Ctor: typeof AudioContext | undefined =
          window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        this.box.attach(this.ctx); // 3.0
      }
      // 2.1: 'suspended', or 'interrupted' on an iPhone after a call or a change of app
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
    }
  }

  /** 3.0: the sound of the film that opens a world (assets/sound/worlds/<id>.mp3); it stops softly when the film does. */
  world(id: string): void {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master) return;
    this.worldOff();
    const out = ctx.createGain();
    out.gain.value = 1.6;
    out.connect(this.master);
    this.flight = out;
    const asked = ctx.currentTime;
    fetch(`assets/sound/worlds/${id}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('none'))))
      .then((b) => ctx.decodeAudioData(b))
      .then((buf) => {
        if (this.flight !== out) return;
        const s = ctx.createBufferSource();
        s.buffer = buf;
        s.connect(out);
        const late = Math.max(0, ctx.currentTime - asked);
        if (late < buf.duration - 0.3) s.start(0, late);
      })
      .catch(() => undefined);
  }

  /** 3.0 */
  worldOff(): void {
    const out = this.flight;
    this.flight = null;
    if (!out || !this.ctx) return;
    out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    window.setTimeout(() => out.disconnect(), 900);
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    slideTo = 0,
  ): void {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  /** 3.0: on a board with a tune the little sounds keep to its key: by how much `f` moves to become its tonic. */
  private key(f: number): number {
    const home = this.box.home;
    if (home === null) return 1;
    const up = (((home - 69 - 12 * Math.log2(f / 440)) % 12) + 18) % 12;
    return Math.pow(2, (up - 6) / 12);
  }

  /** Note number `i` of the rising scale (0 = lowest). */
  note(i: number): void {
    const k = Math.min(i, 14);
    const semi = 12 * Math.floor(k / 5) + SCALE[k % 5];
    const f = BASE * Math.pow(2, semi / 12);
    this.tone(f, 0.34, 'sine', 0.5);
    this.tone(f * 2, 0.16, 'triangle', 0.16);
  }

  bump(): void {
    this.tone(150, 0.2, 'triangle', 0.6, 0, 70);
    this.tone(104, 0.16, 'square', 0.1, 0.02);
  }

  win(): void {
    const chord = [0, 4, 7, 12, 16];
    chord.forEach((semi, i) => {
      const f = BASE * Math.pow(2, semi / 12);
      this.tone(f, 0.5, 'sine', 0.42, i * 0.085);
      this.tone(f * 2, 0.25, 'triangle', 0.12, i * 0.085);
    });
  }

  fail(): void {
    const k = this.key(147);
    this.tone(330 * k, 0.3, 'triangle', 0.45, 0, 220 * k);
    this.tone(220 * k, 0.45, 'triangle', 0.4, 0.2, 147 * k);
  }

  click(): void {
    this.tone(880, 0.05, 'sine', 0.22);
  }

  hint(): void {
    const k = this.key(784);
    this.tone(784 * k, 0.14, 'sine', 0.3);
    this.tone(1175 * k, 0.2, 'sine', 0.3, 0.09);
  }

  // ---- 2.0 PLAY: special arrows (short, synthesized) ----

  /** Tap on a padlocked arrow: a dull metallic clunk. */
  lock(): void {
    this.tone(210, 0.1, 'square', 0.18, 0, 140);
    this.tone(1400, 0.05, 'triangle', 0.12, 0.03);
  }

  /** The padlock opens: a click and a bright little rise. */
  opened(): void {
    // 2.0.1 DYNAMIC: a crisper click, then a little shimmer.
    this.noise(0.03, 0.3, 7000, 3000);
    this.tone(1800, 0.03, 'square', 0.1);
    const k = this.key(660);
    this.tone(660 * k, 0.12, 'sine', 0.3, 0.05);
    this.tone(990 * k, 0.2, 'sine', 0.3, 0.12);
    this.tone(1320 * k, 0.3, 'sine', 0.16, 0.2);
    this.tone(1980 * k, 0.25, 'triangle', 0.05, 0.2);
  }

  /** A mystery arrow shows its direction. */
  reveal(): void {
    const k = this.key(520);
    this.tone(520 * k, 0.1, 'triangle', 0.22, 0, 780 * k);
  }

  /** One bomb tick, higher and more urgent the closer to zero. */
  tick(left: number): void {
    this.tone(left <= 1 ? 1500 : left <= 2 ? 1250 : 1000, 0.05, 'square', 0.16);
  }

  /** The bomb left in time. */
  defuse(): void {
    const k = this.key(500);
    this.tone(500 * k, 0.08, 'sine', 0.3);
    this.tone(750 * k, 0.1, 'sine', 0.3, 0.07);
    this.tone(1000 * k, 0.26, 'sine', 0.32, 0.14);
  }

  /** The bomb goes off. */
  boom(): void {
    this.blast(); // 2.0.1 DYNAMIC: noise-based blast
  }

  // ---- 2.0.1 DYNAMIC: Blitz, combos, a stronger blast ----

  /** Short burst of filtered noise (the body of a blast). */
  private noise(dur: number, vol: number, from: number, to: number, delay = 0): void {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master || ctx.state !== 'running') return;
    if (!this.noiseBuf) {
      const len = Math.round(ctx.sampleRate * 0.8);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        d[i] = (seed / 0x7fffffff) * 2 - 1;
      }
    }
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(from, t);
    lp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  /** The bomb goes off: a thump, a crack and a rumble that fades. */
  blast(): void {
    this.noise(0.7, 0.75, 2400, 90);
    this.tone(110, 0.55, 'sine', 0.7, 0, 34);
    this.tone(64, 0.7, 'triangle', 0.4, 0.03, 28);
    this.noise(0.08, 0.35, 6000, 2500, 0.01);
  }

  /** A combo reaches ×5, ×10, ×15...: a bright little arpeggio, higher at each step. */
  combo(tier: number): void {
    const k = Math.min(3, Math.max(1, tier));
    const base = BASE * Math.pow(2, (k * 2) / 12) * 2;
    [0, 4, 7, 12].forEach((semi, i) => {
      const f = base * Math.pow(2, semi / 12);
      this.tone(f, 0.22, 'sine', 0.26, 0.05 + i * 0.05);
      this.tone(f * 2, 0.12, 'triangle', 0.07, 0.05 + i * 0.05);
    });
  }

  /** Blitz start: 3, 2, 1 (and a higher note for "go"). */
  count(go: boolean): void {
    if (go) {
      this.tone(880, 0.32, 'sine', 0.4);
      this.tone(1320, 0.24, 'triangle', 0.12);
    } else this.tone(587, 0.14, 'sine', 0.35);
  }

  /** Blitz: a board is cleared (time back). */
  cleared(): void {
    [0, 7, 12].forEach((semi, i) => this.tone(BASE * 1.5 * Math.pow(2, semi / 12), 0.2, 'sine', 0.3, i * 0.06));
  }

  /** Blitz, last ten seconds: one quiet tick per second, a little stronger in the last three. */
  clockTick(urgent = false): void {
    this.tone(urgent ? 1560 : 1320, 0.05, 'sine', urgent ? 0.16 : 0.1);
  }

  /** Blitz: time is up (no record). */
  timeUp(): void {
    this.tone(660, 0.18, 'sine', 0.35);
    this.tone(440, 0.4, 'sine', 0.35, 0.16);
  }

  // ---- 2.1: hidden pictures ----

  /**
   * An arrow paints its piece of the picture: a soft mallet note and a stroke of the brush.
   * The melody climbs with the painted share (0..1); `move` makes it wave a little on the way.
   */
  paint(share: number, move: number): void {
    const k = Math.min(16, Math.round(Math.max(0, Math.min(1, share)) * 13) + [0, 2, 1, 3][move & 3]);
    const f = BASE * 0.5 * Math.pow(2, Math.floor(k / 5) + SCALE[k % 5] / 12);
    this.tone(f, 0.55, 'sine', 0.44);
    this.tone(f * 2, 0.26, 'sine', 0.13);
    this.tone(f * 4.01, 0.08, 'triangle', 0.07);
    this.noise(0.17, 0.045, 1100, 4200);
  }

  /** 3.0: only the stroke of the brush: the note belongs to the tune of the board. */
  brush(): void {
    this.noise(0.17, 0.03, 1100, 4200);
  }

  /** 3.0: the tiles close up into one image, without notes: the closing phrase is on. */
  sweep(): void {
    this.noise(0.36, 0.05, 500, 5200);
  }

  /** The tiles close up into one image. */
  gather(): void {
    this.noise(0.36, 0.06, 500, 5200);
    [0, 2, 4, 7, 9].forEach((semi, i) => this.tone(BASE * Math.pow(2, semi / 12), 0.16, 'sine', 0.12, i * 0.055));
  }

  /** The picture is finished: a warm chord that opens, then a shimmer with the light. */
  picture(): void {
    [0, 7, 12, 16].forEach((semi, i) => {
      const f = BASE * 0.5 * Math.pow(2, semi / 12);
      this.tone(f, 1.1, 'sine', 0.3, i * 0.012);
      this.tone(f * 2, 0.5, 'triangle', 0.06, i * 0.012);
    });
    [12, 16, 19, 24, 28].forEach((semi, i) => {
      const f = BASE * Math.pow(2, semi / 12);
      this.tone(f, 0.55, 'sine', 0.2, 0.12 + i * 0.085);
      this.tone(f * 2.01, 0.22, 'sine', 0.05, 0.12 + i * 0.085);
    });
  }
}
