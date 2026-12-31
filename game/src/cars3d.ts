// 5.0: racing cars on the graphics chip: paint with flakes of metal under a clear coat, carbon, polished and brushed metal, matt tyres,
// glass, lamps. What shines mirrors the real surroundings (car-light.ts) and the ground close below, with the shade of the car on it; every
// point knows how open it is and to which side, so gaps and hollows are dark. Wheels, the steering wheel and the driver's gloves are models
// of their own. Files: assets/cars/<name>.bin (tools/lands/cars.py).

import { flakes, plainAround } from './car-light';
import type { Around } from './car-light';
import { places, program } from './toy3d';
import type { V3 } from './toy3d';

type Uniforms = Record<string, WebGLUniformLocation | null>;

/** Bytes per point: place and stuff (4 x 16), direction (2 x 16), colour and openness (4 x 8), the open side, its own shade, 1 = moves with its wheel (4 x 8). */
const POINT = 20;
/** What a point is made of (tools/lands/carkit.py has the same list). */
const [, PAINT, LAMP, GLASS, CHROME, WEAVE, TYRE, HIDE, BRUSH, DISC, CLOTH] = ['0.0', '1.0', '2.0', '3.0', '4.0', '5.0', '6.0', '7.0', '8.0', '9.0', '10.0'];

const UNOCT = `
vec3 unoct(vec2 e) {
  vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  return normalize(v);
}`;
/** The soft light from all sides on something that looks along n. */
export const SOFT = `
uniform vec3 uSoft[9];
vec3 soft(vec3 n) {
  return max(uSoft[0] + uSoft[1] * n.y + uSoft[2] * n.z + uSoft[3] * n.x + uSoft[4] * (n.x * n.y) + uSoft[5] * (n.y * n.z) + uSoft[6] * (3.0 * n.z * n.z - 1.0) + uSoft[7] * (n.x * n.z) + uSoft[8] * (n.x * n.x - n.y * n.y), 0.0);
}`;

/** Moves a point of the model: arms follow their wheel, a tyre gets flat where it stands. */
const MOVE = `
uniform vec4 uDrop;                // how much higher each wheel is than at rest (front left, front right, back left, back right)
uniform vec4 uFlat;                // a tyre: where the ground is (y, z), how flat it is there
vec3 moved(vec3 q, float with_) {
  if (with_ > 0.5) q.y += clamp((abs(q.x) - 0.20) / 0.40, 0.0, 1.0) * (q.z > 0.0 ? (q.x > 0.0 ? uDrop.x : uDrop.y) : (q.x > 0.0 ? uDrop.z : uDrop.w));
  if (uFlat.z > 0.0) {
    float h = dot(q.yz, uFlat.xy), r = length(q.yz);
    q.x *= 1.0 + 2.2 * uFlat.z * smoothstep(0.45, 1.0, h) * smoothstep(0.60, 0.80, r);
    q.yz -= uFlat.xy * max(h - (1.0 - uFlat.z), 0.0);
  }
  return q;
}`;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;   // place; what it is made of
layout(location=1) in vec2 aNrm;
layout(location=2) in vec4 aCol;   // root of the colour; how much of the world it sees
layout(location=3) in vec4 aExt;   // the open side (2), its own shade, 1 = moves with its wheel
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uDepth;
uniform vec4 uLo;                  // lowest corner, size
uniform vec4 uM[3];                // its place in the world, row by row
uniform vec3 uInv;                 // 1 / size x size, for directions
uniform mat4 uSunView;
uniform vec4 uWho;                 // the driver as a ball in the car: middle, radius (0: nobody)
uniform vec4 uArch;                // a wheel: how much light its place in the car leaves to it: w + xyz . direction
out highp vec3 vP;
out vec3 vN;
out vec3 vN0;                      // direction in the model
out vec4 vC;
out highp vec4 vL;                 // place in the model, stuff
out vec4 vB;                       // its open side; its own shade
out vec3 vE;                       // soft light that gets there
out highp vec3 vS;
${UNOCT}
${SOFT}
${MOVE}
vec3 out_(vec3 n) { return normalize(vec3(dot(uM[0].xyz, n), dot(uM[1].xyz, n), dot(uM[2].xyz, n))); }
void main() {
  vec4 q = vec4(moved(uLo.xyz + aPos.xyz * uLo.w, aExt.w), 1.0);
  vec3 p = vec3(dot(uM[0], q), dot(uM[1], q), dot(uM[2], q)), n0 = unoct(aNrm), b0 = unoct(aExt.xy * 2.0 - 1.0);
  vN0 = n0;
  vN = out_(n0 * uInv);
  vP = p;
  vC = aCol;
  vC.a *= clamp(uArch.w + dot(uArch.xyz, vN), 0.04, 1.0);
  if (uWho.w > 0.0) {
    vec3 d = uWho.xyz - q.xyz;
    float l = dot(d, d), r = uWho.w * uWho.w;
    vC.a *= 1.0 - 0.85 * min(1.0, r / l) * smoothstep(-0.25, 0.9, dot(n0, d) / sqrt(l));
  }
  vL = vec4(q.xyz, aPos.w * 257.0);
  vB = vec4(out_(b0 * uInv), aExt.z);
  vE = soft(normalize(vN + vB.xyz * (1.0 - 0.6 * aCol.a))) * vC.a;
  vS = (uSunView * vec4(p + vN * 0.03, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = uView * vec4(p, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  if (gl_Position.w > uDepth.x) gl_Position.z = gl_Position.w - uDepth.y;
}`;

/** What stands around, as something that shines sees it. */
export const AROUND = `
uniform samplerCube uAround;
uniform vec4 uCube;                // how its colours are written, its most blurred picture, how near the walls are, 1 = from near
vec3 env(vec3 p, vec3 d, float l) {
  vec3 c = textureLod(uAround, d + (p + vec3(0.0, 0.52, 0.0)) * uCube.z, l).rgb;
  return uCube.x > 0.0 ? c * c * uCube.x : c;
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
precision highp samplerCube;
in highp vec3 vP;
in vec3 vN;
in vec3 vN0;
in vec4 vC;
in highp vec4 vL;
in vec4 vB;
in vec3 vE;
in highp vec3 vS;
uniform vec3 uEye;
uniform vec4 uM[3];
uniform vec3 uInv;
uniform vec4 uWho;
uniform vec3 uWhoC;       // his colour in the light
uniform vec3 uSunTo;
uniform vec3 uSunC;
uniform vec3 uFloorC;     // the ground as a mirror sees it
uniform vec3 uTint;       // colour of the gloves
uniform vec4 uLit;        // how much sun gets here, how much sky; lamps, brake lamps
uniform vec4 uSpin;       // a wheel: how much its spokes run together (their mean colour); a: 0 to 1, below 0: no wheel
uniform vec4 uGhost;
uniform float uGone;      // colour and strength of a glow over all of it (a shield, a push)
uniform float uFaint;
uniform vec4 uFootAt;     // the light under the car: corner (x, z), 1 / its sides
uniform sampler2D uFoot;
uniform sampler2D uGrain;
uniform sampler2D uFlake;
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
vec3 axis(int k) { return normalize(vec3(uM[0][k], uM[1][k], uM[2][k])); }
vec3 V, N, own;          // to the eye; out of the thing; its own colour, where it mirrors itself
/** What is seen along R: the surroundings, close below the ground with the shade of the car, the driver; and the car itself where the way is not open. */
vec3 mirror(vec3 R, float l, float wide) {
  vec3 c = env(vP, R, l);
  if (uSpin.a < 0.0) {
    vec3 r = normalize(vec3(uM[0].x * R.x + uM[1].x * R.y + uM[2].x * R.z, uM[0].y * R.x + uM[1].y * R.y + uM[2].y * R.z, uM[0].z * R.x + uM[1].z * R.y + uM[2].z * R.z) * uInv);
    if (r.y < 0.0) {
      float t = (vL.y + 1.0) / max(-r.y, 0.03);
      c = mix(c, uFloorC * textureLod(uFoot, (vL.xz + r.xz * t - uFootAt.xy) * uFootAt.zw, l * 0.5).r, exp(-0.45 * t) * smoothstep(0.0, -0.05 - 0.07 * l, r.y));
    }
    if (uWho.w > 0.0) {
      vec3 d = uWho.xyz - vL.xyz;
      float b = dot(d, r), h = uWho.w * uWho.w;
      if (b > 0.0) c = mix(c, uWhoC, 0.9 * smoothstep(h * (1.05 + 0.2 * l), h * (0.75 - 0.1 * l), dot(d, d) - b * b));
    }
  } else c *= mix(0.32, 1.0, smoothstep(-0.6, 0.1, R.y));
  float a = sqrt(max(0.0, 1.0 - vC.a));
  return mix(own, c, smoothstep(a - 2.0 * wide, a, dot(R, vB.xyz)));
}
/** Metal that was polished along lines: the picture in it is drawn out across them (S). */
vec3 streaks(vec3 S, float w, float l) {
  if (uCube.w < 0.5) return mirror(reflect(-V, N), l + 1.0, 0.2);
  return 0.36 * mirror(reflect(-V, N), l, 0.2) + 0.32 * (mirror(reflect(-V, normalize(N + S * w)), l + 0.5, 0.3) + mirror(reflect(-V, normalize(N - S * w)), l + 0.5, 0.3));
}
void main() {
  if (uGone > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uGone) discard;
  V = normalize(uEye - vP);
  N = normalize(vN);
  if (dot(N, V) < 0.0) N = normalize(N - 1.02 * dot(N, V) * V); // (smooth directions at the rim)
  bool fine = uCube.w > 0.5;
  float stuff = floor(vL.w + 0.5), open_ = vC.a;
  vec3 alb = vC.rgb * vC.rgb;
  float r = length(vL.yz);
  vec3 radial = vec3(0.0);
  if (uSpin.a >= 0.0) {
    vec2 q = vL.yz / max(r, 1e-3);
    radial = normalize(vec3(dot(uM[0].yz, q), dot(uM[1].yz, q), dot(uM[2].yz, q)));
    if (uSpin.a > 0.0 && abs(vL.x) > 0.02) { // the spokes run together
      float k = uSpin.a * smoothstep(0.66, 0.58, r) * smoothstep(0.10, 0.20, r);
      alb = mix(alb, uSpin.rgb * (0.55 + 0.9 * texture(uGrain, vec2(r * 1.7, 0.37)).w), k);
      vec3 ax = axis(0);
      N = normalize(mix(N, dot(ax, V) > 0.0 ? ax : -ax, k));
      open_ = mix(open_, 0.7, k);
      if (k > 0.5) stuff = ${DISC};
    }
  }
  vec3 R = reflect(-V, N), H = normalize(V + uSunTo);
  float nv = max(dot(N, V), 0.0), f = 1.0 - nv, s = max(dot(R, uSunTo), 0.0), nl = max(dot(N, uSunTo), 0.0), nh = max(dot(N, H), 0.0);
  float edge = f * f;
  f = edge * edge * f;
  float lit = sunny() * uLit.x * smoothstep(0.0, 0.30, open_), sky = uLit.y;
  vec3 E = uSunC * nl * lit + vE * sky, c;
  float a = 1.0;
  own = alb * vE * sky * 0.45;
  if (stuff == ${LAMP}) {
    float red = step(alb.g * 2.2, alb.r), p = mix(uLit.z, uLit.w, red);
    c = alb * p * (0.45 + 0.75 * nv) + mix(vec3(1.0, 0.96, 0.86), alb, 0.4 + 0.5 * red) * p * 0.8 * pow(nv, 9.0);
    c += env(vP, R, 1.0) * (0.03 + 0.5 * f);
  } else if (stuff == ${PAINT}) {
    // colour that gets fuller where one looks along it; a soft shine of metal in it; flakes; the lacquer over all of that
    float most = max(alb.r, max(alb.g, alb.b));
    vec3 col = mix(alb, alb * alb / max(most, 0.04), 0.45 * edge + 0.10) * (0.92 + 0.16 * vB.w);
    vec3 under = col * E * 0.84 + col * mirror(R, 3.3, 0.35) * 0.30 * sky + col * uSunC * lit * (0.42 * pow(nh, 18.0) + 0.5 * pow(nh, 70.0));
    if (fine) {
      vec3 t = abs(vN0);
      vec4 k = texture(uFlake, (t.x > t.y && t.x > t.z ? vL.zy : t.y > t.z ? vL.xz : vL.xy) * 1.35);
      vec3 M = normalize(N + (k.xyz - 0.5) * 0.85);
      float on = smoothstep(0.62, 0.95, k.w) * (1.0 - 0.8 * min(alb.r, min(alb.g, alb.b)));
      under += (col * 0.60 + most * 0.05) * on * (0.55 * env(vP, reflect(-V, M), 1.6) * open_ * sky + 1.7 * uSunC * lit * pow(max(dot(M, H), 0.0), 140.0));
    }
    float F = 0.042 + 0.80 * f;
    vec3 m = mirror(R, 0.30, 0.12) * sky + uSunC * lit * (17.0 * pow(s, 1500.0) + 1.3 * pow(s, 170.0));
    c = under * (1.0 - F) * (1.0 - F) + m * F;
  } else if (stuff == ${WEAVE}) {
    // threads of carbon, over two and under two, each shines along its own way; lacquer
    vec3 t = abs(vN0);
    bool x = t.x > t.y && t.x > t.z, y = t.y >= t.z;
    vec2 g = (x ? vL.zy : y ? vL.xz : vL.xy) * 110.0, w = fwidth(g);
    float sharp = clamp(1.5 - 1.8 * max(w.x, w.y), 0.0, 1.0), over = step(mod(floor(g.x) + floor(g.y), 4.0), 1.5);
    vec2 e = fract(g) - 0.5;
    vec3 A = axis(x ? 2 : 0), B = axis(!x && y ? 2 : 1), T = over > 0.5 ? B : A, S = over > 0.5 ? A : B;
    float q = over > 0.5 ? e.x : e.y;
    vec3 M = normalize(N + S * q * 0.7 * sharp);
    float along = dot(T, normalize(V + normalize(vB.xyz + 0.6 * uSunTo)));
    float shine = pow(max(0.0, 1.0 - along * along), 14.0);
    vec3 thread = vec3(0.013, 0.014, 0.017) + vec3(0.070, 0.074, 0.084) * shine * (1.0 - 1.7 * q * q);
    c = mix(vec3(0.022, 0.024, 0.029), thread, sharp) * (E * 1.6 + mirror(reflect(-V, M), 3.0, 0.3) * 1.2);
    float F = 0.045 + 0.78 * f;
    c = c * (1.0 - F) + (mirror(R, 0.25, 0.12) * sky + uSunC * lit * (14.0 * pow(s, 1200.0) + 0.9 * pow(s, 120.0))) * F;
  } else if (stuff == ${CHROME} || stuff == ${BRUSH} || stuff == ${DISC}) {
    vec3 m;
    // (gold is softer than chrome: like silk)
    float most = max(alb.r, max(alb.g, alb.b)), hue = 1.0 - min(alb.r, min(alb.g, alb.b)) / max(most, 0.02);
    if (stuff == ${CHROME}) m = mirror(R, 0.55 + 1.25 * hue, 0.16) + uSunC * lit * (6.0 * pow(s, 460.0) + 0.6 * pow(s, 44.0));
    else {
      vec3 S = stuff == ${DISC} ? radial : abs(vN0.z) < 0.7 ? normalize(cross(axis(2), N) + 1e-4) : axis(1);
      float h = dot(S, H), scratch = stuff == ${DISC} ? texture(uGrain, vec2(r * 9.0, 0.21)).x : texture(uGrain, vec2(dot(vL.xyz, vec3(0.8, 0.9, 0.7)) * 0.4, (abs(vN0.z) < 0.7 ? vL.x + vL.y : vL.y) * 9.0)).x;
      m = streaks(S, 0.34, 2.0) * (0.72 + 0.56 * scratch) + uSunC * lit * 1.3 * pow(max(0.0, nh * nh + h * h * 0.93), 40.0);
    }
    // gold keeps its colour under a blue sky: it mirrors how bright the sky is, not how blue
    m = mix(m, dot(m, vec3(0.32, 0.50, 0.18)) * vec3(1.26, 1.14, 0.98), 0.80 * hue);
    c = mix(alb, vec3(1.0), 0.55 * f) * m * sky * (0.90 + 0.25 * hue) + alb * E * (0.10 + 0.22 * hue);
  } else if (stuff == ${GLASS}) {
    float F = 0.05 + 0.80 * f, k = pow(s, 1100.0) * lit;
    c = env(vP, R, 0.0) * F * sky + uSunC * k * 9.0 + alb * vE * 0.12;
    a = clamp(0.10 + 0.70 * f + 0.6 * k, 0.0, 0.92);
  } else if (stuff == ${TYRE}) {
    // matt rubber: ribs on its flank, grains, dust that sits deep and low
    vec2 at = vec2(atan(vL.z, vL.y) * 0.9549, vL.x);
    vec4 g = texture(uGrain, at * vec2(1.0, 0.8) + r), g2 = texture(uGrain, at * vec2(5.0, 3.1) + r * 4.0);
    float flank = smoothstep(0.45, 0.75, abs(vN0.x)), still = 1.0 - max(uSpin.a, 0.0);
    if (fine) {
      float w = fwidth(r) * 260.0;
      N = normalize(N + radial * cos(r * 260.0) * 0.16 * flank * clamp(1.4 - 0.7 * w, 0.0, 1.0) * smoothstep(0.90, 0.88, r) + (g2.xyz - 0.5) * 0.22 * still);
      R = reflect(-V, N);
      nv = max(dot(N, V), 0.0);
    }
    float dust = clamp((0.60 - open_) * 1.1 + 0.30 * (g.w * 0.5 + g2.y * 0.5) + 0.10 * smoothstep(0.93, 1.0, r) * g2.x, 0.0, 0.6) * mix(0.42, 0.22, flank);
    alb = mix(alb * (0.86 + 0.28 * g2.w), vec3(0.150, 0.132, 0.112), dust);
    c = alb * (uSunC * lit * (0.15 + 0.85 * max(dot(N, uSunTo), 0.0)) * nl + vE * sky) + alb * vE * edge * 0.7;
    c += mirror(R, 4.0, 0.5) * (0.012 + 0.11 * f) * sky + uSunC * lit * 0.035 * pow(nh, 9.0);
  } else {                   // plastic, leather, cloth
    float rough = 3.6, sheen = 0.020, fuzz = 0.0;
    if (stuff == ${HIDE} || stuff == ${CLOTH}) {
      if (stuff == ${CLOTH}) alb *= uTint;
      vec3 t = abs(vN0);
      if (fine) N = normalize(N + (texture(uGrain, (t.x > t.y && t.x > t.z ? vL.zy : t.y > t.z ? vL.xz : vL.xy) * 3.7).xyz - 0.5) * 0.34);
      R = reflect(-V, N);
      fuzz = stuff == ${CLOTH} ? 0.65 : 0.25;
      sheen = stuff == ${CLOTH} ? 0.014 : 0.034;
      rough = 3.1;
    }
    c = alb * E + alb * vE * sky * edge * fuzz;
    c += mirror(R, rough, 0.4) * (sheen + 0.20 * f) * sky + uSunC * lit * (0.06 + sheen) * pow(nh, 16.0);
  }
  c += uGhost.rgb * uGhost.a * (0.10 + 0.95 * f + 0.25 * edge);
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  a *= uFaint;
  o = vec4((c + k / 255.0) * a, a);
}`;

/** Only the distance, for the picture that the sun has. */
const CAST = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
layout(location=3) in vec4 aExt;
uniform mat4 uView;
uniform vec4 uLo;
uniform vec4 uM[3];
${MOVE}
void main() {
  vec4 q = vec4(moved(uLo.xyz + aPos.xyz * uLo.w, aExt.w), 1.0);
  gl_Position = uView * vec4(dot(uM[0], q), dot(uM[1], q), dot(uM[2], q), 1.0);
}`;
const NOTHING = `#version 300 es
precision mediump float;
void main() {}`;

/** The shade under a car on the road: a strip along it, a little over the ground. */
const UNDER_VERT = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec4 uRect;       // corner (x, z), its sides, in units of the car
uniform vec4 uHow;        // size of the car, strength, how blurred, how high it is over the ground
uniform vec3 uAt;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uAhead;
out vec2 vU;
out float vFar;
void main() {
  vU = vec2(gl_VertexID % 2, float(gl_VertexID / 2) / 6.0);
  vec2 q = (uRect.xy + vU * uRect.zw) * uHow.x;
  vec3 p = uAt - uRight * q.x + uAhead * q.y + uUp * (0.012 - uHow.w);
  gl_Position = uView * vec4(p, 1.0);
  vFar = gl_Position.w;
  gl_Position.xy += uShift * gl_Position.w;
  gl_Position.z -= 0.0016 * gl_Position.w;
}`;
const UNDER_FRAG = `#version 300 es
precision mediump float;
in vec2 vU;
in float vFar;
uniform sampler2D uFoot;
uniform highp vec4 uHow;
out vec4 o;
void main() {
  float a = 1.0 - textureLod(uFoot, vU, uHow.z).r;
  a = a * (0.55 + 0.45 * a) * uHow.y * smoothstep(58.0, 26.0, vFar);
  o = vec4(vec3(1.0 - a) + vec3(0.0, 0.010, 0.022) * a, 1.0);
}`;

export interface WheelInfo {
  model: string;
  x: number;
  y: number;
  z: number;
  r: number;
  w: number;
  steer: boolean;
  /** The share of the light that the car leaves for the one on the left: a, and how much more for each direction. */
  arch: number[];
}

export interface Size {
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
  /** The steering wheel: its middle, how far it is tilted (degrees), its radius. */
  helm: { at: V3; tilt: number; r: number; sizes: Size[] } | null;
  /** The light that is left on the ground under it: corner (x, z), 1 / its sides. */
  foot: { tex: WebGLTexture; at: number[] } | null;
}

interface Part {
  v: number;
  t: number;
  glass: number;
  lo: number[];
  size: number;
  /** A shorter list of triangles over the same points. */
  few?: number;
  /** It belongs to the steering wheel. */
  helm?: number;
}

export interface Raw {
  name: string;
  parts: Part[];
  seat?: [number, number];
  wheels?: [string, ...number[]][];
  fire?: V3[];
  helm?: number[];
  foot?: number[];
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
  room: [number, number, number];
  /** What shiny things mirror (car-light.ts); left out: a sky of these colours. */
  around?: Around | null;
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
  /** How much higher each wheel is in the car than at rest (front left, front right, back left, back right; units of the car), how flat its tyre is, how far the wheels lean against the car. */
  drop?: Float32Array;
  load?: Float32Array;
  upright?: number;
  /** Turn of the steering wheel (radians, to the left; the hands stay on it, so it never turns further than one can hold it); colour of the gloves that hold it. */
  helm?: number;
  gloves?: V3 | null;
  /** How much nearer to the driver the steering wheel is than in the drawing of the car. */
  reach?: number;
  /** The driver as the car sees him: a ball over the seat (height of its middle, radius, colour). */
  who?: [number, number, V3] | null;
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
const RIM: Record<string, V3> = { w_kart: [0.42, 0.44, 0.48], w_slick: [0.13, 0.14, 0.18], w_sport: [0.38, 0.40, 0.44], w_knob: [0.62, 0.2, 0.04], w_big: [0.72, 0.46, 0.03], w_wire: [0.32, 0.33, 0.35], w_flower: [0.6, 0.7, 0.75], w_turbine: [0.38, 0.4, 0.44], w_fin: [0.10, 0.26, 0.62], w_arrow: [0.66, 0.42, 0.07] };

/** Takes a file of models apart. `rest`: what comes after them. */
export function unpack(raw: Uint8Array): { info: Raw; sizes: { points: ArrayBuffer; index: Uint16Array; few: Uint16Array | null }[]; rest: Uint8Array } {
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
    for (let k = 0; k < 3; k++) column((i, v) => (u16[i * 10 + k] = v), true);
    for (let k = 0; k < 2; k++) column((i, v) => (i16[i * 10 + 4 + k] = Math.round(((v - 2048) / 2047) * 32767)), true);
    for (let k = 0; k < 4; k++) column((i, v) => (u8[i * 20 + 12 + k] = v), false);
    column((i, v) => (u16[i * 10 + 3] = v * 255), false);
    for (let k = 0; k < 4; k++) column((i, v) => (u8[i * 20 + 16 + k] = v), false);
    let few: Uint16Array | null = null;
    if (p.few) {
      few = new Uint16Array(p.few * 3);
      for (let i = 0; i < few.length; i++) few[i] = raw[at + i * 2] | (raw[at + i * 2 + 1] << 8);
      at += p.few * 6;
    }
    return { points, index, few };
  });
  return { info, sizes, rest: raw.subarray(at) };
}

/** Fetches and unzips a file of assets/cars. */
export async function unzipped(name: string, packs: Map<string, Promise<ArrayBuffer>>): Promise<Uint8Array> {
  let pack = packs.get(name);
  if (!pack) {
    pack = fetch(`assets/cars/${name}.bin`).then((r) => {
      if (!r.ok) throw new Error('car ' + name + ' ' + r.status);
      return r.arrayBuffer();
    });
    packs.set(name, pack);
    pack.catch(() => packs.delete(name));
  }
  const plain = new Blob([await pack]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(plain).arrayBuffer());
}

/** Points and triangles of a model go to the chip. */
export function toChip(gl: WebGL2RenderingContext, points: ArrayBuffer, index: Uint16Array, p: { glass: number; lo: number[]; size: number }): Size {
  const vao = gl.createVertexArray() as WebGLVertexArrayObject;
  const bufs = [gl.createBuffer() as WebGLBuffer, gl.createBuffer() as WebGLBuffer];
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  [[4, gl.UNSIGNED_SHORT, 0], [2, gl.SHORT, 8], [4, gl.UNSIGNED_BYTE, 12], [4, gl.UNSIGNED_BYTE, 16]].forEach(([n, type, off], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, type, true, POINT, off);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[1]);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, bufs, count: index.length, glass: p.glass * 3, lo: p.lo, size: p.size };
}

const RAD = Math.PI / 180;
/** Where the hands hold the wheel (ten to two): so many degrees over its middle; size of a glove. */
export const GRIP = 27;
const GLOVE = 1;

/** All cars and wheels that are on the chip. */
export class Fleet {
  readonly models = new Map<string, Model>();
  readonly stats = { triangles: 0, calls: 0 };
  /** Everything as fine as it gets for what is near (false: a slow phone). */
  fine = true;
  private readonly packs = new Map<string, Promise<ArrayBuffer>>();
  private paint: { p: WebGLProgram; u: Uniforms } | null = null;
  private dark: { p: WebGLProgram; u: Uniforms } | null = null;
  private flake: WebGLTexture | null = null;
  private white: WebGLTexture | null = null;
  private readonly plain = new Map<Air, Around>();
  private readonly M = new Float32Array(12);
  private readonly W = new Float32Array(12);
  private readonly H = new Float32Array(12);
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
      const all = await Promise.all([...new Set(m.wheels.map((w) => w.model)), ...(m.helm ? ['i_glove'] : [])].map((w) => this.one(w)));
      return all.every(Boolean);
    } catch {
      return false;
    }
  }

  private async one(name: string): Promise<Model | null> {
    const old = this.models.get(name);
    if (old) return old;
    const { info, sizes, rest } = unpack(await unzipped(name, this.packs));
    const { gl } = this;
    if (this.gone || gl.isContextLost()) return null;
    const again = this.models.get(name);
    if (again) return again;
    const all = sizes.map((s, i) => toChip(gl, s.points, s.index, info.parts[i]));
    const [h, f] = [info.helm, info.foot];
    const m: Model = {
      name,
      sizes: all.filter((_, i) => !info.parts[i].helm),
      seat: info.seat ?? [0.25, 0],
      wheels: (info.wheels ?? []).map(([model, x, y, z, r, w, steer, ...arch]) => ({ model, x, y, z, r, w, steer: !!steer, arch: arch.length ? arch : [1, 0, 0, 0] })),
      fire: info.fire ?? [],
      helm: h ? { at: h.slice(0, 3) as V3, tilt: h[3], r: h[4], sizes: all.filter((_, i) => info.parts[i].helm) } : null,
      foot: f ? { tex: this.grey(f[0], f[1], rest), at: [f[2], f[3], 1 / f[4], 1 / f[5]] } : null,
    };
    this.models.set(name, m);
    return m;
  }

  /** A small grey picture (every point holds the difference to the one before). */
  private grey(w: number, h: number, raw: Uint8Array): WebGLTexture {
    const { gl } = this;
    const px = new Uint8Array(w * h);
    for (let i = 0, v = 0; i < w * h; i++) {
      const z = raw[i];
      px[i] = v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 255;
    }
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, px);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  /** The chip was taken away: everything goes there again when it is asked for. */
  forget(): void {
    this.models.clear();
    this.plain.clear();
    this.paint = this.dark = this.below = this.flake = this.white = null;
  }

  free(): void {
    this.gone = true;
    const { gl } = this;
    for (const m of this.models.values()) {
      for (const s of [...m.sizes, ...(m.helm?.sizes ?? [])]) {
        gl.deleteVertexArray(s.vao);
        s.bufs.forEach((b) => gl.deleteBuffer(b));
      }
      if (m.foot) gl.deleteTexture(m.foot.tex);
    }
    for (const x of [this.paint, this.dark, this.below]) if (x) gl.deleteProgram(x.p);
    if (this.below) gl.deleteVertexArray(this.below.vao);
    for (const t of [this.flake, this.white, ...[...this.plain.values()].map((a) => a.tex)]) if (t) gl.deleteTexture(t);
    this.forget();
    this.packs.clear();
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------

  /** The matrix of a car: rows of turn x size, and its place. */
  private place(c: CarShown): Float32Array {
    const { M } = this;
    let T: ArrayLike<number>;
    if (c.turn) T = c.turn;
    else {
      const [sy, cy, sr, cr, sn, cn] = [Math.sin(c.yaw), Math.cos(c.yaw), Math.sin(c.roll), Math.cos(c.roll), Math.sin(c.nod), Math.cos(c.nod)];
      // first roll (around the way it looks), then nod, then turn
      const R = [cr, -sr, 0, sr * cn, cr * cn, -sn, sr * sn, cr * sn, cn];
      T = [cy * R[0] + sy * R[6], cy * R[1] + sy * R[7], cy * R[2] + sy * R[8], R[3], R[4], R[5], -sy * R[0] + cy * R[6], -sy * R[1] + cy * R[7], -sy * R[2] + cy * R[8]];
    }
    const w = c.size / Math.sqrt(c.squash);
    const h = c.size * c.squash;
    for (let r = 0; r < 3; r++) {
      M[r * 4] = T[r * 3] * w;
      M[r * 4 + 1] = T[r * 3 + 1] * h;
      M[r * 4 + 2] = T[r * 3 + 2] * w;
      // the point of the model on the ground (0, -1, 0) comes to the place of the car
      M[r * 4 + 3] = (r === 0 ? c.x : r === 1 ? c.y : c.z) + T[r * 3 + 1] * h;
    }
    return M;
  }

  /** ... times three directions and a place in the car. */
  private times(M: Float32Array, c: ArrayLike<number>, px: number, py: number, pz: number, W: Float32Array): Float32Array {
    for (let q = 0; q < 3; q++) {
      const [a, b, d, e] = [M[q * 4], M[q * 4 + 1], M[q * 4 + 2], M[q * 4 + 3]];
      for (let k = 0; k < 3; k++) W[q * 4 + k] = a * c[k * 3] + b * c[k * 3 + 1] + d * c[k * 3 + 2];
      W[q * 4 + 3] = a * px + b * py + d * pz + e;
    }
    return W;
  }

  /** The place of a wheel. */
  private wheel(M: Float32Array, i: WheelInfo, side: number, spin: number, c: CarShown, k: number): Float32Array {
    const [sa, ca] = i.steer ? [Math.sin(c.steer), Math.cos(c.steer)] : [0, 1];
    const [sb, cb] = [Math.sin(spin), Math.cos(spin)];
    const [w, r] = [i.w * 2 * side, i.r];
    // columns: the axle (x), then two that turn; on the other side the wheel is turned round, not mirrored (its writing)
    const o = r * side;
    const C = [ca * w, 0, -sa * w, sa * sb * r, cb * r, ca * sb * r, sa * cb * o, -sb * o, ca * cb * o];
    const t = c.upright ?? 0;
    if (t) {
      const [s, q] = [Math.sin(t), Math.cos(t)];
      for (let j = 0; j < 9; j += 3) [C[j], C[j + 1]] = [C[j] * q - C[j + 1] * s, C[j] * s + C[j + 1] * q];
    }
    return this.times(M, C, i.x * side, i.y + (c.drop?.[k] ?? 0) - (c.load?.[k] ?? 0) * r, i.z, this.W);
  }

  /** Which of the three sizes: by pixels per unit. */
  private level(c: CarShown, view: Float32Array, tall: number): number {
    if (c.level >= 0) return c.level;
    const w = view[3] * c.x + view[7] * c.y + view[11] * c.z + view[15];
    const px = (c.size * Math.hypot(view[1], view[5], view[9]) * tall) / (2 * Math.max(0.3, w));
    return px > 120 ? 0 : px > 34 ? 1 : 2;
  }

  /** What shiny things mirror in this air. */
  around(air: Air): Around {
    if (air.around) return air.around;
    let a = this.plain.get(air);
    if (!a) this.plain.set(air, (a = plainAround(this.gl, air.sky, air.ground, air.sunTo, air.sun)));
    return a;
  }

  /** The numbers of the light. */
  private light(u: Uniforms, air: Air, eye: V3, grain: WebGLTexture | null, faint: number): Around {
    const { gl } = this;
    const a = this.around(air);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uSoft, a.soft);
    gl.uniform3fv(u.uSunTo, air.sunTo);
    gl.uniform3fv(u.uSunC, air.sun);
    gl.uniform1f(u.uFaint, faint);
    if (!this.flake) {
      this.flake = flakes(gl);
      this.white = this.grey(1, 1, new Uint8Array([1])); // 255
    }
    const bind = (unit: number, name: string, t: WebGLTexture | null, kind: number = gl.TEXTURE_2D) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(kind, t);
      gl.uniform1i(u[name], unit);
    };
    bind(1, 'uAround', a.tex, gl.TEXTURE_CUBE_MAP);
    bind(2, 'uFlake', this.flake);
    bind(3, 'uFoot', this.white);
    bind(0, 'uGrain', grain);
    return a;
  }

  /**
   * Draws the cars (`glass`: only their panes, over everything else). `shade`: gives the program the picture of the sun.
   */
  draw(list: readonly CarShown[], air: Air, view: Float32Array, shift: [number, number], depth: [number, number], eye: V3, o: { grain: WebGLTexture | null; time: number; tall: number; faint?: number; glass?: boolean; shade: (u: Uniforms) => void }): void {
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
    const A = this.light(u, air, eye, o.grain, o.faint ?? 1);
    o.shade(u);
    if (o.glass) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    }
    const NO = [0, 0, 0, 0];
    for (const c of list) {
      const m = this.models.get(c.key);
      if (!c.on || !m) continue;
      if (o.glass && !m.sizes[0].glass) continue;
      const level = this.level(c, view, o.tall);
      const M = this.place(c);
      const s2 = c.size * c.size;
      gl.uniform4f(u.uLit, c.sun, c.open, c.lamps, c.brake);
      gl.uniform4fv(u.uGhost, c.ghost);
      gl.uniform1f(u.uGone, c.gone ?? 0);
      gl.uniform4f(u.uCube, A.code, A.last, A.near, level === 0 && this.fine ? 1 : 0);
      const g = 0.45 + 0.55 * c.sun;
      gl.uniform3f(u.uFloorC, A.ground[0] * g, A.ground[1] * g, A.ground[2] * g);
      gl.uniform4fv(u.uFlat, NO);
      const part = (s: Size, X: Float32Array, ix: number, iy: number, iz: number) => {
        const [from, n] = o.glass ? [s.count - s.glass, s.glass] : [0, s.count - s.glass];
        if (!n) return;
        gl.uniform4f(u.uLo, s.lo[0], s.lo[1], s.lo[2], s.size);
        gl.uniform4fv(u.uM, X);
        gl.uniform3f(u.uInv, ix, iy, iz);
        gl.bindVertexArray(s.vao);
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
        stats.calls++;
        stats.triangles += n / 3;
      };
      // the body: the ground below it, the driver in it
      gl.uniform4f(u.uSpin, 0, 0, 0, -1);
      gl.uniform4f(u.uArch, 0, 0, 0, 1);
      if (m.foot) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, m.foot.tex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform4fv(u.uFootAt, m.foot.at);
      } else gl.uniform4fv(u.uFootAt, NO);
      const who = c.who;
      if (who) {
        gl.uniform4f(u.uWho, 0, m.seat[0] - 1 + who[0], m.seat[1], who[1]);
        const e = 0.55 * (0.4 + 0.6 * c.sun);
        const l = A.soft;
        gl.uniform3f(u.uWhoC, who[2][0] * (l[0] + air.sun[0] * e), who[2][1] * (l[1] + air.sun[1] * e), who[2][2] * (l[2] + air.sun[2] * e));
      } else gl.uniform4fv(u.uWho, NO);
      if (c.drop) gl.uniform4fv(u.uDrop, c.drop);
      else gl.uniform4fv(u.uDrop, NO);
      const [ix, iy] = [c.squash / s2, 1 / (s2 * c.squash * c.squash)];
      part(m.sizes[Math.min(level, m.sizes.length - 1)], M, ix, iy, ix);
      if (o.glass) continue;
      gl.uniform4fv(u.uWho, NO);
      gl.uniform4fv(u.uDrop, NO);
      if (m.helm && level < 2) this.hands(m, c, M, level, part, u);
      m.wheels.forEach((w, j) => {
        const k = this.models.get(w.model);
        if (!k) return;
        const rim = RIM[w.model] ?? [0.4, 0.4, 0.45];
        gl.uniform4f(u.uSpin, rim[0], rim[1], rim[2], c.fast);
        const size = k.sizes[Math.min(level, k.sizes.length - 1)];
        const [iw, ir] = [1 / (4 * w.w * w.w * s2), 1 / (w.r * w.r * s2)];
        for (const side of [1, -1]) {
          const n = j * 2 + (side > 0 ? 0 : 1);
          const spin = c.spin / w.r;
          const [a, bx, by, bz] = w.arch;
          const b = (q: number) => (M[q * 4] * bx * side + M[q * 4 + 1] * by + M[q * 4 + 2] * bz) / c.size;
          gl.uniform4f(u.uArch, b(0), b(1), b(2), a);
          if (c.load) gl.uniform4f(u.uFlat, -Math.cos(spin), side * Math.sin(spin), c.load[n], 0);
          part(size, this.wheel(M, w, side, spin, c, n), iw, ir, ir);
        }
      });
    }
    gl.bindVertexArray(null);
    if (o.glass) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
  }

  private below: { p: WebGLProgram; u: Uniforms; vao: WebGLVertexArrayObject } | null = null;

  /** The shade that every car keeps on the ground right below it: the road is there already, it gets darker. */
  ground(list: readonly { car: CarShown; p: V3; R: V3; N: V3; T: V3; h: number }[], view: Float32Array, shift: readonly number[], eye: V3): void {
    const { gl } = this;
    if (!list.length) return;
    if (!this.below) {
      const p = program(gl, UNDER_VERT, UNDER_FRAG);
      this.below = { p, u: places(gl, p), vao: gl.createVertexArray() as WebGLVertexArrayObject };
    }
    const { p, u, vao } = this.below;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform2f(u.uShift, shift[0], shift[1]);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform1i(u.uFoot, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.depthMask(false);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    for (const b of list) {
      const m = this.models.get(b.car.key);
      const up = 1 - Math.min(1, Math.max(0, b.h) / 1.3);
      if (!m?.foot || up <= 0.02) continue;
      const [x, z, w, d] = m.foot.at;
      gl.bindTexture(gl.TEXTURE_2D, m.foot.tex);
      gl.uniform4f(u.uRect, x, z, 1 / w, 1 / d);
      gl.uniform4f(u.uHow, b.car.size, 0.82 * up * up * (1 - (b.car.gone ?? 0)), 3 * (1 - up), b.h);
      gl.uniform3fv(u.uAt, b.p);
      gl.uniform3fv(u.uRight, b.R);
      gl.uniform3fv(u.uUp, b.N);
      gl.uniform3fv(u.uAhead, b.T);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 14);
      this.stats.calls++;
    }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  /** The steering wheel, and two gloves for a driver without hands. */
  private hands(m: Model, c: CarShown, M: Float32Array, level: number, part: (s: Size, X: Float32Array, ix: number, iy: number, iz: number) => void, u: Uniforms): void {
    const { gl } = this;
    const h = m.helm as NonNullable<Model['helm']>;
    const s2 = c.size * c.size;
    const [st, ct] = [Math.sin(h.tilt * RAD), Math.cos(h.tilt * RAD)];
    const a = c.helm ?? c.steer * 1.55;
    const [sa, ca] = [Math.sin(a), Math.cos(a)];
    // seen by the driver: x to his right, y up in the wheel, z towards him
    const X = [-1, 0, 0];
    const Y = [0, st, ct];
    const Z = [0, ct, -st];
    const at = h.at.map((v, i) => v + Z[i] * (c.reach ?? 0));
    const turn = (s: number, q: number, k: number, flip = 1): number[] => [...X.map((v, i) => (v * q + Y[i] * s) * k * flip), ...X.map((v, i) => (Y[i] * q - v * s) * k), ...Z.map((v) => v * k)];
    gl.uniform4f(u.uSpin, 0, 0, 0, 0);
    part(h.sizes[Math.min(level, h.sizes.length - 1)], this.times(M, turn(sa, ca, 1), at[0], at[1], at[2], this.H), 1 / s2, 1 / s2, 1 / s2);
    const glove = c.gloves ? this.models.get('i_glove') : null;
    if (!glove || !c.gloves) return;
    gl.uniform3fv(u.uTint, c.gloves);
    for (const side of [1, -1]) {
      // the left one is a mirror picture; a hand gives a little where the wheel turns far
      const b = a + side * GRIP * RAD;
      const [s, q] = [Math.sin(b), Math.cos(b)];
      const p = X.map((v, i) => at[i] + (v * q + Y[i] * s) * side * h.r);
      const k = GLOVE;
      part(glove.sizes[Math.min(level, glove.sizes.length - 1)], this.times(M, turn(s, q, k, side), p[0], p[1], p[2], this.H), 1 / (s2 * k * k), 1 / (s2 * k * k), 1 / (s2 * k * k));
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
    gl.uniform4f(u.uFlat, 0, 0, 0, 0);
    for (const c of list) {
      const m = this.models.get(c.key);
      if (!c.on || !m) continue;
      const M = this.place(c);
      const part = (s: Size, A: Float32Array) => {
        gl.uniform4f(u.uLo, s.lo[0], s.lo[1], s.lo[2], s.size);
        gl.uniform4fv(u.uM, A);
        gl.bindVertexArray(s.vao);
        gl.drawElements(gl.TRIANGLES, s.count - s.glass, gl.UNSIGNED_SHORT, 0);
      };
      if (c.drop) gl.uniform4fv(u.uDrop, c.drop);
      else gl.uniform4f(u.uDrop, 0, 0, 0, 0);
      part(m.sizes[Math.min(1, m.sizes.length - 1)], M);
      gl.uniform4f(u.uDrop, 0, 0, 0, 0);
      m.wheels.forEach((w, j) => {
        const k = this.models.get(w.model);
        if (k) for (const side of [1, -1]) part(k.sizes[k.sizes.length - 1], this.wheel(M, w, side, 0, c, j * 2 + (side > 0 ? 0 : 1)));
      });
    }
    gl.bindVertexArray(null);
  }
}
