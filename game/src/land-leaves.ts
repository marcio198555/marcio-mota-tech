// 5.0: real leaves and grass for the lands that have a day and a night: the island and the meadow of the eggs (land3d.ts).
// The plants are those of the races (tools/lands/t_foliage.py, leaves.py, foliage.ts); here they know two suns (sun and moon), they
// make room for a box, and a tree crouches when it stands between the eye and the toy that the player steers.
// Houses, bridges and walls get what they are made of: grain, shingles, joints, rooms behind their windows (STUFF, PANE in course3d.ts).

import { TONE } from './cars3d';
import { chip } from './chip';
import { CLOUDS, CLOUD_VERT, cloudFrag, heaps } from './course-sky';
import { PANE, STUFF, detailSteps } from './course3d';
import { picture } from './course-data';
import { EDGE, GUST, Turf, fuse, halved } from './foliage';
import type { SheetInfo } from './foliage';
import { SKY_VERT, airOf, skyFrag } from './island-sky';
import { COPY, FIXED, LEAF } from './land-data';
import type { LandData, LandInfo, LandPart } from './land-data';
import { drawn } from './lens';
import { lite } from './lite';
import { calm } from './motion';
import type { V3 } from './toy3d';

const HEAD = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
uniform vec4 uDepth;      // from this distance on the depth runs on slowly to 1; z: an island, seen from every side
uniform vec4 uRoom;       // a clearing: middle (x, z), radius (0: none), width of its rim
uniform float uNight;
uniform vec3 uSun[2];     // light of sun and moon / pi
uniform vec3 uTop[2];
uniform vec3 uLow[2];
uniform vec3 uFog[2];
uniform highp sampler2DShadow uShade; // the picture that the sun has of the things that move
uniform mat4 uSunView;
uniform vec4 uCast;       // what a shadow leaves of the light, strength (0: none)
${GUST}
/** What the toys leave of the light here, for something that would have so much sun: it is asked point by point, that is fine enough for leaves. */
vec3 toysShade(vec3 p, float sun) {
  vec3 s = (uSunView * vec4(p + vec3(0.0, 0.03, 0.0), 1.0)).xyz * 0.5 + 0.5;
  if (uCast.a <= 0.0 || max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.49 || s.z > 0.999) return vec3(1.0);
  float r = 1.6 / 1024.0, k = textureLod(uShade, s, 0.0) * 0.4 + (textureLod(uShade, s + vec3(r, 0.0, 0.0), 0.0) + textureLod(uShade, s - vec3(r, 0.0, 0.0), 0.0) + textureLod(uShade, s + vec3(0.0, r, 0.0), 0.0) + textureLod(uShade, s - vec3(0.0, r, 0.0), 0.0)) * 0.15;
  return mix(vec3(1.0), uCast.rgb, (1.0 - k) * uCast.a * min(1.0, sun * 1.4));
}
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}
void put(vec3 p) {
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  if (gl_Position.w > uDepth.x) gl_Position.z = gl_Position.w - uDepth.y;
}`;

const TAIL = `
uniform float uFaint;
uniform float uCalm;      // 1 while an egg is being solved in front of it
${TONE}
${EDGE}
vec4 done(vec3 c, float a) {
  c = tone(c);
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.36 * uCalm) * (1.0 - 0.16 * uCalm);
  return vec4((c + (dots() - 0.5) / 255.0) * uFaint, uSoft > 0.5 ? a : uFaint);
}`;

const LEAF_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aDir;    // which way it looks, which way its picture is up (both folded)
layout(location=2) in vec4 aCol;    // colour (root), how loose it hangs
layout(location=3) in vec4 aWave;   // light of a sun from any side: five waves
layout(location=4) in float aWave5;
layout(location=5) in vec4 aSky;    // sky, high sky, floor, how much light it lets through
layout(location=6) in vec4 iAt;     // place, size
layout(location=7) in vec4 iTurn;   // turn (circles), lean, phase
layout(location=8) in vec4 iSun;    // how much sun by day (foot, head), by night (foot, head)
layout(location=9) in vec4 iSky;    // how much sky (foot, head), haze, shade of its colour
layout(location=11) in vec4 iDay;   // light from the clay around by day, strength of the wind
layout(location=12) in vec4 iNight; // ... by night, how much of the plant is there
layout(location=10) in vec2 aUv;    // place in the sheet; x: from 0.5 on it is a blossom
uniform vec4 uLo;
uniform vec2 uBand;
uniform vec2 uYaw;
uniform float uStiff;
uniform vec4 uSight;      // the toy the player steers (w 0: none): nothing may stand between it and the eye
out highp vec3 vP;
out vec2 vUv;
out vec4 vC;
out vec3 vN;
out vec3 vT;
out vec4 vS;              // light of the sun, how much it lets through
out vec4 vE;              // light of the sky, haze
out float vHere;
void main() {
  vec3 q = uLo.xyz + aPos * uLo.w, n = unoct(aDir.xy), u = unoct(aDir.zw), at = iAt.xyz;
  float h = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), yaw = iTurn.x * 6.2831853, was = iAt.w, size = was, ph = iTurn.w * 6.2831853, t = uWind.w, up = q.y + 1.0;
  if (uRoom.z > 0.0) size *= smoothstep(uRoom.z, uRoom.z + uRoom.w, distance(at.xz, uRoom.xy));
  if (uDepth.z > 0.5) size *= smoothstep(1.0, 1.5, distance(at, uEye) / (0.35 + size)); // right before the eye it steps aside
  if (uSight.w > 0.0) { // between the eye and the toy it crouches
    vec3 way = uSight.xyz - uEye, to = at + vec3(0.0, 0.25 * size, 0.0) - uEye;
    float long_ = length(way), along = dot(to, way) / long_, off = length(to - way * (along / long_));
    float stay = max(smoothstep(0.72 * size + 0.12, 0.72 * size + 0.62, off), smoothstep(long_ - 0.62, long_ - 0.12, along));
    size *= mix(mix(1.0, 0.22, uSight.w), 1.0, stay);
  }
  at.y -= was - size; // its feet stay on the ground
  float c = cos(yaw), s = sin(yaw);
  q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s);
  n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  u.xz = vec2(u.x * c + u.z * s, u.z * c - u.x * s);
  q.xz += iTurn.yz * up;
  // the whole plant bends before a gust and swings back, its boughs follow later, every leaf trembles for itself
  float g = gustAt((at.xz + q.xz * size) * 3.0), k = uWind.z * iDay.w, loose = aCol.a;
  float bend = (0.16 + 0.84 * g + 0.16 * sin(t * 1.45 + ph) * (0.35 + g)) * k * uStiff * up * up;
  q.xz += uWind.xy * bend;
  q.y -= bend * bend * 0.35;
  float e = dot(q, vec3(3.1, 2.3, 2.7)) + ph;
  q += (n * sin(t * 4.3 + e * 1.9) + vec3(uWind.x, 0.35, uWind.y) * sin(t * 2.6 + e)) * loose * k * (0.006 + 0.026 * g);
  vP = at + q * size;
  vec2 a = uYaw - yaw, ca = cos(a), sa = sin(a);
  vec2 sun = max(uBand.x * aWave.x + uBand.y * (aWave.y * ca + aWave.z * sa + aWave.w * (ca * ca - sa * sa) + aWave5 * 2.0 * sa * ca), 0.0) * 1.25 * vec2(mix(iSun.x, iSun.y, h), mix(iSun.z, iSun.w, h));
  float sky = 1.25 * mix(iSky.x, iSky.y, h), hid = 1.0 - aSky.x;
  vec3 E0 = (uLow[0] * (aSky.x - aSky.y) + uTop[0] * aSky.y) * sky + 2.0 * iDay.rgb * iDay.rgb * hid;
  vec3 E1 = (uLow[1] * (aSky.x - aSky.y) + uTop[1] * aSky.y) * sky + 2.0 * iNight.rgb * iNight.rgb * (0.35 + 0.65 * hid);
  vE = vec4(mix(E0, E1, uNight), iSky.z);
  vS = vec4(mix(uSun[0] * sun.x, uSun[1] * sun.y, uNight) * toysShade(vP, 1.0), aSky.w);
  vC = vec4(aCol.rgb * aCol.rgb * (0.5 + iSky.w), step(0.5, aUv.x));
  vN = n;
  vT = u;
  vHere = iNight.w;
  vUv = vec2(fract(aUv.x * 2.0), aUv.y);
  put(vP);
}`;

const LEAF_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vUv;
in vec4 vC;
in vec3 vN;
in vec3 vT;
in vec4 vS;
in vec4 vE;
in float vHere;
uniform vec3 uEye;
uniform vec3 uTo;         // to the sun or the moon
uniform vec3 uShine;      // their colour
uniform vec3 uAir;        // the haze
uniform vec3 uStem;       // the green between the blossoms
out vec4 o;
${TAIL}
void main() {
  vec4 t = texture(uLeaf, vUv, -0.4);
  float a = edge(t.a), dot_ = vHere > 0.998 ? 0.0 : dots();
  if (a < (uSoft > 0.5 ? 0.08 : 0.5) || (vHere < 0.502 ? dot_ > vHere * 2.0 : dot_ < 2.0 - 2.0 * vHere && vHere < 0.998)) discard;
  float s = t.r, flower = step(0.5, vC.a);
  vec3 V = normalize(uEye - vP), N = normalize(vN), T = normalize(vT - N * dot(vT, N)), R = cross(T, N);
  vec2 e = (t.gb * 2.0 - 1.0) * (1.0 - flower);
  vec3 n = normalize(N + (R * e.x + T * e.y) * 1.15);
  float nl = dot(n, uTo), lit = 0.40 + 1.10 * pow(clamp(nl * 0.55 + 0.5, 0.0, 1.0), 1.7);
  vec3 alb = vC.rgb * (0.26 + 1.72 * s) * mix(vec3(0.84, 0.97, 1.14), vec3(1.05, 1.00, 0.88), smoothstep(0.12, 0.72, s));
  if (flower > 0.5) {
    alb = mix(uStem * (0.30 + 1.6 * s), vC.rgb * (0.38 + 1.35 * s), t.g);
    alb = mix(alb, vec3(1.0, 0.56, 0.05) * (0.30 + 1.3 * s), t.b * t.g);
  }
  float towards = max(dot(-V, uTo), 0.0), thin = vS.a * (0.20 + 1.5 * towards * towards * towards) * (0.35 + 1.1 * s);
  vec3 c = alb * (vS.rgb * lit + uShine * vec3(0.070, 0.100, 0.030) * (0.35 + 0.65 * vS.a) + vE.rgb * 1.12) + vC.rgb * vec3(1.14, 1.10, 0.46) * vS.rgb * thin * 0.50;
  c += vS.rgb * 0.045 * pow(max(dot(reflect(-V, n), uTo), 0.0), 7.0) * (0.4 + s);
  c += vE.rgb * vC.rgb * 0.35 * pow(1.0 - abs(dot(N, V)), 3.0);
  o = done(mix(c, uAir, vE.a), a);
}`;

const TURF_VERT = `${HEAD}
layout(location=0) in vec2 aAt;     // -1 to 1 across, 0 to 1 up
layout(location=1) in vec4 iPos;    // place in the box (x, y, z), picture and rank (each 8 bits)
layout(location=2) in vec4 iHow;    // size, turn, shade of its colour, phase
uniform vec4 uBox;
uniform vec4 uRise;       // lowest, how much from there; how far away the last one stands; how large
uniform vec4 uKind[16];
uniform vec4 uDress[16];
uniform sampler2D uPic;   // the ground from above by day, how much sun it gets
uniform sampler2D uDark;  // ... by night
uniform vec3 uTo;
uniform float uMuch;
out highp vec3 vP;
out vec2 vUv;
out vec3 vRoot;
out vec3 vTip;
out vec4 vPet;            // colour of a blossom, how much it is one
out vec3 vG;              // height on the blade, share of the sun, towards the sun
out vec3 vE;
void main() {
  vec3 at = vec3(uBox.x + iPos.x * (uBox.z - uBox.x), uRise.x + iPos.y * uRise.y, uBox.y + iPos.z * (uBox.w - uBox.y));
  float w16 = floor(iPos.w * 65535.0 + 0.5), kind = floor(w16 / 256.0), rank = (w16 - kind * 256.0) / 255.0;
  int k = int(kind);
  vec4 D = uDress[k], K = uKind[k];
  highp vec3 way = at - uEye;
  float d = length(way), far = d / uRise.z;
  float keep = clamp(1.0 / (0.55 + 14.0 * far * far) - 0.055, 0.0, 1.0) * uMuch, grow = smoothstep(0.0, 0.10, keep - rank) * smoothstep(0.02, 0.10, far);
  if (uRoom.z > 0.0) grow *= smoothstep(uRoom.z, uRoom.z + uRoom.w, distance(at.xz, uRoom.xy));
  float size = (0.55 + 0.9 * iHow.x) * uRise.w * grow, wide = D.x * mix(1.0, 1.75, smoothstep(0.12, 0.75, far)), high = D.y;
  vec2 to = normalize(way.xz + 1e-4);
  float a = (iHow.y - 0.5) * 1.7, c = cos(a), s = sin(a);
  vec2 r = vec2(-to.y, to.x);
  r = vec2(r.x * c - r.y * s, r.x * s + r.y * c);
  float g = gustAt(at.xz * 3.0), y = aAt.y, ph = iHow.w * 6.2831853, t = uWind.w;
  vec3 q = vec3(r.x * aAt.x * 0.5 * wide, y * high, r.y * aAt.x * 0.5 * wide) * size;
  float bend = (0.08 + 0.42 * g + (0.04 + 0.09 * g) * sin(t * 3.1 + ph + at.x * 4.0)) * uWind.z * y * y * high * size;
  q.xz += uWind.xy * bend + vec2(sin(ph * 7.0), cos(ph * 5.0)) * 0.10 * y * high * size;
  q.y -= bend * 0.38;
  vP = at + q - vec3(0.0, 0.055 * uRise.w, 0.0);
  highp vec2 m = (at.xz - uBox.xy) / (uBox.zw - uBox.xy);
  vec4 day = textureLod(uPic, m, 0.0), dark = textureLod(uDark, m, 0.0);
  vec3 ground = mix(day.rgb * day.rgb, dark.rgb * dark.rgb, uNight) * 2.0;
  float shade = iHow.z - 0.5, sun = mix(day.a, dark.a, uNight);
  vec3 dim = toysShade(at, sun);
  ground *= dim;
  vec3 hue = vec3(1.0 + 0.55 * shade, 1.0 + 0.10 * shade, 1.0 - 0.9 * shade);
  vRoot = ground * 0.74;
  vTip = ground * hue * 1.55 + vec3(0.010, 0.012, 0.0) * sun * (1.0 - uNight);
  float flower = step(0.0, D.z), gr = floor(D.z / 256.0);
  vPet = vec4((D.z - gr * 256.0) / 255.0, gr / 255.0, D.w / 255.0, flower);
  vPet.rgb *= vPet.rgb * (1.0 + 0.5 * shade);
  vG = vec3(y, sun, max(dot(normalize(way), uTo), 0.0));
  vE = dim * mix(uSun[0], uSun[1], uNight) * sun * (0.35 + 0.55 * uTo.y) + mix(uLow[0] + uTop[0], uLow[1] + uTop[1], uNight) * 0.42;
  vUv = vec2(mix(K.x, K.z, aAt.x * 0.5 + 0.5), mix(K.w, K.y, y));
  put(vP);
}`;

const TURF_FRAG = `#version 300 es
precision highp float;
in highp vec3 vP;
in vec2 vUv;
in vec3 vRoot;
in vec3 vTip;
in vec4 vPet;
in vec3 vG;
in vec3 vE;
out vec4 o;
${TAIL}
void main() {
  vec4 t = texture(uLeaf, vUv, -0.35);
  float a = edge(t.a);
  if (a < (uSoft > 0.5 ? 0.08 : 0.5)) discard;
  float s = t.r, up = smoothstep(0.0, 0.85, vG.x);
  vec3 c = mix(vRoot, vTip, up) * mix(0.72 + 0.55 * s, 0.34 + 1.55 * s, up);
  c += vTip * vec3(1.25, 1.12, 0.35) * vG.y * vG.z * vG.z * vG.z * up * (0.3 + 1.2 * s) * 0.85; // the sun behind the blades
  if (vPet.a > 0.5) {
    vec3 p = mix(vPet.rgb * (0.42 + 1.05 * s), vec3(1.0, 0.55, 0.04) * (0.4 + s), t.b) * vE;
    c = mix(c * 1.15, p, t.g);
  }
  o = done(c, a);
}`;

/** How much larger the same house is in the lands of the races: the drawing of its materials is made for them. */
const LARGER = '2.7';
// (functions: the pieces come from course3d.ts, which itself needs land3d.ts)
const thingVert = (): string => `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aDay;    // finished colour by day (root), by night
layout(location=3) in vec4 aNight;
layout(location=4) in vec4 aSee;    // sun by day, by night, sky, gloss
layout(location=11) in vec4 aStuff; // what it is made of, which way its grain runs (of a window: the place on it), a number of its own
uniform vec4 uLo;
out highp vec3 vP;
out highp vec3 vS;
out vec3 vC;
out vec3 vN;
out vec3 vG;
out vec3 vR;
out highp vec3 vO;
out float vSky;
flat out vec2 vM;
void main() {
  float k = floor(aStuff.x * 255.0 + 0.5), pane_ = 1.0 - step(1.5, abs(k - 10.0));
  vR = pane_ > 0.5 ? vec3(aStuff.yz, 0.0) : unoct((aStuff.yz * 255.0 - 128.0) / 127.0);
  vM = vec2(k, aStuff.w);
  vP = uLo.xyz + aPos * uLo.w;
  // (by day the sky lies on the glass, by night there is light behind it)
  vC = mix(aDay.rgb * aDay.rgb * mix(vec3(1.0), vec3(0.20, 0.34, 0.62), pane_), aNight.rgb * aNight.rgb, uNight) * 2.0;
  vN = unoct(aNrm);
  vO = vP * ${LARGER};
  vG = vec3(mix(aSee.x, aSee.y, uNight), max(aSee.w, pane_ * 0.6), pane_ * uNight);
  vSky = aSee.z;
  vS = (uSunView * vec4(vP + vN * 0.035, 1.0)).xyz * 0.5 + 0.5;
  put(vP);
}`;
const thingFrag = (): string => `#version 300 es
precision highp float;
in highp vec3 vP;
in highp vec3 vS;
in vec3 vC;
in vec3 vN;
in vec3 vG;
in vec3 vR;
in highp vec3 vO;
in float vSky;
flat in vec2 vM;
uniform vec3 uEye;
uniform vec3 uTo;
uniform vec3 uShine;
uniform vec3 uHaze;       // the sky, mirrored
uniform highp sampler2DShadow uShade;
uniform vec4 uCast;
uniform vec4 uFar;        // w: clock
uniform vec4 uMoss;
uniform sampler2D uDetail;
uniform float uFew;       // 2: a slow phone, without the fine drawing
out vec4 o;
${TAIL}
${STUFF}
${PANE}
float sunny(highp vec3 s) {
  highp vec2 e = abs(s.xy - 0.5);
  if (uCast.a <= 0.0 || max(e.x, e.y) > 0.497 || s.z > 0.999) return 1.0;
  float a = 6.2831853 * dots();
  vec2 r = vec2(cos(a), sin(a)) * (1.3 / 1024.0), q = vec2(-r.y, r.x);
  float k = texture(uShade, vec3(s.xy + r, s.z)) + texture(uShade, vec3(s.xy - r, s.z)) + texture(uShade, vec3(s.xy + q * 1.9, s.z)) + texture(uShade, vec3(s.xy - q * 1.9, s.z));
  return mix(k * 0.25, 1.0, smoothstep(0.42, 0.497, max(e.x, e.y)));
}
void main() {
  highp vec3 way = (vP - uEye) * ${LARGER};
  vec3 V = -normalize(way), N = normalize(vN);
  float lit = sunny(vS), f = pow(1.0 - max(dot(N, V), 0.0), 5.0), r = max(dot(reflect(-V, N), uTo), 0.0);
  vec3 c = (vM.x < 0.5 || uFew > 1.5 ? vC : abs(vM.x - 10.0) < 1.5 ? pane(vC, N, way) : stuff(vC, N, way)) * mix(vec3(1.0), uCast.rgb, (1.0 - lit) * uCast.a * min(1.0, vG.x * 1.4) * (1.0 - vG.z));
  c += uShine * vG.x * lit * (0.03 * pow(r, 12.0) + vG.y * (0.10 * pow(r, 40.0) + 0.9 * pow(r, 260.0))) + uHaze * f * (0.05 + 0.40 * vG.y) * vSky;
  o = done(c, 1.0);
}`;

/** For the test that compiles every program (tools/view/shaders.py). */
export const LAND_LEAF_SHADERS = (): Record<string, [string, string]> => ({ landLeaf: [LEAF_VERT, LEAF_FRAG], landTurf: [TURF_VERT, TURF_FRAG], landThing: [thingVert(), thingFrag()] });

type Places = Record<string, WebGLUniformLocation | null>;
interface Prog {
  p: WebGLProgram;
  u: Places;
}

/** One kind of plant: its sizes on the chip, its copies here (those that are seen go to the chip for every picture). */
interface Kind {
  name: string;
  lo: number[];
  band: number[];
  stiff: number;
  see: [number, number];
  /** How far a point of it is from its middle at most; from this distance on small ones are not there. */
  reach: number;
  high: number;
  fades: number;
  n: number;
  rows: Uint32Array;
  at: Float32Array;
  lods: { vao: WebGLVertexArrayObject; count: number; buf: WebGLBuffer }[];
  /** Per copy: the size shown now and the one before it (two bits each; 255: none yet), since when, when it was last seen. */
  shown: Uint8Array;
  since: Float32Array;
  seen: Float32Array;
}

interface Pictures {
  leaf: ImageBitmap | HTMLImageElement;
  cloud: ImageBitmap | HTMLImageElement | null;
  half: boolean;
}

/** What sky and clouds have to know: `ball`: where sun and moon hang in the picture. */
export interface Heaven {
  view: Float32Array;
  shift: [number, number];
  eye: V3;
  time: number;
  night: number;
  ball: V3;
  alpha: number;
}

/** What the picture is like (Land3D knows it all). */
export interface Moment {
  view: Float32Array;
  shift: [number, number];
  eye: V3;
  time: number;
  night: number;
  depth: [number, number, number];
  room: readonly number[];
  sight: readonly number[];
  /** The colour of the sky at the rims of things. */
  rim: V3;
  to: V3;
  shine: V3;
  wind: number;
  alpha: number;
  calm: number;
  /** Tells a program about the shadows of the things that move. */
  cast(u: Record<string, WebGLUniformLocation | null>): void;
}

const STIFF: Record<string, number> = { still: 0, tree: 0.018, sway: 0.08, weed: 0.14 };
const WORDS = COPY / 4;
/** Plants in the order of their distance (number, distance, ...), used again for every picture. */
const RINGS: number[][] = [[], [], [], []];

export class LandLeaves {
  triangles = 0;
  calls = 0;
  bytes = 0;
  /** 0: all of it, 1 and 2: less of it for a slow phone (it stays slow: the next land begins with that). */
  static thin = -1;
  private kinds: Kind[] = [];
  private sheet: WebGLTexture | null = null;
  private pics: WebGLTexture[] = [];
  private bufs: WebGLBuffer[] = [];
  private turf: Turf | null = null;
  private lawn: LandPart | null = null;
  private things: { vao: WebGLVertexArrayObject; count: number; lo: number[] }[] = [];
  private detail: WebGLTexture | null = null;
  private cloudy: WebGLTexture | null = null;
  private flocks: { vao: WebGLVertexArrayObject; n: number } | null = null;
  /** The colours of the air by day and by night. */
  private airs: [number[], number[]] | null = null;
  private progs: Record<string, Prog> = {};
  private staging = new Uint32Array(0);
  private floats = new Float32Array(0);

  constructor(private readonly gl: WebGL2RenderingContext) {
    if (LandLeaves.thin < 0) LandLeaves.thin = lite() || chip().film === 0 ? 1 : 0;
  }

  /** The pictures of its leaves and of the clouds, unpacked beside the game; half as large for a weak phone. Null: not to be had. */
  static async pictures(sheet: SheetInfo): Promise<Pictures | null> {
    try {
      const half = lite() || chip().film === 0; // (a modest phone: a quarter of the memory)
      const [leaf, cloud] = await Promise.all([picture(`assets/lands/leaf-${sheet.name}.webp`, half), picture('assets/race/cloud-sheet.webp', half).catch(() => null)]);
      return { leaf, cloud, half: leaf.width < sheet.w };
    } catch {
      return null;
    }
  }

  private make(name: string, vert: string, frag: string): Prog {
    const { gl } = this;
    const old = this.progs[name];
    if (old) return old;
    const p = gl.createProgram() as WebGLProgram;
    for (const [kind, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(kind) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    const q: Prog = { p, u: {} };
    this.progs[name] = q;
    return q;
  }

  /** The places of the numbers of a program: asked for when it is needed (the phone may still be busy with it). */
  private use(name: string): Prog {
    const { gl } = this;
    const q = this.progs[name];
    gl.useProgram(q.p);
    if (!Object.keys(q.u).length) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`land, ${name}: ` + gl.getProgramInfoLog(q.p) + (gl.getAttachedShaders(q.p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'));
      const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(q.p, i);
        if (u) q.u[u.name.replace('[0]', '')] = gl.getUniformLocation(q.p, u.name);
      }
    }
    return q;
  }

  /** What goes to the chip, piece by piece. */
  *jobs(data: LandData, pics: Pictures): Generator<() => void> {
    const { gl } = this;
    const sheet = data.info.sheet as SheetInfo;
    const make = (name: string, v: string, f: string) => (this.make(name, v, f), this.use(name));
    yield () => {
      this.make('landLeaf', LEAF_VERT, LEAF_FRAG);
      if (data.parts.some((p) => p.lawn)) this.make('landTurf', TURF_VERT, TURF_FRAG);
      if (data.parts.some((p) => p.info.stuff)) this.make('landThing', thingVert(), thingFrag());
    };
    if (data.parts.some((p) => p.info.stuff)) {
      // the picture of wood, stone and grit is worked out here, in small steps
      const steps = detailSteps();
      let r = steps.next();
      while (!r.done) {
        yield () => void (r = steps.next());
      }
      const px = r.value;
      yield () => {
        this.detail = gl.createTexture() as WebGLTexture;
        gl.bindTexture(gl.TEXTURE_2D, this.detail);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        const fine = gl.getExtension('EXT_texture_filter_anisotropic');
        if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        this.bytes += (512 * 512 * 4 * 4) / 3;
      };
    }
    yield () => {
      const s = pics.half ? halved(sheet) : sheet;
      this.sheet = fuse(gl, make, pics.leaf, s);
      this.bytes += (s.w * s.h * 4 * 4) / 3;
      if ('close' in pics.leaf) pics.leaf.close();
    };
    if (pics.cloud) {
      const cloud = pics.cloud;
      yield () => {
        this.make('landSky', SKY_VERT, skyFrag(TONE));
        this.make('landCloud', CLOUD_VERT, cloudFrag(TONE));
        const s = pics.half ? halved(CLOUDS) : CLOUDS;
        this.cloudy = fuse(gl, make, cloud, s);
        this.bytes += (s.w * s.h * 4 * 4) / 3;
        if ('close' in cloud) cloud.close();
      };
      yield () => this.flock(heaps(data.info.id, data.info.day.dir as V3, data.info.clouds ?? {}));
    }
    for (const p of data.parts) {
      if (p.lods) yield () => this.plant(p);
      if (p.lawn) yield () => this.sow(p);
      if (p.info.stuff) yield () => this.thing(p);
    }
    yield () => {
      const most = Math.max(1, ...this.kinds.map((k) => k.n));
      this.staging = new Uint32Array(most * 3 * WORDS);
      this.floats = new Float32Array(this.staging.buffer);
    };
  }

  private buffer(target: number, data: ArrayBuffer | ArrayBufferView<ArrayBuffer> | number, how: number): WebGLBuffer {
    const { gl } = this;
    const b = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(target, b);
    if (typeof data === 'number') gl.bufferData(target, data, how);
    else gl.bufferData(target, data, how);
    this.bufs.push(b);
    this.bytes += typeof data === 'number' ? data : data.byteLength;
    return b;
  }

  private plant(p: LandPart): void {
    const { gl } = this;
    const i = p.info;
    const n = i.n ?? 0;
    const lods = (p.lods ?? []).map(({ indices, vertices }) => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(vao);
      this.buffer(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      for (const [at, k, type, off] of [[0, 3, gl.UNSIGNED_SHORT, 0], [4, 1, gl.BYTE, 6], [1, 4, gl.BYTE, 8], [2, 4, gl.UNSIGNED_BYTE, 12], [3, 4, gl.BYTE, 16], [5, 4, gl.UNSIGNED_BYTE, 20], [10, 2, gl.UNSIGNED_SHORT, 24]]) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, k, type, true, LEAF, off);
      }
      this.buffer(gl.ELEMENT_ARRAY_BUFFER, indices as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
      const buf = this.buffer(gl.ARRAY_BUFFER, n * COPY, gl.DYNAMIC_DRAW);
      for (const [at, type, off] of [[6, gl.FLOAT, 0], [7, gl.SHORT, 16], [8, gl.UNSIGNED_BYTE, 24], [9, gl.UNSIGNED_BYTE, 28], [11, gl.UNSIGNED_BYTE, 32], [12, gl.UNSIGNED_BYTE, 36]]) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, 4, type, type !== gl.FLOAT, COPY, off);
        gl.vertexAttribDivisor(at, 1);
      }
      gl.bindVertexArray(null);
      return { vao, count: indices.length, buf };
    });
    const copies = p.copies as ArrayBuffer;
    const high = i.high ?? 2;
    this.kinds.push({
      name: i.name,
      lo: [...i.lo, i.size],
      band: i.band ?? [1, 1],
      stiff: STIFF[i.move ?? 'still'] ?? 0,
      see: i.see ?? [0.24, 0.085],
      reach: Math.hypot(i.wide ?? 1, high / 2),
      high,
      fades: 0,
      n,
      rows: new Uint32Array(copies),
      at: new Float32Array(copies),
      lods,
      shown: new Uint8Array(n).fill(255),
      since: new Float32Array(n),
      seen: new Float32Array(n),
    });
  }

  /** Houses, bridges, walls: they stand there once. */
  private thing(p: LandPart): void {
    const { gl } = this;
    const i = p.info;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    this.buffer(gl.ARRAY_BUFFER, p.vertices as ArrayBuffer, gl.STATIC_DRAW);
    for (const [at, n, type, off] of [[0, 3, gl.UNSIGNED_SHORT, 0], [1, 2, gl.SHORT, 8], [2, 4, gl.UNSIGNED_INT_2_10_10_10_REV, 12], [3, 4, gl.UNSIGNED_INT_2_10_10_10_REV, 16], [4, 4, gl.UNSIGNED_BYTE, 20], [11, 4, gl.UNSIGNED_BYTE, 24]]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, n, type, true, FIXED + 4, off);
    }
    const indices = p.indices as Uint16Array<ArrayBuffer>;
    this.buffer(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.things.push({ vao, count: indices.length, lo: [i.lo[0], i.lo[1], i.lo[2], i.bits === 16 ? i.size : (i.size * 65535) / 65532] });
  }

  /** Heaps of clouds all round: one flat piece each. */
  private flock(h: { data: Float32Array; n: number }): void {
    const { gl } = this;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    this.buffer(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer(gl.ARRAY_BUFFER, h.data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW);
    for (const k of [0, 1]) {
      gl.enableVertexAttribArray(k + 1);
      gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, 32, k * 16);
      gl.vertexAttribDivisor(k + 1, 1);
    }
    gl.bindVertexArray(null);
    this.flocks = { vao, n: h.n };
  }

  private airAt(info: LandInfo, night: number): number[] {
    const [a, b] = (this.airs ??= [airOf(info.day.sky), airOf(info.night.sky)]);
    return a.map((v, i) => v + (b[i] - v) * night);
  }

  /** The sky: worked out for every pixel, with a real glow around the sun (island-sky.ts), on the ball that Land3D has. */
  air(info: LandInfo, m: Heaven, noise: WebGLTexture | null, vao: WebGLVertexArrayObject, count: number): void {
    const { gl } = this;
    const { u } = (this.make('landSky', SKY_VERT, skyFrag(TONE)), this.use('landSky'));
    const l = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * m.night);
    gl.uniformMatrix4fv(u.uView, false, m.view);
    gl.uniform2fv(u.uShift, m.shift);
    gl.uniform3fv(u.uEye, m.eye);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.uniform1i(u.uGrain, 0);
    gl.uniform3fv(u.uAir, this.airAt(info, m.night));
    gl.uniform3fv(u.uBall, m.ball);
    gl.uniform3fv(u.uHalo, l([1.0, 0.8, 0.46], [0.2, 0.36, 0.62]));
    gl.uniform4f(u.uHigh, calm() ? 0 : m.time, 0.42 - 0.2 * m.night, 1 - 0.25 * m.night, m.alpha);
    gl.uniform3fv(u.uCloud, l([1.0, 1.0, 1.02], [0.16, 0.21, 0.4]));
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }

  /** The clouds (blending on). Gives the number of calls. */
  clouds(info: LandInfo, m: Heaven): number {
    const { gl, flocks } = this;
    if (!flocks || !this.cloudy) return 0;
    const { u } = this.use('landCloud');
    const air = this.airAt(info, m.night);
    const white = Math.max(...info.day.sun) * 0.62;
    gl.uniformMatrix4fv(u.uView, false, m.view);
    gl.uniform2fv(u.uShift, m.shift);
    gl.uniform3fv(u.uEye, m.eye);
    gl.uniform1f(u.uDrift, calm() ? 0 : m.time * 0.0011);
    gl.uniform3fv(u.uAir, air);
    gl.uniform3fv(u.uBall, m.ball);
    gl.uniform3fv(u.uSunC, info.day.sun.map((v, i) => ((v * 0.35 + white * 0.65) * (1 - m.night) + info.night.sun[i] * m.night) * ((info.clouds?.sun?.[i] ?? 0.76) * (1 - m.night) + 0.34 * m.night)));
    gl.uniform3fv(u.uShade, info.day.low.map((v, i) => ((v + (info.night.low[i] - v) * m.night) * 0.30 + air[6 + i] * 0.70) * ((info.clouds?.shade?.[i] ?? 0.95) * (1 - m.night) + (info.clouds?.dark?.[i] ?? 0.62) * m.night)));
    gl.uniform1f(u.uCloudy, (0.94 - 0.22 * m.night) * m.alpha); // (by night they are softer: the moon is no sun)
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.cloudy);
    gl.uniform1i(u.uClouds, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(flocks.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, flocks.n);
    gl.bindVertexArray(null);
    return 1;
  }

  private sow(p: LandPart): void {
    const { gl } = this;
    const i = p.info;
    const lawn = p.lawn as NonNullable<LandPart['lawn']>;
    const n = i.pic ?? 1;
    this.lawn = p;
    this.pics = [lawn.day, lawn.night].map((px) => {
      const t = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.bytes += n * n * 4;
      return t;
    });
    const info = { sheet: null as unknown as SheetInfo, map: i.map ?? [1, 1], rise: i.rise ?? [0, 1], grass: i.grass ?? [], flowers: i.flowers ?? [], many: i.many ?? 1, size: i.size } satisfies ConstructorParameters<typeof Turf>[0];
    this.turf = new Turf(info, i.box ?? [0, 0, 1, 1], lawn.map, lawn.rise, i.side, 13000);
    this.turf.build(gl, (b) => this.bufs.push(b));
  }

  get ready(): boolean {
    return !!this.sheet && this.staging.length > 0;
  }

  /** What both programs want to know. */
  private common(u: Places, info: LandInfo, m: Moment, samples: boolean): void {
    const { gl } = this;
    const both = (f: (l: LandInfo['day']) => number[]) => new Float32Array([...f(info.day), ...f(info.night)]);
    gl.uniformMatrix4fv(u.uView, false, m.view);
    gl.uniform2fv(u.uShift, m.shift);
    gl.uniform3fv(u.uEye, m.eye);
    gl.uniform4f(u.uDepth, m.depth[0], m.depth[1], m.depth[2], 0);
    gl.uniform4fv(u.uRoom, m.room);
    gl.uniform1f(u.uNight, m.night);
    gl.uniform3fv(u.uSun, both((l) => l.sun));
    gl.uniform3fv(u.uTop, both((l) => l.top));
    gl.uniform3fv(u.uLow, both((l) => l.low));
    gl.uniform3fv(u.uFog, both((l) => l.fog));
    gl.uniform4f(u.uWind, 0.834, 0.552, m.wind * (calm() ? 0.25 : 1), m.time);
    gl.uniform3fv(u.uTo, m.to);
    gl.uniform3fv(u.uShine, m.shine);
    gl.uniform3fv(u.uAir, info.day.fog.map((v, i) => v + (info.night.fog[i] - v) * m.night));
    gl.uniform1f(u.uFaint, m.alpha);
    gl.uniform1f(u.uCalm, m.calm);
    gl.uniform1f(u.uSoft, samples ? 1 : 0);
    gl.uniform1i(u.uLeaf, 1);
    gl.uniform1i(u.uGust, 2);
    m.cast(u);
  }

  /** Draws all of it into the picture that is there (depth test on, blending off, before the sky). `noise`: the grain of the clay. */
  draw(info: LandInfo, m: Moment, noise: WebGLTexture | null): void {
    const { gl, floats, staging } = this;
    this.triangles = this.calls = 0;
    if (!this.ready) return;
    const samples = m.alpha >= 1 && (drawn.samples ? drawn.samples > 1 : !!gl.getContextAttributes()?.antialias);
    const V = m.view;
    // the sides of the picture: how far outside a ball lies
    const wide = Math.hypot(V[0], V[4], V[8]);
    const tall = Math.hypot(V[1], V[5], V[9]);
    const sees = (x: number, y: number, z: number, r: number): boolean => {
      const w = V[3] * x + V[7] * y + V[11] * z + V[15];
      if (w < -r) return false;
      const cx = V[0] * x + V[4] * y + V[8] * z + V[12] + m.shift[0] * w;
      const cy = V[1] * x + V[5] * y + V[9] * z + V[13] + m.shift[1] * w;
      return Math.abs(cx) < w + r * (wide + 1) && Math.abs(cy) < w + r * (tall + 1);
    };
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    if (this.things.length) {
      const { u } = this.use('landThing');
      this.common(u, info, m, samples);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.detail);
      gl.uniform1i(u.uDetail, 1);
      gl.uniform3fv(u.uHaze, m.rim);
      gl.uniform4f(u.uFar, 0, 1, 0, m.time);
      gl.uniform4f(u.uMoss, 0.212, 0.352, 0.045, 0.42);
      gl.uniform1f(u.uFew, LandLeaves.thin);
      for (const q of this.things) {
        gl.uniform4fv(u.uLo, q.lo);
        gl.bindVertexArray(q.vao);
        gl.drawElements(gl.TRIANGLES, q.count, gl.UNSIGNED_SHORT, 0);
        this.calls++;
        this.triangles += q.count / 3;
      }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.sheet);
    if (samples) {
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.colorMask(true, true, true, false);
    }
    const less = [1, 1.35, 2.1][LandLeaves.thin];
    const near = [1, 0.72, 0.5][LandLeaves.thin];
    if (this.kinds.length) {
      const { u } = this.use('landLeaf');
      this.common(u, info, m, samples);
      gl.uniform4fv(u.uSight, m.sight);
      gl.uniform2f(u.uYaw, (info.day.yaw * Math.PI) / 180, (info.night.yaw * Math.PI) / 180);
      gl.uniform3f(u.uStem, 0.094, 0.231, 0.042);
      const third = staging.length / 3;
      const count = [0, 0, 0];
      for (const k of this.kinds) {
        const [see0, see1] = [k.see[0] * less, k.see[1] * less];
        const last = k.lods.length - 1;
        count[0] = count[1] = count[2] = 0;
        const put = (i: number, lod: number, here: number) => {
          const o = lod * third + count[lod]++ * WORDS;
          staging.set(k.rows.subarray(i * WORDS, i * WORDS + WORDS), o);
          staging[o + 9] = ((staging[o + 9] & 0xffffff) | (Math.max(0, Math.min(255, Math.round(here * 255))) << 24)) >>> 0;
        };
        // what is near comes first: it hides the leaves behind it before they cost anything
        RINGS.forEach((r) => (r.length = 0));
        for (let i = 0, o = 0; i < k.n; i++, o += WORDS) {
          const s = k.at[o + 3];
          const d = Math.hypot(k.at[o] - m.eye[0], k.at[o + 1] - m.eye[1], k.at[o + 2] - m.eye[2]);
          if (s * tall > 0.003 * d && sees(k.at[o], k.at[o + 1] - s + k.high * s * 0.5, k.at[o + 2], k.reach * s)) RINGS[d < 3 ? 0 : d < 7 ? 1 : d < 14 ? 2 : 3].push(i, d);
        }
        for (const ring of RINGS) for (let c = 0; c < ring.length; c += 2) {
          const [i, d] = [ring[c], ring[c + 1]];
          const big = (k.at[i * WORDS + 3] * tall) / Math.max(0.3, d);
          // which size: a little later back than there, so that it does not go to and fro
          const now = k.shown[i] & 3;
          const want = Math.min(last, big > see0 * (now === 0 ? 0.92 : 1.08) ? 0 : big > see1 * (now <= 1 ? 0.92 : 1.08) ? 1 : 2);
          if (k.shown[i] === 255 || m.time - k.seen[i] > 0.4 || m.time < k.seen[i]) {
            k.shown[i] = want | (want << 2);
            k.since[i] = -9;
          } else if (want !== now && m.time - k.since[i] > 0.3) {
            k.shown[i] = want | (now << 2);
            k.since[i] = m.time;
          }
          k.seen[i] = m.time;
          const t = (m.time - k.since[i]) / 0.28;
          if (k.shown[i] >> 2 === (k.shown[i] & 3) || t >= 1 || t < 0) put(i, k.shown[i] & 3, 1);
          else { // both are there, each in the dots that the other one leaves
            put(i, k.shown[i] & 3, t * 0.5);
            put(i, k.shown[i] >> 2, 1 - t * 0.5);
          }
        }
        if (!count[0] && !count[1] && !count[2]) continue;
        gl.uniform4fv(u.uLo, k.lo);
        gl.uniform2fv(u.uBand, k.band);
        gl.uniform1f(u.uStiff, k.stiff);
        for (let lod = 0; lod <= last; lod++) {
          const n = count[lod];
          if (!n) continue;
          const g = k.lods[lod];
          gl.bindVertexArray(g.vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, floats, lod * third, n * WORDS);
          gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0, n);
          this.calls++;
          this.triangles += (g.count / 3) * n;
        }
      }
    }
    if (this.turf && this.lawn) {
      const i = this.lawn.info;
      const { u } = this.use('landTurf');
      this.common(u, info, m, samples);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.pics[0]);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.pics[1]);
      gl.uniform1i(u.uPic, 3);
      gl.uniform1i(u.uDark, 4);
      gl.uniform4fv(u.uBox, i.box as number[]);
      const reach = (i.reach ?? 14) * near;
      const much = [1, 0.6, 0.34][LandLeaves.thin];
      gl.uniform4f(u.uRise, i.rise?.[0] ?? 0, i.rise?.[1] ?? 1, reach, i.size);
      gl.uniform1f(u.uMuch, much);
      this.turf.dress(gl, u);
      const r = this.turf.draw(gl, m.eye, sees, much, reach);
      if (r.copies) this.calls++;
      this.triangles += r.triangles;
    }
    if (samples) {
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.colorMask(true, true, true, true);
    }
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** The chip was taken away: nothing of it exists any more. */
  forget(): void {
    this.kinds = [];
    this.pics = [];
    this.bufs = [];
    this.progs = {};
    this.sheet = this.turf = this.lawn = this.detail = this.cloudy = this.flocks = this.airs = null;
    this.things = [];
    this.staging = new Uint32Array(0);
    this.bytes = 0;
  }

  /** Gives everything back. */
  free(): void {
    const { gl } = this;
    this.kinds.forEach((k) => k.lods.forEach((l) => gl.deleteVertexArray(l.vao)));
    this.bufs.forEach((b) => gl.deleteBuffer(b));
    this.pics.forEach((t) => gl.deleteTexture(t));
    if (this.sheet) gl.deleteTexture(this.sheet);
    if (this.detail) gl.deleteTexture(this.detail);
    if (this.cloudy) gl.deleteTexture(this.cloudy);
    if (this.flocks) gl.deleteVertexArray(this.flocks.vao);
    this.things.forEach((q) => gl.deleteVertexArray(q.vao));
    Object.values(this.progs).forEach((q) => gl.deleteProgram(q.p));
    this.forget();
  }
}
