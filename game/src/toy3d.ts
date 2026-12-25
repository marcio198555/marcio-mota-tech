// 3.0: the clay toys in real 3D (WebGL 2, no library).
//
// The light is worked out like in the studio where the toys were photographed (tools/toys/studio.py): three square
// lamps (warm from the top left, cool from the right, white from behind), a sky, and the coloured floor that throws
// its light back up. The lamps stand still and the toy turns, so nearly everything soft is baked into the vertices
// by tools/toys/export.py: how much of the lamps gets through for 12 turns of the toy, what every point sees of the
// room, what the clay around it throws on. No shadow map, and shadows as soft as in the studio.
//   vertex:   moves the bones, looks up the baked light for this turn;
//   fragment: light of the square lamps on the clay, a little light through it, the lamps mirrored in clay (soft)
//             and glass (sharp), paints with sharp borders, tone curve.
// The floor has the toy's soft shadow from a small volume (one layer per turn of the toy).

import { STRIDE } from './toy-data';
import type { ToyData } from './toy-data';

export const MAX_BONES = 20;

type V3 = [number, number, number];

export interface Lamp {
  /** Middle of the square lamp around a toy that stands in the middle (its feet at y = -1). */
  at: V3;
  side: number;
  /** Watts, as in Blender. */
  watts: number;
  color: V3;
}

export interface Look {
  lamps: Lamp[];
  /** Light of the sky from above and from below, and its strength. */
  skyTop: V3;
  skyLow: V3;
  sky: number;
  /** Colour of the floor and of the wall behind it (linear). */
  floor: V3;
  wall: number;
}

/** '#RRGGBB' as linear light. */
export function lin(hex: string): V3 {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return [f((n >> 16) / 255), f(((n >> 8) & 255) / 255), f((n & 255) / 255)];
}

/** The studio of the path-traced pictures. */
export const STUDIO: Look = {
  lamps: [
    { at: [-3.2, 4.0, 4.2], side: 3.2, watts: 430, color: lin('#FFF1DE') },
    { at: [4.6, 1.6, 2.6], side: 3.5, watts: 95, color: lin('#A9BCFF') },
    { at: [2.6, 3.2, -3.6], side: 2.2, watts: 330, color: [1, 1, 1] },
  ],
  skyTop: lin('#BFD0FF'),
  skyLow: lin('#6E78B8'),
  sky: 0.9,
  floor: lin('#6D5BE8'),
  wall: 12,
};
/** What the lamps are turned to. */
const AIMS: V3[] = [
  [0, -0.1, 0],
  [0, -0.2, 0],
  [0, 0, 0],
];

const GLSL_ROOM = `
uniform vec3 uLampAt[3];
uniform vec3 uLampX[3];   // half sides of the squares, divided by their length twice: gives -1..1 across
uniform vec3 uLampY[3];
uniform vec3 uLampZ[3];   // from the toy to the lamp
uniform vec3 uLampE[3];   // colour x watts / pi
uniform vec3 uLampL[3];   // brightness of its surface
uniform float uLampS[3];  // its area
uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uFloor;
uniform float uWall;
const float PI = 3.14159265;
vec3 skyAt(float y) { return mix(uSkyLow, uSkyTop, y * 0.5 + 0.5); }
// Light of a square lamp on a surface: smooth where the lamp sinks below the horizon.
float sink(float c, float s) { return c > s ? c : c < -s ? 0.0 : (c + s) * (c + s) / (4.0 * s); }
// Everything the floor gets at a point, without shadows (per lamp), n = up or towards the player.
vec3 lampOn(int i, vec3 p, vec3 n) {
  vec3 d = uLampAt[i] - p;
  float r2 = dot(d, d);
  vec3 l = d * inversesqrt(r2);
  return uLampE[i] * (sink(dot(n, l), 0.2) * max(dot(l, uLampZ[i]), 0.0) / r2);
}
vec3 skyOn(vec3 n) { return PI * 0.5 * (uSkyTop + uSkyLow) + (uSkyTop - uSkyLow) * (PI / 3.0) * n.y; }
vec3 tone(vec3 c) { // Khronos PBR Neutral: keeps the colours of the clay, rolls off only the brightest light
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float p = max(c.r, max(c.g, c.b));
  if (p < 0.76) return c;
  float n = 1.0 - 0.0576 / (p + 0.24 - 0.76);
  return mix(c * n / p, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0));
}
vec3 show(vec3 c) {
  c = tone(max(c, 0.0));
  return mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}`;

const VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 aPos;
layout(location=1) in float aPart;  // bone + 32 x material
layout(location=2) in vec2 aNrm;
layout(location=3) in vec4 aPaint;  // how far inside each paint
layout(location=4) in vec4 aTone;   // colour of the clay in the way (square root); row of the colours + 32 x thinness
layout(location=5) in vec4 aT0;     // light of the room: 9 harmonics ...
layout(location=6) in vec4 aT1;
layout(location=7) in vec4 aT2;     // ... then light from clay to clay: middle, first wave (2), second wave (2), of the room
layout(location=8) in vec4 aT3;
layout(location=9) in vec4 aKey0;   // share of the first lamp for 12 turns of the toy
layout(location=10) in vec4 aKey1;
layout(location=11) in vec4 aKey2;
layout(location=12) in vec4 aRim0;  // the same for the last lamp
layout(location=13) in vec4 aRim1;
layout(location=14) in vec4 aRim2;
uniform vec4 uBone[${MAX_BONES * 3}];
uniform vec2 uOff[${MAX_BONES}];   // how much a bone is turned away from the first and the last lamp
uniform mat4 uView;
uniform vec3 uLo;
uniform float uSize;
uniform float uBand[6];   // sizes of the baked numbers, by group
uniform vec4 uBody;       // squash, lean, twist per height, turn
uniform vec4 uPlace;      // where the toy stands, its size
uniform float uLift;
uniform vec3 uEye;        // seen from the middle of this toy
uniform vec2 uFill;       // how much of the harmonics is left for a lamp of the size of the second one
uniform vec3 uUp[3];      // sky and floor, around the axis that points up
uniform vec3 uBack[3];    // the same around the axis that points to the wall
uniform vec3 uGlow;       // colours of the light from clay to clay: from the lamps, from the room
uniform vec3 uRoom;
uniform vec4 uDebug;
${GLSL_ROOM}
out vec3 vP;
centroid out vec3 vN;
centroid out vec3 vRest;
out vec4 vPaint;
centroid out vec4 vOpen;           // share of the three lamps that gets through; ambient occlusion
centroid out vec4 vAmb;            // light of the room; thinness
centroid out float vFree;          // how much of the room the mirror sees
flat out ivec2 vMat;      // material, row of the colours
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
// What the harmonics say about direction d, second and third group (the first is the same everywhere).
vec2 ask(vec3 d) {
  return vec2(uBand[1] * 0.488603 * (aT0.y * d.y + aT0.z * d.z + aT0.w * d.x),
    uBand[2] * (1.092548 * (aT1.x * d.x * d.y + aT1.y * d.y * d.z + aT1.w * d.x * d.z) + 0.315392 * aT1.z * (3.0 * d.z * d.z - 1.0) + 0.546274 * aT2.x * (d.x * d.x - d.y * d.y)));
}
// A smooth line through the 12 turns.
vec4 near(vec4 at) {
  vec4 d = abs(mod(at + 6.0, 12.0) - 6.0), a = min(d, 1.0), b = clamp(d, 1.0, 2.0);
  return ((1.5 * a - 2.5) * a * a + 1.0) + (((2.5 - 0.5 * b) * b - 4.0) * b + 2.0);
}
float turned(vec4 v0, vec4 v1, vec4 v2, float turn) {
  vec4 t = turn * 1.9098593 - vec4(0.0, 1.0, 2.0, 3.0);
  return clamp(dot(v0, near(t)) + dot(v1, near(t - 4.0)) + dot(v2, near(t - 8.0)), 0.0, 1.0);
}
void main() {
  vec3 rest = uLo + aPos * uSize;
  vec3 n0 = unoct(aNrm);
  int part = int(aPart), bone = part & 31, b = bone * 3;
  vec4 r0 = uBone[b], r1 = uBone[b + 1], r2 = uBone[b + 2], q = vec4(rest, 1.0);
  vec3 p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  vec3 n = vec3(dot(cross(r1.xyz, r2.xyz), n0), dot(cross(r2.xyz, r0.xyz), n0), dot(cross(r0.xyz, r1.xyz), n0));
  // the whole body: turn (with a twist), lean, squash
  float h = p.y + 1.0, a = uBody.w + uBody.z * h, c = cos(a), s = sin(a);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
  n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  p.x += uBody.y * h * h * 0.25;
  n.y -= n.x * uBody.y * h * 0.5;
  float w = inversesqrt(uBody.x);
  p = vec3(p.x * w, h * uBody.x - 1.0, p.z * w);
  n = normalize(vec3(n.x / w, n.y / uBody.x, n.z / w));
  vP = p;
  vP.y += uLift;
  vN = n;
  vRest = rest;
  vPaint = aPaint * 0.2 - 0.1;
  int rowThin = int(aTone.w * 255.0 + 0.5);
  vMat = ivec2(part >> 5, rowThin & 31);
  // The baked numbers belong to the resting toy: turn the light instead of the toy.
  float all = aT0.x * uBand[0] * 0.282095;
  vec3 d = normalize(uLampAt[1] - vP);
  float k = dot(d, n);
  vec2 u;
  d = vec3(d.x * c - d.z * s, d.y, d.z * c + d.x * s);
  d = normalize(vec3(r0.x * d.x + r1.x * d.y + r2.x * d.z, r0.y * d.x + r1.y * d.y + r2.y * d.z, r0.z * d.x + r1.z * d.y + r2.z * d.z));
  float open = (1.0 + 2.0 * uFill.x * k + 0.625 * uFill.y * (3.0 * k * k - 1.0)) * 0.0795775;
  vOpen = vec4(turned(aKey0, aKey1, aKey2, a + uOff[bone].x), smoothstep(0.08, 0.92, (all + dot(ask(d), uFill)) / max(open, 0.02)), turned(aRim0, aRim1, aRim2, a + uOff[bone].y), all * 12.56637);
  // what a mirror sees here: the room, or the clay beside it?
  d = reflect(normalize(vP - uEye), n);
  k = max(dot(d, n), 0.1);
  d = vec3(d.x * c - d.z * s, d.y, d.z * c + d.x * s);
  d = normalize(vec3(r0.x * d.x + r1.x * d.y + r2.x * d.z, r0.y * d.x + r1.y * d.y + r2.y * d.z, r0.z * d.x + r1.z * d.y + r2.z * d.z));
  u = ask(d);
  vFree = smoothstep(0.1, 0.9, (all + u.x + u.y) / ((1.0 + 2.0 * k + 0.625 * (3.0 * k * k - 1.0)) * 0.0795775));
  vec3 up = normalize(r1.xyz), back = vec3(s, 0.0, -c);
  back = normalize(vec3(r0.x * back.x + r2.x * back.z, r0.y * back.x + r2.y * back.z, r0.z * back.x + r2.z * back.z));
  u = ask(up);
  vec2 v = ask(back);
  vAmb.rgb = max(all * uUp[0] + u.x * uUp[1] + u.y * uUp[2] + v.x * uBack[1] + v.y * uBack[2], 0.0);
  // ... and what the clay around throws on: its colour x the light it gets itself
  float glow = aT2.y * uBand[3] + uBand[4] * (aT2.z * c + aT2.w * s + aT3.x * (c * c - s * s) + aT3.y * 2.0 * s * c);
  vec3 tint = aTone.rgb * aTone.rgb;
  vAmb.rgb += (uGlow * max(glow, 0.0) + uRoom * aT3.z * uBand[5]) * tint * (1.0 - uDebug.y);
  vAmb.a = float(rowThin >> 5) / 7.0;
  gl_Position = uView * vec4(vP * uPlace.w + uPlace.xyz, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
precision mediump sampler3D;
in vec3 vP;
centroid in vec3 vN;
centroid in vec3 vRest;
in vec4 vPaint;
centroid in vec4 vOpen;
centroid in vec4 vAmb;
centroid in float vFree;
flat in ivec2 vMat;
uniform vec3 uEye;        // seen from the middle of this toy
uniform sampler3D uDents;
uniform highp sampler2D uClay;  // colours: a row per kind of lump, clay first, then its paints (a: 1 / width of the border)
uniform float uBump;
uniform float uSeam;      // strength of the shadow where lumps touch (less while the eyes are closed)
uniform vec4 uMat[5];     // roughness, mirror at right angles, roughness and strength of the varnish
uniform vec4 uMat2[5];    // light through the clay, own light, metal, dents
uniform vec4 uDebug;
${GLSL_ROOM}
out vec4 o;
// The room as a mirror sees it: sky above, floor below, blurred by the roughness.
vec3 room(vec3 r, float rough) {
  float t = (vP.y + 1.0) / max(-r.y, 0.02);
  vec3 q = vP + r * t;
  float far = dot(q.xz, q.xz);
  vec3 f = uFloor * (skyOn(vec3(0.0, 1.0, 0.0)) / PI + (lampOn(0, vec3(q.x, -1.0, q.z), vec3(0.0, 1.0, 0.0)) + lampOn(2, vec3(q.x, -1.0, q.z), vec3(0.0, 1.0, 0.0))) / PI);
  f *= smoothstep(0.0, 1.4, far) * 0.6 + 0.4;
  vec3 s = skyAt(r.y);
  float wide = 0.02 + rough * 0.7;
  return mix(f, s, smoothstep(-wide, wide, r.y));
}
// Share of a square lamp in the mirror lobe of a smooth surface (GGX): a sharp window on glass, a soft one on varnish.
float window(int i, vec3 r, vec3 across, float nv, float b0) {
  vec3 d = uLampAt[i] - vP;
  float z = dot(r, uLampZ[i]);
  if (z < 0.03) return 0.0;
  float t = dot(d, uLampZ[i]) / z;
  vec3 q = r * t - d;
  vec2 u = vec2(dot(q, uLampX[i]), dot(q, uLampY[i]));
  // seen flat, a mirror image gets longer, not wider
  vec2 k = vec2(dot(across, uLampX[i]), dot(across, uLampY[i]));
  float s2 = dot(uLampX[i], uLampX[i]), b = 0.8 * b0 * t / z;
  vec2 bb = b * b * max(s2 - (1.0 - nv * nv) * k * k, 0.0025 * s2) + 1e-5;
  vec2 lo = 1.0 + u, hi = 1.0 - u;
  vec2 g = 0.5 * (lo * inversesqrt(lo * lo + bb) + hi * inversesqrt(hi * hi + bb));
  return g.x * g.y * smoothstep(0.03, 0.15, z);
}
// The same for rough clay: a broad shine with a long tail. Exact in its middle and far away. gv: how much of the light comes back out towards the player.
float shine(vec3 l, float size, vec3 n, vec3 v, float gv, float a2, float f0) {
  float nl = sink(dot(n, l), 0.2);
  vec3 h = normalize(l + v);
  float nh = max(dot(n, h), 0.02), vh = max(dot(v, h), 0.02), s2 = 1.0 / (nh * nh) - 1.0;
  float r2 = size / (12.56637 * vh * nh * nh * nh) * a2, q = a2 + s2;
  float f = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
  return f * r2 / (q * q + 0.6 * r2) * vh / nh * gv * 2.0 * nl / (nl + sqrt(a2 + (1.0 - a2) * nl * nl));
}
// How much a surface of this roughness mirrors in all (Karis).
vec2 mirror(float rough, float nv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return vec2(-1.04, 1.04) * a + r.zw;
}
void main() {
  vec3 n = normalize(vN);
  int mat = vMat.x;
  vec4 m = uMat[mat], m2 = uMat2[mat];
  vec3 v = normalize(uEye - vP);
  if (m2.w > 0.0) { // dents: the slope of a noise that sticks to the clay
    vec3 g = (texture(uDents, vRest * 3.25).xyz - 0.5) * 0.91 + (texture(uDents, vRest * 0.625 + 0.37).xyz - 0.5);
    n = normalize(n - (g - n * dot(g, n)) * uBump * m2.w);
  }
  float nv = clamp(dot(n, v), 0.02, 1.0);
  // colour of the clay and of the paints on it
  vec4 row = texelFetch(uClay, ivec2(0, vMat.y), 0);
  vec3 alb = row.rgb;
  int paints = int(row.a);
  float gap = paints < 4 ? vPaint.w : 1.0; // how far the next lump is
  for (int i = 0; i < paints; i++) {
    vec4 q = texelFetch(uClay, ivec2(i + 1, vMat.y), 0);
    float k = clamp(0.5 + vPaint[i] * q.a, 0.0, 1.0);
    alb = mix(alb, q.rgb, k * k * (3.0 - 2.0 * k));
  }
  // where two lumps touch: a thin dark line, and the shadow of the one that stands out
  float seam = 1.0, crest = 1.0;
  if (mat == 0 && gap < 0.09) {
    vec3 r1 = cross(dFdy(vP), n), r2 = cross(n, dFdx(vP));
    float det = dot(dFdx(vP), r1);
    vec3 away = (r1 * dFdx(gap) + r2 * dFdy(gap)) / (abs(det) > 1e-12 ? det : 1e-12);
    float steep = length(away), g = max(gap, 0.0), sure = uSeam * clamp(2.2 - steep, 0.0, 1.0) * smoothstep(0.085, 0.045, g);
    vec3 l = normalize(uLampAt[0] - vP);
    float len = 0.05 * min(max(-dot(l, away) / (steep + 1e-5), 0.0) / max(dot(l, n), 0.25), 1.3);
    crest = 1.0 - sure * smoothstep(0.0, 0.02, len) * (1.0 - smoothstep(0.2, 1.0, g / (len + 0.004)));
    seam = 1.0 - uSeam * 0.6 * exp(-g * 55.0);
  }
  // the lamps: light on the clay, broad shine of the clay itself (or a mirror), and a thin varnish
  float a1 = m.x * m.x, a2 = m.z * m.z;
  vec2 k1 = mirror(m.x, nv), k2 = mirror(m.z, nv);
  vec3 f0 = mix(vec3(m.y), alb, m2.z);
  vec3 r = 2.0 * nv * n - v;
    vec3 across = normalize(cross(v, n) + 1e-5);
  float gv = 2.0 / (nv + sqrt(a1 * a1 + (1.0 - a1 * a1) * nv * nv));
  float occ = vFree;
  vec3 full = f0 * k1.x + k1.y;
  vec3 s1 = room(r, m.x) * occ * full, s2 = m.w > 0.0 ? room(r, m.z) * occ : vec3(0.0), E = vAmb.rgb;
  for (int i = 0; i < 3; i++) {
    vec3 d = uLampAt[i] - vP;
    float r2 = dot(d, d);
    vec3 l = d * inversesqrt(r2);
    float face = max(dot(l, uLampZ[i]), 0.0) / r2;
    float c = dot(n, l), s = i == 0 ? 0.24 : i == 1 ? 0.29 : 0.21;
    vec3 k = vec3(sink(c, s));
    if (m2.x > 0.0) k = mix(k, vec3(sink(c, s + 0.32), sink(c, s + 0.17), sink(c, s + 0.12)), m2.x);
    float open = i == 0 ? vOpen.x * crest : vOpen[i];
    E += uLampE[i] * k * (open * face / PI);
    if (mat == 0) s1 += uLampL[i] * (shine(l, face * uLampS[i], n, v, gv, a1 * a1, m.y) * open);
    else s1 += uLampL[i] * full * (window(i, r, across, nv, 2.0 * a1) * open);
    if (m.w > 0.0) s2 += uLampL[i] * (window(i, r, across, nv, 2.0 * a2) * open);
  }
  float coat = (0.04 * k2.x + k2.y) * m.w;
  E *= seam;
  if (m2.x > 0.0) E += E * vec3(0.42, 0.34, 0.20) * vAmb.a * vAmb.a; // thin parts glow
  s1 += full * alb * E * (0.6 * (1.0 - occ)); // where the room is hidden, clay mirrors clay
  vec3 c = alb * E * (1.0 - m2.z) * (1.0 - full.g) + s1;
  c = c * (1.0 - coat) + coat * s2 + alb * m2.y;
  if (uDebug.x > 0.5) c = uDebug.x < 1.5 ? vec3(vOpen.w) : uDebug.x < 2.5 ? vOpen.xyz : uDebug.x < 3.5 ? E : uDebug.x < 4.5 ? s1 + coat * s2 : uDebug.x < 5.5 ? n * 0.5 + 0.5 : uDebug.x < 6.5 ? vAmb.rgb : vAmb.aaa;
  o = vec4(uDebug.z > 0.5 ? c * 0.25 : show(c), 1.0);
}`;

/** Floor and wall of the studio, with the shadow of the toy. */
const ROOM_VERT = `#version 300 es
precision highp float;
out vec2 at;
void main() {
  at = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(at, 1.0, 1.0);
}`;
const ROOM_FRAG = `#version 300 es
precision highp float;
precision mediump sampler3D;
in vec2 at;
uniform vec3 uEye;
uniform vec3 uRight;      // to the edge of the picture
uniform vec3 uTall;
uniform vec3 uAhead;
uniform sampler3D uShade;
uniform vec4 uToy;        // place of the toy on the floor, its size, height above the floor
uniform float uTurn;
uniform vec3 uBounce;      // light of the floor on the wall
uniform vec3 uGlowT;       // light of the toy itself
uniform vec3 uGrid;        // turns, points per side, half its side
${GLSL_ROOM}
out vec4 o;
void main() {
  vec3 d = normalize(uAhead + uRight * at.x + uTall * at.y);
  // a floor that bends up into a wall
  float r = 2.2, tw = d.z < 0.0 ? (-uWall - uEye.z) / d.z : 1e6, tf = d.y < 0.0 ? (-1.0 - uEye.y) / d.y : 1e6;
  vec3 p = uEye + d * tf, n = vec3(0.0, 1.0, 0.0);
  if (tf > 1e5 || p.z < -uWall + r) {
    p = uEye + d * tw;
    n = vec3(0.0, 0.0, 1.0);
    if (p.y < -1.0 + r) {
      vec2 c = vec2(-1.0 + r, -uWall + r), e = uEye.yz - c;
      float A = dot(d.yz, d.yz), B = dot(e, d.yz), C = dot(e, e) - r * r;
      p = uEye + d * ((-B + sqrt(max(B * B - A * C, 0.0))) / A);
      n = vec3(0.0, (c - p.yz) / r);
    }
  }
  vec4 open = vec4(1.0);
  if (n.y > 0.99) {
    float a = uTurn, c = cos(a), s = sin(a);
    vec2 q = (p.xz - uToy.xy) / uToy.z;
    vec2 h = vec2(q.x * c - q.y * s, q.y * c + q.x * s) / (2.0 * uGrid.z) + 0.5;
    vec2 edge = smoothstep(vec2(0.0), vec2(0.12), h) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - h);
    // the points of the volume sit in the middle of its texels
    open = mix(vec4(1.0), texture(uShade, vec3((h * (uGrid.y - 1.0) + 0.5) / uGrid.y, a / 6.2831853 + 0.5 / uGrid.x)), edge.x * edge.y);
  }
  // the toy hides a part of the room and throws its own light there instead
  vec3 E = skyOn(n) * open.w + uGlowT * (1.0 - open.w) * (0.2 + open.w) + lampOn(0, p, n) * open.x + lampOn(1, p, n) * open.y + lampOn(2, p, n) * open.z;
  E += uBounce * smoothstep(1.0, 0.0, n.y); // the wall gets the light of the floor in front of it
  vec3 c = uFloor * E / PI;
  if (n.y > 0.99) { // a soft sheen towards the lamp behind
    vec3 v = -d, l = uLampAt[2] - p, z = uLampAt[2] - p;
    float r2 = dot(l, l), nv = max(v.y, 0.02), al = 0.49;
    l *= inversesqrt(r2);
    vec3 h = normalize(l + v);
    float a2 = al * al, s2 = 1.0 / (h.y * h.y) - 1.0, q = a2 + s2, vh = max(dot(v, h), 0.05);
    float R = uLampS[2] * max(dot(l, uLampZ[2]), 0.0) / r2 / (12.56637 * vh * h.y * h.y * h.y) * a2;
    c += uLampL[2] * open.z * (0.016 + 0.984 * pow(1.0 - vh, 5.0)) * R / (q * q + R) * vh / h.y * 2.0 * l.y / ((1.0 - al) * 2.0 * l.y * nv + al * (l.y + nv));
  }
  o = vec4(show(c), 1.0);
}`;

function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const p = gl.createProgram() as WebGLProgram;
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const s = gl.createShader(kind) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  return p;
}

/** Names of the uniforms of a program, looked up once. */
function places(gl: WebGL2RenderingContext, p: WebGLProgram): Record<string, WebGLUniformLocation | null> {
  const out: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const u = gl.getActiveUniform(p, i);
    if (u) out[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name);
  }
  return out;
}

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

/** One toy on the graphics chip. */
export interface ToyMesh {
  data: ToyData;
  vao: WebGLVertexArrayObject;
  bufs: WebGLBuffer[];
  ground: WebGLTexture;
  clay: WebGLTexture;
}

/** How a toy stands at this moment: matrices of its bones and the shape of the whole body. */
export interface Pose {
  /** Three rows of four numbers per bone. */
  bones: Float32Array;
  squash: number;
  lean: number;
  twist: number;
  /** Turn around the upright axis (radians) and height above the floor. */
  yaw: number;
  lift: number;
  /** Strength of the thin shadow around the eyes, 1 when left out. */
  seam?: number;
}

export interface Camera {
  eye: V3;
  look: V3;
  /** Focal length in heights of the picture. */
  focal: number;
}

const DENTS = 32;

/** Slope of a soft noise that repeats: 8 bumps per side. */
function dents(): Uint8Array {
  const N = DENTS;
  const cells = 8;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const v = Float32Array.from({ length: cells ** 3 }, rnd);
  const at = (i: number, j: number, k: number) => v[((i + cells) % cells) + cells * (((j + cells) % cells) + cells * ((k + cells) % cells))];
  const f = new Float32Array(N ** 3);
  const s = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const q = [x, y, z].map((c) => ((c + 0.5) * cells) / N);
        const i = q.map(Math.floor);
        const [a, b, c] = q.map((e, w) => s(e - i[w]));
        const l = (p: number, r: number, t: number) => p + (r - p) * t;
        const g = (j: number, k: number) => l(at(i[0], i[1] + j, i[2] + k), at(i[0] + 1, i[1] + j, i[2] + k), a);
        f[x + N * (y + N * z)] = l(l(g(0, 0), g(1, 0), b), l(g(0, 1), g(1, 1), b), c);
      }
  const out = new Uint8Array(N ** 3 * 4);
  const F = (x: number, y: number, z: number) => f[((x + N) % N) + N * (((y + N) % N) + N * ((z + N) % N))];
  const put = (d: number) => Math.max(0, Math.min(255, Math.round((d * 1.1 + 0.5) * 255)));
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const o = 4 * (x + N * (y + N * z));
        out[o] = put(F(x + 1, y, z) - F(x - 1, y, z));
        out[o + 1] = put(F(x, y + 1, z) - F(x, y - 1, z));
        out[o + 2] = put(F(x, y, z + 1) - F(x, y, z - 1));
        out[o + 3] = 255;
      }
  return out;
}

/** Materials: clay, gloss, light, glass, metal (the order of toykit.py). */
const MAT = new Float32Array([0.46, 0.0336, 0.28, 0.1, 0.12, 0.04, 0.03, 0.6, 0.3, 0.04, 0, 0, 0.08, 0.064, 0.03, 1, 0.3, 0.04, 0.15, 0.5]);
const MAT2 = new Float32Array([0.16, 0, 0, 1, 0, 0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0, 0.55, 0]);

/** Real spherical harmonics around one axis: value of group l for the cosine c, times (2l + 1) / 4 pi. */
function legendre(c: number): number[] {
  return [1, 3 * c, 5 * (1.5 * c * c - 0.5)].map((v) => v / (4 * Math.PI));
}

export class ToyStage {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  private toy: WebGLProgram;
  private room: WebGLProgram;
  private uT: Record<string, WebGLUniformLocation | null>;
  private uR: Record<string, WebGLUniformLocation | null>;
  private readonly noise: WebGLTexture;
  private readonly empty: WebGLVertexArrayObject;
  private look: Look = STUDIO;
  private readonly off = new Float32Array(MAX_BONES * 2);
  debug: [number, number, number, number] = [0, 0, 0, 0];
  bump = 0.04;

  constructor(canvas: HTMLCanvasElement, keep = false) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: keep });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.toy = program(gl, VERT, FRAG);
    this.room = program(gl, ROOM_VERT, ROOM_FRAG);
    for (const p of [this.toy, this.room]) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const logs = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n');
        throw new Error('toy shader: ' + gl.getProgramInfoLog(p) + '\n' + logs);
      }
    }
    this.uT = places(gl, this.toy);
    this.uR = places(gl, this.room);
    this.noise = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, DENTS, DENTS, DENTS, 0, gl.RGBA, gl.UNSIGNED_BYTE, dents());
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.empty = gl.createVertexArray() as WebGLVertexArrayObject;
    this.setLook(STUDIO);
  }

  add(data: ToyData): ToyMesh {
    const gl = this.gl;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
    const at = (i: number, n: number, type: number, norm: boolean, off: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, norm, STRIDE, off);
    };
    at(0, 3, gl.UNSIGNED_SHORT, true, 0);
    at(1, 1, gl.UNSIGNED_BYTE, false, 6);
    at(2, 2, gl.SHORT, true, 8);
    at(3, 4, gl.UNSIGNED_BYTE, true, 12);
    at(4, 4, gl.UNSIGNED_BYTE, true, 16);
    for (let k = 0; k < 4; k++) at(5 + k, 4, gl.BYTE, true, 20 + 4 * k);
    for (let k = 0; k < 6; k++) at(9 + k, 4, gl.UNSIGNED_BYTE, true, 36 + 4 * k);
    const ib = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const ground = gl.createTexture() as WebGLTexture;
    const [turns, side] = data.info.ground;
    gl.bindTexture(gl.TEXTURE_3D, ground);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, side, side, turns, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.ground);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT);
    // Colours: a row per kind of lump (clay, then its paints).
    const rows = data.info.paint;
    const px = new Float32Array(5 * 4 * rows.length);
    rows.forEach((row, y) =>
      row.forEach((c, x) => {
        const paint = typeof c !== 'string';
        px.set([...lin(paint ? c[0] : c), paint ? 1 / c[1] : row.length - 1], (y * 5 + x) * 4);
      }),
    );
    const clay = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, clay);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 5, rows.length, 0, gl.RGBA, gl.FLOAT, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return { data, vao, bufs: [vb, ib], ground, clay };
  }

  free(m: ToyMesh): void {
    const gl = this.gl;
    gl.deleteVertexArray(m.vao);
    m.bufs.forEach((b) => gl.deleteBuffer(b));
    gl.deleteTexture(m.ground);
    gl.deleteTexture(m.clay);
  }

  /** Lamps, sky and floor as numbers for the shaders. */
  setLook(look: Look): void {
    this.look = look;
    const gl = this.gl;
    const at: number[] = [];
    const X: number[] = [];
    const Y: number[] = [];
    const Z: number[] = [];
    const E: number[] = [];
    const L: number[] = [];
    const W: number[] = [];
    look.lamps.forEach((l, i) => {
      const z = unit([l.at[0] - AIMS[i][0], l.at[1] - AIMS[i][1], l.at[2] - AIMS[i][2]]);
      const x = unit(cross([0, 1, 0], z));
      const y = cross(z, x);
      at.push(...l.at);
      X.push(...times(x, 2 / l.side));
      Y.push(...times(y, 2 / l.side));
      Z.push(...z);
      const e = times(l.color, l.watts / Math.PI);
      E.push(...e);
      L.push(...times(e, 1 / (l.side * l.side)));
      if (i !== 1) return;
      // A round lamp of the same size, group by group.
      const ca = Math.cos(Math.atan((l.side * 0.565) / Math.hypot(...l.at)));
      const P = [1, ca, 1.5 * ca * ca - 0.5, 2.5 * ca ** 3 - 1.5 * ca];
      for (let k = 1; k <= 2; k++) W.push((P[k - 1] - P[k + 1]) / ((2 * k + 1) * (1 - ca)));
    });
    const { up, back } = this.surroundings();
    for (const [p, u] of [
      [this.toy, this.uT],
      [this.room, this.uR],
    ] as const) {
      gl.useProgram(p);
      if (u.uLampAt) gl.uniform3fv(u.uLampAt, at);
      if (u.uLampX) gl.uniform3fv(u.uLampX, X);
      if (u.uLampY) gl.uniform3fv(u.uLampY, Y);
      if (u.uLampZ) gl.uniform3fv(u.uLampZ, Z);
      if (u.uLampE) gl.uniform3fv(u.uLampE, E);
      if (u.uLampL) gl.uniform3fv(u.uLampL, L);
      if (u.uFill) gl.uniform2fv(u.uFill, W);
      if (u.uLampS) gl.uniform1fv(u.uLampS, look.lamps.map((l) => l.side * l.side));
      if (u.uSkyTop) gl.uniform3fv(u.uSkyTop, times(look.skyTop, look.sky));
      if (u.uSkyLow) gl.uniform3fv(u.uSkyLow, times(look.skyLow, look.sky));
      if (u.uFloor) gl.uniform3fv(u.uFloor, look.floor);
      if (u.uWall) gl.uniform1f(u.uWall, look.wall);
      if (u.uUp) gl.uniform3fv(u.uUp, up);
      if (u.uBack) gl.uniform3fv(u.uBack, back);
      // The bounced light was baked for the lamps of the studio: white and about half as strong as the first lamp.
      if (u.uGlow) gl.uniform3fv(u.uGlow, times([1.06, 0.99, 0.91], look.lamps[0].watts / STUDIO.lamps[0].watts));
      if (u.uBounce) {
        const f = [3, 6, 9].map((z) => this.onFloor([0, -1, z - look.wall], [0, 1, 0]));
        gl.uniform3fv(u.uBounce, [0, 1, 2].map((k) => ((f[0][k] + f[1][k] + f[2][k]) / 3) * Math.PI * 0.13));
      }
      if (u.uRoom) gl.uniform3fv(u.uRoom, times(up.slice(0, 3) as V3, 1.1 / (4 * Math.PI)));
      if (u.uMat) gl.uniform4fv(u.uMat, MAT);
      if (u.uMat2) gl.uniform4fv(u.uMat2, MAT2);
    }
  }

  /** Light of a point of the floor (or wall) without shadows: what the shader does in lampOn and skyOn. */
  private onFloor(p: V3, n: V3): V3 {
    const { skyTop, skyLow, sky, lamps, floor } = this.look;
    const out: V3 = [0, 0, 0];
    for (let c = 0; c < 3; c++) out[c] = sky * (Math.PI * 0.5 * (skyTop[c] + skyLow[c]) + ((skyTop[c] - skyLow[c]) * Math.PI * n[1]) / 3);
    lamps.forEach((l, i) => {
      const d: V3 = [l.at[0] - p[0], l.at[1] - p[1], l.at[2] - p[2]];
      const z = unit([l.at[0] - AIMS[i][0], l.at[1] - AIMS[i][1], l.at[2] - AIMS[i][2]]);
      const e = unit(d);
      const k = (Math.max(0, dot(n, e)) * Math.max(0, dot(e, z)) * l.watts) / Math.PI / dot(d, d);
      for (let c = 0; c < 3; c++) out[c] += l.color[c] * k;
    });
    return [(out[0] * floor[0]) / Math.PI, (out[1] * floor[1]) / Math.PI, (out[2] * floor[2]) / Math.PI];
  }

  /** Sky, floor and wall seen from the middle of a toy, as groups around "up" and around "to the wall". */
  private surroundings(): { up: number[]; back: number[] } {
    const { skyTop, skyLow, sky, wall } = this.look;
    const N = 3000;
    // For each group l: light = a * P(up) + b * P(back), least squares over the sphere (the two overlap by P(0)).
    const A = [0, 1, 2].map(() => [0, 0, 0]);
    const Bk = [0, 1, 2].map(() => [0, 0, 0]);
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * i + 1) / N;
      const r = Math.sqrt(1 - y * y);
      const f = 2.3999632 * i;
      const d: V3 = [r * Math.cos(f), y, r * Math.sin(f)];
      let c: V3 = [0, 1, 2].map((k) => sky * (skyLow[k] + (skyTop[k] - skyLow[k]) * (y * 0.5 + 0.5))) as V3;
      const tw = d[2] < 0 ? -wall / d[2] : Infinity;
      const tf = d[1] < 0 ? -0.9 / d[1] : Infinity;
      if (tf < tw && tf < 30) c = this.onFloor([d[0] * tf, -1, d[2] * tf], [0, 1, 0]);
      else if (tw < Infinity && Math.abs(d[0] * tw) < 30 && d[1] * tw < 30) c = this.onFloor([d[0] * tw, d[1] * tw, -wall], [0, 0, 1]);
      const pu = legendre(d[1]);
      const pb = legendre(-d[2]);
      const w = (4 * Math.PI) / N;
      for (let l = 0; l < 3; l++)
        for (let k = 0; k < 3; k++) {
          A[l][k] += c[k] * pu[l] * w;
          Bk[l][k] += c[k] * pb[l] * w;
        }
    }
    const up: number[] = [];
    const back: number[] = [];
    const zero = legendre(0);
    const one = legendre(1);
    for (let l = 0; l < 3; l++) {
      const q = l ? zero[l] / one[l] : 0; // overlap of the two axes
      for (let k = 0; k < 3; k++) {
        const s = (4 * Math.PI) / (2 * l + 1);
        const a = A[l][k] * s;
        const b = l ? Bk[l][k] * s : 0;
        const det = 1 - q * q;
        // The baked numbers are asked with plain harmonics, whose sum over a group is (2l + 1) / 4 pi x P.
        up.push(l ? (a - q * b) / det : a / 0.282095 / 0.282095 / (4 * Math.PI));
        back.push(l ? (b - q * a) / det : 0);
      }
    }
    return { up, back };
  }

  /** How far each bone is turned away from the first and the last lamp, around the upright axis. */
  private offsets(pose: Pose): Float32Array {
    const out = this.off;
    const m = pose.bones;
    const c = Math.cos(pose.yaw);
    const s = Math.sin(pose.yaw);
    for (let k = 0; k < 2; k++) {
      const [X, Y, Z] = this.look.lamps[k * 2].at;
      const x = X * c - Z * s;
      const z = Z * c + X * s;
      const at = Math.atan2(x, z);
      for (let b = 0; b < MAX_BONES; b++) {
        const o = b * 12;
        if (m[o] === 0 && m[o + 5] === 0) continue; // no such bone
        let d = at - Math.atan2(m[o] * x + m[o + 4] * Y + m[o + 8] * z, m[o + 2] * x + m[o + 6] * Y + m[o + 10] * z);
        d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
        out[b * 2 + k] = d;
      }
    }
    return out;
  }

  /** Draws floor and toys. */
  draw(cam: Camera, actors: { mesh: ToyMesh; pose: Pose; x: number; z: number; scale: number }[]): void {
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    const f = unit([cam.look[0] - cam.eye[0], cam.look[1] - cam.eye[1], cam.look[2] - cam.eye[2]]);
    const r = unit(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    const asp = w / h;
    // room
    const first = actors[0];
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.room);
    gl.bindVertexArray(this.empty);
    gl.uniform3fv(this.uR.uEye, cam.eye);
    gl.uniform3fv(this.uR.uRight, times(r, asp * 0.5));
    gl.uniform3fv(this.uR.uTall, times(u, 0.5));
    gl.uniform3fv(this.uR.uAhead, times(f, cam.focal));
    if (first) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, first.mesh.ground);
      gl.uniform1i(this.uR.uShade, 0);
      gl.uniform4f(this.uR.uToy, first.x, first.z, first.scale, first.pose.lift);
      gl.uniform1f(this.uR.uTurn, first.pose.yaw);
      gl.uniform3fv(this.uR.uGrid, first.mesh.data.info.ground);
      gl.uniform3fv(this.uR.uGlowT, times(first.mesh.data.info.glow as V3, 1.6));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // toys
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(this.toy);
    const U = this.uT;
    const near = 0.5;
    const far = 40;
    const sx = (2 * cam.focal) / asp;
    const sy = 2 * cam.focal;
    const zz = (far + near) / (near - far);
    const zw = (2 * far * near) / (near - far);
    const e = cam.eye;
    const tx = -dot(r, e);
    const ty = -dot(u, e);
    const tz = dot(f, e);
    // projection x view, column by column
    gl.uniformMatrix4fv(U.uView, false, [
      sx * r[0], sy * u[0], -f[0] * zz, f[0],
      sx * r[1], sy * u[1], -f[1] * zz, f[1],
      sx * r[2], sy * u[2], -f[2] * zz, f[2],
      sx * tx, sy * ty, tz * zz + zw, -tz,
    ]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.uniform1i(U.uDents, 1);
    gl.uniform1f(U.uBump, this.bump);
    gl.uniform4fv(U.uDebug, this.debug);
    for (const a of actors) {
      const I = a.mesh.data.info;
      gl.uniform4fv(U.uBone, a.pose.bones);
      gl.uniform3fv(U.uLo, I.lo);
      gl.uniform1f(U.uSize, (I.size * 65535) / 65532);
      gl.uniform1fv(U.uBand, I.band);
      gl.uniform2fv(U.uOff, this.offsets(a.pose));
      gl.uniform4f(U.uBody, a.pose.squash, a.pose.lean, a.pose.twist, a.pose.yaw);
      gl.uniform4f(U.uPlace, a.x, a.scale - 1, a.z, a.scale);
      gl.uniform1f(U.uLift, a.pose.lift);
      gl.uniform1f(U.uSeam, a.pose.seam ?? 1);
      gl.uniform3f(U.uEye, (e[0] - a.x) / a.scale, (e[1] + 1) / a.scale - 1, (e[2] - a.z) / a.scale);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, a.mesh.clay);
      gl.uniform1i(U.uClay, 2);
      gl.bindVertexArray(a.mesh.vao);
      gl.drawElements(gl.TRIANGLES, a.mesh.data.indices.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
  }
}

/** Bones by name: turn in degrees (x, y, z), size (x, y, z), shift (x, y, z); what is left out keeps still. */
export type Moves = Record<string, number[] | undefined>;

const RAD = Math.PI / 180;

/** Matrices of the bones, like pose() in toykit.py. */
export function setBones(d: ToyData, moves: Moves, out: Float32Array): void {
  const { bones, pivots, up } = d.info;
  for (let i = 0; i < bones.length; i++) {
    const q = moves[bones[i]];
    const o = i * 12;
    const p = pivots[i];
    let m: number[];
    if (!q) m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    else {
      const [ca, sa, cb, sb, cc, sc] = [Math.cos(q[0] * RAD), Math.sin(q[0] * RAD), Math.cos(q[1] * RAD), Math.sin(q[1] * RAD), Math.cos(q[2] * RAD), Math.sin(q[2] * RAD)];
      const sx = q[3] ?? 1;
      const sy = q[4] ?? 1;
      const sz = q[5] ?? 1;
      // Rz * Ry * Rx * size
      const a = [
        cc * cb * sx, (cc * sb * sa - sc * ca) * sy, (cc * sb * ca + sc * sa) * sz,
        sc * cb * sx, (sc * sb * sa + cc * ca) * sy, (sc * sb * ca - cc * sa) * sz,
        -sb * sx, cb * sa * sy, cb * ca * sz,
      ];
      const t = [0, 1, 2].map((r) => p[r] + (q[6 + r] ?? 0) - (a[3 * r] * p[0] + a[3 * r + 1] * p[1] + a[3 * r + 2] * p[2]));
      m = [a[0], a[1], a[2], t[0], a[3], a[4], a[5], t[1], a[6], a[7], a[8], t[2]];
    }
    const j = up[i];
    if (j >= 0 && j < i) {
      const P = out.subarray(j * 12, j * 12 + 12);
      const c = new Array(12);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 4; k++) c[4 * r + k] = P[4 * r] * m[k] + P[4 * r + 1] * m[4 + k] + P[4 * r + 2] * m[8 + k] + (k === 3 ? P[4 * r + 3] : 0);
      m = c;
    }
    out.set(m, o);
  }
}

/** Bones of a singing mouth (0 to 1) and closing eyes (0 to 1), like face() in toykit.py. */
export function face(sing: number, blink: number, more: Moves = {}): Moves {
  const k = Math.max(1 - blink, 0.08);
  const eye = [0, 0, 0, 1, k, 1];
  const none = [0, 0, 0, 0.001, 0.001, 0.001];
  const open = sing > 0.06;
  return { eyeL: eye, eyeR: eye, eye, mouth: open ? [0, 0, 0, 0.55 + 0.45 * sing, sing, 1] : none, smile: open ? none : undefined, jaw: [24 * sing, 0, 0], ...more };
}
