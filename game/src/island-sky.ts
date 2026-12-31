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
uniform vec3 uCloud;      // their colour
uniform vec2 uStars;      // how bright the stars and the moon are, clock (0: day)
out vec4 o;
${tone}
void main() {
  vec3 d = normalize(vD);
  float y = d.y;
  vec3 c = mix(uAir[0], uAir[1], smoothstep(0.0, ${HEIGHTS[1]}, y));
  c = mix(c, uAir[2], smoothstep(${(HEIGHTS[1] * 0.5).toFixed(3)}, ${HEIGHTS[2]}, y));
  c = mix(c, uAir[3], smoothstep(${(HEIGHTS[2] * 0.7).toFixed(3)}, ${HEIGHTS[3]}, y));
  c = mix(c, uAir[4], smoothstep(${(HEIGHTS[3] * 0.8).toFixed(3)}, ${HEIGHTS[4].toFixed(2)}, y));
  c = mix(c, uAir[5], smoothstep(${(HEIGHTS[4] * 0.8).toFixed(3)}, 1.0, y));
  float s = max(dot(d, uBall), 0.0), near = smoothstep(0.0, 0.04, y); // the haze at the end of the sea has one colour all round
  if (uStars.x > 0.0) { // stars that twinkle, and the disc of the moon
    vec3 g = d * 74.0, id = floor(g), f = fract(g) - 0.5;
    float h = fract(sin(dot(id, vec3(12.989, 78.233, 37.719))) * 43758.5453), b = fract(h * 97.0);
    c += uStars.x * step(0.965, h) * smoothstep(0.050 + 0.05 * b, 0.0, dot(f, f)) * (0.35 + 0.65 * b) * (0.75 + 0.25 * sin(uStars.y * (1.5 + 3.0 * b) + h * 90.0)) * smoothstep(0.04, 0.35, y) * vec3(0.86, 0.90, 1.0);
    c = mix(c, vec3(1.5, 1.46, 1.32) * (0.92 + 0.08 * texture(uGrain, d.xy * 7.0).w), smoothstep(0.99905, 0.99935, s) * uStars.x);
  }
  if (y > 0.02) {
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
