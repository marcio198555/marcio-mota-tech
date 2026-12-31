// 5.0: what makes the air of a land deep: heaps of clouds with light in them (assets/race/cloud-sheet.webp, painted by tools/lands/clouds.py),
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
  /** Colour of their shade by night, where a land has both (island, meadow of the eggs). */
  dark?: V3;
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
  h += max(uRough.y, 0.0) * (max((1.0 - t1) * (0.5 + n), (1.0 - t2) * (1.5 - n)) - 0.4) * 0.034;
  float a = smoothstep(w, -w, vA.y - h);
  if (a < 0.01) discard;
  vec3 d = normalize(vP - uEye);
  // slopes that look at the sun are lighter; woods and meadows; mist at the foot
  float side = heap(x + 0.004) - heap(x - 0.004), sunny_ = clamp(0.55 + side * 9.0 * sign(uBall.x * d.z - uBall.z * d.x) + 0.25 * (n - 0.5), 0.0, 1.0), patch_ = smoothstep(0.42, 0.62, texture(uGrain, vec2(x * 14.0, vA.y * 1.3 + uRidge.w)).w);
  vec3 c = uHill.rgb * mix(0.72, 1.16, patch_) * (uSunC * (0.18 + 0.62 * sunny_) + uAir[3] * 0.35);
  if (uRough.y < 0.0) {     // high mountains: ribs of rock that run down from the tops, snow between them
    float q = h - vA.y, k1 = x * 13.0 + q * 0.75, s0 = uRidge.w, r1 = texture(uGrain, vec2(k1, s0 + q * 0.22)).w, r2 = texture(uGrain, vec2(x * 31.0 - q * 1.5, s0 + 0.21 + q * 0.6)).w, r3 = texture(uGrain, vec2(x * 83.0, vA.y * 4.0)).w;
    float turn_ = sign(uBall.x * d.z - uBall.z * d.x), l1 = (texture(uGrain, vec2(k1 + 0.022, s0 + q * 0.22)).w - r1) * 9.0 + (texture(uGrain, vec2(x * 31.0 - q * 1.5 + 0.03, s0 + 0.21 + q * 0.6)).w - r2) * 4.0;
    float light = clamp(0.50 + l1 * turn_, 0.0, 1.0), lies = smoothstep(0.42, 0.56, vA.y * 0.42 + r1 * 0.42 + r2 * 0.22 + (r3 - 0.5) * 0.22 + light * 0.06) * -uRough.y;
    vec3 rock = mix(vec3(0.17, 0.21, 0.31), vec3(0.34, 0.37, 0.46), r2 * 0.6 + r3 * 0.4);
    c = mix(rock, vec3(0.88, 0.94, 1.0), lies) * (uSunC * (0.06 + 0.62 * light) + uAir[3] * 0.42);
  }
  float s = max(dot(d, uBall), 0.0), foot = smoothstep(0.75, 0.0, vA.y);
  // (far away everything turns to the blue of the air, only the mist at the foot is pale)
  vec3 air = mix(mix(uAir[1], uAir[2], 0.55), mix(uAir[0], uAir[1], 0.4), foot) + uSunC * (0.10 * pow(s, 4.0) + 0.12 * pow(s, 20.0));
  c = mix(c, air, clamp(uHill.a * 0.86 + 0.34 * foot * foot, 0.0, 0.97));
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

/** Where a direction lies in the picture of the sky among the stars (deep.webp, painted by tools/lands/nebula.py). */
export const DEEP = `
uniform sampler2D uDeep;
vec2 deepAt(vec3 d) { return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31830989); }
vec3 deep(vec3 d, float blur) { vec3 c = textureLod(uDeep, deepAt(d), blur).rgb; return c * c * 1.6; }
`;

/** The sky among the stars: gas and dust with light in it, finer unrest over it, stars that stay sharp however near one looks, one that falls now and then, the sign of the arrow. */
export const deepFrag = (tone: string): string => `#version 300 es
precision highp float;
in vec3 vD;
uniform sampler2D uGrain;
uniform vec3 uBall;       // to the sun
uniform vec3 uHalo;       // its light
uniform vec4 uClock;      // time, how bright gas and stars are, how many layers of stars
uniform vec3 uFrom;       // a star that falls: where from, where to, how bright it is
uniform vec3 uTo;
uniform float uFall;
out vec4 o;
${tone}
${DEEP}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a, l = b - a;
  return length(q - l * clamp(dot(q, l) / dot(l, l), 0.0, 1.0));
}
void main() {
  vec3 d = normalize(vD);
  vec2 at = deepAt(d);
  float flat_ = smoothstep(0.98, 0.90, abs(d.y));
  vec3 n = (texture(uGrain, at * vec2(38.0, 19.0)).xyw - 0.5) * flat_, n2 = (texture(uGrain, at * vec2(122.0, 61.0) + 0.37).xyw - 0.5) * flat_;
  vec3 c = textureLod(uDeep, at + n.xy * vec2(0.0016, 0.0032) + n2.xy * vec2(0.0005, 0.0010), 0.0).rgb;
  c *= c * 1.6 * uClock.y;
  float l0 = max(c.r, max(c.g, c.b));
  c *= 1.0 + (n.z * 0.40 + n2.z * 0.45) * smoothstep(0.02, 0.20, l0);
  float open_ = 1.0 - 0.80 * smoothstep(0.03, 0.22, l0);
  float s = max(dot(d, uBall), 0.0);
  for (int i = 0; i < 3; i++) {
    if (float(i) >= uClock.z) break;
    float k = i == 0 ? 31.0 : i == 1 ? 66.0 : 128.0;
    vec3 q = d * k + float(i) * 17.0, id = floor(q), f = fract(q) - 0.5;
    float h = fract(sin(dot(id, vec3(12.989, 78.233, 37.719))) * 43758.5453), u = fract(h * 97.0);
    if (h < (i == 0 ? 0.905 : i == 1 ? 0.84 : 0.70)) continue;
    // where it stands: a point of the ball itself, well inside its cell, so it is round and never cut
    vec3 m = id + 0.5 + (i == 0 ? 0.16 : 0.45) * (vec3(u, fract(h * 531.0), fract(h * 211.0)) - 0.5) - float(i) * 17.0;
    float L = length(m);
    if (abs(L - k) > 0.17) continue;
    m /= L;
    vec3 v = (d - m) * k;
    float r = length(v), tw = 0.74 + 0.26 * sin(uClock.x * (1.2 + 3.0 * u) + h * 90.0);
    vec3 hue = mix(vec3(0.66, 0.80, 1.0), vec3(1.0, 0.82, 0.58), smoothstep(0.45, 0.95, fract(h * 53.0)));
    if (i == 0) {           // the few great ones have a glow and four fine rays
      vec3 X = normalize(cross(m, vec3(0.0, 1.0, 0.02))), Y = cross(X, m);
      vec2 w = abs(vec2(dot(v, X), dot(v, Y)));
      float ray = exp(-w.x * 74.0) * exp(-w.y * 9.0) + exp(-w.y * 74.0) * exp(-w.x * 9.0);
      c += hue * tw * (0.4 + u) * (3.4 * smoothstep(0.075, 0.015, r) + 0.42 * exp(-r * 13.0) + 0.75 * ray) * smoothstep(0.36, 0.22, r) * mix(1.0, open_, 0.5);
    } else c += hue * tw * open_ * (i == 1 ? 0.35 + 1.5 * u * u : 0.28 + 0.35 * u) * smoothstep(i == 1 ? 0.11 + 0.07 * u : 0.15, 0.02, r);
  }
  // the sign of the arrow
  const vec3 C = vec3(0.560, 0.420, -0.714), X = vec3(0.787, 0.0, 0.617), Y = vec3(-0.259, 0.907, -0.331);
  float w = dot(d, C);
  if (w > 0.90) {
    vec2 p = vec2(dot(d, X), dot(d, Y)) / w * 8.5;
    vec2 P[8] = vec2[8](vec2(-1.75, 0.02), vec2(-0.55, -0.06), vec2(0.55, 0.05), vec2(1.75, 0.0), vec2(1.02, 0.80), vec2(0.36, 1.42), vec2(0.98, -0.78), vec2(0.30, -1.36));
    float line = 9.0;
    for (int i = 0; i < 3; i++) line = min(line, seg(p, P[i], P[i + 1]));
    line = min(line, min(min(seg(p, P[3], P[4]), seg(p, P[4], P[5])), min(seg(p, P[3], P[6]), seg(p, P[6], P[7]))));
    c += vec3(0.45, 0.65, 1.0) * smoothstep(0.022, 0.004, line) * 0.20;
    for (int i = 0; i < 8; i++) {
      vec2 q = p - P[i];
      float l = length(q), t = 0.85 + 0.15 * sin(uClock.x * 2.0 + float(i) * 1.7);
      c += vec3(1.0, 0.90, 0.66) * t * (smoothstep(0.075, 0.02, l) * 2.0 + 0.22 * exp(-l * 9.0) + 0.5 * smoothstep(0.018, 0.0, min(abs(q.x), abs(q.y))) * smoothstep(0.30, 0.0, l));
    }
  }
  if (uFall > 0.0) {        // bright in front, a long tail behind it
    vec3 l = uTo - uFrom, q = d - uFrom;
    float t = clamp(dot(q, l) / dot(l, l), 0.0, 1.0), r = length(q - l * t);
    c += vec3(0.80, 0.92, 1.0) * uFall * (2.2 * t * t * smoothstep(0.0032 * (0.25 + t), 0.0, r) + 0.25 * t * t * exp(-r * 130.0));
  }
  c = mix(c, vec3(4.0, 3.7, 3.2), smoothstep(0.9990, 0.9994, s));
  c += uHalo * (0.09 * pow(s, 5.0) + 0.20 * pow(s, 28.0) + 0.45 * pow(s, 190.0) + 0.9 * pow(s, 900.0));
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(c + k / 255.0, 1.0);
}`;

/** A star that falls, now and then: from where to where (directions), how bright just now (0: none). Rolled anew every few seconds. */
export function falling(time: number): { from: V3; to: V3; bright: number } {
  const every = 7.3;
  const n = Math.floor(time / every);
  const h = (k: number) => {
    const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const t = (time - n * every - 4 * h(1)) / 0.95;
  if (t < 0 || t > 1.25) return { from: [0, 1, 0], to: [0, 1, 0], bright: 0 };
  const dir = (yaw: number, up: number): V3 => [Math.cos(up) * Math.cos(yaw), Math.sin(up), Math.cos(up) * Math.sin(yaw)];
  const [yaw, up, turn, long] = [h(2) * 6.2832, 0.25 + h(3) * 0.75, (h(4) < 0.5 ? 1 : -1) * (0.35 + 0.4 * h(5)), 0.22 + 0.3 * h(6)];
  const at = (k: number) => dir(yaw + turn * k * long * 2, up - long * k);
  return { from: at(Math.max(0, t - 0.42)), to: at(Math.min(1, t)), bright: Math.min(1, t * 5) * Math.max(0, Math.min(1, (1.25 - t) * 4)) };
}

/** Three rows of lit houses at the end of the world, worked out for a direction: also for one that wet asphalt throws back. */
export const TOWN = `
uniform vec4 uTown;       // how high they stand (tangent), how many round, how much haze lies over them, which ones
uniform vec3 uTownAir;    // colour of that haze
float th(float x) { return fract(sin(x * 91.17 + uTown.w) * 43758.5453); }
vec4 town(vec3 d, float soft, float t) {
  vec4 o = vec4(0.0);
  float y = d.y / max(length(d.xz), 1e-3), a = atan(d.z, d.x) * 0.15915494 + 0.5;
  if (y > uTown.x * 1.7 || uTown.x <= 0.0) return o;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), n = floor(uTown.y * (1.0 - 0.24 * fi)), x = a * n, id = floor(x), f = x - id, h = th(id + fi * 57.0), h2 = th(id * 1.7 + fi * 31.0 + 5.0), e = min(f, 1.0 - f);
    float H = uTown.x * (i == 0 ? 0.50 + 0.95 * h * h * h : i == 1 ? 0.34 + 0.46 * h * h : 0.15 + 0.24 * h);
    float top = H * (h2 < 0.42 ? (e > 0.26 ? 1.0 : e > 0.12 ? 0.84 : 0.70) : h2 < 0.60 ? 0.80 + 0.40 * e : h2 < 0.74 ? 0.72 + 0.28 * sqrt(max(0.0, 1.0 - 4.0 * (f - 0.5) * (f - 0.5))) : 1.0) * step(0.035, e);
    float mast = step(0.80, h2) * step(abs(f - 0.5), 0.010), tip = H + uTown.x * 0.17;
    top = mix(top, tip, mast);
    float w = max(soft, fwidth(y) * 0.8), cover = smoothstep(w, -w, y - top);
    if (cover < 0.004) continue;
    vec2 c = vec2(f * (6.0 + floor(4.0 * h2)), y / uTown.x * (30.0 - 5.0 * fi)), ci = floor(c), cf = c - ci;
    float lamp_ = step(0.50, th(ci.x * 3.1 + ci.y * 17.3 + id * 7.7 + fi)), shape_ = step(0.20, cf.x) * step(cf.x, 0.80) * step(0.24, cf.y) * step(cf.y, 0.78), many = smoothstep(0.010, 0.045, soft), hue = th(id * 5.3 + fi);
    float far = uTown.z * (1.0 - 0.34 * fi);
    vec3 wall = mix(vec3(0.028, 0.026, 0.080) * (0.7 + 0.9 * h2), uTownAir, far);
    vec3 light = mix(vec3(1.0, 0.66, 0.30), hue < 0.5 ? vec3(1.0, 0.42, 0.62) : vec3(0.42, 0.78, 1.0), step(0.86, th(ci.y * 5.1 + ci.x + id)));
    wall += light * mix(lamp_ * shape_, 0.17, many) * (0.95 - 0.75 * far) * step(0.05, e) * (1.0 - mast);
    vec3 edge = hue < 0.33 ? vec3(0.10, 0.75, 1.0) : hue < 0.66 ? vec3(1.0, 0.18, 0.60) : vec3(1.0, 0.62, 0.15);
    wall += edge * (1.1 - 0.8 * far) * step(0.45, h) * smoothstep(0.0045 + w, 0.0015, abs(y - top + 0.004)) * (1.0 - mast);
    wall += vec3(1.0, 0.10, 0.08) * mast * smoothstep(0.012 + w, 0.0, tip - y) * (0.5 + 0.5 * sin(t * 2.1 + id)) * 2.0;
    o = vec4(wall * cover, cover) + o * (1.0 - cover);
  }
  return o;
}
`;

/** The houses at the end of the world, on the same ring as the hills. */
export const townFrag = (tone: string): string => `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vA;
uniform vec3 uEye;
uniform float uTime;
out vec4 o;
${tone}
${TOWN}
void main() {
  vec3 d = normalize(vP - uEye);
  vec4 c = town(d, 0.0006, uTime);
  // mist at their feet
  float foot = smoothstep(uTown.x * 0.42, 0.0, d.y);
  c.rgb = mix(c.rgb, uTownAir * c.a, 0.55 * foot);
  if (c.a < 0.004) discard;
  o = vec4(tone(c.rgb / c.a) * c.a, c.a);
}`;
