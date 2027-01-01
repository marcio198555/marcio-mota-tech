// 5.0: draws a circuit of the kart races (course-data.ts): ground and single things in finished light, the road with its own
// program (asphalt, planks, kerbs, lines, worked out for every pixel over the light on it), trees and flowers with one mesh for
// many, the sea, the air. Only what the camera sees is sent, far things with fewer triangles. It takes the place of a land on the
// stage of the toys (toy3d.ts); cars and what flies about come through its hooks.

import { TONE } from './cars3d';
import { PLANET_VERT, planetFrag } from './course-planets';
import { BEAM_FRAG, BEAM_VERT, CLOUDS, CLOUD_VERT, DEEP, RIDGE_VERT, TOWN, cloudFrag, deepFrag, falling, heaps, ridgeFrag, townFrag } from './course-sky';
import { TURF_REACH, Turf, fuse, halved, leafFrag, leafVert, turfFrag, turfVert } from './foliage';
import { drawn } from './lens';
import type { Sunny } from './lens';
import { calm } from './motion';
import type { Air } from './cars3d';
import type { Course, CourseInfo } from './course-data';
import { ROW, Road, spot } from './kart-road';
import { HEIGHTS, SKY_VERT, airOf, skyFrag } from './island-sky';
import { lin, places, program, viewOf } from './toy3d';
import type { Camera, Look, V3 } from './toy3d';

export type Uniforms = Record<string, WebGLUniformLocation | null>;
export interface Prog {
  p: WebGLProgram;
  u: Uniforms;
}

/** What all programs of a circuit share: the eye, the air in between, the shadows of the cars. */
export const COMMON = `
uniform vec3 uEye;
uniform vec3 uHaze;       // the air at the end of the world
uniform vec3 uHazeSun;    // ... towards the sun
uniform vec4 uFar;        // 1 / distance, how suddenly, how much at most, time
uniform vec3 uSunTo;
uniform highp sampler2DShadow uShade;
uniform vec4 uCast;       // what a shadow leaves of the light; strength
${TONE}
vec3 haze(vec3 c, highp vec3 way) {
  float d = length(way), f = uFar.z * (1.0 - exp(-pow(d * uFar.x, uFar.y))), s = max(dot(way / d, uSunTo), 0.0);
  return mix(c, uHaze + uHazeSun * (0.22 * pow(s, 5.0) + 0.25 * pow(s, 40.0)), f);
}
float sunny(highp vec3 s) {
  highp vec2 e = abs(s.xy - 0.5);
  if (uCast.a <= 0.0 || max(e.x, e.y) > 0.497 || s.z > 0.999) return 1.0;
  float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 r = vec2(cos(a), sin(a)) * (1.2 / 1024.0), q = vec2(-r.y, r.x);
  float k = texture(uShade, vec3(s.xy + r, s.z)) + texture(uShade, vec3(s.xy - r, s.z)) + texture(uShade, vec3(s.xy + q * 1.9, s.z)) + texture(uShade, vec3(s.xy - q * 1.9, s.z));
  return mix(k * 0.25, 1.0, smoothstep(0.40, 0.497, max(e.x, e.y)));
}
float dith() { return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }
`;

const HEAD = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform mat4 uSunView;
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
void put(vec3 p) {
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}
`;

const GROUND_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
uniform vec4 uLo;
out highp vec3 vP;
out highp vec3 vS;
void main() {
  vP = uLo.xyz + aPos * uLo.w;
  vS = (uSunView * vec4(vP + vec3(0.0, 0.05, 0.0), 1.0)).xyz * 0.5 + 0.5;
  put(vP);
}`;

/** Under the sea: the net of light that the waves above throw on the floor, two sheets of noise that run against each other. */
const NET = `uniform vec2 uNet;   // how bright, clock
vec2 knot(highp vec2 id, float t) {
  vec3 h = fract(vec3(id.xyx) * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  return 0.5 + 0.36 * sin(t * (0.5 + 0.4 * fract((h.zx + h.xy) * h.yz)) + 6.2831853 * fract((h.xx + h.yz) * h.zy));
}
// thin bright lines that run into each other: the borders between wandering spots, bent by slow swell; softer far away
float netlight(highp vec2 p, float d) {
  if (uNet.x <= 0.0 || d > 42.0) return 0.0;
  float t = uNet.y;
  highp vec2 q = p * 0.62 + vec2(sin(p.y * 0.83 + t * 0.6), sin(p.x * 0.71 - t * 0.5)) * 0.42 + vec2(sin(p.y * 2.1 - t * 0.9), sin(p.x * 1.9 + t * 0.8)) * 0.11;
  highp vec2 base = floor(q - 0.5);
  float a = 8.0, b = 8.0;
  for (int i = 0; i < 4; i++) {
    highp vec2 c = base + vec2(float(i & 1), float(i >> 1));
    vec2 r = c + knot(mod(c, 61.0), t) - q;
    float l = dot(r, r);
    if (l < a) { b = a; a = l; } else if (l < b) b = l;
  }
  float w = 0.075 + d * 0.006, n = 1.0 - smoothstep(0.0, w, sqrt(b) - sqrt(a));
  return n * n * uNet.x * smoothstep(42.0, 8.0, d) * min(1.0, 0.11 / w + 0.25);
}`;

const GROUND_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in highp vec3 vS;
uniform sampler2D uPic;
uniform sampler2D uMask;
uniform sampler2D uDetail;
uniform vec4 uBox;
uniform vec4 uMist;       // mist that lies in the hollows by moonlight: colour, how thick
uniform float uCrack;      // cracks with fire in them
uniform float uStrata;     // walls of rock show their layers
uniform sampler2D uShape;  // which way the ground looks (x, z), how much it stands out
uniform vec4 uRock;        // walls of grown rock: how much, moss on their ledges, 0, 1 = there is a map of the heights
uniform vec4 uMoss;
uniform float uGlint;      // snow and sugar glitter
uniform vec4 uSoil;        // bare ground from near: ripples of sand, stones, tiles, puddles
uniform vec3 uSunC;
out vec4 o;
${COMMON}
${TOWN}
vec3 layer(float id) {
  float h = fract(sin(id * 127.1) * 43758.5453);
  return h < 0.28 ? vec3(0.74, 0.60, 0.56) : h < 0.52 ? vec3(1.03, 0.92, 0.84) : h < 0.76 ? vec3(1.34, 1.26, 1.10) : vec3(1.12, 0.80, 0.64);
}
${NET}
/** The same picture on a wall from the side it shows most of. */
vec4 round_(highp vec3 p, vec3 w) { return texture(uDetail, p.zy) * w.x + texture(uDetail, p.xz) * w.y + texture(uDetail, p.xy) * w.z; }
void main() {
  highp vec2 at = (vP.xz - uBox.xy) / (uBox.zw - uBox.xy);
  highp vec3 way = vP - uEye;
  float d = length(way), near = smoothstep(46.0, 3.0, d);
  vec4 a = texture(uDetail, vP.xz * 0.23), b = texture(uDetail, vP.zx * 0.071 + 0.37, 1.5);
  // how steep it is: from the map of the heights (smooth), or from the triangles
  vec3 N;
  float hollow = 0.0;
  if (uRock.w > 0.5) {
    vec4 sh = texture(uShape, at);
    N.xz = sh.xy * 2.0 - 1.0;
    N.y = sqrt(max(0.0, 1.0 - dot(N.xz, N.xz)));
    hollow = sh.z - 0.5;
  } else {
    highp vec3 n = cross(dFdx(vP), dFdy(vP));
    N = n / max(length(n), 1e-6);
    N.y = abs(N.y);
  }
  float wall = max(uStrata > 0.0 ? smoothstep(0.90, 0.66, N.y) * uStrata : 0.0, uRock.x * smoothstep(0.86, 0.68, N.y + (b.g - 0.5) * 0.14));
  // (on a wall the picture from above is stretched: only its large colours are taken there)
  vec3 c = texture(uPic, at, wall * 3.2).rgb, m = texture(uMask, at).rgb;
  c *= c * 2.0;
  // from near: blades of grass, grains and ripples of sand
  float k = mix(a.g * 0.65 + b.g * 0.35, a.r * 0.72 + b.r * 0.28, m.g) - 0.5;
  c *= 1.0 + k * mix(0.75, 1.55, m.g) * near * (1.0 - 0.7 * wall);
  c = mix(c, c * vec3(1.06, 1.0, 0.86) + vec3(0.012, 0.010, 0.0) * m.r, m.g * near * smoothstep(0.55, 0.85, a.r));
  if (wall > 0.0 && uStrata > 1.5) {
    // a giant cake: sponge and chocolate, cream and jam between
    float y = vP.y + 0.16 * (b.g - 0.5) + 0.05 * sin((vP.x + vP.z) * 1.9 + 4.0 * b.b), t = y / 1.9, id = floor(t), f = t - id, w = max(fwidth(t), 0.004);
    vec4 s1 = texture(uDetail, vec2(vP.x + vP.z, vP.y * 1.3) * 0.37), s2 = texture(uDetail, vec2(vP.x - vP.z, vP.y * 1.2) * 1.31);
    float pore = smoothstep(0.46, 0.30, s1.b * 0.5 + s2.g * 0.5) * smoothstep(50.0, 8.0, d);
    vec3 dough = (mod(id, 2.0) < 0.5 ? vec3(0.78, 0.44, 0.15) : vec3(0.25, 0.095, 0.045)) * (0.78 + 0.44 * s1.g) * (1.0 - 0.45 * pore);
    float cream = smoothstep(0.60 - w, 0.60 + w, f) * smoothstep(0.98 + w, 0.98 - w, f), jam = smoothstep(0.73 - w, 0.73 + w, f + 0.03 * (s1.b - 0.5)) * smoothstep(0.86 + w, 0.86 - w, f - 0.03 * (s2.b - 0.5));
    vec3 q = mix(mix(dough, vec3(1.0, 0.88, 0.80), cream), vec3(0.72, 0.045, 0.11) * (0.7 + 0.6 * s2.g), jam);
    q *= 1.0 - 0.38 * smoothstep(0.10, 0.0, abs(f - 0.56)) - 0.20 * smoothstep(0.06, 0.0, f);   // the cream swells out: shade below it
    vec3 light = uSunC * m.r * max(dot(N, uSunTo), 0.0) * 0.95 + uHaze * (0.46 + 0.20 * N.y);
    c = mix(c, q * light, wall);
  } else if (wall > 0.0 && uStrata > 0.0) {
      float st = wall;
      highp float y = vP.y + 0.30 * sin(vP.x * 0.19 + vP.z * 0.13) + (b.b - 0.5) * 0.7;
      y += 0.62 * sin(y * 0.83) + 0.16 * sin(y * 2.3 + 1.0); // layers of different thickness
      highp float t = y / 1.32, id = floor(t), f = t - id;
      float hard = fract(sin(id * 91.7) * 43758.5453), fine = texture(uDetail, vec2((vP.x + vP.z) * 0.06, y * 0.42)).g - 0.5, run = texture(uDetail, vec2((vP.x - vP.z) * 0.21 + 0.1 * fine, y * 0.021)).b - 0.5;
      vec3 q = mix(layer(id), layer(id + 1.0), smoothstep(0.62, 1.0, f + 0.35 * fine));
      q *= (1.0 + 0.60 * fine) * (1.0 + 0.55 * run);                 // bands, and what rain has washed out from top to bottom
      q *= 1.0 - (0.04 + 0.40 * hard * hard) * smoothstep(0.05 + 0.16 * hard, 0.0, abs(f - 0.05)) * clamp(0.7 + 1.6 * run, 0.0, 1.0) * smoothstep(110.0, 18.0, d);
      c *= mix(vec3(1.0), q, st);
  } else if (wall > 0.0) {
    // grown rock: large blocks, layers, cracks; moss (or snow) lies on its ledges
    vec3 w = N * N;
    w *= w;
    w /= w.x + w.y + w.z;
    vec4 r1 = round_(vP * 0.085, w), r2 = round_(vP * 0.31 + 0.4, w), r3 = round_(vP * 1.13, w);
    float lay = texture(uDetail, vec2((vP.x + vP.z) * 0.027 + 0.2 * r1.g, vP.y * 0.19 + 0.5 * r1.g)).g, big = r1.g * 0.6 + r2.g * 0.4;
    float block = (0.42 + 1.16 * smoothstep(0.30, 0.70, big)) * (0.74 + 0.52 * lay) * (0.80 + 0.40 * mix(0.5, r3.b, smoothstep(40.0, 6.0, d)));
    block *= 1.0 - 0.55 * smoothstep(0.035, 0.0, abs(r1.b - 0.5)) * smoothstep(0.4, 0.6, r2.b);
    c *= mix(1.0, block * 1.08, wall);
    float ledge = smoothstep(0.42, 0.72, big * 0.55 + N.y * 0.62 + (r2.r - 0.45) * 0.55) * uRock.y;
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    c = mix(c, uMoss.rgb * l * 2.7 * (0.5 + r3.r), ledge * wall * 0.85);
  }
  c *= 1.0 + clamp(hollow * 1.6, -0.45, 0.30) * uRock.w;
  float bare = (1.0 - m.g) * (1.0 - wall);
  if (bare > 0.05 && d < 30.0) {
    float here = smoothstep(30.0, 9.0, d) * bare;
    if (uSoil.x > 0.0) {   // the wind draws lines in the sand
      highp float r = dot(vP.xz, vec2(0.83, 0.56)) * 7.6 + 9.0 * b.g + 2.6 * a.g;
      c *= 1.0 + uSoil.x * here * smoothstep(0.90, 0.98, N.y) * 0.13 * (sin(r) + 0.45 * sin(r * 2.0 + 0.9)) * (0.35 + 0.65 * m.r) * smoothstep(1.6, 0.6, fwidth(r));
    }
    if (uSoil.y > 0.0) for (int i = 0; i < 2; i++) {   // stones, each with its light and its shade
      highp vec2 g = vP.xz * (i == 0 ? 1.15 : 3.1) + float(i) * 7.3, id = floor(g);
      vec3 h = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)))) * 43758.5453);
      if (h.z > (i == 0 ? 0.13 : 0.24) * uSoil.y * (0.4 + 1.2 * b.g)) continue;
      vec2 f = fract(g) - 0.5 - (h.xy - 0.5) * 0.5;
      f = vec2(f.x * 0.8 + f.y * 0.6, f.y * 0.8 - f.x * 0.6) * vec2(1.0, 1.15 + 0.7 * h.x);
      float r = 0.08 + 0.12 * h.y, l = length(f), st = smoothstep(r, r - max(fwidth(l) * 1.5, 0.006), l), sh = smoothstep(r * 1.55, r * 0.7, length(f + uSunTo.xz * r * 0.7)) * (1.0 - st);
      vec3 n = normalize(vec3(f.x, sqrt(max(r * r - l * l, 0.0)) + 0.02, f.y));
      c *= 1.0 - 0.40 * sh * here * m.r;
      c = mix(c, mix(c, vec3(dot(c, vec3(0.34, 0.46, 0.20))), 0.45) * (0.72 + 0.5 * h.x) * (0.62 + 0.75 * max(dot(n, uSunTo), 0.0)) * (0.8 + 0.4 * a.b), st * here);
    }
  }
  if (uSoil.z > 0.0 && bare > 0.05) {   // slabs of a pavement, no two alike
    highp vec2 g = vP.xz / 1.5, id = floor(g);
    vec2 e = 0.5 - abs(fract(g) - 0.5), wg = max(fwidth(g), 1e-4);
    float soft = smoothstep(0.30, 0.06, max(wg.x, wg.y)), h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
    c *= mix(1.0, (0.84 + 0.32 * h) * (0.90 + 0.20 * a.g), soft * bare);
    c *= 1.0 - 0.55 * bare * soft * (1.0 - smoothstep(0.012, 0.012 + max(wg.x, wg.y) * 1.4, min(e.x, e.y)));
  }
  float lit = sunny(vS);
  c *= mix(vec3(1.0), uCast.rgb, (1.0 - lit) * uCast.a * smoothstep(0.02, 0.5, m.r));
  float ripple = netlight(vP.xz, d);
  if (uCrack > 0.0) c += vec3(1.5, 0.42, 0.06) * ripple * uCrack * smoothstep(0.90, 0.98, N.y) * smoothstep(0.35, 0.85, sin(vP.x * 0.31 + sin(vP.z * 0.23) * 2.0) * sin(vP.z * 0.27 - 1.3));
  else c = c * (1.0 + 0.55 * ripple) + vec3(0.04, 0.09, 0.09) * ripple;
  if (uMist.a > 0.0) {   // banks of mist, thicker low down and farther away
    highp vec2 q = vP.xz * 0.11;
    float bank = 0.5 + 0.5 * sin(q.x * 1.7 + 2.0 * sin(q.y * 1.3)) * sin(q.y * 1.9 - sin(q.x * 2.3));
    c = mix(c, uMist.rgb, uMist.a * smoothstep(3.2, 0.2, vP.y) * smoothstep(5.0, 30.0, d) * smoothstep(0.25, 0.9, bank));
  }
  if (uGlint > 0.0 && d < 34.0) { // every crystal is a small mirror that looks somewhere else
    highp vec2 g = vP.xz * 21.0, id = floor(g);
    vec3 h = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)))) * 43758.5453);
    vec2 f = fract(g) - 0.5 - (h.xy - 0.5) * 0.6;
    vec3 look = normalize(vec3(h.x - 0.5, 0.75, h.y - 0.5));
    float on = pow(max(dot(look, normalize(uSunTo - way / d)), 0.0), 60.0) * step(0.55, h.z) * smoothstep(0.10, 0.02, dot(f, f)) * smoothstep(34.0, 8.0, d) * smoothstep(0.25, 0.7, m.r) * lit;
    c += uSunC * on * uGlint * 2.2;
  }
  if (uSoil.w > 0.0 && m.b > 0.02) { // after the rain: the town stands on its head in the puddles
    vec3 V = -way / d;
    float pool = smoothstep(0.50, 0.60, b.g * 0.75 + a.g * 0.25) * bare, rough = 1.0 - pool;
    vec3 M0 = normalize(vec3(0.0, 1.0, 0.0) + vec3(V.x, 0.0, V.z) * (a.b - 0.5) * 0.35 * rough + (a.rgb - 0.5) * 0.015), R0 = reflect(-V, M0);
    R0.y = abs(R0.y);
    vec4 T0 = town(R0, mix(0.006, 0.060, rough), uFar.w);
    float f0 = pow(1.0 - clamp(dot(M0, V), 0.0, 1.0), 4.0);
    c *= 1.0 - 0.40 * pool;
    c += (T0.rgb * 1.2 + uHaze * 0.55 * (1.0 - T0.a)) * (0.05 + 0.95 * f0) * mix(0.30, 1.0, pool) * uSoil.w * bare;
  } else if (m.b > 0.02) { // wet sand mirrors the sky
    vec3 V = -way / d;
    float f = pow(1.0 - max(V.y, 0.0), 4.0);
    c = mix(c, uHaze * 1.05, m.b * (0.10 + 0.55 * f));
  }
  c = tone(haze(c, way));
  o = vec4(c + dith(), 1.0);
}`;

const ROAD_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aAt;     // s, u, half width, line of the race
layout(location=2) in vec4 aKind;   // surface, kerb (left, right), 1 = the side of the road
layout(location=3) in vec3 aUp;
out highp vec3 vP;
out highp vec3 vS;
out highp vec4 vA;
out vec4 vK;
out vec3 vN;
void main() {
  vP = aPos;
  vA = aAt;
  vK = aKind;
  vN = aUp;
  vS = (uSunView * vec4(vP + aUp * 0.04, 1.0)).xyz * 0.5 + 0.5;
  put(vP);
}`;

const ROAD_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in highp vec3 vS;
in highp vec4 vA;
in vec4 vK;
in vec3 vN;
uniform sampler2D uLight;  // unrolled: light on the road, below it the share of the sun
uniform sampler2D uDetail;
uniform highp vec4 uLap;   // length of the lap, start line, 0, 0
uniform vec3 uSunC;
uniform vec3 uPaint[4];    // asphalt dark and light, edge lines, kerb
uniform vec4 uDust;        // what the wind has blown from the land to its edges: colour, how much
out vec4 o;
${COMMON}
${NET}
${DEEP}
${TOWN}
float hash(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  highp float s = vA.x, u = vA.y, hw = vA.z;
  float e = abs(u) - hw, w = max(fwidth(u), 0.003), ws = max(fwidth(s), 0.003);
  highp vec2 q = vec2(s / uLap.x, clamp(u / hw, -0.985, 0.985) * 0.25 + 0.25);
  vec3 L = texture(uLight, q).rgb;
  L *= L * 2.0;
  float sun = texture(uLight, q + vec2(0.0, 0.5)).g;
  highp vec3 way = vP - uEye;
  float d = length(way), near = smoothstep(42.0, 3.0, d);
  vec3 alb;
  float gloss = 0.10;
  vec3 lamp = vec3(0.0);
  float kerb = vK.x > 1.5 ? 0.0 : u < 0.0 ? vK.y : vK.z, side = vK.w;
  // which way u and s grow over the road, and how its skin leans out of the flat (edges of stones, ribs, thick icing)
  highp vec3 px = dFdx(vP), py = dFdy(vP);
  vec2 du = vec2(dFdx(u), dFdy(u)), ds = vec2(dFdx(s), dFdy(s));
  float det = du.x * ds.y - du.y * ds.x;
  det = det < 0.0 ? -1.0 : 1.0;
  vec3 across = normalize((px * ds.y - py * ds.x) * det + 1e-9), along = normalize((py * du.x - px * du.y) * det + 1e-9), bump = vec3(0.0);
  if (vK.x < -4.5) {
    // old slabs of stone: rows of them, moss in the gaps and at the edges, golden arrows let into some
    float wide = 1.18, row = floor(s / 0.86), h0 = hash(row), a0 = u / wide + h0 * 0.8;
    vec2 id = vec2(row, floor(a0)), f = vec2(fract(s / 0.86), fract(a0));
    float h = hash(id.x * 1.7 + id.y * 13.1), g = min(min(f.x, 1.0 - f.x) * 0.86, min(f.y, 1.0 - f.y) * wide);
    vec4 a = texture(uDetail, vec2(s, u) * 0.37), b = texture(uDetail, vec2(u, s) * 0.061);
    alb = mix(vec3(0.235, 0.245, 0.215), vec3(0.46, 0.44, 0.36), 0.18 + 0.6 * h + 0.5 * (a.b - 0.5) + 0.4 * (b.g - 0.5));
    alb *= 1.0 + (a.g - 0.5) * 0.35 * near;
    float gw = max(w, ws) * 0.7, gap = smoothstep(0.030 + gw, 0.008, g + 0.03 * (a.g - 0.5)), moss = smoothstep(0.52, 0.74, b.b * 0.62 + a.b * 0.28 + 0.24 * gap + 0.42 * smoothstep(-1.15, -0.05, e));
    alb = mix(alb, vec3(0.055, 0.060, 0.050), gap * 0.85 * smoothstep(1.2, 0.2, gw * 8.0));
    alb = mix(alb, mix(vec3(0.070, 0.135, 0.028), vec3(0.165, 0.270, 0.055), a.g), moss * 0.85);
    vec2 to = vec2(min(f.x, 1.0 - f.x) * 0.86, min(f.y, 1.0 - f.y) * wide);
    bump = ((to.x < to.y ? along * sign(f.x - 0.5) : across * sign(f.y - 0.5)) * smoothstep(0.17, 0.03, g) * 0.75 * (1.0 - 0.6 * moss) + along * (a.g - 0.5) * 0.35 + across * (a.b - 0.5) * 0.35 + (hash(id.x * 3.1 + id.y) - 0.5) * 0.10 * along) * smoothstep(34.0, 6.0, d);
    float lane = (u - vA.w) / 1.0;
    alb *= 1.0 - 0.16 * exp(-lane * lane);
    highp float z = mod(s - uLap.y - 7.0, 46.0) - 23.0;
    vec2 p = vec2(u, z) * 0.62;
    float ar = min(max(abs(p.x) * 0.72 + p.y - 0.52, -p.y - 0.02), max(abs(p.x) - 0.15, max(p.y - 0.02, -p.y - 0.62))), gold = smoothstep(w, -w, ar) * (1.0 - moss * 0.7);
    alb = mix(alb, vec3(1.0, 0.62, 0.12), gold * 0.9);
    lamp = vec3(1.0, 0.55, 0.08) * gold * 0.10;
    gloss = 0.16 + 0.5 * gold;
  } else if (vK.x < -3.5) {
    // a waffle with pink icing, coloured sprinkles in it, a wavy edge of cream
    vec4 a = texture(uDetail, vec2(s, u) * 0.31), b = texture(uDetail, vec2(u, s) * 0.053);
    vec2 g = abs(fract(vec2(s, u) / 0.74) - 0.5) * 2.0;
    float rib = smoothstep(0.62, 0.80, max(g.x, g.y));
    vec3 waffle = mix(vec3(0.50, 0.225, 0.055), vec3(0.86, 0.50, 0.17), rib * 0.85 + 0.15 * a.b) * (0.86 + 0.28 * a.g);
    float x = abs(u) - hw + 0.80 + 0.11 * sin(s * 2.1 + step(0.0, u) * 2.0) + 0.06 * sin(s * 4.7), ice = smoothstep(w, -w, x), lip = smoothstep(0.16, 0.0, abs(x + 0.07)) * step(x, 0.10);
    vec3 pink = mix(vec3(0.76, 0.150, 0.370), vec3(0.95, 0.390, 0.590), clamp(0.5 + 1.25 * (b.g - 0.5) + 0.25 * (a.b - 0.5), 0.0, 1.0));
    float mr = texture(uDetail, vec2(u + 0.5 * sin(s * 0.45), s) * 0.021, 3.0).g;
    pink = mix(pink, vec3(1.0, 0.74, 0.84), 0.40 * smoothstep(0.075, 0.0, abs(mr - 0.52))); // marbled
    float lane = (u - vA.w) / 1.0;
    pink *= 1.0 - 0.10 * exp(-lane * lane);
    alb = mix(waffle, pink, ice);
    alb = mix(alb, vec3(1.0, 0.86, 0.88), lip * 0.40);
    vec2 wf = fract(vec2(s, u) / 0.74) - 0.5, slope = smoothstep(0.56, 0.64, g) * smoothstep(0.86, 0.78, g) * sign(wf);
    float out0 = u < 0.0 ? -1.0 : 1.0;
    bump = (along * slope.x + across * slope.y) * -0.75 * (1.0 - ice) + across * out0 * smoothstep(-0.26, -0.02, x) * ice * 1.25 + (along * (b.g - 0.5) + across * (b.b - 0.5)) * 0.35 * ice;
    alb *= 1.0 - 0.40 * smoothstep(0.16, 0.0, x) * (1.0 - ice);   // its shade on the waffle
    for (int i = 0; i < 2; i++) {   // sprinkles
      vec2 q = vec2(s, u) / 0.42 + float(i) * 11.3, id = floor(q), f = fract(q) - 0.5;
      float h = hash(id.x * 1.3 + id.y * 17.7), an = h * 40.0;
      if (h > 0.55) {
        f -= (vec2(hash(id.x + id.y * 3.1), hash(id.x * 2.3 + id.y)) - 0.5) * 0.35;
        f = vec2(f.x * cos(an) - f.y * sin(an), f.x * sin(an) + f.y * cos(an));
        float d2 = length(vec2(max(abs(f.x) - 0.15, 0.0), f.y)) - 0.055, k = fract(h * 91.0), ww = max(w, ws) / 0.42;
        vec2 f3 = f + vec2(0.030, 0.045);
        alb *= 1.0 - 0.34 * smoothstep(0.035 + ww, -0.03, length(vec2(max(abs(f3.x) - 0.15, 0.0), f3.y)) - 0.055) * ice * smoothstep(0.5, 0.12, ww);
        vec3 c1 = k < 0.2 ? vec3(1.0, 0.78, 0.06) : k < 0.4 ? vec3(0.10, 0.62, 0.95) : k < 0.6 ? vec3(0.98, 0.98, 0.98) : k < 0.8 ? vec3(0.36, 0.80, 0.22) : vec3(0.62, 0.22, 0.90);
        float is = smoothstep(ww, -ww, d2) * ice * smoothstep(0.55, 0.15, ww);
        alb = mix(alb, c1 * (0.86 + 0.34 * smoothstep(-0.03, 0.05, f.y)), is);
        bump = mix(bump, (across * cos(an) - along * sin(an)) * clamp(f.y / 0.055, -1.0, 1.0) * 0.8, is);
      }
    }
    float dash = smoothstep(w, -w, abs(u) - 0.055) * smoothstep(ws, -ws, abs(fract(s / 4.0) - 0.5) * 4.0 - 0.9);
    highp float z = mod(s - uLap.y - 7.0, 46.0) - 23.0;   // an arrow of white chocolate now and then, dark chocolate round it
    vec2 p = vec2(u, z) * 0.62;
    float ar = min(max(abs(p.x) * 0.72 + p.y - 0.52, -p.y - 0.02), max(abs(p.x) - 0.15, max(p.y - 0.02, -p.y - 0.62)));
    alb = mix(alb, vec3(1.0, 0.95, 0.90), dash * 0.85 * step(6.5, abs(z)));
    alb = mix(alb, vec3(0.20, 0.075, 0.035), smoothstep(w, -w, ar - 0.075));
    alb = mix(alb, vec3(1.0, 0.93, 0.80), smoothstep(w, -w, ar));
    gloss = mix(0.12, 0.72, ice);
  } else if (vK.x < -2.5) {
    // glass full of stars: one looks into it, light runs along its edges and through its middle
    vec3 E0 = -way / d;
    float under = step(dot(vN, E0), 0.0);
    vec2 g = vec2(s, u) - E0.xz * 0.9 + E0.y * 0.4;
    vec4 a = texture(uDetail, g * 0.013, 4.0), b = texture(uDetail, g.yx * 0.031 + 0.3, 3.5);
    float k = 0.55 * a.g + 0.45 * b.b;
    alb = vec3(0.020, 0.024, 0.070);
    lamp = (mix(vec3(0.007, 0.011, 0.055), vec3(0.060, 0.014, 0.170), smoothstep(0.38, 0.66, k)) + vec3(0.004, 0.050, 0.120) * smoothstep(0.46, 0.72, 0.5 * a.b + 0.5 * b.g)) * 0.55;
    vec3 up = under > 0.5 ? -vN : vN, M0 = normalize(up + (texture(uDetail, vec2(s, u) * 0.083).rgb - 0.5) * 0.09), R0 = reflect(-E0, M0);
    float f0 = pow(1.0 - clamp(dot(M0, E0), 0.0, 1.0), 4.0);
    lamp += deep(normalize(E0 * -1.0 - up * 0.30), 1.5) * vec3(0.24, 0.30, 0.46) + deep(R0, 2.2) * (0.07 + 0.80 * f0);
    for (int i = 0; i < 2; i++) {   // stars in the glass, at two depths
      vec2 q = (vec2(s, u) - E0.xz * (i == 0 ? 0.5 : 1.7)) * (i == 0 ? 3.4 : 2.3) + float(i) * 7.7, id = floor(q), f = fract(q) - 0.5;
      float h = hash(id.x * 1.9 + id.y * 23.3), r = dot(f, f);
      lamp += vec3(0.75, 0.88, 1.0) * step(0.84, h) * (smoothstep(0.0010 + 0.0020 * fract(h * 77.0), 0.0, r) * 1.9 + smoothstep(0.022, 0.0, r) * 0.09) * (0.7 + 0.5 * sin(uFar.w * (1.0 + 4.0 * fract(h * 31.0)) + h * 60.0)) * smoothstep(26.0, 3.0, d);
    }
    float x = abs(u) - hw + 0.30, core = smoothstep(w, -w, abs(x) - 0.06), halo = exp(-abs(x) * 2.6) * step(e, 0.05), run = 0.72 + 0.55 * smoothstep(0.55, 1.0, sin((s - uFar.w * 9.0) * 0.42));
    vec3 neon = u < 0.0 ? vec3(0.10, 0.72, 1.0) : vec3(1.0, 0.58, 0.10);
    lamp += neon * (core * 2.8 + halo * 0.26) * run + vec3(0.9) * core * 0.7;
    float bar = smoothstep(ws * 1.4, -ws * 1.4, (abs(fract(s / 7.0) - 0.5) - 0.485) * -7.0) * step(e, -0.3);
    lamp += vec3(0.20, 0.30, 1.0) * bar * 0.12;
    highp float z = mod(s - uLap.y - 7.0, 23.0) - 11.5;
    vec2 p = vec2(u, z) * 0.80;
    float ch = abs(abs(p.x) * 0.80 + p.y) - 0.12, ar = max(ch, abs(p.x) - 0.95);
    lamp += vec3(1.0, 0.46, 0.02) * smoothstep(w, -w, ar) * 1.25 * (0.7 + 0.3 * sin(uFar.w * 5.0));
    lamp *= mix(1.0, 0.55, under);
    gloss = 0.85;
  } else if (vK.x < -1.5) {
    // the city at night: wet asphalt, lines of light at both sides, arrows that run
    vec4 a = texture(uDetail, vec2(s, u) * 0.71), b = texture(uDetail, vec2(u, s) * 0.047, 2.0);
    alb = mix(uPaint[0], uPaint[1], clamp(0.5 + (a.b - 0.5) * 0.5 * near + (b.g - 0.5) * 0.7, 0.0, 1.0));
    float x = abs(u) - hw + 0.40, core = smoothstep(w, -w, abs(x) - 0.05), halo = exp(-abs(x) * 3.2) * step(e, 0.0);
    vec3 neon = u < 0.0 ? vec3(0.05, 0.75, 1.0) : vec3(1.0, 0.12, 0.62);
    lamp = neon * (core * 2.6 + halo * 0.20) + vec3(0.9) * core * 0.6;
    float dash = smoothstep(w, -w, abs(u) - 0.045) * smoothstep(ws, -ws, abs(fract(s / 4.0) - 0.5) * 4.0 - 0.9);
    highp float z = mod(s - uLap.y - 7.0, 46.0) - 23.0;
    vec2 p = vec2(u, z) * 0.62;
    float ar = min(max(abs(p.x) * 0.72 + p.y - 0.52, -p.y - 0.02), max(abs(p.x) - 0.15, max(p.y - 0.02, -p.y - 0.62)));
    lamp += vec3(1.0, 0.72, 0.10) * smoothstep(w, -w, abs(ar) - 0.05) * 1.6 + vec3(0.85, 0.9, 1.0) * dash * step(6.5, abs(z)) * 0.5;
    // it has rained: the town lies on the street, sharp in the puddles, in long streaks where it is only wet
    vec3 E0 = -way / d;
    vec4 pd = texture(uDetail, vec2(s, u) * 0.029 + 0.2, 3.5), rip = texture(uDetail, vec2(s, u) * 0.17, 2.0);
    float pool = smoothstep(0.515, 0.60, pd.g + 0.10 * (b.g - 0.5)) * smoothstep(0.05, -0.25, e), rough = 1.0 - pool;
    vec3 flat_ = normalize(vec3(E0.x, 0.0, E0.z)), M0 = normalize(vN + flat_ * (rip.b - 0.5) * 0.42 * rough + (rip.rgb - 0.5) * 0.012 * pool), R0 = reflect(-E0, M0);
    float f0 = pow(1.0 - clamp(dot(M0, E0), 0.0, 1.0), 4.0);
    R0.y = abs(R0.y);
    vec4 T0 = town(R0, mix(0.006, 0.055, rough), uFar.w);
    lamp += (T0.rgb * 1.25 + uHaze * 0.55 * (1.0 - T0.a)) * (0.05 + 0.95 * f0) * mix(0.42, 1.0, pool);
    alb *= 1.0 - 0.45 * pool;
    gloss = mix(0.45, 0.9, pool);
  } else if (vK.x < -0.5) {
    // ice: deep blue below, cracks, scratches of blades, snow blown to the edges
    vec4 a = texture(uDetail, vec2(s, u) * 0.093), b = texture(uDetail, vec2(u, s) * 0.31), c = texture(uDetail, vec2(s * 0.9, u * 0.06));
    float deep = smoothstep(0.25, 0.75, a.g), crack = smoothstep(0.050, 0.0, abs(a.b - 0.5)) + 0.6 * smoothstep(0.045, 0.0, abs(b.g - 0.47));
    alb = mix(vec3(0.42, 0.72, 0.86), vec3(0.14, 0.42, 0.66), deep);
    alb = mix(alb, vec3(0.88, 0.96, 1.0), clamp(crack * 0.55 + (c.b - 0.5) * 0.10 * near, 0.0, 0.8));
    alb = mix(alb, vec3(0.93, 0.96, 1.0), smoothstep(-0.9 + (b.b - 0.5) * 0.9, 0.1, e));
    alb = mix(alb, vec3(0.86, 0.10, 0.14), smoothstep(w, -w, abs(abs(u) - hw + 0.42) - 0.05) * 0.8);
    gloss = 0.7;
  } else if (vK.x < 0.5) {
    // asphalt: grains of stone, patches, a darker track of rubber where all of them drive
    vec4 a = texture(uDetail, vec2(s, u) * 0.71), b = texture(uDetail, vec2(u, s) * 0.047, 2.0), fine = texture(uDetail, vec2(u, s) * 1.93 + 0.31);
    float grit = (a.b - 0.5) * 0.55 * near + (fine.b - 0.5) * 0.75 * smoothstep(13.0, 2.0, d);
    alb = mix(uPaint[0], uPaint[1], clamp(0.5 + grit + (b.g - 0.5) * 0.62, 0.0, 1.0));
    float lane = (u - vA.w) / 0.95, seam = abs(fract(s / 23.0 + 0.37) - 0.5) * 23.0;
    alb *= 1.0 - 0.26 * exp(-lane * lane) * (0.75 + 0.5 * b.r);
    alb *= 1.0 - 0.35 * near * smoothstep(0.05, 0.02, abs(seam - 0.02));
    // warm and cool places, mended holes with tar round them, the tracks of tyres where all of them drive
    vec4 big = texture(uDetail, vec2(s, u) * 0.013, 4.0);
    alb *= mix(vec3(1.07, 1.0, 0.91), vec3(0.94, 0.99, 1.06), big.g);
    float hole = floor(s / 13.0), hh = hash(hole * 1.37);
    if (hh > 0.70) {
      vec2 mid = vec2((hole + 0.3 + 0.4 * hash(hole + 5.0)) * 13.0, (hash(hole + 9.0) - 0.5) * hw * 1.3), hs = vec2(0.6 + 1.3 * hash(hole + 2.0), 0.35 + 0.6 * hash(hole + 3.0));
      vec2 r2 = abs(vec2(s, u) - mid) - hs;
      float q2 = length(max(r2, 0.0)) + min(max(r2.x, r2.y), 0.0) + 0.05 * (a.g - 0.5);
      alb *= 1.0 - (0.15 + 0.16 * a.g) * smoothstep(w, -w, q2) - 0.20 * smoothstep(0.050 + w, 0.012, abs(q2)) * smoothstep(60.0, 12.0, d);
    }
    float run = smoothstep(0.44, 0.62, texture(uDetail, vec2(s * 0.019, 0.31)).g), wheel = abs(abs(u - vA.w - 0.12 * sin(s * 0.31)) - 0.44);
    alb *= 1.0 - 0.34 * run * smoothstep(0.19, 0.04, wheel) * (0.65 + 0.7 * a.b);
    // lines at the edges, a broken one in the middle, big arrows now and then
    float wear = 0.80 + 0.35 * (a.g - 0.5) + 0.3 * (b.b - 0.5);
    float line = smoothstep(w, -w, abs(abs(u) - hw + 0.42) - 0.055);
    highp float z = mod(s - uLap.y - 7.0, 46.0) - 23.0;
    vec2 p = vec2(u, z) * 0.62;
    float head = max(abs(p.x) * 0.72 + p.y - 0.52, -p.y - 0.02), stem = max(abs(p.x) - 0.15, max(p.y - 0.02, -p.y - 0.62)), ar = min(head, stem);
    line = max(line, smoothstep(w, -w, ar) * 0.85);
    float dash = smoothstep(w, -w, abs(u) - 0.045) * smoothstep(ws, -ws, abs(fract(s / 4.0) - 0.5) * 4.0 - 0.9) * step(6.5, abs(z));
    line = max(line, dash * 0.8);
    alb = mix(alb, uPaint[2], line * wear * smoothstep(0.02, -0.02, e));
    gloss = 0.16;
  } else if (vK.x > 2.5) {
    // a pad that pushes: arrows of light run over dark glass
    float y = vK.y * 2.6, x = abs(vK.z), k = fract(y * 1.15 + x * 0.62 - uFar.w * 2.1), ed = max(x, abs(vK.y * 2.0 - 1.0) * 1.0);
    float ar = smoothstep(0.0, 0.05, k) * smoothstep(0.52, 0.42, k) * smoothstep(0.90, 0.84, x);
    alb = mix(vec3(0.02, 0.035, 0.10), vec3(0.9, 0.35, 0.02), ar);
    float rim = smoothstep(0.90, 0.93, ed);
    alb = mix(alb, vec3(0.95, 0.75, 0.10), rim);
    lamp = vec3(2.6, 0.62, 0.02) * ar * (1.0 + 0.35 * sin(uFar.w * 9.0 - y * 3.0)) + vec3(1.2, 0.55, 0.05) * rim;
    gloss = 0.45;
  } else if (vK.x > 1.5) {
    // a ramp: blue, with arrows that show where to, a rim and a lip of light
    float x = abs(vK.z), k = fract(vK.y * 3.0 + x * 0.42 - 0.15 - uFar.w * 0.8);
    alb = mix(vec3(0.030, 0.13, 0.62), vec3(0.04, 0.21, 0.82), 0.5 + 0.5 * texture(uDetail, vec2(u, s) * 0.21).g);
    float ar = smoothstep(0.0, 0.04, k) * smoothstep(0.46, 0.40, k) * smoothstep(0.74, 0.70, x);
    alb = mix(alb, vec3(1.0, 0.72, 0.06), ar);
    lamp = vec3(1.0, 0.62, 0.05) * ar * 0.45;
    alb = mix(alb, vec3(0.92), smoothstep(0.86, 0.88, x));
    float lip = smoothstep(0.93, 0.945, vK.y);
    alb = mix(alb, vec3(0.90, 0.05, 0.07), lip);
    lamp = mix(lamp, vec3(1.0, 0.16, 0.08) * 0.5, lip);
    if (side > 0.5) { // its sides: stripes
      float q = smoothstep(0.0, 0.06, abs(fract((s + vP.y * 0.9) * 1.1) - 0.5) - 0.25);
      alb = mix(vec3(0.95, 0.70, 0.05), vec3(0.04, 0.05, 0.10), q) * 1.6;
      lamp = vec3(0.0);
    }
    gloss = 0.35;
  } else {
    // planks of the pier: every board has its own colour, nails, gaps
    highp float y = s / 0.46, id = floor(y);
    float f = fract(y), h = hash(id), g = texture(uDetail, vec2(u * 0.16 + h * 7.0, y * 0.23)).a;
    alb = mix(vec3(0.36, 0.205, 0.095), vec3(0.62, 0.40, 0.21), 0.30 + 0.45 * h + 0.55 * (g - 0.5));
    float wy = ws / 0.46, gap = smoothstep(0.045 + wy, 0.02, min(f, 1.0 - f));
    alb *= 1.0 - 0.80 * gap * smoothstep(0.9, 0.2, wy);
    float half_ = abs(u) - (h < 0.5 ? 0.25 : 0.9) * step(0.3, hash(id + 3.0)) * 1.0;
    alb *= 1.0 - 0.6 * smoothstep(0.02 + w, 0.008, abs(half_)) * near;
    vec2 n = vec2((abs(u) - hw + 0.22), (abs(f - 0.5) - 0.25) * 0.46);
    alb = mix(alb, vec3(0.10, 0.09, 0.10), smoothstep(0.026, 0.016, length(n)) * near);
    bump = (along * sign(f - 0.5) * smoothstep(0.16, 0.05, min(f, 1.0 - f)) * 0.8 + along * (g - 0.5) * 0.7 + along * (h - 0.5) * 0.16) * smoothstep(0.7, 0.15, wy);
    float lane = (u - vA.w) / 1.0;
    alb *= 1.0 - 0.18 * exp(-lane * lane);
    float edge = smoothstep(w, -w, abs(abs(u) - hw + 0.42) - 0.05);
    alb = mix(alb, vec3(0.88, 0.86, 0.80), edge * 0.55 * (0.6 + g * 0.6));
    gloss = 0.12;
  }
  // the start: two rows and a half of black and white
  highp float z0 = s - uLap.y;
  z0 -= uLap.x * floor(z0 / uLap.x + 0.5);
  if (abs(z0) < 1.3 && e < 0.0 && vK.x < 1.5) {
    vec2 c = vec2(u, z0) / 0.52, wc = max(fwidth(c), 1e-3), sq = smoothstep(-wc, wc, 0.25 - abs(fract(c * 0.5) - 0.5));
    float k = sq.x * sq.y + (1.0 - sq.x) * (1.0 - sq.y);
    alb = mix(alb, mix(vec3(0.03, 0.03, 0.045), vec3(0.90), k), smoothstep(1.06, 1.02, abs(z0)) * 0.96);
  }
  // dust and small stones from the land at both edges
  float blown = 0.0;
  vec3 dirt = uDust.rgb;
  if (uDust.a > 0.0 && vK.x < 1.5) {
    vec4 f1 = texture(uDetail, vec2(s, u) * 0.105), f2 = texture(uDetail, vec2(u, s) * 0.87);
    blown = smoothstep(-0.95, 0.05, e + (f1.g - 0.5) * 1.7) * uDust.a;
    dirt *= 0.72 + 0.56 * f2.b;
    alb = mix(alb, dirt, blown * (0.50 + 0.45 * f2.g));
  }
  // kerbs: red and white stones, round, worn; black from the tyres
  if (e > -0.40 && kerb > 0.02) {
    float k = smoothstep(ws * 1.2, -ws * 1.2, (abs(fract(s / 1.8) - 0.5) - 0.25) * 1.8), t = clamp((e + 0.38) / 0.38, 0.0, 1.0), stone = floor(s / 0.9 + 0.5), gap = abs(fract(s / 0.9 + 0.5) - 0.5) * 0.9;
    vec4 f1 = texture(uDetail, vec2(s, u) * 0.41), f2 = texture(uDetail, vec2(s * 0.083, u * 0.72));
    vec3 c = mix(vec3(0.84, 0.82, 0.78), uPaint[3], k) * (0.88 + 0.18 * hash(stone * 3.1));
    c = mix(c, vec3(0.46, 0.43, 0.40), smoothstep(0.60, 0.78, f1.g + 0.08 * (hash(stone) - 0.5)) * 0.38);
    c *= 1.0 - 0.48 * smoothstep(0.50, 0.70, f2.g) * smoothstep(0.0, 0.5, t);
    c *= 1.0 - 0.5 * smoothstep(0.45 - 0.032 - ws, 0.45 - 0.008, gap) * smoothstep(0.35, 0.05, ws);
    c *= 0.74 + 0.36 * sin(0.35 + t * 2.3);
    c = mix(c, dirt, blown * 0.42 * smoothstep(0.62, 0.40, f1.b));
    float isk = smoothstep(-0.38 - w, -0.38 + w, e) * smoothstep(0.02, 0.2, kerb);
    alb = mix(alb, c, isk);
    bump = mix(bump, across * (u < 0.0 ? -1.0 : 1.0) * (t - 0.42) * 1.25 + along * sign(fract(s / 0.9 + 0.5) - 0.5) * smoothstep(0.36, 0.445, gap) * 0.7 * smoothstep(0.35, 0.05, ws) + (along * (f1.b - 0.5) + across * (f1.g - 0.5)) * 0.25 * near, isk);
    gloss = 0.16;
  }
  if (side > 0.5) alb *= 0.55;
  float lit = sunny(vS);
  vec3 E = L * mix(vec3(1.0), uCast.rgb, (1.0 - lit) * uCast.a * smoothstep(0.05, 0.6, sun));
  // what leans towards the sun is lighter
  vec3 Nb = normalize(vN + bump);
  E *= clamp(1.0 + (0.25 + 0.95 * sun * lit) * (dot(Nb, uSunTo) - dot(vN, uSunTo)) + 0.30 * (Nb.y - vN.y), 0.35, 1.7);
  vec3 c = alb * E;
  // a sheen of sun and sky at a flat angle
  vec3 V = -way / d, N = normalize(Nb + (texture(uDetail, vec2(s, u) * 0.9).rgb - 0.5) * 0.10 * near);
  float f = pow(1.0 - max(dot(N, V), 0.0), 5.0), r = max(dot(reflect(-V, N), uSunTo), 0.0);
  c += uSunC * sun * lit * gloss * (0.55 * pow(r, 18.0) + 0.9 * pow(r, 90.0)) + uHaze * f * gloss * 1.1 + lamp;
  float ripple = netlight(vP.xz, d);
  c = c * (1.04 + 0.55 * ripple) + vec3(0.03, 0.09, 0.10) * ripple;
  c = tone(haze(c, way));
  o = vec4(c + dith(), 1.0);
}`;

const FALL_VERT = `${HEAD}
layout(location=0) in vec4 aPos;    // -1 to 1 across, 0 to 1 down
uniform vec4 uFall;                 // middle of the upper edge, height
uniform vec4 uWay;                  // sine and cosine of where it looks, half its width, how far it leaps
out highp vec3 vP;
out highp vec3 vT;
void main() {
  float t = aPos.y;
  vP = uFall.xyz + vec3(uWay.y, 0.0, -uWay.x) * aPos.x * uWay.z * (1.0 + 0.10 * t) + vec3(uWay.x, 0.0, uWay.y) * (uWay.w * sqrt(t) - 0.5 * (1.0 - t)) - vec3(0.0, uFall.w * t, 0.0);
  vT = vec3(aPos.x, t * uFall.w, aPos.x * uWay.z);
  put(vP);
}`;

const FALL_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in highp vec3 vT;
uniform sampler2D uGrain;
uniform vec4 uFall;
uniform vec3 uSunC;
uniform vec3 uWater[3];
uniform float uLava;
out vec4 o;
${COMMON}
void main() {
  highp float t = uFar.w, y = vT.y - t * 5.2, z = vT.y - t * 8.4;
  float a = texture(uGrain, vec2(vT.z * 0.110, y * 0.016)).w, b = texture(uGrain, vec2(vT.z * 0.290 + 0.4, z * 0.030)).w, c1 = texture(uGrain, vec2(vT.z * 0.710 + 0.1, z * 0.085)).w;
  float n = 0.46 * a + 0.34 * b + 0.20 * c1, low = smoothstep(uFall.w * 0.72, uFall.w, vT.y + 1.6 * (b - 0.5)), lip = smoothstep(1.1, 0.1, vT.y);
  vec3 c = mix(uWater[1] * 0.85, uWater[0], smoothstep(0.36, 0.56, n));
  c = mix(c, vec3(0.96, 0.99, 1.0), clamp(smoothstep(0.47, 0.66, n) + low * 0.85 + lip * 0.35, 0.0, 1.0));
  c *= 0.42 * uSunC + vec3(0.30, 0.34, 0.38);
  if (uLava > 0.0) c = mix(vec3(0.75, 0.07, 0.0), vec3(2.3, 0.85, 0.06), smoothstep(0.36, 0.60, n)) + vec3(0.4, 0.8, 0.2) * (smoothstep(0.55, 0.72, n) + low * 0.6 + lip * 0.3);
  float al = smoothstep(1.0, 0.80, abs(vT.x) + 0.42 * (b - 0.5)) * mix(0.90, 0.72 + 0.6 * (n - 0.4), 0.6);
  al *= smoothstep(0.0, 0.12, vT.y + 0.05);
  highp vec3 way = vP - uEye;
  c = tone(haze(c, way));
  o = vec4(c + dith(), 1.0) * clamp(al, 0.0, 1.0);
}`;

const SOLO_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aNrm;
layout(location=2) in vec3 aCol;
layout(location=3) in vec3 aSee;    // share of the sun, gloss, own light
layout(location=11) in vec4 aStuff; // what it is made of, which way its grain runs, a number of its own
uniform vec4 uLo;
out highp vec3 vP;
out highp vec3 vS;
out vec3 vC;
out vec3 vN;
out vec3 vG;
out vec3 vR;
out highp vec3 vO;
out vec3 vL;
flat out vec2 vM;
void main() {
  vR = abs(aStuff.x * 255.0 - 10.0) < 1.5 ? vec3(aStuff.yz, 0.0) : unoct((aStuff.yz * 255.0 - 128.0) / 127.0);
  vM = vec2(floor(aStuff.x * 255.0 + 0.5), aStuff.w);
  vP = uLo.xyz + aPos * uLo.w;
  vC = aCol * aCol * 2.0;
  vN = unoct(aNrm);
  vO = vP;
  vL = vN;
  vG = aSee;
  vS = (uSunView * vec4(vP + vN * 0.05, 1.0)).xyz * 0.5 + 0.5;
  put(vP);
}`;

/** Wood, stone, plaster, shingles, rock, straw, cloth: worked out over the finished light (tools/lands/stuffs.py says what is what). */
export const STUFF = `
float own(float x) { return fract(sin(x * 91.7) * 43758.5453); }
vec3 stuff(vec3 c, vec3 N, highp vec3 way) {   // (N, vO: where the thing itself has its sides and points, so nothing swims when it moves)
  float d = length(way), near = smoothstep(75.0, 6.0, d), fine = smoothstep(26.0, 4.0, d), k = vM.x, r = vM.y;
  vec3 g = normalize(vR), t = cross(N, g), a = abs(N);
  float along_ = length(t);
  t = along_ > 0.05 ? t / along_ : normalize(cross(N, vec3(0.31, 0.93, 0.17)));
  highp vec2 q = a.y > max(a.x, a.z) ? vO.xz : a.x > a.z ? vO.zy : vO.xy;
  float moss = 0.0;
  if (k < 1.5) {            // wood: long grain, darker veins, every board a little different
    highp vec2 w = along_ > 0.35 ? vec2(dot(vO, g) * 0.17 + r * 7.0, dot(vO, t) * 1.05 + r * 5.0) : vec2(dot(vO, t), dot(vO, cross(N, t))) * 0.9;
    float a1 = texture(uDetail, w).a, a2 = texture(uDetail, w * vec2(2.7, 3.3) + 0.37).a, knot = texture(uDetail, w * vec2(0.9, 0.36) + 0.71).g;
    c *= mix(vec3(1.0), vec3(0.60 + 0.80 * a1) * (0.80 + 0.40 * a2) * mix(vec3(1.10, 0.98, 0.86), vec3(0.92, 0.99, 1.04), knot), near) * (0.86 + 0.28 * r);
    c *= 1.0 - 0.45 * fine * smoothstep(0.66, 0.78, knot);
  } else if (k < 2.5) {     // hewn stone
    vec4 s1 = texture(uDetail, q * 0.31 + r * 3.0), s2 = texture(uDetail, q * 1.17 + r);
    c *= mix(1.0, (0.66 + 0.68 * s1.g) * (0.84 + 0.32 * s2.b), near) * (0.88 + 0.24 * r);
    moss = smoothstep(0.35, 0.95, N.y * 0.8 + (s1.r - 0.45) * 1.1 + (s2.g - 0.5) * 0.4) * 0.75;
  } else if (k < 3.5) {     // plaster, painted boards
    vec4 s1 = texture(uDetail, q * 0.11 + r * 3.0), s2 = texture(uDetail, q * 0.83 + r);
    c *= mix(1.0, (0.86 + 0.28 * s1.g) * (0.95 + 0.10 * s2.b), near);
  } else if (k < 4.5) {     // shingles in rows, the lower edge of each a little lifted, no two alike
    vec3 down = normalize(vec3(0.0, -1.0, 0.0) + N * N.y + 1e-4);
    highp float v = dot(vO, down) / 0.23, row = floor(v), f = v - row, u = dot(vO, g) / 0.27 + 0.5 * mod(row, 2.0) + 0.3 * own(row);
    highp float id = floor(u);
    float e = u - id, h = own(id * 1.7 + row * 13.3), s1 = texture(uDetail, q * 0.77 + h).g, round_ = 1.0 - 0.5 * pow(abs(e * 2.0 - 1.0), 4.0) - 0.10 * h;
    float wv = max(fwidth(v), 1e-3), edge = smoothstep(round_ + wv, round_ - wv, f), lip = smoothstep(0.26, 0.0, f) , gap = smoothstep(0.055 + fwidth(u), 0.0, min(e, 1.0 - e));
    float soft_ = smoothstep(1.1, 0.35, wv);
    c *= mix(1.0, (0.70 + 0.52 * h) * (0.78 + 0.44 * s1) * mix(0.48, 1.0, edge) * (1.0 - 0.34 * lip * edge) * (1.0 - 0.45 * gap * edge), soft_);
    moss = smoothstep(0.52, 0.86, texture(uDetail, q * 0.09 + r).g * 0.8 + 0.25 * h) * 0.55 * step(0.2, N.y);
  } else if (k < 5.5) {     // grown rock: layers, cracks, lichen
    vec4 s1 = texture(uDetail, q * 0.17 + r), s2 = texture(uDetail, q * 0.61 + r * 2.0);
    float lay = texture(uDetail, vec2(q.x * 0.05, vO.y * 0.55 + 0.4 * s1.g)).g;
    c *= mix(1.0, (0.58 + 0.84 * s1.g) * (0.78 + 0.44 * s2.b) * (0.80 + 0.40 * lay), near);
    c *= 1.0 - 0.40 * near * smoothstep(0.045, 0.0, abs(s1.b - 0.5)) ;
    moss = smoothstep(0.30, 0.90, N.y * 0.85 + (s1.r - 0.45) * 1.2 + (s2.g - 0.5) * 0.5);
  } else if (k < 6.5) {     // straw
    highp vec2 w = vec2(dot(vO, t) * 0.5 + r, dot(vO, g) * 2.1);
    c *= mix(1.0, 0.52 + 0.96 * texture(uDetail, w).a, near);
  } else if (k < 7.5) c *= mix(1.0, 0.90 + 0.20 * texture(uDetail, q * 1.7 + r).b, near); // cloth
  else if (k > 12.5) {      // courses of hewn stones, joints with moss in them
    highp vec2 b = vec2(a.x > a.z ? vO.z : vO.x, vO.y / 0.44);
    float row = floor(b.y), hr = own(row * 3.7), len = 0.62 + 0.42 * hr;
    b.x = b.x / len + hr * 7.0;
    vec2 id = vec2(floor(b.x), row), f = fract(b), wb = max(fwidth(b), 1e-4), g2 = min(f, 1.0 - f) * vec2(len, 0.44);
    float h = own(id.x * 1.7 + row * 13.3), here = smoothstep(0.8, 0.2, max(wb.x, wb.y)), pxl = max(wb.x * len, wb.y * 0.44), joint = smoothstep(0.022 + pxl, 0.008, min(g2.x, g2.y)), edge = smoothstep(0.075 + pxl, 0.02, min(g2.x, g2.y));
    vec4 s1 = texture(uDetail, q * 0.31 + h * 3.0), s2 = texture(uDetail, q * 1.17 + r);
    c *= (0.72 + 0.56 * s1.g) * (0.86 + 0.28 * s2.b) * mix(1.0, (0.78 + 0.40 * h) * (1.0 + 0.10 * (f.y - 0.5)) * (1.0 - 0.18 * edge), here);
    c *= 1.0 - 0.55 * joint * here;
    moss = max(smoothstep(0.55, 1.05, N.y * 0.9 + (s1.r - 0.45) * 1.1 + 0.2), 0.75 * joint * here * smoothstep(0.42, 0.62, s1.r + 0.12)) * 0.9 + 0.35 * smoothstep(0.62, 0.80, texture(uDetail, q * 0.05 + 0.3).g);
  } else if (k > 11.5) {    // cake, dough: crumbs and pores, browner here and there
    vec4 s1 = texture(uDetail, q * 0.83 + r), s2 = texture(uDetail, q * 2.6 + r * 2.0);
    float pore = smoothstep(0.44, 0.28, s1.b * 0.55 + s2.g * 0.45);
    c *= mix(1.0, (0.84 + 0.32 * s1.g) * (1.0 - 0.50 * pore) * (0.92 + 0.16 * s2.b), near) * mix(vec3(1.0), vec3(0.92, 0.80, 0.66), smoothstep(0.50, 0.72, texture(uDetail, q * 0.11 + r).g));
  } else {                  // bricks in rows, no two alike, some of them darker, pale joints
    highp vec2 b = vec2(a.x > a.z ? vO.z : vO.x, vO.y) / vec2(0.34, 0.135);
    float row = floor(b.y);
    b.x += 0.5 * mod(row, 2.0);
    vec2 id = floor(b), f = b - id, wb = max(fwidth(b), 1e-4), g2 = min(f, 1.0 - f);
    float h = own(id.x * 1.7 + row * 13.3), here = smoothstep(0.9, 0.25, max(wb.x, wb.y)), joint = max(smoothstep(0.045 + wb.x, 0.02, g2.x), smoothstep(0.10 + wb.y, 0.05, g2.y));
    vec4 s1 = texture(uDetail, q * 0.23 + r * 3.0), s2 = texture(uDetail, q * 1.3 + r);
    c *= (0.80 + 0.40 * s1.g) * mix(1.0, (0.70 + 0.55 * h * h + 0.12 * step(0.86, h)) * (0.88 + 0.24 * s2.b), here);
    c = mix(c, vec3(dot(c, vec3(0.34, 0.45, 0.21))) * vec3(1.16, 1.06, 1.0), joint * here * 0.62);
  }
  if (moss > 0.0 && uMoss.a > 0.0) {
    float l = dot(c, vec3(0.3, 0.55, 0.15)), m = moss * uMoss.a * (0.55 + 0.45 * near);
    c = mix(c, uMoss.rgb * l * 2.6 * (0.55 + 0.9 * texture(uDetail, q * 0.93).r), clamp(m, 0.0, 0.92));
  }
  return c;
}
`;

/** A window with a room behind it: one looks in from the side one stands on; a lamp, pictures, curtains, blinds, plants, a cat; shops with their shelves. vR: the place on the pane. */
export const PANE = `
vec3 pane(vec3 c, vec3 N, highp vec3 way) {
  float r = vM.y, k = vM.x, shop = step(10.5, k), on = step(0.5, vG.z);
  vec2 q = vR.xy, w = max(fwidth(q), 1e-4), e = min(q, 1.0 - q);
  if (k > 9.5 && k < 10.5) e = vec2(e.x, min(q.y, 0.5 * (1.0 - length(vec2(q.x * 2.0 - 1.0, max((q.y - 0.72) / 0.28, 0.0)))) + 0.02));   // (round above)
  float fade = smoothstep(0.07, 0.24, max(w.x, w.y));
  vec3 I = normalize(way), s = normalize(vec3(N.z, 0.0, -N.x)), dir = vec3(dot(I, s), I.y * 0.8, max(-dot(I, N), 0.06));
  dir.x += dir.x == 0.0 ? 1e-4 : 0.0;
  dir.y += dir.y == 0.0 ? 1e-4 : 0.0;
  // the room: where does one see its back wall, its ceiling, its floor, its sides
  float D = mix(1.25, 0.9, shop), tb = D / dir.z, ty = ((dir.y > 0.0 ? 1.15 : -0.30) - q.y) / dir.y, tx = ((dir.x > 0.0 ? 1.75 : -0.75) - q.x) / dir.x, t = min(tb, min(ty, tx));
  vec3 H = vec3(q + dir.xy * t, dir.z * t), L = vec3(0.3 + 0.4 * own(r * 7.0), 0.88, D * 0.5);
  float g = 1.0 / (1.0 + 3.4 * dot(H - L, H - L));
  vec3 room = mix(vec3(1.0, 0.84, 0.66), mix(vec3(0.74, 0.88, 1.0), vec3(1.0, 0.68, 0.62), own(r * 3.0)), own(r * 13.0) * 0.8) * (0.26 + 1.35 * g);
  if (t == tb) {
    if (shop > 0.5) {        // shelves full of things
      vec2 b = vec2(H.x * 7.0, H.y * 4.2), id = floor(b), f = b - id;
      float h = own(id.x * 1.3 + id.y * 7.7 + r * 31.0);
      vec3 thing = 0.55 + 0.45 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
      room = mix(room * 0.55, thing * (0.5 + 1.1 * g), step(f.y, 0.30 + 0.5 * own(h * 9.0)) * step(0.10, f.x) * step(f.x, 0.90) * step(0.12, f.y));
      room = mix(room, vec3(0.30, 0.16, 0.10), step(f.y, 0.12));
    } else {                 // a picture, a cupboard
      vec2 b = vec2(H.x + own(r * 5.0) * 0.6, H.y);
      room = mix(room, room * vec3(0.42, 0.55, 0.85), step(0.30, b.x) * step(b.x, 0.62) * step(0.48, b.y) * step(b.y, 0.80));
      room *= 1.0 - 0.62 * step(0.80, b.x) * step(b.x, 1.30) * step(b.y, 0.30 + 0.5 * own(r * 9.0));
    }
  } else if (t == ty) room *= dir.y > 0.0 ? 1.12 : 0.52;
  else room *= 0.80;
  room += vec3(1.0, 0.86, 0.60) * 1.5 * smoothstep(0.10, 0.05, length(q + dir.xy * (L.z / dir.z) - L.xy)) * (1.0 - shop); // the lamp itself
  // curtains, blinds, somebody at home
  float cw = own(r * 5.0) < 0.62 ? 0.09 + 0.17 * own(r * 11.0) : -1.0, cur = (1.0 - shop) * smoothstep(cw + 0.02 + w.x, cw - w.x, e.x + 0.02 * sin(q.y * 5.0));
  vec3 cloth = mix(vec3(1.0, 0.50, 0.42), mix(vec3(0.70, 0.58, 1.0), vec3(1.0, 0.86, 0.60), own(r * 41.0)), own(r * 17.0)) * (0.55 + 0.20 * sin(q.x * 88.0 + sin(q.y * 6.0)));
  room = mix(room, cloth, cur);
  float down = own(r * 19.0) > 0.80 ? 0.35 + 0.4 * own(r * 21.0) : 2.0;
  if (shop < 0.5) room = mix(room, vec3(0.92, 0.80, 0.62) * (0.62 + 0.30 * sin(q.y * 110.0) * smoothstep(0.03, 0.01, w.y)), smoothstep(down - w.y, down + w.y, q.y));
  vec2 m = q - vec2(0.30 + 0.40 * own(r * 43.0), 0.06);
  float dark = 0.0;
  if (own(r * 23.0) > 0.92) { // a cat on the sill
    float cat = min(min(length((m - vec2(0.0, 0.07)) * vec2(1.0, 0.80)) - 0.095, length(m - vec2(0.045, 0.215)) - 0.058), max(abs(abs(m.x - 0.045) - 0.036) * 2.0 + m.y - 0.315, 0.225 - m.y));
    cat = min(cat, max(abs(length(m - vec2(-0.13, 0.05)) - 0.055) - 0.016, m.x + 0.09));
    dark = smoothstep(w.y, -w.y, cat);
  } else if (own(r * 29.0) > 0.66) { // a plant in its pot
    float leafs = 9.0;
    for (int i = 0; i < 5; i++) { float a = (float(i) - 2.0) * 0.52, l = 0.17 + 0.05 * own(r * 7.0 + float(i)); vec2 u = vec2(sin(a), cos(a)), v = m - vec2(0.0, 0.085); float y = clamp(dot(v, u), 0.0, l); leafs = min(leafs, length(v - u * y) - 0.030 * sin(3.1416 * clamp(y / l, 0.06, 0.96))); }
    dark = max(smoothstep(w.y, -w.y, leafs), step(abs(m.x), 0.05 + 0.12 * max(m.y, 0.0)) * step(m.y, 0.085)) * 0.86;
  }
  room *= 1.0 - 0.88 * dark * (1.0 - shop);
  if (own(r * 31.0) > 0.95 && shop < 0.5) room *= vec3(0.55, 0.80, 1.35) * (0.80 + 0.22 * sin(uFar.w * 7.0 + r * 50.0) * sin(uFar.w * 3.1)); // the light of a screen
  // by day, or when nobody is there: the sky lies on the glass
  float nv = max(-dot(I, N), 0.0);
  vec3 lit_ = c * mix(room * 1.06, vec3(0.80), fade), off = c * (0.55 + 0.35 * room) + uHaze * (0.05 + 0.75 * pow(1.0 - nv, 3.0));
  vec3 p = mix(off, lit_, on), frame = vec3(0.055, 0.050, 0.095) + c * 0.07 * on + uHaze * 0.06;
  float rim = max(smoothstep(0.050 + w.x, 0.050 - w.x, e.x), smoothstep(0.045 + w.y, 0.045 - w.y, e.y));
  float bar = (1.0 - shop) * max(smoothstep(0.020 + w.x, 0.020 - w.x, abs(q.x - 0.5)), smoothstep(0.018 + w.y, 0.018 - w.y, abs(q.y - (r < 0.5 ? 0.66 : 0.50))));
  p *= 1.0 - 0.45 * smoothstep(0.16, 0.05, 1.0 - q.y) * (1.0 - fade); // the shade of the lintel
  return mix(p, frame, max(rim, bar) * (1.0 - fade * 0.75));
}
`;

const SOLO_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in highp vec3 vS;
in vec3 vC;
in vec3 vN;
in vec3 vG;
in vec3 vR;
in highp vec3 vO;
in vec3 vL;
flat in vec2 vM;
uniform vec3 uSunC;
uniform sampler2D uDetail;
uniform vec4 uMoss;       // what grows (or lies) on stones and roofs: colour, how much
uniform float uFew;       // 2: a slow phone, without the fine drawing
out vec4 o;
${COMMON}
${STUFF}
${PANE}
void main() {
  highp vec3 way = vP - uEye;
  vec3 V = -normalize(way), N = normalize(vN);
  float lit = sunny(vS), f = pow(1.0 - max(dot(N, V), 0.0), 5.0), r = max(dot(reflect(-V, N), uSunTo), 0.0);
  vec3 c = (vM.x < 0.5 || uFew > 1.5 ? vC : abs(vM.x - 10.0) < 1.5 ? pane(vC, N, way) : stuff(vC, normalize(vL), way)) * mix(vec3(1.0), uCast.rgb, (1.0 - lit) * uCast.a * min(1.0, vG.x * 1.6) * (1.0 - vG.z));
  c += uSunC * vG.x * lit * (0.02 * pow(r, 12.0) + vG.y * (0.10 * pow(r, 40.0) + 0.9 * pow(r, 260.0))) + uHaze * f * (0.05 + 0.40 * vG.y) * (0.4 + 0.6 * vG.x);
  c = tone(haze(c, way));
  o = vec4(c + dith(), 1.0);
}`;

const COPY_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aCol;    // colour (root), own light
layout(location=3) in vec4 aWave;   // light of a sun from any side: five waves
layout(location=4) in float aWave5;
layout(location=5) in vec4 aSky;    // sky, high sky, floor, gloss
layout(location=6) in vec4 iAt;     // place, size
layout(location=7) in vec4 iTurn;   // turn (halves of a circle), lean, phase
layout(location=8) in vec4 iSee;    // sun (foot, head), sky (foot, head)
layout(location=9) in vec4 iMore;   // shade of its colour, strength of the wind, light from around, how much of it is there
layout(location=11) in vec4 aStuff; // what it is made of, which way its grain runs, a number of its own
uniform vec4 uLo;
uniform vec2 uBand;
uniform vec4 uMove;       // wind (-1: it goes along a way), hovering, wings, what else (floats, spins, turns, cheers, waves)
uniform float uYaw;       // turn of the sun
uniform vec4 uTime;       // clock, where the wind blows to (x, z), how loud it is on the stands
uniform vec3 uSunC;
uniform vec3 uTop;
uniform vec3 uLow;
out highp vec3 vP;
out highp vec3 vS;
out vec3 vC;
out vec3 vN;
out vec3 vG;
out vec3 vR;
out highp vec3 vO;
out vec3 vL;
flat out vec2 vM;
void main() {
  vR = abs(aStuff.x * 255.0 - 10.0) < 1.5 ? vec3(aStuff.yz, 0.0) : unoct((aStuff.yz * 255.0 - 128.0) / 127.0);
  vM = vec2(floor(aStuff.x * 255.0 + 0.5), fract(aStuff.w + iTurn.w * 7.0));
  vec3 q = uLo.xyz + aPos * uLo.w, n = unoct(aNrm), at = iAt.xyz;
  vO = q * iAt.w + iTurn.w * vec3(37.0, 0.0, 23.0);
  vL = n;
  float h = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), yaw = iTurn.x * 3.14159265, size = iAt.w * iMore.w, ph = iTurn.w * 6.2831853, t = uTime.x;
  float dye = 1.0;
  if (uMove.z != 0.0) { // birds: their wings, and a round in the air; butterflies: small rounds, quick wings
    float a = 0.75 * (0.25 + 0.75 * sin(t * mix(15.0, 7.0, uMove.z) + ph)) * smoothstep(-0.2, 0.5, sin(t * 0.6 + ph) + (1.0 - uMove.z) * 2.0), s = sin(a), c = cos(a), k = smoothstep(0.05, 0.12, abs(q.x));
    q = mix(q, vec3(q.x * c, q.y + abs(q.x) * s, q.z), k);
    float b = t * 0.11 / uMove.z * (1.0 + 0.4 * sin(ph * 3.0)) + ph, r = (9.0 + 5.0 * sin(ph * 2.0)) * uMove.z;
    at += vec3(sin(b) * r, (uMove.z < 1.0 ? 0.35 * sin(t * 2.3 + ph) + 0.25 * sin(t * 3.7 + ph * 3.0) : 1.2 * sin(t * 0.4 + ph)), cos(b) * r);
    yaw = b + 1.5708;
  }
  if (uMove.y != 0.0) at += vec3(1.6 * sin(t * 0.05 + ph), 0.9 * sin(t * 0.21 + ph), 1.6 * cos(t * 0.043 + ph));
  if (uMove.w == 2.0) { // the sails of a mill, a wheel: round its own middle
    float a = t * (0.55 + 0.35 * sin(ph * 5.0)) + ph, c = cos(a), s = sin(a);
    q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
    n.xy = vec2(n.x * c - n.y * s, n.y * c + n.x * s);
  } else if (uMove.w == 3.0) yaw += t * 0.5 + ph; // it turns where it stands
  else if (uMove.w == 4.0) { // those who watch: they hop, lean and look about; a wave runs through the rows; louder when somebody comes in
    float loud = uTime.w, wave = pow(max(sin(dot(at.xz, vec2(0.62, 0.41)) - t * 1.9), 0.0), 9.0), beat = abs(sin(t * (3.1 + 0.9 * sin(ph * 5.0)) + ph));
    float hop = beat * beat * (0.10 + 0.42 * loud) * (0.35 + 0.65 * step(0.0, sin(t * 0.7 + ph * 3.0) + loud * 1.5)) + wave * 0.55, f = q.y + 1.0, k = 1.0 + 0.10 * hop - 0.12 * (1.0 - beat) * loud;
    q = vec3(q.x / sqrt(k) + f * 0.10 * sin(t * 2.2 + ph * 2.0), f * k - 1.0, q.z / sqrt(k));
    at.y += hop * size;
    yaw += 0.30 * sin(t * 0.55 + ph * 5.0);
  } else if (uMove.w == 5.0) { // cloth on its pole: waves run from the pole to the free edge
    float far = smoothstep(0.03, 0.62, q.x), w = q.x * 6.5 + (q.y - 1.0) * 1.3 - t * 5.2 + ph, a = 0.115 * far, slope = a * 6.5 * cos(w);
    q.z += a * sin(w) + 0.05 * far * sin(t * 1.3 + ph);
    n = normalize(vec3(n.x - slope * n.z, n.y, n.z));
    dye = 1.0 + 0.30 * slope * sign(n.z);
  } else if (uMove.w == 6.0) { // a big wheel: slowly
    float a = t * 0.22, c = cos(a), s = sin(a);
    q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
    n.xy = vec2(n.x * c - n.y * s, n.y * c + n.x * s);
  } else if (uMove.w >= 7.0) { // rolls over the plain; a propeller
    float a = uMove.w == 7.0 ? -t * 2.6 : t * 31.0, c = cos(a), s = sin(a);
    q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
    n.xy = vec2(n.x * c - n.y * s, n.y * c + n.x * s);
  } else if (uMove.w != 0.0) {
    at.y += 0.10 * sin(t * 1.1 + ph) * size;
    float a = 0.07 * sin(t * 0.9 + ph * 2.0), c = cos(a), s = sin(a);
    q.xy = vec2(q.x * c - q.y * s, q.y * c + q.x * s);
  }
  if (uMove.x < 0.0) q.y += (iMore.y * 2.0 - 1.0) * q.z; // on its way up or down
  float c = cos(yaw), s = sin(yaw), up = q.y + 1.0;
  q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s);
  n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  q.xz += iTurn.yz * up;
  float gust = sin(dot(at.xz, uTime.yz) * 0.35 - t * 1.25), sway = max(uMove.x, 0.0) * iMore.y * up * up;
  q.xz += sway * (uTime.yz * (0.55 + 0.45 * gust) * (0.7 + 0.3 * sin(t * 2.3 + ph)) + 0.35 * vec2(sin(t * 1.7 + ph), cos(t * 1.9 + ph * 1.7)));
  vP = at + q * size;
  vec3 alb = aCol.rgb * aCol.rgb * (0.5 + iMore.x) * dye;
  float a = uYaw - yaw, ca = cos(a), sa = sin(a);
  float sun = max(uBand.x * aWave.x + uBand.y * (aWave.y * ca + aWave.z * sa + aWave.w * (ca * ca - sa * sa) + aWave5 * 2.0 * sa * ca), 0.0) * 1.25 * mix(iSee.x, iSee.y, h);
  float sky = 1.25 * mix(iSee.z, iSee.w, h), hid = 1.0 - aSky.x;
  vec3 E = uSunC * sun + (uLow * (aSky.x - aSky.y) + uTop * aSky.y) * sky + 2.0 * iMore.z * iMore.z * hid * mix(vec3(1.0), alb / max(max(alb.r, max(alb.g, alb.b)), 0.05), 0.5);
  E += E * alb * max(hid - aSky.z, 0.0) * 0.6;
  vC = alb * (E + aCol.a * 1.6);
  vG = vec3(clamp(sun, 0.0, 1.0), aSky.w, aCol.a);
  vN = n;
  vS = (uSunView * vec4(vP + n * 0.05, 1.0)).xyz * 0.5 + 0.5;
  put(vP);
}`;

const SEA_VERT = `${HEAD}
layout(location=0) in vec4 aPos;
uniform vec4 uAt;         // middle, height, how wide
out highp vec3 vP;
void main() {
  vP = vec3(uAt.x + aPos.x * uAt.w, uAt.z, uAt.y + aPos.y * uAt.w);
  put(vP);
}`;

const SEA_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
uniform sampler2D uGrain;
uniform sampler2D uDepth;
uniform vec4 uBox;
uniform vec3 uAir[6];
uniform vec3 uSunC;
uniform vec3 uWater[3];   // near the shore, further, deep
uniform vec4 uBank;       // colour of the land all round that lies on the water, how clear the water is
uniform float uLava;      // this is no water
out vec4 o;
${COMMON}
vec3 sky(float y) {
  vec3 c = mix(uAir[0], uAir[2], smoothstep(0.0, 0.12, y));
  c = mix(c, uAir[3], smoothstep(0.08, 0.28, y));
  return mix(c, uAir[4], smoothstep(0.22, 0.7, y));
}
void main() {
  highp vec3 way = vP - uEye;
  float d = length(way), t = uFar.w;
  highp vec2 at = (vP.xz - uBox.xy) / (uBox.zw - uBox.xy);
  vec2 e = abs(at - 0.5);
  float out_ = smoothstep(0.40, 0.5, max(e.x, e.y)), k = mix(texture(uDepth, at).r, 1.0, out_), deep = k * k;
  if (uLava > 0.0) {   // lava: plates of dark crust that drift, fire in the cracks between them, bright along the rocks
    highp vec2 q = vP.xz * 0.20 + vec2(sin(vP.z * 0.21 + t * 0.25), sin(vP.x * 0.17 - t * 0.2)) * 0.45;
    highp vec2 id = floor(q), f = fract(q);
    float one = 9.0, two = 9.0, who = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      highp vec2 c = id + vec2(x, y);
      highp vec3 h = fract(sin(vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(113.5, 271.9)))) * 43758.5453);
      float r = length(vec2(x, y) + 0.5 + 0.4 * sin(h.xy * 6.3 + t * 0.35) - f);
      if (r < one) { two = one; one = r; who = h.z; } else two = min(two, r);
    }
    float edge = two - one + 0.12 * (texture(uGrain, vP.xz * 0.21).w - 0.5), soft = max(fwidth(q.x) + fwidth(q.y), 0.01);
    float crack = 1.0 - smoothstep(0.08, 0.20 + soft, edge);
    float boil = texture(uGrain, vP.xz * 0.06 + vec2(0.012, 0.008) * t).w;
    vec3 crust = vec3(0.10, 0.015, 0.02) * (0.6 + 0.9 * who) + vec3(0.55, 0.05, 0.0) * smoothstep(0.55, 0.0, edge) * (0.4 + boil);
    vec3 fire = mix(vec3(1.7, 0.30, 0.02), vec3(2.3, 1.35, 0.20), smoothstep(0.10, 0.0, edge));
    vec3 c = mix(crust, fire, max(crack, smoothstep(0.60, 0.74, boil)) * (0.85 + 0.15 * sin(t * 2.0 + who * 30.0)));
    c = mix(c, vec3(2.3, 1.5, 0.30), smoothstep(0.20, 0.02, k + (boil - 0.5) * 0.2) * (1.0 - out_));
    c = tone(haze(c, way));
    o = vec4(c + dith(), 1.0);
    return;
  }
  vec3 V = -way / d;
  vec4 a = texture(uGrain, vP.xz * 0.045 + vec2(0.011, 0.007) * t), b = texture(uGrain, vP.zx * 0.11 + vec2(-0.017, 0.013) * t), g = texture(uGrain, vP.xz * 0.37 + vec2(0.03, -0.041) * t);
  float calm = 1.0 / (1.0 + d * 0.030);
  vec2 n = (a.xz - 0.5) * 0.55 + (b.xz - 0.5) * 0.45 + (g.xz - 0.5) * 0.30 * calm;
  vec3 N = normalize(vec3(n.x * 0.55, 1.0, n.y * 0.55));
  float nv = max(dot(N, V), 0.02), f = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 c = mix(uWater[0], uWater[1], smoothstep(0.02, 0.38, deep));
  c = mix(c, uWater[2], smoothstep(0.30, 1.0, deep));
  c *= 0.86 + 0.42 * (a.w + b.w - 1.0) + 0.25 * max(n.x, 0.0);
  float s = max(dot(R, uSunTo), 0.0);
  // the sky lies on it, heaps of clouds in it, and low down the land all round
  vec3 up = sky(max(R.y, 0.0));
  vec2 cq = R.xz / (max(R.y, 0.0) + 0.22);
  float heap = smoothstep(0.50, 0.72, 0.62 * texture(uGrain, cq * 0.085 + 0.13 + t * 0.0007).w + 0.38 * texture(uGrain, cq * 0.23 + 0.41).w);
  up = mix(up, uSunC * 0.50 + up * 0.25, heap * 0.55 * smoothstep(0.03, 0.20, R.y));
  up = mix(up, uBank.rgb, 0.85 * smoothstep(0.20 + 0.10 * (a.w - 0.5), 0.03, R.y));
  c = mix(c, up, min(f, 0.78));
  // the sun behind a wave shines through its back
  c += uWater[0] * uSunC * 0.16 * uBank.w * smoothstep(0.02, 0.30, n.x * uSunTo.x + n.y * uSunTo.z) * calm;
  float spark = pow(max(dot(normalize(vec3(n.x * 1.6 + (g.y - 0.5) * 0.9, 1.0, n.y * 1.6 + (g.w - 0.5) * 0.9)), normalize(V + uSunTo)), 0.0), 220.0);
  spark *= smoothstep(0.50, 0.66, texture(uGrain, vP.xz * 1.37 + vec2(0.09, -0.07) * t).w * 0.6 + texture(uGrain, vP.zx * 2.9 - vec2(0.05, 0.11) * t).y * 0.4);
  c += uSunC * (0.35 * pow(s, 60.0) + 3.4 * spark * calm);
  // waves that run up the shore, and foam that breaks into lace
  float lace = a.w * 0.5 + b.w * 0.3 + g.w * 0.2, run = 0.5 + 0.5 * sin(t * 0.75 + a.y * 7.0);
  // light that dances on the ground under it: a net of bright lines
  vec2 nq = vP.xz * 0.23 + n * 0.10;
  float n1 = texture(uGrain, nq + vec2(0.017, 0.011) * t).w, n2 = texture(uGrain, nq.yx * 1.31 + 0.37 - vec2(0.013, -0.019) * t).w, net = 1.0 - smoothstep(0.0, 0.085, abs(n1 - n2));
  vec3 dance = uSunC * (net * net * 0.30 + 0.05) * smoothstep(0.02, 0.09, k) * smoothstep(0.62, 0.16, k) * (1.0 - out_) * smoothstep(60.0, 12.0, d) * uBank.w;
  float rim = smoothstep(0.155 + 0.05 * run, 0.02, k + (lace - 0.5) * 0.22), second = smoothstep(0.035, 0.0, abs(k - 0.27 - 0.07 * run + (lace - 0.5) * 0.18)) * smoothstep(0.42, 0.60, lace);
  float foam = clamp(rim + second * 0.75, 0.0, 1.0) * (1.0 - out_);
  c = mix(c, vec3(0.93, 0.97, 1.0), foam * 0.85);
  float al = mix(0.10, 0.93, smoothstep(0.0, 0.62, deep));
  al = max(max(al, f), foam * 0.85) * smoothstep(0.0, 0.03, k + out_);
  c = tone(haze(c, way));
  float far = uFar.z * (1.0 - exp(-pow(d * uFar.x, uFar.y)));
  al = max(al, far);
  o = vec4((c + dith()) * al + dance * (1.0 - foam) * (1.0 - 0.6 * f) * uWater[0], al);
}`;

/** Detail from near, 512 x 512, repeats: blades of grass, sand, stones of the asphalt, the grain of wood (255 / 2 = no change). */
export function detail(): Uint8Array {
  const steps = detailSteps();
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** The same in small steps: every `yield` is a good moment to let the game go on. */
export function* detailSteps(): Generator<void, Uint8Array> {
  const N = 512;
  let seed = 71;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layer = (cells: number, stretch = 1): Float32Array => {
    const cy = Math.max(1, Math.round(cells / stretch));
    const v = Float32Array.from({ length: cells * cy }, rnd);
    const out = new Float32Array(N * N);
    const e = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) {
      const q = (y * cy) / N;
      const j = Math.floor(q);
      const b = e(q - j);
      for (let x = 0; x < N; x++) {
        const p = (x * cells) / N;
        const i = Math.floor(p);
        const a = e(p - i);
        const at = (k: number, l: number) => v[((i + k) % cells) + cells * ((j + l) % cy)];
        out[x + N * y] = (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b - 0.5;
      }
    }
    return out;
  };
  const A = layer(9);
  yield;
  const B = layer(26);
  yield;
  const C = layer(70);
  yield;
  const D = layer(190);
  yield;
  const W = layer(6, 0.06);
  yield;
  const W2 = layer(20, 0.12);
  yield;
  // blades: short strokes, light over dark
  const grass = new Float32Array(N * N).fill(0.36);
  for (let i = 0; i < 9000; i++) {
    const [x, y, l, a, v] = [rnd() * N, rnd() * N, 7 + rnd() * 15, -Math.PI / 2 + (rnd() - 0.5) * 1.5, 0.22 + (i / 9000) * 0.42 + rnd() * 0.26];
    for (let k = 0; k < l; k += 0.6) {
      const w = 1.5 * (1 - k / l);
      const [px, py] = [x + Math.cos(a + k * 0.03) * k, y + Math.sin(a + k * 0.03) * k];
      for (let q = -w; q <= w; q += 0.7) grass[((Math.round(px + q) + N * 2) % N) + N * ((Math.round(py) + N * 2) % N)] = v * (0.72 + 0.28 * (k / l));
    }
  }
  yield;
  const px = new Uint8Array(N * N * 4);
  const put = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < N * N; i++) {
    if (i === (N * N) >> 1) yield;
    const grit = rnd();
    px[i * 4] = put(grass[i] + A[i] * 0.22);
    px[i * 4 + 1] = put(0.5 + A[i] * 0.34 + B[i] * 0.30 + C[i] * 0.16 + (grit > 0.985 ? 0.24 : grit < 0.02 ? -0.26 : (grit - 0.5) * 0.10));
    px[i * 4 + 2] = put(0.5 + D[i] * 0.62 + C[i] * 0.36 + B[i] * 0.16 + (grit > 0.97 ? 0.30 : grit < 0.03 ? -0.22 : 0));
    px[i * 4 + 3] = put(0.5 + W[i] * 0.55 + W2[i] * 0.45 + D[i] * 0.12);
  }
  return px;
}

/** Soft unrest that repeats, 128 x 128: slope (x, y, z) and height. */
function grain(): Uint8Array {
  const N = 128;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layer = (cells: number): ((x: number, y: number) => number) => {
    const v = Float32Array.from({ length: cells * cells }, rnd);
    const e = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
    return (x, y) => {
      const [px, py] = [((((x % N) + N) % N) * cells) / N, ((((y % N) + N) % N) * cells) / N];
      const [i, j] = [Math.floor(px), Math.floor(py)];
      const [a, b] = [e(px - i), e(py - j)];
      const at = (k: number, l: number) => v[((i + k) % cells) + cells * ((j + l) % cells)];
      return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b - 0.5;
    };
  };
  const [A, B, C, D] = [layer(5), layer(11), layer(23), layer(47)];
  const h = (x: number, y: number) => A(x, y) * 1.0 + B(x, y) * 0.62 + C(x, y) * 0.34 + D(x, y) * 0.18;
  const px = new Uint8Array(N * N * 4);
  const put = (v: number) => Math.max(0, Math.min(255, Math.round((v + 0.5) * 255)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([put((h(x + 1, y) - h(x - 1, y)) * 2.2), put(B(x, y)), put((h(x, y + 1) - h(x, y - 1)) * 2.2), put(h(x, y) * 0.62)], (x + N * y) * 4);
  return px;
}

/** The heights of the ground as directions (x, z) and as how much a place stands out of what is round it. */
function shape(rise: Uint16Array, green: { map: [number, number]; rise: [number, number] }, box: readonly number[]): Uint8Array {
  const [w, h] = green.map;
  const k = green.rise[1] / 65535;
  const [dx, dz] = [(2 * (box[2] - box[0])) / (w - 1), (2 * (box[3] - box[1])) / (h - 1)];
  const out = new Uint8Array(w * h * 4);
  const at = (x: number, y: number) => rise[Math.max(0, Math.min(w - 1, x)) + w * Math.max(0, Math.min(h - 1, y))] * k;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = -(at(x + 1, y) - at(x - 1, y)) / dx;
    const b = -(at(x, y + 1) - at(x, y - 1)) / dz;
    const l = 1 / Math.sqrt(1 + a * a + b * b);
    const mid = (at(x + 3, y) + at(x - 3, y) + at(x, y + 3) + at(x, y - 3)) / 4;
    const o = (x + w * y) * 4;
    out[o] = Math.round((a * l * 0.5 + 0.5) * 255);
    out[o + 1] = Math.round((b * l * 0.5 + 0.5) * 255);
    out[o + 2] = Math.max(0, Math.min(255, Math.round((0.5 + (at(x, y) - mid) * 0.45) * 255)));
    out[o + 3] = 255;
  }
  return out;
}

interface Tile {
  from: number;
  n: number;
  base: number;
  lo: V3;
  hi: V3;
}

interface Kind {
  name: string;
  /** Per size: arrays of points, indices, how many. */
  lods: { vao: WebGLVertexArrayObject; n: number; buf: WebGLBuffer; room: number }[];
  lo: number[];
  band: [number, number];
  move: [number, number, number, number];
  from: number;
  n: number;
  /** Size of one of them (radius over its middle), and how far away it is still drawn (0: always). */
  reach: number;
  high: number;
  fades: number;
  /** Its leaves are pictures: how large on the screen it is when its sizes change. */
  leaf: [number, number] | null;
}

/** The green between blossoms, and of the needles under the snow. */
const STEM: Record<string, string> = { snow: '#1E4A3A', sweet: '#6CC592', city: '#2E6A4E', canyon: '#7C8E4C' };
/** What grows or lies on stones and roofs, land by land, and how much of it. */
const MOSS: Record<string, [string, number]> = { mill: ['#7FA03C', 0.55], jungle: ['#6E9A34', 1], beach: ['#8AA84A', 0.3], snow: ['#F4F8FF', 1], garden: ['#7FA03C', 0.55] };
/** Steep ground is grown rock: how much of it one sees, how much lies on its ledges. */
const ROCK: Record<string, [number, number]> = { jungle: [1, 0.9], mill: [0.9, 0.5], beach: [0.9, 0.35], snow: [1, 0.8], garden: [0.9, 0.5] };
/** What lies at the edges of the road, land by land. */
const DUST: Record<string, string> = { beach: '#DCC596', mill: '#A08A5E', snow: '#EEF4FC', canyon: '#C47C4E', sweet: '#F2C4A0', jungle: '#7E6E46', city: '#3A3C50', garden: '#A08A5E' };

/** Bare ground from near: ripples, stones, tiles, puddles. */
const SOIL: Record<string, [number, number, number, number]> = { canyon: [0.9, 1, 0, 0], beach: [1, 0.45, 0, 0], mill: [0, 0.7, 0, 0], jungle: [0, 0.9, 0, 0], manor: [0, 0.8, 1, 0.6], castle: [0, 0.7, 1, 0], clouds: [0, 0.4, 0, 0], snow: [0.55, 0, 0, 0], city: [0, 0, 1, 1], garden: [0, 0.7, 0, 0] };

const COPY = 32;
/** Plants in the order of their distance (number, distance, ...), used again for every picture. */
/** Which plants stand how near: number and distance by turns. They keep their room from picture to picture (nothing to clear away). */
const RINGS = Array.from({ length: 5 }, () => ({ n: 0, v: new Float64Array(512) }));
/** How a thing that stands there many times moves (COPY_VERT: uMove.w). */
const WAYS: Record<string, number> = { float: 1, spin: 2, turn: 3, cheer: 4, flag: 5, wheel: 6, roll: 7, propeller: 8 };

/** All programs of a circuit, for the test that looks whether every chip understands them (tools/view/shaders.py). */
export const SHADERS = (): Record<string, [string, string]> => ({
  road: [ROAD_VERT, ROAD_FRAG],
  ground: [GROUND_VERT, GROUND_FRAG],
  fall: [FALL_VERT, FALL_FRAG],
  solo: [SOLO_VERT, SOLO_FRAG],
  copy: [COPY_VERT, SOLO_FRAG],
  sea: [SEA_VERT, SEA_FRAG],
  leaf: [leafVert(HEAD), leafFrag(COMMON)],
  turf: [turfVert(HEAD), turfFrag(COMMON)],
  sky: [SKY_VERT, skyFrag(TONE)],
  deep: [SKY_VERT, deepFrag(TONE)],
  planet: [PLANET_VERT, planetFrag(TONE)],
  cloud: [CLOUD_VERT, cloudFrag(TONE)],
  ridge: [RIDGE_VERT, ridgeFrag(TONE)],
  town: [RIDGE_VERT, townFrag(TONE)],
  beam: [BEAM_VERT, BEAM_FRAG],
});

export class Course3D {
  alpha = 1;
  readonly info: CourseInfo;
  readonly road: Road;
  /** The line of the race: how far right of the middle one drives best (per sample). */
  line: Float32Array;
  readonly stats = { triangles: 0, calls: 0, copies: 0 };
  /** Solid things of the race, before the land: cars, items. Glass and light: at the end. */
  solid: (view: Float32Array, shift: [number, number], eye: V3, time: number) => void = () => {};
  light: (view: Float32Array, shift: [number, number], eye: V3, time: number) => void = () => {};
  /** Draws what throws a moving shadow (the picture of the sun is bound). */
  cast: ((sunView: Float32Array) => void) | null = null;
  /** Middle of that picture, half its width. */
  shadeAt: [number, number, number, number] = [0, 0, 0, 9];
  readonly sunView = new Float32Array(16);
  readonly air: Air;
  /** How much a slow phone leaves out: 0 nothing, 2 most small things. */
  thin: 0 | 1 | 2 = 0;
  readonly look: Look;
  freed = false;
  private readonly progs: Record<string, Prog> = {};
  private readonly tex: Record<string, WebGLTexture> = {};
  private readonly bufs: WebGLBuffer[] = [];
  private readonly vaos: Record<string, WebGLVertexArrayObject> = {};
  private tiles: Tile[] = [];
  private solos: Tile[] = [];
  /** The same with fewer triangles, for tiles far away. */
  private solosFar: Tile[] = [];
  private roadTiles: Tile[] = [];
  private kinds: Kind[] = [];
  /** How many heaps of clouds there are. */
  private heaps = 0;
  /** The grass, where a land has some. */
  private turf: Turf | null = null;
  /** How strongly the wind blows. */
  wind = 1;
  /** Plants: which of their sizes is shown, and since when (a new one comes in while the old one goes, a quarter of a second long). */
  private shownAs = new Uint8Array(0);
  private since = new Float32Array(0);
  private seenAt = new Float32Array(0);
  private copyRaw = new Uint32Array(0);
  private copyAt = new Float32Array(0);
  private copyYaw = new Int16Array(0);
  private copyByte = new Uint8Array(0);
  /** How large the copies are when they are there. */
  private sizes = new Float32Array(0);
  /** The first of every ride: where it is, which way it looks, its size (0: away). */
  heads = new Float32Array(0);
  /** How much those on the stands cheer (0 to 1). */
  loud = 0;
  private staging = new Uint32Array(0);
  private shade: { fb: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private built = false;
  private shares: { w: number; h: number; v: Uint8ClampedArray } | null = null;
  private readonly planes = new Float32Array(24);
  private readonly next = new Float32Array(16);
  private readonly airs: number[];
  private readonly undo: () => void;

  constructor(
    readonly gl: WebGL2RenderingContext,
    private readonly course: Course,
  ) {
    const info = (this.info = course.info);
    this.road = new Road(course.get('track') as Float32Array, info.L, info.ramps, info.parts.frame ? (course.get('frame') as Float32Array) : undefined);
    this.line = new Float32Array(info.n);
    const l = info.light;
    this.airs = airOf(l.sky);
    const sky = (i: number): V3 => this.airs.slice(i * 3, i * 3 + 3) as V3;
    const times = (a: readonly number[], k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
    // the same light for the cars and for the toys that drive them
    this.air = { sunTo: l.dir, sun: l.sun, sky: [sky(1), sky(3), sky(5)], ground: [0.42, 0.40, 0.33], cloud: [0.96, 0.97, 1.0], top: times(l.top, 0.98), low: times(l.low, 0.86), room: [0, 0, 0] };
    // by night the lamps and signs light up the cars from all sides
    // by the light of a great moon: silver blue from all round, so that everything is seen
    if (info.moon) Object.assign(this.air, { sun: times([0.82, 0.90, 1], Math.max(...l.sun) * 2.6), top: times([0.55, 0.70, 1.0], 0.80), low: times([0.45, 0.45, 0.85], 0.55), sky: [times([0.55, 0.70, 1.0], 0.9), times([0.30, 0.42, 0.95], 0.8), times([0.14, 0.22, 0.60], 0.7)], ground: [0.14, 0.18, 0.30], cloud: [0.55, 0.65, 0.95] });
    else if (info.night) Object.assign(this.air, { sun: times([1, 0.92, 0.86], Math.max(...l.sun) * 4.2), top: times([0.62, 0.55, 1.0], 0.62), low: times([1.0, 0.42, 0.86], 0.34), sky: [times([1.0, 0.34, 0.78], 0.9), times([0.42, 0.34, 1.0], 0.7), times([0.12, 0.55, 1.0], 0.55)], ground: [0.10, 0.12, 0.26], cloud: [0.9, 0.5, 1.0] });
    const at = (d: V3, r: number): V3 => [d[0] * r, d[1] * r, d[2] * r];
    const back: V3 = [-l.dir[0] * 0.8, 0.5, -l.dir[2] * 0.8];
    const side: V3 = [l.dir[2], 0.45, -l.dir[0]];
    const m = Math.max(...l.sun);
    this.look = {
      lamps: [
        { at: at(l.dir, 6.6), side: 2.4, watts: 430, color: times(l.sun, 1 / m) },
        { at: at(side, 5.2), side: 3.6, watts: 90, color: lin('#D9E8FF') },
        { at: at(back, 5.4), side: 2.4, watts: 190, color: lin('#FFFFFF') },
      ],
      skyTop: lin('#EAF4FF'),
      skyLow: lin('#D8D2C0'),
      sky: 0.72,
      floor: lin('#A8A08A'),
      wall: 30,
    };
    const c = gl.canvas as HTMLCanvasElement;
    const lost = () => this.forget();
    c.addEventListener('webglcontextlost', lost);
    this.undo = () => c.removeEventListener('webglcontextlost', lost);
  }

  get ready(): boolean {
    return !this.freed && this.built;
  }

  private buffer(data: ArrayBufferView, target: number = this.gl.ARRAY_BUFFER, use: number = this.gl.STATIC_DRAW): WebGLBuffer {
    const { gl } = this;
    const b = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data as Uint8Array<ArrayBuffer>, use);
    this.bufs.push(b);
    return b;
  }

  private picture(name: string, src: TexImageSource | { w: number; h: number; data: Uint8Array; one?: boolean }, repeat: boolean, mip = true): void {
    const { gl } = this;
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if ('data' in src && 'w' in src) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (src.one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, src.w, src.h, 0, gl.RED, gl.UNSIGNED_BYTE, src.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, src.w, src.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src as TexImageSource);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat && name !== 'road' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    const fine = gl.getExtension('EXT_texture_filter_anisotropic');
    if (fine && mip) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 6);
    this.tex[name] = t;
  }

  private prog(name: string, vert: string, frag: string): Prog {
    const { gl } = this;
    let q = this.progs[name];
    if (q) return q;
    const p = program(gl, vert, frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`circuit, ${name}: ` + gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    q = this.progs[name] = { p, u: places(gl, p) };
    return q;
  }

  /** How much of the sun gets to a place of the road (0 to 1). */
  sunOn(s: number, u: number, hw: number): number {
    const S = this.shares;
    if (!S) return 1;
    const x = Math.min(S.w - 1, Math.floor((this.road.wrap(s) / this.info.L) * S.w));
    const y = Math.min(S.h - 1, Math.max(0, Math.floor((Math.max(-0.97, Math.min(0.97, u / hw)) * 0.5 + 0.5) * S.h)));
    return S.v[(x + S.w * y) * 4 + 1] / 255;
  }

  /** Reads the lower half of the picture of the road. */
  private readShares(): void {
    try {
      const p = this.course.road as { width: number; height: number } & CanvasImageSource;
      const c = document.createElement('canvas');
      const h = (c.height = p.height / 2);
      const w = (c.width = p.width);
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) return;
      g.drawImage(p, 0, h, w, h, 0, 0, w, h);
      this.shares = { w, h, v: g.getImageData(0, 0, w, h).data };
    } catch {
      this.shares = null;
    }
  }

  /** Everything goes to the chip. */
  build(): boolean {
    const { gl, course, info } = this;
    if (gl.isContextLost()) return false;
    if (!this.shares) this.readShares();
    this.picture('ground', course.ground, false);
    this.picture('mask', course.mask, false);
    this.picture('road', course.road, true);
    this.picture('detail', { w: 512, h: 512, data: detail() }, true);
    this.picture('grain', { w: 128, h: 128, data: grain() }, true);
    if (info.green && course.leaves) this.tex.leaves = fuse(gl, (n, v, f) => this.prog(n, v, f), course.leaves, course.leaves.width < info.green.sheet.w ? halved(info.green.sheet) : info.green.sheet);
    if (info.green && info.parts.rise) this.picture('shape', { w: info.green.map[0], h: info.green.map[1], data: shape(course.get('rise') as Uint16Array, info.green, info.box) }, false);
    if (course.clouds) {
      this.tex.clouds = fuse(gl, (n, v, f) => this.prog(n, v, f), course.clouds, course.clouds.width < CLOUDS.w ? halved(CLOUDS) : CLOUDS);
      const h = heaps(info.id, info.light.dir, info.clouds ?? {});
      this.heaps = h.n;
      this.flock('clouds', h.data, [4, 4]);
    }
    if (course.deep) this.picture('deep', course.deep, true);
    this.picture('dark', { w: 1, h: 1, data: new Uint8Array([0, 0, 0, 255]) }, false, false);
    if (info.beams?.length) this.flock('beams', new Float32Array(info.beams.flat()), [4, 2]);
    if (info.sea !== null) this.picture('depth', { w: 256, h: 256, data: course.get('depth') as Uint8Array, one: true }, false, false);
    const vao = (name: string): WebGLVertexArrayObject => {
      const v = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(v);
      this.vaos[name] = v;
      return v;
    };
    const attr = (i: number, n: number, type: number, norm: boolean, stride = 0, off = 0, div = 0) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, norm, stride, off);
      if (div) gl.vertexAttribDivisor(i, div);
    };
    const box = (t: number[], o: number): [V3, V3] => [t.slice(o, o + 3) as V3, t.slice(o + 3, o + 6) as V3];
    // the ground
    vao('ground');
    this.buffer(course.get('groundPos'));
    attr(0, 3, gl.UNSIGNED_SHORT, true);
    this.buffer(course.get('groundIdx'), gl.ELEMENT_ARRAY_BUFFER);
    this.tiles = info.tiles.map((t) => ({ base: t[0], from: t[2], n: t[3], lo: box(t, 4)[0], hi: box(t, 4)[1] }));
    // the points of a tile begin anew: its indices are moved to where they are (WebGL knows no first point)
    this.rebase('ground', this.tiles, course.get('groundIdx') as Uint16Array);
    if (info.solo) {
      vao('solo');
      this.buffer(course.get('soloPos'));
      attr(0, 3, gl.UNSIGNED_SHORT, true);
      this.buffer(course.get('soloNrm'));
      attr(1, 2, gl.BYTE, true);
      this.buffer(course.get('soloCol'));
      attr(2, 3, gl.UNSIGNED_BYTE, true);
      this.buffer(course.get('soloSee'));
      attr(3, 3, gl.UNSIGNED_BYTE, true);
      if (info.parts.soloStuff) {
        this.buffer(course.get('soloStuff'));
        attr(11, 4, gl.UNSIGNED_BYTE, true);
      }
      this.solos = info.soloTiles.map((t) => ({ base: t[0], from: t[2], n: t[3], lo: box(t, 4)[0], hi: box(t, 4)[1] }));
      const near = course.get('soloIdx') as Uint16Array;
      this.solosFar = info.parts.soloFar ? info.soloTiles.map((t, i) => ({ ...this.solos[i], from: near.length + t[10], n: t[11] })) : [];
      this.rebase('solo', [...this.solos, ...this.solosFar], near, info.parts.soloFar ? (course.get('soloFar') as Uint16Array) : undefined);
    }
    this.pave();
    this.copies();
    if (info.green?.map[0] && this.tex.leaves) {
      this.turf ??= new Turf(info.green, info.box, course.get('green') as Uint8Array, course.get('rise') as Uint16Array);
      this.turf.build(gl, (b) => this.bufs.push(b));
    }
    // sky (a cube around the eye) and sea (a square)
    vao('cube');
    const q = [-1, 1];
    this.buffer(new Float32Array(q.flatMap((z) => q.flatMap((y) => q.flatMap((x) => [x * 9, y * 9, z * 9, 1])))));
    attr(0, 4, gl.FLOAT, false);
    this.buffer(new Uint16Array([0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 3, 7, 1, 7, 5]), gl.ELEMENT_ARRAY_BUFFER);
    if (info.ridges?.length || info.town) {
      vao('ridge');
      this.buffer(new Float32Array(Array.from({ length: 97 }, (_, i) => [i / 96, 0, i / 96, 1]).flat()));
      attr(0, 2, gl.FLOAT, false);
    }
    if (info.falls?.length) {
      vao('fall');
      this.buffer(new Float32Array(Array.from({ length: 13 }, (_, i) => [-1, i / 12, 0, 1, 1, i / 12, 0, 1]).flat()));
      attr(0, 4, gl.FLOAT, false);
    }
    vao('square');
    this.buffer(new Float32Array([-1, -1, 0, 1, 1, -1, 0, 1, -1, 1, 0, 1, 1, 1, 0, 1]));
    attr(0, 4, gl.FLOAT, false);
    gl.bindVertexArray(null);
    // the picture of the sun
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.shade = { fb, tex: t };
    this.built = true;
    return true;
  }

  /** One flat thing, many times: `sizes` = how many numbers each of its attributes has. */
  private flock(name: string, data: Float32Array, sizes: number[]): void {
    const { gl } = this;
    const v = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(v);
    this.vaos[name] = v;
    this.buffer(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer(data);
    const wide = sizes.reduce((a, b) => a + b, 0) * 4;
    let off = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, wide, off);
      gl.vertexAttribDivisor(i + 1, 1);
      off += n * 4;
    });
    gl.bindVertexArray(null);
  }

  /** Indices that count from the first point of all: 32 bits. */
  private rebase(name: string, tiles: Tile[], idx: Uint16Array, more?: Uint16Array): void {
    const n = idx.length;
    const all = new Uint32Array(n + (more?.length ?? 0));
    for (const t of tiles) for (let i = t.from; i < t.from + t.n; i++) all[i] = (i < n ? idx[i] : (more as Uint16Array)[i - n]) + t.base;
    this.gl.bindVertexArray(this.vaos[name]);
    this.buffer(all, this.gl.ELEMENT_ARRAY_BUFFER);
  }

  /** The road: a strip with edges that go down, in pieces of 16 units; ramps and pads on it. */
  private pave(): void {
    const { gl, road, info } = this;
    const F = 14;
    const cols = 11;
    const n = road.n;
    const out: number[] = [];
    const idx: number[] = [];
    const w = spot();
    /** A point beside the middle: (u, h), what it is (kind and three numbers), which way it looks. */
    const point = (s: number, u: number, h: number, kind: readonly number[], up: readonly number[]) => {
      for (let q = 0; q < 3; q++) out.push(w.p[q] + w.R[q] * u + w.N[q] * h);
      out.push(s, u, w.hw, this.line[Math.floor(road.wrap(s) / road.ds) % n], ...kind, ...up);
      return out.length / F - 1;
    };
    this.roadTiles = [];
    const piece = (from: number) => {
      const t: Tile = { base: 0, from, n: idx.length - from, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] };
      for (let i = from; i < idx.length; i++) for (let q = 0; q < 3; q++) {
        const v = out[idx[i] * F + q];
        t.lo[q] = Math.min(t.lo[q], v - 0.3);
        t.hi[q] = Math.max(t.hi[q], v + 0.3);
      }
      this.roadTiles.push(t);
    };
    for (let i = 0; i <= n; i++) {
      const s = i * road.ds;
      const j = i % n;
      road.at(j * road.ds, w);
      const o = j * ROW;
      const [kl, kr] = [road.row[o + 9], road.row[o + 10]];
      const skirt = w.kind > 0.5 ? 0.16 : 0.34;
      // across: [right of the middle, height, 1 = side of the road]
      const lift = (k: number) => 0.055 * Math.min(1, k * 2);
      const X: [number, number, number][] = [
        [-w.hw - 0.05, -skirt, 1], [-w.hw, lift(kl), 0], [-w.hw + 0.38, 0, 0], [-w.hw * 0.62, 0, 0], [-w.hw * 0.3, 0, 0], [0, 0, 0],
        [w.hw * 0.3, 0, 0], [w.hw * 0.62, 0, 0], [w.hw - 0.38, 0, 0], [w.hw, lift(kr), 0], [w.hw + 0.05, -skirt, 1],
      ];
      for (const [u, h, side] of X) point(s, u, h, [w.kind, kl, kr, side], w.N);
    }
    const step = Math.max(1, Math.round(16 / road.ds));
    for (let i = 0; i < n; i += step) {
      const from = idx.length;
      for (let q = i; q < Math.min(n, i + step); q++) for (let c = 0; c + 1 < cols; c++) {
        const [a, b] = [q * cols + c, (q + 1) * cols + c];
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
      piece(from);
    }
    /** A strip along the road: at every step a row of points. */
    const strip = (rows: number[][]) => {
      for (let i = 0; i + 1 < rows.length; i++) for (let c = 0; c + 1 < rows[i].length; c++) {
        const [a, b, d, e] = [rows[i][c], rows[i][c + 1], rows[i + 1][c], rows[i + 1][c + 1]];
        idx.push(a, b, e, a, e, d);
      }
    };
    for (const r of road.ramps) {
      const from = idx.length;
      const m = 8;
      const slope = r.h / r.l;
      const [c, d] = [1 / Math.hypot(1, slope), slope / Math.hypot(1, slope)];
      const [top, left, right, back]: number[][][] = [[], [], [], []];
      for (let i = 0; i <= m; i++) {
        const t = i / m;
        const s = r.s + r.l * t;
        road.at(s, w);
        const up = [0, 1, 2].map((q) => w.N[q] * c - w.T[q] * d);
        const h = r.h * t + 0.012;
        top.push([-1, -0.87, -0.4, 0, 0.4, 0.87, 1].map((x) => point(s, r.u + x * r.w, h, [2, t, x, 0], up)));
        left.push([-0.1, h].map((y) => point(s, r.u - r.w, y, [2, t, -1, 1], w.R.map((q) => -q))));
        right.push([h, -0.1].map((y) => point(s, r.u + r.w, y, [2, t, 1, 1], w.R)));
        if (i === m) for (const y of [h, -0.1]) back.push([-1, 1].map((x) => point(s, r.u + x * r.w, y, [2, t, x, 1], w.T)));
      }
      [top, left, right, back].forEach(strip);
      piece(from);
    }
    for (const [s0, u0] of info.pads) {
      const from = idx.length;
      const rows: number[][] = [];
      for (let i = 0; i <= 6; i++) {
        const s = s0 + (2.6 * i) / 6;
        road.at(s, w);
        rows.push([-1, 0, 1].map((x) => point(s, u0 + x * 1.05, 0.016, [3, i / 6, x, 0], w.N)));
      }
      strip(rows);
      piece(from);
    }
    const v = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(v);
    this.vaos.road = v;
    this.buffer(new Float32Array(out));
    [[3, 0], [4, 3], [4, 7], [3, 11]].forEach(([m, o], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, m, gl.FLOAT, false, F * 4, o * 4);
    });
    this.buffer(new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
  }

  private copies(): void {
    const { gl, course, info } = this;
    if (!info.props.length) return;
    const [at, turned, see] = [course.get('copyAt') as Float32Array, course.get('copyTurn') as Int16Array, course.get('copySee') as Uint8Array];
    const n = at.length / 4;
    const raw = new ArrayBuffer(n * COPY);
    const [f, h, b] = [new Float32Array(raw), new Int16Array(raw), new Uint8Array(raw)];
    for (let i = 0; i < n; i++) {
      f.set(at.subarray(i * 4, i * 4 + 4), i * 8);
      h.set(turned.subarray(i * 4, i * 4 + 4), i * 16 + 8);
      // sun (foot, head), sky (foot, head); shade, wind, light from around, 255 = all of it
      b.set([see[i * 8], see[i * 8 + 1], see[i * 8 + 2], see[i * 8 + 3], see[i * 8 + 4], see[i * 8 + 5], see[i * 8 + 6], 255], i * COPY + 24);
    }
    this.copyRaw = new Uint32Array(raw);
    this.copyAt = f;
    this.copyYaw = h;
    this.copyByte = b;
    for (const r of info.rides ?? []) {
      const k = info.props.find((q) => q.name === r.of);
      if (k) for (let i = 0; i < r.n; i++) b[(k.from_ + r.first + i) * COPY + 29] = 127; // level
    }
    this.sizes = Float32Array.from({ length: n }, (_, i) => at[i * 4 + 3]);
    this.shownAs = new Uint8Array(n).fill(255);
    this.since = new Float32Array(n).fill(-9);
    this.seenAt = new Float32Array(n).fill(-9);
    this.heads = new Float32Array((info.rides?.length ?? 0) * 5);
    const small = /daisy|poppy|buttercup|tuft|bluebell|towel|castle|cone|clover/;
    this.kinds = info.props.map((p) => {
      const move: [number, number, number, number] = [p.move === 'sway' ? 0.075 : p.move === 'tree' ? 0.014 : info.rides?.some((r) => r.of === p.name) ? -1 : 0, p.move === 'hover' ? 1 : 0, p.move === 'wings' ? 1 : p.move === 'flutter' ? 0.12 : 0, WAYS[p.move] ?? 0];
      const lods = p.lods.map(([, tris], i) => {
        const v = gl.createVertexArray() as WebGLVertexArrayObject;
        gl.bindVertexArray(v);
        this.vaos[`${p.name}.${i}`] = v;
        const k = `${p.name}.${i}`;
        const put = (part: string, loc: number, size: number, type: number, norm: boolean, stride = 0, off = 0) => {
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, type, norm, stride, off);
          void part;
        };
        this.buffer(course.get(k + '.p'));
        put('p', 0, 3, gl.UNSIGNED_SHORT, true);
        this.buffer(course.get(k + '.n'));
        put('n', 1, p.leaf ? 4 : 2, gl.BYTE, true);
        this.buffer(course.get(k + '.c'));
        put('c', 2, 4, gl.UNSIGNED_BYTE, true);
        // five numbers: rows of 5 bytes would not stand at multiples of 4
        const w = course.get(k + '.w') as Int8Array;
        const m = w.length / 5;
        const wide = new Int8Array(m * 8);
        for (let q = 0; q < m; q++) wide.set(w.subarray(q * 5, q * 5 + 5), q * 8);
        this.buffer(wide);
        put('w', 3, 4, gl.BYTE, true, 8, 0);
        put('w', 4, 1, gl.BYTE, true, 8, 4);
        this.buffer(course.get(k + '.s'));
        put('s', 5, 4, gl.UNSIGNED_BYTE, true);
        if (p.leaf) {
          this.buffer(course.get(k + '.u'));
          put('u', 10, 2, gl.UNSIGNED_SHORT, true);
        } else if (info.parts[k + '.m']) {
          this.buffer(course.get(k + '.m'));
          put('m', 11, 4, gl.UNSIGNED_BYTE, true);
        }
        this.buffer(course.get(k + '.i'), gl.ELEMENT_ARRAY_BUFFER);
        const buf = this.buffer(new Uint8Array(p.n * COPY), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
        [[6, 4, gl.FLOAT, 0], [7, 4, gl.SHORT, 16], [8, 4, gl.UNSIGNED_BYTE, 24], [9, 4, gl.UNSIGNED_BYTE, 28]].forEach(([loc, size, type, off]) => {
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, type, type !== gl.FLOAT, COPY, off);
          gl.vertexAttribDivisor(loc, 1);
        });
        return { vao: v, n: tris * 3, buf, room: p.n };
      });
      const reach = Math.hypot(p.wide, p.high / 2);
      return { name: p.name, lods, lo: [...p.lo, p.size], band: p.band, move, from: p.from_, n: p.n, reach, high: p.high, fades: small.test(p.name) ? 34 : /bush|berry|rock|reeds|fern/.test(p.name) ? 85 : 0, leaf: p.leaf ? p.see ?? [0.42, 0.13] : null };
    });
    this.staging = new Uint32Array(Math.max(...info.props.map((p) => p.n)) * 8 * 3);
    gl.bindVertexArray(null);
  }

  private forget(): void {
    this.built = false;
    for (const k of Object.keys(this.progs)) delete this.progs[k];
    for (const k of Object.keys(this.tex)) delete this.tex[k];
    for (const k of Object.keys(this.vaos)) delete this.vaos[k];
    this.bufs.length = 0;
    this.shade = null;
  }

  free(): void {
    if (this.freed) return;
    this.freed = true;
    this.undo();
    const { gl } = this;
    for (const t of Object.values(this.tex)) gl.deleteTexture(t);
    for (const v of Object.values(this.vaos)) gl.deleteVertexArray(v);
    this.bufs.forEach((b) => gl.deleteBuffer(b));
    for (const p of Object.values(this.progs)) gl.deleteProgram(p.p);
    if (this.shade) {
      gl.deleteTexture(this.shade.tex);
      gl.deleteFramebuffer(this.shade.fb);
    }
    this.forget();
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------

  /** The shadows of what moves. */
  before(_night: number): void {
    const { gl, shade, info } = this;
    if (!shade || !this.cast) return;
    const [x, y, z, r] = this.shadeAt;
    const d = info.light.dir;
    // the sun looks down its own way: right, up, towards the light
    const a: V3 = [d[2], 0, -d[0]];
    const l = Math.hypot(a[0], a[2]) || 1;
    a[0] /= l;
    a[2] /= l;
    const b: V3 = [d[1] * a[2], d[2] * a[0] - d[0] * a[2], -d[1] * a[0]];
    const [k, deep] = [1 / r, 1 / 24];
    const at = (v: V3) => v[0] * x + v[1] * y + v[2] * z;
    // steps of one pixel: the shadow does not tremble when the picture moves along
    const px = (2 * r) / 1024;
    const [ca, cb] = [Math.round(at(a) / px) * px, Math.round(at(b) / px) * px];
    this.sunView.set([a[0] * k, b[0] * k, -d[0] * deep, 0, a[1] * k, b[1] * k, -d[1] * deep, 0, a[2] * k, b[2] * k, -d[2] * deep, 0, -ca * k, -cb * k, at(d) * deep, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shade.fb);
    gl.viewport(0, 0, 1024, 1024);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.5, 4);
    this.cast(this.sunView);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** The numbers that every program here (and those of the race) wants. */
  common(u: Uniforms, view: Float32Array, shift: readonly number[], eye: V3, time: number): void {
    const { gl, info } = this;
    const l = info.light;
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    if (u.uSunView) gl.uniformMatrix4fv(u.uSunView, false, this.sunView);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3f(u.uHaze, this.airs[0], this.airs[1], this.airs[2]);
    gl.uniform3fv(u.uHazeSun, l.sun.map((v) => v * 0.6));
    gl.uniform4f(u.uFar, 1 / info.fog[0], info.fog[1], 0.97, time);
    gl.uniform3fv(u.uSunTo, l.dir);
    if (u.uSunC) gl.uniform3fv(u.uSunC, l.sun);
    if (u.uShade) this.shadows(u);
  }

  /** Hands the picture of the sun to a program. */
  shadows(u: Uniforms): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.shade?.tex ?? null);
    gl.uniform1i(u.uShade, 6);
    if (u.uSunView) gl.uniformMatrix4fv(u.uSunView, false, this.sunView);
    gl.uniform4f(u.uCast, 0.40, 0.47, 0.62, this.cast ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
  }

  private bind(u: Uniforms, name: string, unit: number, tex: WebGLTexture | undefined): void {
    const { gl } = this;
    if (!u[name] || !tex) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(u[name], unit);
    gl.activeTexture(gl.TEXTURE0);
  }

  get grain(): WebGLTexture | null {
    return this.tex.grain ?? null;
  }

  /** The six sides of what the camera sees. */
  private frustum(v: Float32Array, shift: readonly number[]): void {
    const P = this.planes;
    const row = (r: number, k: number) => v[k * 4 + r];
    for (let k = 0; k < 4; k++) {
      const w = row(3, k);
      const x = row(0, k) + shift[0] * w;
      const y = row(1, k) + shift[1] * w;
      P[k] = w + x;
      P[4 + k] = w - x;
      P[8 + k] = w + y;
      P[12 + k] = w - y;
      P[16 + k] = w + row(2, k);
      P[20 + k] = w - row(2, k);
    }
    for (let i = 0; i < 6; i++) {
      const l = Math.hypot(P[i * 4], P[i * 4 + 1], P[i * 4 + 2]) || 1;
      for (let k = 0; k < 4; k++) P[i * 4 + k] /= l;
    }
  }

  /** Trains, cabins, boats, a plane: everything that goes along a way of its own. */
  private go(time: number): void {
    const rides = this.info.rides;
    if (!rides || !this.built) return;
    rides.forEach((r, j) => {
      const k = this.kinds.find((q) => q.name === r.of);
      if (!k) return;
      const m = r.way.length / 3;
      const long = (r.closed ? m : m - 1) * r.every;
      const round = long + (r.rest ?? 0) * Math.abs(r.speed);
      for (let i = 0; i < r.n; i++) {
        const o = (k.from + r.first + i) * 8;
        const s = (((time * r.speed + (r.at ?? 0) + i * r.gap) % round) + round) % round;
        const size = this.sizes[k.from + r.first + i];
        const f = Math.min(s / r.every, (r.closed ? m : m - 1) - 1e-4);
        const a = Math.floor(f);
        const b = (a + 1) % m;
        const t = f - a;
        const at = this.copyAt;
        for (let q = 0; q < 3; q++) at[o + q] = r.way[a * 3 + q] * (1 - t) + r.way[b * 3 + q] * t;
        // an open way ends in the rock or in the haze: there it comes and goes
        at[o + 3] = s > long ? 0 : size;
        if (r.yaw !== null) {
          // between two pieces it turns little by little
          const dir = (p: number, n: number): number => Math.atan2(r.way[n * 3] - r.way[p * 3], r.way[n * 3 + 2] - r.way[p * 3 + 2]);
          const [p, c] = [r.closed ? (a + m - 1) % m : Math.max(0, a - 1), r.closed ? (b + 1) % m : Math.min(m - 1, b + 1)];
          const now = dir(a, b);
          const other = t < 0.5 ? (p === a ? now : dir(p, a)) : c === b ? now : dir(b, c);
          let turn = other - now;
          turn -= Math.round(turn / 6.2831853) * 6.2831853;
          let yaw = now + turn * Math.abs(t - 0.5) + (r.yaw * Math.PI) / 180;
          yaw -= Math.round(yaw / 6.2831853) * 6.2831853;
          this.copyYaw[o * 2 + 8] = Math.round((yaw / Math.PI) * 32767);
          const flat = Math.hypot(r.way[b * 3] - r.way[a * 3], r.way[b * 3 + 2] - r.way[a * 3 + 2]) || 1;
          const rise = ((r.way[b * 3 + 1] - r.way[a * 3 + 1]) / flat) * Math.cos((r.yaw * Math.PI) / 180);
          const old = this.copyByte[o * 4 + 29] / 127.5 - 1;
          this.copyByte[o * 4 + 29] = Math.round((Math.max(-1, Math.min(1, old + (rise - old) * 0.25)) + 1) * 127.5);
          if (!i) this.heads[j * 5 + 3] = yaw;
        }
        if (!i) {
          this.heads.set(at.subarray(o, o + 3), j * 5);
          this.heads[j * 5 + 4] = s > long ? 0 : size;
        }
      }
    });
  }

  /** What the next picture will see (for `sees`, before it is drawn). */
  aim(cam: Camera, asp: number): void {
    viewOf(cam, asp, this.next);
    this.frustum(this.next, [0, 0]);
  }

  sees(x: number, y: number, z: number, r: number): boolean {
    const P = this.planes;
    for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false;
    return true;
  }

  private seesBox(t: Tile): boolean {
    const P = this.planes;
    for (let i = 0; i < 24; i += 4) if (P[i] * (P[i] > 0 ? t.hi[0] : t.lo[0]) + P[i + 1] * (P[i + 1] > 0 ? t.hi[1] : t.lo[1]) + P[i + 2] * (P[i + 2] > 0 ? t.hi[2] : t.lo[2]) + P[i + 3] < 0) return false;
    return true;
  }

  private strip(tiles: Tile[]): void {
    const { gl, stats } = this;
    // neighbours that are both seen go in one call
    let [from, n] = [-1, 0];
    const flush = () => {
      if (n) {
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, from * 4);
        stats.calls++;
        stats.triangles += n / 3;
      }
      n = 0;
    };
    for (const t of tiles) {
      if (!this.seesBox(t)) {
        flush();
        continue;
      }
      if (n && from + n === t.from) n += t.n;
      else {
        flush();
        from = t.from;
        n = t.n;
      }
    }
    flush();
  }

  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, _night: number): void {
    if (!this.ready) return;
    const { gl, info, stats } = this;
    const l = info.light;
    stats.triangles = stats.calls = stats.copies = 0;
    drawn.sun = this.thin > 1 ? null : this.rays(view, shift, eye);
    this.go(time);
    this.frustum(view, shift);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    if (this.tex.leaves) { // nothing of the page shines through the edges of the leaves
      gl.colorMask(false, false, false, true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.colorMask(true, true, true, true);
    }
    this.solid(view, shift, eye, time);
    // the road
    let q = this.prog('road', ROAD_VERT, ROAD_FRAG);
    gl.useProgram(q.p);
    this.common(q.u, view, shift, eye, time);
    this.bind(q.u, 'uLight', 1, this.tex.road);
    this.bind(q.u, 'uDetail', 2, this.tex.detail);
    gl.uniform2f(q.u.uNet, info.air === 'deep' && !calm() && this.thin < 2 ? 1 : 0, time % 1000);
    this.bind(q.u, 'uDeep', 3, this.tex.deep ?? this.tex.dark);
    this.houses(q.u);
    gl.uniform4f(q.u.uLap, info.L, info.start, 0, 0);
    const dust = info.dust ?? DUST[info.id];
    gl.uniform4fv(q.u.uDust, dust ? [...lin(dust), info.night ? 0.4 : 1] : [0, 0, 0, 0]);
    gl.uniform3fv(q.u.uPaint, (info.paint ?? ['#535969', '#7C8293', '#F6F4EC', '#E8323C']).flatMap((c) => lin(c)));
    gl.bindVertexArray(this.vaos.road);
    this.strip(this.roadTiles);
    // single things
    if (this.solos.length && info.solo) {
      q = this.prog('solo', SOLO_VERT, SOLO_FRAG);
      gl.useProgram(q.p);
      this.common(q.u, view, shift, eye, time);
      gl.uniform4fv(q.u.uLo, info.solo);
      this.bind(q.u, 'uDetail', 1, this.tex.detail);
      const moss = info.moss ?? MOSS[info.id];
      gl.uniform4fv(q.u.uMoss, moss ? [...lin(moss[0]), moss[1]] : [0, 0, 0, 0]);
      gl.uniform1f(q.u.uFew, this.thin);
      gl.vertexAttrib4f(11, 0, 0.5, 0.5, 0);
      gl.bindVertexArray(this.vaos.solo);
      if (this.solosFar.length) {
        // tiles that begin further away than so much: a fifth of the triangles
        const away = (t: Tile) => Math.hypot(Math.max(t.lo[0] - eye[0], 0, eye[0] - t.hi[0]), Math.max(t.lo[2] - eye[2], 0, eye[2] - t.hi[2]));
        this.strip(this.solos.map((t, i) => (away(t) > 26 ? this.solosFar[i] : t)));
      } else this.strip(this.solos);
    }
    this.many(view, shift, eye, time);
    this.leaves(view, shift, eye, time);
    // the ground
    q = this.prog('ground', GROUND_VERT, GROUND_FRAG);
    gl.useProgram(q.p);
    this.common(q.u, view, shift, eye, time);
    this.bind(q.u, 'uPic', 1, this.tex.ground);
    this.bind(q.u, 'uMask', 2, this.tex.mask);
    this.bind(q.u, 'uDetail', 3, this.tex.detail);
    gl.uniform4fv(q.u.uLo, info.ground);
    gl.uniform4fv(q.u.uBox, info.box);
    gl.uniform1f(q.u.uStrata, info.strata ?? 0);
    const cracks = info.air === 'embers' && this.thin < 2;
    const ripples = (info.air === 'deep' && !calm() && this.thin < 2) || cracks;
    gl.uniform2f(q.u.uNet, ripples ? 1 : 0, calm() ? 0 : time % 1000);
    gl.uniform1f(q.u.uCrack, cracks ? 1 : 0);
    gl.uniform4f(q.u.uMist, 0.34, 0.44, 0.68, info.moon ? 0.55 : 0);
    gl.uniform1f(q.u.uGlint, this.thin < 2 ? info.glint ?? 0 : 0);
    const rock = info.rock ?? ROCK[info.id] ?? [0, 0];
    gl.uniform4f(q.u.uRock, rock[0], rock[1], 0, this.tex.shape ? 1 : 0);
    const lies = info.moss ?? MOSS[info.id];
    gl.uniform4fv(q.u.uMoss, lies ? [...lin(lies[0]), lies[1]] : [0, 0, 0, 0]);
    this.bind(q.u, 'uShape', 4, this.tex.shape ?? this.tex.mask);
    gl.uniform4fv(q.u.uSoil, this.thin < 2 ? info.soil ?? SOIL[info.id] ?? [0, 0, 0, 0] : [0, 0, 0, 0]);
    this.houses(q.u);
    gl.bindVertexArray(this.vaos.ground);
    this.strip(this.tiles);
    // the air
    const g = l.glow[0] ?? [1, 1, 0.8, 26, 0.2];
    q = this.tex.deep ? this.prog('deep', SKY_VERT, deepFrag(TONE)) : this.prog('sky', SKY_VERT, skyFrag(TONE));
    gl.useProgram(q.p);
    gl.uniformMatrix4fv(q.u.uView, false, view);
    gl.uniform2fv(q.u.uShift, shift);
    gl.uniform3fv(q.u.uEye, eye);
    gl.uniform3fv(q.u.uBall, l.dir);
    gl.uniform3f(q.u.uHalo, g[0] * g[4] * 5, g[1] * g[4] * 5, g[2] * g[4] * 5);
    this.bind(q.u, 'uGrain', 1, this.tex.grain);
    if (this.tex.deep) {
      this.bind(q.u, 'uDeep', 2, this.tex.deep);
      gl.uniform4f(q.u.uClock, calm() ? 0 : time % 1000, info.deep ?? 0.8, this.thin > 1 ? 2 : 3, 0);
      const f = falling(calm() ? 0 : time);
      gl.uniform3fv(q.u.uFrom, f.from);
      gl.uniform3fv(q.u.uTo, f.to);
      gl.uniform1f(q.u.uFall, calm() ? 0 : f.bright);
    } else {
      gl.uniform3fv(q.u.uAir, this.airs);
      const { night } = info;
      gl.uniform4f(q.u.uHigh, time, info.space || info.air === 'deep' ? 0 : night ? 0.75 : this.heaps ? 0.42 : 0.85, 1, 1);
      if (night) gl.uniform3f(q.u.uCloud, 0.115, 0.085, 0.24);
      else gl.uniform3f(q.u.uCloud, 0.97, 0.98, 1.0);
      gl.uniform2f(q.u.uStars, info.space ? 2 : night ? 1 : 0, time % 1000);
      const m = info.moon ?? [0, 0, 0];
      const [my, mh] = [(m[0] * Math.PI) / 180, (m[1] * Math.PI) / 180];
      gl.uniform4f(q.u.uMoon, Math.sin(my) * Math.cos(mh), Math.sin(mh), Math.cos(my) * Math.cos(mh), (m[2] * Math.PI) / 180);
    }
    gl.bindVertexArray(this.vaos.cube);
    gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
    stats.calls++;
    // clouds and hills at the end of the world; the sea lies over the ground
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.afar(view, shift, eye, time);
    this.worlds(view, shift, eye, time);
    if (info.sea !== null) {
      q = this.prog('sea', SEA_VERT, SEA_FRAG);
      gl.useProgram(q.p);
      this.common(q.u, view, shift, eye, time);
      this.bind(q.u, 'uGrain', 1, this.tex.grain);
      this.bind(q.u, 'uDepth', 2, this.tex.depth);
      gl.uniform4f(q.u.uAt, eye[0], eye[2], info.sea, 420);
      gl.uniform4fv(q.u.uBox, info.box);
      gl.uniform3fv(q.u.uAir, this.airs);
      const water = (info.water ?? ['#6FE6D6', '#22B4CF', '#1273BE']).map((c) => lin(c));
      gl.uniform3fv(q.u.uWater, water.flat());
      gl.uniform1f(q.u.uLava, info.air === 'embers' ? 1 : 0);
      const near = info.ridges?.[info.ridges.length - 1];
      const land = near ? [near[5] ** 2, near[6] ** 2, near[7] ** 2] : [this.airs[0], this.airs[1], this.airs[2]];
      const lit = l.sun.map((v, i) => (near ? v * 0.34 + this.airs[9 + i] * 0.35 : 1));
      gl.uniform4f(q.u.uBank, land[0] * lit[0], land[1] * lit[1], land[2] * lit[2], water[0][2] > water[0][0] ? 1 : 0);
      gl.bindVertexArray(this.vaos.square);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      stats.calls++;
    }
    this.pour(view, shift, eye, time);
    gl.depthMask(false);
    this.beams(view, shift, eye, time);
    this.light(view, shift, eye, time);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  /** For the lens: where the sun stands in the picture, and how much of its rays one sees from here. */
  private rays(v: Float32Array, shift: readonly number[], eye: V3): Sunny | null {
    const { info } = this;
    const strong = info.rays ?? (info.night || info.space ? 0 : 0.85);
    if (!strong) return null;
    const p = info.light.dir.map((c, i) => eye[i] + c * 400);
    const at = (r: number) => v[r] * p[0] + v[4 + r] * p[1] + v[8 + r] * p[2] + v[12 + r];
    const w = at(3);
    if (w <= 1) return null;
    const [x, y] = [(at(0) / w + shift[0]) * 0.5 + 0.5, (at(1) / w + shift[1]) * 0.5 + 0.5];
    // it fades when the sun is well outside of the picture
    const out = Math.max(0, Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5);
    const k = Math.max(0, 1 - out / 0.45);
    return { at: [x, y], strong: strong * k * k, colour: [1, 0.88, 0.62] };
  }

  /** Heaps of clouds, and hills behind hills. */
  private afar(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl, info, stats, tex } = this;
    const l = info.light;
    gl.depthMask(false);
    if (tex.clouds && this.heaps) {
      const q = this.prog('cloud', CLOUD_VERT, cloudFrag(TONE));
      gl.useProgram(q.p);
      gl.uniformMatrix4fv(q.u.uView, false, view);
      gl.uniform2fv(q.u.uShift, shift);
      gl.uniform3fv(q.u.uEye, eye);
      gl.uniform1f(q.u.uDrift, calm() ? 0 : time * 0.0011);
      gl.uniform3fv(q.u.uAir, this.airs);
      gl.uniform3fv(q.u.uBall, l.dir);
      const c = info.clouds ?? {};
      const white = Math.max(...l.sun) * 0.62;
      gl.uniform3fv(q.u.uSunC, l.sun.map((v, i) => (info.night ? v : v * 0.35 + white * 0.65) * (c.sun?.[i] ?? 0.76)));
      gl.uniform3fv(q.u.uShade, l.low.map((v, i) => (v * 0.30 + this.airs[6 + i] * 0.70) * (c.shade?.[i] ?? 0.95)));
      gl.uniform1f(q.u.uCloudy, c.show ?? 0.94);
      this.bind(q.u, 'uClouds', 1, tex.clouds);
      gl.bindVertexArray(this.vaos.clouds);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.heaps);
      stats.calls++;
    }
    if (info.ridges?.length) {
      const q = this.prog('ridge', RIDGE_VERT, ridgeFrag(TONE));
      gl.useProgram(q.p);
      gl.uniformMatrix4fv(q.u.uView, false, view);
      gl.uniform2fv(q.u.uShift, shift);
      gl.uniform3fv(q.u.uEye, eye);
      gl.uniform3fv(q.u.uAir, this.airs);
      gl.uniform3fv(q.u.uBall, l.dir);
      gl.uniform3fv(q.u.uSunC, l.sun);
      this.bind(q.u, 'uGrain', 1, tex.grain);
      gl.bindVertexArray(this.vaos.ridge);
      for (const [far, foot, high, rough, seed, r, g, b, haze, trees] of info.ridges) {
        gl.uniform4f(q.u.uRidge, far, foot, high, seed);
        gl.uniform4f(q.u.uHill, r * r, g * g, b * b, haze);
        gl.uniform4f(q.u.uRough, rough, trees, (far * 6.2831853) / 3.4, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 194);
        stats.calls++;
      }
    }
    if (info.town) {
      const q = this.prog('town', RIDGE_VERT, townFrag(TONE));
      gl.useProgram(q.p);
      gl.uniformMatrix4fv(q.u.uView, false, view);
      gl.uniform2fv(q.u.uShift, shift);
      gl.uniform3fv(q.u.uEye, eye);
      gl.uniform1f(q.u.uTime, time % 1000);
      this.houses(q.u);
      gl.uniform4f(q.u.uRidge, 300, -8, 300 * info.town[0] * 1.75 + 8, 0);
      gl.bindVertexArray(this.vaos.ridge);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 194);
      stats.calls++;
    }
    gl.depthMask(true);
  }

  /** What the houses at the end of the world look like. */
  private houses(u: Uniforms): void {
    const t = this.info.town;
    this.gl.uniform4f(u.uTown, t?.[0] ?? 0, t?.[1] ?? 1, t?.[2] ?? 0, t?.[3] ?? 0);
    this.gl.uniform3f(u.uTownAir, (this.airs[0] + this.airs[3]) / 2, (this.airs[1] + this.airs[4]) / 2, (this.airs[2] + this.airs[5]) / 2);
  }

  /** Rays of the sun between the trees. */
  private beams(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl, info, stats } = this;
    if (!info.beams?.length || this.thin > 1) return;
    const q = this.prog('beam', BEAM_VERT, BEAM_FRAG);
    gl.useProgram(q.p);
    gl.uniformMatrix4fv(q.u.uView, false, view);
    gl.uniform2fv(q.u.uShift, shift);
    gl.uniform3fv(q.u.uEye, eye);
    gl.uniform3fv(q.u.uBall, info.light.dir);
    gl.uniform3fv(q.u.uSunC, info.light.sun);
    gl.uniform1f(q.u.uTime, calm() ? 0 : time);
    this.bind(q.u, 'uGrain', 1, this.tex.grain);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.bindVertexArray(this.vaos.beams);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, info.beams.length);
    stats.calls++;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Water that falls. */
  private pour(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl, info, stats } = this;
    if (!info.falls?.length) return;
    const q = this.prog('fall', FALL_VERT, FALL_FRAG);
    gl.useProgram(q.p);
    this.common(q.u, view, shift, eye, time);
    this.bind(q.u, 'uGrain', 1, this.tex.grain);
    gl.uniform3fv(q.u.uWater, (info.water ?? ['#6FE6D6', '#22B4CF', '#1273BE']).flatMap((c) => lin(c)));
    gl.bindVertexArray(this.vaos.fall);
    gl.uniform1f(q.u.uLava, info.air === 'embers' ? 1 : 0);
    for (const [x, y, z, w, h, yaw, leap] of info.falls) {
      if (!this.sees(x, y - h / 2, z, h / 2 + w)) continue;
      gl.uniform4f(q.u.uFall, x, y, z, h);
      gl.uniform4f(q.u.uWay, Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180), w / 2, leap);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 26);
      stats.calls++;
    }
  }

  /** The planets, the farthest first. */
  private worlds(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const list = this.info.planets;
    if (!list?.length) return;
    const { gl, info, stats } = this;
    const q = this.prog('planet', PLANET_VERT, planetFrag(TONE));
    gl.useProgram(q.p);
    gl.uniformMatrix4fv(q.u.uView, false, view);
    gl.uniform2fv(q.u.uShift, shift);
    gl.uniform3fv(q.u.uEye, eye);
    gl.uniform3fv(q.u.uSunTo, info.light.dir);
    this.bind(q.u, 'uGrain', 1, this.tex.grain);
    gl.bindVertexArray(this.vaos.square);
    gl.depthMask(false);
    const far = (p: (typeof list)[number]) => Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]);
    for (const p of [...list].sort((a, b) => far(b) - far(a))) {
      const wide = p.ring ? p.ring[1] + 0.05 : 1.34;
      if (!this.sees(p.at[0], p.at[1], p.at[2], p.r * wide)) continue;
      gl.uniform4f(q.u.uBody, p.at[0], p.at[1], p.at[2], p.r);
      gl.uniform1f(q.u.uWide, wide);
      gl.uniform4f(q.u.uKind, p.kind, p.ring?.[0] ?? 0, p.ring?.[1] ?? 0, (time * p.spin * 2 * Math.PI) / 60);
      gl.uniform3fv(q.u.uAxis, p.axis);
      gl.uniform3fv(q.u.uC, p.c.flatMap((c) => lin(c)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      stats.calls++;
    }
    gl.depthMask(true);
  }

  private many(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl, info, stats, copyRaw, copyAt, staging } = this;
    if (!this.kinds.length) return;
    const l = info.light;
    const q = this.prog('copy', COPY_VERT, SOLO_FRAG);
    const u = q.u;
    gl.useProgram(q.p);
    this.common(u, view, shift, eye, time);
    this.bind(u, 'uDetail', 1, this.tex.detail);
    const lies = info.moss ?? MOSS[info.id];
    gl.uniform4fv(u.uMoss, lies ? [...lin(lies[0]), lies[1]] : [0, 0, 0, 0]);
    gl.uniform1f(u.uFew, this.thin);
    gl.vertexAttrib4f(11, 0, 0.5, 0.5, 0);
    gl.uniform1f(u.uYaw, (l.yaw * Math.PI) / 180);
    gl.uniform4f(u.uTime, time, 0.86, -0.5, this.loud);
    gl.uniform3fv(u.uTop, l.top);
    gl.uniform3fv(u.uLow, l.low);
    const px = Math.hypot(view[1], view[5], view[9]); // how large one unit is one unit away
    const third = staging.length / 3;
    const count = [0, 0, 0];
    // a slow phone: small things only near by, and sooner with fewer triangles
    const near = [1, 0.62, 0.34][this.thin];
    const [far1, far2] = [[0.46, 0.17], [0.62, 0.24], [1.0, 0.4]][this.thin];
    for (const k of this.kinds) {
      if (k.leaf) continue; // (their turn comes)
      const sizes = k.lods.length;
      count[0] = count[1] = count[2] = 0;
      const mover = k.move[2] ? 1 + 15 * k.move[2] : k.move[1] ? 16 : 0;
      for (let i = k.from; i < k.from + k.n; i++) {
        const o = i * 8;
        const x = copyAt[o];
        const y = copyAt[o + 1];
        const z = copyAt[o + 2];
        const s = copyAt[o + 3];
        const dx = x - eye[0];
        const dy = y - eye[1];
        const dz = z - eye[2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const fades = k.fades * near;
        if (fades && d > fades) continue;
        const r = k.reach * s + mover;
        if (!this.sees(x, y - s + k.high * s * 0.5, z, r)) continue;
        const big = (s * px) / Math.max(0.5, d);
        if (big < 0.004) continue;
        // small things grow out of the ground while one comes nearer
        let all = 255;
        if (fades) all = Math.min(255, ((fades - d) / (fades * 0.22)) * 255);
        const lod = Math.min(sizes - 1, (big < far2 ? 1 : 0) + (sizes > 2 && big < far1 ? 1 : 0));
        const at = lod * third + count[lod]++ * 8;
        for (let c = 0; c < 8; c++) staging[at + c] = copyRaw[o + c];
        if (all < 255) staging[at + 7] = (staging[at + 7] & 0xffffff) | (Math.max(0, all | 0) << 24);
      }
      if (!count[0] && !count[1] && !count[2]) continue;
      gl.uniform4fv(u.uLo, k.lo);
      gl.uniform2fv(u.uBand, k.band);
      gl.uniform4fv(u.uMove, k.move);
      for (let lod = 0; lod < sizes; lod++) {
        const n = count[lod];
        if (!n) continue;
        const from = lod * third;
        const m = k.lods[lod];
        gl.bindVertexArray(m.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, staging, from, n * 8);
        gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n);
        stats.calls++;
        stats.copies += n;
        stats.triangles += (m.n / 3) * n;
      }
    }
  }

  /** Trees, bushes and ferns with real leaves, then the grass: all that comes from the sheet. */
  private leaves(view: Float32Array, shift: [number, number], eye: V3, time: number): void {
    const { gl, info, stats, copyRaw, copyAt, staging, tex } = this;
    if (!tex.leaves) return;
    const l = info.light;
    const samples = drawn.samples ? drawn.samples > 1 : !!gl.getContextAttributes()?.antialias;
    const wind = this.wind * (calm() ? 0.25 : 1);
    if (samples) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.colorMask(true, true, true, false);
    const plants = this.kinds.filter((k) => k.leaf);
    if (plants.length) {
      const q = this.prog('leaf', leafVert(HEAD), leafFrag(COMMON));
      const u = q.u;
      gl.useProgram(q.p);
      this.common(u, view, shift, eye, time);
      this.bind(u, 'uLeaf', 1, tex.leaves);
      this.bind(u, 'uGust', 2, tex.grain);
      gl.uniform1f(u.uSoft, samples ? 1 : 0);
      gl.uniform3fv(u.uStem, lin(info.stem ?? STEM[info.id] ?? '#56843A'));
      gl.uniform4f(u.uWind, 0.864, -0.503, wind, time);
      gl.uniform1f(u.uYaw, (l.yaw * Math.PI) / 180);
      gl.uniform3fv(u.uTop, l.top);
      gl.uniform3fv(u.uLow, l.low);
      const px = Math.hypot(view[1], view[5], view[9]);
      const third = staging.length / 3;
      const count = [0, 0, 0];
      const floats = new Float32Array(staging.buffer, staging.byteOffset, staging.length);
      const near = [1, 0.62, 0.34][this.thin];
      const less = [1, 1.35, 2.1][this.thin];
      for (const k of plants) {
        const sizes = k.lods.length;
        const [see0, see1] = [(k.leaf as [number, number])[0] * less, (k.leaf as [number, number])[1] * less];
        count[0] = count[1] = count[2] = 0;
        const put = (o: number, lod: number, here: number, grown: number) => {
          const at = lod * third + count[lod]++ * 8;
          for (let c = 0; c < 8; c++) staging[at + c] = copyRaw[o + c];
          if (grown < 1) { // its foot stays where it is
            floats[at + 1] = copyAt[o + 1] - copyAt[o + 3] * (1 - grown);
            floats[at + 3] = copyAt[o + 3] * grown;
          }
          staging[at + 7] = ((staging[at + 7] & 0xffffff) | (Math.max(0, Math.min(255, Math.round(here * 255))) << 24)) >>> 0;
        };
        // what is near comes first: it hides the leaves behind it before they cost anything
        const fades = k.fades * near;
        for (const r of RINGS) r.n = 0;
        for (let i = k.from, o = k.from * 8; i < k.from + k.n; i++, o += 8) {
          const s = copyAt[o + 3];
          const dx = copyAt[o] - eye[0];
          const dy = copyAt[o + 1] - eye[1];
          const dz = copyAt[o + 2] - eye[2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if ((fades && d > fades) || s * px < 0.004 * d) continue;
          if (this.sees(copyAt[o], copyAt[o + 1] - s + k.high * s * 0.5, copyAt[o + 2], k.reach * s)) {
            const r = RINGS[d < 7 ? 0 : d < 16 ? 1 : d < 34 ? 2 : d < 70 ? 3 : 4];
            if (r.n + 2 > r.v.length) {
              const more = new Float64Array(r.v.length * 2);
              more.set(r.v);
              r.v = more;
            }
            r.v[r.n++] = i;
            r.v[r.n++] = d;
          }
        }
        for (const ring of RINGS) for (let c = 0; c < ring.n; c += 2) {
          const i = ring.v[c];
          const d = ring.v[c + 1];
          const o = i * 8;
          const big = (copyAt[o + 3] * px) / Math.max(0.5, d);
          // small ones grow out of the ground while one comes nearer
          const up = fades ? Math.min(1, (fades - d) / (fades * 0.22)) : 1;
          const grown = up * (2 - up);
          // which size: a little later back than there, so that it does not go to and fro
          const now = this.shownAs[i] & 3;
          let want = big > see0 * (now === 0 ? 0.92 : 1.08) ? 0 : big > see1 * (now <= 1 ? 0.92 : 1.08) ? 1 : 2;
          want = Math.min(want, sizes - 1);
          if (this.shownAs[i] === 255 || time - this.seenAt[i] > 0.4 || time < this.seenAt[i]) {
            this.shownAs[i] = want | (want << 2);
            this.since[i] = -9;
          } else if (want !== now && time - this.since[i] > 0.3) {
            this.shownAs[i] = want | (now << 2);
            this.since[i] = time;
          }
          this.seenAt[i] = time;
          const t = (time - this.since[i]) / 0.28;
          if (this.shownAs[i] >> 2 === (this.shownAs[i] & 3) || t >= 1 || t < 0) put(o, this.shownAs[i] & 3, 1, grown);
          else { // both are there, each in the dots that the other one leaves
            put(o, this.shownAs[i] & 3, t * 0.5, grown);
            put(o, this.shownAs[i] >> 2, 1 - t * 0.5, grown);
          }
        }
        if (!count[0] && !count[1] && !count[2]) continue;
        gl.uniform4fv(u.uLo, k.lo);
        gl.uniform2fv(u.uBand, k.band);
        gl.uniform1f(u.uStiff, k.move[0]);
        for (let lod = 0; lod < sizes; lod++) {
          const n = count[lod];
          if (!n) continue;
          const m = k.lods[lod];
          gl.bindVertexArray(m.vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, staging, lod * third, n * 8);
          gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n);
          stats.calls++;
          stats.copies += n;
          stats.triangles += (m.n / 3) * n;
        }
      }
    }
    if (this.turf) {
      const q = this.prog('turf', turfVert(HEAD), turfFrag(COMMON));
      const u = q.u;
      gl.useProgram(q.p);
      this.common(u, view, shift, eye, time);
      this.bind(u, 'uLeaf', 1, tex.leaves);
      this.bind(u, 'uGust', 2, tex.grain);
      this.bind(u, 'uPic', 3, tex.ground);
      this.bind(u, 'uMask', 4, tex.mask);
      gl.uniform1f(u.uSoft, samples ? 1 : 0);
      gl.uniform4f(u.uWind, 0.864, -0.503, wind, time);
      gl.uniform3fv(u.uTop, l.top);
      gl.uniform3fv(u.uLow, l.low);
      gl.uniform4fv(u.uBox, info.box);
      const reach = TURF_REACH * [1, 0.72, 0.5][this.thin];
      const much = [1, 0.6, 0.34][this.thin];
      gl.uniform4f(u.uRise, this.turf.info.rise[0], this.turf.info.rise[1], reach, this.turf.info.size);
      gl.uniform1f(u.uMuch, much);
      this.turf.dress(gl, u);
      const r = this.turf.draw(gl, eye, (x, y, z, w) => this.sees(x, y, z, w), much, reach);
      if (r.copies) stats.calls++;
      stats.copies += r.copies;
      stats.triangles += r.triangles;
    }
    gl.colorMask(true, true, true, true);
    if (samples) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
}

export { HEIGHTS };
