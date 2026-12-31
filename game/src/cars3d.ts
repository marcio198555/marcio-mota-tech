// 5.0: racing cars on the graphics chip: shiny paint with a clear coat, chrome, glass, lamps, rubber; wheels are models of
// their own that turn and steer. The air around them (sky and sun, or the lights of the garage) is worked out for every
// pixel, so that what is mirrored in the paint runs over the car while it moves. Files: assets/cars/<name>.bin (tools/lands/cars.py).

import { places, program } from './toy3d';
import type { V3 } from './toy3d';

type Uniforms = Record<string, WebGLUniformLocation | null>;

/** Bytes per point: place and stuff (4 x 16), direction (2 x 16), colour and openness (4 x 8). */
const POINT = 16;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;   // place; what it is made of
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aCol;   // root of the colour; how much of the sky it sees
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uDepth;
uniform vec4 uLo;                  // lowest corner, size
uniform vec4 uM[3];                // its place in the world, row by row
uniform vec3 uInv;                 // 1 / size x size, for directions
uniform mat4 uSunView;
out highp vec3 vP;
out vec3 vN;
out vec3 vN0;                      // direction in the model
out vec4 vC;
out vec4 vL;                       // place in the model, stuff
out highp vec3 vS;
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
void main() {
  vec4 q = vec4(uLo.xyz + aPos.xyz * uLo.w, 1.0);
  vec3 p = vec3(dot(uM[0], q), dot(uM[1], q), dot(uM[2], q)), n0 = unoct(aNrm), n = n0 * uInv;
  vN0 = n0;
  vN = normalize(vec3(dot(uM[0].xyz, n), dot(uM[1].xyz, n), dot(uM[2].xyz, n)));
  vP = p;
  vC = aCol;
  vL = vec4(q.xyz, aPos.w * 5.0);
  vS = (uSunView * vec4(p + vN * 0.03, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  if (gl_Position.w > uDepth.x) gl_Position.z = gl_Position.w - uDepth.y;
}`;

/** What a direction `d` from the place `p` meets: the sky with its clouds and hills, or the panels of light in the garage. */
export const AROUND = `
uniform vec3 uSky[3];     // at the horizon, higher, above
uniform vec3 uGround;     // light that comes from the ground
uniform vec3 uCloud;
uniform vec4 uRoom;       // 1 = garage: height of its ceiling, strength of its lights, time
uniform vec3 uSunTo;
uniform vec3 uSunC;
uniform sampler2D uGrain;
float panel(vec2 h, vec2 at, vec2 half_, float soft) {
  vec2 e = abs(h - at) - half_;
  return smoothstep(soft, -soft, e.x) * smoothstep(soft, -soft, e.y);
}
vec3 around(vec3 p, vec3 d, float q) {
  if (uRoom.x > 0.5) {
    // a round workshop: light floor, blue wall below, cream above, six windows with bars, long lamps under the ceiling
    float l = max(1e-3, length(d.xz)), t = (8.6 - dot(p.xz, d.xz) / l) / l, y = p.y + 1.0 + t * d.y, e = 0.025 + 2.6 * q;
    vec2 w = p.xz + d.xz * t;
    float k = abs(fract(atan(w.x, w.y) * 0.95493 + 0.5) - 0.5) * 1.04720;
    vec3 c = mix(uCloud, uSky[0], smoothstep(1.30 - e, 1.30 + e, y));
    float glass = smoothstep(0.215 + 0.12 * e, 0.215 - 0.12 * e, k) * smoothstep(1.62 - e, 1.62 + e, y) * smoothstep(4.02 + e, 4.02 - e, y);
    float bar = max(smoothstep(0.016, 0.009, k), smoothstep(0.12, 0.07, abs(y - 2.85))) * max(0.0, 1.0 - 9.0 * q);
    c = mix(c, vec3(0.86, 0.95, 1.0) * uRoom.z * 0.50, glass * (1.0 - 0.85 * bar));
    c = mix(uGround, c, smoothstep(-e, e, y));
    if (d.y > 0.02) {
      vec2 h = p.xz + d.xz * ((uRoom.y - p.y) / d.y);
      float s = 0.07 + 2.2 * q;
      vec3 up = mix(uSky[2], uSky[1], 0.35) + vec3(1.0, 0.97, 0.92) * uRoom.z * (panel(h, vec2(-2.1, 0.0), vec2(0.40, 5.4), s) + panel(h, vec2(2.1, 0.0), vec2(0.40, 5.4), s) + 0.7 * panel(h, vec2(0.0, -6.2), vec2(3.4, 0.26), s) + 0.7 * panel(h, vec2(0.0, 6.2), vec2(3.4, 0.26), s));
      c = mix(c, up, smoothstep(uRoom.y + 1.0 - e, uRoom.y + 1.0 + e, y));
    }
    return c;
  }
  vec3 c = mix(uSky[0], uSky[1], smoothstep(0.0, 0.30 + q, d.y));
  c = mix(c, uSky[2], smoothstep(0.20, 0.95, d.y));
  if (d.y > 0.0) {
    vec2 k = d.xz / (d.y + 0.30);
    float n = texture(uGrain, k * 0.055 + 0.31).w * 0.7 + texture(uGrain, k * 0.15 + 0.12).w * 0.3;
    c = mix(c, uCloud, smoothstep(0.50, 0.66, n) * smoothstep(0.02, 0.25, d.y) * 0.75 * (1.0 - min(1.0, q * 2.0)));
  }
  float a = atan(d.x, d.z) * 0.159155, hill = 0.03 + 0.10 * texture(uGrain, vec2(a, 0.13)).w * texture(uGrain, vec2(a * 3.0, 0.57)).w, e = 0.012 + 0.45 * q;
  vec3 g = uGround * (0.45 + 0.55 * smoothstep(-0.9, 0.0, d.y));
  return mix(g, c, smoothstep(hill - e, hill + e, d.y));
}`;

export const TONE = `
vec3 tone(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float p = max(c.r, max(c.g, c.b));
  if (p > 0.76) {
    float q = 1.0 - 0.0576 / (p - 0.52);
    c = mix(c * (q / p), vec3(q), 1.0 - 1.0 / (0.15 * (p - q) + 1.0));
  }
  vec3 a = sqrt(max(c, 0.0)), b = sqrt(a);
  return 0.585122 * a + 0.783140 * b - 0.368263 * sqrt(b);
}`;

const FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in vec3 vN;
in vec3 vN0;
in vec4 vC;
in vec4 vL;
in highp vec3 vS;
uniform vec3 uEye;
uniform vec3 uTop;        // light from above and from below for what is not shiny
uniform vec3 uLow;
uniform vec4 uLit;        // how much sun gets here, how much sky; lamps, brake lamps
uniform vec4 uSpin;       // a wheel that turns fast: how much its spokes run together (their mean colour)
uniform vec4 uGhost;
uniform float uGone;      // colour and strength of a glow over all of it (a shield, a push)
uniform float uFaint;
uniform float uMirror;    // the picture in the floor: 1 (gets weaker with the depth)
uniform highp sampler2DShadow uShade;
uniform vec4 uCast;
out vec4 o;
${AROUND}
${TONE}
float sunny() {
  highp vec2 e = abs(vS.xy - 0.5);
  if (uCast.a <= 0.0 || max(e.x, e.y) > 0.497 || vS.z > 0.999) return 1.0;
  vec2 r = vec2(0.0011, 0.0005), q = vec2(-r.y, r.x);
  float s = texture(uShade, vec3(vS.xy + r, vS.z)) + texture(uShade, vec3(vS.xy - r, vS.z)) + texture(uShade, vec3(vS.xy + q * 1.7, vS.z)) + texture(uShade, vec3(vS.xy - q * 1.7, vS.z));
  return mix(1.0, s * 0.25, uCast.a);
}
void main() {
  if (uMirror > 0.5 && vP.y > -1.0) discard;
  if (uGone > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uGone) discard;
  vec3 V = normalize(uEye - vP), N = normalize(vN);
  if (dot(N, V) < 0.0) N = normalize(N - 1.02 * dot(N, V) * V); // (smooth directions at the rim)
  float nv = max(dot(N, V), 0.0), stuff = floor(vL.w + 0.5), open_ = vC.a;
  vec3 alb = vC.rgb * vC.rgb, R = reflect(-V, N), H = normalize(V + uSunTo);
  float f = 1.0 - nv;
  f = f * f * f * f * f;
  float lit = sunny() * uLit.x, nl = max(dot(N, uSunTo), 0.0), nh = max(dot(N, H), 0.0);
  float hole = smoothstep(0.02, 0.62, open_);                        // deep inside nothing is mirrored
  float down = smoothstep(-0.55, 0.05, R.y);                         // what lies under the car is dark
  if (uSpin.a > 0.0 && abs(vL.x) > 0.02) {
    float r = length(vL.yz), k = uSpin.a * smoothstep(0.66, 0.58, r) * smoothstep(0.10, 0.20, r);
    alb = mix(alb, uSpin.rgb, k);
    N = normalize(mix(N, normalize(vN * 0.001 + (dot(N, V) > 0.0 ? N : -N)), k));
    open_ = mix(open_, 0.75, k);
  }
  vec3 E = uSunC * nl * lit * smoothstep(0.0, 0.35, open_) + mix(uLow, uTop, 0.5 + 0.5 * N.y) * open_ * uLit.y;
  vec3 c;
  float a = 1.0;
  if (stuff == 2.0) {        // lamps
    float red = step(alb.g * 2.2, alb.r);
    c = alb * mix(uLit.z, uLit.w, red) * (0.75 + 0.6 * nv);
  } else if (stuff == 1.0 || stuff == 5.0) { // paint under a clear coat; carbon
    if (stuff == 5.0) {
      // the weave: threads that shine by turns, two over, two under
      vec3 t = abs(vN0);
      vec2 g = (t.x > t.y && t.x > t.z ? vL.zy : t.y > t.z ? vL.xz : vL.xy) * 34.0;
      float over = step(0.5, fract((floor(g.x) + floor(g.y)) * 0.25)), fine = clamp(1.6 - 2.2 * max(fwidth(g.x), fwidth(g.y)), 0.0, 1.0);
      vec2 r = fract(g) - 0.5;
      float th = over > 0.5 ? r.x : r.y;
      N = normalize(N + (over > 0.5 ? vec3(0.10, 0.05, 0.0) : vec3(-0.05, 0.10, 0.08)) * fine);
      alb = mix(vec3(0.016, 0.018, 0.026), mix(vec3(0.008), vec3(0.040, 0.043, 0.056), over) * (1.0 - 1.6 * th * th), fine);
    }
    c = alb * E * 1.02;
    float flake = texture(uGrain, vL.xz * 3.1 + vL.y * 1.7).w;
    c += alb * uSunC * lit * hole * (0.55 * pow(nh, 22.0) + 0.9 * pow(nh, 90.0) * (0.6 + 0.8 * flake)); // the colour itself shines
    vec3 m = around(vP, R, 0.0) * mix(0.35, 1.0, down);
    float s = max(dot(R, uSunTo), 0.0);
    m += uSunC * lit * (18.0 * pow(s, 1400.0) + 1.2 * pow(s, 160.0)) * (1.0 - uRoom.x);
    c = c * (1.0 - 0.55 * f) + m * (0.058 + 0.80 * f) * hole * uLit.y;
  } else if (stuff == 4.0) { // metal
    vec3 m = around(vP, R, 0.03) * mix(0.30, 1.0, down);
    float s = max(dot(R, uSunTo), 0.0);
    m += uSunC * lit * (6.0 * pow(s, 420.0) + 0.6 * pow(s, 40.0)) * (1.0 - uRoom.x);
    // gold keeps its colour under a blue sky: it mirrors how bright the sky is, not how blue
    float most = max(alb.r, max(alb.g, alb.b)), hue = 1.0 - min(alb.r, min(alb.g, alb.b)) / max(most, 0.02);
    m = mix(m, dot(m, vec3(0.32, 0.50, 0.18)) * vec3(1.30, 1.16, 0.98), 0.88 * hue);
    c = mix(alb, vec3(1.0), 0.35 * f) * m * (0.30 + 0.70 * hole) * uLit.y * (0.92 + 0.22 * hue) + alb * E * (0.16 + 0.24 * hue);
  } else if (stuff == 3.0) { // glass
    vec3 m = around(vP, R, 0.0);
    float s = max(dot(R, uSunTo), 0.0);
    float k = 0.10 + 0.75 * f;
    c = m * k * uLit.y + uSunC * lit * 9.0 * pow(s, 900.0) + alb * E * 0.22;
    a = clamp(0.22 + 0.62 * f + 0.6 * pow(s, 900.0) * lit, 0.0, 0.92);
  } else {                   // rubber, plastic, leather
    c = alb * E;
    c += around(vP, R, 0.45) * (0.018 + 0.16 * f) * hole * uLit.y + uSunC * lit * 0.07 * pow(nh, 14.0);
  }
  c += uGhost.rgb * uGhost.a * (0.10 + 0.95 * f + 0.25 * pow(1.0 - nv, 2.0));
  if (uMirror > 0.5) c *= 0.85 * exp((vP.y + 1.0) * 1.5);
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  a *= uFaint;
  o = vec4((c + k / 255.0) * a, a);
}`;

/** Only the distance, for the picture that the sun has. */
const CAST = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
uniform mat4 uView;
uniform vec4 uLo;
uniform vec4 uM[3];
void main() {
  vec4 q = vec4(uLo.xyz + aPos.xyz * uLo.w, 1.0);
  gl_Position = uView * vec4(dot(uM[0], q), dot(uM[1], q), dot(uM[2], q), 1.0);
}`;
const NOTHING = `#version 300 es
precision mediump float;
void main() {}`;

export interface WheelInfo {
  model: string;
  x: number;
  y: number;
  z: number;
  r: number;
  w: number;
  steer: boolean;
}

interface Size {
  vao: WebGLVertexArrayObject;
  bufs: WebGLBuffer[];
  /** Indices of all, and of the glass at their end. */
  count: number;
  glass: number;
  lo: number[];
  size: number;
}

export interface Model {
  name: string;
  sizes: Size[];
  /** Height of the seat over the ground, and how far back it is (units of the car). */
  seat: [number, number];
  wheels: WheelInfo[];
  /** Where fire comes out of the pipes. */
  fire: V3[];
}

interface Raw {
  name: string;
  parts: { v: number; t: number; glass: number; lo: number[]; size: number }[];
  seat?: [number, number];
  wheels?: [string, number, number, number, number, number, number][];
  fire?: V3[];
}

/** The light around the cars. */
export interface Air {
  sunTo: V3;
  sun: V3;
  /** Sky at the horizon, higher, above; light from the ground; clouds. */
  sky: [V3, V3, V3];
  ground: V3;
  cloud: V3;
  /** Light from above and from below for what is not shiny. */
  top: V3;
  low: V3;
  /** 1 = the garage: height of its ceiling, strength of its lights. */
  room: [number, number, number];
}

/** A car as it is drawn. */
export interface CarShown {
  key: string;
  /** Place of the point on the ground under its middle, half height of a model unit. */
  x: number;
  y: number;
  z: number;
  size: number;
  yaw: number;
  roll: number;
  nod: number;
  /** How it is turned altogether (three rows), instead of the three numbers above. */
  turn?: Float32Array;
  /** 1 = as it is. */
  squash: number;
  /** Turn of the wheels (radians), and how far the front ones steer; how fast they turn (0 to 1: the spokes run together). */
  spin: number;
  steer: number;
  fast: number;
  /** How much sun and sky gets there. */
  sun: number;
  open: number;
  lamps: number;
  brake: number;
  /** A glow over all of it: colour, strength. */
  ghost: [number, number, number, number];
  /** How much of it has dissolved (it is too near to the camera): 0 to 1. */
  gone?: number;
  /** 0: for the garage; 1: near; 2: far away. -1: by its size on the screen. */
  level: number;
  on: boolean;
}

export const carShown = (key: string, size: number, o: Partial<CarShown> = {}): CarShown => ({
  key, x: 0, y: -1, z: 0, size, yaw: 0, roll: 0, nod: 0, squash: 1, spin: 0, steer: 0, fast: 0, sun: 1, open: 1, lamps: 2.2, brake: 1.1, ghost: [0, 0, 0, 0], level: -1, on: true, ...o,
});

/** Mean colours of the rims while they turn fast. */
const RIM: Record<string, V3> = { w_kart: [0.45, 0.48, 0.55], w_slick: [0.13, 0.15, 0.24], w_sport: [0.42, 0.45, 0.52], w_knob: [0.7, 0.2, 0.03], w_big: [0.75, 0.5, 0.03], w_wire: [0.4, 0.42, 0.46], w_flower: [0.6, 0.7, 0.75], w_turbine: [0.42, 0.44, 0.5], w_fin: [0.12, 0.3, 0.7], w_arrow: [0.7, 0.48, 0.08] };

function unpack(raw: Uint8Array): { info: Raw; sizes: { points: ArrayBuffer; index: Uint16Array }[] } {
  const head = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + head))) as Raw;
  let at = 4 + head;
  const sizes = info.parts.map((p) => {
    const m = p.t * 3;
    const index = new Uint16Array(m);
    let top = 0;
    for (let i = 0; i < m; i++) {
      const c = raw[at + i] | (raw[at + m + i] << 8);
      index[i] = top - c;
      if (!c) top++;
    }
    at += m * 2;
    const points = new ArrayBuffer(p.v * POINT);
    const [u8, u16, i16] = [new Uint8Array(points), new Uint16Array(points), new Int16Array(points)];
    const column = (put: (i: number, v: number) => void, wide: boolean) => {
      const mask = wide ? 0xffff : 0xff;
      let v = 0;
      for (let i = 0; i < p.v; i++) {
        const z = wide ? raw[at + i] | (raw[at + p.v + i] << 8) : raw[at + i];
        v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & mask;
        put(i, v);
      }
      at += wide ? p.v * 2 : p.v;
    };
    for (let k = 0; k < 3; k++) column((i, v) => (u16[i * 8 + k] = v), true);
    for (let k = 0; k < 2; k++) column((i, v) => (i16[i * 8 + 4 + k] = Math.round(((v - 2048) / 2047) * 32767)), true);
    for (let k = 0; k < 4; k++) column((i, v) => (u8[i * 16 + 12 + k] = v), false);
    column((i, v) => (u16[i * 8 + 3] = v * 13107), false);
    return { points, index };
  });
  return { info, sizes };
}

/** All cars and wheels that are on the chip. */
export class Fleet {
  readonly models = new Map<string, Model>();
  readonly stats = { triangles: 0, calls: 0 };
  private readonly packs = new Map<string, Promise<ArrayBuffer>>();
  private paint: { p: WebGLProgram; u: Uniforms } | null = null;
  private dark: { p: WebGLProgram; u: Uniforms } | null = null;
  private readonly M = new Float32Array(12);
  private readonly W = new Float32Array(12);
  private gone = false;

  constructor(private readonly gl: WebGL2RenderingContext) {}

  get U(): Uniforms {
    return this.paint?.u ?? {};
  }

  has(key: string): boolean {
    return this.models.has(key);
  }

  /** Loads a car and its wheels; false: it is not to be had. */
  async load(key: string): Promise<boolean> {
    try {
      const m = await this.one(key);
      if (!m) return false;
      const all = await Promise.all([...new Set(m.wheels.map((w) => w.model))].map((w) => this.one(w)));
      return all.every(Boolean);
    } catch {
      return false;
    }
  }

  private async one(name: string): Promise<Model | null> {
    const old = this.models.get(name);
    if (old) return old;
    let pack = this.packs.get(name);
    if (!pack) {
      pack = fetch(`assets/cars/${name}.bin`).then((r) => {
        if (!r.ok) throw new Error('car ' + name + ' ' + r.status);
        return r.arrayBuffer();
      });
      this.packs.set(name, pack);
      pack.catch(() => this.packs.delete(name));
    }
    const plain = new Blob([await pack]).stream().pipeThrough(new DecompressionStream('gzip'));
    const { info, sizes } = unpack(new Uint8Array(await new Response(plain).arrayBuffer()));
    const { gl } = this;
    if (this.gone || gl.isContextLost()) return null;
    const again = this.models.get(name);
    if (again) return again;
    const m: Model = {
      name,
      sizes: sizes.map((s, i) => this.put(s.points, s.index, info.parts[i])),
      seat: info.seat ?? [0.25, 0],
      wheels: (info.wheels ?? []).map(([model, x, y, z, r, w, steer]) => ({ model, x, y, z, r, w, steer: !!steer })),
      fire: info.fire ?? [],
    };
    this.models.set(name, m);
    return m;
  }

  private put(points: ArrayBuffer, index: Uint16Array, p: Raw['parts'][number]): Size {
    const { gl } = this;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    const bufs = [gl.createBuffer() as WebGLBuffer, gl.createBuffer() as WebGLBuffer];
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    [[4, gl.UNSIGNED_SHORT, 0], [2, gl.SHORT, 8], [4, gl.UNSIGNED_BYTE, 12]].forEach(([n, type, off], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, true, POINT, off);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[1]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, bufs, count: index.length, glass: p.glass * 3, lo: p.lo, size: p.size };
  }

  /** The chip was taken away: everything goes there again when it is asked for. */
  forget(): void {
    this.models.clear();
    this.paint = this.dark = null;
  }

  free(): void {
    this.gone = true;
    const { gl } = this;
    for (const m of this.models.values())
      for (const s of m.sizes) {
        gl.deleteVertexArray(s.vao);
        s.bufs.forEach((b) => gl.deleteBuffer(b));
      }
    for (const x of [this.paint, this.dark]) if (x) gl.deleteProgram(x.p);
    this.forget();
    this.packs.clear();
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------

  /** The matrix of a car: rows of turn x size, and its place. `flip`: the picture in the floor. */
  private place(c: CarShown, flip: boolean): Float32Array {
    const { M } = this;
    if (c.turn) return this.turned(c, c.turn);
    const [sy, cy, sr, cr, sn, cn] = [Math.sin(c.yaw), Math.cos(c.yaw), Math.sin(c.roll), Math.cos(c.roll), Math.sin(c.nod), Math.cos(c.nod)];
    // first roll (around the way it looks), then nod, then turn
    const R = [cr, -sr, 0, sr * cn, cr * cn, -sn, sr * sn, cr * sn, cn];
    const T = [cy * R[0] + sy * R[6], cy * R[1] + sy * R[7], cy * R[2] + sy * R[8], R[3], R[4], R[5], -sy * R[0] + cy * R[6], -sy * R[1] + cy * R[7], -sy * R[2] + cy * R[8]];
    const w = c.size / Math.sqrt(c.squash);
    const h = c.size * c.squash;
    for (let r = 0; r < 3; r++) {
      const k = r === 1 && flip ? -1 : 1;
      M[r * 4] = T[r * 3] * w * k;
      M[r * 4 + 1] = T[r * 3 + 1] * h * k;
      M[r * 4 + 2] = T[r * 3 + 2] * w * k;
      // the point of the model on the ground (0, -1, 0) comes to the place of the car
      M[r * 4 + 3] = (r === 0 ? c.x : r === 1 ? c.y : c.z) * k + T[r * 3 + 1] * h * k + (r === 1 && flip ? -2 : 0);
    }
    return M;
  }

  private turned(c: CarShown, T: Float32Array): Float32Array {
    const { M } = this;
    const w = c.size / Math.sqrt(c.squash);
    const h = c.size * c.squash;
    for (let r = 0; r < 3; r++) {
      M[r * 4] = T[r * 3] * w;
      M[r * 4 + 1] = T[r * 3 + 1] * h;
      M[r * 4 + 2] = T[r * 3 + 2] * w;
      M[r * 4 + 3] = (r === 0 ? c.x : r === 1 ? c.y : c.z) + T[r * 3 + 1] * h;
    }
    return M;
  }

  /** ... times the place of a wheel. */
  private wheel(M: Float32Array, i: WheelInfo, side: number, spin: number, steer: number): Float32Array {
    const { W } = this;
    const [sa, ca] = i.steer ? [Math.sin(steer), Math.cos(steer)] : [0, 1];
    const [sb, cb] = [Math.sin(spin), Math.cos(spin)];
    const [w, r] = [i.w * 2 * side, i.r];
    // columns: the axle (x), then two that turn; on the other side the wheel is turned round, not mirrored (its writing)
    const o = r * side;
    const c = [ca * w, 0, -sa * w, sa * sb * r, cb * r, ca * sb * r, sa * cb * o, -sb * o, ca * cb * o];
    const p = [i.x * side, i.y, i.z];
    for (let q = 0; q < 3; q++) {
      const [a, b, d, e] = [M[q * 4], M[q * 4 + 1], M[q * 4 + 2], M[q * 4 + 3]];
      for (let k = 0; k < 3; k++) W[q * 4 + k] = a * c[k * 3] + b * c[k * 3 + 1] + d * c[k * 3 + 2];
      W[q * 4 + 3] = a * p[0] + b * p[1] + d * p[2] + e;
    }
    return W;
  }

  /** Which of the three sizes: by pixels per unit. */
  private level(c: CarShown, view: Float32Array, tall: number): number {
    if (c.level >= 0) return c.level;
    const w = view[3] * c.x + view[7] * c.y + view[11] * c.z + view[15];
    const px = (c.size * Math.hypot(view[1], view[5], view[9]) * tall) / (2 * Math.max(0.3, w));
    return px > 120 ? 0 : px > 34 ? 1 : 2;
  }

  /** The numbers of the light. `shade`: hands over the picture of the sun (land3d.ts). */
  private light(u: Uniforms, air: Air, eye: V3, grain: WebGLTexture | null, time: number, faint: number): void {
    const { gl } = this;
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uSky, [...air.sky[0], ...air.sky[1], ...air.sky[2]]);
    gl.uniform3fv(u.uGround, air.ground);
    gl.uniform3fv(u.uCloud, air.cloud);
    gl.uniform4f(u.uRoom, air.room[0], air.room[1], air.room[2], time);
    gl.uniform3fv(u.uSunTo, air.sunTo);
    gl.uniform3fv(u.uSunC, air.sun);
    gl.uniform3fv(u.uTop, air.top);
    gl.uniform3fv(u.uLow, air.low);
    gl.uniform1f(u.uFaint, faint);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.uniform1i(u.uGrain, 0);
  }

  /**
   * Draws the cars (`glass`: only their panes, over everything else). `shade`: gives the program the picture of the sun.
   */
  draw(list: readonly CarShown[], air: Air, view: Float32Array, shift: [number, number], depth: [number, number], eye: V3, o: { grain: WebGLTexture | null; time: number; tall: number; faint?: number; glass?: boolean; mirror?: boolean; shade: (u: Uniforms) => void }): void {
    const { gl, stats } = this;
    if (!list.length) return;
    if (!this.paint) {
      const p = program(gl, VERT, FRAG);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('cars: ' + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n'));
      this.paint = { p, u: places(gl, p) };
    }
    const u = this.paint.u;
    gl.useProgram(this.paint.p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2fv(u.uShift, shift);
    gl.uniform4f(u.uDepth, depth[0], depth[1], 0, 0);
    this.light(u, air, eye, o.grain, o.time, o.faint ?? 1);
    gl.uniform1f(u.uMirror, o.mirror ? 1 : 0);
    o.shade(u);
    if (o.glass) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    }
    for (const c of list) {
      const m = this.models.get(c.key);
      if (!c.on || !m) continue;
      const level = this.level(c, view, o.tall);
      const M = this.place(c, !!o.mirror);
      const sq = c.squash;
      const s2 = c.size * c.size;
      gl.uniform4f(u.uLit, c.sun, c.open, c.lamps, c.brake);
      gl.uniform4fv(u.uGhost, c.ghost);
      gl.uniform4f(u.uSpin, 0, 0, 0, 0);
      gl.uniform1f(u.uGone, c.gone ?? 0);
      const part = (s: Size, A: Float32Array, ix: number, iy: number, iz: number) => {
        const [from, n] = o.glass ? [s.count - s.glass, s.glass] : [0, s.count - s.glass];
        if (!n) return;
        gl.uniform4f(u.uLo, s.lo[0], s.lo[1], s.lo[2], s.size);
        gl.uniform4fv(u.uM, A);
        gl.uniform3f(u.uInv, ix, iy, iz);
        gl.bindVertexArray(s.vao);
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
        stats.calls++;
        stats.triangles += n / 3;
      };
      part(m.sizes[Math.min(level, m.sizes.length - 1)], M, sq / s2, 1 / (s2 * sq * sq), sq / s2);
      if (o.glass) continue;
      for (const w of m.wheels) {
        const k = this.models.get(w.model);
        if (!k) continue;
        const rim = RIM[w.model] ?? [0.4, 0.4, 0.45];
        gl.uniform4f(u.uSpin, rim[0], rim[1], rim[2], c.fast);
        const size = k.sizes[Math.min(level, k.sizes.length - 1)];
        const [iw, ir] = [1 / (4 * w.w * w.w * s2), 1 / (w.r * w.r * s2)];
        for (const side of [1, -1]) part(size, this.wheel(M, w, side, c.spin / w.r, c.steer), iw, ir, ir);
      }
    }
    gl.bindVertexArray(null);
    if (o.glass) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
  }

  /** The cars in the picture of the sun (its buffer is bound). */
  cast(list: readonly CarShown[], sunView: Float32Array): void {
    const { gl } = this;
    if (!list.length) return;
    if (!this.dark) {
      const p = program(gl, CAST, NOTHING);
      this.dark = { p, u: places(gl, p) };
    }
    const u = this.dark.u;
    gl.useProgram(this.dark.p);
    gl.uniformMatrix4fv(u.uView, false, sunView);
    for (const c of list) {
      const m = this.models.get(c.key);
      if (!c.on || !m) continue;
      const M = this.place(c, false);
      const part = (s: Size, A: Float32Array) => {
        gl.uniform4f(u.uLo, s.lo[0], s.lo[1], s.lo[2], s.size);
        gl.uniform4fv(u.uM, A);
        gl.bindVertexArray(s.vao);
        gl.drawElements(gl.TRIANGLES, s.count - s.glass, gl.UNSIGNED_SHORT, 0);
      };
      part(m.sizes[Math.min(1, m.sizes.length - 1)], M);
      for (const w of m.wheels) {
        const k = this.models.get(w.model);
        if (k) for (const side of [1, -1]) part(k.sizes[k.sizes.length - 1], this.wheel(M, w, side, 0, c.steer));
      }
    }
    gl.bindVertexArray(null);
  }
}
