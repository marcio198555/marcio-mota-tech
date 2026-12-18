// 2.0.1: Blitz mode ⚡ — rules and boards. 60 seconds on the clock, small boards one
// after another; clearing a board gives time back, a mistake costs time.
// No screen code here (main.ts runs the run, rush-ui.ts draws it), so the rules can be tested alone.

import { generate } from './gen';
import { hash32 } from './rng';
import { applySpecial } from './special';
import type { GenParams } from './gen';
import type { Level, ShapeName } from './types';

/** Level the player must have reached (next level to play) for Blitz to open. */
export const RUSH_UNLOCK = 6;
export const RUSH_START_MS = 60000;
export const RUSH_BONUS_MS = 5000;
export const RUSH_CAP_MS = 90000;
export const RUSH_PENALTY_MS = 3000;
/** The last seconds: the clock pulses and ticks. */
export const RUSH_LOW_MS = 10000;
/** Two exits closer than this keep the chain (the combo) alive. */
export const RUSH_CHAIN_MS = 1700;
/** From this board on (0-based), padlocks may appear when the player already knows them. */
export const RUSH_LOCKS_FROM = 4;
/** Score of the Blitz trophy. */
export const RUSH_TROPHY = 50;

export interface RushState {
  seed: number;
  /** Boards started so far (0-based index of the current one). */
  index: number;
  score: number;
  /** Boards cleared. */
  boards: number;
  /** Longest chain of quick exits. */
  bestCombo: number;
  /** Time left, in milliseconds. */
  left: number;
  ended: boolean;
  /** Padlocks allowed (settings on and the player has met them). */
  locks: boolean;
}

export function newRush(seed: number, locks: boolean): RushState {
  return { seed, index: 0, score: 0, boards: 0, bestCombo: 0, left: RUSH_START_MS, ended: false, locks };
}

/** Score multiplier for a chain of `chain` quick successive exits (1 = a single exit): ×1, +1 every 5, at most ×4. */
export function rushMult(chain: number): number {
  return Math.min(4, 1 + Math.floor(Math.max(0, chain) / 5));
}

/** An arrow left as number `chain` of a chain: adds its points, returns them. */
export function rushExit(r: RushState, chain: number): number {
  const pts = rushMult(chain);
  r.score += pts;
  r.bestCombo = Math.max(r.bestCombo, chain);
  return pts;
}

/** A refused tap: time off. Returns true when the clock ran out. */
export function rushMistake(r: RushState): boolean {
  r.left = Math.max(0, r.left - RUSH_PENALTY_MS);
  return r.left <= 0;
}

/** A board was cleared: time back (up to the cap), next board. */
export function rushCleared(r: RushState): void {
  r.boards++;
  r.index++;
  r.left = Math.min(RUSH_CAP_MS, r.left + RUSH_BONUS_MS);
}

/** The clock ran for `dt` ms. Returns true when it reached zero. */
export function rushTick(r: RushState, dt: number): boolean {
  r.left = Math.max(0, r.left - Math.max(0, dt));
  return r.left <= 0;
}

/** Clock text, m:ss. */
export function rushClock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/** Side of board number `index`: 5, 5, 6, 6, 7, 7, 8, 8, then 9. */
export function rushSize(index: number): number {
  return Math.min(9, 5 + Math.floor(index / 2));
}

const SHAPES: readonly ShapeName[] = ['rect', 'rect', 'round', 'diamond', 'rect', 'plus'];

export function rushParams(index: number, seed: number): GenParams {
  const w = rushSize(index);
  const h = index >= 6 && index % 3 === 2 ? w + 1 : w;
  const s = hash32(seed, index, 0xb117) >>> 0;
  return {
    n: 0,
    w,
    h,
    shape: index < 2 ? 'rect' : SHAPES[s % SHAPES.length],
    difficulty: 'normal',
    lenMin: 2,
    lenMax: Math.min(7, 2 + w),
    freeTarget: Math.max(0.28, 0.55 - 0.03 * index),
    straight: 0.55,
    seed: s,
  };
}

/** Board number `index` of a run (the same seed and index always give the same board). */
export function rushLevel(index: number, seed: number, locks: boolean): Level {
  const lvl = generate(rushParams(index, seed));
  if (locks && index >= RUSH_LOCKS_FROM && index % 2 === 0) {
    // Number 1 while the padlock pair is placed: one pair only (number 0 would ask for two).
    lvl.n = 1;
    applySpecial(lvl, ['lock']);
    lvl.n = 0;
  }
  return lvl;
}
