// 5.0: the sounds of the kart races: an engine that climbs through its gears, tyres that sing in a slide, the wind, a neighbour
// that drives past, balloons, arrows, honey, thunder. They lie in two files, built in layers (soundbank.ts: « race » what happens,
// « wheels » what goes on, see kart-motor.ts); until those are there, or without them, simpler ones are made here.

import type { Sfx } from './audio';
import { KartMotor } from './kart-motor';
import type { Ride } from './kart-motor';
import type { SoundOptions } from './soundbank';

interface Loop {
  src: AudioBufferSourceNode;
  soft: BiquadFilterNode;
  out: GainNode;
  pan?: StereoPannerNode;
}

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** Never dull, not even under water. */
const CLEAR = ['warn', 'light', 'go', 'lap', 'coin', 'got', 'level1', 'level2', 'level3', 'tick'];

/** What the road is made of at `s` (kart-road.ts, ROW): 1 wood, -1 ice, -2 a bridge of bricks, -3 glass and light, else 0. */
export function roadKind(road: { n: number; ds: number; row: Float32Array }, s: number): number {
  const i = Math.floor(s / road.ds) % road.n;
  return road.row[(i < 0 ? i + road.n : i) * 11 + 5];
}

export class KartSound {
  private engine: Loop | null = null;
  private other: Loop | null = null;
  private tyres: Loop | null = null;
  private air: Loop | null = null;
  private folk: Loop | null = null;
  private bufs: { ctx: AudioContext; motor: AudioBuffer; hiss: AudioBuffer; squeal: AudioBuffer; crowd: AudioBuffer } | null = null;
  private gear = 0;
  private rev = 0;
  private chain = 0;
  private chainAt = 0;

  private readonly motor: KartMotor;
  private readonly last = new Map<string, number>();
  private nearWas = 0;
  private passed = 0;

  constructor(private readonly sfx: Sfx) {
    this.motor = new KartMotor(sfx.bank, () => sfx.desk?.ctx.currentTime ?? 0);
  }

  /** The files are read now (the garage opens). */
  ready(): void {
    this.sfx.bank.ready('race');
  }

  /** Who drives, and where: before a race. */
  ride(car: string, course: string): void {
    this.sfx.bank.ready('race');
    this.sfx.bank.ready('wheels');
    this.motor.ride(car, course);
  }

  /** The races are over for now: their sounds leave the memory. */
  leave(): void {
    this.stop();
    this.motor.leave();
    this.sfx.bank.forget('race');
    this.sfx.bank.forget('wheels');
  }

  /** One of the sounds from the file. Under water they are dull, but not those that tell something. */
  private fx(name: string, o: SoundOptions = {}): boolean {
    // two balloons that burst at the same moment: once is enough, twice would only be too loud
    const now = this.sfx.desk?.ctx.currentTime ?? 0;
    if (now - (this.last.get(name) ?? -1) < 0.05) return true;
    this.last.set(name, now);
    const dull = this.motor.wet && CLEAR.indexOf(name) < 0;
    return this.sfx.bank.play('race', name, dull ? { ...o, cut: 2300, vol: (o.vol ?? 1) * 1.15 } : o);
  }

  /** One turn of a small engine after the other, noise, and the song of rubber. */
  private buffers(ctx: AudioContext): NonNullable<KartSound['bufs']> {
    if (this.bufs && this.bufs.ctx === ctx) return this.bufs;
    const R = ctx.sampleRate;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    const loop = (secs: number, f: (d: Float32Array) => void) => {
      const b = ctx.createBuffer(1, Math.floor(R * secs), R);
      f(b.getChannelData(0));
      return b;
    };
    // sixteen pops: each a little different, deep and short
    const motor = loop(16 / 62, (d) => {
      const n = d.length / 16;
      const pops = Array.from({ length: 16 }, () => ({ a: 0.85 + rnd() * 0.3, f: 1 + rnd() * 0.07 }));
      for (let i = 0; i < d.length; i++) {
        let v = 0;
        for (const back of [0, 1]) {
          const k = Math.floor(i / n) - back;
          const p = pops[(k + 16) % 16];
          const t = (i - k * n) / R;
          v += p.a * Math.exp(-t * 95) * (Math.sin(6.2832 * 118 * p.f * t) + 0.55 * Math.sin(6.2832 * 243 * p.f * t + 0.6) + 0.25 * Math.sin(6.2832 * 497 * t));
          if (t < 0.004) v += rnd() * 0.5 * (1 - t / 0.004);
        }
        d[i] = Math.tanh(v * 1.4) * 0.8;
      }
    });
    const hiss = loop(1.3, (d) => {
      let q = 0;
      for (let i = 0; i < d.length; i++) {
        q = q * 0.35 + rnd() * 1.3;
        d[i] = q;
      }
      // the end runs into the beginning
      const m = Math.floor(R * 0.05);
      for (let i = 0; i < m; i++) d[i] = d[i] * (i / m) + d[d.length - m + i] * (1 - i / m);
    });
    const squeal = loop(0.5, (d) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / R;
        const w = 1 + 0.35 * Math.sin(6.2832 * 26 * t) + 0.25 * Math.sin(6.2832 * 38 * t);
        d[i] = (Math.sin(6.2832 * 880 * t + 1.3 * Math.sin(6.2832 * 12 * t)) + 0.6 * Math.sin(6.2832 * 1246 * t + 0.9 * Math.sin(6.2832 * 18 * t)) + 0.3 * Math.sin(6.2832 * 1764 * t) + rnd() * 1.1) * w * 0.3;
      }
    });
    // the stands: seventy little voices that call « yay » one over the other, hands that clap
    const crowd = loop(3.7, (d) => {
      const n = d.length;
      const wrap = (i: number, v: number) => (d[((i % n) + n) % n] += v); // the end runs into the beginning
      for (let k = 0; k < 70; k++) {
        const at = Math.floor((rnd() + 0.5) * n);
        const f0 = 330 * 2 ** (rnd() * 1.5);
        const secs = 0.22 + 0.36 * (rnd() + 0.5);
        const rise = 1 + 0.25 * (rnd() + 0.1);
        const [f1, f2] = rnd() > 0 ? [780, 1500] : [560, 2100];
        const m = Math.floor(secs * R);
        const loud = 0.5 + rnd() * 0.5;
        let a = 0;
        for (let i = 0; i < m; i++) {
          const t = i / m;
          a += (6.2832 * f0 * (1 + (rise - 1) * Math.sin(t * 2.4))) / R;
          let v = 0;
          for (let h = 1; h < 8; h++) {
            const f = h * f0;
            v += (Math.sin(a * h) * (Math.exp(-(((f - f1) / 260) ** 2)) + 0.6 * Math.exp(-(((f - f2) / 420) ** 2)) + 0.10)) / Math.sqrt(h);
          }
          wrap(at + i, v * loud * Math.min(1, t * 9) * (1 - t) * 0.16);
        }
      }
      for (let k = 0; k < 90; k++) {
        const at = Math.floor((rnd() + 0.5) * n);
        for (let i = 0; i < R * 0.03; i++) wrap(at + i, rnd() * 0.55 * Math.exp(-i / (R * 0.006)));
      }
      let q = 0;
      for (let i = 0; i < n; i++) {
        q += (rnd() - q) * 0.22;
        d[i] = Math.tanh((d[i] + q * 0.12) * 1.1);
      }
    });
    return (this.bufs = { ctx, motor, hiss, squeal, crowd });
  }

  private start(which: 'motor' | 'hiss' | 'squeal' | 'crowd', type: BiquadFilterType, freq: number, q = 0.7, pan = false): Loop | null {
    const desk = this.sfx.desk;
    if (!desk) return null;
    const { ctx } = desk;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers(ctx)[which];
    src.loop = true;
    const soft = ctx.createBiquadFilter();
    soft.type = type;
    soft.frequency.value = freq;
    soft.Q.value = q;
    const out = ctx.createGain();
    out.gain.value = 0;
    src.connect(soft);
    soft.connect(out);
    let p: StereoPannerNode | undefined;
    if (pan && ctx.createStereoPanner) {
      p = ctx.createStereoPanner();
      out.connect(p);
      p.connect(desk.out);
    } else out.connect(desk.out);
    src.start();
    return { src, soft, out, pan: p };
  }

  private end(l: Loop | null): null {
    const ctx = this.bufs?.ctx;
    if (l && ctx) {
      l.out.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      try {
        l.src.stop(ctx.currentTime + 0.4);
      } catch {
        /* it has ended already */
      }
      window.setTimeout(() => (l.pan ?? l.out).disconnect(), 600);
    }
    return null;
  }

  stop(): void {
    this.motor.stop();
    this.engine = this.end(this.engine);
    this.other = this.end(this.other);
    this.tyres = this.end(this.tyres);
    this.air = this.end(this.air);
    this.folk = this.end(this.folk);
  }

  /** Those on the stands: how loud (0 to 1), on which side (-1 to 1). */
  crowd(loud: number, side = 0): void {
    const desk = this.sfx.desk;
    if (!desk) return;
    if (this.motor.crowd(loud, side)) {
      this.folk = this.end(this.folk);
      return;
    }
    if (!this.folk) {
      if (loud < 0.02) return;
      this.folk = this.start('crowd', 'lowpass', 3600, 0.5, true);
    }
    const f = this.folk;
    if (!f) return;
    const now = desk.ctx.currentTime;
    f.out.gain.setTargetAtTime(0.15 * loud * loud, now, 0.25);
    f.soft.frequency.setTargetAtTime(900 + 3600 * loud, now, 0.2);
    f.pan?.pan.setTargetAtTime(clamp(side, -0.7, 0.7), now, 0.2);
  }

  /**
   * Every picture: `v` speed (1 = the top of this class), `slide` 0 to 1, `push` a push is on, `air` it flies, `ready` before the start:
   * the engine is teased; `near`: how near the next kart is (0 to 1) and on which side (-1 to 1); `rough`: beside the road.
   */
  drive(o: Ride): void {
    const desk = this.sfx.desk;
    if (!desk) {
      this.motor.stop();
      if (this.engine) this.stop();
      this.engine = this.other = this.tyres = this.air = this.folk = null;
      return;
    }
    // somebody comes close, or falls behind: the air between two cars
    const t = performance.now();
    if (o.near > 0.6 && this.nearWas <= 0.6 && o.v > 0.45 && t - this.passed > 1600) {
      this.passed = t;
      this.passing(o.side);
    }
    this.nearWas = o.near;
    this.motor.around(o, this.sfx.music.speed);
    if (this.motor.drive(o)) {
      this.engine = this.end(this.engine);
      this.other = this.end(this.other);
      this.tyres = this.end(this.tyres);
      this.air = this.end(this.air);
      return;
    }
    const now = desk.ctx.currentTime;
    this.engine ??= this.start('motor', 'lowpass', 900);
    this.other ??= this.start('motor', 'lowpass', 600, 0.7, true);
    this.tyres ??= this.start('squeal', 'bandpass', 1250, 0.8);
    this.air ??= this.start('hiss', 'bandpass', 700, 0.5);
    // four gears: the pitch falls at every change
    const G = [0, 0.3, 0.54, 0.78, 1.5];
    while (this.gear < 3 && o.v > G[this.gear + 1]) this.gear++;
    while (this.gear > 0 && o.v < G[this.gear] - 0.05) this.gear--;
    const in_ = clamp((o.v - G[this.gear]) / (G[this.gear + 1] - G[this.gear]), 0, 1.2);
    const want = o.ready > 0 ? 0.25 + 0.6 * o.ready : 0.38 + 0.07 * this.gear + 0.44 * in_ + (o.push ? 0.22 : 0) + (o.air ? 0.2 : 0);
    this.rev += (want - this.rev) * 0.22;
    const e = this.engine;
    if (e) {
      e.src.playbackRate.setTargetAtTime(0.55 + 1.55 * this.rev, now, 0.03);
      e.soft.frequency.setTargetAtTime(420 + 1900 * this.rev, now, 0.05);
      e.out.gain.setTargetAtTime(0.056 + 0.036 * this.rev, now, 0.06); // well below the music: it runs all the time
    }
    const q = this.other;
    if (q) {
      q.src.playbackRate.setTargetAtTime(1.15 + 0.35 * o.v + 0.12 * o.side, now, 0.08);
      q.out.gain.setTargetAtTime(0.06 * o.near * o.near, now, 0.08);
      q.pan?.pan.setTargetAtTime(clamp(o.side, -0.8, 0.8), now, 0.08);
    }
    const s = this.tyres;
    if (s) {
      s.src.playbackRate.setTargetAtTime(0.86 + 0.25 * o.v, now, 0.08);
      s.out.gain.setTargetAtTime(o.air ? 0 : 0.055 * o.slide, now, 0.05);
    }
    const w = this.air;
    if (w) {
      w.soft.frequency.setTargetAtTime(o.rough ? 260 : 420 + 900 * o.v, now, 0.1);
      w.out.gain.setTargetAtTime(o.rough && !o.air ? 0.12 * Math.min(1, o.v * 2) : 0.035 * o.v * o.v + (o.push ? 0.05 : 0), now, 0.08);
    }
  }

  // ---- short ones -------------------------------------------------------------------------------------------------------------

  private tone(type: OscillatorType, from: number, to: number, secs: number, vol: number, delay = 0): void {
    const desk = this.sfx.desk;
    if (!desk) return;
    const { ctx, out } = desk;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + secs);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, secs / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + secs + 0.02);
  }

  private rush(from: number, to: number, secs: number, vol: number, q = 0.8, delay = 0, type: BiquadFilterType = 'bandpass'): void {
    const desk = this.sfx.desk;
    if (!desk) return;
    const { ctx, out } = desk;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.buffers(ctx).hiss;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + secs);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, secs / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random());
    s.stop(t + secs + 0.02);
  }

  /** A golden arrow: one after the other they climb. */
  coin(): void {
    const now = performance.now();
    this.chain = now - this.chainAt < 900 ? Math.min(11, this.chain + 1) : 0;
    this.chainAt = now;
    if (this.fx('coin', { rate: 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][this.chain] / 12 - 0.6), vol: 0.9 })) return;
    const f = 988 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][this.chain] / 12);
    this.tone('triangle', f, f, 0.09, 0.10);
    this.tone('triangle', f * 1.335, f * 1.335, 0.32, 0.10, 0.055);
    this.tone('sine', f * 2.67, f * 2.67, 0.2, 0.03, 0.055);
  }

  pop(): void {
    if (this.fx('pop', { rate: 0.94 + 0.12 * Math.random() })) return;
    this.rush(2600, 500, 0.09, 0.5, 0.6);
    this.tone('sine', 620, 170, 0.12, 0.22);
    this.tone('triangle', 1319, 1319, 0.12, 0.05, 0.06);
  }

  tick(k: number): void {
    if (this.fx('tick', { rate: 0.8 + 0.5 * k })) return;
    this.tone('square', 900 + 500 * k, 900 + 500 * k, 0.03, 0.028);
  }

  got(): void {
    if (this.fx('got')) return;
    [0, 4, 7, 12].forEach((s, i) => this.tone('triangle', 784 * 2 ** (s / 12), 784 * 2 ** (s / 12), 0.16, 0.085, i * 0.055));
  }

  push(n: number): void {
    if (this.fx('push' + clamp(Math.round(n), 1, 3))) {
      if (this.motor.wet) this.fx('bubble', { vol: 0.6, rate: 0.8 });
      return;
    }
    this.rush(300, 2600 + 500 * n, 0.55, 0.24 + 0.05 * n, 0.7);
    this.tone('sawtooth', 110 + 20 * n, 330 + 60 * n, 0.42, 0.05);
    this.tone('triangle', 520, 1040 + 130 * n, 0.3, 0.06);
  }

  level(n: number): void {
    if (this.fx('level' + clamp(Math.round(n), 1, 3))) return;
    this.tone('triangle', 700 * 1.25 ** n, 1400 * 1.25 ** n, 0.12, 0.07);
    this.rush(3000, 7000, 0.12, 0.1, 1.2);
  }

  hop(): void {
    if (this.fx('hop', { rate: 0.96 + 0.08 * Math.random() })) return;
    this.tone('sine', 260, 520, 0.12, 0.10);
  }

  land(k: number): void {
    if (this.fx('land', { vol: 0.35 + 0.75 * k, rate: 1.12 - 0.2 * k })) return;
    this.tone('sine', 150, 52, 0.16, 0.26 * k);
    this.rush(900, 200, 0.14, 0.18 * k, 0.6);
  }

  wall(k: number): void {
    if (this.fx('wall', { vol: 0.35 + 0.75 * k, rate: 1.08 - 0.12 * k })) return;
    this.tone('square', 190, 60, 0.13, 0.08 * k);
    this.rush(1800, 300, 0.18, 0.4 * k, 0.6);
  }

  bump(): void {
    if (this.fx('bump', { rate: 0.94 + 0.12 * Math.random() })) return;
    this.tone('sine', 230, 110, 0.10, 0.20);
    this.rush(1200, 500, 0.06, 0.16, 0.7);
  }

  jump(): void {
    if (this.fx('jump')) return;
    this.rush(500, 1900, 0.4, 0.12, 0.8);
    this.tone('triangle', 392, 784, 0.25, 0.05);
  }

  trick(): void {
    if (this.fx('trick')) return;
    [0, 5, 9, 12, 17].forEach((s, i) => this.tone('triangle', 659 * 2 ** (s / 12), 659 * 2 ** (s / 12), 0.12, 0.07, i * 0.045));
  }

  fire(): void {
    if (this.fx('fire', { rate: 0.97 + 0.06 * Math.random() })) return;
    this.rush(900, 5200, 0.28, 0.24, 1.2);
    this.tone('sawtooth', 880, 220, 0.24, 0.05);
  }

  hit(honey: boolean): void {
    if (this.fx(honey ? 'honey' : 'hit')) return;
    if (honey) {
      this.tone('sine', 300, 90, 0.26, 0.2);
      this.rush(500, 180, 0.3, 0.3, 1.4);
    } else {
      this.rush(3200, 140, 0.5, 0.5, 0.5, 0, 'lowpass');
      this.tone('square', 220, 45, 0.3, 0.09);
    }
    // round and round
    for (let i = 0; i < 4; i++) this.tone('triangle', 740 - i * 90, 420 - i * 40, 0.17, 0.06, 0.12 + i * 0.17);
  }

  bubble(): void {
    if (this.fx('bubble')) return;
    this.tone('sine', 340, 900, 0.16, 0.12);
    this.tone('sine', 520, 1300, 0.2, 0.08, 0.08);
  }

  burst(): void {
    if (this.fx('burst')) return;
    this.tone('sine', 1300, 500, 0.12, 0.14);
    this.rush(5000, 1600, 0.12, 0.2, 1);
  }

  thunder(): void {
    if (this.fx('thunder')) return;
    this.rush(2400, 90, 1.1, 0.55, 0.4, 0, 'lowpass');
    this.tone('sawtooth', 1200, 60, 0.18, 0.10);
  }

  magnet(): void {
    if (this.fx('magnet')) return;
    this.tone('sine', 180, 360, 0.35, 0.12);
    this.tone('sine', 183, 366, 0.35, 0.12);
  }

  golden(): void {
    if (this.fx('golden')) return;
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone('triangle', 523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.35, 0.08, i * 0.06));
    this.rush(400, 6000, 0.7, 0.2, 0.7);
  }

  /** Online: another driver's horn, or the own one: two friendly notes. */
  honk(loud = 1, car?: string): void {
    if (this.fx(car ? this.motor.hornOf(car) : this.motor.horn, { vol: loud })) return;
    for (const d of [0, 0.19]) {
      this.tone('square', 392, 392, 0.14, 0.035 * loud, d);
      this.tone('square', 494, 494, 0.14, 0.03 * loud, d);
    }
  }

  /** The boomerang leaves the hand: it hums round and round. */
  boomer(): void {
    if (this.fx('boomer')) return;
    for (let i = 0; i < 5; i++) this.tone('triangle', 520 + i * 40, 300 + i * 40, 0.09, 0.09 - i * 0.012, i * 0.11);
  }

  /** A balloon full of paint is thrown: a wobbly whistle. */
  lob(): void {
    if (this.fx('paint')) return;
    this.tone('sine', 240, 620, 0.22, 0.11);
    this.tone('sine', 660, 380, 0.24, 0.08, 0.2);
  }

  whirl(): void {
    if (this.fx('whirl')) return;
    this.tone('sawtooth', 160, 520, 0.5, 0.035);
    this.tone('sawtooth', 240, 760, 0.6, 0.03, 0.14);
  }

  /** A ball of snow starts to roll. */
  roll(): void {
    if (this.fx('snowball')) return;
    for (let i = 0; i < 6; i++) this.tone('triangle', 130 - i * 9, 70, 0.11, 0.11, i * 0.09);
  }

  /** Somebody else's arrow is on its way: a beep that gets quicker. */
  warn(k: number): void {
    if (this.fx('warn', { vol: 0.5 + 0.6 * k, rate: 1 + 0.12 * k })) return;
    this.tone('square', 1480, 1480, 0.05, 0.03 + 0.03 * k);
  }

  /** Paint lands on the glass, or honey on the road. */
  splat(): void {
    if (!this.fx('splat')) this.sfx.splat();
  }

  /** One of the lamps before the start (3, 2, 1), and « Go! ». */
  light(go: boolean): void {
    if (!this.fx(go ? 'go' : 'light')) this.sfx.count(go);
  }

  /** Over the line, into the next lap; the last one is announced. */
  lap(last: boolean): void {
    if (last) {
      this.sfx.music.duck();
      this.sfx.music.once('race-last', 0.9);
    } else if (!this.fx('lap')) this.sfx.count(true);
  }

  /** The stands jump up. */
  cheer(): void {
    this.fx('cheer', { vol: 1.2 });
  }

  /** Somebody is overtaken, or overtakes: the air between two cars. */
  passing(side: number): void {
    this.fx('passing', { vol: 0.6, pan: clamp(side, -0.8, 0.8), rate: 0.94 + 0.12 * Math.random() });
  }
}
