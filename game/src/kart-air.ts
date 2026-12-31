// 5.0: what lives in the air of a circuit: snow, petals, leaves, fireflies, bubbles of sugar, dust of the canyon, stardust; the fires
// of the torches, the mist where water falls, shooting stars. Nothing is kept: where a flake is follows from its number and the
// clock, in a box that goes along with the camera, so it costs next to nothing and never runs out.

import type { CourseInfo } from './course-data';
import { BUBBLE, FLAME, GLOW, LEAF, PUFF, SPARK, STAR, WIND } from './kart-fx';
import type { KartFx } from './kart-fx';
import { calm } from './motion';
import type { Camera, V3 } from './toy3d';

const c3 = (hex: string): V3 => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const rnd = (a = 1): number => (Math.random() - 0.5) * 2 * a;

/** What the wheels throw up beside the road: the cloud, two kinds of bits. */
const DIRT: Record<string, [string, string, string]> = {
  beach: ['#E8D2A0', '#D9B878', '#F2E2B8'],
  mill: ['#C9A77A', '#7BC043', '#8C6A40'],
  snow: ['#FFFFFF', '#E8F4FF', '#CFE6FA'],
  city: ['#6A6A8C', '#4A4A66', '#8C8CB4'],
  canyon: ['#E39A62', '#B5522C', '#F0B27A'],
  sweet: ['#FFDCEC', '#FF8FC0', '#9BE8D0'],
  jungle: ['#A98A5C', '#5FA83E', '#7A5636'],
  space: ['#8FD8FF', '#FFFFFF', '#B07CFF'],
  manor: ['#B9B0D8', '#2F7A63', '#8E86B8'],
  castle: ['#C9B0E0', '#8E6AA8', '#FFC08A'],
  reef: ['#F2E6B8', '#D9D2A8', '#FFF6DC'],
  clouds: ['#FFFFFF', '#E8F0FF', '#FFE9C8'],
};
export const dirt = (id: string): V3[] => (DIRT[id] ?? DIRT.mill).map(c3);

const EMBERS = ['#FFB03A', '#FF6A1A', '#FFE27A'].map(c3);
const PETALS = ['#FF4D6B', '#FFD23C', '#FF8FC8', '#FFFFFF', '#B07CFF'].map(c3);
const HIBISCUS = ['#FF5C8A', '#FFFFFF', '#FFC93A'].map(c3);
const LEAVES = ['#6FBF45', '#A8D24C', '#3F9C48', '#E3C04A'].map(c3);
const SUGAR = ['#FFFFFF', '#FF9FD0', '#FFE27A', '#9BE8FF'].map(c3);
const NEON = ['#FF4FA8', '#4FD8FF', '#FFD257', '#8DFF7A'].map(c3);
const STARS = ['#FFFFFF', '#BFE4FF', '#FFE9B8', '#E2C8FF'].map(c3);
const WHITE: V3 = [1, 1, 1];
const FIRE = c3('#FF8420');

/** Six numbers between 0 and 1 for everything that flies. */
const MANY = 400;
const H = new Float32Array(MANY * 6);
for (let i = 0; i < H.length; i++) H[i] = (Math.sin((i + 1) * 78.233) * 43758.5453) % 1;
for (let i = 0; i < H.length; i++) if (H[i] < 0) H[i] += 1;

export class KartAir {
  private last: V3 | null = null;
  /** How the camera moves, a second. */
  private readonly go: V3 = [0, 0, 0];
  private comet = 1.2;
  private readonly p: V3 = [0, 0, 0];

  constructor(
    private readonly info: CourseInfo,
    private readonly fx: KartFx,
    /** The first of every ride, five numbers each (course3d.ts). */
    private readonly heads: () => Float32Array = () => new Float32Array(0),
  ) {}

  /** The next picture. `few`: 0 to 2, how much a slow phone leaves out. */
  step(dt: number, now: number, cam: Camera, few: number): void {
    const { info, last, go } = this;
    const still = calm();
    const much = (still ? 0.35 : 1) * [1, 0.6, 0.35][few];
    if (last && dt > 0) {
      const d = Math.hypot(cam.eye[0] - last[0], cam.eye[1] - last[1], cam.eye[2] - last[2]);
      const e = d > 3 ? 1 : 1 - Math.exp(-dt * 10);
      for (let q = 0; q < 3; q++) go[q] += ((d > 3 ? 0 : (cam.eye[q] - last[q]) / dt) - go[q]) * e;
    }
    this.last = [cam.eye[0], cam.eye[1], cam.eye[2]];
    const t = still ? now * 0.4 : now;
    const kind = info.air;
    if (kind === 'snow') this.snow(t, cam, much);
    else if (kind === 'petals') {
      this.leaves(t, cam, Math.round(76 * much), PETALS, [1.1, -0.42, 0.5], [0.07, 0.12]);
      this.motes(t, cam, Math.round(56 * much), [WHITE], 0.03, 0.75, 0, [0.8, 0.05, 0.4]);
    } else if (kind === 'sea') {
      this.leaves(t, cam, Math.round(36 * much), HIBISCUS, [1.3, -0.30, -0.6], [0.07, 0.115]);
      this.motes(t, cam, Math.round(46 * much), [c3('#FFF2C8')], 0.024, 0.55, 1, [0.9, 0.1, -0.4]);
    } else if (kind === 'flies') {
      this.leaves(t, cam, Math.round(44 * much), LEAVES, [0.55, -0.6, 0.25], [0.06, 0.11]);
      this.flies(t, cam, Math.round(54 * much));
    } else if (kind === 'sugar') {
      this.bubbles(t, cam, Math.round(28 * much));
      this.twinkle(t, cam, Math.round(64 * much));
    } else if (kind === 'dust') this.dust(t, cam, much);
    else if (kind === 'embers') {
      this.motes(t, cam, Math.round(110 * much), EMBERS, 0.055, 0.9, 1, [0.3, 0.9, 0.2]);
      this.boils(dt, cam, much);
    }
    else if (kind === 'deep') {
      this.motes(t, cam, Math.round(90 * much), [c3('#CFF8FF')], 0.028, 0.5, 1, [0.25, -0.08, 0.15]);
      this.rise(t, cam, Math.round(34 * much));
      this.shafts(t, cam, few < 2 ? 9 : 4);
    }
    else if (kind === 'neon') this.motes(t, cam, Math.round(120 * much), NEON, 0.07, 0.85, 1, [0.3, 0.42, 0.2]);
    else if (kind === 'stars') {
      this.stars(cam, Math.round(190 * much));
      this.comet -= dt;
      if (this.comet < 0 && !still) {
        this.comet = 1.1 + Math.random() * 3.2;
        this.shoot();
      }
    }
    if (info.rides) this.steam(dt, cam, much);
    if (info.falls) this.mist(t, cam, much);
    if (info.fires) this.fires(now, dt, cam, much);
  }

  /**
   * Number i of a field: its place now (in `this.p`) and how much of it one sees (it comes and goes at the borders of the box and right
   * before the camera).
   */
  private at(i: number, now: number, cam: Camera, box: V3, wind: V3, sway: number): number {
    const { p, fx } = this;
    const o = (i % MANY) * 6;
    let see = 1;
    let d2 = 0;
    for (let q = 0; q < 3; q++) {
      const s = box[q];
      const low = cam.eye[q] + fx.away[q] * box[2] * 0.4 - s / 2;
      let d = H[o + q] * s + wind[q] * now * (0.7 + 0.6 * H[o + 3]) - low;
      d -= Math.floor(d / s) * s;
      see *= clamp(Math.min(d, s - d) / (s * 0.14), 0, 1);
      p[q] = low + d;
    }
    if (sway) {
      const a = now * (0.9 + H[o + 4]) + H[o + 5] * 6.283;
      p[0] += Math.sin(a) * sway;
      p[1] += Math.sin(a * 1.7) * sway * 0.3;
      p[2] += Math.cos(a * 0.8) * sway;
    }
    for (let q = 0; q < 3; q++) d2 += (p[q] - cam.eye[q]) ** 2;
    return see * clamp((Math.sqrt(d2) - 1.5) / 1.6, 0, 1);
  }

  private snow(now: number, cam: Camera, much: number): void {
    const n = Math.round(390 * much);
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const see = this.at(i, now, cam, [16, 10, 19], [0.9, -1.5, 0.5], 0.28);
      if (see > 0.02) fx.face(GLOW, p, 0.06 + 0.085 * H[i * 6 + 3], WHITE, see, 0, 0);
    }
  }

  private motes(now: number, cam: Camera, n: number, c: V3[], size: number, alpha: number, adds: number, wind: V3): void {
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const j = MANY - 1 - i;
      const see = this.at(j, now, cam, [20, 9, 22], wind, 0.4);
      if (see > 0.02) fx.face(GLOW, p, size * (0.7 + 0.8 * H[j * 6 + 4]), c[i % c.length], alpha * see * (0.75 + 0.25 * Math.sin(now * 2.2 + i)), adds, adds);
    }
  }

  private leaves(now: number, cam: Camera, n: number, c: V3[], wind: V3, size: [number, number]): void {
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const see = this.at(i, now, cam, [20, 10, 22], wind, 0.6);
      if (see > 0.02) fx.tumble(LEAF, p, size[0] + (size[1] - size[0]) * H[o + 4], now * (1.4 + 2.2 * H[o + 5]) + i, H[o + 3], c[i % c.length], Math.min(1, see * 1.6));
    }
  }

  private flies(now: number, cam: Camera, n: number): void {
    const { fx, p } = this;
    const c = c3('#D6FF4A');
    for (let i = 0; i < n; i++) {
      const j = MANY - 1 - i;
      const see = this.at(j, now, cam, [18, 7, 20], [0.1, 0.02, 0.1], 1.3);
      const beat = Math.sin(now * (1.6 + H[j * 6 + 4]) + i * 2.1);
      if (see > 0.02 && beat > -0.4) fx.face(GLOW, p, 0.10 + 0.04 * beat, c, see * (0.55 + 0.45 * beat), 1, 1);
    }
  }

  private bubbles(now: number, cam: Camera, n: number): void {
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const see = this.at(i, now, cam, [19, 8, 22], [0.35, 0.42, 0.2], 0.5);
      const h = H[i * 6 + 4];
      if (see > 0.02) fx.face(BUBBLE, p, 0.13 + 0.34 * h * h, SUGAR[i % 4], see * 0.95, h);
    }
  }

  /** Air on its way up through the sea. */
  private rise(now: number, cam: Camera, n: number): void {
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const see = this.at(i, now, cam, [19, 9, 22], [0.1, 0.95, 0.05], 0.22);
      const h = H[i * 6 + 4];
      if (see > 0.02) fx.face(BUBBLE, p, 0.05 + 0.15 * h * h, WHITE, see * 0.8, h);
    }
  }

  /** Light that falls in from the top of the sea, slowly waving. */
  private shafts(now: number, cam: Camera, n: number): void {
    const { fx, p } = this;
    const c = c3('#BFF6FF');
    for (let i = 0; i < n; i++) {
      const see = this.at(i * 7 + 3, 0, cam, [62, 1, 70], [0, 0, 0], 0);
      if (see < 0.02) continue;
      const h = H[i * 6 + 2];
      const lean = 4.5 + 1.2 * Math.sin(now * 0.35 + i * 2);
      const far = Math.hypot(p[0] - cam.eye[0], p[2] - cam.eye[2]);
      const near = clamp((far - 9) / 12, 0, 1);
      const beat = 0.7 + 0.3 * Math.sin(now * (0.5 + h) + i);
      if (near > 0.02) fx.beam(WIND, [p[0] + lean, cam.eye[1] + 22, p[2]], [p[0], cam.eye[1] - 5, p[2]], 1.1 + 2.2 * h, c, 0.13 * see * near * beat, 0, 1);
    }
  }

  private twinkle(now: number, cam: Camera, n: number): void {
    const { fx, p } = this;
    for (let i = 0; i < n; i++) {
      const j = MANY - 1 - i;
      const see = this.at(j, now, cam, [19, 8, 21], [0.3, -0.16, 0.2], 0.3);
      const beat = Math.sin(now * (2.4 + 2 * H[j * 6 + 4]) + i * 1.7);
      if (see > 0.02 && beat > 0) fx.face(STAR, p, 0.05 + 0.13 * beat, SUGAR[i % 4], see * beat, 0, 0.7, i);
    }
  }

  private dust(now: number, cam: Camera, much: number): void {
    const { fx, p } = this;
    const c = c3('#F2B98A');
    this.motes(now, cam, Math.round(80 * much), [c3('#FFD9A8')], 0.022, 0.7, 0, [2.6, 0.1, 1.2]);
    for (let i = 0; i < Math.round(16 * much); i++) {
      const o = i * 6;
      const see = this.at(i, now, cam, [26, 4, 30], [2.2, 0, 1.0], 0.2);
      p[1] = cam.eye[1] - 1.5 + 1.0 * H[o + 4];
      const d = Math.hypot(p[0] - cam.eye[0], p[2] - cam.eye[2]);
      const near = clamp((d - 4) / 5, 0, 1); // never a cloud right before the eyes
      if (see * near > 0.02) fx.face(PUFF, p, 0.8 + 1.5 * H[o + 5], c, 0.26 * see * near, H[o + 3], 0, H[o + 3] * 6 + now * 0.1);
    }
  }

  /** Points that stand still: at speed they become lines. */
  private stars(cam: Camera, n: number): void {
    const { fx, p, go } = this;
    const v = Math.hypot(go[0], go[1], go[2]);
    for (let i = 0; i < n; i++) {
      const see = this.at(i, 0, cam, [26, 16, 34], [0, 0, 0], 0);
      if (see < 0.02) continue;
      const c = STARS[i % 4];
      const s = 0.018 + 0.022 * H[i * 6 + 3];
      if (v < 3) fx.face(GLOW, p, s * 1.8, c, see * 0.9, 1, 1);
      else {
        const k = Math.min(0.024, 0.32 / v);
        fx.beam(WIND, [p[0] - go[0] * k, p[1] - go[1] * k, p[2] - go[2] * k], [p[0] + go[0] * k, p[1] + go[1] * k, p[2] + go[2] * k], s, c, see * 0.8, 0, 1);
      }
    }
  }

  private shoot(): void {
    const { fx, last } = this;
    if (!last) return;
    const a = Math.atan2(fx.away[0], fx.away[2]) + rnd(0.5);
    const far = 74 + Math.random() * 20;
    const side = Math.random() < 0.5 ? -1 : 1;
    const from: V3 = [last[0] + Math.sin(a) * far, last[1] + 26 + Math.random() * 26, last[2] + Math.cos(a) * far];
    const v = 52 + Math.random() * 26;
    fx.bit(SPARK, from, [fx.right[0] * side * v, -v * (0.28 + 0.3 * Math.random()), fx.right[2] * side * v], { life: 0.85, a: 0.26, b: 0.1, long: 0.13, c: STARS[Math.floor(Math.random() * 4)], alpha: 1, hold: 0.45, add: 1 });
  }

  /** Bubbles that rise in the lava and burst into sparks. */
  private boils(dt: number, cam: Camera, much: number): void {
    const { fx, info } = this;
    if (info.sea === null || Math.random() > dt * 14 * much) return;
    const at: V3 = [cam.eye[0] + rnd(28), info.sea + 0.1, cam.eye[2] + rnd(28)];
    fx.bit(GLOW, at, [0, 0.35, 0], { life: 0.9, a: 0.25, b: 1.1, c: FIRE, alpha: 0.9, hold: 0.6, add: 1 });
    for (let i = 0; i < 4; i++) fx.bit(GLOW, at, [rnd(1.2), 2.2 + Math.random() * 2, rnd(1.2)], { g: 7, life: 0.8, a: 0.12, b: 0.03, c: FIRE, alpha: 1, hold: 0.4, add: 1, q: 1 });
  }

  /** Where falling water arrives. */
  private mist(now: number, cam: Camera, much: number): void {
    const { fx, info } = this;
    const n = Math.max(3, Math.round(11 * much));
    for (const [x, y, z, w, h, yaw, leap] of info.falls ?? []) {
      const d = Math.hypot(x - cam.eye[0], y - h - cam.eye[1], z - cam.eye[2]);
      if (d > 90) continue;
      const [s, c] = [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
      const big = clamp(w / 6, 0.45, 1.6);
      for (let i = 0; i < n; i++) {
        const o = i * 6;
        const f = (now * (0.20 + 0.10 * H[o]) + H[o + 1]) % 1;
        const across = (H[o + 2] - 0.5) * w * 1.15;
        const out = leap * (0.9 + 0.25 * H[o + 3]) + 1.9 * f * big;
        const p: V3 = [x + c * across + s * out, y - h + 0.1 + 2.1 * f * big * (0.5 + H[o + 4]), z - s * across + c * out];
        fx.face(info.air === 'embers' ? GLOW : PUFF, p, (0.55 + 1.5 * f) * big, info.air === 'embers' ? FIRE : [0.92, 0.97, 1], 0.42 * Math.min(1, f * 7) * (1 - f), H[o + 5], 0, H[o + 5] * 6 + now * 0.2);
      }
    }
  }

  /** What comes out of a chimney on the way. */
  private steam(dt: number, cam: Camera, much: number): void {
    const { fx, info } = this;
    const heads = this.heads();
    for (const [j, r] of (info.rides ?? []).entries()) {
      if (!r.smoke) continue;
      const [x, y, z, yaw, size] = heads.subarray(j * 5, j * 5 + 5);
      if (!size) continue;
      const far = Math.hypot(x - cam.eye[0], y - cam.eye[1], z - cam.eye[2]);
      if (far > 95 || Math.random() > dt * 11 * much * r.smoke[2]) continue;
      const [ahead, high] = r.smoke;
      const at: V3 = [x + Math.sin(yaw) * ahead * size + rnd(0.05), y + high * size, z + Math.cos(yaw) * ahead * size + rnd(0.05)];
      const v = r.speed * 0.35;
      fx.bit(PUFF, at, [Math.sin(yaw) * v + rnd(0.25), 1.7 + Math.random() * 0.7, Math.cos(yaw) * v + rnd(0.25)], { life: 2.4, a: 0.16 * size, b: 0.95 * size, c: [0.95, 0.96, 1], alpha: 0.72, hold: 0.25, drag: 0.8, q: Math.random(), turn: Math.random() * 6, spin: rnd(0.5) });
    }
  }

  private fires(now: number, dt: number, cam: Camera, much: number): void {
    const { fx, info } = this;
    for (const [i, [x, y, z, s]] of (info.fires ?? []).entries()) {
      const d: V3 = [x - cam.eye[0], y - cam.eye[1], z - cam.eye[2]];
      const far = Math.hypot(d[0], d[1], d[2]);
      const ahead = d[0] * fx.away[0] + d[1] * fx.away[1] + d[2] * fx.away[2];
      if (far > 60 || ahead < -1) continue;
      const beat = 0.5 + 0.5 * Math.sin(now * 11 + i * 2.3) * Math.sin(now * 7.3 + i);
      const lean = 0.10 * s * Math.sin(now * 2.6 + i * 1.7);
      const foot: V3 = [x, y - 0.12 * s, z];
      fx.face(GLOW, [x, y + 0.45 * s, z], s * (2.5 + 0.35 * beat), FIRE, 0.34 + 0.10 * beat, 0, 1);
      fx.beam(FLAME, foot, [x + lean, y + s * (1.75 + 0.45 * beat), z + lean * 0.6], s * 0.62, FIRE, 1, (now * 0.9 + i * 0.37) % 1, 0.55);
      if (far < 22 && Math.random() < dt * 5 * much) fx.bit(GLOW, [x + rnd(0.12 * s), y + s, z + rnd(0.12 * s)], [rnd(0.3), 1.1 + Math.random() * 0.8, rnd(0.3)], { life: 0.9, a: 0.035, b: 0.012, c: FIRE, alpha: 1, hold: 0.4, add: 1, q: 1 });
    }
  }
}
