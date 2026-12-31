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

import { chip } from './chip'; // 5.0
import { Lens } from './lens';
import { glLost } from './trail'; // 3.0.2
import { STRIDE } from './toy-data';
import { hairs, skinFrag, skinVert } from './toy-skin'; // 5.0
import type { ToyData } from './toy-data';

export type Uniforms = Record<string, WebGLUniformLocation | null>;

export const MAX_BONES = 20;

export type V3 = [number, number, number];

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

export const GLSL_ROOM = `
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

/** Mirrors and shines of clay, glass and varnish; needs vP, the point in the light (its floor at y = -1). */
export const GLSL_SHINE = `
// The room as a mirror sees it: sky above, floor below; the border between them as soft as the surface is rough.
vec3 gRoomLow, gRoomTop;
void seeRoom(vec3 r) {
  float t = (vP.y + 1.0) / max(-r.y, 0.02);
  vec3 q = vP + r * t;
  q.y = -1.0;
  gRoomLow = uFloor * (skyOn(vec3(0.0, 1.0, 0.0)) + lampOn(0, q, vec3(0.0, 1.0, 0.0)) + lampOn(2, q, vec3(0.0, 1.0, 0.0))) / PI * (smoothstep(0.0, 1.4, dot(q.xz, q.xz)) * 0.6 + 0.4);
  gRoomTop = skyAt(r.y);
}
vec3 room(float up, float rough) {
  float wide = 0.02 + rough * 0.7;
  return mix(gRoomLow, gRoomTop, smoothstep(-wide, wide, up));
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
`;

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
uniform vec2 uShift;      // moves the picture on the screen
uniform vec3 uLo;
uniform float uSize;
uniform float uBand[6];   // sizes of the baked numbers, by group
uniform vec4 uBody;       // squash, lean, twist per height, turn
uniform vec4 uLife;       // 5.0: how much its chest swells, bends to the front, hips to the side, height of the chest
uniform vec4 uPlace;      // where the toy stands, its size
uniform float uLift;
uniform vec4 uFit;        // the painted picture on the toy: left, bottom, width, height
uniform vec4 uWake;       // 1 = as the picture: colours, flatness, parts outside it hidden; glow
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
out vec2 vCell;           // place on the painted picture, 0 to 1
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
  vCell = (p.xy - uFit.xy) / uFit.zw;
  if (uWake.y + uWake.z > 0.0) {
    // parts outside the picture hide behind it and pop out; the whole starts flat
    vec2 mid = uFit.xy + 0.5 * uFit.zw, half2 = 0.5 * uFit.zw;
    float away = smoothstep(0.0, 0.17, length(max(abs(p.xy - mid) - half2 - 0.19, 0.0))) * uWake.z;
    p.xy = mix(p.xy, mid + clamp(p.xy - mid, -0.62 * half2, 0.62 * half2), away);
    p.z -= 0.34 * max(away, 0.0);
    float thin = 1.0 - 0.86 * uWake.y;
    p.z = 0.2 * uWake.y + p.z * thin;
    n.z /= max(thin, 0.05);
  }
  // the whole body: its chest swells, it bends to the side and to the front, its hips go to the side; then turn (with a twist), squash
  float h = p.y + 1.0, a = uBody.w + uBody.z * h, c = cos(a), s = sin(a), ch = h - uLife.w;
  p.xz *= 1.0 + uLife.x * exp(-9.0 * ch * ch);
  p.xz += vec2(uBody.y * h * h * 0.25 + uLife.z * h * (2.0 - h), uLife.y * h * h * 0.25);
  n.y -= n.x * (uBody.y * h * 0.5 + uLife.z * (2.0 - 2.0 * h)) + n.z * uLife.y * h * 0.5;
  h += uLife.x * 0.4 * smoothstep(-0.4, 0.4, ch);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
  n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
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
  gl_Position.xy += uShift * gl_Position.w;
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
in vec2 vCell;
uniform vec4 uWake;
uniform sampler2D uPicture;  // the painted picture, one pixel per tile
uniform vec2 uTiles;
uniform sampler3D uDents;
uniform highp sampler2D uClay;  // colours: a row per kind of lump, clay first, then its paints (a: 1 / width of the border)
uniform float uBump;
uniform float uSeam;      // strength of the shadow where lumps touch (less while the eyes are closed)
uniform float uShady;     // 5.0: share of the first lamp that something else keeps away
uniform float uVanish;    // 5.0: share of its points that are left out (a ghost, a driver between the camera and the player)
uniform vec4 uMat[5];     // roughness, mirror at right angles, roughness and strength of the varnish
uniform vec4 uMat2[5];    // light through the clay, own light, metal, dents
uniform vec4 uDebug;
${GLSL_ROOM}
out vec4 o;
${GLSL_SHINE}
void main() {
  if (uVanish > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uVanish) discard;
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
  float tile = 0.0;
  vec3 paint = alb;
  if (uWake.x > 0.0) { // the painted tiles melt from the middle: their borders blur, their cushions sink in, their colours run
    float wob = texture(uDents, vec3(vCell * 0.9, 0.3)).x - 0.5;
    float m = smoothstep(0.0, 0.55, uWake.x * 1.65 - 0.35 + 0.5 * (length(vCell - 0.5) - 0.4) + 0.5 * wob);
    vec2 at = vec2(vCell.x + 0.12 * wob * (1.0 - uWake.x), 1.0 - vCell.y - 0.08 * (1.0 - uWake.x)) * uTiles;
    vec2 e = fract(at) - 0.5;
    float soft = smoothstep(0.6, 1.0, uWake.x);
    vec2 k = smoothstep(vec2(0.44 * soft), vec2(0.5), abs(e)) * 0.5 * sign(e);
    vec4 q = texture(uPicture, (floor(at) + 0.5 + k) / uTiles);
    tile = m * q.a;
    q.rgb /= max(q.a, 0.01);
    paint = mix(q.rgb / 12.92, pow((q.rgb + 0.055) / 1.055, vec3(2.4)), step(0.04045, q.rgb));
    alb = mix(alb, paint, tile);
    e *= 2.0;
    n = normalize(n + vec3(e.x, -e.y, 0.0) * pow(max(abs(e.x), abs(e.y)), 7.0) * tile * soft * 1.2);
    nv = clamp(dot(n, v), 0.02, 1.0);
    tile *= smoothstep(0.55, 1.0, uWake.x); // at first it is still lit like the board
  }
  // where two lumps touch: a thin soft shadow
  float seam = mat == 0 ? 1.0 - uSeam * 0.66 * exp(-max(gap, 0.0) * 36.0) : 1.0;
  // the lamps: light on the clay, broad shine of the clay itself (or a mirror), and a thin varnish
  float a1 = m.x * m.x, a2 = m.z * m.z;
  vec2 k1 = mirror(m.x, nv), k2 = mirror(m.z, nv);
  vec3 f0 = mix(vec3(m.y), alb, m2.z);
  vec3 r = 2.0 * nv * n - v;
    vec3 across = normalize(cross(v, n) + 1e-5);
  float gv = 2.0 / (nv + sqrt(a1 * a1 + (1.0 - a1 * a1) * nv * nv));
  float occ = vFree;
  vec3 full = f0 * k1.x + k1.y;
  seeRoom(r);
  vec3 s1 = room(r.y, m.x) * occ * full, s2 = m.w > 0.0 ? room(r.y, m.z) * occ : vec3(0.0), E = vAmb.rgb;
  for (int i = 0; i < 3; i++) {
    vec3 d = uLampAt[i] - vP;
    float r2 = dot(d, d);
    vec3 l = d * inversesqrt(r2);
    float face = max(dot(l, uLampZ[i]), 0.0) / r2;
    float c = dot(n, l), s = i == 0 ? 0.24 : i == 1 ? 0.29 : 0.21;
    vec3 k = vec3(sink(c, s));
    if (m2.x > 0.0) k = mix(k, vec3(sink(c, s + 0.32), sink(c, s + 0.17), sink(c, s + 0.12)), m2.x);
    float open = vOpen[i];
    if (i == 0) open *= 1.0 - uShady;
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
  c = mix(c, paint * (0.93 + 0.55 * dot(n, vec3(-0.56, 0.83, 0.0))), tile);
  c += uWake.w * (0.35 + 0.65 * vec3(1.0, 0.93, 0.8) * pow(1.0 - nv, 2.0)); // the flash of the change
  if (uDebug.x > 0.5) c = uDebug.x < 1.5 ? vec3(vOpen.w) : uDebug.x < 2.5 ? vOpen.xyz : uDebug.x < 3.5 ? E : uDebug.x < 4.5 ? s1 + coat * s2 : uDebug.x < 5.5 ? n * 0.5 + 0.5 : uDebug.x < 6.5 ? vAmb.rgb : vAmb.aaa;
  o = vec4(uDebug.z > 0.5 ? c * 0.25 : show(c), 1.0);
}`;

/**
 * 4.0: a box around the toy (box-gl.ts): light comes in only where its sides have holes. `uHoles` is the box laid out flat, front, right, back,
 * left beside each other and the lid below: 1 = open. A lamp is seen through the point where the way to it leaves the box; the further away the
 * hole, the softer.
 */
export const GLSL_BOX = `
uniform highp sampler2D uHoles;
uniform vec4 uBoxAt;      // middle of the box; its cells in the world
uniform vec4 uBoxTurn;    // cosine and sine of its turn; 1 = it has a lid; share of its cells that are open
uniform vec4 uBoxGrid;    // cells: wide, high, deep; points per cell on uHoles
uniform vec3 uBoxHalf;    // half its size, up to the middle of its sides
vec3 boxed(vec3 p) { p -= uBoxAt.xyz; return vec3(p.x * uBoxTurn.x - p.z * uBoxTurn.y, p.y, p.z * uBoxTurn.x + p.x * uBoxTurn.y); }
vec3 boxTurned(vec3 d) { return vec3(d.x * uBoxTurn.x - d.z * uBoxTurn.y, d.y, d.z * uBoxTurn.x + d.x * uBoxTurn.y); }
float inBox(vec3 q) { vec3 d = abs(q) - uBoxHalf; return 1.0 - smoothstep(-0.03, 0.03, max(max(d.x, d.z), q.y - uBoxHalf.y)); }
float side4(vec2 at, float far, float soft) {
  float lod = log2(max(1.0, max(far, 0.0) * soft / uBoxAt.w * uBoxGrid.w));
  return textureLod(uHoles, at * uBoxGrid.w / vec2(textureSize(uHoles, 0)), lod).r;
}
// Every border on the way (a corner, the rim) is as soft as the light is far away: no hard shadow lines.
float through(vec3 q, vec3 l, float soft) {
  vec3 s = vec3(l.x < 0.0 ? -1.0 : 1.0, l.y < 0.0 ? -1.0 : 1.0, l.z < 0.0 ? -1.0 : 1.0);
  vec3 t = (s * uBoxHalf - q) / (s * max(abs(l), 1e-4)), g = uBoxGrid.xyz * 0.5;
  float near = min(t.x, t.z), r = 0.05 + max(near, 0.0) * soft * 0.55;
  vec3 a = q + l * t.x, b = q + l * t.z;
  vec3 ex = clamp(a / uBoxAt.w, -g, g), ez = clamp(b / uBoxAt.w, -g, g);
  float fx = side4(vec2(l.x > 0.0 ? 3.0 * g.x - g.x + g.z - ex.z : 4.0 * g.x + 3.0 * g.z + ex.z, g.y - ex.y), t.x, soft);
  float fz = side4(vec2(l.z > 0.0 ? ez.x + g.x : 3.0 * g.x + 2.0 * g.z - ez.x, g.y - ez.y), t.z, soft);
  float w = mix(fx, fz, smoothstep(-r, r, abs(a.z) - uBoxHalf.z));
  if (l.y > -0.5) {
    float top = 1.0;
    if (uBoxTurn.z > 0.5) {
      if (l.y <= 0.0) return w;
      vec3 e = clamp((q + l * t.y) / uBoxAt.w, -g, g);
      top = side4(vec2(e.x + g.x, 2.0 * g.y + 1.0 + e.z + g.z), t.y, soft);
    }
    w = mix(w, top, smoothstep(-r, r, q.y + l.y * near - uBoxHalf.y));
  }
  return w;
}
// Share of a lamp, and share of the room, that reach a point on clay that looks along n.
float lampIn(int i, vec3 p, vec3 q, float in1) { return in1 > 0.0 ? mix(1.0, through(q, boxTurned(normalize(uLampAt[i] - p)), 0.55), in1) : 1.0; }
float roomIn(vec3 q, vec3 n, float in1) { return in1 > 0.0 ? mix(1.0, 0.05 + 0.6 * through(q, boxTurned(n), 1.6) + 0.35 * uBoxTurn.w, in1) : 1.0; }
`;

/** The toy in a box: the same clay, lit through the holes. */
const inABox = (frag: string): string =>
  frag
    .replace('void main() {', GLSL_BOX + 'uniform vec4 uPlace;\nvoid main() {')
    .replace('int mat = vMat.x;', 'int mat = vMat.x;\n  vec3 w4 = vP * uPlace.w + uPlace.xyz, q4 = boxed(w4);\n  float in4 = inBox(q4), room4 = roomIn(q4, n, in4);')
    .replace('float occ = vFree;', 'float occ = vFree * room4;')
    .replace('E = vAmb.rgb;', 'E = vAmb.rgb * room4;')
    .replace('float open = vOpen[i];', 'float open = vOpen[i] * lampIn(i, w4, q4, in4);');

/** Floor and wall of the studio. */
const ROOM_GRID = [36, 56];
const ROOM_VERT = `#version 300 es
precision highp float;
uniform vec3 uEye;
uniform vec3 uRight;      // to the edge of the picture
uniform vec3 uTall;
uniform vec3 uAhead;
uniform vec3 uBounce;      // light of the floor on the wall
${GLSL_ROOM}
out vec3 vC;
// Everything here is smooth: the light is worked out on a grid, not for every pixel.
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6;
  vec2 at = vec2(cell % ${ROOM_GRID[0]}, cell / ${ROOM_GRID[0]}) + vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
  at = at / vec2(${ROOM_GRID[0]}.0, ${ROOM_GRID[1]}.0) * 2.0 - 1.0;
  gl_Position = vec4(at, 1.0, 1.0);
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
  vec3 E = skyOn(n) + lampOn(0, p, n) + lampOn(1, p, n) + lampOn(2, p, n);
  E += uBounce * smoothstep(1.0, 0.0, n.y); // the wall gets the light of the floor in front of it
  vec3 c = uFloor * E / PI;
  if (n.y > 0.99) { // a soft sheen towards the lamp behind
    vec3 v = -d, l = uLampAt[2] - p, z = uLampAt[2] - p;
    float r2 = dot(l, l), nv = max(v.y, 0.02), al = 0.49;
    l *= inversesqrt(r2);
    vec3 h = normalize(l + v);
    float a2 = al * al, s2 = 1.0 / (h.y * h.y) - 1.0, q = a2 + s2, vh = max(dot(v, h), 0.05);
    float R = uLampS[2] * max(dot(l, uLampZ[2]), 0.0) / r2 / (12.56637 * vh * h.y * h.y * h.y) * a2;
    c += uLampL[2] * (0.016 + 0.984 * pow(1.0 - vh, 5.0)) * R / (q * q + R) * vh / h.y * 2.0 * l.y / ((1.0 - al) * 2.0 * l.y * nv + al * (l.y + nv));
  }
  vC = show(c);
}`;
const ROOM_FRAG = `#version 300 es
precision highp float;
in vec3 vC;
uniform float uFaint;
out vec4 o;
void main() {
  // a grain finer than one step of colour: no bands
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4((vC + g / 255.0) * uFaint, uFaint);
}`;

/** A landscape instead of the room: far away soft, the ground at the feet sharp. */
const LAND_VERT = `#version 300 es
precision highp float;
uniform vec4 uBox;        // place of the picture on the screen (0 to 1 from the top left): left, top, width, height
out vec2 vAt;
void main() {
  vec2 at = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  vAt = (at - uBox.xy) / uBox.zw;
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 1.0, 1.0);
}`;
const LAND_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uSoft;
uniform sampler2D uStrip;
uniform vec3 uGround;     // average colour of the ground, as on the screen
uniform vec4 uCut;        // where the strip begins, strength of it, the line of the feet, strength of the whole
uniform float uTo;        // 4.0: how far down it is sharp
out vec4 o;
void main() {
  vec2 at = clamp(vAt, 0.0, 1.0);
  vec2 d = vec2(0.0017, 0.0010);
  vec3 c = 0.5 * (texture(uSoft, at + d).rgb + texture(uSoft, at - d).rgb);
  float k = uCut.y * smoothstep(uCut.z - 0.1, uCut.z - 0.03, vAt.y) * (1.0 - smoothstep(uTo, max(1.0, uTo + 0.02), vAt.y));
  if (k > 0.0) c = mix(c, texture(uStrip, vec2(at.x, (at.y - uCut.x) / (1.0 - uCut.x))).rgb, k);
  if (vAt.y > 0.95) { // below its edge the ground runs out in one soft colour
    vec3 e = mix(texture(uSoft, vec2(at.x, 0.97)).rgb, uGround, smoothstep(0.95, 1.03, vAt.y));
    c = mix(c, e * (1.0 - 0.25 * smoothstep(1.0, 1.5, vAt.y)), smoothstep(0.95, 1.02, vAt.y));
  }
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4((c + g / 255.0) * uCut.w, uCut.w);
}`;

/** The shadow of a toy on the floor: darkens what is there already. */
const SHADE_VERT = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uToy;        // place on the floor, height of the floor, size of the toy
uniform float uHalf;
${GLSL_ROOM}
out vec3 at;
out vec3 vSky;
out vec3 vL0;
out vec3 vL1;
out vec3 vL2;
out vec3 vShown;          // the floor without the shadow, as it is on the screen
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6;
  vec2 q = vec2(cell % 12, cell / 12) + vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
  q = (q / 6.0 - 1.0) * uHalf * 1.1;
  at = vec3(uToy.x + q.x * uToy.w, uToy.z, uToy.y + q.y * uToy.w);
  vec3 n = vec3(0.0, 1.0, 0.0);
  vSky = skyOn(n);
  vL0 = lampOn(0, at, n);
  vL1 = lampOn(1, at, n);
  vL2 = lampOn(2, at, n);
  vShown = show(uFloor * (vSky + vL0 + vL1 + vL2) / PI);
  gl_Position = uView * vec4(at + vec3(0.0, 0.002, 0.0), 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const SHADE_FRAG = `#version 300 es
precision highp float;
precision mediump sampler3D;
in vec3 at;
in vec3 vSky;
in vec3 vL0;
in vec3 vL1;
in vec3 vL2;
in vec3 vShown;
uniform vec4 uToy;
uniform vec3 uGrid;       // turns, points per side, half its side
uniform vec3 uPose;       // turn, height above the floor, strength
uniform vec3 uGlowT;      // light of the toy itself
uniform float uDisc;      // radius of the stand it is on, or 0
uniform sampler3D uShade;
${GLSL_ROOM}
out vec4 o;
float look(vec2 q, int k, float lod) {
  float c = cos(uPose.x), s = sin(uPose.x);
  vec2 h = vec2(q.x * c - q.y * s, q.y * c + q.x * s) / (2.0 * uGrid.z) + 0.5;
  vec2 e = smoothstep(vec2(0.0), vec2(0.1), h) * smoothstep(vec2(0.0), vec2(0.1), 1.0 - h);
  float v = textureLod(uShade, vec3((h * (uGrid.y - 1.0) + 0.5) / uGrid.y, uPose.x / 6.2831853 + 0.5 / uGrid.x), lod)[k];
  return mix(1.0, v, e.x * e.y);
}
void main() {
  vec2 q = (at.xz - uToy.xy) / uToy.w;
  float up = uPose.y, lod = clamp(up * 2.6, 0.0, 2.4), thin = smoothstep(0.2, 2.6, up);
  // in the air the shadow slides away from the lamps, gets wider and fainter
  float sky = mix(look(q / (1.0 + 0.35 * up), 3, lod), 1.0, smoothstep(0.0, 1.5, up));
  vec3 lit = vSky * sky + uGlowT * (1.0 - sky) * (0.2 + sky);
  vec3 d = uLampAt[0] - at;
  lit += vL0 * mix(look(q + up * d.xz / d.y, 0, lod), 1.0, thin);
  d = uLampAt[1] - at;
  lit += vL1 * mix(look(q + up * d.xz / d.y, 1, lod), 1.0, thin);
  d = uLampAt[2] - at;
  lit += vL2 * mix(look(q + up * d.xz / d.y, 2, lod), 1.0, thin);
  vec3 k = min(show(uFloor * lit / PI) / max(vShown, 0.004), 1.0);
  if (uDisc > 0.0) k = mix(k, vec3(1.0), smoothstep(uDisc - 0.02, uDisc, length(q)));
  o = vec4(mix(vec3(1.0), min(k, 1.0), uPose.z), 1.0);
}`;

/** Confetti: a small round disc of paper per piece, falling and turning by itself. */
const BIT_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aFrom;   // place, start
layout(location=1) in vec4 aFly;    // speed, size
layout(location=2) in vec4 aLook;   // colour (linear), seed
uniform mat4 uView;
uniform vec2 uShift;
uniform float uNow;
uniform float uLow;                  // 5.0: height of the floor on which they come to rest
${GLSL_ROOM}
out vec3 vC;
void main() {
  float t = uNow - aFrom.w, k = aLook.w, life = 2.2 + fract(k * 7.3) * 1.4;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (t < 0.0 || t > life) return;
  // thrown, slowed down by the air, then sailing down from side to side
  float drag = 2.6, g = (1.0 - exp(-drag * t)) / drag;
  vec3 p = aFrom.xyz + aFly.xyz * g;
  p.y -= 0.62 * (t - g) + 0.35 * t * t * 0.3;
  p.xz += vec2(sin(t * 3.1 + k * 40.0), cos(t * 2.3 + k * 90.0)) * 0.09 * min(t, 1.0);
  float a = t * (5.0 + 5.0 * fract(k * 3.7)) + k * 60.0, b = t * 2.2 + k * 20.0;
  vec3 X = vec3(cos(b), 0.0, -sin(b)), Y = vec3(sin(b) * sin(a), cos(a), cos(b) * sin(a)), n = cross(X, Y);
  if (p.y < uLow) { p.y = uLow; X = vec3(cos(k * 60.0), 0.0, sin(k * 60.0)); Y = vec3(-X.z, 0.0, X.x); n = vec3(0.0, 1.0, 0.0); }
  float q = float(gl_VertexID) * 0.6283185, s = aFly.w * smoothstep(0.0, 0.12, t) * smoothstep(0.0, 0.35, life - t);
  p += (X * cos(q) + Y * sin(q) * 0.72) * s;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  vec3 v = normalize(vec3(0.0, 0.1, 1.0));
  n = dot(n, v) < 0.0 ? -n : n;
  vC = show(aLook.rgb * (skyOn(n) + lampOn(0, p, n) + lampOn(1, p, n) + lampOn(2, p, n)) / PI);
}`;
const BIT_FRAG = `#version 300 es
precision mediump float;
in vec3 vC;
out vec4 o;
void main() { o = vec4(vC, 1.0); }`;

export function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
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
export function places(gl: WebGL2RenderingContext, p: WebGLProgram): Uniforms {
  const out: Uniforms = {};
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
  /** 5.0: first index and number of indices: all, in the middle, far away. */
  lists: [number, number][];
  /** 5.0: a sculpted character: its picture, how rough it is. */
  skin?: { colour: WebGLTexture; marks: WebGLTexture };
  /** 5.0: the longest side of its picture that was asked for. */
  most?: number;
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
  /** 5.0: how much its chest swells and how high that is (0: its feet, 2: its head); it bends to the front; its hips go to the side. */
  breath?: number;
  chest?: number;
  bow?: number;
  hips?: number;
  /** 5.0: where the eyes of a sculpted character look (to the side, up), how far they are shut, how far a smile lifts the lower lids. */
  look?: number[];
  shut?: number;
  glad?: number;
  /** 5.0: its mouth: how far open (0 to 1), how wide (-1: round, 1: broad), how much it smiles. */
  mouth?: number[];
  /** 5.0: what blows its fur about: to the side, up, to the front (1: flat). */
  gust?: number[];
}

/** 5.0: what stands around the toys in real 3D: a land (land3d.ts), the garage (showroom.ts). */
export interface Scenery {
  readonly ready: boolean;
  alpha: number;
  before(night: number): void;
  draw(view: Float32Array, shift: [number, number], eye: V3, time: number, night: number): void;
  /** 5.0: leaves something out for a slow phone; false: there is nothing left to leave out. */
  thinner?(): boolean;
}

export interface Camera {
  eye: V3;
  look: V3;
  /** Focal length in heights of the picture. */
  focal: number;
  /** 5.0: what is up for it (a road through a loop); the nearest and the furthest it sees. */
  up?: V3;
  near?: number;
  far?: number;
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

/** Projection x view of a camera, column by column; the directions it looks. */
export function viewOf(cam: Camera, asp: number, out: Float32Array): { f: V3; r: V3; u: V3 } {
  const e = cam.eye;
  const f = unit([cam.look[0] - e[0], cam.look[1] - e[1], cam.look[2] - e[2]]);
  const r = unit(cross(f, cam.up ?? [0, 1, 0]));
  const u = cross(r, f);
  const near = cam.near ?? 0.5;
  const far = cam.far ?? 40;
  const sx = (2 * cam.focal) / asp;
  const sy = 2 * cam.focal;
  const zz = (far + near) / (near - far);
  const zw = (2 * far * near) / (near - far);
  const tz = dot(f, e);
  out.set([
    sx * r[0], sy * u[0], -f[0] * zz, f[0],
    sx * r[1], sy * u[1], -f[1] * zz, f[1],
    sx * r[2], sy * u[2], -f[2] * zz, f[2],
    sx * -dot(r, e), sy * -dot(u, e), tz * zz + zw, -tz,
  ]);
  return { f, r, u };
}

/** Real spherical harmonics around one axis: value of group l for the cosine c, times (2l + 1) / 4 pi. */
function legendre(c: number): number[] {
  return [1, 3 * c, 5 * (1.5 * c * c - 0.5)].map((v) => v / (4 * Math.PI));
}

/** 5.0: a toy in the picture of the sun: only where its points are (the same way as in VERT). */
const CAST_VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 aPos;
layout(location=1) in float aPart;
uniform vec4 uBone[${MAX_BONES * 3}];
uniform mat4 uView;
uniform vec3 uLo;
uniform float uSize;
uniform vec4 uBody;
uniform vec4 uLife;
uniform vec4 uFoot;       // where it stands, its size
uniform float uLift;
uniform vec3 uTilt[3];
void main() {
  vec4 q = vec4(uLo + aPos * uSize, 1.0);
  int b = (int(aPart) & 31) * 3;
  vec3 p = vec3(dot(uBone[b], q), dot(uBone[b + 1], q), dot(uBone[b + 2], q));
  float h = p.y + 1.0, a = uBody.w + uBody.z * h, c = cos(a), s = sin(a), w = inversesqrt(uBody.x);
  p.xz += vec2(uBody.y * h * h * 0.25 + uLife.z * h * (2.0 - h), uLife.y * h * h * 0.25);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
  p = vec3(p.x * w, h * uBody.x + uLift, p.z * w) * uFoot.w;
  gl_Position = uView * vec4(uFoot.xyz + vec3(dot(uTilt[0], p), dot(uTilt[1], p), dot(uTilt[2], p)), 1.0);
}`;
const CAST_FRAG = `#version 300 es
precision mediump float;
void main() {}`;
const UPRIGHT = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** One toy (or stand) of a picture. */
export interface Actor {
  mesh: ToyMesh;
  pose: Pose;
  x: number;
  z: number;
  scale: number;
  /** Height of the floor under it (-1 when left out). */
  y?: number;
  /** Radius of the round stand it is on: its shadow ends there. */
  disc?: number;
  /** The painted picture it swells out of: one pixel per tile, its place on the toy, how much of it is left (colours, flatness, parts hidden, glow). */
  picture?: { tex: WebGLTexture; w: number; h: number; fit: number[]; wake: number[] };
  /** Throws no shadow. */
  bare?: boolean;
  /** 5.0: how it is turned about its foot (three rows), after its own turn: a driver on a slope. */
  tilt?: Float32Array | number[];
  /** 5.0: 1 and 2: with fewer triangles (a toy far away). */
  level?: number;
  /** 5.0: how much of the first lamp (the sun) something else keeps away: 0 to 1. */
  shady?: number;
  /** 5.0: how much of it one can see through: 0 to 1. */
  gone?: number;
  /** 5.0: it is not in this picture (its shadow may be). */
  hidden?: boolean;
  /** 5.0: when it is added: the longest side of its picture in pixels. */
  most?: number;
}

/** 4.0: something else in the same picture as the toys (the box around one). */
export interface Guest {
  /** Solid things, drawn before the toys. */
  solid(view: Float32Array, shift: readonly number[], eye: V3): void;
  /** Shadows on the floor. */
  shade(view: Float32Array, shift: readonly number[]): void;
  /** The numbers of GLSL_BOX, for the program of the toys. */
  light(u: Uniforms): void;
}

/** 5.0: a picture, not larger than asked for. */
function smaller(i: HTMLImageElement, most: number): TexImageSource {
  const k = most / Math.max(i.width, i.height, 1);
  if (k >= 1) return i;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(i.width * k));
  c.height = Math.max(1, Math.round(i.height * k));
  const x = c.getContext('2d');
  if (!x) return i;
  x.imageSmoothingQuality = 'high';
  x.drawImage(i, 0, 0, c.width, c.height);
  return c;
}

export class ToyStage {
  /** 4.0 */
  guest: Guest | null = null;
  /** 4.0: more programs that need the lamps and the sky (setLook). */
  readonly lit: { p: WebGLProgram; u: Uniforms }[] = [];
  private inside: { p: WebGLProgram; u: Uniforms } | null = null;
  private insideSkin: { p: WebGLProgram; u: Uniforms } | null = null; // 5.0
  private hide!: WebGLProgram;
  private uH: Uniforms = {};
  private hairs!: WebGLTexture;
  /** 5.0: how many shells of fur a toy near the camera gets (0: none, for slow phones). */
  fur = 16;
  private dark: { p: WebGLProgram; u: Uniforms } | null = null;
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  private toy!: WebGLProgram;
  private room!: WebGLProgram;
  private shade!: WebGLProgram;
  private bits!: WebGLProgram;
  private land!: WebGLProgram;
  private uT: Uniforms = {};
  private uR: Uniforms = {};
  private uS: Uniforms = {};
  private uB: Uniforms = {};
  private uL: Uniforms = {};
  private soft: WebGLTexture | null = null;
  private strip: WebGLTexture | null = null;
  /** Place of the landscape on the screen: left, top, width, height (0 to 1 from the top left), and the line of the feet on it. */
  landBox = [0, 0, 1, 1, 0.88];
  private noise!: WebGLTexture;
  private empty!: WebGLVertexArrayObject;
  private bitVao!: WebGLVertexArrayObject;
  private bitBuf!: WebGLBuffer;
  private bitN = 0;
  look: Look = STUDIO;
  private readonly off = new Float32Array(MAX_BONES * 2);
  private readonly view = new Float32Array(16);
  private readonly leaned = new Float32Array(16);
  private state: 'new' | 'building' | 'ready' | 'lost' = 'new';
  private parallel = false;
  debug: [number, number, number, number] = [0, 0, 0, 0];
  bump = 0.04;
  /** Strength of the room: 0 = only the toys over whatever is behind the canvas. */
  alpha = 1;
  /** 4.0: a land in real 3D instead of the room (while it is loaded), and how much it is night there. */
  land3: Scenery | null = null;
  night = 0;
  /** 5.0: the lens before a land in 3D, and whether it is used now. */
  lens: Lens | null = null;
  filmed = false;
  /** Moves the picture on the screen: right and up, in halves of it. */
  shift: [number, number] = [0, 0];
  /** The graphics chip was taken away: everything must be loaded again (`back`), or is gone for now. */
  onLost: (back: boolean) => void = () => {};

  constructor(canvas: HTMLCanvasElement, keep = false) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: keep });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      glLost(canvas, true); // 3.0.2
      canvas.style.visibility = 'hidden'; // a lost canvas is painted white, with a sad face
      this.state = 'lost';
      this.onLost(false);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.inside = this.insideSkin = this.dark = null; // 4.0
      this.lit.length = 0;
      this.lens?.forget(); // 5.0
      glLost(canvas, false); // 3.0.2
      canvas.style.visibility = '';
      this.state = 'new'; // 3.0.1: compiled when a toy is needed, not in the moment the player comes back
      this.soft = this.strip = null;
      this.onLost(true);
    });
    this.build();
  }

  /** Starts to compile; phones do it beside the game. */
  private build(): void {
    const gl = this.gl;
    this.parallel = !!gl.getExtension('KHR_parallel_shader_compile');
    this.toy = program(gl, VERT, FRAG);
    this.hide = program(gl, skinVert(VERT), skinFrag(FRAG)); // 5.0
    this.room = program(gl, ROOM_VERT, ROOM_FRAG);
    this.shade = program(gl, SHADE_VERT, SHADE_FRAG);
    this.bits = program(gl, BIT_VERT, BIT_FRAG);
    this.land = program(gl, LAND_VERT, LAND_FRAG);
    this.soft = this.strip = null;
    this.state = 'building';
  }

  /** Everything is compiled: it can draw. `wait`: do not come back before. */
  ready(wait = false): boolean {
    if (this.state === 'new') this.build();
    if (this.state !== 'building') return this.state === 'ready';
    const gl = this.gl;
    const all = [this.toy, this.hide, this.room, this.shade, this.bits, this.land];
    if (this.parallel && !wait && !all.every((p) => gl.getProgramParameter(p, 0x91b1))) return false;
    for (const p of all) {
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) continue;
      if (gl.isContextLost()) return false;
      const logs = (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n');
      this.state = 'lost';
      throw new Error('toy shader: ' + gl.getProgramInfoLog(p) + '\n' + logs);
    }
    this.uT = places(gl, this.toy);
    this.uH = places(gl, this.hide); // 5.0
    this.hairs = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, this.hairs);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, hairs());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.vertexAttribI4ui(15, 0, 0, 0, 0);
    this.uR = places(gl, this.room);
    this.uS = places(gl, this.shade);
    this.uB = places(gl, this.bits);
    this.uL = places(gl, this.land);
    this.noise = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, DENTS, DENTS, DENTS, 0, gl.RGBA, gl.UNSIGNED_BYTE, dents());
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.empty = gl.createVertexArray() as WebGLVertexArrayObject;
    this.bitVao = gl.createVertexArray() as WebGLVertexArrayObject;
    this.bitBuf = gl.createBuffer() as WebGLBuffer;
    gl.bindVertexArray(this.bitVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bitBuf);
    for (let k = 0; k < 3; k++) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 48, k * 16);
      gl.vertexAttribDivisor(k, 1);
    }
    gl.bindVertexArray(null);
    this.state = 'ready';
    this.setLook(this.look);
    return true;
  }

  /** 5.0: where confetti comes to rest (a little over the floor; the island: over the water). */
  bitLow = -0.985;

  /** Confetti and crumbs: `list` holds 12 numbers per piece (see BIT_VERT). */
  throwBits(list: Float32Array): void {
    const gl = this.gl;
    this.bitN = list.length / 12;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bitBuf);
    gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
  }

  /** A landscape behind the toys, or the room again (null). `from`: height at which the sharp strip begins. */
  scenery(soft: HTMLCanvasElement | null, strip: HTMLCanvasElement | null = null, from = 0, ground: V3 = [0, 0, 0]): void {
    const gl = this.gl;
    if (this.soft) gl.deleteTexture(this.soft);
    if (this.strip) gl.deleteTexture(this.strip);
    const up = (c: HTMLCanvasElement): WebGLTexture => {
      const t = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.soft = soft && up(soft);
    this.strip = soft && strip && up(strip);
    this.stripFrom = from;
    this.ground = ground;
  }
  private stripFrom = 0;
  private ground: V3 = [0, 0, 0];

  /** The painted picture, one pixel per tile. */
  picture(pixels: Uint8Array, w: number, h: number): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** `most`: the longest side of its picture (pixels): smaller where a figure is small on the screen or the phone has little memory. */
  add(data: ToyData, most = 4096): ToyMesh {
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
    const more: WebGLBuffer[] = [];
    let skin: ToyMesh['skin'];
    if (data.skin) { // 5.0
      const sb = gl.createBuffer() as WebGLBuffer;
      more.push(sb);
      gl.bindBuffer(gl.ARRAY_BUFFER, sb);
      gl.bufferData(gl.ARRAY_BUFFER, data.skin.at, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(15);
      gl.vertexAttribIPointer(15, 4, gl.UNSIGNED_SHORT, 0, 0);
      const up = (i: HTMLImageElement, form: number): WebGLTexture => {
        const t = gl.createTexture() as WebGLTexture;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, form, gl.RGBA, gl.UNSIGNED_BYTE, smaller(i, most));
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        const af = gl.getExtension('EXT_texture_filter_anisotropic');
        if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        return t;
      };
      skin = { colour: up(data.skin.colour, gl.SRGB8_ALPHA8), marks: up(data.skin.marks, gl.RGBA8) };
    }
    const ib = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const lists: [number, number][] = [[0, data.indices.length]];
    if (data.few) { // 5.0
      const all = [data.indices, ...data.few];
      const one = new Uint16Array(all.reduce((n, a) => n + a.length, 0));
      let o = 0;
      lists.length = 0;
      for (const a of all) {
        one.set(a, o);
        lists.push([o, a.length]);
        o += a.length;
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, one, gl.STATIC_DRAW);
    } else gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const ground = gl.createTexture() as WebGLTexture;
    const [turns, side] = data.info.ground;
    gl.bindTexture(gl.TEXTURE_3D, ground);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, side, side, turns, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.ground);
    gl.generateMipmap(gl.TEXTURE_3D); // blurred: for a toy in the air
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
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
    return { data, vao, bufs: [vb, ib, ...more], ground, clay, lists, skin, most };
  }

  free(m: ToyMesh): void {
    const gl = this.gl;
    gl.deleteVertexArray(m.vao);
    m.bufs.forEach((b) => gl.deleteBuffer(b));
    gl.deleteTexture(m.ground);
    gl.deleteTexture(m.clay);
    if (m.skin) [m.skin.colour, m.skin.marks].forEach((t) => gl.deleteTexture(t));
  }

  /** 4.0: a program that is lit like the toys. */
  add3d(vert: string, frag: string): { p: WebGLProgram; u: Uniforms } {
    const gl = this.gl;
    const p = program(gl, vert, frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error('box shader: ' + gl.getProgramInfoLog(p) + '\n' + (gl.getAttachedShaders(p) ?? []).map((q) => gl.getShaderInfoLog(q)).join('\n'));
    const it = { p, u: places(gl, p) };
    this.lit.push(it);
    return it;
  }

  /** 4.0: the dents of the clay, on the active unit. */
  bindDents(): void {
    this.gl.bindTexture(this.gl.TEXTURE_3D, this.noise);
  }

  /** 4.0: compiles the clay of a toy in a box, before it is needed. */
  boxed(): void {
    if (this.inside || !this.ready(true)) return;
    this.inside = this.add3d(VERT, inABox(FRAG));
    this.insideSkin = this.add3d(skinVert(VERT), inABox(skinFrag(FRAG))); // 5.0
    this.setLook(this.look);
  }

  /** Lamps, sky and floor as numbers for the shaders. */
  setLook(look: Look): void {
    this.look = look;
    if (this.state !== 'ready') return;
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
      [this.hide, this.uH],
      [this.room, this.uR],
      [this.shade, this.uS],
      [this.bits, this.uB],
      ...this.lit.map((l) => [l.p, l.u] as const),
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

  /** Draws toys, room, shadows and confetti; `now`: clock of the confetti in seconds. */
  draw(cam: Camera, actors: readonly Actor[], now = 0): void {
    if (!this.ready()) return;
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    // 5.0: the shadows first, then the picture, through the lens
    if (this.alpha > 0 && this.land3?.ready) this.land3.before(this.night);
    const lens = this.filmed && this.alpha >= 1 && this.land3?.ready && this.glass().begin(w, h) ? this.lens : null;
    gl.viewport(0, 0, w, h);
    const e = cam.eye;
    const asp = w / h;
    const near = cam.near ?? 0.5;
    const far = cam.far ?? 40;
    if (lens) lens.range = [(2 * far * near) / (far - near), (far + near) / (far - near)];
    const { f, r, u } = viewOf(cam, asp, this.view);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    // toys first: the room behind them costs nothing
    gl.enable(gl.CULL_FACE);
    const guest = this.guest; // 4.0
    guest?.solid(this.view, this.shift, cam.eye);
    for (const skinned of [false, true]) { // 5.0: the toys of clay, then the sculpted characters
      if (!actors.some((a) => !a.hidden && !!a.mesh.skin === skinned)) continue;
    const box = guest ? (skinned ? this.insideSkin : this.inside) : null;
    const U = box ? box.u : skinned ? this.uH : this.uT;
    gl.useProgram(box ? box.p : skinned ? this.hide : this.toy);
    if (box) guest?.light(U);
    if (skinned) {
      gl.uniform1i(U.uSkin, 6);
      gl.uniform1i(U.uMarks, 7);
      gl.uniform1i(U.uHairs, 8);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D, this.hairs);
    }
    gl.uniformMatrix4fv(U.uView, false, this.view);
    gl.uniform2fv(U.uShift, this.shift);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.uniform1i(U.uDents, 1);
    gl.uniform1i(U.uClay, 2);
    gl.uniform1i(U.uPicture, 3);
    gl.uniform1f(U.uBump, this.bump);
    gl.uniform4fv(U.uDebug, this.debug);
    for (const a of actors) {
      if (a.hidden || !!a.mesh.skin !== skinned) continue; // 5.0
      const I = a.mesh.data.info;
      const y = a.y ?? -1;
      gl.uniform4fv(U.uBone, a.pose.bones);
      gl.uniform3fv(U.uLo, I.lo);
      gl.uniform1f(U.uSize, (I.size * 65535) / 65532);
      gl.uniform1fv(U.uBand, I.band);
      gl.uniform2fv(U.uOff, this.offsets(a.pose));
      gl.uniform4f(U.uBody, a.pose.squash, a.pose.lean, a.pose.twist, a.pose.yaw);
      gl.uniform4f(U.uLife, a.pose.breath ?? 0, a.pose.bow ?? 0, a.pose.hips ?? 0, a.pose.chest ?? 0.8);
      gl.uniform4f(U.uPlace, a.x, a.scale + y, a.z, a.scale);
      gl.uniform1f(U.uLift, a.pose.lift);
      gl.uniform1f(U.uSeam, a.pose.seam ?? 1);
      gl.uniform3f(U.uEye, (e[0] - a.x) / a.scale, (e[1] - y) / a.scale - 1, (e[2] - a.z) / a.scale);
      if (a.tilt) {
        // the view, seen from its seat: view x (place, turn, place back)
        const [T, V, M] = [a.tilt, this.view, this.leaned];
        const p = [a.x, y, a.z];
        for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) M[c * 4 + k] = V[k] * T[c] + V[4 + k] * T[3 + c] + V[8 + k] * T[6 + c];
        for (let k = 0; k < 4; k++) M[12 + k] = V[12 + k] + V[k] * p[0] + V[4 + k] * p[1] + V[8 + k] * p[2] - M[k] * p[0] - M[4 + k] * p[1] - M[8 + k] * p[2];
        gl.uniformMatrix4fv(U.uView, false, M);
        const d = [e[0] - p[0], e[1] - p[1], e[2] - p[2]];
        gl.uniform3f(U.uEye, (T[0] * d[0] + T[3] * d[1] + T[6] * d[2]) / a.scale, (T[1] * d[0] + T[4] * d[1] + T[7] * d[2]) / a.scale - 1, (T[2] * d[0] + T[5] * d[1] + T[8] * d[2]) / a.scale);
      }
      const P = a.picture;
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, P ? P.tex : a.mesh.clay);
      gl.uniform4fv(U.uWake, P ? P.wake : NOTHING);
      gl.uniform4fv(U.uFit, P ? P.fit : WHOLE);
      gl.uniform2f(U.uTiles, P ? P.w : 1, P ? P.h : 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, a.mesh.clay);
      gl.bindVertexArray(a.mesh.vao);
      if (U.uShady) gl.uniform1f(U.uShady, a.shady ?? 0); // 5.0
      if (U.uVanish) gl.uniform1f(U.uVanish, a.gone ?? 0);
      const [from, n] = a.mesh.lists[Math.min(a.level ?? 0, a.mesh.lists.length - 1)];
      if (a.mesh.skin && I.hd) {
        // as many layers of fur as its hairs are long on the screen (in pixels), not more
        const far = Math.hypot(e[0] - a.x, e[1] - (a.y ?? -1) - a.scale, e[2] - a.z);
        const hair = (I.hd.fur * a.scale * cam.focal * h) / Math.max(far, 0.1);
        const shells = !P && hair > 0.7 ? Math.min(Math.round(1.5 + hair), Math.round(Math.min(this.fur, chip().fur) * ([1, 0.7, 0][Math.min(a.level ?? 0, 2)] ?? 0))) : 0;
        gl.uniform4f(U.uFur, shells ? I.hd.fur : 0, Math.max(shells, 1), 5, 0);
        gl.uniform3fv(U.uComb, I.hd.comb);
        const G = a.pose.gust;
        const L = a.pose.look;
        const B = I.hd.mouth;
        const W = a.pose.mouth;
        if (B) {
          gl.uniform4fv(U.uLips, [B[0], B[1], B[2], B[3], B[4], B[5], B[6], B[7], B[8], B[9], B[10], B[11], B[12], B[14] ?? 0, ((B[13] ?? 0) * Math.PI) / 180, B[15] ?? 0.42]);
          gl.uniform4f(U.uMouth, W?.[0] ?? 0, W?.[1] ?? 0, W?.[2] ?? 0, 0);
        }
        gl.uniform4f(U.uGaze, L?.[0] ?? 0, L?.[1] ?? 0, a.pose.shut ?? 0, a.pose.glad ?? 0);
        gl.uniform4f(U.uWind, G?.[0] ?? 0, G?.[1] ?? 0, G?.[2] ?? 0, now * 5);
        gl.activeTexture(gl.TEXTURE6);
        gl.bindTexture(gl.TEXTURE_2D, a.mesh.skin.colour);
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, a.mesh.skin.marks);
        gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2, 1 + shells);
      } else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
      if (a.tilt) gl.uniformMatrix4fv(U.uView, false, this.view);
    }
    }
    gl.disable(gl.CULL_FACE);
    if (this.alpha > 0) {
      gl.depthMask(false);
      if (this.land3?.ready) { // 4.0
        this.land3.alpha = this.alpha;
        this.land3.draw(this.view, this.shift, e, now, this.night);
        gl.depthMask(false);
      }
      gl.bindVertexArray(this.empty);
      if (this.land3?.ready) void 0; // 4.0
      else if (this.soft) this.drawLand();
      else {
        gl.useProgram(this.room);
        gl.uniform3fv(this.uR.uEye, e);
        gl.uniform3fv(this.uR.uRight, times(r, asp * 0.5));
        gl.uniform3fv(this.uR.uTall, times(u, 0.5));
        gl.uniform3fv(this.uR.uAhead, [0, 1, 2].map((k) => f[k] * cam.focal - r[k] * asp * 0.5 * this.shift[0] - u[k] * 0.5 * this.shift[1]));
        gl.uniform1f(this.uR.uFaint, this.alpha);
        gl.drawArrays(gl.TRIANGLES, 0, ROOM_GRID[0] * ROOM_GRID[1] * 6);
      }
      // shadows darken what is there: floor or stand
      const S = this.uS;
      gl.useProgram(this.shade);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE);
      gl.uniformMatrix4fv(S.uView, false, this.view);
      gl.uniform2fv(S.uShift, this.shift);
      gl.uniform1i(S.uShade, 0);
      gl.activeTexture(gl.TEXTURE0);
      for (const a of actors) {
        if (a.bare) continue;
        const I = a.mesh.data.info;
        gl.bindTexture(gl.TEXTURE_3D, a.mesh.ground);
        gl.uniform4f(S.uToy, a.x, a.z, a.y ?? -1, a.scale);
        gl.uniform1f(S.uHalf, I.ground[2]);
        gl.uniform3fv(S.uGrid, I.ground);
        gl.uniform3f(S.uPose, a.pose.yaw, a.pose.lift, this.alpha);
        gl.uniform3fv(S.uGlowT, times(I.glow as V3, 1.6));
        gl.uniform1f(S.uDisc, (a.disc ?? 0) / a.scale);
        gl.drawArrays(gl.TRIANGLES, 0, 864);
      }
      guest?.shade(this.view, this.shift); // 4.0
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
    if (this.bitN) {
      gl.useProgram(this.bits);
      gl.bindVertexArray(this.bitVao);
      gl.uniformMatrix4fv(this.uB.uView, false, this.view);
      gl.uniform2fv(this.uB.uShift, this.shift);
      gl.uniform1f(this.uB.uNow, now);
      gl.uniform1f(this.uB.uLow, this.bitLow);
      gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 10, this.bitN);
    }
    gl.bindVertexArray(null);
    lens?.end(this.night);
  }

  /** 5.0: toys in the picture of the sun (its buffer is bound). */
  cast(actors: readonly Actor[], sunView: Float32Array): void {
    const gl = this.gl;
    if (!actors.length) return;
    if (!this.dark) {
      const p = program(gl, CAST_VERT, CAST_FRAG);
      this.dark = { p, u: places(gl, p) };
    }
    const u = this.dark.u;
    gl.useProgram(this.dark.p);
    gl.uniformMatrix4fv(u.uView, false, sunView);
    for (const a of actors) {
      const I = a.mesh.data.info;
      gl.uniform4fv(u.uBone, a.pose.bones);
      gl.uniform3fv(u.uLo, I.lo);
      gl.uniform1f(u.uSize, (I.size * 65535) / 65532);
      gl.uniform4f(u.uBody, a.pose.squash, a.pose.lean, a.pose.twist, a.pose.yaw);
      gl.uniform4f(u.uLife, 0, a.pose.bow ?? 0, a.pose.hips ?? 0, 0);
      gl.uniform4f(u.uFoot, a.x, a.y ?? -1, a.z, a.scale);
      gl.uniform1f(u.uLift, a.pose.lift);
      gl.uniform3fv(u.uTilt, a.tilt ?? UPRIGHT);
      gl.bindVertexArray(a.mesh.vao);
      const [from, n] = a.mesh.lists[Math.min(1, a.mesh.lists.length - 1)];
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
    }
    gl.bindVertexArray(null);
  }

  /** 5.0: a lens for this stage (made once). */
  glass(): Lens {
    return (this.lens ??= new Lens(this.gl));
  }

  private drawLand(): void {
    const gl = this.gl;
    const L = this.uL;
    gl.useProgram(this.land);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.soft);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.strip ?? this.soft);
    gl.uniform1i(L.uSoft, 4);
    gl.uniform1i(L.uStrip, 5);
    gl.uniform4fv(L.uBox, this.landBox.slice(0, 4));
    gl.uniform3fv(L.uGround, this.ground);
    gl.uniform1f(L.uTo, this.landBox[5] ?? this.landBox[4] + 0.03);
    gl.uniform4f(L.uCut, this.stripFrom, this.strip ? 1 : 0, this.landBox[4], this.alpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Gives the memory of the picture back (the programs stay). */
  rest(): void {
    this.bitN = 0;
    this.scenery(null);
    this.lens?.drop(); // 5.0
    this.canvas.width = this.canvas.height = 1;
  }
}

const NOTHING = [0, 0, 0, 0];
const WHOLE = [-1, -1, 2, 2];

/** Bones by name: turn in degrees (x, y, z), size (x, y, z), shift (x, y, z); what is left out keeps still. */
export type Moves = Record<string, number[] | undefined>;

const RAD = Math.PI / 180;

const BONE = new Float64Array(12);
const PLAIN = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);

/** Matrices of the bones, like pose() in toykit.py. (Runs for every toy in every picture: it makes nothing that has to be cleared away.) */
export function setBones(d: ToyData, moves: Moves, out: Float32Array): void {
  const { bones, pivots, up } = d.info;
  const m = BONE;
  for (let i = 0; i < bones.length; i++) {
    const name = bones[i];
    let q = moves[name];
    if (d.info.hd && (name === 'eyeL' || name === 'eyeR' || name === 'mouth')) q = undefined; // 5.0: they look about and blink in the shader (toy-skin.ts)
    const o = i * 12;
    if (!q) m.set(PLAIN);
    else {
      const p = pivots[i];
      const ca = Math.cos(q[0] * RAD);
      const sa = Math.sin(q[0] * RAD);
      const cb = Math.cos(q[1] * RAD);
      const sb = Math.sin(q[1] * RAD);
      const cc = Math.cos(q[2] * RAD);
      const sc = Math.sin(q[2] * RAD);
      const sx = q[3] ?? 1;
      const sy = q[4] ?? 1;
      const sz = q[5] ?? 1;
      // Rz * Ry * Rx * size
      m[0] = cc * cb * sx;
      m[1] = (cc * sb * sa - sc * ca) * sy;
      m[2] = (cc * sb * ca + sc * sa) * sz;
      m[4] = sc * cb * sx;
      m[5] = (sc * sb * sa + cc * ca) * sy;
      m[6] = (sc * sb * ca - cc * sa) * sz;
      m[8] = -sb * sx;
      m[9] = cb * sa * sy;
      m[10] = cb * ca * sz;
      for (let r = 0; r < 3; r++) m[4 * r + 3] = p[r] + (q[6 + r] ?? 0) - (m[4 * r] * p[0] + m[4 * r + 1] * p[1] + m[4 * r + 2] * p[2]);
    }
    const j = up[i];
    if (j >= 0 && j < i) {
      const P = j * 12;
      for (let r = 0; r < 12; r += 4) {
        const a = out[P + r];
        const b = out[P + r + 1];
        const c = out[P + r + 2];
        for (let k = 0; k < 4; k++) out[o + r + k] = a * m[k] + b * m[4 + k] + c * m[8 + k] + (k === 3 ? out[P + r + 3] : 0);
      }
    } else for (let k = 0; k < 12; k++) out[o + k] = m[k];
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
