// 2.1: the arrows in real 3D. Each arrow is a soft tube of clay with a round tail and a cushioned head;
// a small WebGL program works out the light on it for every pixel of the screen, so it is as sharp as the
// screen itself at any zoom. Without WebGL 2 (or while the phone has taken the context away) BoardView draws
// its flat arrows instead.
//
// One instance = one straight piece (or a head). Passes: soft shadows and glows (the strongest wins, so pieces
// of one arrow do not add up), then the depth of every pixel (its distance to the outline: the innermost piece
// wins, which joins the pieces without a seam), then the lit colour.
//
// 5.0: the tail of an arrow is fletched, like that of a real one (and like the name of the game): two swept feathers, a little
// paler than the arrow. They point the way it flies, so both of its ends say where it wants to go.
//
// 3.0: every piece has a height. A piece above the board is drawn in true perspective, seen from above its middle: bigger
// and farther out; its shadow stays below, slides away from the lamp, grows softer and paler. Arrows in flight come
// last, so that their shadow also falls on the arrows they pass (raise()).

// The 3D view must never make a slow phone freeze:
// - a phone (or an emulator) without a graphics chip keeps the flat arrows;
// - the program is compiled beside the game, which shows flat arrows until it is ready;
// - the first pictures are timed: a slow chip gets fewer pixels, then flat arrows;
// - if the app dies twice in a row while the 3D view starts, the next starts do without it.

import { glLost } from './trail'; // 3.0.2
import { settling } from './back'; // 3.0.1
import { boardShare } from './chip'; // 5.0
import { goLite } from './lite';

const FLOATS = 16;
const MAX = 7000; // 5.0: (was 1600) boards of 700 arrows
const NO_CHIP = /swiftshader|llvmpipe|softpipe|software|emulator|basic render/i;
const GUARD = 'fletch.3d';
const SLOW_MS = 260;
const FINE_MS = 4000;
const FINE_FRAMES = 90;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 q;
layout(location=1) in vec4 ab;
layout(location=2) in vec4 m;
layout(location=3) in vec4 col;
layout(location=4) in vec4 glo;
uniform vec4 V;
uniform vec4 P;
uniform vec4 E;
out vec2 at;
flat out vec4 seg;
flat out vec4 mat;
flat out vec4 tint;
flat out vec4 halo;
flat out vec3 far; // how wide shadow or glow is, how strong; how high the piece is
void main() {
  float h = col.a;
  bool shade = P.x < 0.5 || (P.x > 3.5 && P.x < 5.5);
  vec4 p = ab;
  vec2 off = P.zw;
  float r0 = m.x;
  far = vec3(P.y, 1.0, h);
  if (shade) {
    off += E.zw * h;
    // in the last number: no two pieces are ever equally strong, so that only one of them colours a pixel
    far = vec3(P.y * (1.0 + 11.0 * h), 1.0 / (1.0 + 7.0 * h), float(gl_InstanceID & 63) * 0.0002);
  } else {
    p = E.xyxy + (ab - E.xyxy) * (1.0 + h);
    r0 *= 1.0 + h;
  }
  vec2 d = p.zw - p.xy;
  float l = length(d);
  vec2 u = l > 0.001 ? d / l : vec2(1.0, 0.0);
  float r = r0 + far.x + 2.0;
  vec2 c = (p.xy + p.zw) * 0.5;
  at = c + u * q.x * (l * 0.5 + r) + vec2(-u.y, u.x) * q.y * r;
  seg = p; mat = vec4(r0, m.yzw); tint = col; halo = glo;
  vec2 s = at + V.zw + off;
  gl_Position = vec4(s.x * V.x - 1.0, 1.0 - s.y * V.y, 0.0, 1.0);
  // nothing to draw: no glow on this piece; cushions have one shadow, not two
  if ((P.x > 0.5 && P.x < 1.5 && glo.a <= 0.0) || (P.x < 0.5 && m.y > 1.5 && m.y < 2.5 && P.z < 0.05 * P.y * 4.0)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

/** 5.0: a program for each stuff (STUFF: its number in stuffs.ts): a phone works out only what it shows. */
const frag = (stuff: number): string => `#version 300 es
#define STUFF ${stuff}
precision highp float;
in vec2 at;
flat in vec4 seg;
flat in vec4 mat;
flat in vec4 tint;
flat in vec4 halo;
flat in vec3 far;
uniform vec4 P;
uniform vec4 D;
uniform vec4 K; // 5.0: (the stuff,) how strong its small marks are, light of its own by night, 1: on a light board
uniform float R;
out vec4 o;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.30 + noise(p * 4.3 + 3.0) * 0.15; }
/** How far from the border between two cells (x), a number of the cell (y). */
vec2 cells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = 9.0, b = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 c = vec2(float(x), float(y));
      vec2 h = vec2(hash(i + c), hash(i + c + 31.7));
      float d = length(c + h * 0.8 + 0.1 - f);
      if (d < a) { b = a; a = d; id = h.x; } else if (d < b) b = d;
    }
  return vec2(b - a, id);
}
/** What a polished thing shows of the room around it. */
vec3 room(vec3 r) {
  float up = -r.y * 0.84 - r.x * 0.54;
  vec3 c = mix(vec3(0.05, 0.045, 0.09), vec3(0.50, 0.58, 0.74), smoothstep(-0.42, 0.50, up));
  c = mix(c, vec3(1.35, 1.30, 1.20), smoothstep(0.34, 0.46, up) * (1.0 - smoothstep(0.66, 0.84, up))); // a long lamp
  return c + vec3(0.42, 0.33, 0.24) * smoothstep(-0.30, -0.80, up);
}
float tri(vec2 p, vec2 q) {
  p.x = abs(p.x);
  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
  vec2 b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0);
  float k = -sign(q.y);
  vec2 d = min(vec2(dot(a, a), k * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), k * (p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}
// Distance to the outline of the piece (negative inside).
float dist(vec2 p) {
  if (mat.y > 2.5 && mat.y < 3.5) { // 5.0: the feathers: a band bent back on both sides, seg from its lowest to its highest point
    vec2 f = normalize(seg.zw - seg.xy);
    float w = mat.x, g = w * 0.20;
    vec2 e = p - seg.xy;
    vec2 l = vec2(abs(dot(e, vec2(-f.y, f.x))), dot(e, f) - w * 1.25);
    vec2 q = vec2(l.x - w + g, (abs(l.y + 0.92 * l.x - w * 0.36) - w * 0.66) * 0.736 + g);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - g;
  }
  if (mat.y > 1.5 && mat.y < 3.5) { // a cushion
    vec2 c = abs(p - seg.xy) - (mat.x - mat.w);
    return length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - mat.w;
  }
  vec2 ba = seg.zw - seg.xy;
  if (mat.y < 0.5 || mat.y > 3.5) {
    float h = clamp(dot(p - seg.xy, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    return length(p - seg.xy - ba * h) - mat.x;
  }
  float H = length(ba);
  vec2 u = ba / H;
  vec2 e = p - seg.zw;
  vec2 l = vec2(dot(e, vec2(-u.y, u.x)), -dot(e, u));
  float w = mat.x, g = w * 0.27, s = w / sqrt(w * w + H * H), t = g / s, h = H - g - t;
  return tri(l - vec2(0.0, t), vec2(h * w / H, h)) - g;
}
/** A star of jagged cracks round c, this long: how much of a line is at p. */
float crack(vec2 p, vec2 c, float reach0, float w) {
  vec2 d = p - c;
  float l = length(d);
  if (reach0 <= 0.0 || l > reach0) return 0.0;
  float a = atan(d.y, d.x) + (noise(vec2(l * 9.0 / w, c.x)) - 0.5) * 0.75 + (noise(vec2(l * 31.0 / w, c.y)) - 0.5) * 0.3;
  float n = floor(a * 1.114 + 0.5); // seven rays
  float reach = reach0 * (0.45 + 0.55 * hash(vec2(n, c.x)));
  float q = abs(a * 1.114 - n) * 0.8976 * l;
  float ray = smoothstep(w * 0.075 * (1.0 - l / reach) + 0.7, 0.2, q) * step(l, reach);
  float ring = smoothstep(1.2, 0.2, abs(l - reach0 * 0.34 - (noise(vec2(a * 2.6, c.y)) - 0.5) * w * 0.3)) * step(0.45, noise(vec2(a * 1.7, c.x)));
  return max(ray, ring * 0.8);
}
/** A block of clear ice (mat.y 4): tint = a crack (x, y, how reach0), halo = another one, and where the glint passes. */
vec4 ice(float e) {
  float w = mat.x;
  vec2 g = vec2(dist(at + vec2(1.0, 0.0)) - dist(at - vec2(1.0, 0.0)), dist(at + vec2(0.0, 1.0)) - dist(at - vec2(0.0, 1.0)));
  g /= max(length(g), 0.0001);
  float face = dot(g, vec2(-0.56, -0.83)); // 1: this edge looks at the lamp
  float t = clamp(1.0 - e / (w * 0.6), 0.0, 1.0);
  bool plain = P.y > 0.5;
  vec3 pale = plain ? vec3(0.76, 0.84, 0.94) : vec3(0.55, 0.84, 1.0);
  vec3 deep = plain ? vec3(0.28, 0.40, 0.58) : vec3(0.10, 0.46, 0.95);
  // the clear inside: hardly a veil over the arrow; towards the edges the depth of the block
  float a = 0.33 + 0.55 * t * t;
  vec3 c = mix(pale, deep, smoothstep(0.15, 0.75, t) * (0.62 - 0.38 * face));
  float clouds = cloud(at / (w * 0.55));
  c = mix(c, vec3(1.0), 0.5 * smoothstep(0.48, 0.78, clouds));
  a += 0.07 * smoothstep(0.52, 0.8, clouds);
  // the glassy lip: a bright line just inside the edge, strong towards the lamp, a softer one opposite
  float lip = smoothstep(w * 0.12, 0.0, abs(e - w * 0.2));
  float shine = lip * (smoothstep(0.1, 0.95, face) + 0.45 * smoothstep(0.55, 1.0, -face));
  // frost on the outer edge, grainy
  float frost = smoothstep(w * 0.23, 0.0, e) * (0.6 + 0.4 * smoothstep(0.3, 0.75, noise(at * 0.45)));
  float bevel = smoothstep(w * 0.30, w * 0.06, e) * clamp(face, 0.0, 1.0);
  c = mix(c, vec3(1.0), clamp(shine + frost * 0.9 + bevel * 0.55, 0.0, 1.0));
  a = max(a, max(shine * 0.95, max(frost * 0.92, bevel * 0.6)));
  // bubbles
  vec2 q = at / (w * 0.5);
  vec2 i = floor(q), f = fract(q) - 0.5;
  if (hash(i + 4.0) > 0.62 && e > w * 0.2) {
    vec2 o2 = vec2(hash(i), hash(i + 9.0)) * 0.5 - 0.25;
    float rr = 0.07 + 0.09 * hash(i + 2.0);
    float d = length(f - o2);
    float b = smoothstep(0.035, 0.0, abs(d - rr)) * 0.75 + smoothstep(rr * 0.45, 0.0, length(f - o2 + rr * 0.35));
    c = mix(c, vec3(1.0), clamp(b, 0.0, 1.0));
    a = max(a, b * 0.85);
  }
  // cracks: white, with a dark edge below, so that they read on pale and on dark
  float k = max(crack(at, tint.xy, tint.z, w), crack(at, halo.xy, halo.z, w));
  float under = max(crack(at - vec2(1.2, 1.8), tint.xy, tint.z, w), crack(at - vec2(1.2, 1.8), halo.xy, halo.z, w));
  c = mix(c, deep * 0.6, under * 0.7);
  a = max(a, under * 0.6);
  c = mix(c, vec3(1.0), k);
  a = max(a, k * 0.97);
  // the light that wanders over it
  if (halo.w > -90000.0) {
    float band = smoothstep(w * 0.8, 0.0, abs(dot(at, vec2(0.83, 0.56)) - halo.w));
    c = mix(c, vec3(1.0), band * 0.75);
    a = max(a, band * 0.45);
  }
  a *= mat.z * smoothstep(-0.8, 0.8, e);
  return vec4(c * a, a);
}
void main() {
  float sd = dist(at);
  if (P.x > 5.5) { // ice over the arrows: first which piece is nearest (6), then its colour (7)
    float e = -sd;
    if (e < -0.8) discard;
    gl_FragDepth = clamp(0.1 + e * 0.002 + mat.w, 0.0, 1.0);
    o = P.x < 6.5 ? vec4(0.0) : ice(e);
    return;
  }
  if (P.x < 0.5 || P.x > 3.5) { // shadow (4, 5: of an arrow in flight: first where it is strongest, then its colour)
    float f = clamp(1.0 - (sd + R * 0.55) / (far.x + R * 0.55), 0.0, 1.0);
    float a = D.a * mat.z * f * f * (3.0 - 2.0 * f) * (mat.y > 1.5 && mat.y < 2.5 ? 0.6 : 1.0) * far.y;
    gl_FragDepth = a + far.z + (P.x > 4.5 ? 0.00003 : 0.0);
    o = K.z > 0.0 && mat.y < 1.5 ? vec4(tint.rgb * a * K.z, a * 0.45) : vec4(D.rgb * a, a); // (5.0: a tube of light, or lava, throws light instead of a shadow)
    return;
  }
  if (P.x < 1.5) { // glow
    float f = clamp(1.0 - sd / far.x, 0.0, 1.0);
    gl_FragDepth = 0.0;
    float a = halo.a * mat.z * f * f;
    o = vec4(halo.rgb * a, a);
    return;
  }
  float e = -sd;
  if (e < -0.6) discard;
  bool tile = mat.y > 1.5 && mat.y < 2.5; // cushions lie lower than arrows
  gl_FragDepth = clamp((tile ? 0.1 : mat.y > 2.5 ? 0.3 : 0.5) + e * 0.003 + min(far.z * 1.5, 0.3) + (P.x > 2.5 ? 0.00003 : 0.0), 0.0, 1.0);
  if (P.x < 2.5) { // (5.0: not where the edge of an arrow is only half there: the shaft's edge melts into its feathers instead of letting the board through)
    if (!tile && e < 0.5) discard;
    o = vec4(0.0);
    return;
  }
  float t = clamp(1.0 - e / R, 0.0, 1.0);
  vec2 g = vec2(dist(at + vec2(0.75, 0.0)) - dist(at - vec2(0.75, 0.0)), dist(at + vec2(0.0, 0.75)) - dist(at - vec2(0.0, 0.75)));
  g /= max(length(g), 0.0001);
  float th = 1.2 * pow(t, 2.1); // 5.0: (1.38, 1.5) flatter: a clear colour with a soft edge
  vec3 n = vec3(g * sin(th), cos(th));
  if (tile) {
    t = clamp(1.0 - e / (mat.x * 0.5), 0.0, 1.0);
    vec2 v = clamp((at - seg.xy) / mat.x, -1.0, 1.0);
    n = normalize(vec3(v * v * v * 0.95 + g * pow(t, 5.0) * 1.3, 1.0));
  }
  vec3 L = vec3(-0.389, -0.574, 0.722);
  vec3 alb = pow(tint.rgb, vec3(2.2));
  // 5.0: every world has arrows of its own stuff. x: along the arrow, y: across it (-1 to 1), in widths of its shaft.
  float k = K.y * smoothstep(3.0, 8.5, R); // small marks only where there is room for them
  vec2 U = seg.zw - seg.xy;
  U = length(U) > 0.001 ? normalize(U) : vec2(1.0, 0.0);
  vec2 W = vec2(dot(at, U), dot(at - seg.xy, vec2(-U.y, U.x))) / R;
  float mark = tint.r * 7.0 + tint.g * 3.0; // (no two colours have their marks at the same place)
  float bump = 0.0; // relief of the surface
  float thin = 1.0 - n.z;
  vec3 own = vec3(0.0);
  float sharp = 0.34, soft = 0.06, tight = 110.0, shine = 0.0;
  vec3 coat = vec3(1.0);
  if (!tile) { // (a painted tile of a picture is clay without marks)
#if STUFF == 1 // wood
    float g1 = cloud(vec2(W.x * 0.22, W.y * 1.6 + mark));
    float ring = 0.5 + 0.5 * sin((W.y * 2.2 + g1 * 6.0) * 2.0);
    float fibre = noise(vec2(W.x * 0.7, W.y * 13.0 + mark));
    alb *= mix(1.0, 0.70 + 0.36 * ring + 0.14 * fibre, k);
    alb = mix(alb, alb * vec3(1.05, 0.91, 0.76), 0.60 * k);
    bump = ring * 0.06 + fibre * 0.03;
    sharp = 0.10; soft = 0.13; tight = 42.0;
#elif STUFF == 2 // ice
    vec2 c = cells(W * vec2(0.62, 0.9) + mark);
    float crack = smoothstep(0.055, 0.0, c.x) * k;
    alb = mix(alb, vec3(0.80, 0.93, 1.0), (0.06 + 0.34 * thin + 0.12 * c.y * k) * (1.0 - 0.6 * K.w));
    own = (alb * (0.06 + 0.14 * (1.0 - thin)) + vec3(0.55, 0.75, 0.95) * crack * 0.42) * (1.0 - 0.45 * K.w);
    bump = c.y * 0.10;
    sharp = 0.95; tight = 240.0; soft = 0.10; shine = 0.30;
#elif STUFF == 3 // sugar: stripes under a glaze
    float d = (W.x + W.y * 0.75) * 0.42;
    float w = fwidth(d) + 0.02;
    float f = abs(fract(d) - 0.5) * 2.0;
    alb = mix(alb, vec3(0.97, 0.93, 0.90), smoothstep(0.60 - w * 2.0, 0.60 + w * 2.0, f) * k * 0.92);
    sharp = 0.85; tight = 260.0; soft = 0.10; shine = 0.16;
#elif STUFF == 4 // a tube of light
    float core = smoothstep(0.62, 0.0, thin);
    own = mix(alb * 0.60, mix(alb * 1.9, vec3(1.0), 0.36), core * core);
    alb *= 0.35;
    sharp = 0.5; tight = 300.0; soft = 0.04; shine = 0.10;
#elif STUFF == 5 // polished metal
    shine = 1.05; coat = mix(alb * 1.55 + 0.05, vec3(1.0), 0.08);
    alb *= 0.24;
    sharp = 0.9; tight = 190.0; soft = 0.10;
#elif STUFF == 6 // lacquer with grains of gold
    float g1 = step(0.965, hash(floor(W * 6.0) + mark)) * k;
    alb = mix(alb * 0.86, vec3(1.0, 0.62, 0.16), g1 * 0.9);
    sharp = 1.0; tight = 320.0; soft = 0.08; shine = 0.18;
#elif STUFF == 7 // lava: a dark crust, its colour glows in the cracks
    k *= k; // (on a dense board only a hint of it)
    vec2 c = cells(W * vec2(0.78, 1.05) + mark);
    float g1 = cloud(W * 2.4 + mark);
    float crack = smoothstep(0.16, 0.02, c.x);
    vec3 crust = mix(alb, vec3(0.045, 0.036, 0.040), 0.52) * (0.70 + 0.7 * g1);
    own = (alb * 1.35 + vec3(0.25, 0.10, 0.02) * dot(alb, vec3(0.4))) * crack * (0.55 + 0.75 * k);
    alb = mix(alb, crust, 0.35 + 0.60 * k);
    bump = smoothstep(0.0, 0.30, c.x) * 0.55 + g1 * 0.25;
    sharp = 0.12; tight = 40.0; soft = 0.05;
#elif STUFF == 8 // stone of the desert: grains, bands
    float g1 = noise(W * 7.0 + mark), g2 = cloud(vec2(W.x * 0.35, W.y * 1.2) + mark);
    float band = smoothstep(0.42, 0.50, abs(fract(W.x * 0.16) - 0.5));
    alb *= mix(1.0, 0.76 + 0.24 * g1 + 0.22 * g2 - 0.20 * band, k);
    alb = mix(alb, alb * vec3(1.10, 0.94, 0.78), 0.5 * k);
    bump = g1 * 0.13 - band * 0.22;
    sharp = 0.03; tight = 20.0; soft = 0.06;
#elif STUFF == 9 // mother of pearl
    float f = W.x * 0.13 + W.y * 0.30 + cloud(W * 0.42 + mark) * 1.5;
    vec3 film = 0.5 + 0.5 * cos(6.283 * (f + vec3(0.0, 0.33, 0.67)));
    alb = mix(alb, alb * 0.55 + film * 0.55, 0.34 * (0.35 + 0.65 * k)) + 0.035;
    sharp = 0.55; tight = 90.0; soft = 0.18; shine = 0.16; coat = mix(vec3(1.0), film + 0.4, 0.5);
#elif STUFF == 10 // coral: little cups
    vec2 c = cells(W * 2.0 + mark);
    float cup = smoothstep(0.0, 0.5, c.x);
    alb *= mix(1.0, 0.80 + 0.32 * cup, k);
    alb = mix(alb, vec3(1.0, 0.86, 0.76), smoothstep(0.50, 0.75, c.x) * 0.30 * k);
    bump = cup * 0.34;
    sharp = 0.10; tight = 36.0; soft = 0.09;
#elif STUFF == 11 // marble
    float f = cloud(W * vec2(0.42, 0.62) + mark) * 3.2 + W.x * 0.16 + W.y * 0.25;
    float vein = pow(1.0 - abs(sin(f * 3.14)), 7.0);
    alb = mix(alb, vec3(0.92, 0.92, 0.95), (0.16 + 0.30 * cloud(W * 0.8 + 5.0 + mark)) * (0.4 + 0.6 * k) * (1.0 - 0.62 * K.w));
    alb = mix(alb, alb * 0.30 + 0.02, vein * 0.55 * k);
    sharp = 0.70; tight = 200.0; soft = 0.08; shine = 0.10;
#elif STUFF == 12 // bamboo: a knot now and then
    float d = abs(fract(W.x * 0.155) - 0.5) / 0.155;
    float knot = smoothstep(0.55, 0.18, d), line = smoothstep(0.13, 0.03, abs(d - 0.10));
    float g1 = noise(vec2(W.x * 0.4, W.y * 9.0 + mark));
    alb *= mix(1.0, 0.86 + 0.20 * g1 + 0.16 * knot - 0.52 * line, k);
    bump = knot * 0.55 - line * 0.5 + g1 * 0.05;
    sharp = 0.22; tight = 60.0; soft = 0.13;
#elif STUFF == 13 // porcelain with small flowers
    vec2 p = W * vec2(0.34, 0.52) + vec2(mark, 0.5);
    vec2 i = floor(p), f = fract(p) - 0.5;
    f += (vec2(hash(i), hash(i + 9.0)) - 0.5) * 0.34;
    f /= vec2(0.34, 0.52);
    float r1 = length(f), a1 = atan(f.y, f.x);
    float petal = smoothstep(0.10, -0.02, r1 - (0.50 + 0.18 * cos(a1 * 5.0 + hash(i) * 6.0)));
    alb = mix(alb, vec3(0.98, 0.95, 0.94), petal * 0.80 * k);
    alb = mix(alb, vec3(1.0, 0.72, 0.25), smoothstep(0.20, 0.10, r1) * 0.9 * k);
    sharp = 0.95; tight = 300.0; soft = 0.08; shine = 0.15;
#elif STUFF == 14 // a cut stone: three flat faces, light in its edges
    float v = clamp(W.y, -1.0, 1.0);
    float face = mat.y > 0.5 ? 0.0 : clamp((abs(v) - 0.36) / 0.05, 0.0, 1.0);
    vec2 c = cells(vec2(W.x * 0.36, v * 0.7) + mark);
    vec3 flat_ = normalize(vec3(g * sin(1.02 * face), max(0.30, cos(1.02 * face)))) + vec3(c.y - 0.5, hash(vec2(c.y, 3.0)) - 0.5, 0.0) * 0.62 * k;
    n = normalize(mix(n, flat_, 0.86));
    float edge = (1.0 - abs(face * 2.0 - 1.0)) * 0.5 + smoothstep(0.05, 0.0, c.x) * 0.6 * k;
    alb = mix(alb, vec3(1.0), 0.06);
    own = alb * (0.05 + 0.42 * c.y * k) + vec3(1.0) * edge * 0.20;
    alb *= 0.86; sharp = 1.1; tight = 90.0; soft = 0.18; shine = 0.40; coat = mix(vec3(1.0), alb * 1.6 + 0.2, 0.5);
#elif STUFF == 15 // a balloon
    alb = mix(alb, alb * (0.62 + 0.70 * cos(6.283 * (W.x * 0.035 + mark + vec3(0.0, 0.33, 0.67))) * 0.5 + 0.40), 0.30);
    own = alb * 0.10 * (1.0 - thin);
    sharp = 1.0; tight = 150.0; soft = 0.14; shine = 0.14;
#elif STUFF == 16 // knitted wool
    vec2 p = vec2(W.x * 0.80 + abs(fract(W.y * 1.25 + 0.5) - 0.5) * 1.30, W.y * 1.25);
    float st = 0.5 + 0.5 * cos(6.283 * p.x), rib = 0.5 + 0.5 * cos(6.283 * (p.y + 0.5));
    float yarn = noise(vec2(W.x * 7.0, W.y * 7.0) + mark);
    alb *= mix(1.0, 0.66 + 0.40 * st * (0.55 + 0.45 * rib) + 0.24 * yarn, k);
    bump = (st * 0.40 + rib * 0.20) + yarn * 0.12;
    sharp = 0.0; tight = 10.0; soft = 0.05;
#elif STUFF == 17 // brushed steel
    float g1 = noise(vec2(W.x * 0.35, W.y * 22.0) + mark);
    shine = 0.50; coat = mix(alb * 1.6 + 0.08, vec3(0.9, 0.95, 1.0), 0.22) * mix(1.0, 0.70 + 0.55 * g1, k);
    alb *= 0.52;
    bump = g1 * 0.06;
    sharp = 0.45; tight = 60.0; soft = 0.18;
#elif STUFF == 18 // glass of the sea
    float g1 = cloud(W * 1.2 + mark);
    alb = mix(alb, vec3(0.86, 0.98, 0.97), (0.10 + 0.32 * thin) * (1.0 - 0.66 * K.w));
    own = alb * (0.10 + 0.16 * (1.0 - thin)) * (0.8 + 0.5 * g1 * k) * (1.0 - 0.5 * K.w);
    bump = g1 * 0.10;
    sharp = 0.38; tight = 46.0; soft = 0.16; shine = 0.10;
#elif STUFF == 19 // glass of the northern lights
    float f = W.x * 0.07 + cloud(W * vec2(0.30, 0.5) + mark) * 0.9;
    vec3 film = 0.5 + 0.5 * cos(6.283 * (f + vec3(0.10, 0.45, 0.62)));
    own = mix(alb, film * vec3(0.5, 1.0, 0.9), 0.40) * (0.20 + 0.28 * (1.0 - thin));
    alb *= 0.72;
    sharp = 0.95; tight = 260.0; soft = 0.10; shine = 0.26; coat = film * 0.6 + 0.6;
#elif STUFF == 20 // enamel (the plain style)
    sharp = 0.50; tight = 170.0; soft = 0.09; shine = 0.13; coat = vec3(1.0, 0.96, 0.88);
#elif STUFF == 21 // leather: a fine grain and a row of pale stitches along each edge
    vec2 c = cells(W * 3.1 + mark);
    float pore = smoothstep(0.0, 0.22, c.x), g1 = cloud(W * 0.9 + mark);
    alb *= mix(1.0, 0.74 + 0.18 * pore + 0.20 * g1, k);
    float av = abs(W.y), x = W.x * 1.25;
    float dash = smoothstep(0.30, 0.22, abs(fract(x + av * 0.0) - 0.5)) * smoothstep(0.115, 0.045, abs(av - 0.50));
    float seam = smoothstep(0.17, 0.02, abs(av - 0.50));
    alb = mix(alb, alb * 0.55, seam * 0.75 * k);
    alb = mix(alb, vec3(0.90, 0.74, 0.48), dash * k);
    bump = pore * 0.07 - seam * 0.35 + dash * 0.55;
    sharp = 0.20; tight = 46.0; soft = 0.14;
#elif STUFF == 22 // chalk: dusty, full of little holes, no shine at all
    float g1 = cloud(W * 1.6 + mark), g2 = noise(W * 11.0 + mark), g3 = noise(vec2(W.x * 1.5, W.y * 9.0) + mark);
    float hole = smoothstep(0.62, 0.86, g2) * (0.5 + g3);
    alb = mix(alb, vec3(0.93), (0.10 + 0.16 * g1) * k);
    alb *= mix(1.0, 0.78 + 0.30 * g3 - 0.34 * hole, k);
    n = normalize(vec3(n.xy * 0.55, n.z));
    bump = g2 * 0.12;
    own = alb * 0.10;
    sharp = 0.0; tight = 8.0; soft = 0.02;
#elif STUFF == 23 // embroidery: satin stitches laid aslant, each with its own gleam
    float d = (W.x * 1.0 + abs(W.y) * 0.75) * 2.3;
    float id = floor(d), f = fract(d);
    float ridge = sin(f * 3.14159);
    float fine = noise(vec2(W.x * 3.0 - W.y * 2.0, (W.x + W.y) * 14.0) + mark);
    alb *= mix(1.0, 0.62 + 0.50 * ridge + 0.18 * (hash(vec2(id, mark)) - 0.3) + 0.10 * fine, k);
    bump = ridge * 0.45;
    sharp = 0.28; tight = 36.0; soft = 0.20;
    own = alb * pow(ridge, 6.0) * 0.10 * k;
#elif STUFF == 24 // ink of a brush: flat and full, darker where it pooled, dry strokes along the way
    float g1 = cloud(W * 0.8 + mark), bristle = noise(vec2(W.x * 0.55, W.y * 8.0) + mark);
    n = normalize(vec3(n.xy * 0.22, 1.0));
    alb *= mix(1.0, 0.82 + 0.34 * g1, k);
    float dry = smoothstep(0.66, 0.92, bristle) * smoothstep(0.35, 0.95, abs(W.y));
    alb = mix(alb, vec3(0.86, 0.80, 0.68), dry * 0.65 * k);
    alb = mix(alb, alb * 0.45, smoothstep(0.55, 1.0, thin * 2.2) * 0.7);
    own = alb * 0.16;
    sharp = 0.22; tight = 130.0; soft = 0.0;
#elif STUFF == 25 // a band of night sky: deep at its edge, light in its middle, small stars in it
    float core = smoothstep(0.70, 0.0, thin);
    vec2 p = W * 2.1 + mark, i = floor(p), f = fract(p) - 0.5;
    f += (vec2(hash(i), hash(i + 5.0)) - 0.5) * 0.6;
    float star = smoothstep(0.17, 0.0, length(f)) * step(0.45, hash(i + 2.0));
    float ray = smoothstep(0.035, 0.0, min(abs(f.x), abs(f.y))) * smoothstep(0.42, 0.0, length(f)) * step(0.80, hash(i + 2.0));
    own = alb * (0.16 + 0.42 * core) + vec3(1.0, 0.97, 0.90) * (star + ray) * 1.1 * k;
    alb *= 0.34;
    sharp = 0.7; tight = 220.0; soft = 0.08; shine = 0.18; coat = alb * 2.0 + 0.3;
#elif STUFF == 26 // veined stone set in gold
    float f = cloud(W * vec2(0.42, 0.62) + mark) * 3.4 + W.x * 0.18 + W.y * 0.27;
    float vein = pow(1.0 - abs(sin(f * 3.14)), 9.0), white = pow(1.0 - abs(sin(f * 3.14 * 0.57 + 1.9)), 6.0);
    alb = mix(alb, vec3(0.92, 0.90, 0.86), white * 0.18 * k);
    alb = mix(alb, vec3(1.0, 0.70, 0.22), vein * 0.60 * k);
    float rimg = mat.y > 2.5 ? 0.0 : smoothstep(0.62, 0.70, t);
    alb = mix(alb, vec3(0.62, 0.38, 0.08), rimg);
    own = vec3(0.55, 0.36, 0.07) * rimg * (0.25 + 0.75 * max(dot(n, L), 0.0));
    sharp = 0.85; tight = 150.0; soft = 0.12; shine = 0.20 + 0.45 * rimg; coat = mix(vec3(1.0), vec3(1.25, 0.95, 0.45), rimg);
#else // clay, worked by hand
    float g1 = cloud(W * 0.75 + mark), g2 = noise(W * 5.0 + mark);
    alb *= mix(1.0, 0.95 + 0.09 * g1, k);
    bump = g1 * 0.16 + g2 * 0.012;
    sharp = 0.36;
#endif
  }
  if (bump != 0.0) { // (the relief leans the surface: its slope from one pixel to the next)
    vec2 sl = vec2(dFdx(bump), -dFdy(bump)) * R * 0.85 * k;
    n = normalize(vec3(n.xy - clamp(sl, -0.75, 0.75), n.z));
  }
  float dif = clamp((dot(n, L) + 0.30) / 1.30, 0.0, 1.0);
  float sky = 0.5 - 0.5 * n.y;
  float ao = tile ? mix(0.74, 1.0, smoothstep(0.0, 0.3, 1.0 - t)) : mix(0.76, 1.0, smoothstep(0.0, 0.42, 1.0 - t));
  vec3 lit = alb * (dif * vec3(0.98, 0.95, 0.90) + sky * vec3(0.36, 0.40, 0.50) + vec3(0.06, 0.055, 0.08)) * ao;
  float nh = max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0);
  lit += vec3(1.0, 0.98, 0.94) * (pow(nh, tight) * sharp + pow(nh, 14.0) * soft) * (tile || STUFF == 0 ? smoothstep(0.02, 0.3, t) : 1.0);
  // clay lets a little light through at its thin edge
  lit += alb * alb * 0.25 * t * t * sky;
  if (shine > 0.0) lit += room(reflect(vec3(0.0, 0.0, -1.0), n)) * coat * shine * (STUFF == 5 || STUFF == 17 ? 1.0 : 0.30 + 0.70 * pow(thin, 1.5) * 2.0) * mix(0.72, 1.0, ao);
  lit += own * (STUFF == 4 || STUFF == 7 ? 1.0 : ao);
  float a = clamp(e + 0.5, 0.0, 1.0) * mat.z;
  o = vec4(pow(clamp(lit, 0.0, 1.0), vec3(0.4545)) * a, a);
}`;

/** 5.0: how much paler the feathers are than their arrow. */
const PALE = 0.46;

type RGBA = [number, number, number, number];
const parsed = new Map<string, RGBA>();

/** '#RRGGBB' or 'rgba(r,g,b,a)' as four numbers from 0 to 1. */
function rgba(css: string): RGBA {
  let c = parsed.get(css);
  if (!c) {
    if (css[0] === '#') {
      const n = parseInt(css.slice(1, 7), 16);
      c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
    } else {
      const v = (css.match(/[\d.]+/g) ?? ['0', '0', '0', '1']).map(Number);
      c = [v[0] / 255, v[1] / 255, v[2] / 255, v[3] ?? 1];
    }
    parsed.set(css, c);
  }
  return c;
}

export class ClayArrows {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  /** The program in use, and those of the other stuffs (null: the compiler is still at work). */
  private prog: WebGLProgram | null = null;
  private readonly progs = new Map<number, WebGLProgram | null>();
  /** Stuffs that the compiler of this phone refuses: they are clay. */
  private readonly bad = new Set<number>();
  private buf: WebGLBuffer | null = null;
  private readonly data = new Float32Array(MAX * FLOATS);
  private last = new Float32Array(0);
  private lastKey = '';
  private n = 0;
  private stopped = false;
  private uV: WebGLUniformLocation | null = null;
  private uP: WebGLUniformLocation | null = null;
  private uD: WebGLUniformLocation | null = null;
  private uR: WebGLUniformLocation | null = null;
  private uE: WebGLUniformLocation | null = null;
  private uK: WebGLUniformLocation | null = null;
  /** 5.0: what the arrows are made of: number of the stuff (stuffs.ts), strength of its marks, light of its own, 1 on a light board. */
  stuff: readonly [number, number, number, number?] = [0, 1, 0];
  /** 3.0: height of the pieces that are added next: 0 = on the board, 0.1 = so high that they look a tenth bigger. */
  lift = 0;
  /** 3.0: pieces from this one on are in flight. */
  private raised = MAX;
  /** Tests and screenshots: pixels can be read back, and the size never adapts. */
  readonly keep: boolean;
  /** Pixels of this canvas for one pixel of the board: less than 1 on a phone that cannot follow. */
  scale = 1;
  /** Called when the 3D view becomes ready, or is lost: the board must be drawn again. */
  onBack: () => void = () => {};
  /** Called when the graphics chip needs too long for a picture. */
  onSlow: () => void = () => {};
  /** The first pictures are timed: a mark in the queue of the chip, and when it was put there. */
  private timer: { mark: WebGLSync; at: number; looks: number } | null = null;
  private timed = 0;
  private slow = 0;
  private born = 0;

  /**
   * 5.0: `guest`: one more view beside the board of the game (a duel). It is not counted by the guard and never turns the
   * light way on for the whole game: if it cannot start, this board alone has flat arrows.
   */
  constructor(canvas: HTMLCanvasElement, keep: boolean, private readonly guest = false) {
    this.canvas = canvas;
    this.keep = keep;
    if (guest) this.born = -1;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      glLost(canvas, true); // 3.0.2
      this.prog = null;
      canvas.style.visibility = 'hidden'; // 3.0.1: a lost canvas is painted white
      this.onBack();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      glLost(canvas, false); // 3.0.2
      this.start();
      this.onBack();
    });
    if (!keep && !guest) {
      if (!this.mayStart()) {
        this.stopped = true;
        goLite();
        return;
      }
      this.scale = boardShare(); // 5.0: what this phone could follow last time
      if (!this.scale) {
        this.stopped = true; // (flat arrows)
        this.scale = 0.5;
        this.fine();
        return;
      }
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) return;
        this.timer = null; // an app in the background is not a slow one
        if (this.gl) this.fine(); // left the normal way: it was not frozen
      });
    }
    this.start();
  }

  /** Counts the starts of the 3D view that never got as far as fine(). After two in a row the next six starts do without it. */
  private mayStart(): boolean {
    try {
      const n = Number(localStorage.getItem(GUARD)) || 0;
      localStorage.setItem(GUARD, String(n >= 8 ? 0 : n + 1));
      return n < 2 || n >= 8;
    } catch {
      return true;
    }
  }

  private fine(): void {
    this.born = -1;
    try {
      localStorage.removeItem(GUARD);
    } catch {
      /* no storage: nothing to forget */
    }
  }

  /** False: draw flat arrows instead. */
  get ready(): boolean {
    return !!this.prog;
  }

  private start(): void {
    if (this.stopped) return;
    this.prog = null;
    this.progs.clear();
    this.bad.clear();
    this.lastKey = '';
    try {
      const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: this.keep, failIfMajorPerformanceCaveat: !this.keep });
      if (!gl) {
        if (this.guest) this.stopped = true;
        if (this.guest) return;
        // An older phone with a chip still shows sharp flat arrows; without any chip, the light way.
        if (!this.keep && !document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })) goLite();
        if (!this.keep) this.fine();
        return;
      }
      if (gl.isContextLost()) return;
      if (!this.keep) {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        if (NO_CHIP.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
          this.gl = gl;
          this.off();
          if (this.guest) return;
          this.fine();
          goLite();
          return;
        }
      }
      this.rig(gl);
      // (the board tells its stuff right after it is made: the first program is the one it needs)
      if (this.keep) this.make(gl);
      else window.setTimeout(() => this.make(gl), 0);
    } catch {
      this.prog = null;
    }
  }

  /** The number of the stuff in use; clay, if the compiler of this phone could not make its program. */
  private get want(): number {
    return this.bad.has(this.stuff[0]) ? 0 : this.stuff[0];
  }

  /** 5.0: the program of the stuff in use. Until it is ready the last one goes on. */
  private make(gl: WebGL2RenderingContext): void {
    const n = this.want;
    if (this.stopped || this.progs.has(n) || gl.isContextLost()) return;
    this.progs.set(n, null);
    const prog = gl.createProgram() as WebGLProgram;
    const parts = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag(n)]] as const).map(([type, src]) => {
      const sh = gl.createShader(type) as WebGLShader;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
      return sh;
    });
    gl.linkProgram(prog);
    // Asking for the result would make the game wait for the compiler: look now and then instead.
    const side = this.keep ? null : gl.getExtension('KHR_parallel_shader_compile');
    const look = () => {
      if (this.stopped || gl.isContextLost() || !this.progs.has(n)) return;
      if (side && !gl.getProgramParameter(prog, side.COMPLETION_STATUS_KHR)) {
        window.setTimeout(look, 30);
        return;
      }
      const ok = gl.getProgramParameter(prog, gl.LINK_STATUS);
      for (const sh of parts) gl.deleteShader(sh);
      if (ok) {
        this.progs.set(n, prog);
        if (!this.prog || n === this.want) this.use(gl, prog);
      } else if (n) {
        this.bad.add(n);
        this.make(gl);
      }
      if (ok && !this.keep) this.onBack();
    };
    if (this.keep) look();
    else window.setTimeout(look, 0);
  }

  /** Draws with this program from now on. */
  private use(gl: WebGL2RenderingContext, prog: WebGLProgram): void {
    gl.useProgram(prog);
    this.uE = gl.getUniformLocation(prog, 'E');
    this.uV = gl.getUniformLocation(prog, 'V');
    this.uP = gl.getUniformLocation(prog, 'P');
    this.uD = gl.getUniformLocation(prog, 'D');
    this.uR = gl.getUniformLocation(prog, 'R');
    this.uK = gl.getUniformLocation(prog, 'K');
    const first = !this.prog;
    this.gl = gl;
    this.prog = prog;
    this.lastKey = '';
    this.timer = null;
    this.timed = this.slow = 0;
    if (first) this.begun();
  }

  private rig(gl: WebGL2RenderingContext): void {
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    this.from(0);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(0);
    gl.blendFunc(gl.ONE, gl.ONE);
  }

  private begun(): void {
    this.canvas.style.visibility = '';
    if (this.keep || this.born !== 0) return;
    // Some seconds of pictures that really came to the screen: the 3D view works on this phone.
    this.born = performance.now();
    let k = 0;
    const tick = () => {
      if (this.born < 0 || this.stopped) return;
      if (++k >= FINE_FRAMES && performance.now() - this.born > FINE_MS) this.fine();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** For good: flat arrows from now on. */
  off(): void {
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      gl.colorMask(true, true, true, true);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.prog = null;
    this.gl = null;
    this.stopped = true;
    this.timer = null;
    this.canvas.width = this.canvas.height = 1; // gives the memory back
  }

  /**
   * How long did the chip work on one of the first pictures? The very first one also prepares the program: it does not
   * count. `looks`: the game itself was free to look several times, so it was the chip that needed so long.
   */
  private look(): void {
    const gl = this.gl;
    const t = this.timer;
    if (!t || !gl || !this.prog || gl.isContextLost()) return;
    const ms = performance.now() - t.at;
    if (settling()) { // 3.0.1: right after an ad the chip has other things to do
      gl.deleteSync(t.mark);
      this.timer = null;
      return;
    }
    const done = gl.getSyncParameter(t.mark, gl.SYNC_STATUS) === gl.SIGNALED;
    if (!done && ms < 1500) {
      t.looks++;
      window.setTimeout(() => this.look(), 20);
      return;
    }
    gl.deleteSync(t.mark);
    this.timer = null;
    if (this.timed++ === 0) return;
    if (ms > SLOW_MS && t.looks >= 6) {
      if (++this.slow >= 2 || ms > SLOW_MS * 3) {
        this.slow = this.timed = 0;
        this.onSlow();
      }
    } else if (this.slow > 0) this.slow--;
  }

  /** The next flush() draws, even if nothing changed: a phone may drop the picture of an app that was in the background. */
  again(): void {
    this.lastKey = '';
  }

  begin(): void {
    this.n = 0;
    this.cold.length = 0;
    this.lift = 0;
    this.raised = MAX;
  }

  /** 3.0: the pieces that follow are in flight above all the others. */
  raise(): void {
    this.raised = this.n;
  }

  /** The next drawing starts at piece `k`. */
  private from(k: number): void {
    const gl = this.gl ?? (this.canvas.getContext('webgl2') as WebGL2RenderingContext);
    for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FLOATS * 4, k * FLOATS * 4 + i * 16);
  }

  /** Adds a piece, in device pixels. `head`: from the middle of its base to its tip, `r` is half its width. */
  piece(ax: number, ay: number, bx: number, by: number, r: number, head: boolean, color: string, alpha: number, glow: number, glowColor: string): void {
    if (this.n >= MAX) return;
    const d = this.data;
    const i = this.n++ * FLOATS;
    const c = rgba(color);
    const g = glow > 0 ? rgba(glowColor) : c;
    d[i] = ax;
    d[i + 1] = ay;
    d[i + 2] = bx;
    d[i + 3] = by;
    d[i + 4] = r;
    d[i + 5] = head ? 1 : 0;
    d[i + 6] = alpha;
    d[i + 7] = 0;
    d[i + 8] = c[0];
    d[i + 9] = c[1];
    d[i + 10] = c[2];
    d[i + 11] = this.lift;
    d[i + 12] = g[0];
    d[i + 13] = g[1];
    d[i + 14] = g[2];
    d[i + 15] = glow;
  }

  /** Pieces of ice: drawn over the arrows (but under those in flight). */
  private readonly cold: number[] = [];
  /** 1: the plain style (quieter ice). */
  plain = 0;

  /** A straight run of a block of ice, in device pixels. `cracks`: x, y, length of one and of another; `glint`: where the light is. */
  ice(ax: number, ay: number, bx: number, by: number, r: number, alpha: number, cracks: readonly number[], glint: number): void {
    const k = this.cold.length / FLOATS;
    this.cold.push(ax, ay, bx, by, r, 4, alpha, k * 0.000004, cracks[0] ?? 0, cracks[1] ?? 0, cracks[2] ?? 0, 0, cracks[3] ?? 0, cracks[4] ?? 0, cracks[5] ?? 0, glint);
  }

  /** 5.0: the feathers at the tail of an arrow: the end of its shaft, the way it points (length 1), half their width, in device pixels. */
  feathers(x: number, y: number, ux: number, uy: number, w: number, color: string, alpha: number, glow: number, glowColor: string): void {
    if (this.n >= MAX) return;
    const i = this.n * FLOATS;
    this.piece(x - ux * w * 1.25, y - uy * w * 1.25, x + ux * w * 1.05, y + uy * w * 1.05, w, false, color, alpha, glow, glowColor);
    const d = this.data;
    d[i + 5] = 3;
    for (let k = 8; k < 11; k++) d[i + k] += (1 - d[i + k]) * PALE;
  }

  /** Adds a cushion (a painted tile of a picture): its middle, half its side, the radius of its corners, all in device pixels. `white`: 0 to 1. */
  cushion(x: number, y: number, half: number, round: number, color: string, white: number, alpha: number): void {
    if (this.n >= MAX) return;
    const d = this.data;
    const i = this.n++ * FLOATS;
    const c = rgba(color);
    d[i] = d[i + 2] = x;
    d[i + 1] = d[i + 3] = y;
    d[i + 4] = half;
    d[i + 5] = 2;
    d[i + 6] = alpha;
    d[i + 7] = round;
    for (let k = 0; k < 3; k++) {
      d[i + 8 + k] = c[k] + (1 - c[k]) * white;
      d[i + 12 + k] = 0;
    }
    d[i + 11] = 0;
    d[i + 15] = 0;
  }

  /**
   * Draws every piece added since begin(). `cs`: size of a cell, `r`: radius of a tube, (ox, oy): shift of the whole board,
   * (ex, ey): where the eye is above the board.
   */
  flush(cs: number, r: number, drop: string, ox: number, oy: number, ex = 0, ey = 0): void {
    const gl = this.gl;
    if (!gl || !this.prog || gl.isContextLost()) return;
    if (!this.progs.has(this.want)) this.make(gl);
    const mine = this.progs.get(this.want);
    if (mine && mine !== this.prog) this.use(gl, mine);
    const w = this.canvas.width;
    const h = this.canvas.height;
    const frozen = Math.min(this.cold.length / FLOATS, MAX - this.n);
    for (let i = 0; i < frozen * FLOATS; i++) this.data[this.n * FLOATS + i] = this.cold[i];
    const len = (this.n + frozen) * FLOATS;
    const key = `${w},${h},${cs},${r},${drop},${ox},${oy},${this.n},${this.raised},${ex},${ey},${this.stuff},${frozen},${this.plain}`;
    if (key === this.lastKey) {
      let same = true;
      for (let i = 0; i < len; i++) {
        if (this.data[i] !== this.last[i]) {
          same = false;
          break;
        }
      }
      if (same) return;
    }
    this.lastKey = key;
    this.last = this.data.slice(0, len);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.last);
    gl.uniform4f(this.uV, 2 / w, 2 / h, ox, oy);
    gl.uniform1f(this.uR, r);
    gl.uniform4f(this.uE, ex, ey, cs * 2.6, cs * 4.6);
    gl.uniform4f(this.uK, 0, this.stuff[1], this.stuff[2], this.stuff[3] ?? 0);
    const c = rgba(drop);
    const low = Math.min(this.n, this.raised);
    let count = low;
    const pass = (kind: number, spread: number, sx: number, sy: number) => {
      gl.uniform4f(this.uP, kind, spread, sx, sy);
      if (count) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    };
    /** The arrows themselves: first the depth of every pixel, then its colour. */
    const solid = () => {
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.depthMask(true);
      gl.depthFunc(gl.GREATER);
      pass(2, 0, 0, 0);
      paint();
      pass(3, 0, 0, 0);
    };
    const paint = () => {
      gl.colorMask(true, true, true, true);
      gl.depthMask(false);
      gl.depthFunc(gl.GEQUAL);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    this.from(0);
    // Shadows: a wide one away from the lamp, a tight one all round. Then the glows.
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.uniform4f(this.uD, c[0], c[1], c[2], c[3]);
    pass(0, cs * 0.3, cs * 0.075, cs * 0.17);
    gl.uniform4f(this.uD, c[0], c[1], c[2], c[3] * 0.8);
    pass(0, cs * 0.1, cs * 0.01, cs * 0.03);
    pass(1, cs * 0.42, 0, 0);
    solid();
    if (frozen) {
      this.from(this.n);
      count = frozen;
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.depthFunc(gl.GREATER);
      pass(6, this.plain, 0, 0);
      paint();
      pass(7, this.plain, 0, 0);
    }
    if (this.n > low) {
      // 3.0: the arrows in flight: their shadow on everything below (the strongest piece wins here too), then themselves.
      this.from(low);
      count = this.n - low;
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.depthFunc(gl.GREATER);
      gl.uniform4f(this.uD, c[0], c[1], c[2], Math.min(1, c[3] * 1.25));
      pass(4, cs * 0.16, cs * 0.05, cs * 0.12);
      paint();
      pass(5, cs * 0.16, cs * 0.05, cs * 0.12);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      solid();
    }
    gl.blendFunc(gl.ONE, gl.ONE);
    if (!this.keep && !this.timer && this.timed < 12) {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (mark) {
        this.timer = { mark, at: performance.now(), looks: 0 };
        window.setTimeout(() => this.look(), 20);
      }
    }
  }
}
