// 5.0: what makes the air of a land deep: heaps of clouds with light in them (assets/race/clouds.webp, painted by tools/lands/clouds.py),
// hills behind hills at the end of the world, and rays of the sun that stand in the haze between the trees.

import type { V3 } from './toy3d';

/** Where the clouds lie in their picture (x, y, w, h), and its size: as in tools/lands/clouds.py. */
const CELLS = [[0, 0, 1024, 448], [0, 448, 1024, 384], [1024, 0, 704, 448], [1024, 448, 704, 384], [1728, 0, 320, 224], [1728, 224, 320, 224], [1728, 448, 320, 192], [1728, 640, 320, 192]];
const SHEET = [2048, 832];
/** For foliage.ts, fuse: the picture and what it covers in one, with two smaller sizes. */
export const CLOUDS = { name: 'clouds', w: 2048, h: 832, cells: [[4, 4, 2040, 824, 1, 1]] };

/** Hills far away: how far from the middle, height of their foot, how high they rise, how rough, which ones, colour (root), how much haze lies over them, trees on them (0 to 1). */
export type Ridge = [number, number, number, number, number, number, number, number, number, number];
/** A ray of the sun: where it meets the ground (x, y, z), how long, how wide, how strong. */
export type Beam = [number, number, number, number, number, number];
export interface CloudInfo {
  /** How many there are (1 = as usual), how large, how high above the horizon (degrees). */
  many?: number;
  size?: number;
  low?: number;
  /** Colour of the light on them (times the sun), of their shade (times the sky), how much of them shows. */
  sun?: V3;
  shade?: V3;
  show?: number;
}

export const CLOUD_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aAt;      // -1 to 1 across, 0 to 1 up
layout(location=1) in vec4 iWhere;   // to the side, up (radians), half its width (tangent), height for its width
layout(location=2) in vec4 iCell;    // place in the picture: u0, v0, u1, v1 (u0 > u1: turned round)
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform float uDrift;
out vec2 vUv;
out vec3 vD;
out float vUp;
void main() {
  float a = iWhere.x + uDrift;
  vec3 d = vec3(sin(a), 0.0, cos(a)), r = vec3(d.z, 0.0, -d.x);
  vec3 p = d + vec3(0.0, tan(iWhere.y), 0.0) + r * aAt.x * iWhere.z + vec3(0.0, aAt.y * iWhere.z * 2.0 * iWhere.w, 0.0);
  vD = p;
  vUp = aAt.y;
  vUv = vec2(mix(iCell.x, iCell.z, aAt.x * 0.5 + 0.5), mix(iCell.w, iCell.y, aAt.y));
  gl_Position = uView * vec4(uEye + p * 300.0, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  gl_Position.z = gl_Position.w * 0.99999;
}`;

export const cloudFrag = (tone: string): string => `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vD;
in float vUp;
uniform sampler2D uClouds;
uniform vec3 uAir[6];
uniform vec3 uBall;
uniform vec3 uSunC;
uniform vec3 uShade;
uniform float uCloudy;    // how much of them shows
out vec4 o;
${tone}
void main() {
  vec4 q = texture(uClouds, vUv);
  float a = q.a;
  if (a < 0.004) discard;
  vec3 t = q.rgb, d = normalize(vD);
  t *= t;
  float s = dot(d, uBall), back = smoothstep(-0.1, 0.95, s), l = mix(t.r, t.g, back);
  vec3 c = uSunC * (l * (0.96 + 0.5 * back) + pow(max(s, 0.0), 9.0) * t.g * 0.9) + uShade * (0.16 + 0.62 * t.b);
  // what is low is far away: the haze lies over it
  float far = smoothstep(0.30, 0.02, d.y);
  c = mix(c, mix(uAir[1], uAir[2], 0.4), 0.18 + 0.52 * far);
  a *= uCloudy * smoothstep(-0.005, 0.045, d.y);
  o = vec4(tone(c) * a, a);
}`;

export const RIDGE_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aAt;      // round (0 to 1), up (0 to 1)
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uRidge;                 // how far, foot, height, seed
out highp vec3 vP;
out vec2 vA;
void main() {
  float a = aAt.x * 6.2831853;
  vP = vec3(sin(a) * uRidge.x, uRidge.y + aAt.y * uRidge.z, cos(a) * uRidge.x);
  vA = aAt;
  gl_Position = uView * vec4(vP, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

export const ridgeFrag = (tone: string): string => `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vA;
uniform sampler2D uGrain;
uniform vec4 uRidge;
uniform vec4 uHill;       // its colour, how much haze lies over it
uniform vec4 uRough;      // how rough, trees, length once round (in heights), 0
uniform vec3 uAir[6];
uniform vec3 uBall;
uniform vec3 uSunC;
uniform vec3 uEye;
out vec4 o;
${tone}
float heap(float x) {
  float s = uRidge.w;
  return texture(uGrain, vec2(x * 1.0, s)).w * 0.62 + texture(uGrain, vec2(x * 3.0, s + 0.31)).w * 0.26 + texture(uGrain, vec2(x * 9.0, s + 0.57)).w * 0.12 * uRough.x;
}
void main() {
  float x = vA.x, w = max(fwidth(vA.y), 0.0008), h0 = heap(x), h = smoothstep(0.30, 0.74, h0);
  // the tops of trees along the edge
  float k = x * uRough.z, t1 = abs(fract(k) - 0.5) * 2.0, t2 = abs(fract(k * 1.63 + 0.3) - 0.5) * 2.0, n = texture(uGrain, vec2(x * 23.0, 0.77)).w;
  h += uRough.y * (max((1.0 - t1) * (0.5 + n), (1.0 - t2) * (1.5 - n)) - 0.4) * 0.034;
  float a = smoothstep(w, -w, vA.y - h);
  if (a < 0.01) discard;
  vec3 d = normalize(vP - uEye);
  // slopes that look at the sun are lighter; woods and meadows; mist at the foot
  float side = heap(x + 0.004) - heap(x - 0.004), sunny_ = clamp(0.55 + side * 9.0 * sign(uBall.x * d.z - uBall.z * d.x) + 0.25 * (n - 0.5), 0.0, 1.0), patch_ = smoothstep(0.42, 0.62, texture(uGrain, vec2(x * 14.0, vA.y * 1.3 + uRidge.w)).w);
  vec3 c = uHill.rgb * mix(0.72, 1.16, patch_) * (uSunC * (0.18 + 0.62 * sunny_) + uAir[3] * 0.35);
  float s = max(dot(d, uBall), 0.0), foot = smoothstep(0.75, 0.0, vA.y);
  vec3 air = mix(uAir[0], uAir[1], 0.5) + uSunC * (0.10 * pow(s, 4.0) + 0.12 * pow(s, 20.0));
  c = mix(c, air, clamp(uHill.a + 0.30 * foot, 0.0, 0.97));
  o = vec4(tone(c) * a, a);
}`;

export const BEAM_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aAt;      // -1 to 1 across, 0 to 1 up
layout(location=1) in vec4 iFoot;    // where it meets the ground, how long
layout(location=2) in vec2 iHow;     // half its width, how strong
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec3 uBall;
out highp vec4 vQ;                   // across, along, how strong, which one
void main() {
  vec3 p = iFoot.xyz + uBall * iFoot.w * aAt.y, way = p - uEye;
  vec3 r = normalize(cross(uBall, way));
  float d = length(way), s = max(dot(way / d, uBall), 0.0);
  p += r * aAt.x * iHow.x * (1.0 + 0.35 * aAt.y);
  // it shows when one looks towards the sun, not when one stands in it, and not from very far
  vQ = vec4(aAt, iHow.y * (0.22 + 0.78 * s * s) * smoothstep(2.0, 9.0, d) * smoothstep(110.0, 45.0, d), fract(iFoot.x * 0.37 + iFoot.z * 0.61));
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;

export const BEAM_FRAG = `#version 300 es
precision highp float;
in highp vec4 vQ;
uniform sampler2D uGrain;
uniform vec3 uSunC;
uniform float uTime;
out vec4 o;
void main() {
  float x = vQ.x, y = vQ.y, n = texture(uGrain, vec2(x * 0.13 + vQ.w, y * 0.05 + uTime * 0.006)).w * 0.6 + texture(uGrain, vec2(x * 0.31 + vQ.w * 3.0 - uTime * 0.004, y * 0.08)).w * 0.4;
  float a = vQ.z * smoothstep(1.0, 0.25, abs(x)) * smoothstep(0.30, 0.68, n) * smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.45, y);
  o = vec4(min(uSunC * a, vec3(1.0)), 0.0);
}`;

/** The clouds of a land: always the same ones at the same places. */
export function heaps(id: string, sun: V3, info: CloudInfo): { data: Float32Array; n: number } {
  let seed = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483000, 7);
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) rnd();
  const out: number[] = [];
  const turn = Math.atan2(sun[0], sun[2]);
  const low = info.low ?? 4;
  const size = info.size ?? 1;
  const put = (cell: number, side: number, up: number, wide: number) => {
    const [x, y, w, h] = CELLS[cell];
    const half = Math.tan((wide * size * Math.PI) / 360);
    // the light in the picture comes from the left: turned round where the sun is on the right
    let d = side - turn;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    const left = d < 0;
    const [u0, u1] = [(x + 3) / SHEET[0], (x + w - 3) / SHEET[0]];
    out.push(side, (up * Math.PI) / 180, half, h / w, left ? u0 : u1, (y + 3) / SHEET[1], left ? u1 : u0, (y + h - 3) / SHEET[1]);
  };
  const many = info.many ?? 1;
  const ring = (n: number, cells: number[], up: [number, number], wide: [number, number]) => {
    const m = Math.round(n * many);
    const from = rnd() * 6.283;
    for (let i = 0; i < m; i++) put(cells[Math.floor(rnd() * cells.length)], from + ((i + 0.6 * (rnd() - 0.5)) / m) * 6.283, up[0] + (up[1] - up[0]) * rnd(), wide[0] + (wide[1] - wide[0]) * rnd());
  };
  // far ones low over the horizon, then nearer and higher ones
  ring(9, [4, 5, 6, 7, 3], [low * 0.4, low + 2], [13, 24]);
  ring(6, [1, 2, 3, 0], [low + 2, low + 9], [26, 44]);
  ring(5, [0, 1, 2], [low + 13, low + 27], [36, 62]);
  ring(4, [4, 5, 6], [low + 10, low + 34], [9, 16]);
  return { data: new Float32Array(out), n: out.length / 8 };
}
