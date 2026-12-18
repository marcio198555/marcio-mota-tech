// 2.0.1: Blitz mode ⚡ — rules and boards. 60 seconds on the clock, small boards one
// after another; clearing a board gives time back, a mistake costs time.
// This file has no screen code: main.ts runs the clock and draws the numbers.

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
/** Two exits closer than this keep the chain (the combo) alive. */
export const RUSH_CHAIN_MS = 1700;
/** From this board on (0-based), padlocks may appear when the player already knows them. */
export const RUSH_LOCKS_FROM = 4;

export interface RushState {
  seed: number;
  /** Boards started so far (0-based index of the current one). */
  index: number;
  score: number;
  /** Boards cleared. */
  boards: number;
  bestCombo: number;
  /** Time left, in milliseconds. */
  left: number;
  /** Time of the last clock tick (performance.now()). */
  last: number;
  ended: boolean;
  /** Padlocks allowed (settings on and the player has met them). */
  locks: boolean;
}

export function newRush(seed: number, locks: boolean): RushState {
  return { seed, index: 0, score: 0, boards: 0, bestCombo: 0, left: RUSH_START_MS, last: 0, ended: false, locks };
}

/** Score multiplier for a chain of `chain` quick successive exits: ×1, then +1 every 5, at most ×4. */
export function rushMult(chain: number): number {
  return Math.min(4, 1 + Math.floor(chain / 5));
}

/** Side of board number `index`: 5, 5, 6, 6, 7, 7, 8, 8, then 9. */
export function rushSize(index: number): number {
  return Math.min(9, 5 + Math.floor(index / 2));
}

const SHAPES: readonly ShapeName[] = ['rect', 'rect', 'round', 'diamond', 'rect', 'plus'];

export function rushParams(index: number, seed: number): GenParams {
  const w = rushSize(index);
  const h = index >= 6 && index % 3 === 2 ? w + 1 : w;
  const s = hash32(seed, index, 0xb117);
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
    // Number 1 while the padlock pair is placed: one pair only (the daily number 0 asks for two).
    lvl.n = 1;
    applySpecial(lvl, ['lock']);
    lvl.n = 0;
  }
  return lvl;
}
