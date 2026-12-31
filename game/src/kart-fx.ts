// 5.0: what flies about in the kart races: dust, smoke, sparks, flames, stars, rings, drops, confetti, the bubble around a kart,
// the lines of the wind; and the marks that tyres leave on the road. One program for all of it: a small picture that is worked
// out for every pixel, on a square that lies between two directions. Nothing here knows the rules of the race.

import type { Course3D, Prog } from './course3d';
import { COMMON } from './course3d';
import { places, program } from './toy3d';
import type { V3 } from './toy3d';

/** What a square shows. */
export const PUFF = 0;
export const GLOW = 1;
export const SPARK = 2;
export const STAR = 3;
export const RING = 4;
export const PAPER = 5;
export const DROP = 6;
export const BUBBLE = 7;
export const FLAME = 8;
export const DARK = 9;
export const WIND = 10;
export const RAIN = 11;
export const BOLT = 12;
export const SHINE = 13;
export const LEAF = 14;
export const ARROW = 15;

const F = 16;
const MOST = 1600;
/** ... of which so many fly by themselves. */
const BITS = 840;
/** Marks of the tyres: so many pieces, so many numbers per piece (4 corners x 5). */
const MARKS = 900;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aC;      // corner
layout(location=1) in vec4 aAt;     // middle, what it shows
layout(location=2) in vec4 aA;      // half of its width, a number of its own
layout(location=3) in vec4 aB;      // half of its height, share that only adds light
layout(location=4) in vec4 aCol;
uniform mat4 uView;
uniform vec2 uShift;
out vec2 vU;
out highp vec3 vP;
flat out vec4 vK;                   // what, number, adds, turn of the light
out vec4 vC;
uniform vec3 uSunSide;              // the sun seen from the camera: right, up
uniform highp vec3 uEye;
void main() {
  vU = aC;
  vP = aAt.xyz + aA.xyz * aC.x + aB.xyz * aC.y;
  vK = vec4(aAt.w, aA.w, aB.w, 0.0);
  vC = aCol;
  gl_Position = uView * vec4(vP, 1.0);
  // smoke and rings that look at the camera reach into the road: for the depth they stand nearer, or the road would cut them off
  if (aAt.w < 0.5 || abs(aAt.w - 4.0) < 0.5) {
    vec3 way = vP - uEye;
    float d = length(way), h = length(aB.xyz);
    if (abs(dot(way, aB.xyz)) < 0.35 * d * h) {
      vec4 q = uView * vec4(uEye + way * max(0.3, 1.0 - (aAt.w < 0.5 ? 2.2 : 3.4) * h / d), 1.0);
      gl_Position.z = q.z / q.w * gl_Position.w;
    }
  }
  gl_Position.xy += uShift * gl_Position.w;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vU;
in highp vec3 vP;
flat in vec4 vK;
in vec4 vC;
uniform vec3 uSunSide;
uniform vec3 uSunC;
uniform sampler2D uGrain;
out vec4 o;
${COMMON}
void main() {
  int k = int(vK.x + 0.5);
  vec2 u = vU;
  float r = length(u), a = 0.0, t = uFar.w;
  vec3 c = vC.rgb;
  if (k == ${PUFF}) { // a ball of dust: unrest at its edge, light from the sun, darker below
    vec2 n = texture(uGrain, u * 0.17 + vK.y * 7.31).xz - 0.5, m = texture(uGrain, u * 0.41 + vK.y * 3.7 + 0.5).xz - 0.5;
    float q = r + (n.x + m.x * 0.5) * 0.42;
    a = smoothstep(0.98, 0.25, q);
    vec3 N = vec3(u + n * 0.7 + m * 0.4, sqrt(max(0.0, 1.0 - min(1.0, r * r))));
    c *= 0.62 + 0.42 * clamp(dot(normalize(N), uSunSide) + 0.25, 0.0, 1.0) + 0.16 * u.y;
  } else if (k == ${GLOW}) {
    a = exp(-r * r * 4.5) - 0.011;
    c = mix(c, vec3(1.0), 0.65 * exp(-r * r * 22.0) * vK.y);
  } else if (k == ${SPARK}) { // a bright streak, its head at +y
    float w = mix(0.25, 1.0, smoothstep(-1.0, 0.8, u.y));
    a = exp(-u.x * u.x * 7.0 / (w * w)) * smoothstep(-1.0, 0.5, u.y) * smoothstep(1.0, 0.72, u.y);
    c = mix(c, vec3(1.0), 0.75 * exp(-u.x * u.x * 26.0 / (w * w)) * w);
  } else if (k == ${ARROW}) { // a little arrowhead with its shaft, pointing to +y
    float head = step(-0.05, u.y) * smoothstep(0.02, -0.06, abs(u.x) - (1.0 - u.y) * 0.86);
    float shaft = step(u.y, 0.0) * step(-0.95, u.y) * smoothstep(0.34, 0.24, abs(u.x));
    a = max(head, shaft);
    c = mix(c, vec3(1.0), 0.55 * smoothstep(0.45, 0.0, abs(u.x) + 0.35 * abs(u.y - 0.2)));
  } else if (k == ${STAR}) {
    vec2 q = abs(u);
    float s = exp(-q.x * 16.0 - q.y * 2.6) + exp(-q.y * 16.0 - q.x * 2.6);
    a = min(1.0, s * 1.1 + exp(-r * r * 26.0)) * smoothstep(1.0, 0.6, r);
    c = mix(c, vec3(1.0), 0.7 * exp(-r * r * 30.0));
  } else if (k == ${RING}) {
    float w = 0.06 + 0.24 * vK.y;
    a = smoothstep(w, 0.0, abs(r - (1.0 - w))) * smoothstep(1.0, 0.985, r);
  } else if (k == ${PAPER}) {
    a = step(max(abs(u.x), abs(u.y)), 1.0);
    c *= 0.55 + 0.75 * abs(vK.y);
  } else if (k == ${DROP}) {
    a = smoothstep(1.0, 0.86, r);
    float h = exp(-dot(u - vec2(-0.3, 0.42), u - vec2(-0.3, 0.42)) * 16.0);
    c = c * (0.65 + 0.35 * u.y + 0.5 * smoothstep(0.55, 1.0, r)) + h * 1.1;
  } else if (k == ${BUBBLE}) { // thin skin: colours at the rim, two lights
    float rim = pow(clamp(r, 0.0, 1.0), 5.0), z = sqrt(max(0.0, 1.0 - r * r));
    vec2 n = texture(uGrain, u * 0.12 + vec2(0.02, 0.05) * t).xz - 0.5;
    float film = 3.2 * r * r + 2.6 * n.x + 0.6 * u.y + 0.25 * t;
    vec3 oil = 0.5 + 0.5 * cos(6.2831853 * (film * 0.42 + vec3(0.0, 0.33, 0.66)));
    float l = exp(-dot(u - vec2(-0.42, 0.50), u - vec2(-0.42, 0.50)) * 26.0) + 0.45 * exp(-dot(u - vec2(0.46, -0.50), u - vec2(0.46, -0.50)) * 34.0);
    a = (0.10 + 0.72 * rim) * smoothstep(1.0, 0.975, r);
    c = mix(c, oil * 1.1, 0.55) * (0.6 + 0.7 * rim) + l * 2.2 / max(a, 0.12);
    a = max(a, min(1.0, l) * smoothstep(1.0, 0.975, r));
  } else if (k == ${FLAME}) { // from the pipe (-y) to its tip (+y)
    float h = u.y * 0.5 + 0.5, n = texture(uGrain, vec2(u.x * 0.16 + vK.y * 5.0, h * 0.22 - t * 1.9 + vK.y)).w - 0.5;
    float w = (1.0 - h) * (0.30 + 0.70 * smoothstep(0.0, 0.22, h)) + 0.05, q = abs(u.x + n * 0.55 * h) / w;
    float body = smoothstep(1.0, 0.25, q) * smoothstep(1.0, 0.72, h + n * 0.5);
    float core = smoothstep(0.75, 0.0, q) * smoothstep(0.80, 0.15, h + n * 0.4);
    a = body;
    c = mix(c, mix(c, vec3(1.0, 0.97, 0.86), 0.85), core);
  } else if (k == ${DARK}) {
    a = smoothstep(1.0, 0.1, r);
    a *= a;
  } else if (k == ${WIND}) {
    a = exp(-u.x * u.x * 9.0) * smoothstep(1.0, 0.0, abs(u.y));
  } else if (k == ${RAIN}) {
    a = exp(-u.x * u.x * 6.0) * smoothstep(1.0, 0.4, abs(u.y));
  } else if (k == ${BOLT}) {
    float h = u.y * 6.0 + vK.y * 40.0, x = texture(uGrain, vec2(floor(h) * 0.31, 0.5)).w - 0.5, y = texture(uGrain, vec2((floor(h) + 1.0) * 0.31, 0.5)).w - 0.5, d = abs(u.x - mix(x, y, fract(h)) * 1.3);
    a = clamp(0.05 / (d + 0.015) - 0.10, 0.0, 1.0);
    c = mix(c, vec3(1.0), smoothstep(0.08, 0.0, d));
  } else if (k == ${LEAF}) { // a leaf, a petal: pointed at both ends, a line in its middle
    float w = 0.62 * (1.0 - u.y * u.y) * (0.9 + 0.22 * u.y);
    a = smoothstep(w, w - 0.14, abs(u.x)) * step(abs(u.y), 1.0);
    c *= (0.52 + 0.70 * abs(vK.y)) * (1.0 - 0.25 * exp(-abs(u.x) * 16.0));
  } else { // SHINE: rays that turn
    float q = atan(u.y, u.x);
    a = (0.35 + 0.65 * smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(q * 8.0 + vK.y))) * smoothstep(1.0, 0.1, r) * 0.8;
  }
  a = clamp(a, 0.0, 1.0) * vC.a;
  if (a < 0.004) discard;
  highp vec3 way = vP - uEye;
  float d = length(way), far = exp(-pow(d * uFar.x, uFar.y));
  vec3 s = tone(vK.z > 0.5 ? c : haze(c, way));
  a *= mix(1.0, far, vK.z);
  o = vec4(s * a, a * (1.0 - vK.z));
}`;

const MARK_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;    // place, how dark
layout(location=1) in float aT;     // when it was made
uniform mat4 uView;
uniform vec2 uShift;
uniform float uNow;
out float vA;
void main() {
  vA = aPos.w * smoothstep(9.0, 3.0, uNow - aT);
  gl_Position = uView * vec4(aPos.xyz, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  gl_Position.z -= 0.0006 * gl_Position.w;
}`;
const MARK_FRAG = `#version 300 es
precision mediump float;
in float vA;
out vec4 o;
void main() { o = vec4(vec3(0.02, 0.02, 0.03) * vA, vA); }`;

interface Bit {
  k: number;
  p: V3;
  v: V3;
  /** Pull downwards, how quickly the air stops it. */
  g: number;
  drag: number;
  /** Seconds it has lived, seconds it lives. */
  t: number;
  life: number;
  /** Size at first and at last, stretch along its way. */
  a: number;
  b: number;
  long: number;
  c: V3;
  /** Cover at first; how it goes: 0 fades at once, 1 stays until shortly before the end. */
  alpha: number;
  hold: number;
  add: number;
  turn: number;
  spin: number;
  q: number;
}

export type BitLook = Partial<Omit<Bit, 'k' | 'p' | 'v' | 't'>>;

/** The two edges of the piece that is being laid down (nothing is made anew for each of the hundreds in a picture). */
const SIDE: V3 = [0, 0, 0];
const TOP: V3 = [0, 0, 0];

export class KartFx {
  private readonly bits: Bit[] = [];
  private readonly data = new Float32Array(MOST * F);
  private n = 0;
  private vao: WebGLVertexArrayObject | null = null;
  private buf: WebGLBuffer | null = null;
  private corner: WebGLBuffer | null = null;
  private prog: Prog | null = null;
  // marks
  private readonly mark = new Float32Array(MARKS * 4 * 5);
  private markAt = 0;
  private markN = 0;
  private markNew: [number, number] | null = null;
  private markVao: WebGLVertexArrayObject | null = null;
  private markBuf: WebGLBuffer | null = null;
  private markIdx: WebGLBuffer | null = null;
  private markProg: Prog | null = null;
  /** Right and up of the camera, the way it looks. */
  right: V3 = [1, 0, 0];
  up: V3 = [0, 1, 0];
  away: V3 = [0, 0, -1];
  /** Fewer of them on a slow phone, none when the player wants it calm. */
  much = 1;
  /** Under the sea: no dust, no sparks and no tyre marks, but bubbles and drops of light. */
  wet = false;

  constructor(private readonly gl: WebGL2RenderingContext) {}

  /** The chip was taken away. */
  forget(): void {
    this.vao = this.markVao = null;
    this.buf = this.corner = this.markBuf = this.markIdx = null;
    this.prog = this.markProg = null;
  }

  free(): void {
    const { gl } = this;
    for (const v of [this.vao, this.markVao]) if (v) gl.deleteVertexArray(v);
    for (const b of [this.buf, this.corner, this.markBuf, this.markIdx]) if (b) gl.deleteBuffer(b);
    for (const p of [this.prog, this.markProg]) if (p) gl.deleteProgram(p.p);
    this.forget();
  }

  clear(): void {
    this.bits.length = 0;
    this.markN = this.markAt = 0;
    this.markNew = null;
  }

  /** Something that flies from now on. */
  bit(k: number, p: V3, v: V3, o: BitLook = {}): void {
    if (this.much <= 0 || (this.much < 1 && Math.random() > this.much)) return;
    if (this.bits.length > BITS) this.bits.shift();
    if (this.wet && k === PUFF) {
      const s = (o.a ?? 0.2) * 0.45;
      this.bits.push({ k: BUBBLE, p: [p[0] + (Math.random() - 0.5) * 0.3, p[1], p[2] + (Math.random() - 0.5) * 0.3], v: [v[0] * 0.5, v[1] * 0.4, v[2] * 0.5], g: -1.4, drag: 1.8, t: 0, life: (o.life ?? 0.6) * 1.3, a: s * 0.6, b: s * 1.5, long: 0, c: [0.85, 0.97, 1], alpha: 0.9, hold: 0.6, add: 0, turn: 0, spin: 0, q: Math.random() });
      return;
    }
    if (this.wet && k === SPARK) o = { ...o, long: 0, a: (o.a ?? 0.03) * 1.6, b: (o.b ?? 0.01) * 1.6, g: (o.g ?? 0) * 0.15, q: 1 };
    if (this.wet && k === SPARK) k = GLOW;
    this.bits.push({ k, p: [p[0], p[1], p[2]], v: [v[0], v[1], v[2]], g: 0, drag: 0, t: 0, life: 0.6, a: 0.2, b: 0.2, long: 0, c: [1, 1, 1], alpha: 1, hold: 0, add: 0, turn: Math.random() * 6.28, spin: 0, q: Math.random(), ...o });
  }

  step(dt: number): void {
    const B = this.bits;
    let j = 0;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      b.t += dt;
      if (b.t >= b.life) continue;
      const k = Math.exp(-b.drag * dt);
      b.v[0] *= k;
      b.v[1] = b.v[1] * k - b.g * dt;
      b.v[2] *= k;
      for (let q = 0; q < 3; q++) b.p[q] += b.v[q] * dt;
      b.turn += b.spin * dt;
      B[j++] = b;
    }
    B.length = j;
    this.n = 0;
  }

  /** One square for this picture only: middle, half its width, half its height. */
  quad(k: number, p: V3, a: V3, b: V3, c: readonly number[], alpha: number, q = 0, add = 0): void {
    if (this.n >= MOST) return;
    const o = this.n++ * F;
    const D = this.data;
    D[o] = p[0];
    D[o + 1] = p[1];
    D[o + 2] = p[2];
    D[o + 3] = k;
    D[o + 4] = a[0];
    D[o + 5] = a[1];
    D[o + 6] = a[2];
    D[o + 7] = q;
    D[o + 8] = b[0];
    D[o + 9] = b[1];
    D[o + 10] = b[2];
    D[o + 11] = add;
    D[o + 12] = c[0];
    D[o + 13] = c[1];
    D[o + 14] = c[2];
    D[o + 15] = alpha;
  }

  /** ... that looks at the camera; turned by `turn`. */
  face(k: number, p: V3, size: number, c: readonly number[], alpha: number, q = 0, add = 0, turn = 0): void {
    const s = Math.sin(turn) * size;
    const w = Math.cos(turn) * size;
    const { right: r, up: u } = this;
    for (let i = 0; i < 3; i++) {
      SIDE[i] = r[i] * w + u[i] * s;
      TOP[i] = u[i] * w - r[i] * s;
    }
    this.quad(k, p, SIDE, TOP, c, alpha, q, add);
  }

  /** ... that tumbles through the air (paper, leaves). */
  tumble(k: number, p: V3, size: number, turn: number, q: number, c: readonly number[], alpha: number): void {
    const s = Math.sin(turn);
    const o = Math.cos(turn);
    const w = Math.cos(turn * 1.7 + q * 6);
    const { right: r, up: u } = this;
    const t = size * w * (k === LEAF ? 1.25 : 0.7);
    for (let i = 0; i < 3; i++) {
      SIDE[i] = (r[i] * o + u[i] * s) * size;
      TOP[i] = (u[i] * o - r[i] * s) * t;
    }
    this.quad(k, p, SIDE, TOP, c, alpha, w, 0);
  }

  /** ... long, from a to b, as wide as `w` (half). */
  beam(k: number, a: V3, b: V3, w: number, c: readonly number[], alpha: number, q = 0, add = 1): void {
    const d: V3 = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2];
    const m: V3 = [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
    const e = this.away;
    let x: V3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    const l = Math.hypot(x[0], x[1], x[2]);
    x = l > 1e-5 ? [(x[0] / l) * w, (x[1] / l) * w, (x[2] / l) * w] : [this.right[0] * w, this.right[1] * w, this.right[2] * w];
    this.quad(k, m, x, d, c, alpha, q, add);
  }

  /** A piece of a tyre mark: from the edge (a, b) to the edge (c, d). */
  tyre(a: V3, b: V3, c: V3, d: V3, dark: number, was: number, now: number): void {
    if (this.wet) return;
    const o = this.markAt * 20;
    const M = this.mark;
    [a, b, c, d].forEach((p, i) => {
      M[o + i * 5] = p[0];
      M[o + i * 5 + 1] = p[1];
      M[o + i * 5 + 2] = p[2];
      M[o + i * 5 + 3] = i < 2 ? was : dark;
      M[o + i * 5 + 4] = now;
    });
    const n = this.markNew;
    this.markNew = n ? [Math.min(n[0], this.markAt), Math.max(n[1], this.markAt + 1)] : [this.markAt, this.markAt + 1];
    this.markAt = (this.markAt + 1) % MARKS;
    this.markN = Math.min(MARKS, this.markN + 1);
  }

  // ---- drawing --------------------------------------------------------------------------------------------------------------

  /** The marks on the road (over it, under everything else that is glass or light). */
  marks(view: Float32Array, shift: readonly number[], now: number): void {
    const { gl } = this;
    if (!this.markN) return;
    if (!this.markProg) {
      const p = program(gl, MARK_VERT, MARK_FRAG);
      this.markProg = { p, u: places(gl, p) };
      this.markVao = gl.createVertexArray();
      gl.bindVertexArray(this.markVao);
      this.markBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.markBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.mark, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
      const idx = new Uint16Array(MARKS * 6);
      for (let i = 0; i < MARKS; i++) idx.set([0, 1, 3, 0, 3, 2].map((q) => i * 4 + q), i * 6);
      this.markIdx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.markIdx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      this.markNew = null;
    }
    const { p, u } = this.markProg;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    gl.uniform1f(u.uNow, now);
    gl.bindVertexArray(this.markVao);
    if (this.markNew) {
      const [a, b] = this.markNew;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.markBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, a * 80, this.mark, a * 20, (b - a) * 20);
      this.markNew = null;
    }
    gl.drawElements(gl.TRIANGLES, this.markN * 6, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }

  /** Everything that flies, and the squares of this picture. The blend mode is set (light that covers). */
  draw(land: Course3D, view: Float32Array, shift: readonly number[], eye: V3, now: number): void {
    const { gl } = this;
    for (const b of this.bits) {
      const k = b.t / b.life;
      const size = b.a + (b.b - b.a) * (1 - (1 - k) * (1 - k));
      const f = b.hold > 0 ? Math.min(1, (1 - k) / Math.max(0.02, 1 - b.hold)) : 1 - k;
      const al = b.alpha * f * Math.min(1, b.t * 40);
      if (b.long > 0) {
        const l = Math.hypot(b.v[0], b.v[1], b.v[2]) || 1;
        const s = Math.max(size, l * b.long) / l;
        const d: V3 = [b.v[0] * s, b.v[1] * s, b.v[2] * s];
        this.beam(b.k, [b.p[0] - d[0], b.p[1] - d[1], b.p[2] - d[2]], [b.p[0] + d[0], b.p[1] + d[1], b.p[2] + d[2]], size, b.c, al, b.q, b.add);
      } else if (b.k === PAPER) this.tumble(PAPER, b.p, size, b.turn, b.q, b.c, al);
      else this.face(b.k, b.p, size, b.c, al, b.q, b.add, b.turn);
    }
    if (!this.n) return;
    if (!this.prog) {
      const p = program(gl, VERT, FRAG);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('fx: ' + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n'));
      this.prog = { p, u: places(gl, p) };
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      this.corner = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(1 + i);
        gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, F * 4, i * 16);
        gl.vertexAttribDivisor(1 + i, 1);
      }
    }
    const { p, u } = this.prog;
    gl.useProgram(p);
    land.common(u, view, shift, eye, now);
    const s = land.info.light.dir;
    const on = (a: V3) => a[0] * s[0] + a[1] * s[1] + a[2] * s[2];
    gl.uniform3f(u.uSunSide, on(this.right), on(this.up), -on(this.away));
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, land.grain);
    gl.uniform1i(u.uGrain, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * F);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null);
  }
}
