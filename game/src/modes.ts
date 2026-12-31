// 5.0: two ways to play of our own, both without a clock.
//   wind:   only an arrow that points where the wind blows may leave; the wind then turns a quarter. Turning it without
//           an arrow costs a breath.
//   thread: the next arrow should touch the one that left before; going elsewhere cuts the thread.
// The price of a board is its breaths or cuts. Its mark (par) is the best price that many tried plays found, so it can
// always be reached; on expert there is not one more to spend. Nothing here touches the page (test/modes.test.ts).

import { generate } from './gen';
import { GRADES } from './fans';
import { RNG, hash32 } from './rng';
import { DX, DY } from './types';
import type { Level } from './types';

export type Way = 'wind' | 'thread';

/** Which arrows stand in an arrow's way, and which touch it. */
export interface Web {
  n: number;
  dir: number[];
  blocks: number[][];
  near: Set<number>[];
}

export function webOf(l: Level): Web {
  const own = new Int16Array(l.w * l.h).fill(-1);
  for (const a of l.arrows) for (const c of a.cells) own[c] = a.id;
  const w: Web = { n: l.arrows.length, dir: [], blocks: [], near: [] };
  for (const a of l.arrows) {
    const head = a.cells[a.cells.length - 1];
    const blocks = new Set<number>();
    for (let x = (head % l.w) + DX[a.dir], y = Math.floor(head / l.w) + DY[a.dir]; x >= 0 && y >= 0 && x < l.w && y < l.h; x += DX[a.dir], y += DY[a.dir]) {
      const o = own[y * l.w + x];
      if (o >= 0 && o !== a.id) blocks.add(o);
    }
    const near = new Set<number>();
    for (const c of a.cells) {
      const x = c % l.w;
      for (const k of [x > 0 ? c - 1 : -1, x < l.w - 1 ? c + 1 : -1, c - l.w, c + l.w]) if (k >= 0 && k < own.length && own[k] >= 0 && own[k] !== a.id) near.add(own[k]);
    }
    w.dir[a.id] = a.dir;
    w.blocks[a.id] = [...blocks];
    w.near[a.id] = near;
  }
  return w;
}

/** Where a game stands. */
export interface At {
  gone: Uint8Array;
  wind: number;
  /** The arrow that left last (-1: none yet). */
  last: number;
}

export const freeNow = (w: Web, at: At, i: number): boolean => !at.gone[i] && w.blocks[i].every((j) => at.gone[j]);

/** The free arrows that may leave without paying. */
export function fitting(way: Way, w: Web, at: At): number[] {
  const out: number[] = [];
  for (let i = 0; i < w.n; i++)
    if (freeNow(w, at, i) && (way === 'wind' ? w.dir[i] === at.wind : at.last < 0 || w.near[at.last].has(i))) out.push(i);
  return out;
}

/** Of these, the one that leaves the most open for what comes (a look of one move ahead). */
export function choose(way: Way, w: Web, at: At, fit: number[], rng: RNG): number {
  let pick = fit[0];
  let best = -1e9;
  for (const i of fit) {
    at.gone[i] = 1;
    let s = rng.next() * 0.5;
    for (let j = 0; j < w.n; j++)
      if (freeNow(w, at, j)) {
        if (way === 'wind') s += w.dir[j] === (at.wind + 1) % 4 ? 3 : 0.2;
        else if (w.near[i].has(j)) s += 3;
      }
    if (way === 'thread') for (const j of w.near[i]) if (!at.gone[j]) s -= 1.2; // (ends and corners first)
    at.gone[i] = 0;
    if (s > best) {
      best = s;
      pick = i;
    }
  }
  return pick;
}

/** One game to the end; returns its price. `think`: 0 takes anything that fits, 1 looks one move ahead. */
export function playOut(way: Way, w: Web, rng: RNG, think: number): number {
  const at: At = { gone: new Uint8Array(w.n), wind: 0, last: -1 };
  let cost = 0;
  for (let left = w.n; left; ) {
    let fit = fitting(way, w, at);
    if (!fit.length) {
      cost++;
      if (way === 'wind') {
        at.wind = (at.wind + 1) % 4;
        continue;
      }
      for (let i = 0; i < w.n; i++) if (freeNow(w, at, i)) fit.push(i);
      if (!fit.length) return 1e9;
    }
    const pick = think ? choose(way, w, at, fit, rng) : fit[rng.int(fit.length)];
    at.gone[pick] = 1;
    at.last = pick;
    at.wind = (at.wind + 1) % 4;
    left--;
  }
  return cost;
}

export function parOf(way: Way, w: Web, seed: number): number {
  const rng = new RNG(seed);
  let best = 1e9;
  const tries = w.n > 60 ? 400 : 2400;
  for (let r = 0; r < tries; r++) best = Math.min(best, playOut(way, w, rng, r % 4 ? 1 : 0));
  return best;
}

/** How many more than par a step allows (99: as many as one likes). */
export const SPARE = [99, 5, 2, 0];
/** Stars for a price. */
export const wayStars = (price: number, par: number): number => (price <= par ? 3 : price <= par + 3 ? 2 : 1);

export interface WayBoard {
  level: Level;
  par: number;
}

/** Board number `n` of a way at a step: it grows slowly, and every step has boards of its own. */
export function wayBoard(way: Way, n: number, step: number): WayBoard {
  const g = GRADES[step];
  const w = 6 + step + Math.min(3, Math.floor((n - 1) / 6)) + (step === 3 ? 1 : 0);
  const h = Math.round(w * 1.4);
  const seed = hash32(n, way === 'wind' ? 0x71d : 0x7e4d, step);
  const level = generate({ n: 0, w, h, shape: 'rect', difficulty: g.name, lenMin: 2, lenMax: g.len, freeTarget: g.free, straight: g.straight, seed }, 6);
  return { level, par: parOf(way, webOf(level), seed) };
}
