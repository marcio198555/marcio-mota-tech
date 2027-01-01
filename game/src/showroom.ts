// 5.0: the garage in which the racing cars stand: an old workshop as a film set (tools/lands/garage.py made it and worked out its light:
// lamps, evening sun through the window, everything that is thrown back from wood and brick). Here are the stuffs of the set, the polished
// floor that mirrors it softly, the turntable with its ring of light, shafts of sun with dust in them. It takes the place of a land on the
// stage of the toys (toy3d.ts), the driver is a living toy.

import { AROUND, Fleet, TONE, carShown, toChip, unpack, unzipped } from './cars3d';
import type { Air, CarShown, Size } from './cars3d';
import { fileAround } from './car-light';
import { GRAIN } from './land3d';
import { calm } from './motion';
import { lin, places, program, viewOf } from './toy3d';
import type { Camera, Look, V3 } from './toy3d';

type Uniforms = Record<string, WebGLUniformLocation | null>;

/** Height of the turntable on which the cars stand, its radius. */
export const TABLE_Y = -0.985;
const TABLE = 2.02;
/** The room (garage.py): x, z, the floor is at -1. */
const [X0, X1, Z0, Z1] = [-6, 6, -5.2, 6.6];
/** How near the walls are for a mirror. */
const NEAR = 0.17;

const HEAD = `#version 300 es
precision highp float;
precision highp samplerCube;
`;
const SET_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;   // place, stuff
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aCol;
layout(location=3) in vec4 aExt;   // light that gets there; which way the wood grew
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uLo;
uniform float uLk;
out highp vec3 vP;
out vec3 vN;
out vec3 vC;
out vec3 vE;
out vec2 vS;                       // stuff, way of the wood
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
void main() {
  vP = uLo.xyz + aPos.xyz * uLo.w;
  vN = unoct(aNrm);
  vC = aCol.rgb * aCol.rgb;
  vE = aExt.rgb * aExt.rgb * uLk;
  vS = vec2(aPos.w * 257.0, aExt.w * 255.0);
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

/** The stuffs of the set: painted and bare wood, brick, enamel, metal, rubber, leather, cloth; lamps; the evening outside. */
const SET_FRAG = `${HEAD}
in highp vec3 vP;
in vec3 vN;
in vec3 vC;
in vec3 vE;
in vec2 vS;
uniform vec3 uEye;
uniform sampler2D uGrain;
uniform vec4 uLife;                // clock, how much the bulbs flicker, 1 = the picture for the floor, 0
uniform float uFaint;
uniform sampler2D uOut;            // the land outside, all round, from 20 degrees below the horizon to 40 above it
uniform float uThere;              // 1 = there is such a picture
out vec4 o;
${AROUND}
${TONE}
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN), alb = vC, E = vE;
  if (dot(N, V) < 0.0) N = normalize(N - 1.02 * dot(N, V) * V);
  float stuff = floor(vS.x + 0.5), way = floor(vS.y + 0.5), nv = max(dot(N, V), 0.0), f = pow(1.0 - nv, 5.0), lum = dot(E, vec3(0.3, 0.55, 0.15));
  vec3 c;
  if (stuff == 2.0) {              // lamps
    float w = 0.94 + 0.06 * uLife.y * sin(uLife.x * 1.7 + vP.x * 9.0 + vP.y * 5.0);
    c = alb * E * w * (0.55 + 0.45 * nv) + vec3(1.0, 0.93, 0.80) * lum * 0.35 * pow(nv, 5.0);
  } else if (stuff == 14.0) {      // outside: a real land of the races in the sun
    if (uThere > 0.5) {
      vec3 p = texture(uOut, vec2(atan(-V.x, -V.z) * 0.15915494 + 0.5, clamp((40.0 - asin(clamp(-V.y, -1.0, 1.0)) * 57.29578) / 60.0, 0.004, 0.996))).rgb;
      c = p * p * 1.18 + 0.03;
    } else c = alb * 1.22;
  }
  else {
    float gloss = 0.022, l = 3.6;
    vec3 tint = vec3(1.0);
    if (stuff == 11.0) {           // wood: long fibres, knots of darker years
      vec3 q = way < 0.5 ? vP.xyz : way < 1.5 ? vP.yzx : vP.zxy;
      vec4 g = texture(uGrain, vec2(q.x * 0.22, (q.y + q.z) * 3.1)), h = texture(uGrain, vec2(q.x * 0.9, (q.y + q.z) * 11.0 + 0.3)), k = texture(uGrain, vec2(q.x * 0.11 + 0.4, (q.y - q.z) * 0.6));
      float line = 0.55 * g.w + 0.45 * h.x;
      // (what the floor mirrors is calm: no fibres, or the resin would look like granite)
      alb *= mix((0.62 + 0.80 * line) * (0.82 + 0.36 * k.w), 1.0, uLife.z);
      alb = mix(alb, alb * vec3(0.62, 0.50, 0.42), 0.6 * (1.0 - uLife.z) * smoothstep(0.60, 0.78, h.w) * smoothstep(0.35, 0.7, g.x));
      N = normalize(N + (vec3(g.x, h.x, g.z) - 0.5) * 0.10);
      gloss = 0.030;
      l = 3.0;
    } else if (stuff == 12.0) {    // brick under old paint
      vec2 q = abs(N.z) > 0.5 ? vP.xy : vP.zy;
      q *= vec2(1.0 / 0.30, 1.0 / 0.105);
      q.x += 0.5 * mod(floor(q.y), 2.0);
      vec2 id = floor(q), e = abs(fract(q) - 0.5), w = fwidth(q);
      vec4 g = texture(uGrain, q * vec2(0.11, 0.041)), g2 = texture(uGrain, q * vec2(0.53, 0.19) + 0.4);
      float h = fract(sin(id.x * 12.9898 + id.y * 78.233) * 43758.5453), gap = max(smoothstep(0.5 - 0.035 - w.x, 0.5 - 0.012, e.x), smoothstep(0.5 - 0.10 - w.y, 0.5 - 0.03, e.y));
      float bare = smoothstep(0.585, 0.64, g.w * 0.72 + g2.w * 0.28 + 0.05 * h) * (1.0 - 0.6 * uLife.z);
      alb *= (0.90 + 0.16 * h) * (0.86 + 0.28 * g2.x);
      alb = mix(alb, mix(vec3(0.42, 0.135, 0.065), vec3(0.60, 0.235, 0.115), h) * (0.75 + 0.5 * g2.x), bare * (1.0 - gap));
      alb *= 1.0 - (0.34 - 0.10 * bare) * gap;
      float lip = (fract(q.y) - 0.5) * smoothstep(0.30, 0.46, e.y); // the light comes from above: upper edges bright, lower ones dark
      E *= 1.0 + 0.30 * lip * (1.0 - gap);
      gloss = 0.0;
    } else if (stuff == 1.0) {     // enamel and paint
      vec4 g = texture(uGrain, vP.xy * 1.3 + vP.z);
      alb *= 0.93 + 0.14 * g.w;
      gloss = 0.050;
      l = 0.9;
    } else if (stuff == 4.0 || stuff == 8.0 || stuff == 9.0) {
      vec4 g = texture(uGrain, vec2(dot(vP, vec3(1.0)) * 0.5, vP.y * 7.0));
      vec3 m = env(vP, reflect(-V, N), stuff == 4.0 ? 1.3 : 2.8) * (stuff == 4.0 ? 1.0 : 0.75 + 0.5 * g.x);
      c = mix(alb, vec3(1.0), 0.5 * f) * mix(m, E, 0.30) * clamp(0.25 + lum * 1.1, 0.0, 1.15) + alb * E * 0.12;
      gloss = -1.0;
    } else if (stuff == 6.0) { alb *= 0.8 + 0.4 * texture(uGrain, vP.xz * 2.0 + vP.y * 3.0).w; gloss = 0.012; l = 4.0; }
    else if (stuff == 7.0) { N = normalize(N + (texture(uGrain, (vP.xy + vP.z) * 2.6).xyz - 0.5) * 0.25); gloss = 0.040; l = 3.0; }
    else if (stuff == 10.0) { alb *= 0.86 + 0.28 * texture(uGrain, (vP.xy + vP.zx) * 5.0).x; tint += (1.0 - nv) * 0.5; gloss = 0.0; }
    if (gloss >= 0.0) c = alb * E * tint + env(vP, reflect(-V, N), l) * (gloss + 0.42 * f * step(0.001, gloss)) * clamp(0.2 + lum * 1.2, 0.0, 1.0);
  }
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(c + k / 255.0, 1.0) * uFaint;
}`;

const FLOOR_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
uniform mat4 uView;
uniform vec2 uShift;
out highp vec3 vP;
out vec3 vN;
out highp vec4 vQ;
void main() {
  vP = aPos;
  vN = aNrm;
  gl_Position = uView * vec4(aPos, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  vQ = gl_Position;
}`;

/** Concrete that was polished for years, the turntable of dark glass with its ring of light. */
const FLOOR_FRAG = `${HEAD}
in highp vec3 vP;
in vec3 vN;
in highp vec4 vQ;
uniform vec3 uEye;
uniform sampler2D uGrain;
uniform sampler2D uLight;          // light on the floor (root)
uniform sampler2D uFoot;           // light left under the car
uniform vec4 uFootAt;
uniform vec4 uCar;                 // sine and cosine of its turn, its size, 1 = it is there
uniform sampler2D uSeen;           // the picture in the floor, and how far away everything in it is
uniform highp sampler2D uDeep;
uniform highp vec4 uRange;         // nearest and furthest, as the depth needs them; 1 = there is such a picture, sharpness
uniform vec3 uRing;
uniform vec4 uKind;                // 0 floor, 1 table, 2 edge, 3 ring; turn of the table; brightest light of the picture on the floor
uniform float uFaint;
out vec4 o;
${AROUND}
${TONE}
vec3 light(vec2 p) {
  vec3 c = texture(uLight, (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)})).rgb;
  return c * c * uKind.z;
}
float arrow(vec2 p) { return min(max(abs(p.x) * 0.72 + p.y - 0.52, -p.y - 0.02), max(abs(p.x) - 0.15, max(p.y - 0.02, -p.y - 0.62))); }
void main() {
  highp vec3 way = vP - uEye;
  float d = length(way), r = length(vP.xz);
  vec3 V = -way / d, N = vec3(0.0, 1.0, 0.0), alb;
  vec4 g = texture(uGrain, vP.xz * 0.21), g2 = texture(uGrain, vP.zx * 0.83 + 0.2), g3 = texture(uGrain, vP.xz * 3.7);
  float rough = 0.5, F0 = 0.045, lamp = 0.0;
  if (uKind.x > 2.5) {
    vec3 c = tone(uRing * 3.2 + 0.25);
    o = vec4(c, 1.0) * uFaint;
    return;
  }
  if (uKind.x > 1.5) {
    N = normalize(vN);
    alb = vec3(0.10);
    F0 = 0.35;
  } else if (uKind.x < 0.5) {
    // dark resin, poured in one piece: smooth, with a breath of dust on it and a few grains
    float dust = smoothstep(0.42, 0.74, 0.6 * g.w + 0.4 * g2.w);
    highp vec2 cell = vP.xz * 150.0;
    vec2 in_ = fract(cell) - 0.5, wide = fwidth(cell);
    float grain_ = step(0.9955, fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453)) * smoothstep(0.42, 0.10, length(in_)) * smoothstep(1.6, 0.5, max(wide.x, wide.y));
    alb = vec3(0.066, 0.072, 0.084) + vec3(0.017, 0.016, 0.014) * dust + 0.10 * grain_;
    rough = 0.24 + 0.10 * dust;
    // painted long ago: a ring of warning stripes, lanes, arrows that lead out of the gate
    float wear = 0.55 + 0.45 * smoothstep(0.30, 0.52, 0.5 * g2.w + 0.3 * g3.w + 0.2 * g.x + 0.06), wr = fwidth(r), an = atan(vP.x, vP.z);
    float ring = smoothstep(wr, -wr, abs(r - 2.42) - 0.115), st = abs(fract(an * 7.0028 + r * 0.9) - 0.5) * 2.0, sw = fwidth(an * 7.0028 + r * 0.9) * 2.0;
    vec3 stripe = mix(vec3(0.86, 0.50, 0.035), vec3(0.030, 0.031, 0.036), smoothstep(0.5 - min(sw, 0.5), 0.5 + min(sw, 0.5), st));
    alb = mix(alb, stripe, ring * wear * 0.92);
    float wx = fwidth(vP.x), lane = smoothstep(wx, -wx, abs(abs(vP.x) - 2.95) - 0.045) * smoothstep(-3.0, -2.6, vP.z);
    vec2 ap = vec2(vP.x, vP.z - 4.0) * 0.85;
    lane = max(lane, smoothstep(wx, -wx, arrow(ap)));
    alb = mix(alb, vec3(0.74, 0.72, 0.66), lane * wear * 0.85 * step(2.6, r));
    N = normalize(N + vec3(g.x - 0.5, 0.0, g.z - 0.5) * 0.003);
  } else {
    // dark glass, a scale round its edge, circles as fine as on a record
    float an = atan(vP.x, vP.z) - uKind.y, k = an * 57.29578, wr = fwidth(r);
    alb = vec3(0.034, 0.038, 0.048);
    float circle = smoothstep(wr * 1.2, 0.0, abs(r - 1.30) - 0.004) + smoothstep(wr * 1.2, 0.0, abs(r - 0.62) - 0.003) + smoothstep(wr * 1.2, 0.0, abs(r - 1.90) - 0.006);
    float five = step(abs(fract(k / 15.0 + 0.5) - 0.5) * 15.0, 1.2), tick = smoothstep(wr * 1.5, 0.0, abs(fract(k / 3.0 + 0.5) - 0.5) * 3.0 * 0.0174533 * r - 0.0045) * smoothstep(wr, -wr, abs(r - 1.945) - mix(0.022, 0.040, five));
    lamp = 0.45 * tick * (0.5 + 0.8 * five) + 0.10 * circle;
    rough = 0.20;
    F0 = 0.10;
  }
  float nv = max(dot(N, V), 0.0), f = pow(1.0 - nv, 5.0), F = F0 + (0.86 - 0.35 * rough) * f;
  vec3 E = light(vP.xz), R = reflect(-V, N);
  // the car keeps light away from what is under it
  float open_ = 1.0;
  if (uCar.w > 0.5) {
    vec2 q = vec2(vP.x * uCar.y - vP.z * uCar.x, vP.z * uCar.y + vP.x * uCar.x) / uCar.z;
    open_ = texture(uFoot, (q - uFootAt.xy) * uFootAt.zw).r;
    open_ = open_ * open_ * (3.0 - 2.0 * open_) * 0.35 + open_ * 0.65;
  }
  E *= open_;
  vec3 c = alb * E, m = env(vP, R, 1.0 + 4.0 * rough) * mix(0.5, 1.0, open_);
  if (uRange.z > 0.5) {
    // the mirrored world: the further something is from the floor, the softer
    highp vec2 u = vQ.xy / vQ.w * 0.5 + 0.5 + N.xz * vec2(0.30, 0.18);
    highp float z = uRange.x / max(uRange.y - (texture(uDeep, u).r * 2.0 - 1.0), 1e-4), far = max(0.0, z - vQ.w) / z;
    float w = min(rough * far * (0.12 + 0.75 * far) * uRange.w, 0.075), a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 s = vec3(0.0);
    float n = 0.0;
    vec2 px = vec2(textureSize(uSeen, 0)), as = vec2(1.0, px.x / px.y);
    float lod = max(0.0, log2(w * px.x * 0.55));
    for (int i = 0; i < 12; i++) {
      float q = sqrt((float(i) + 0.5) / 12.0);
      a += 2.3999632;
      vec4 t = textureLod(uSeen, u + vec2(cos(a), sin(a) * 2.1) * q * w * as, lod);
      s += t.rgb * t.rgb * (1.0 + 0.9 * t.rgb * t.rgb);
      n += 1.0;
    }
    m = s / n;
  }
  c = c * (1.0 - F) + m * F;
  // the ring shines on the floor and into the table
  float e = abs(r - ${(TABLE + 0.01).toFixed(2)});
  c += uRing * (alb + 0.02) * (uKind.x < 0.5 ? 1.5 : 1.0) * (exp(-e * 7.0) + 0.35 * exp(-e * 2.2)) * mix(0.35, 1.0, open_) + uRing * lamp * 0.8 + vec3(0.5) * lamp * E;
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(c + k / 255.0, 1.0) * uFaint;
}`;

/** Shafts of evening sun from the window, with dust in them. */
const BEAM_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;   // place, 0 to 1 along the way
layout(location=1) in vec4 aMore;  // across (-1 to 1), up (-1 to 1), a number of its own, 1 = a grain of dust
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uLife;
uniform vec3 uRight;
uniform vec3 uUp;
out vec4 vM;
out float vA;
void main() {
  vec3 p = aPos.xyz;
  vA = aPos.w;
  if (aMore.w > 0.5) {
    float t = uLife.x * 0.05 * (0.6 + aMore.z), k = aMore.z * 6.2831853;
    p += vec3(sin(t * 3.1 + k * 7.0), sin(t * 2.3 + k * 5.0) - 0.15 * sin(t * 7.0 + k), cos(t * 2.7 + k * 3.0)) * 0.22;
    vA = 0.5 + 0.5 * sin(uLife.x * (0.7 + aMore.z) + k * 9.0);
    p += (uRight * aMore.x + uUp * aMore.y) * (0.007 + 0.010 * fract(aMore.z * 7.0));
  }
  vM = aMore;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const BEAM_FRAG = `#version 300 es
precision mediump float;
in vec4 vM;
in float vA;
uniform sampler2D uGrain;
uniform highp vec4 uLife;
uniform float uFaint;
out vec4 o;
void main() {
  float a;
  if (vM.w > 0.5) a = smoothstep(1.0, 0.1, length(vM.xy)) * vA * 0.55;
  else {
    float n = texture(uGrain, vec2(vA * 0.35 + uLife.x * 0.006, vM.x * 0.12 + vM.z)).w * 0.6 + texture(uGrain, vec2(vA * 0.9 - uLife.x * 0.011, vM.x * 0.3 + vM.z * 3.0)).w * 0.4;
    a = smoothstep(1.0, 0.35, abs(vM.x)) * smoothstep(0.0, 0.06, vA) * smoothstep(1.0, 0.25, vA) * (0.35 + 0.9 * n) * 0.105;
  }
  o = vec4(vec3(1.0, 0.76, 0.46) * a * uFaint, 0.0);
}`;

/** The light in the garage. */
export const GARAGE: Air = {
  sunTo: [-0.30, 0.58, 0.757],
  sun: [0.50, 0.44, 0.36],
  sky: [lin('#FFF1D6'), lin('#7E92D6'), lin('#46589E')],
  ground: lin('#6E7686'),
  cloud: lin('#2E5BE6'),
  top: [0.98, 0.98, 1.02],
  low: [0.50, 0.52, 0.62],
  room: [1, 3.7, 6.5],
};

/** The same light for the toys that sit in the cars. */
export const GARAGE_LOOK: Look = {
  lamps: [
    { at: [-3.0, 4.2, 4.2], side: 3.4, watts: 380, color: lin('#FFF3E2') },
    { at: [3.4, 2.0, 4.8], side: 3.5, watts: 250, color: lin('#FFE3C0') }, // from the front: no face lies in the shade
    { at: [-2.8, 3.0, -3.6], side: 2.4, watts: 330, color: lin('#FFD9A8') },
  ],
  skyTop: lin('#F4F2F0'),
  skyLow: lin('#C9B294'),
  sky: 0.72,
  floor: lin('#6E6E78'),
  wall: 12,
};

interface Shape {
  vao: WebGLVertexArrayObject;
  buf: WebGLBuffer;
  n: number;
}
interface Piece extends Size {
  few: WebGLBuffer;
  fewN: number;
  hi: number[];
  cell: number;
}
type Prog = { p: WebGLProgram; u: Uniforms };
interface Files {
  set: ReturnType<typeof unpack>;
  sky: Uint8Array;
  /** The land outside, all round. */
  out: HTMLImageElement | null;
}

/** What the camera sees of a box: false = nothing. */
function sees(v: Float32Array, shift: readonly number[], lo: number[], hi: number[]): boolean {
  const row = (r: number, k: number) => v[k * 4 + r];
  for (let i = 0; i < 5; i++) {
    let s = 0;
    for (let k = 0; k < 4; k++) {
      const w = row(3, k);
      const q = i < 2 ? row(0, k) + shift[0] * w : row(1, k) + shift[1] * w;
      const c = i === 4 ? w : i % 2 ? w - q : w + q;
      s += k === 3 ? c : c * (c > 0 ? hi[k] : lo[k]);
    }
    if (s < 0) return false;
  }
  return true;
}

export class Showroom {
  /** As a land has them (toy3d.ts). */
  alpha = 1;
  id = 'garage';
  readonly fleet: Fleet;
  /** Everything that stands here; the first one is the car on the table. */
  cars: CarShown[] = [];
  /** Turn of the table (radians), colour of its ring. */
  turn = 0;
  ring: V3 = lin('#3FC8FF');
  /** Height of the picture in pixels. */
  tall = 800;
  /** The camera of the next picture: without it nothing is mirrored in the floor. */
  camera: Camera | null = null;
  shift: [number, number] = [0, 0];
  /** 2: everything; 1: the floor mirrors only the car, fewer triangles; 0: a slow phone. */
  rich = 2;
  readonly stats = { triangles: 0, calls: 0 };
  private static files: Promise<Files> | null = null;
  private got: Files | null = null;
  private readonly progs: Record<string, Prog> = {};
  private shapes: Record<string, Shape> | null = null;
  private pieces: Piece[] = [];
  private readonly tex: Record<string, WebGLTexture> = {};
  private seen: { fb: WebGLFramebuffer; tex: WebGLTexture; deep: WebGLTexture; w: number; h: number } | null = null;
  private seenNow = false;
  private bright = 6;
  private readonly undo: () => void;
  freed = false;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.fleet = new Fleet(gl);
    const c = gl.canvas as HTMLCanvasElement;
    const lost = () => this.forget();
    c.addEventListener('webglcontextlost', lost);
    this.undo = () => c.removeEventListener('webglcontextlost', lost);
  }

  get ready(): boolean {
    return !this.freed && !!this.shapes;
  }

  /** Fetches the set and its light. */
  async load(): Promise<void> {
    if (!Showroom.files) {
      const packs = new Map<string, Promise<ArrayBuffer>>();
      const view = new Image();
      view.src = 'assets/cars/garage.view.webp';
      // (without the picture of the land there are hills of clay outside)
      const seen = view.decode().then(() => view, () => null);
      const all = Promise.all([unzipped('garage', packs), unzipped('garage.sky', packs), seen]).then(([a, sky, out]) => ({ set: unpack(a), sky, out }));
      Showroom.files = all;
      all.catch(() => (Showroom.files = null));
    }
    this.got = await Showroom.files;
  }

  /** Everything goes to the chip. False: this chip cannot do it. */
  build(): boolean {
    const { gl, got } = this;
    if (!got || gl.isContextLost()) return false;
    const N = GRAIN;
    // the same noise as in the lands, but softer
    const px = new Uint8Array(N * N * 4);
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const layer = (cells: number) => {
      const v = Float32Array.from({ length: cells * cells }, rnd);
      return (x: number, y: number) => {
        const [a, b] = [(x * cells) / N, (y * cells) / N];
        const [i, j] = [Math.floor(a), Math.floor(b)];
        const e = (t: number) => t * t * (3 - 2 * t);
        const [s, t] = [e(a - i), e(b - j)];
        const at = (k: number, l: number) => v[((i + k) % cells) + cells * ((j + l) % cells)];
        return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
      };
    };
    const [L1, L2, L3, L4] = [layer(8), layer(16), layer(32), layer(64)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([L3(x, y) * 255, L2(x, y) * 255, L4(x, y) * 255, (L1(x, y) * 0.5 + L2(x, y) * 0.3 + L3(x, y) * 0.2) * 255], (x + N * y) * 4);
    const tex = (name: string, w: number, h: number, data: Uint8Array, repeat: boolean) => {
      const t = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      const fine = gl.getExtension('EXT_texture_filter_anisotropic');
      if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      this.tex[name] = t;
    };
    tex('grain', N, N, px, true);
    const info = got.set.info as unknown as { parts: { few: number; cell: number; lo: number[]; hi: number[]; size: number; glass: number }[]; floor: number[]; lk: number };
    this.bright = info.lk;
    // the light on the floor: three planes, every point as the difference to the one before
    const n = info.floor[0];
    const light = new Uint8Array(n * n * 4);
    for (let k = 0, at = 0; k < 3; k++) for (let i = 0, v = 0; i < n * n; i++) {
      const z = got.set.rest[at++];
      light[i * 4 + k] = v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 255;
    }
    tex('light', n, n, light, false);
    this.pieces = got.set.sizes.map((s, i) => {
      const p = info.parts[i];
      const size = toChip(gl, s.points, s.index, p);
      const few = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, few);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, (s.few ?? s.index) as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
      return { ...size, few, fewN: (s.few ?? s.index).length, hi: p.hi, cell: p.cell };
    });
    if (got.out) {
      const t = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, got.out);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.tex.out = t;
    }
    GARAGE.around = fileAround(gl, got.sky, [0.17, 0.17, 0.18], NEAR);
    this.tex.around = GARAGE.around.tex;
    const shape = (v: number[], parts: [number, number][]): Shape => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      const buf = gl.createBuffer() as WebGLBuffer;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const wide = parts.reduce((s, p) => s + p[0], 0);
      parts.forEach(([k, o], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, k, gl.FLOAT, false, wide * 4, o * 4);
      });
      gl.bindVertexArray(null);
      return { vao, buf, n: v.length / wide };
    };
    const solid: [number, number][] = [[3, 0], [3, 3]];
    /** Rings around the upright axis: radius, height, direction (out, up). */
    const turned = (rows: [number, number, number, number][], sides: number): number[] => {
      const out: number[] = [];
      const p = (i: number, k: number) => {
        const [r, y, no, nu] = rows[i];
        const a = (k * 2 * Math.PI) / sides;
        return [r * Math.sin(a), y, r * Math.cos(a), no * Math.sin(a), nu, no * Math.cos(a)];
      };
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) out.push(...p(i, k), ...p(i + 1, k), ...p(i + 1, k + 1), ...p(i, k), ...p(i + 1, k + 1), ...p(i, k + 1));
      return out;
    };
    const plane = (x0: number, z0: number, x1: number, z1: number, y: number, m: number): number[] => {
      const out: number[] = [];
      const at = (i: number, j: number) => [x0 + ((x1 - x0) * i) / m, y, z0 + ((z1 - z0) * j) / m, 0, 1, 0];
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) out.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
      return out;
    };
    // shafts of sun: from each row of panes along the way of the light; grains of dust in them
    const way: V3 = [0.4, -0.47, 0.8];
    const beams: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[]) => beams.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 7; i++) {
      const x = -4.15 + 0.36 * i;
      const [y0, y1] = [0.0 + 0.2 * (i % 3), 1.66];
      const L = 4.4;
      quad([x, y0, Z0, 0, -1, 0, i * 0.37, 0], [x, y1, Z0, 0, 1, 0, i * 0.37, 0], [x + way[0] * L, y1 + way[1] * L, Z0 + way[2] * L, 1, 1, 0, i * 0.37, 0], [x + way[0] * L, y0 + way[1] * L, Z0 + way[2] * L, 1, -1, 0, i * 0.37, 0]);
    }
    for (let i = 0; i < 90; i++) {
      const t = 0.3 + 3.4 * rnd();
      const c = [-4.2 + 2.3 * rnd() + way[0] * t, 0.2 + 1.4 * rnd() + way[1] * t, Z0 + way[2] * t];
      const k = rnd();
      const at = (x: number, y: number) => [...c, 0, x, y, k, 1];
      quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
    }
    this.shapes = {
      floor: shape(plane(X0, Z0, X1, Z1, -1, 12), solid),
      table: shape(turned([[0, TABLE_Y, 0, 1], [TABLE * 0.5, TABLE_Y, 0, 1], [TABLE - 0.018, TABLE_Y, 0, 1]], 96), solid),
      edge: shape(turned([[TABLE - 0.018, TABLE_Y, 0.2, 1], [TABLE - 0.006, TABLE_Y - 0.004, 0.8, 0.6], [TABLE, TABLE_Y - 0.010, 1, 0]], 96), solid),
      ring: shape(turned([[TABLE + 0.002, TABLE_Y - 0.004, 0, 1], [TABLE + 0.022, TABLE_Y - 0.008, 0, 1], [TABLE + 0.026, -1, 1, 0]], 96), solid),
      beams: shape(beams, [[4, 0], [4, 4]]),
    };
    return true;
  }

  private prog(name: string, vert: string, frag: string): Prog {
    let q = this.progs[name];
    if (q) return q;
    const { gl } = this;
    const p = program(gl, vert, frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`garage, ${name}: ` + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    q = this.progs[name] = { p, u: places(gl, p) };
    return q;
  }

  private forget(): void {
    for (const k of Object.keys(this.tex)) delete this.tex[k];
    for (const k of Object.keys(this.progs)) delete this.progs[k];
    this.shapes = this.seen = null;
    this.pieces = [];
    GARAGE.around = null;
    this.fleet.forget();
  }

  /** A race begins: the set and its light go (the cars and the programs stay); build() brings them back. */
  rest(): void {
    const { gl } = this;
    for (const t of Object.values(this.tex)) gl.deleteTexture(t);
    for (const s of [...Object.values(this.shapes ?? {}).map((q) => ({ vao: q.vao, bufs: [q.buf] })), ...this.pieces.map((q) => ({ vao: q.vao, bufs: [...q.bufs, q.few] }))]) {
      gl.deleteVertexArray(s.vao);
      s.bufs.forEach((b) => gl.deleteBuffer(b));
    }
    for (const k of Object.keys(this.tex)) delete this.tex[k];
    this.dropSeen();
    this.shapes = null;
    this.pieces = [];
    GARAGE.around = null;
  }

  free(): void {
    if (this.freed) return;
    this.rest();
    this.freed = true;
    this.undo();
    for (const x of Object.values(this.progs)) this.gl.deleteProgram(x.p);
    this.fleet.free();
    this.forget();
    Showroom.files = null;
    this.got = null;
  }

  private dropSeen(): void {
    const { gl, seen } = this;
    if (!seen) return;
    gl.deleteFramebuffer(seen.fb);
    gl.deleteTexture(seen.tex);
    gl.deleteTexture(seen.deep);
    this.seen = null;
  }

  /** The buffer of the mirrored world. */
  private mirror(w: number, h: number): Showroom['seen'] {
    const { gl } = this;
    if (this.seen && this.seen.w === w && this.seen.h === h) return this.seen;
    this.dropSeen();
    const make = (form: number, how: number): WebGLTexture => {
      const t = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      const soft = form === gl.RGBA8;
      gl.texStorage2D(gl.TEXTURE_2D, soft ? 6 : 1, form, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, soft ? gl.LINEAR_MIPMAP_LINEAR : how], [gl.TEXTURE_MAG_FILTER, how], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const [tex, deep] = [make(gl.RGBA8, gl.LINEAR), make(gl.DEPTH_COMPONENT24, gl.NEAREST)];
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.seen = { fb, tex, deep, w, h };
    if (!ok) this.dropSeen();
    return this.seen;
  }

  private range: [number, number] = [1, 1];
  private readonly under = new Float32Array(16);

  /** The world upside down, for the floor. */
  before(_night: number): void {
    const { gl, camera: cam } = this;
    this.seenNow = false;
    if (!cam || !this.ready) return;
    const c = gl.canvas as HTMLCanvasElement;
    const k = Math.min(1, (this.rich > 1 ? 1100 : 560) / Math.max(c.width, c.height));
    const [w, h] = [Math.max(16, Math.round((c.width * k) / 2) * 2), Math.max(16, Math.round((c.height * k) / 2) * 2)];
    const seen = this.mirror(w, h);
    if (!seen) return;
    const V = this.under;
    const [near, far] = [cam.near ?? 0.5, cam.far ?? 40];
    this.range = [(2 * far * near) / (far - near), (far + near) / (far - near)];
    viewOf(cam, c.width / c.height, V);
    // p -> (x, 2 m - y, z), m = the height of the mirror
    for (let i = 0; i < 4; i++) {
      V[12 + i] += V[4 + i] * 2 * TABLE_Y;
      V[4 + i] = -V[4 + i];
    }
    const eye: V3 = [cam.eye[0], 2 * TABLE_Y - cam.eye[1], cam.eye[2]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, seen.fb);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.clearColor(0.05, 0.045, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    this.fleet.draw(this.cars.map((q, i) => (i ? q : { ...q, level: Math.max(1, q.level) })), GARAGE, V, this.shift, [1e6, 0], eye, this.o(0, 1));
    if (this.rich > 1) this.set(V, this.shift, eye, 0, true, 1, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, seen.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.seenNow = true;
  }

  private o(time: number, faint: number) {
    const { gl } = this;
    return { grain: this.tex.grain, time, tall: this.tall, faint, shade: (u: Uniforms) => {
      // no picture of the sun in here: « everything is lit » (a picture must be there all the same)
      gl.uniform4f(u.uCast, 0, 0, 0, 0);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, this.noShade());
      gl.uniform1i(u.uShade, 6);
      gl.activeTexture(gl.TEXTURE0);
    } };
  }

  private light(u: Uniforms, view: Float32Array, shift: readonly number[], eye: V3, time: number, faint: number): void {
    const { gl } = this;
    const A = GARAGE.around;
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform1f(u.uFaint, faint);
    gl.uniform4f(u.uLife, time, calm() ? 0 : 1, 0, 0);
    if (A && u.uAround) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, A.tex);
      gl.uniform1i(u.uAround, 1);
      gl.uniform4f(u.uCube, A.code, A.last, A.near, 1);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.grain);
    gl.uniform1i(u.uGrain, 0);
  }

  /** The things of the workshop. */
  private set(view: Float32Array, shift: readonly number[], eye: V3, time: number, few: boolean, faint: number, under = false): void {
    const { gl, stats } = this;
    const q = this.prog('set', SET_VERT, SET_FRAG);
    gl.useProgram(q.p);
    this.light(q.u, view, shift, eye, time, faint);
    if (under) gl.uniform4f(q.u.uLife, time, 0, 1, 0);
    gl.uniform1f(q.u.uLk, this.bright);
    gl.uniform1f(q.u.uThere, this.tex.out ? 1 : 0);
    if (this.tex.out) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.out);
      gl.uniform1i(q.u.uOut, 2);
      gl.activeTexture(gl.TEXTURE0);
    }
    for (const s of this.pieces) {
      if (!sees(view, shift, s.lo, s.hi)) continue;
      gl.uniform4f(q.u.uLo, s.lo[0], s.lo[1], s.lo[2], s.size);
      gl.bindVertexArray(s.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, few ? s.few : s.bufs[1]);
      const n = few ? s.fewN : s.count;
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
      stats.calls++;
      stats.triangles += n / 3;
    }
  }

  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, _night: number): void {
    const { gl, shapes, fleet } = this;
    if (!shapes || !this.ready) return;
    fleet.stats.calls = fleet.stats.triangles = 0;
    this.stats.calls = this.stats.triangles = 0;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    const o = this.o(time, this.alpha);
    const depth: [number, number] = [1e6, 0];
    fleet.draw(this.cars, GARAGE, view, shift, depth, eye, o);
    // the floor, the table with its ring
    const F = this.prog('floor', FLOOR_VERT, FLOOR_FRAG);
    const u = F.u;
    gl.useProgram(F.p);
    this.light(u, view, shift, eye, time, this.alpha);
    const c = this.cars[0];
    const m = c?.on ? fleet.models.get(c.key) : null;
    const bind = (unit: number, name: string, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u[name], unit);
    };
    bind(2, 'uLight', this.tex.light);
    bind(3, 'uFoot', m?.foot?.tex ?? this.tex.light);
    bind(4, 'uSeen', this.seen && this.seenNow ? this.seen.tex : this.tex.light);
    bind(5, 'uDeep', this.seen && this.seenNow ? this.seen.deep : this.tex.light);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform4fv(u.uFootAt, m?.foot?.at ?? [0, 0, 1, 1]);
    gl.uniform4f(u.uCar, c ? Math.sin(c.yaw) : 0, c ? Math.cos(c.yaw) : 1, c?.size ?? 1, m?.foot ? 1 : 0);
    gl.uniform4f(u.uRange, this.range[0], this.range[1], this.seen && this.seenNow ? 1 : 0, 1);
    gl.uniform3fv(u.uRing, this.ring);
    ['floor', 'table', 'edge', 'ring'].forEach((k, i) => {
      gl.uniform4f(u.uKind, i, this.turn, this.bright, 0);
      gl.bindVertexArray(shapes[k].vao);
      gl.drawArrays(gl.TRIANGLES, 0, shapes[k].n);
    });
    this.set(view, shift, eye, time, this.rich < 1, this.alpha);
    fleet.draw(this.cars, GARAGE, view, shift, depth, eye, { ...o, glass: true });
    // light in the air
    if (this.rich > 0) {
      const B = this.prog('beam', BEAM_VERT, BEAM_FRAG);
      gl.useProgram(B.p);
      this.light(B.u, view, shift, eye, time, this.alpha);
      gl.uniform3f(B.u.uRight, view[0], view[4], view[8]);
      gl.uniform3f(B.u.uUp, view[1], view[5], view[9]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.bindVertexArray(shapes.beams.vao);
      gl.drawArrays(gl.TRIANGLES, 0, shapes.beams.n);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
    this.stats.calls += fleet.stats.calls;
    this.stats.triangles += fleet.stats.triangles;
  }

  private empty: WebGLTexture | null = null;
  private noShade(): WebGLTexture {
    const { gl } = this;
    if (!this.empty || !gl.isTexture(this.empty)) {
      this.empty = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, this.empty);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    return this.empty;
  }
}

export { carShown };
