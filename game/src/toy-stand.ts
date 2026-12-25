// 3.0: the small clay stand of the album, made here in code: a round disc with a soft edge, in the same form as the
// toys (toy-data.ts), so that the same light falls on it.

import { STRIDE } from './toy-data';
import type { ToyData } from './toy-data';

export const STAND_R = 1.22;
export const STAND_H = 0.2;

/** Outline from the middle of the top to the foot: [radius, height, normal outwards, normal up]. */
function outline(): number[][] {
  const r = 0.085;
  const out = [
    [0.001, STAND_H, 0, 1],
    [STAND_R * 0.6, STAND_H, 0, 1],
  ];
  for (let i = 0; i <= 8; i++) {
    const a = (Math.PI / 2) * (i / 8);
    out.push([STAND_R - r + r * Math.sin(a), STAND_H - r + r * Math.cos(a), Math.sin(a), Math.cos(a)]);
  }
  out.push([STAND_R + 0.012, 0.012, 1, 0.05], [STAND_R + 0.012, 0, 1, 0]);
  return out;
}

export function standData(color: string): ToyData {
  const line = outline();
  const N = 72;
  const n = line.length * N;
  const size = 2 * STAND_R + 0.05;
  const lo = [-size / 2, -1, -size / 2];
  const vertices = new ArrayBuffer(n * STRIDE);
  const u8 = new Uint8Array(vertices);
  const i8 = new Int8Array(vertices);
  const u16 = new Uint16Array(vertices);
  const i16 = new Int16Array(vertices);
  line.forEach(([r, h, no, nu], k) => {
    for (let j = 0; j < N; j++) {
      const a = (2 * Math.PI * j) / N;
      const v = k * N + j;
      const p = [r * Math.sin(a), h - 1, r * Math.cos(a)];
      const l = Math.hypot(no, nu);
      const m = [(no * Math.sin(a)) / l, nu / l, (no * Math.cos(a)) / l];
      p.forEach((c, e) => (u16[(v * STRIDE) / 2 + e] = Math.round(((c - lo[e]) / size) * 16383) * 4));
      const s = Math.abs(m[0]) + Math.abs(m[1]) + Math.abs(m[2]);
      let x = m[0] / s;
      let y = m[1] / s;
      if (m[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      i16[(v * STRIDE) / 2 + 4] = Math.round(x * 32752);
      i16[(v * STRIDE) / 2 + 5] = Math.round(y * 32752);
      // free sky all around, darker towards the foot
      const o = v * STRIDE;
      const open = nu > 0.5 ? 1 : 0.62 + 0.38 * Math.min(1, h / STAND_H);
      const T = [1, m[1], m[2], m[0], 1.707 * m[0] * m[1], 1.707 * m[1] * m[2], 0.4928 * (3 * m[2] * m[2] - 1), 1.707 * m[0] * m[2], 0.8536 * (m[0] * m[0] - m[1] * m[1])];
      T.forEach((c, e) => (i8[o + 20 + e] = Math.round(Math.max(-1, Math.min(1, c * open)) * 127)));
      u8[o + 15] = 255; // nothing touches it
      u8.fill(Math.round(255 * open), o + 36, o + 60);
    }
  });
  const indices = new Uint16Array((line.length - 1) * N * 6);
  let q = 0;
  for (let k = 0; k + 1 < line.length; k++)
    for (let j = 0; j < N; j++) {
      const a = k * N + j;
      const b = k * N + ((j + 1) % N);
      indices.set([a, a + N, b, b, a + N, b + N], q);
      q += 6;
    }
  // its shadow on the floor: away from every lamp, soft
  const side = 48;
  const half = 2.4;
  const ground = new Uint8Array(side * side * 4);
  const soft = (x: number, a: number, b: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const lamps = [[-0.8, 1.05], [2.8, 1.6], [0.8, -1.1]];
  for (let z = 0; z < side; z++)
    for (let x = 0; x < side; x++) {
      const X = (x / (side - 1)) * 2 * half - half;
      const Z = (z / (side - 1)) * 2 * half - half;
      const o = (z * side + x) * 4;
      lamps.forEach(([lx, lz], k) => (ground[o + k] = 255 * soft(Math.hypot(X + lx * STAND_H * 0.55, Z + lz * STAND_H * 0.55), STAND_R - 0.02, STAND_R + 0.16 + 0.1 * k)));
      ground[o + 3] = 255 * (0.35 + 0.65 * soft(Math.hypot(X, Z), STAND_R - 0.04, STAND_R + 0.5));
    }
  return {
    key: 'stand',
    info: {
      v: n,
      t: indices.length / 3,
      lo,
      size,
      hi: [size / 2, STAND_H - 1, size / 2],
      band: [0.282095, 0.325735, 0.16, 0, 0, 0],
      ground: [1, side, half],
      glow: [0.4, 0.35, 0.3],
      paint: [[color]],
      boxes: [[...lo, size / 2, STAND_H - 1, size / 2]],
      bones: ['body'],
      up: [-1],
      pivots: [[0, -1, 0]],
    },
    vertices,
    indices,
    ground,
  };
}
