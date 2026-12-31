// 5.0: how the newer surprises look: the arrow that comes back, the paint balloon, the whirlwind, the snowball, and the little
// stars round a head that is still turning. kart-show.ts hands them over.

import { carShown } from './cars3d';
import type { CarShown } from './cars3d';
import { DARK, DROP, FLAME, GLOW, PUFF, RING, STAR, WIND } from './kart-fx';
import type { KartFx } from './kart-fx';
import type { Kart, Puddle, Shot } from './kart';
import type { Spot } from './kart-road';
import type { V3 } from './toy3d';

export const NEW_THINGS = ['i_boomer', 'i_paint', 'i_whirl', 'i_snow'];
const c3 = (hex: string): V3 => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
const PINK = c3('#FF3FA4');
const BLUE = c3('#27C8FF');
const YELLOW = c3('#FFD21E');
const PAINTS = [PINK, BLUE, YELLOW];
const SNOW = c3('#EAF6FF');
const AIR = c3('#CDEEFF');
const VIOLET = c3('#B07CFF');
const GOLD = c3('#FFC531');
const add = (p: V3, d: ArrayLike<number>, k: number): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const flat = (d: ArrayLike<number>, k: number): V3 => [d[0] * k, d[1] * k, d[2] * k];

/** The colour in which something of this kind bursts. */
export const BURST: Record<string, V3> = { boomer: VIOLET, paint: PINK, whirl: AIR, snow: SNOW };

/** How one of them flies: `car` is its own, `w` the road below it. */
export function newShot(s: Shot, car: CarShown, w: Spot, fx: KartFx, now: number, dt: number, T: CarShown[]): void {
  const size = s.kind === 'snow' ? 0.3 + s.r * 0.56 : s.kind === 'whirl' ? 0.9 : s.kind === 'boomer' ? 0.62 : 0.46;
  const up = s.kind === 'snow' ? s.r * 0.56 : s.kind === 'whirl' ? 0.85 : 0.55 + s.h;
  const p = add(add(w.p, w.R, s.u), w.N, up);
  const M = car.turn as Float32Array;
  // turned round the road's own up (spin), or round its right side (rolling)
  const spin = s.kind === 'boomer' ? now * 13 : s.kind === 'whirl' ? now * 9 : s.kind === 'paint' ? 0.3 * Math.sin(now * 9) : 0;
  const tip = s.kind === 'snow' ? (s.t * s.v) / Math.max(0.3, size) : s.kind === 'paint' ? 0.25 * Math.sin(now * 7 + 1) : 0;
  const [ss, cs] = [Math.sin(spin), Math.cos(spin)];
  const [st, ct] = [Math.sin(tip), Math.cos(tip)];
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [-w.R[r], w.N[r], w.T[r]];
    const [y1, z1] = [y * ct + z * st, z * ct - y * st];
    M[r * 3] = x * cs + z1 * ss;
    M[r * 3 + 1] = y1;
    M[r * 3 + 2] = z1 * cs - x * ss;
  }
  const own: V3 = [M[1], M[4], M[7]];
  Object.assign(car, { size, x: p[0] - own[0] * size, y: p[1] - own[1] * size, z: p[2] - own[2] * size, level: 1 });
  T.push(car);
  const ground = add(add(w.p, w.R, s.u), w.N, 0.03);
  const shade = s.kind === 'snow' ? size * 0.9 : 0.34;
  fx.quad(DARK, ground, flat(w.R, shade), flat(w.T, -shade), [0.01, 0.02, 0.05], 0.32);
  if (s.kind === 'boomer') {
    fx.face(GLOW, p, 0.95, VIOLET, 0.34, 0, 1);
    if (Math.random() < dt * 34) fx.bit(STAR, p, [0, 0.3, 0], { a: 0.13, b: 0.02, life: 0.45, c: Math.random() < 0.5 ? GOLD : VIOLET, alpha: 0.95, add: 0.8, spin: 5 });
  } else if (s.kind === 'paint') {
    if (Math.random() < dt * 30) fx.bit(DROP, add(p, w.T, -0.25), [w.T[0] * s.v * 0.3, 0.3, w.T[2] * s.v * 0.3], { g: 7, a: 0.07, b: 0.03, life: 0.45, c: PAINTS[(Math.random() * 3) | 0], alpha: 1, hold: 0.6 });
  } else if (s.kind === 'whirl') {
    // bands of wind round it, and dust that it pulls up
    for (let i = 0; i < 6; i++) {
      const f = (now * 0.9 + i / 6) % 1;
      const r = 0.25 + 1.05 * f;
      fx.quad(RING, add(ground, w.N, 0.1 + 1.85 * f), flat(w.R, r), flat(w.T, r), AIR, 0.5 * Math.sin(Math.PI * f), 0.06, 0.5);
    }
    if (Math.random() < dt * 40) {
      const a = Math.random() * 6.283;
      fx.bit(PUFF, add(add(ground, w.R, Math.cos(a) * 0.9), w.T, Math.sin(a) * 0.9), [-Math.sin(a) * 2.4, 2.2, Math.cos(a) * 2.4], { drag: 1.4, life: 0.6, a: 0.12, b: 0.4, c: AIR, alpha: 0.45, spin: 4 });
    }
  } else {
    if (Math.random() < dt * 46) fx.bit(PUFF, add(add(ground, w.T, -size * 0.7), w.R, (Math.random() - 0.5) * size), [(Math.random() - 0.5) * 2, 0.9, (Math.random() - 0.5) * 2], { drag: 2.4, life: 0.55, a: 0.1, b: 0.42, c: SNOW, alpha: 0.85, spin: 1 });
  }
}

/** A splash of paint that lies on the road. */
export function paintSpot(q: Puddle, w: Spot, fx: KartFx, now: number): void {
  const g = Math.min(1, q.t * 6);
  const mid = add(add(w.p, w.R, q.u), w.N, 0.035);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + q.id;
    const far = i ? 0.28 + 0.34 * ((i * 37) % 10) / 10 : 0;
    const r = (i ? 0.2 + 0.16 * ((i * 53) % 7) / 7 : 0.6) * g;
    fx.quad(DROP, add(add(add(mid, w.R, Math.cos(a) * far * g), w.T, Math.sin(a) * far * g), w.N, i * 0.0015), flat(w.R, r), flat(w.T, r), PAINTS[(i + q.id) % 3], 0.95);
  }
  if (Math.sin(now * 3 + q.id) > 0.96) fx.face(GLOW, add(mid, w.N, 0.2), 0.3, [1, 1, 1], 0.5, 0, 1);
}

/** Round a kart: the stars of a knock, paint dripping off, flakes off a flat one. */
export function dizzy(k: Kart, p: V3, R: V3, T: V3, N: V3, fx: KartFx, now: number, dt: number): void {
  if (k.spin > 0 || k.flat > 0) {
    const g = Math.min(1, (k.spin + k.flat) * 3);
    const high = k.flat > 0 ? 0.85 : 1.35;
    for (let i = 0; i < 5; i++) {
      const a = now * 6.5 + (i * 6.283) / 5;
      const at = add(add(add(p, R, Math.cos(a) * 0.5), T, Math.sin(a) * 0.5), N, high + 0.07 * Math.sin(a * 2 + i));
      fx.face(STAR, at, 0.17 * g, i % 2 ? GOLD : [1, 0.95, 0.75], 1, 0, 0.55, a);
      fx.face(GLOW, at, 0.2 * g, GOLD, 0.35, 0, 1);
    }
  }
  if (k.splash > 0 && Math.random() < dt * 18) fx.bit(DROP, add(add(p, N, 0.9), R, (Math.random() - 0.5) * 0.7), [T[0] * k.v * 0.8, 0.4, T[2] * k.v * 0.8], { g: 9, life: 0.5, a: 0.07, b: 0.04, c: PAINTS[(Math.random() * 3) | 0], alpha: 1, hold: 0.7 });
}

/** The moment something of theirs strikes. */
export function newHit(how: string, p: V3, way: V3, fx: KartFx): void {
  if (how === 'paint') {
    for (let i = 0; i < 34; i++) fx.bit(DROP, p, [way[0] * 0.55 + (Math.random() - 0.5) * 7, 0.5 + Math.random() * 4.5, way[2] * 0.55 + (Math.random() - 0.5) * 7], { g: 9, life: 0.8, a: 0.16, b: 0.07, c: PAINTS[i % 3], alpha: 1, hold: 0.7 });
  } else if (how === 'snow') {
    for (let i = 0; i < 24; i++) fx.bit(PUFF, p, [way[0] * 0.4 + (Math.random() - 0.5) * 6, Math.random() * 3, way[2] * 0.4 + (Math.random() - 0.5) * 6], { g: 2, drag: 2.2, life: 0.8, a: 0.18, b: 0.6, c: SNOW, alpha: 0.9, spin: 1 });
  } else if (how === 'whirl') {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283;
      fx.bit(WIND, p, [way[0] * 0.3 + Math.cos(a) * 3, 3 + Math.random() * 4, way[2] * 0.3 + Math.sin(a) * 3], { life: 0.5, a: 0.03, b: 0.02, long: 0.09, c: AIR, alpha: 0.8, add: 0.8 });
    }
  } else {
    for (let i = 0; i < 16; i++) fx.bit(FLAME, p, [way[0] * 0.6 + (Math.random() - 0.5) * 5, Math.random() * 3, way[2] * 0.6 + (Math.random() - 0.5) * 5], { life: 0.35, a: 0.12, b: 0.02, c: VIOLET, alpha: 0.9, add: 1 });
  }
}

export const newCar = (kind: string): CarShown => carShown('i_' + kind, 0.5, { turn: new Float32Array(9) });
