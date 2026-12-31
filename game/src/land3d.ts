// 4.0: a land in real 3D around a toy or a box, in the WebGL context of the toys (ToyStage in toy3d.ts).
//
// All light is worked out beforehand by tools/lands/land.py, with rays, by day and by night: ground and single things carry
// their finished colours, flowers and trees carry what they see of a sun from any side, and every copy of them how much of
// it gets through. So one small program draws everything (land, copies, sky, stars, glow), without shadow maps:
//   vertex:   place of the copy, wind, its light by day and by night;
//   fragment: fingerprints of the clay, a soft sheen of the sun, the sky mirrored at the rims, tone curve.
//             64 operations and one look into a small noise (counted by hand: FRAG below).
// Far away things keep their order without a far plane, so any camera of the toys will do.

import { COPY, FIXED, SHARED, breathe, fetchLand, unpackLand } from './land-data';
import type { LandData, LandInfo, LandLight, LandMap, PartInfo } from './land-data';
import { LandLeaves } from './land-leaves';
import { drawn } from './lens';
import type { Sunny } from './lens';
import { STUDIO, lin } from './toy3d';
import type { Look, V3 } from './toy3d';

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aDay;    // ground: colour by day; copies: colour of the clay, own light
layout(location=3) in vec4 aNight;  // ground: colour by night; copies: light of a sun from any side (4 of 5 waves)
layout(location=4) in vec4 aSee;    // ground: sun by day, by night, sky, gloss; copies: sky, high sky, floor, gloss
layout(location=5) in float aWave;  // the fifth wave
layout(location=6) in vec4 iAt;     // copies: place, size
layout(location=7) in vec4 iTurn;   // turn (halves of a circle), lean, phase
layout(location=8) in vec4 iSun;    // how much sun by day (foot, head), by night (foot, head)
layout(location=9) in vec4 iSky;    // how much sky (foot, head), haze, shade of its colour
layout(location=10) in vec4 iDay;   // light from the clay around by day, strength of the wind
layout(location=11) in vec4 iNight;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec4 uDepth;      // from this distance on the depth runs on slowly to 1
uniform int uMode;        // 0 ground, 1 copies, 2 sky, 3 glow
uniform vec4 uLo;         // lowest corner, size
uniform vec2 uBand;
uniform float uNight;
uniform float uTime;
uniform vec4 uMove;       // wind, spin, wings, drift
uniform vec4 uWind;       // where it blows to (x, z), strength, height of a gust
uniform vec4 uYaw;        // turn of sun and moon (radians), glow of lit windows by day and by night
uniform vec3 uSun[2];     // light of sun and moon / pi
uniform vec3 uTop[2];
uniform vec3 uLow[2];
uniform vec3 uFog[2];
uniform float uRough;     // size of the fingerprints
uniform vec4 uRoom;       // 4.0: a clearing: middle (x, z), radius (0: none), width of its rim
uniform vec4 uBody;       // 5.0: a toy that moves (tall 0: none): how tall, sideways bend, roll, nod
uniform vec4 uSight;      // 5.0: the toy the player steers (w 0: none): nothing may stand between it and the eye
uniform mat4 uSunView;    // 5.0: the picture that the sun (or the moon) has of the things that move
out highp vec3 vS;
out vec3 vC;
out vec3 vN;
out vec3 vE;
out vec4 vG;              // place in the noise, sheen of the sun, of the sky
out vec2 vK;              // gloss, 1 = covers what is behind it
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
void main() {
  vec3 p, n = vec3(0.0, 0.0, 1.0);
  vec4 look = vec4(0.0);
  vG = vec4(0.0);
  vK = vec2(0.0, 1.0);
  float far = 0.0;
  if (uMode == 0) {
    p = uLo.xyz + aPos.xyz * uLo.w;
    n = unoct(aNrm);
    vC = mix(aDay.rgb * aDay.rgb, aNight.rgb * aNight.rgb, uNight) * 2.0;
    vG = vec4(p.xz * 0.36 + p.y * vec2(0.21, 0.13), mix(aSee.x, aSee.y, uNight), aSee.z);
    vK.x = aSee.w;
  } else if (uMode == 1) {
    vec3 q = uLo.xyz + aPos.xyz * uLo.w;
    n = unoct(aNrm);
    float h = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), yaw = iTurn.x * 6.2831853, size = iAt.w, ph = iTurn.w * 6.2831853;
    vec3 at = iAt.xyz;
    vG.xy = uLo.w > 30.0 ? q.xz * 0.31 : vec2(q.x + 0.5 * q.z, q.y - 0.4 * q.z) * 0.33 * uRough * (uMove.w == 0.0 ? max(1.0, size * 1.6) : 1.0) + iTurn.w * 7.0; // (a race road lies flat; the clay of a big thing is not coarser)
    if (uBody.x > 0.0) { // 5.0: a toy of the island
      float k = inversesqrt(uBody.x), b = uBody.y * (0.35 - q.z), c = cos(b), s = sin(b);
      q.xz = vec2(q.x * c + (q.z - 0.35) * s, (q.z - 0.35) * c - q.x * s + 0.35);
      n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
      q = vec3(q.x * k, (q.y + 1.0) * uBody.x, q.z * k);
      n = vec3(n.x * uBody.x, n.y * k, n.z * uBody.x);
      c = cos(uBody.z), s = sin(uBody.z);
      q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
      n.xy = vec2(n.x * c - n.y * s, n.y * c + n.x * s);
      c = cos(uBody.w), s = sin(uBody.w);
      q.yz = vec2(q.y * c - q.z * s, q.z * c + q.y * s);
      n.yz = vec2(n.y * c - n.z * s, n.z * c + n.y * s);
      q.y -= 1.0;
      n = normalize(n);
    }
    if (uMove.y != 0.0) { // sails: around their own axle
      float a = uMove.y * uTime + ph, c = cos(a), s = sin(a);
      q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
      n.xy = vec2(n.x * c - n.y * s, n.y * c + n.x * s);
    }
    if (uMove.z != 0.0) { // wings
      float a = uMove.z * (0.35 + 0.65 * sin(uTime * 9.0 + ph)), s = sin(a), c = cos(a), o = smoothstep(0.02, 0.1, abs(q.x));
      q = mix(q, vec3(q.x * c, q.y, q.z + abs(q.x) * s), o);
      at += size * vec3(sin(uTime * 0.7 + ph), 0.6 * sin(uTime * 1.3 + ph), cos(uTime * 0.5 + ph));
    }
    if (uMove.w != 0.0) { // clouds go round; at the ends of their way they shrink and begin again
      float a0 = atan(at.x, -at.z), a = a0 + uMove.w * uTime, r = length(at.xz);
      if (uDepth.z < 0.5) { // 5.0: around an island they go all the way
        a = mod(a + 1.7, 3.4) - 1.7;
        size *= smoothstep(0.0, 0.16, 1.7 - abs(a));
      }
      at.xz = vec2(sin(a), -cos(a)) * r;
      at.y += size * 0.12 * sin(uTime * 0.31 + ph);
      yaw -= a - a0;
    }
    if (uRoom.z > 0.0) size *= smoothstep(uRoom.z, uRoom.z + uRoom.w, distance(at.xz, uRoom.xy)); // flowers make room for a box
    if (uDepth.z > 0.5 && uBody.x == 0.0) size *= smoothstep(1.0, 1.5, distance(at, uEye) / (0.35 + size)); // 5.0: a tree right before the eye steps aside
    if (uSight.w > 0.0 && uBody.x == 0.0) { // 5.0: a tree between the eye and the toy crouches
      vec3 way = uSight.xyz - uEye, to = at + vec3(0.0, 0.25 * size, 0.0) - uEye;
      float long_ = length(way), along = dot(to, way) / long_, off = length(to - way * (along / long_)), was = size;
      float stay = max(smoothstep(0.72 * size + 0.12, 0.72 * size + 0.62, off), smoothstep(long_ - 0.62, long_ - 0.12, along));
      size *= mix(mix(1.0, 0.22, uSight.w), 1.0, stay);
      at.y -= was - size; // it keeps its feet on the ground
    }
    float c = cos(yaw), s = sin(yaw), up = q.y + 1.0;
    q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s);
    n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
    q.xz += iTurn.yz * up;
    n.y -= dot(n.xz, iTurn.yz);
    // wind: slow waves run over the land, every copy trembles a little in its own time
    float gust = sin(dot(at.xz, uWind.xy) * 0.55 - uTime * 1.15), sway = uMove.x * uWind.z * iDay.w * up * up;
    q.xz += sway * (uWind.xy * (0.55 + 0.45 * gust) * (0.7 + 0.3 * sin(uTime * 2.3 + ph)) + 0.35 * vec2(sin(uTime * 1.7 + ph), cos(uTime * 1.9 + ph * 1.7)));
    p = at + q * size;
    // the light: a sun from the side it has in the turned thing
    vec3 alb = aDay.rgb * aDay.rgb * (0.5 + iSky.w);
    vec2 a = uYaw.xy - iTurn.x * 6.2831853;
    vec2 ca = cos(a), sa = sin(a);
    vec2 sun = uBand.x * aNight.x + uBand.y * (aNight.y * ca + aNight.z * sa + aNight.w * (ca * ca - sa * sa) + aWave * 2.0 * sa * ca);
    sun = max(sun, 0.0) * 1.25 * vec2(mix(iSun.x, iSun.y, h), mix(iSun.z, iSun.w, h));
    float sky = 1.25 * mix(iSky.x, iSky.y, h), hid = 1.0 - aSee.x;
    vec3 E0 = uSun[0] * sun.x + (uLow[0] * (aSee.x - aSee.y) + uTop[0] * aSee.y) * sky + 2.0 * iDay.rgb * iDay.rgb * hid;
    vec3 E1 = uSun[1] * sun.y + (uLow[1] * (aSee.x - aSee.y) + uTop[1] * aSee.y) * sky + 2.0 * iNight.rgb * iNight.rgb * (0.35 + 0.65 * hid);
    vec3 E = mix(E0, E1, uNight);
    E += E * alb * max(hid - aSee.z, 0.0) * 0.6; // clay lights clay
    if (uMove.w != 0.0 && uDepth.z > 0.5) E = mix(E * 0.62 + vec3(0.46, 0.49, 0.53), E * 0.26 + vec3(0.03, 0.045, 0.10), uNight); // 5.0: light goes through a cloud
    vC = alb * (E + aDay.a * mix(uYaw.z, uYaw.w, uNight));
    vC = mix(vC, mix(uFog[0], uFog[1], uNight), iSky.z);
    vG.zw = vec2(mix(sun.x, sun.y, uNight), aSee.x * sky) * (1.0 - iSky.z);
    vK.x = aSee.w;
  } else if (uMode == 2) {
    p = uEye + uLo.xyz + aPos.xyz * uLo.w;
    vC = mix(aDay.rgb, aNight.rgb, uNight);
    vN = vE = vec3(0.0, 0.0, 1.0);
    far = 1.0;
  } else { // glow: a disc that looks at the player and only adds light. iTurn: colour, when; iSun: way it wanders, twinkling, phase, 1 = a star
    float ph = iSun.z * 6.2831853, on = mix(iTurn.w == 1.0 ? 0.0 : 1.0, iTurn.w == 0.0 ? 0.0 : 1.0, uNight);
    vec3 at = iAt.xyz + (iSun.w > 0.5 ? uEye : iSun.x * vec3(sin(uTime * 0.41 + ph) + 0.5 * sin(uTime * 0.93 + ph * 3.0), 0.7 * sin(uTime * 0.57 + ph * 2.0), cos(uTime * 0.37 + ph)));
    on *= 1.0 - iSun.y * (0.5 + 0.5 * sin(uTime * (1.1 + iSun.z) + ph * 5.0));
    vec3 z = normalize(uEye - at), x = normalize(vec3(z.z, 0.0, -z.x)), y = cross(z, x);
    p = at + (x * aPos.x + y * aPos.y) * iAt.w * (0.6 + 0.4 * on);
    vC = iTurn.rgb * aPos.z * on;
    vN = vE = vec3(0.0, 0.0, 1.0);
    vK.y = 0.0;
    far = iSun.w;
  }
  if (uMode < 2) {
    vN = n;
    vE = normalize(uEye - p);
  }
  vS = (uSunView * vec4(p + n * 0.035, 1.0)).xyz * 0.5 + 0.5; // 5.0
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  if (gl_Position.w > uDepth.x) gl_Position.z = gl_Position.w - uDepth.y;
  if (far > 0.5) gl_Position.z = gl_Position.w * 0.999999;
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec3 vC;
in vec3 vN;
in vec3 vE;
in highp vec4 vG;
in vec2 vK;
in highp vec3 vS;
uniform sampler2D uGrain;
uniform highp sampler2DShadow uShade; // 5.0: who stands in the sun
uniform vec4 uCast;       // colour that the sun leaves in a shadow, strength (0: no shadows)
uniform vec3 uTo;         // to the sun or the moon
uniform vec3 uShine;      // their colour in the clay
uniform vec3 uRim;        // the sky, mirrored at the rims
uniform vec2 uMark;       // depth of the fingerprints, unrest of the colour
uniform float uFaint;
uniform float uCalm;      // 4.0.2: 1 while an egg is being solved in front of it: the land steps back a little
out vec4 o;
/** 5.0: how much of the sun gets here (1: all of it): soft edges, nothing beyond the picture of the sun. */
float sunny() {
  highp vec2 e = abs(vS.xy - 0.5);
  if (uCast.a <= 0.0 || max(e.x, e.y) > 0.497 || vS.z > 0.999) return 1.0;
  float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 r = vec2(cos(a), sin(a)) * (1.3 / 1024.0), q = vec2(-r.y, r.x);
  float s = texture(uShade, vec3(vS.xy + r, vS.z)) + texture(uShade, vec3(vS.xy - r, vS.z)) + texture(uShade, vec3(vS.xy + q * 1.9, vS.z)) + texture(uShade, vec3(vS.xy - q * 1.9, vS.z));
  return mix(s * 0.25, 1.0, smoothstep(0.42, 0.497, max(e.x, e.y)));
}
void main() {
  vec4 g = texture(uGrain, vG.xy) - 0.5;
  vec4 g2 = texture(uGrain, vG.yx * 5.3) - 0.5; // 5.0: the clay from very near
  g.xyz += g2.xyz * 0.55;
  vec3 n = normalize(vN + g.xyz * uMark.x);
  float nv = max(dot(n, vE), 0.0), f = 1.0 - nv, s = max(dot(2.0 * nv * n - vE, uTo), 0.0);
  f *= f * f;
  s *= s; s *= s; s *= s;
  float w = s * s; w *= w; // a small light on glossy things
  float lit = sunny(), sun = vG.z * lit;
  vec3 c = vC * (1.0 + (g.w + g2.w * 0.35) * uMark.y + dot(g.xyz, uTo) * uMark.x * sun);
  c *= mix(vec3(1.0), uCast.rgb, (1.0 - lit) * uCast.a * min(1.0, vG.z * 1.4));
  c += uShine * ((0.10 * s + vK.x * w) * sun) + uRim * ((0.02 + f * 0.30) * vG.w);
  // the tone curve of the toys (Khronos PBR Neutral), and a quick way to the colours of the screen
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float p = max(c.r, max(c.g, c.b));
  if (p > 0.76) {
    float q = 1.0 - 0.0576 / (p - 0.52);
    c = mix(c * (q / p), vec3(q), 1.0 - 1.0 / (0.15 * (p - q) + 1.0));
  }
  vec3 a = sqrt(max(c, 0.0)), b = sqrt(a);
  c = 0.585122 * a + 0.783140 * b - 0.368263 * sqrt(b);
  // 4.0.2: quieter colours and a little less light behind an egg that is being solved (a reviewer: « flowers,
  // windmill and sky all ask for attention »)
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.36 * uCalm) * (1.0 - 0.16 * uCalm);
  highp float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; // finer than one step of colour: no bands
  o = vec4((c + k * (1.0 / 255.0) * vK.y) * uFaint, vK.y * uFaint);
}`;

export const GRAIN = 128;
/** Clay under a magnifying glass: slope of a soft relief in x, y, z, and a slow change of the colour. It repeats. */
function grain(): Uint8Array {
  const N = GRAIN;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layer = (cells: number): Float32Array => {
    const v = Float32Array.from({ length: cells * cells }, rnd);
    const out = new Float32Array(N * N);
    const e = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const [px, py] = [(x * cells) / N, (y * cells) / N];
        const [i, j] = [Math.floor(px), Math.floor(py)];
        const [a, b] = [e(px - i), e(py - j)];
        const at = (k: number, l: number) => v[((i + k) % cells) + cells * ((j + l) % cells)];
        out[x + N * y] = (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b - 0.5;
      }
    return out;
  };
  const L = [layer(8), layer(17), layer(37), layer(64)];
  const relief = (x: number, y: number) => {
    const i = ((x + N) % N) + N * ((y + N) % N);
    return L[1][i] * 1.1 + L[2][i] * 0.8 + L[3][i] * 0.35;
  };
  const px = new Uint8Array(N * N * 4);
  const put = (v: number) => Math.max(0, Math.min(255, Math.round((v + 0.5) * 255)));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = x + N * y;
      const [a, b] = [relief(x + 1, y) - relief(x - 1, y), relief(x, y + 1) - relief(x, y - 1)];
      px.set([put(a * 0.9), put((a - b) * 0.45), put(b * 0.9), put(L[0][i] * 0.55 + L[1][i] * 0.4 + L[2][i] * 0.35)], i * 4);
    }
  return px;
}

export type Uniforms = Record<string, WebGLUniformLocation | null>;

/** A part of the land on the graphics chip. */
export interface Drawn {
  info: PartInfo;
  vao: WebGLVertexArrayObject;
  bufs: WebGLBuffer[];
  /** Indices, and how many copies. */
  count: number;
  copies: number;
  /** Places of the copies (x, y, z, size), sorted from left to right: only those in the picture are drawn. */
  at: Float32Array | null;
  copyBuf: WebGLBuffer | null;
  mode: number;
  bytes: number;
}

export const MOVES: Record<string, number[]> = { still: [0, 0, 0, 0], sway: [0.055, 0, 0, 0], tree: [0.011, 0, 0, 0], spin: [0, 0.42, 0, 0], flap: [0, 0, 0.9, 0], drift: [0, 0, 0, 0.0021], weed: [0.12, 0, 0, 0] };
const SKY_RINGS = 34;
const SKY_SIDES = 48;

export class Land3D {
  /** What was loaded last. */
  id = '';
  /** What it is made of; null until it is there. */
  info: LandInfo | null = null;
  /** Numbers for tests: triangles and calls of the last picture, bytes on the chip, longest piece of work while loading (ms). */
  readonly stats = { triangles: 0, calls: 0, bytes: 0, longest: 0, shadows: 0 };
  /** 4.0: a clearing in the flowers and the grass: middle (x, z), radius (0: none), width of its rim. */
  room: [number, number, number, number] = [0, 0, 0, 0.5];
  /** The land shines through (0 to 1), as the room of the toys does. */
  alpha = 1;
  /** 4.0.2: 0 to 1: how far the land steps back (quieter colours, a little less light) behind an egg under way. */
  calm = 0;
  /** Strength of the wind; 0 = calm. */
  wind = 1;
  /** 5.0: the map of an island, and what an island draws between the land and the glow (its sea, the toys on it). */
  map: LandMap | null = null;
  protected depth: [number, number] = [28, 0];
  /** 5.0: the toy the player steers: x, y, z, and how much what stands before it makes way (0 to 1). */
  sight: [number, number, number, number] = [0, 0, 0, 0];
  /** 5.0: right before a picture (the picture of the sun is drawn here). */
  before(_night: number): void {}
  /** Strength of the shadows of things that move (0: none), and the picture of the sun. */
  protected casting = 0;
  protected readonly sunView = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  /** The picture that the sun has (null: none), and an empty one: the question for a shadow always needs a picture of that kind. */
  protected sunPic: WebGLTexture | null = null;
  private noSun: WebGLTexture | null = null;
  protected emptySun(): WebGLTexture {
    const gl = this.gl;
    if (!this.noSun) {
      this.noSun = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, this.noSun);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    return this.noSun;
  }
  /** For every program that asks for the shadows: the picture of the sun lies on place 6. */
  protected sunFor(U: Uniforms, night: number): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.casting > 0 && this.sunPic ? this.sunPic : this.emptySun());
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(U.uShade, 6);
    gl.uniformMatrix4fv(U.uSunView, false, this.sunView);
    gl.uniform4f(U.uCast, 0.47 + 0.10 * night, 0.52 + 0.10 * night, 0.68 + 0.06 * night, this.casting);
  }
  /** 5.0: a sky with a program of its own. False: it is painted on the ball. */
  protected heaven(p: Drawn, view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): boolean {
    const { info, leaves } = this;
    if (!info || !leaves?.ready) return false;
    leaves.air(info, { view, shift, eye, time: time % 3600, night, ball: this.axes(info)[0], alpha: this.alpha }, this.noise, p.vao, p.count);
    this.stats.calls++;
    this.stats.triangles += p.count / 3;
    return true;
  }
  protected between(_view: Float32Array, _shift: [number, number], _eye: V3, _time: number, _night: number): void {}
  protected crowd(_view: Float32Array, _shift: [number, number], _eye: V3): void {}
  protected readonly gl: WebGL2RenderingContext;
  protected program: WebGLProgram | null = null;
  protected U: Uniforms = {};
  protected noise: WebGLTexture | null = null;
  protected parts: Drawn[] = [];
  private packed: ArrayBuffer | null = null;
  /** 5.0: trees, bushes and grass of real leaves. */
  protected leaves: LandLeaves | null = null;
  private turn = 0;
  private gone = false;
  private readonly undo: () => void;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const c = gl.canvas as HTMLCanvasElement;
    const lost = () => this.forget();
    const back = () => {
      if (this.packed && this.id) void this.build(this.packed, ++this.turn); // from the packed file that was kept
    };
    c.addEventListener('webglcontextlost', lost);
    c.addEventListener('webglcontextrestored', back);
    this.undo = () => {
      c.removeEventListener('webglcontextlost', lost);
      c.removeEventListener('webglcontextrestored', back);
    };
  }

  /** 5.0: it was given back for good; the chip it lives on. */
  get freed(): boolean {
    return this.gone;
  }

  get chip(): WebGL2RenderingContext {
    return this.gl;
  }

  get ready(): boolean {
    return this.parts.length > 0 && !!this.program;
  }

  /** Loads a land in small steps beside the game; false when it cannot be shown (or another one was asked for meanwhile). */
  async load(id: string): Promise<boolean> {
    if (id === this.id && this.ready) return true;
    const turn = ++this.turn;
    this.id = id;
    try {
      const packed = await fetchLand(id);
      if (turn !== this.turn) return false;
      this.packed = packed;
      return await this.build(packed, turn);
    } catch {
      if (turn === this.turn) this.id = '';
      return false;
    }
  }

  private async build(packed: ArrayBuffer, turn: number): Promise<boolean> {
    const gl = this.gl;
    const stale = () => turn !== this.turn || this.gone || gl.isContextLost();
    this.stats.longest = 0;
    const spent = (ms: number) => (this.stats.longest = Math.max(this.stats.longest, ms));
    const compiled = this.compile();
    const data = await unpackLand(packed, spent);
    if (stale() || !(await compiled) || stale()) return false;
    const old = this.parts;
    const parts: Drawn[] = [];
    let leaves: LandLeaves | null = null;
    if (data.info.sheet) { // 5.0
      const picture = await LandLeaves.pictures(data.info.sheet);
      if (stale()) return false;
      if (picture) {
        leaves = new LandLeaves(gl);
        for (const job of leaves.jobs(data, picture)) {
          const t0 = performance.now();
          job();
          spent(performance.now() - t0);
          await breathe();
          if (stale()) {
            if (!gl.isContextLost()) leaves.free();
            return false;
          }
        }
      }
    }
    for (const job of this.uploads(data)) {
      const t0 = performance.now();
      parts.push(job());
      spent(performance.now() - t0);
      await breathe();
      if (stale()) {
        parts.forEach((p) => this.drop(p));
        leaves?.free();
        return false;
      }
    }
    this.parts = parts;
    this.leaves?.free();
    this.leaves = leaves;
    this.info = data.info;
    this.map = data.map ?? null;
    this.stats.bytes = parts.reduce((s, p) => s + p.bytes, 0) + (GRAIN * GRAIN * 4 * 4) / 3 + (leaves?.bytes ?? 0);
    old.forEach((p) => this.drop(p));
    this.lights();
    return true;
  }

  private async compile(): Promise<boolean> {
    if (this.program) return true;
    const gl = this.gl;
    const slow = gl.getExtension('KHR_parallel_shader_compile');
    const p = gl.createProgram() as WebGLProgram;
    for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(kind) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    for (let i = 0; slow && i < 200 && !gl.isContextLost() && !gl.getProgramParameter(p, 0x91b1); i++) await new Promise((r) => window.setTimeout(r, 25));
    if (gl.isContextLost()) return false;
    if (this.program) return true; // somebody was quicker
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('land shader: ' + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n'));
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const u = gl.getActiveUniform(p, i);
      if (u) this.U[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name);
    }
    this.noise = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GRAIN, GRAIN, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.program = p;
    return true;
  }

  /** What goes to the chip, piece by piece. */
  protected *uploads(d: LandData): Generator<() => Drawn> {
    for (const p of d.parts) {
      if (p.lods || p.lawn || p.info.stuff) continue; // 5.0: land-leaves.ts
      if (p.info.kind === 'halos') yield () => this.halos(p.info, new Float32Array(p.copies as ArrayBuffer), 11);
      else yield () => this.mesh(p.info, p.vertices as ArrayBuffer, p.indices as Uint16Array, p.copies);
    }
    yield () => this.dome(d.info);
    if (d.info.ball) yield () => this.sunBall(d.info);
    if (d.info.stars || d.info.always) yield () => this.stars(d.info);
  }

  protected buffer(target: number, data: ArrayBuffer | ArrayBufferView<ArrayBuffer>, bufs: WebGLBuffer[]): WebGLBuffer {
    const gl = this.gl;
    const b = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    bufs.push(b);
    return b;
  }

  protected mesh(info: PartInfo, vertices: ArrayBuffer, indices: Uint16Array<ArrayBufferLike>, copies: ArrayBuffer | null): Drawn {
    const gl = this.gl;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    const bufs: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    this.buffer(gl.ARRAY_BUFFER, vertices, bufs);
    const S = copies ? SHARED : FIXED;
    const at = (i: number, n: number, type: number, off: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, true, S, off);
    };
    at(0, 4, gl.UNSIGNED_SHORT, 0);
    at(1, 2, gl.SHORT, 8);
    if (copies) {
      at(2, 4, gl.UNSIGNED_BYTE, 12);
      at(3, 4, gl.BYTE, 16);
      at(5, 1, gl.BYTE, 20);
      at(4, 4, gl.UNSIGNED_BYTE, 24);
    } else {
      at(2, 4, gl.UNSIGNED_INT_2_10_10_10_REV, 12);
      at(3, 4, gl.UNSIGNED_INT_2_10_10_10_REV, 16);
      at(4, 4, gl.UNSIGNED_BYTE, 20);
    }
    this.buffer(gl.ELEMENT_ARRAY_BUFFER, indices as Uint16Array<ArrayBuffer>, bufs);
    let copyBuf: WebGLBuffer | null = null;
    let places: Float32Array | null = null;
    if (copies) {
      copyBuf = this.buffer(gl.ARRAY_BUFFER, copies, bufs);
      this.copiesFrom(0);
      const f = new Float32Array(copies);
      const n = copies.byteLength / COPY;
      places = new Float32Array(n * 4);
      const reach = info.size * 0.75 + 0.3;
      for (let i = 0; i < n; i++) places.set([f[i * 10], f[i * 10 + 1], f[i * 10 + 2], f[i * 10 + 3] * reach], i * 4);
    }
    gl.bindVertexArray(null);
    return { info, vao, bufs, count: indices.length, copies: copies ? copies.byteLength / COPY : 0, at: places, copyBuf, mode: copies ? 1 : 0, bytes: vertices.byteLength + indices.byteLength + (copies?.byteLength ?? 0) };
  }

  /** The copies begin with number `first` (WebGL has no other way to leave some out). The buffer and the array object are bound. */
  protected copiesFrom(first: number): void {
    const gl = this.gl;
    const o = first * COPY;
    const at = (i: number, type: number, norm: boolean, off: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, type, norm, COPY, o + off);
      gl.vertexAttribDivisor(i, 1);
    };
    at(6, gl.FLOAT, false, 0);
    at(7, gl.SHORT, true, 16);
    for (let k = 0; k < 4; k++) at(8 + k, gl.UNSIGNED_BYTE, true, 24 + 4 * k);
  }

  /** Discs that only add light: glow of lamps, fireflies, stars. Per disc: place, size, colour, when, wander, twinkle, phase. */
  protected halos(info: PartInfo, list: Float32Array, wide: number, soft = false): Drawn {
    const gl = this.gl;
    const n = list.length / wide;
    const star = info.name === 'stars';
    const rings = star && !soft ? [0, 0.45, 1] : [0, 0.12, 0.28, 0.5, 0.75, 1];
    const sides = soft ? 32 : star ? 6 : 16; // 5.0: soft = the glow around a sun: far away like a star, soft like a lamp
    const v: number[] = [];
    const t: number[] = [];
    rings.forEach((r, i) => {
      for (let k = 0; k < sides; k++) v.push(r * Math.cos((k * 2 * Math.PI) / sides), r * Math.sin((k * 2 * Math.PI) / sides), star && !soft ? (i === 2 ? 0 : 1) : (1 - r) ** 2.6, 0);
      if (i) for (let k = 0; k < sides; k++) t.push((i - 1) * sides + k, i * sides + k, i * sides + ((k + 1) % sides), (i - 1) * sides + k, i * sides + ((k + 1) % sides), (i - 1) * sides + ((k + 1) % sides));
    });
    const rows = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) rows.set([...list.subarray(i * wide, i * wide + 11), star ? 1 : 0], i * 12);
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    const bufs: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    this.buffer(gl.ARRAY_BUFFER, new Float32Array(v), bufs);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    this.buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), bufs);
    this.buffer(gl.ARRAY_BUFFER, rows, bufs);
    for (let k = 0; k < 3; k++) {
      gl.enableVertexAttribArray(6 + k);
      gl.vertexAttribPointer(6 + k, 4, gl.FLOAT, false, 48, k * 16);
      gl.vertexAttribDivisor(6 + k, 1);
    }
    gl.bindVertexArray(null);
    return { info, vao, bufs, count: t.length, copies: n, at: null, copyBuf: null, mode: 3, bytes: v.length * 4 + t.length * 2 + rows.byteLength };
  }

  /** A mesh with its colours as they are: place, then colour by day and by night (floats). */
  protected painted(name: string, v: number[], t: number[], mode = 2): Drawn {
    const gl = this.gl;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    const bufs: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    const f = new Float32Array(v);
    this.buffer(gl.ARRAY_BUFFER, f, bufs);
    [0, 2, 3].forEach((i, k) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, k * 12);
    });
    this.buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), bufs);
    gl.bindVertexArray(null);
    return { info: { kind: 'static', name, v: v.length / 9, t: t.length / 3, lo: [0, 0, 0], size: 1 }, vao, bufs, count: t.length, copies: 0, at: null, copyBuf: null, mode, bytes: f.byteLength + t.length * 2 };
  }

  /** Direction of the sun and the moon in the picture, and two directions across it. */
  protected axes(info: LandInfo): [V3, V3, V3] {
    const [a, h] = info.body.map((v) => (v * Math.PI) / 180);
    const z: V3 = [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)];
    const x: V3 = [Math.cos(a), 0, Math.sin(a)];
    return [z, x, [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]]];
  }

  /** The sky: rings around the sun, close together near it, so that its glow is round and soft. */
  protected dome(info: LandInfo): Drawn {
    const [z, x, y] = this.axes(info);
    const v: number[] = [];
    const t: number[] = [];
    const color = (l: LandLight, d: V3, c: number): number[] => {
      const s = l.sky;
      let i = 1;
      while (i < s.length - 1 && d[1] > s[i][0]) i++;
      const k = Math.max(0, Math.min(1, (d[1] - s[i - 1][0]) / (s[i][0] - s[i - 1][0])));
      return [1, 2, 3].map((e) => s[i - 1][e] + (s[i][e] - s[i - 1][e]) * k + l.glow.reduce((q, g) => q + g[e - 1] * g[4] * Math.max(c, 0) ** g[3], 0));
    };
    for (let i = 0; i <= SKY_RINGS; i++) {
      const w = (i / SKY_RINGS) ** 1.7 * 2.3;
      for (let k = 0; k < SKY_SIDES; k++) {
        const q = (k * 2 * Math.PI) / SKY_SIDES;
        const [a, b, c] = [Math.sin(w) * Math.cos(q), Math.sin(w) * Math.sin(q), Math.cos(w)];
        const d = [0, 1, 2].map((e) => x[e] * a + y[e] * b + z[e] * c) as V3;
        v.push(d[0] * 30, d[1] * 30, d[2] * 30, ...color(info.day, d, c), ...color(info.night, d, c));
        if (!i) continue;
        const k1 = (k + 1) % SKY_SIDES;
        t.push((i - 1) * SKY_SIDES + k, i * SKY_SIDES + k, i * SKY_SIDES + k1, (i - 1) * SKY_SIDES + k, i * SKY_SIDES + k1, (i - 1) * SKY_SIDES + k1);
      }
    }
    return this.painted('sky', v, t);
  }

  /** The sun, which is the moon by night: a ball of clay with a light of its own. */
  protected sunBall(info: LandInfo, power = info.sheet ? 2.6 : 1): Drawn {
    const [z, x, y] = this.axes(info);
    const B = info.ball as NonNullable<LandInfo['ball']>;
    const r = Math.tan((B.size * Math.PI) / 180) * 30;
    const [day, dark] = [lin(B.day), lin(B.night)];
    const v: number[] = [];
    const t: number[] = [];
    const R = 14;
    const S = 48;
    const holes = [[-0.35, 0.3, 0.25], [0.3, -0.1, 0.3], [-0.22, -0.45, 0.17], [0.36, 0.48, 0.13]];
    for (let i = 0; i <= R; i++)
      for (let k = 0; k < S; k++) {
        const w = Math.sin(((i / R) * Math.PI) / 2);
        const q = (k * 2 * Math.PI) / S;
        const [a, b] = [w * Math.cos(q), w * Math.sin(q)];
        const c = Math.sqrt(Math.max(0, 1 - w * w));
        const lit = 1.02 + 0.1 * c + 0.1 * (0.5 * b - 0.6 * a);
        let spot = 1;
        if (B.craters) for (const [hx, hy, hr] of holes) spot -= 0.17 * Math.max(0, Math.min(1, (hr - Math.hypot(a - hx, b - hy)) / 0.08 + 0.5));
        v.push(...[0, 1, 2].map((e) => z[e] * 30 + (x[e] * a + y[e] * b) * r), ...day.map((e) => e * lit * power), ...dark.map((e, j) => e * lit * (spot + (j - 2) * 0.12 * (1 - spot))));
        if (!i) continue;
        const k1 = (k + 1) % S;
        t.push((i - 1) * S + k, i * S + k, i * S + k1, (i - 1) * S + k, i * S + k1, (i - 1) * S + k1);
      }
    return this.painted('ball', v, t);
  }

  private stars(info: LandInfo): Drawn {
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rows: number[] = [];
    const [z] = this.axes(info);
    const far = Math.cos(((info.ball?.size ?? 0) * 1.9 * Math.PI) / 180);
    const n = Math.max(info.stars ?? 0, info.always ?? 0);
    for (let i = 0; rows.length < n * 11 && i < n * 4; i++) {
      const [a, h] = [(rnd() - 0.5) * (info.round ? 2 * Math.PI : 3), 0.06 + rnd() * 0.75];
      const d: V3 = [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)];
      if (d[0] * z[0] + d[1] * z[1] + d[2] * z[2] > far) continue;
      const big = rnd() ** 3;
      const k = (0.35 + 0.65 * big) * Math.min(1, h * 4);
      rows.push(d[0] * 30, d[1] * 30, d[2] * 30, 0.035 + 0.055 * big, k, k * 0.95, k * 0.82, rows.length / 11 < (info.always ?? 0) ? 2 : 1, 0, 0.55, rnd());
    }
    return this.halos({ kind: 'halos', name: 'stars', v: 0, t: 0, lo: [], size: 1 }, new Float32Array(rows), 11);
  }

  /** The light of this land for the shader. */
  private lights(): void {
    const gl = this.gl;
    const { U, info } = this;
    if (!info || !this.program) return;
    const both = (f: (l: LandLight) => number[]) => new Float32Array([...f(info.day), ...f(info.night)]);
    gl.useProgram(this.program);
    gl.uniform3fv(U.uSun, both((l) => l.sun));
    gl.uniform3fv(U.uTop, both((l) => l.top));
    gl.uniform3fv(U.uLow, both((l) => l.low));
    gl.uniform3fv(U.uFog, both((l) => l.fog));
    gl.uniform4f(U.uYaw, (info.day.yaw * Math.PI) / 180, (info.night.yaw * Math.PI) / 180, info.day.shine, info.night.shine);
  }

  /** Which copies are in the picture: first and one after the last. */
  private seen(at: Float32Array, V: Float32Array, shift: [number, number]): [number, number] {
    let a = -1;
    let b = 0;
    const n = at.length / 4;
    // how wide a ball is in the picture, per unit of size
    const k = Math.hypot(V[0], V[4], V[8]);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const x = at[j];
      const y = at[j + 1];
      const z = at[j + 2];
      const w = V[3] * x + V[7] * y + V[11] * z + V[15];
      const r = at[j + 3];
      if (w < -r) continue;
      const c = V[0] * x + V[4] * y + V[8] * z + V[12] + shift[0] * w;
      if (Math.abs(c) > w + r * (k + 1)) continue;
      if (a < 0) a = i;
      b = i + 1;
    }
    return a < 0 ? [0, 0] : [a, b];
  }

  /** 5.0: for the lens: where sun or moon stand in the picture, and how much of their rays one sees from here. */
  private shafts(info: LandInfo, v: Float32Array, shift: readonly number[], eye: V3, night: number): Sunny | null {
    const p = this.axes(info)[0].map((c, i) => eye[i] + c * 400);
    const at = (r: number) => v[r] * p[0] + v[4 + r] * p[1] + v[8 + r] * p[2] + v[12 + r];
    const w = at(3);
    if (w <= 1) return null;
    const [x, y] = [(at(0) / w + shift[0]) * 0.5 + 0.5, (at(1) / w + shift[1]) * 0.5 + 0.5];
    const k = Math.max(0, 1 - Math.max(0, Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5) / 0.45); // it fades when the sun is well outside of the picture
    const mix = (a: number, b: number) => a + (b - a) * night;
    return { at: [x, y], strong: mix(0.42, 0.26) * k * k * (1 - 0.6 * this.calm), colour: [mix(1, 0.52), mix(0.88, 0.7), mix(0.62, 1)] };
  }

  /**
   * Draws the land behind what is there already (toys first: then the land under them costs nothing). `view`: projection x view of the
   * toys, column by column; `shift`: as in ToyStage; `time` in seconds; `night` 0 to 1. Leaves depth test on, blending and culling off.
   */
  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void {
    const { gl, U, info } = this;
    const S = this.stats;
    S.triangles = S.calls = 0;
    if (!this.ready || !info || !this.program) return;
    const l = (a: readonly number[], b: readonly number[]): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * night) as V3;
    if (this.leaves?.ready && this.alpha >= 1) drawn.sun = this.shafts(info, view, shift, eye, night); // 5.0
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(U.uGrain, 0);
    gl.uniformMatrix4fv(U.uView, false, view);
    gl.uniform2fv(U.uShift, shift);
    gl.uniform3fv(U.uEye, eye);
    // depth = A x distance + B (over the distance): beyond D it goes on so that it reaches 1 only at the end of the world
    const w2 = view[3] ** 2 + view[7] ** 2 + view[11] ** 2;
    const A = (view[2] * view[3] + view[6] * view[7] + view[10] * view[11]) / w2;
    const B = view[14] - A * view[15];
    const D = 28;
    gl.uniform4f(U.uDepth, D, D * (1 - A - B / D), info.round ?? 0, 0);
    this.depth = [D, D * (1 - A - B / D)]; // 5.0
    gl.uniform1f(U.uTime, time % 3600);
    gl.uniform1f(U.uNight, night);
    gl.uniform4f(U.uWind, 0.83, 0.55, this.wind * info.sway, 0);
    const to = l(info.day.dir, info.night.dir);
    const len = Math.hypot(...to) || 1;
    gl.uniform3fv(U.uTo, to.map((v) => v / len));
    gl.uniform3fv(U.uShine, l(info.day.sun, info.night.sun));
    gl.uniform3fv(U.uRim, l(info.day.low, info.night.low));
    gl.uniform1f(U.uFaint, this.alpha);
    gl.uniform1f(U.uCalm, this.calm);
    gl.uniform4fv(U.uRoom, this.room);
    gl.uniform4f(U.uBody, 0, 0, 0, 0); // 5.0
    gl.uniform4fv(U.uSight, this.sight);
    this.sunFor(U, night);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    const pass = (p: Drawn, first = 0, n = p.copies) => {
      if (p.mode === 1 && n <= 0) return;
      gl.bindVertexArray(p.vao);
      if (p.mode < 2) {
        const i = p.info;
        gl.uniform4f(U.uLo, i.lo[0], i.lo[1], i.lo[2], p.mode ? (i.size * 65535) / 65520 : i.bits === 16 ? i.size : (i.size * 65535) / 65532);
      }
      if (p.mode === 2) { // 5.0: by day the sun is a small disc in its glow, by night the moon is large
        const k = p.info.name === 'ball' && info.sheet && !info.round ? 0.45 + 0.55 * night : 1;
        const z = k < 1 ? this.axes(info)[0] : [0, 0, 0];
        gl.uniform4f(U.uLo, z[0] * 30 * (1 - k), z[1] * 30 * (1 - k), z[2] * 30 * (1 - k), k);
      }
      if (p.mode === 1) {
        gl.uniform2fv(U.uBand, p.info.band ?? [1, 1]);
        gl.uniform4fv(U.uMove, MOVES[p.info.move ?? 'still']);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.copyBuf);
        this.copiesFrom(first);
      }
      gl.uniform1i(U.uMode, p.mode);
      if (p.copies) gl.drawElementsInstanced(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0, n);
      else gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
      S.calls++;
      S.triangles += (p.count / 3) * (p.copies ? n : 1);
    };
    gl.uniform2f(U.uMark, 0.55, 0.16);
    gl.uniform1f(U.uRough, 1);
    for (const p of this.parts) if (p.mode === 1) pass(p, ...((a, b) => [a, b - a] as const)(...(p.info.move === 'drift' ? ([0, p.copies] as [number, number]) : this.seen(p.at as Float32Array, view, shift))));
    if (info.round) { // 5.0: the toys of the island, with the same light
      gl.uniform1i(U.uMode, 1);
      gl.uniform4f(U.uMove, 0, 0, 0, 0);
      this.crowd(view, shift, eye);
    }
    for (const p of this.parts) if (p.mode === 0) pass(p);
    if (this.leaves?.ready) { // 5.0
      const to_ = l(info.day.dir, info.night.dir);
      this.leaves.draw(info, { view, shift, eye, time: time % 3600, night, depth: [this.depth[0], this.depth[1], info.round ?? 0], room: this.room, sight: this.sight, to: to_.map((v) => v / len) as V3, shine: l(info.day.sun, info.night.sun), wind: this.wind * info.sway, alpha: this.alpha, calm: this.calm, rim: l(info.day.low, info.night.low), cast: (u) => this.sunFor(u, night) }, this.noise);
      S.calls += this.leaves.calls;
      S.triangles += this.leaves.triangles;
      gl.useProgram(this.program);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.disable(gl.BLEND);
    }
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const p of this.parts)
      if (p.mode === 2 && p.info.name === 'sky') {
        if (this.heaven(p, view, shift, eye, time, night)) gl.useProgram(this.program); // 5.0
        else pass(p);
      }
    for (const p of this.parts) if (p.mode === 3 && p.info.name === 'stars') pass(p);
    for (const p of this.parts) if (p.mode === 2 && p.info.name !== 'sky') pass(p);
    if (this.leaves?.ready) { // 5.0: clouds, in front of the sun
      S.calls += this.leaves.clouds(info, { view, shift, eye, time: time % 3600, night, ball: this.axes(info)[0], alpha: this.alpha * (1 - 0.3 * this.calm) });
      gl.useProgram(this.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
    }
    if (info.round) { // 5.0
      gl.bindVertexArray(null);
      this.between(view, shift, eye, time, night);
      gl.useProgram(this.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    }
    for (const p of this.parts) if (p.mode === 3 && p.info.name !== 'stars') pass(p);
    gl.disable(gl.BLEND);
    if (this.leaves?.ready && this.alpha >= 1) { // 5.0: leaves cover only a part of their pixels; the land fills the whole picture, nothing shines through it
      gl.colorMask(false, false, false, true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.clearColor(0, 0, 0, 0);
      gl.colorMask(true, true, true, true);
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  /** The light of this land for the toys (ToyStage.setLook): the lamps of the studio, tinted and as strong as sun or moon, its sky and its ground. */
  look(night: number): Look {
    const i = this.info;
    if (!i) return STUDIO;
    const l = (f: (x: LandLight) => readonly number[]): V3 => [0, 1, 2].map((k) => f(i.day)[k] + (f(i.night)[k] - f(i.day)[k]) * night) as V3;
    const bright = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const tint = (c: readonly number[], k: number): V3 => {
      const b = Math.max(bright(c), 1e-4);
      return [0, 1, 2].map((e) => 1 + (Math.min(1.6, c[e] / b) - 1) * k) as V3;
    };
    const sun = l((x) => x.sun);
    const top = l((x) => x.top);
    const low = l((x) => x.low);
    const alb = l((x) => x.alb);
    const back = l((x) => x.floor);
    const k = 1 - 0.42 * night;
    // the floor of the toys gets the light of the studio: its colour is chosen so that it shines as this ground does
    const floor = back.map((v, e) => Math.min(0.85, Math.max(0.02, 0.5 * alb[e] + 0.5 * (v / 1.3)))) as V3;
    return {
      lamps: STUDIO.lamps.map((q, n) => ({ ...q, watts: q.watts * (n === 2 ? 1 + 0.15 * night : k), color: n === 1 ? tint(low, 0.8) : tint(sun, n ? 0.5 : 0.75) })),
      skyTop: top.map((v) => v * 1.0) as V3,
      skyLow: low.map((v, e) => 0.55 * v + 0.45 * back[e]) as V3,
      sky: 1,
      floor,
      wall: 60,
    };
  }

  protected drop(p: Drawn): void {
    const gl = this.gl;
    gl.deleteVertexArray(p.vao);
    p.bufs.forEach((b) => gl.deleteBuffer(b));
  }

  /** The chip was taken away: nothing of it exists any more. */
  protected forget(): void {
    this.parts = [];
    this.program = this.noise = null;
    this.sunPic = this.noSun = null; // 5.0
    this.casting = 0;
    this.U = {};
    this.stats.bytes = 0;
    this.leaves?.forget(); // 5.0
    this.leaves = null;
  }

  /** 5.0: fewer leaves for a slow phone (see toy-show.ts, measure). */
  thinner(): boolean {
    if (!this.leaves?.ready || LandLeaves.thin >= 2) return false;
    LandLeaves.thin++;
    return true;
  }

  /** Gives everything back. */
  free(): void {
    this.gone = true;
    this.turn++;
    this.undo();
    const gl = this.gl;
    this.parts.forEach((p) => this.drop(p));
    this.leaves?.free();
    if (this.noise) gl.deleteTexture(this.noise);
    if (this.noSun) gl.deleteTexture(this.noSun);
    if (this.program) gl.deleteProgram(this.program);
    this.forget();
    this.packed = this.info = null;
    this.id = '';
  }
}
