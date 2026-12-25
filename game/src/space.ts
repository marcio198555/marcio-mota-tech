// 3.0: "8D sound". With headphones on, every arrow sounds from the side where it flies out, and the closing phrase
// of a song circles once around the head (binaural sound: the HRTF panner of the Web Audio API). A loudspeaker
// would make this hollow, so without headphones the notes only lean a little to their side.
// The app tells the page when headphones are plugged in or connected (MainActivity); in a browser nobody tells, so
// there the switch in the settings decides.

import { lite } from './lite';

export class Space {
  readonly input: GainNode;
  private readonly side: StereoPannerNode | null = null;
  private readonly head: PannerNode | null = null;
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private on = false;
  /** Until this time of the audio clock the song circles; arrows do not move it. */
  private round = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    out: AudioNode,
  ) {
    this.input = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.wet.gain.value = 0;
    if (ctx.createStereoPanner) {
      this.side = ctx.createStereoPanner();
      this.input.connect(this.side);
      this.side.connect(this.dry);
    } else this.input.connect(this.dry);
    this.dry.connect(out);
    this.wet.connect(out);
    if (lite()) return;
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'linear';
    p.rolloffFactor = 0; // only the direction changes, never the loudness
    if (!p.positionX) return; // a very old web view
    p.positionZ.value = -1;
    this.input.connect(p);
    p.connect(this.wet);
    this.head = p;
  }

  /** Headphones on, and the switch is on. */
  set phones(on: boolean) {
    if (on === this.on || (on && !this.head)) return;
    this.on = on;
    const t = this.ctx.currentTime;
    this.wet.gain.setTargetAtTime(on ? 1.18 : 0, t, 0.08);
    this.dry.gain.setTargetAtTime(on ? 0.12 : 1, t, 0.08);
  }

  get phones(): boolean {
    return this.on;
  }

  /** The next notes come from there: x from -1 (left) to 1 (right), y from -1 (below) to 1 (above). */
  from(x: number, y: number): void {
    const t = this.ctx.currentTime;
    if (t < this.round) return;
    this.side?.pan.setTargetAtTime(x * 0.3, t, 0.03);
    if (this.on) this.move(x * 1.25, y * 0.7, x || y ? -0.55 : -1, t, 0.03);
  }

  /** The song goes once around the head, to the left first, and ends in front. */
  circle(start: number, secs: number): void {
    const p = this.head;
    this.side?.pan.setTargetAtTime(0, start, 0.1);
    if (!p || !this.on || secs < 0.6) return;
    this.round = start + secs + 0.1;
    const n = Math.max(24, Math.round(secs * 24));
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    const zs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const a = 2 * Math.PI * (u * u * (3 - 2 * u));
      xs[i] = -Math.sin(a);
      ys[i] = 0.25 * Math.sin(a * 2);
      zs[i] = -Math.cos(a);
    }
    try {
      for (const [q, curve] of [[p.positionX, xs], [p.positionY, ys], [p.positionZ, zs]] as const) {
        q.cancelScheduledValues(start);
        q.setValueCurveAtTime(curve, start, secs);
      }
    } catch {
      this.round = 0; // two curves at the same time: the song stays where it is
    }
  }

  private move(x: number, y: number, z: number, t: number, soft: number): void {
    const p = this.head;
    if (!p) return;
    p.positionX.setTargetAtTime(x, t, soft);
    p.positionY.setTargetAtTime(y, t, soft);
    p.positionZ.setTargetAtTime(z, t, soft);
  }
}
