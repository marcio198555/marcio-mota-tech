// 5.0: the air over the island: a clear sky with a real glow around sun and moon, thin clouds very high up (worked out for
// every pixel), and heaps of white clay clouds all around the horizon.

import { COPY } from './land-data';
import type { LandInfo } from './land-data';
import { lin } from './toy3d';

/** Sines of the heights at which the colours of the sky are given to its program. */
export const HEIGHTS = [0, 0.04, 0.11, 0.26, 0.55, 1];

export const SKY_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
uniform mat4 uView;
uniform vec2 uShift;
uniform vec3 uEye;
out vec3 vD;
void main() {
  vD = aPos.xyz;
  gl_Position = uView * vec4(uEye + aPos.xyz, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  gl_Position.z = gl_Position.w * 0.999999;
}`;

export const skyFrag = (tone: string): string => `#version 300 es
precision highp float;
in vec3 vD;
uniform sampler2D uGrain;
uniform vec3 uAir[6];     // colours at the six heights
uniform vec3 uBall;       // to the sun or the moon in the picture
uniform vec3 uHalo;       // their light in the air
uniform vec4 uHigh;       // the thin clouds: time, strength; how wide the glow is; how much of the picture shows
uniform vec4 uMoon;       // a great moon of one's own: where, and its radius (0: none)
uniform vec3 uCloud;      // their colour
uniform vec2 uStars;      // how bright the stars and the moon are, clock (0: day)
out vec4 o;
${tone}
/** Unrest on a ball, the same from all sides. */
float veil(vec3 p, float k) {
  vec3 w = abs(normalize(p));
  w *= w * w;
  w /= w.x + w.y + w.z;
  return w.x * texture(uGrain, p.yz * k).w + w.y * texture(uGrain, p.zx * k + 0.31).w + w.z * texture(uGrain, p.xy * k + 0.67).w;
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a, l = b - a;
  return length(q - l * clamp(dot(q, l) / dot(l, l), 0.0, 1.0));
}
void main() {
  vec3 d = normalize(vD);
  float y = d.y;
  vec3 c = mix(uAir[0], uAir[1], smoothstep(0.0, ${HEIGHTS[1]}, y));
  c = mix(c, uAir[2], smoothstep(${(HEIGHTS[1] * 0.5).toFixed(3)}, ${HEIGHTS[2]}, y));
  c = mix(c, uAir[3], smoothstep(${(HEIGHTS[2] * 0.7).toFixed(3)}, ${HEIGHTS[3]}, y));
  c = mix(c, uAir[4], smoothstep(${(HEIGHTS[3] * 0.8).toFixed(3)}, ${HEIGHTS[4].toFixed(2)}, y));
  c = mix(c, uAir[5], smoothstep(${(HEIGHTS[4] * 0.8).toFixed(3)}, 1.0, y));
  float s = max(dot(d, uBall), 0.0), near = smoothstep(0.0, 0.04, y); // the haze at the end of the sea has one colour all round
  if (uStars.x > 1.5) { // among the stars: veils of light, the band of a galaxy, stars all round, one of them an arrow
    near = 1.0;
    float a = veil(d, 0.33), b = veil(d + 3.1, 0.85), e = veil(d + 5.7, 2.3), band = dot(d, vec3(0.330, 0.790, -0.517)), g = exp(-band * band * 7.0);
    float k = 0.55 * a + 0.30 * b + 0.15 * e, dust = smoothstep(0.52, 0.70, 0.5 * b + 0.3 * e + 0.2 * a) * g;
    c = uAir[5];
    c = mix(c, uAir[1], smoothstep(0.36, 0.66, k + 0.10 * g));
    c = mix(c, uAir[2], smoothstep(0.50, 0.74, k + 0.13 * g) * 0.85);
    c += uAir[3] * smoothstep(0.52, 0.76, 0.6 * b + 0.4 * a + 0.08 * g) * 0.7;
    c += uAir[4] * g * g * smoothstep(0.30, 0.70, 0.5 * e + 0.5 * b) * (1.0 - 0.8 * dust);
    c *= 1.0 - 0.55 * dust;
    for (int i = 0; i < 2; i++) {
      vec3 q = d * (i == 0 ? 58.0 : 118.0) + float(i) * 17.0, id = floor(q), f = fract(q) - 0.5;
      float h = fract(sin(dot(id, vec3(12.989, 78.233, 37.719))) * 43758.5453), u = fract(h * 97.0), l = dot(f, f);
      float on = step(i == 0 ? 0.955 : 0.90 - 0.12 * g, h), tw = 0.72 + 0.28 * sin(uStars.y * (1.2 + 3.0 * u) + h * 90.0);
      vec3 hue = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.86, 0.66), step(0.7, fract(h * 531.0)));
      c += hue * on * tw * (smoothstep(0.030 + 0.05 * u, 0.0, l) * (i == 0 ? 0.5 + 1.6 * u * u : 0.45) + (i == 0 ? 0.10 * u * u * smoothstep(0.22, 0.0, l) : 0.0));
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
        float l = length(q), t = 0.85 + 0.15 * sin(uStars.y * 2.0 + float(i) * 1.7);
        c += vec3(1.0, 0.90, 0.66) * t * (smoothstep(0.075, 0.02, l) * 2.0 + 0.22 * exp(-l * 9.0) + 0.5 * smoothstep(0.018, 0.0, min(abs(q.x), abs(q.y))) * smoothstep(0.30, 0.0, l));
      }
    }
    c = mix(c, vec3(4.0, 3.7, 3.2), smoothstep(0.9990, 0.9994, s));
  } else if (uStars.x > 0.0) { // stars that twinkle, and the disc of the moon
    vec3 g = d * 74.0, id = floor(g), f = fract(g) - 0.5;
    float h = fract(sin(dot(id, vec3(12.989, 78.233, 37.719))) * 43758.5453), b = fract(h * 97.0);
    c += uStars.x * step(0.965, h) * smoothstep(0.050 + 0.05 * b, 0.0, dot(f, f)) * (0.35 + 0.65 * b) * (0.75 + 0.25 * sin(uStars.y * (1.5 + 3.0 * b) + h * 90.0)) * smoothstep(0.04, 0.35, y) * vec3(0.86, 0.90, 1.0);
    c = mix(c, vec3(1.5, 1.46, 1.32) * (0.92 + 0.08 * texture(uGrain, d.xy * 7.0).w), smoothstep(0.99905, 0.99935, s) * uStars.x * step(uMoon.w, 0.0));
  }
  if (uMoon.w > 0.0) {
    float a = acos(clamp(dot(d, uMoon.xyz), -1.0, 1.0)) / uMoon.w;
    float seas = texture(uGrain, (d.xy - uMoon.xy) * 1.6 + 0.2).w, pits = texture(uGrain, (d.xy - uMoon.xy) * 5.0 + 0.6).w;
    vec3 face = vec3(1.22, 1.20, 1.08) * (1.0 - 0.34 * smoothstep(0.46, 0.66, seas) - 0.10 * smoothstep(0.55, 0.72, pits)) * (1.0 - 0.14 * a * a);
    c += vec3(0.20, 0.28, 0.50) * exp(-max(a - 1.0, 0.0) * 1.7) * step(0.0, a - 0.98);
    c = mix(c, face, smoothstep(1.015, 0.975, a));
  }
  if (y > 0.02 && uHigh.y > 0.0) {
    vec2 q = d.xz / (y + 0.17);
    q = vec2(0.86 * q.x + 0.5 * q.y, 0.86 * q.y - 0.5 * q.x) + uHigh.x * vec2(0.0045, 0.0016);
    float n = 0.60 * texture(uGrain, q * vec2(0.042, 0.110)).w + 0.29 * texture(uGrain, q * vec2(0.105, 0.250) + 0.37).w + 0.11 * texture(uGrain, q * vec2(0.270, 0.520) + 0.71).w;
    float k = smoothstep(0.47, 0.70, n) * smoothstep(0.03, 0.22, y) * uHigh.y;
    c = mix(c, uCloud + uHalo * 0.35 * s * s, k);
  }
  c += uHalo * near * (0.09 * pow(s, 5.0) + 0.20 * pow(s, 28.0 * uHigh.z) + 0.45 * pow(s, 190.0 * uHigh.z) + 0.9 * pow(s, 900.0 * uHigh.z));
  c = tone(c);
  float k = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  o = vec4(c + k / 255.0, 1.0) * uHigh.w;
}`;

/** The day of the island: a clear blue (its file was made with the mint sky of the meadow). */
const DAY: [number, string][] = [
  [-1, '#D9F3FC'],
  [0, '#D9F3FC'],
  [0.04, '#ADE2FB'],
  [0.11, '#74C8F9'],
  [0.26, '#45A8F3'],
  [0.55, '#2684E6'],
  [1, '#175FCB'],
];

/** Where the sun and the moon hang in the picture (degrees: to the side, up). */
const BODY: [number, number] = [11, 7.4];

/** Changes what an island is told about its air, before it is put on the chip. */
export function clear(info: LandInfo): void {
  info.day.sky = DAY.map(([h, c]) => [h, ...lin(c)]);
  info.day.fog = lin(DAY[0][1]);
  info.body = BODY;
}

/** The colours at HEIGHTS, for a day or a night. */
export function airOf(sky: number[][]): number[] {
  return HEIGHTS.flatMap((x) => {
    let i = 1;
    while (i < sky.length - 1 && x > sky[i][0]) i++;
    const k = Math.max(0, Math.min(1, (x - sky[i - 1][0]) / (sky[i][0] - sky[i - 1][0])));
    return [1, 2, 3].map((e) => sky[i - 1][e] + (sky[i][e] - sky[i - 1][e]) * k);
  });
}

/** Copies of the clay cloud: big heaps at the horizon, each of several, and a few that sail higher. */
export function heaps(): ArrayBuffer {
  let seed = 77;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const list: number[][] = []; // x, y, z, size, turn (circles), haze, phase
  const put = (deg: number, y: number, far: number, size: number, haze: number, ph: number) => {
    const a = (deg * Math.PI) / 180;
    list.push([Math.sin(a) * far, y, -Math.cos(a) * far, size, a / (2 * Math.PI) + (rnd() - 0.5) * 0.16, haze, ph]);
  };
  const N = 9;
  for (let i = 0; i < N; i++) {
    // a heap: a wide one, one on its shoulder, a small one beside it
    const at = i * (360 / N) + (rnd() - 0.5) * 14 + 27;
    const far = 60 + rnd() * 16;
    const q = 5.4 + rnd() * 3.4;
    const y = 2.2 + rnd() * 3.4;
    const ph = rnd();
    const side = rnd() < 0.5 ? -1 : 1;
    const deg = (w: number) => (w / far) * 57.3;
    put(at, y, far, q, 0.2, ph);
    put(at + side * deg(q * 0.62), y + q * 0.3, far + 1.5, q * 0.74, 0.17, ph);
    put(at - side * deg(q * 0.98), y - q * 0.12, far - 1.5, q * 0.56, 0.22, ph);
    if (rnd() < 0.55) put(at + side * deg(q * 1.32), y - q * 0.16, far - 1, q * 0.42, 0.22, ph);
  }
  for (let i = 0; i < 7; i++) put(i * 51 + rnd() * 26, 15 + rnd() * 10, 50 + rnd() * 16, 2.3 + rnd() * 1.7, 0.05, rnd());
  const out = new ArrayBuffer(list.length * COPY);
  const u8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  list.forEach(([x, y, z, size, turn, haze, ph], i) => {
    new Float32Array(out, i * COPY, 4).set([x, y, z, size]);
    new Int16Array(out, i * COPY + 16, 4).set([((((turn + 0.5) % 1) + 1) % 1 - 0.5) * 32767, 0, 0, ph * 32767]);
    // sun (foot, head) by day and by night; sky (foot, head), haze, shade; light from below by day and by night (roots)
    new Uint8Array(out, i * COPY + 24, 16).set([u8(0.7), u8(1), u8(0.66), u8(0.95), u8(0.95), u8(1), u8(haze), 255, u8(0.62), u8(0.67), u8(0.74), 0, u8(0.24), u8(0.32), u8(0.5), 0]);
  });
  return out;
}
