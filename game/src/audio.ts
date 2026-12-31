// Sound effects, made on the fly with the Web Audio API: no audio files.
// Each arrow that leaves plays the next note of a five-note scale, so a quick
// run of good moves turns into a little rising melody.
// 3.0: one key for everything one hears: every sound with a pitch is written for G and played in the key of the
// board: that of its tune, or of the music of its world when Melodies are off.

import { Soundtrack } from './soundtrack';
import { MusicBox } from './musicbox'; // 3.0
import type { Instrument } from './bank';
import { SoundBank } from './soundbank'; // 5.0
import { throatOf } from './clayvoice'; // 5.0
import type { SoundOptions } from './soundbank'; // 5.0

const SCALE = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
const BASE = 392; // G4
const LN = 12 / Math.log(2);

/** Semitones above C, as a number from 0 to 12 (not rounded). */
const pitch = (f: number): number => (((Math.log(f / 261.63) * LN) % 12) + 12) % 12;

/** What the thing that was touched is made of. */
function material(): 'honey' | 'wood' | 'glass' {
  const e = typeof window === 'undefined' ? undefined : window.event;
  const b = e && e.target instanceof Element ? e.target.closest('button, a, label, input, [role="button"], .btn, .mbtn') : null;
  if (!b) return 'glass';
  if (b.matches('.primary, .cta, .play, .honey, .go') || b.closest('.cta')) return 'honey';
  if (b.matches('label, input, [role="switch"], .seg, .tab, .chip') || b.closest('.seg, .switch, .tabs')) return 'wood';
  return 'glass';
}

export class Sfx {
  enabled = true;
  /** 3.0: the arrows of a board play a tune on it. */
  readonly box = new MusicBox();
  /** 4.0: music that plays on under the game. */
  readonly music = new Soundtrack();
  /** 5.0: the band of the world (worldmusic.ts): the notes of the arrows are played on its instrument, in its harmony. */
  band: { readonly live: boolean; readonly voice: Instrument; readonly home: number | null } | null = null;
  /** 5.0: sounds that lie in files, built in layers. */
  readonly bank = new SoundBank(() => this.stage, () => this.desk);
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
        this.music.attach(this.ctx, this.master); // 4.0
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

  /** 5.0: what the little sounds play, as a stream (for the sound of a film of a victory). */
  record(): MediaStream | null {
    if (!this.enabled || !this.ctx || !this.master || !this.ctx.createMediaStreamDestination) return null;
    this.recorded();
    this.tape = this.ctx.createMediaStreamDestination();
    this.master.connect(this.tape);
    return this.tape.stream;
  }

  recorded(): void {
    if (this.tape && this.master) {
      try {
        this.master.disconnect(this.tape);
      } catch {
        /* already */
      }
    }
    this.tape = null;
  }
  private tape: MediaStreamAudioDestinationNode | null = null;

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

  /** 3.0: key of the music behind the board (see music.ts): its tonic and mode. */
  private home = BASE;
  private minor = false;

  setKey(root: number, minor: boolean): void {
    this.home = root;
    this.minor = minor;
  }

  /** 3.0: the little sounds keep to the key: by how much `f` moves (half an octave at most) to become its tonic. */
  private key(f: number): number {
    const home = this.box.home ?? pitch(this.home);
    const up = (home - pitch(f) + 18) % 12;
    return Math.pow(2, (up - 6) / 12);
  }

  /** 3.0: step `i` of the five-note scale of the key, counted from the tonic near `f`. */
  private step(f: number, i: number): number {
    const scale = (this.box.home === null ? this.minor : this.box.minor) ? MINOR : SCALE;
    const o = Math.floor(i / 5);
    return f * this.key(f) * Math.pow(2, (scale[i - 5 * o] + 12 * o) / 12);
  }

  /**
   * 5.0: one of the small sounds of the family in glass, honey and wood (soundbank.ts); what has a pitch is recorded in C and goes
   * into the key of the music, `up` half tones above it (null: it has none). False: it is not there (yet), the old way.
   */
  private small(name: string, o: SoundOptions & { up?: number | null } = {}): boolean {
    this.bank.ready('small');
    const { up = 0, rate = 1, ...rest } = o;
    return this.bank.play('small', name, { ...rest, rate: up === null ? rate : rate * 2 ** ((this.turn() + up) / 12) });
  }

  /** How far the key of the music lies from C: -5 to 6 half tones. (A tune in minor stands in the same notes as the major key above it.) */
  private turn(): number {
    const b = this.band;
    let k = b?.live && b.home !== null ? b.home : (this.box.home ?? pitch(this.home));
    if (!(b?.live && b.home !== null) && (this.box.home === null ? this.minor : this.box.minor)) k += 3;
    return (((Math.round(k) % 12) + 17) % 12) - 5;
  }

  /** 5.0: collections: what an arrow sounds like when it goes, on top of its note. Without a set: a soft breath of air. */
  touch(voice: string): void {
    const k = this.key(523);
    const up = (f: number) => f * k;
    switch (voice) {
      case 'leather':
        this.noise(0.07, 0.34, 1500, 260);
        this.tone(up(196), 0.09, 'sine', 0.3, 0, up(98));
        this.noise(0.12, 0.08, 900, 2600, 0.04);
        break;
      case 'wood':
        this.noise(0.018, 0.3, 4200, 1400);
        this.tone(up(523), 0.07, 'triangle', 0.34, 0, up(440));
        this.tone(up(1318), 0.035, 'sine', 0.12);
        break;
      case 'glass':
        this.tone(up(2093), 0.3, 'sine', 0.15);
        this.tone(up(3136) * 1.006, 0.2, 'sine', 0.09, 0.012);
        this.tone(up(4186) * 0.997, 0.12, 'sine', 0.05, 0.02);
        break;
      case 'stone':
        this.noise(0.025, 0.3, 7000, 2000);
        this.tone(up(784), 0.16, 'sine', 0.2);
        this.tone(up(784) * 2.41, 0.09, 'sine', 0.1);
        break;
      case 'chalk':
        this.noise(0.1, 0.36, 3600, 1500);
        this.noise(0.03, 0.4, 2200, 700, 0.07);
        break;
      case 'metal':
        this.tone(up(1568), 0.34, 'sine', 0.13);
        this.tone(up(1568) * 2.76, 0.18, 'sine', 0.07);
        this.tone(up(1568) * 5.4, 0.07, 'sine', 0.04);
        this.noise(0.015, 0.15, 6500, 3500);
        break;
      case 'thread':
        this.tone(up(392), 0.22, 'triangle', 0.3);
        this.tone(up(392) * 2.003, 0.12, 'sine', 0.12);
        this.noise(0.09, 0.05, 1200, 3800);
        break;
      case 'ink':
        this.noise(0.2, 0.12, 700, 3200);
        this.tone(up(262), 0.1, 'sine', 0.18, 0.02, up(330));
        break;
      case 'neon':
        this.tone(up(330), 0.14, 'sawtooth', 0.06, 0, up(1320));
        this.tone(up(1320), 0.2, 'sine', 0.14, 0.05);
        break;
      case 'stars':
        this.tone(up(1568), 0.4, 'sine', 0.11);
        this.tone(up(2349), 0.45, 'sine', 0.09, 0.07);
        this.tone(up(3136), 0.5, 'sine', 0.06, 0.14);
        break;
      default:
        this.noise(0.13, 0.055, 500, 2800);
    }
  }

  /** 5.0: the last arrow of a board is out: a chord that opens. */
  finale(): void {
    if (this.small('finale')) return;
    this.noise(0.6, 0.09, 400, 5000);
    const third = this.third();
    [0, third, 3, 5].forEach((k, i) => this.tone(this.step(BASE * 0.5, k), 0.9, 'sine', 0.22, 0.02 + i * 0.03));
    [5, 7, 8, 10].forEach((k, i) => this.tone(this.step(BASE, k), 0.35, 'triangle', 0.09, 0.12 + i * 0.075));
  }

  /** Note number `i` of the rising scale (0 = lowest). */
  note(i: number): void {
    const b = this.band; // 5.0
    if (b?.live && this.box.climb(b.voice, i, b.home ?? 0)) return;
    const f = this.step(BASE, Math.min(i, 14));
    this.tone(f, 0.34, 'sine', 0.5);
    this.tone(f * 2, 0.16, 'triangle', 0.16);
  }

  bump(): void {
    if (this.small('knock', { vol: 1.1 })) return;
    const k = this.key(147);
    this.tone(147 * k, 0.2, 'triangle', 0.6, 0, 73.5 * k);
    this.tone(110 * k, 0.16, 'square', 0.1, 0.02);
  }

  win(): void {
    if (this.small('win')) return;
    // tonic, third, fifth, and again above (in minor the third of the scale is its second step)
    const third = this.third();
    [0, third, 3, 5, 5 + third].forEach((k, i) => {
      const f = this.step(BASE, k);
      this.tone(f, 0.5, 'sine', 0.42, i * 0.085);
      this.tone(f * 2, 0.25, 'triangle', 0.12, i * 0.085);
    });
  }

  fail(): void {
    if (this.small('fail')) return;
    const k = this.key(147);
    this.tone(294 * k, 0.3, 'triangle', 0.45, 0, 220 * k);
    this.tone(220 * k, 0.45, 'triangle', 0.4, 0.2, 147 * k);
  }

  /** 3.0: the step of the scale that is its third. */
  private third(): number {
    return (this.box.home === null ? this.minor : this.box.minor) ? 1 : 2;
  }

  private clicked = -1000;
  /** A button: the drops of honey sound round, switches and cards of wood dry, everything else is a touch on glass. */
  click(): void {
    const now = performance.now();
    if (now - this.clicked < 70) return; // (a dialog's button and what it starts: one touch)
    this.clicked = now;
    if (this.small(material())) return;
    this.tone(880 * this.key(880), 0.05, 'sine', 0.22);
  }

  hint(): void {
    if (this.small('hint')) return;
    const k = this.key(784);
    this.tone(784 * k, 0.14, 'sine', 0.3);
    this.tone(1175 * k, 0.2, 'sine', 0.3, 0.09);
  }

  // ---- 2.0 PLAY: special arrows (short, synthesized) ----

  /** 3.0: a blocked arrow on a board with a tune: a dull knock on wood under the muted string. */
  knock(): void {
    if (this.small('knock', { rate: 0.97 + 0.06 * Math.random() })) return;
    const k = this.key(98);
    this.noise(0.05, 0.3, 900, 180);
    this.tone(98 * k, 0.12, 'triangle', 0.55, 0, 49 * k);
  }

  /** Tap on a padlocked arrow: a dull metallic clunk. */
  lock(): void {
    if (this.small('lock', { up: null })) return;
    const k = this.key(140);
    this.tone(210 * k, 0.1, 'square', 0.18, 0, 140 * k);
    this.tone(1120 * k, 0.05, 'triangle', 0.12, 0.03);
  }

  /** The padlock opens: a click and a bright little rise. */
  opened(): void {
    if (this.small('opened')) return;
    // 2.0.1 DYNAMIC: a crisper click, then a little shimmer.
    this.noise(0.03, 0.3, 7000, 3000);
    const k = this.key(660);
    this.tone(1980 * k, 0.03, 'square', 0.1);
    this.tone(660 * k, 0.12, 'sine', 0.3, 0.05);
    this.tone(990 * k, 0.2, 'sine', 0.3, 0.12);
    this.tone(1320 * k, 0.3, 'sine', 0.16, 0.2);
    this.tone(1980 * k, 0.25, 'triangle', 0.05, 0.2);
  }

  /** A mystery arrow shows its direction. */
  reveal(): void {
    if (this.small('reveal')) return;
    const k = this.key(520);
    this.tone(520 * k, 0.1, 'triangle', 0.22, 0, 780 * k);
  }

  /** One bomb tick, higher and more urgent the closer to zero. */
  tick(left: number): void {
    if (this.small('tock', { up: left <= 1 ? 7 : left <= 2 ? 4 : 0, vol: left <= 1 ? 1.4 : 1.1 })) return;
    this.tone(this.step(1000, left <= 1 ? 3 : left <= 2 ? this.third() : 0), 0.05, 'square', 0.16);
  }

  /** The bomb left in time. */
  defuse(): void {
    if (this.small('defuse')) return;
    const k = this.key(500);
    this.tone(500 * k, 0.08, 'sine', 0.3);
    this.tone(750 * k, 0.1, 'sine', 0.3, 0.07);
    this.tone(1000 * k, 0.26, 'sine', 0.32, 0.14);
  }

  /** The bomb goes off. */
  boom(): void {
    this.blast(); // 2.0.1 DYNAMIC: noise-based blast
  }

  // ---- ice, ribbon, weathercock (from the set « small »; the plain ones only until it is there) ----

  /** A touch on a block of ice: it only rings. */
  iceRing(): void {
    if (this.small('icering')) return;
    const k = this.key(1320);
    this.tone(1320 * k, 0.35, 'sine', 0.18);
    this.tone(1990 * k, 0.25, 'sine', 0.08, 0.01);
  }

  /** An arrow left beside a block of ice: one crack. */
  iceCrack(): void {
    if (this.small('icecrack', { up: [0, 2, 4, 7][Math.floor(Math.random() * 4)] - 3 })) return;
    this.noise(0.05, 0.22, 6000, 2200);
  }

  /** The ice bursts. */
  iceBurst(): void {
    if (this.small('iceburst', { up: null })) return;
    this.noise(0.18, 0.3, 8000, 1500);
    this.tone(2400 * this.key(2400), 0.12, 'triangle', 0.08, 0.02);
  }

  /** The bow opens: both arrows are leaving. */
  ribbon(): void {
    if (this.small('ribbon')) return;
    this.noise(0.14, 0.12, 2500, 5000);
  }

  /** The weathercocks turn a quarter. */
  vaneTurn(): void {
    if (this.small('vane')) return;
    const k = this.key(900);
    this.tone(900 * k, 0.04, 'triangle', 0.1, 0.06);
    this.tone(1350 * k, 0.09, 'sine', 0.08, 0.1);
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
    if (this.small('blast', { up: null })) return;
    this.noise(0.7, 0.75, 2400, 90);
    this.tone(110, 0.55, 'sine', 0.7, 0, 34);
    this.tone(64, 0.7, 'triangle', 0.4, 0.03, 28);
    this.noise(0.08, 0.35, 6000, 2500, 0.01);
  }

  /** A combo reaches ×5, ×10, ×15...: a bright little arpeggio, higher at each step. */
  combo(tier: number): void {
    const k = Math.min(3, Math.max(1, tier));
    if (this.small('combo', { up: [0, 2, 4, 7][k] })) return;
    [0, 2, 3, 5].forEach((up, i) => {
      const f = this.step(BASE * 2, k + up); // 3.0: up the scale, so it never leaves the key
      this.tone(f, 0.22, 'sine', 0.26, 0.05 + i * 0.05);
      this.tone(f * 2, 0.12, 'triangle', 0.07, 0.05 + i * 0.05);
    });
  }

  /** Blitz start: 3, 2, 1 (and a higher note for "go"). */
  count(go: boolean): void {
    if (this.small(go ? 'go' : 'count')) return;
    if (go) {
      this.tone(this.step(784, 0), 0.32, 'sine', 0.4);
      this.tone(this.step(784, 3), 0.24, 'triangle', 0.12);
    } else this.tone(this.step(392, 3), 0.14, 'sine', 0.35);
  }

  /** Blitz: a board is cleared (time back). */
  cleared(): void {
    if (this.small('cleared')) return;
    [3, 5, 8].forEach((k, i) => this.tone(this.step(BASE, k), 0.2, 'sine', 0.3, i * 0.06));
  }

  /** Blitz, last ten seconds: one quiet tick per second, a little stronger in the last three. */
  clockTick(urgent = false): void {
    if (this.small('tock', { up: urgent ? 7 : 0, vol: urgent ? 1 : 0.7 })) return;
    this.tone(this.step(1175, urgent ? 3 : 0), 0.05, 'sine', urgent ? 0.16 : 0.1);
  }

  /** Blitz: time is up (no record). */
  timeUp(): void {
    if (this.small('timeup')) return;
    this.tone(this.step(BASE, 3), 0.18, 'sine', 0.35);
    this.tone(this.step(BASE, 0), 0.4, 'sine', 0.35, 0.16);
  }

  // ---- 2.1: hidden pictures ----

  /**
   * An arrow paints its piece of the picture: a soft mallet note and a stroke of the brush.
   * The melody climbs with the painted share (0..1); `move` makes it wave a little on the way.
   */
  paint(share: number, move: number): void {
    const k = Math.min(16, Math.round(Math.max(0, Math.min(1, share)) * 13) + [0, 2, 1, 3][move & 3]);
    const f = this.step(BASE * 0.5, k);
    this.tone(f, 0.55, 'sine', 0.44);
    this.tone(f * 2, 0.26, 'sine', 0.13);
    this.tone(f * 4.01, 0.08, 'triangle', 0.07);
    this.noise(0.17, 0.045, 1100, 4200);
  }

  /** 3.0: only the stroke of the brush: the note belongs to the tune of the board. */
  brush(): void {
    if (this.small('brush' + (1 + Math.floor(Math.random() * 3)), { up: null, vol: 1.2 })) return;
    this.noise(0.17, 0.03, 1100, 4200);
  }

  /** 3.0: the tiles close up into one image, without notes: the closing phrase is on. */
  sweep(): void {
    if (this.small('sweep', { up: null })) return;
    this.noise(0.36, 0.05, 500, 5200);
  }

  /** The tiles close up into one image. */
  gather(): void {
    if (this.small('gather')) return;
    this.noise(0.36, 0.06, 500, 5200);
    [0, 1, 2, 3, 4].forEach((k, i) => this.tone(this.step(BASE, k), 0.16, 'sine', 0.12, i * 0.055));
  }

  /** The picture is finished: a warm chord that opens, then a shimmer with the light. */
  picture(): void {
    if (this.small('chord')) return;
    const third = this.third();
    [0, 3, 5, 5 + third].forEach((k, i) => {
      const f = this.step(BASE * 0.5, k);
      this.tone(f, 1.1, 'sine', 0.3, i * 0.012);
      this.tone(f * 2, 0.5, 'triangle', 0.06, i * 0.012);
    });
    [5, 5 + third, 8, 10, 10 + third].forEach((k, i) => {
      const f = this.step(BASE, k);
      this.tone(f, 0.55, 'sine', 0.2, 0.12 + i * 0.085);
      this.tone(f * 2.01, 0.22, 'sine', 0.05, 0.12 + i * 0.085);
    });
  }

  // ---- 5.0: the Duel ----

  /** The arrow of the second player: the same notes, darker, so that each one hears his own. */
  note2(i: number): void {
    const f = this.step(BASE / 2, Math.min(i, 14));
    this.tone(f, 0.3, 'triangle', 0.5);
    this.tone(f * 3, 0.12, 'sine', 0.1);
  }

  /** The arrow of a toy that plays by itself: quiet, one can go on listening to one's own. */
  other(i: number): void {
    this.tone(this.step(BASE / 2, Math.min(i, 9)), 0.16, 'triangle', 0.13);
  }

  /** A snowball flies. */
  whoosh(): void {
    if (this.small('whoosh', { up: null })) return;
    this.noise(0.42, 0.2, 700, 3600);
    this.tone(260, 0.38, 'sine', 0.07, 0, 620);
  }

  /** ... and lands: a soft wet thud. */
  splat(): void {
    if (this.small('splat', { up: null })) return;
    this.noise(0.16, 0.5, 1500, 180);
    this.noise(0.3, 0.12, 5200, 900, 0.03);
    this.tone(150, 0.2, 'sine', 0.5, 0, 58);
  }

  /** 5.0: a small xylophone (half tones above its lowest note): the stones that sound. */
  xylo(semi: number): void {
    const f = 523.25 * 2 ** (semi / 12);
    this.tone(f, 0.95, 'sine', 0.44);
    this.tone(f * 3.01, 0.2, 'sine', 0.13);
    this.tone(f * 6.3, 0.06, 'sine', 0.07);
    this.noise(0.02, 0.05, 5200, 2400);
  }

  /** A lump is wiped away. */
  pop(): void {
    if (this.small('pop', { up: null, rate: 0.92 + 0.16 * Math.random() })) return;
    this.tone(340, 0.07, 'sine', 0.3, 0, 760);
    this.noise(0.05, 0.12, 4200, 1800);
  }

  /** 5.0: what one hears on the island; `size` of the toy (0.3 to 1): small ones sound higher; `key`: who it is. */
  isle(what: 'land' | 'splash' | 'honk' | 'meet' | 'giggle' | 'take' | 'photo' | 'bang', size = 0.4, key = ''): void {
    // 5.0: whoever is known laughs and says hello with a voice of its own
    if (key && (what === 'giggle' || what === 'meet') && this.box.react(what === 'meet' ? 'hello' : 'laugh', throatOf(key), 0.75 + 0.5 * Math.min(1, size))) return;
    const high = Math.max(0.6, Math.min(1.5, 0.4 / Math.max(0.2, size)));
    const file = what === 'land' ? 'land' + (size < 0.33 ? 1 : size < 0.55 ? 2 : 3) : what;
    if (this.small(file, { up: null, rate: what === 'land' ? 0.93 + 0.14 * Math.random() : what === 'splash' || what === 'photo' || what === 'bang' ? 1 : Math.sqrt(high) })) return;
    switch (what) {
      case 'land':
        this.tone(150 * high, 0.07, 'sine', 0.2, 0, 78 * high);
        this.noise(0.04, 0.05, 1900, 500);
        break;
      case 'splash':
        this.noise(0.5, 0.22, 900, 3400);
        this.noise(0.7, 0.10, 4200, 700, 0.12);
        this.tone(210, 0.28, 'sine', 0.1, 0.02, 90);
        break;
      case 'honk':
        [0, 0.17].forEach((t) => {
          this.tone(392 * Math.sqrt(high), 0.11, 'triangle', 0.22, t);
          this.tone(494 * Math.sqrt(high), 0.11, 'triangle', 0.16, t);
        });
        break;
      case 'meet':
        this.tone(620 * high, 0.09, 'sine', 0.2, 0, 930 * high);
        this.tone(830 * high, 0.10, 'sine', 0.16, 0.1, 1180 * high);
        break;
      case 'giggle':
        [0, 1, 2, 3].forEach((i) => this.tone((760 + 90 * (i % 2)) * high, 0.06, 'sine', 0.18, i * 0.075, (930 + 60 * i) * high));
        break;
      case 'take':
        this.tone(300 * high, 0.14, 'sine', 0.26, 0, 760 * high);
        break;
      case 'bang':
        this.noise(0.5, 0.16, 1500, 160);
        this.tone(110, 0.3, 'sine', 0.22, 0, 46);
        this.noise(0.9, 0.05, 6200, 2600, 0.16);
        break;
      case 'photo':
        this.noise(0.03, 0.3, 5200, 2600);
        this.noise(0.05, 0.22, 3600, 1400, 0.09);
        break;
    }
  }

  /** 5.0: for sounds that are made elsewhere (kart-sound.ts): where they go. Null: it is quiet. */
  get desk(): { ctx: AudioContext; out: AudioNode } | null {
    return this.enabled && this.ctx && this.master && this.ctx.state === 'running' ? { ctx: this.ctx, out: this.master } : null;
  }


  /** 5.0: for the music of the worlds: where it goes, also while the audio clock still stands. */
  get stage(): { ctx: AudioContext; out: AudioNode } | null {
    return this.ctx && this.master ? { ctx: this.ctx, out: this.master } : null;
  }

  /** 5.0: star number `i` (0 to 2) lands in its place. */
  star(i: number): void {
    this.small('star', { up: [0, 4, 7][Math.min(2, i)] });
  }

  /** 5.0: a lid of old wood opens, light comes out. False: only the old sounds are there. */
  chest(): boolean {
    return this.small('chest');
  }

  /** 5.0: a dialog comes, or goes. */
  sheet(open: boolean): void {
    this.small(open ? 'open' : 'shut');
  }

  /** 5.0: drops of honey, small coins: number `i` of a row that climbs. */
  drop(i: number): void {
    this.small('drop', { up: [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, i)] });
  }

  /** 5.0: a foot of clay, quietly. */
  foot(size = 0.4): void {
    this.small('step', { up: null, rate: Math.max(0.7, Math.min(1.5, 0.4 / Math.max(0.2, size))) * (0.95 + 0.1 * Math.random()) });
  }

  /** A round is won. */
  round(): void {
    if (this.small('round')) return;
    const third = this.third();
    [0, third, 3, 5].forEach((k, i) => {
      const f = this.step(BASE, k);
      this.tone(f, 0.26, 'sine', 0.34, i * 0.075);
      this.tone(f * 2, 0.14, 'triangle', 0.1, i * 0.075);
    });
  }
}
