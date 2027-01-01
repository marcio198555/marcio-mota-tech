// Turns a level number (or a date) into the recipe for its board.

import { hash32, RNG } from './rng';
import { generate } from './gen';
import { applySpecial, planDaily, planLevel } from './special'; // 2.0 PLAY
import type { GenParams } from './gen';
import { WINTER_SHAPES } from './shapes'; // 2.0.1 DYNAMIC:
import { partyDay, winterDay } from './season'; // 2.0.1 DYNAMIC:
import type { Difficulty, Level, ShapeName } from './types';

const SHAPES_EARLY: readonly ShapeName[] = ['rect', 'round', 'diamond', 'plus'];
const SHAPES_ALL: readonly ShapeName[] = [
  'rect', 'round', 'diamond', 'ellipse', 'heart', 'plus', 'ring', 'hexagon',
  'triangle', 'hourglass', 'star', 'frame', 'cross', 'arrow', 'blob',
];

/** Largest boards a phone screen shows comfortably. */
export const MAX_W = 16;
export const MAX_H = 24;

export function difficultyOf(n: number): Difficulty {
  if (n <= 6) return 'easy';
  if (n % 10 === 0) return 'expert';
  if (n % 5 === 0) return 'hard';
  return 'normal';
}

/**
 * 4.0: the player may choose how hard the flat levels are: 0 easy, 1 medium (the game as it always was, the default),
 * 2 hard, 3 expert. Easy takes the size of a level about half as far, hard and expert of one much further on; the
 * board is the level's own (its own seed), so no board of the journey comes twice.
 */
export function levelParams(n: number, hard = 1): GenParams {
  if (hard === 1) return paramsAt(n);
  const m = hard <= 0 ? Math.max(1, Math.round(n * 0.55)) : n + (hard === 2 ? 30 : 70);
  return { ...paramsAt(m), n, seed: hash32(n, 0xa77011 + 7919 * (hard + 2)) };
}

function paramsAt(n: number): GenParams {
  const seed = hash32(n, 0xa77011);
  const rng = new RNG(seed);
  const difficulty = difficultyOf(n);

  // Board width grows fast at first, then slowly.
  let w: number;
  if (n <= 2) w = 4;
  else if (n <= 5) w = 5;
  else if (n <= 9) w = 6;
  else if (n <= 15) w = 7;
  else if (n <= 24) w = 8;
  else if (n <= 36) w = 9;
  else if (n <= 52) w = 10;
  else if (n <= 75) w = 11;
  else if (n <= 110) w = 12;
  else if (n <= 160) w = 13;
  else w = 14;
  let h = Math.round(w * (1.25 + rng.next() * 0.2));
  if (n <= 2) h = w;

  if (difficulty === 'expert') {
    w += 2;
    h += 3;
  } else if (difficulty === 'hard') {
    w += 1;
    h += 1;
  }
  w = Math.min(w, MAX_W);
  h = Math.min(h, MAX_H);

  let shape: ShapeName = 'rect';
  if (n > 4 && n <= 14) shape = rng.chance(0.5) ? 'rect' : rng.pick(SHAPES_EARLY);
  else if (n > 14) shape = rng.chance(0.3) ? 'rect' : rng.pick(SHAPES_ALL);
  // Fancy silhouettes need room to be recognisable.
  if (w < 8 && (shape === 'heart' || shape === 'star' || shape === 'ring' || shape === 'arrow' || shape === 'frame')) {
    shape = 'round';
  }

  // The later the level, the fewer arrows are free at the start.
  const ramp = Math.min(1, n / 80);
  let freeTarget = 0.42 - 0.2 * ramp;
  if (n <= 2) freeTarget = 0.6;
  if (difficulty === 'hard') freeTarget -= 0.07;
  if (difficulty === 'expert') freeTarget -= 0.1;
  freeTarget = Math.max(0.08, freeTarget);

  const lenMin = 2;
  const lenMax = Math.min(14, 3 + Math.round(w * 0.75));
  const straight = 0.35 + rng.next() * 0.4;

  return { n, w, h, shape, difficulty, lenMin, lenMax, freeTarget, straight, seed };
}

/** `special` false gives the classic board (the Settings switch for special arrows). */
export function makeLevel(n: number, special = true, hard = 1): Level {
  const lvl = generate(levelParams(n, hard));
  return special ? applySpecial(lvl, planLevel(n)) : lvl; // 2.0 PLAY
}

/** Days since 1 January 2026 for a local calendar date. */
export function dayIndex(year: number, month: number, day: number): number {
  const ms = Date.UTC(year, month - 1, day) - Date.UTC(2026, 0, 1);
  return Math.round(ms / 86400000);
}

/** The daily challenge: one large board per calendar day, the same for everyone. */
export function dailyParams(day: number): GenParams {
  const seed = hash32(day, 0xda117);
  const rng = new RNG(seed);
  const shapes: readonly ShapeName[] = [
    'heart', 'star', 'ring', 'hexagon', 'diamond', 'ellipse', 'cross', 'arrow',
    'hourglass', 'blob', 'frame', 'round', 'plus', 'triangle',
  ];
  const w = 13 + rng.int(3);
  const h = Math.min(MAX_H, Math.round(w * 1.45));
  return {
    n: 0,
    w,
    h,
    // 2.0.1 DYNAMIC: tree, snowflake and gift boards during the winter event
    shape: partyDay(day)
      ? 'snowflake' // New Year: no tree, no present
      : winterDay(day)
      ? WINTER_SHAPES[((day % WINTER_SHAPES.length) + WINTER_SHAPES.length) % WINTER_SHAPES.length]
      : shapes[((day % shapes.length) + shapes.length) % shapes.length],
    difficulty: 'hard',
    lenMin: 2,
    lenMax: 13,
    freeTarget: 0.14,
    straight: 0.4 + rng.next() * 0.3,
    seed,
  };
}

export function makeDaily(day: number, special = true): Level {
  const lvl = generate(dailyParams(day));
  return special ? applySpecial(lvl, planDaily(day)) : lvl; // 2.0 PLAY
}
